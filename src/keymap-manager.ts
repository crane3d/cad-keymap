import './types';
import * as fs from 'fs';
import * as path from 'path';
import { Emitter, Disposable } from 'event-kit';
import { KeyBinding, MATCH_TYPES } from './key-binding.js';
import { CommandEvent } from './command-event.js';
import {
    normalizeKeystrokes,
    keystrokeForKeyboardEvent,
    isBareModifier,
    keydownEvent,
    keyupEvent,
    characterForKeyboardEvent,
    isKeyup,
} from './helpers.js';
import { PartialKeyupMatcher } from './partial-keyup-matcher.js';

const PLATFORMS = ['darwin', 'freebsd', 'linux', 'sunos', 'win32'];
const OTHER_PLATFORMS = PLATFORMS.filter(
    (platform) => typeof process === 'undefined' || platform !== process.platform
);

export interface KeymapManagerOptions {
    defaultTarget?: HTMLElement | null;
    partialMatchTimeout?: number;
}

export interface HandleKeyboardEventOptions {
    replay?: boolean;
    disabledBindings?: KeyBinding[] | null;
}

interface MatchCandidates {
    partialMatchCandidates: KeyBinding[];
    pendingKeyupMatchCandidates: KeyBinding[];
    exactMatchCandidates: KeyBinding[];
}

function isDirectorySync(filePath: string): boolean {
    try {
        return fs.statSync(filePath).isDirectory();
    } catch {
        return false;
    }
}

function isFileSync(filePath: string): boolean {
    try {
        return fs.statSync(filePath).isFile();
    } catch {
        return false;
    }
}

function listJsonFilesSync(directoryPath: string): string[] {
    return fs
        .readdirSync(directoryPath)
        .filter((entry) => path.extname(entry) === '.json')
        .map((entry) => path.join(directoryPath, entry))
        .sort();
}

function matchesSelector(element: Element, selector: string): boolean {
    if (typeof element.matches === 'function') {
        return element.matches(selector);
    }
    const legacyElement = element as Element & { webkitMatchesSelector?: (s: string) => boolean };
    return typeof legacyElement.webkitMatchesSelector === 'function'
        ? legacyElement.webkitMatchesSelector(selector)
        : false;
}

function isSelectorValid(selector: string): boolean {
    if (!selector || selector.trim().length === 0) {
        return false;
    }
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
        return true;
    }
    const element = document.createElement('div');
    const matchFn =
        typeof element.matches === 'function'
            ? element.matches
            : (element as Element & { webkitMatchesSelector?: (s: string) => boolean })
                  .webkitMatchesSelector;
    if (typeof matchFn !== 'function') {
        return true;
    }
    try {
        matchFn.call(element, selector);
        return true;
    } catch {
        return false;
    }
}

export class KeymapManager implements AtomKeymap.KeymapManager {
    static buildKeydownEvent(
        key: string,
        options?: AtomKeymap.Options.BuildKeyEvent
    ): KeyboardEvent {
        return keydownEvent(key, options);
    }

    static buildKeyupEvent(
        key: string,
        options?: AtomKeymap.Options.BuildKeyEvent
    ): KeyboardEvent {
        return keyupEvent(key, options);
    }

    partialMatchTimeout = 1000;
    defaultTarget: HTMLElement | null = null;

    private pendingPartialMatches: KeyBinding[] | null = null;
    private pendingStateTimeoutHandle: ReturnType<typeof setTimeout> | null = null;
    private readonly pendingKeyupMatcher = new PartialKeyupMatcher();
    private readonly watchSubscriptions: Record<string, Disposable> = {};
    private readonly customKeystrokeResolvers: Array<
        (event: AtomKeymap.Events.AddedKeystrokeResolver) => string
    > = [];

    private emitter = new Emitter();
    private keyBindings: KeyBinding[] = [];
    private queuedKeyboardEvents: KeyboardEvent[] = [];
    private queuedKeystrokes: string[] = [];
    private bindingsToDisable: KeyBinding[] = [];

    constructor(options: KeymapManagerOptions = {}) {
        if (options.defaultTarget !== undefined) {
            this.defaultTarget = options.defaultTarget;
        }
        if (options.partialMatchTimeout !== undefined) {
            this.partialMatchTimeout = options.partialMatchTimeout;
        }
        this.clear();
    }

    clear(): void {
        this.cancelPendingState();
        this.pendingKeyupMatcher.clear();
        this.emitter = new Emitter();
        this.keyBindings = [];
        this.queuedKeyboardEvents = [];
        this.queuedKeystrokes = [];
        this.bindingsToDisable = [];
    }

    destroy(): void {
        this.cancelPendingState();
        this.pendingKeyupMatcher.clear();
        for (const filePath of Object.keys(this.watchSubscriptions)) {
            this.watchSubscriptions[filePath].dispose();
        }
    }

    // -------------------------------------------------------------------------
    // Event Subscription
    // -------------------------------------------------------------------------

    onDidMatchBinding(
        callback: (event: AtomKeymap.Events.FullKeybindingMatch) => void
    ): Disposable {
        return this.emitter.on('did-match-binding', callback);
    }

    onDidPartiallyMatchBindings(
        callback: (event: AtomKeymap.Events.PartialKeybindingMatch) => void
    ): Disposable {
        return this.emitter.on('did-partially-match-binding', callback);
    }

    onDidFailToMatchBinding(
        callback: (event: AtomKeymap.Events.FailedKeybindingMatch) => void
    ): Disposable {
        return this.emitter.on('did-fail-to-match-binding', callback);
    }

    onDidReloadKeymap(callback: (event: AtomKeymap.Events.KeymapLoaded) => void): Disposable {
        return this.emitter.on('did-reload-keymap', callback);
    }

    onDidUnloadKeymap(callback: (event: AtomKeymap.Events.KeymapLoaded) => void): Disposable {
        return this.emitter.on('did-unload-keymap', callback);
    }

    onDidFailToReadFile(
        callback: (error: AtomKeymap.Events.FailedKeymapFileRead) => void
    ): Disposable {
        return this.emitter.on('did-fail-to-read-file', callback);
    }

    // -------------------------------------------------------------------------
    // Adding and Removing Bindings
    // -------------------------------------------------------------------------

    build(
        source: string,
        keyBindingsBySelector: Record<string, Record<string, string>>,
        priority = 0,
        throwOnInvalidSelector = true
    ): KeyBinding[] {
        const bindings: KeyBinding[] = [];

        for (const [selector, keyBindings] of Object.entries(keyBindingsBySelector)) {
            if (throwOnInvalidSelector && !isSelectorValid(selector.replace(/!important/g, ''))) {
                console.warn(
                    `Encountered an invalid selector adding key bindings from '${source}': '${selector}'`
                );
                continue;
            }

            if (typeof keyBindings !== 'object' || keyBindings === null || Array.isArray(keyBindings)) {
                console.warn(
                    `Encountered an invalid key binding when adding key bindings from '${source}' '${String(keyBindings)}'`
                );
                continue;
            }

            for (const [keystrokes, rawCommand] of Object.entries(keyBindings)) {
                const command = rawCommand != null ? String(rawCommand) : '';
                if (command.length === 0) {
                    console.warn(
                        `Empty command for binding: \`${selector}\` \`${keystrokes}\` in ${source}`
                    );
                    continue;
                }

                const normalizedKeystrokes = normalizeKeystrokes(keystrokes);
                if (normalizedKeystrokes) {
                    bindings.push(
                        new KeyBinding(source, command, normalizedKeystrokes, selector, priority)
                    );
                } else {
                    console.warn(
                        `Invalid keystroke sequence for binding: \`${keystrokes}: ${command}\` in ${source}`
                    );
                }
            }
        }

        return bindings;
    }

    add(
        source: string,
        keyBindingsBySelector: Record<string, Record<string, string>>,
        priority = 0,
        throwOnInvalidSelector = true
    ): Disposable {
        const addedKeyBindings = this.build(
            source,
            keyBindingsBySelector,
            priority,
            throwOnInvalidSelector
        );
        this.keyBindings.push(...addedKeyBindings);

        return new Disposable(() => {
            for (const keyBinding of addedKeyBindings) {
                const index = this.keyBindings.indexOf(keyBinding);
                if (index !== -1) {
                    this.keyBindings.splice(index, 1);
                }
            }
        });
    }

    removeBindingsFromSource(source: string): void {
        this.keyBindings = this.keyBindings.filter((keyBinding) => keyBinding.source !== source);
    }

    // -------------------------------------------------------------------------
    // Accessing Bindings
    // -------------------------------------------------------------------------

    getKeyBindings(): KeyBinding[] {
        return this.keyBindings.slice();
    }

    findKeyBindings(
        params: {
            keystrokes?: string;
            command?: string;
            target?: Element;
            keyBindings?: AtomKeymap.KeyBinding[];
        } = {}
    ): KeyBinding[] {
        const { keystrokes, command, target, keyBindings } = params;
        let bindings = (keyBindings ?? this.keyBindings) as KeyBinding[];

        if (command != null) {
            bindings = bindings.filter((binding) => binding.command === command);
        }
        if (keystrokes != null) {
            bindings = bindings.filter((binding) => binding.keystrokes === keystrokes);
        }

        if (target != null) {
            const candidateBindings = bindings;
            bindings = [];
            let element: Element | null = target;

            while (
                element != null &&
                (typeof document === 'undefined' || element !== (document as unknown as Element))
            ) {
                const currentElement = element;
                const matchingBindings = candidateBindings
                    .filter((binding) => matchesSelector(currentElement, binding.selector))
                    .sort((a, b) => a.compare(b));
                bindings.push(...matchingBindings);
                element = element.parentElement;
            }
        }

        return bindings;
    }

    // -------------------------------------------------------------------------
    // Managing Keymap Files
    // -------------------------------------------------------------------------

    loadKeymap(
        bindingsPath: string,
        options?: {
            checkIfDirectory?: boolean;
            suppressErrors?: boolean;
            watch?: boolean;
            priority?: number;
        }
    ): void {
        const checkIfDirectory = options?.checkIfDirectory ?? true;

        if (checkIfDirectory && isDirectorySync(bindingsPath)) {
            for (const filePath of listJsonFilesSync(bindingsPath)) {
                if (this.filePathMatchesPlatform(filePath)) {
                    this.loadKeymap(filePath, { checkIfDirectory: false });
                }
            }
        } else {
            const bindings = this.readKeymap(bindingsPath, options?.suppressErrors);
            if (bindings) {
                this.add(bindingsPath, bindings, options?.priority);
            }
            if (options?.watch) {
                this.watchKeymap(bindingsPath, { priority: options.priority ?? 0 });
            }
        }
    }

    watchKeymap(_filePath: string, _options?: { priority?: number }): void {
        // File watching is intentionally a no-op in CAD runtime environments.
    }

    reloadKeymap(filePath: string, options?: { priority?: number }): void {
        if (isFileSync(filePath)) {
            const bindings = this.readKeymap(filePath, true);
            if (bindings !== undefined) {
                this.removeBindingsFromSource(filePath);
                this.add(filePath, bindings, options?.priority);
                this.emitter.emit('did-reload-keymap', { path: filePath });
            }
        } else {
            this.removeBindingsFromSource(filePath);
            this.emitter.emit('did-unload-keymap', { path: filePath });
        }
    }

    readKeymap(
        filePath: string,
        suppressErrors = false
    ): Record<string, Record<string, string>> | undefined {
        if (suppressErrors) {
            try {
                return JSON.parse(fs.readFileSync(filePath, 'utf8'));
            } catch (err) {
                const error = err as Error;
                console.warn(
                    `Failed to reload key bindings file: ${filePath}`,
                    error.stack ?? error
                );
                this.emitter.emit('did-fail-to-read-file', error);
                return undefined;
            }
        }
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }

    filePathMatchesPlatform(filePath: string): boolean {
        const otherPlatforms = this.getOtherPlatforms();
        const components = path.basename(filePath).split('.').slice(0, -1);
        return !components.some((component) => otherPlatforms.includes(component));
    }

    // -------------------------------------------------------------------------
    // Managing Keyboard Events
    // -------------------------------------------------------------------------

    handleKeyboardEvent(event: KeyboardEvent, options: HandleKeyboardEventOptions = {}): void {
        const { replay, disabledBindings } = options;

        if (event.keyCode === 229 && event.key !== 'Dead') {
            return;
        }

        const keystroke = this.keystrokeForKeyboardEvent(event);
        if (
            event.type === 'keydown' &&
            this.queuedKeystrokes.length > 0 &&
            isBareModifier(keystroke)
        ) {
            event.preventDefault();
            return;
        }

        this.queuedKeystrokes.push(keystroke);
        this.queuedKeyboardEvents.push(event);

        const keystrokes = this.queuedKeystrokes.join(' ');
        let target = event.target as Element | null;
        if (
            (target == null || (typeof document !== 'undefined' && target === document.body)) &&
            this.defaultTarget != null
        ) {
            target = this.defaultTarget;
        }

        const {
            partialMatchCandidates,
            pendingKeyupMatchCandidates,
            exactMatchCandidates: initialExactCandidates,
        } = this.findMatchCandidates(this.queuedKeystrokes, disabledBindings);

        let exactMatchCandidates = initialExactCandidates;
        let dispatchedExactMatch: KeyBinding | null = null;
        let lastExactMatchCandidate: KeyBinding | undefined;

        const partialMatches = this.findPartialMatches(partialMatchCandidates, target);

        if (this.pendingPartialMatches != null) {
            const liveMatches = new Set<KeyBinding>([...partialMatches, ...exactMatchCandidates]);
            for (const binding of this.pendingPartialMatches) {
                if (!liveMatches.has(binding)) {
                    this.bindingsToDisable.push(binding);
                }
            }
        }

        const hasPartialMatches = partialMatches.length > 0;
        let shouldUsePartialMatches = hasPartialMatches;

        if (isKeyup(keystroke)) {
            exactMatchCandidates = exactMatchCandidates.concat(
                this.pendingKeyupMatcher.getMatches(keystroke)
            );
        }

        if (exactMatchCandidates.length > 0 && target != null) {
            let currentTarget: Element | null = target;
            let eventHandled = false;

            while (
                !eventHandled &&
                currentTarget != null &&
                (typeof document === 'undefined' ||
                    currentTarget !== (document as unknown as Element))
            ) {
                const exactMatches = this.findExactMatches(exactMatchCandidates, currentTarget);

                for (const exactMatchCandidate of exactMatches) {
                    lastExactMatchCandidate = exactMatchCandidate;

                    if (exactMatchCandidate.command === 'native!') {
                        shouldUsePartialMatches = false;
                        eventHandled = true;
                        break;
                    }
                    if (exactMatchCandidate.command === 'abort!') {
                        event.preventDefault();
                        eventHandled = true;
                        break;
                    }
                    if (exactMatchCandidate.command === 'unset!') {
                        break;
                    }

                    if (hasPartialMatches) {
                        const allPartialMatchesContainKeyupRemainder = partialMatches.every(
                            (partialMatch) => pendingKeyupMatchCandidates.includes(partialMatch)
                        );
                        if (!allPartialMatchesContainKeyupRemainder) {
                            break;
                        }
                    } else {
                        shouldUsePartialMatches = false;
                    }

                    if (this.dispatchCommandEvent(exactMatchCandidate.command, target, event)) {
                        dispatchedExactMatch = exactMatchCandidate;
                        eventHandled = true;
                        for (const pendingKeyupMatch of pendingKeyupMatchCandidates) {
                            this.pendingKeyupMatcher.addPendingMatch(pendingKeyupMatch);
                        }
                        break;
                    }
                }

                currentTarget = currentTarget.parentElement;
            }
        }

        if (dispatchedExactMatch != null) {
            this.emitter.emit('did-match-binding', {
                keystrokes,
                eventType: event.type,
                binding: dispatchedExactMatch,
                keyboardEventTarget: target,
            });
        } else if (hasPartialMatches && shouldUsePartialMatches) {
            event.preventDefault();
            this.emitter.emit('did-partially-match-binding', {
                keystrokes,
                eventType: event.type,
                partiallyMatchedBindings: partialMatches,
                keyboardEventTarget: target,
            });
        } else if (dispatchedExactMatch == null && !hasPartialMatches) {
            this.emitter.emit('did-fail-to-match-binding', {
                keystrokes,
                eventType: event.type,
                keyboardEventTarget: target,
            });
            if (event.defaultPrevented && event.type === 'keydown') {
                this.simulateTextInput(event);
            }
        }

        if (dispatchedExactMatch) {
            this.bindingsToDisable.push(dispatchedExactMatch);
        }

        if (hasPartialMatches && shouldUsePartialMatches) {
            let enableTimeout =
                this.pendingStateTimeoutHandle != null ||
                lastExactMatchCandidate != null ||
                characterForKeyboardEvent(this.queuedKeyboardEvents[0]) != null;

            if (replay) {
                enableTimeout = false;
            }
            this.enterPendingState(partialMatches, enableTimeout);
        } else if (
            dispatchedExactMatch == null &&
            !hasPartialMatches &&
            this.pendingPartialMatches != null
        ) {
            this.terminatePendingState();
        } else {
            this.clearQueuedKeystrokes();
        }
    }

    keystrokeForKeyboardEvent(event: KeyboardEvent): string {
        return keystrokeForKeyboardEvent(event, this.customKeystrokeResolvers);
    }

    addKeystrokeResolver(
        resolver: (event: AtomKeymap.Events.AddedKeystrokeResolver) => string
    ): Disposable {
        this.customKeystrokeResolvers.push(resolver);
        return new Disposable(() => {
            const index = this.customKeystrokeResolvers.indexOf(resolver);
            if (index >= 0) {
                this.customKeystrokeResolvers.splice(index, 1);
            }
        });
    }

    getPartialMatchTimeout(): number {
        return this.partialMatchTimeout;
    }

    clearQueuedKeystrokes(): void {
        this.queuedKeyboardEvents = [];
        this.queuedKeystrokes = [];
        this.bindingsToDisable = [];
    }

    // -------------------------------------------------------------------------
    // Private Helpers
    // -------------------------------------------------------------------------

    private simulateTextInput(keydownEvent: KeyboardEvent): void {
        const character = characterForKeyboardEvent(keydownEvent);
        if (!character || typeof document === 'undefined') return;

        try {
            const textInputEvent = document.createEvent('TextEvent') as UIEvent & {
                initTextEvent?: (
                    typeArg: string,
                    canBubbleArg: boolean,
                    cancelableArg: boolean,
                    viewArg: Window | null,
                    dataArg: string
                ) => void;
            };
            if (typeof textInputEvent.initTextEvent !== 'function') return;
            textInputEvent.initTextEvent('textInput', true, true, window, character);

            const composed =
                typeof keydownEvent.composedPath === 'function'
                    ? keydownEvent.composedPath()
                    : undefined;
            const eventWithPath = keydownEvent as KeyboardEvent & { path?: EventTarget[] };
            const dispatchTarget = composed?.[0] ?? eventWithPath.path?.[0] ?? keydownEvent.target;
            dispatchTarget?.dispatchEvent(textInputEvent);
        } catch {
            // TextEvent is deprecated and unsupported in some environments (e.g. jsdom).
        }
    }

    private getOtherPlatforms(): string[] {
        return OTHER_PLATFORMS;
    }

    private findMatchCandidates(
        keystrokeArray: string[],
        disabledBindings?: KeyBinding[] | null
    ): MatchCandidates {
        const partialMatchCandidates: KeyBinding[] = [];
        const exactMatchCandidates: KeyBinding[] = [];
        const pendingKeyupMatchCandidates: KeyBinding[] = [];
        const disabledBindingSet = new Set(disabledBindings ?? []);

        for (const binding of this.keyBindings) {
            if (disabledBindingSet.has(binding)) {
                continue;
            }

            const doesMatch = binding.matchesKeystrokes(keystrokeArray);
            if (doesMatch === MATCH_TYPES.EXACT) {
                exactMatchCandidates.push(binding);
            } else if (doesMatch === MATCH_TYPES.PARTIAL) {
                partialMatchCandidates.push(binding);
            } else if (doesMatch === MATCH_TYPES.PENDING_KEYUP) {
                partialMatchCandidates.push(binding);
                pendingKeyupMatchCandidates.push(binding);
            }
        }

        return {
            partialMatchCandidates,
            pendingKeyupMatchCandidates,
            exactMatchCandidates,
        };
    }

    private findPartialMatches(
        partialMatchCandidates: KeyBinding[],
        target: Element | null
    ): KeyBinding[] {
        const partialMatches: KeyBinding[] = [];
        const ignoreKeystrokes = new Set<string>();

        for (const binding of partialMatchCandidates) {
            if (binding.command === 'unset!') {
                ignoreKeystrokes.add(binding.keystrokes);
            }
        }

        let candidates = partialMatchCandidates;
        let currentTarget: Element | null = target;

        while (
            candidates.length > 0 &&
            currentTarget != null &&
            (typeof document === 'undefined' ||
                currentTarget !== (document as unknown as Element))
        ) {
            const element = currentTarget;
            candidates = candidates.filter((binding) => {
                if (
                    !ignoreKeystrokes.has(binding.keystrokes) &&
                    matchesSelector(element, binding.selector)
                ) {
                    partialMatches.push(binding);
                    return false;
                }
                return true;
            });
            currentTarget = currentTarget.parentElement;
        }

        return partialMatches.sort((a, b) => b.keystrokeCount - a.keystrokeCount);
    }

    private findExactMatches(exactMatchCandidates: KeyBinding[], target: Element): KeyBinding[] {
        return exactMatchCandidates
            .filter((binding) => matchesSelector(target, binding.selector))
            .sort((a, b) => a.compare(b));
    }

    private enterPendingState(pendingPartialMatches: KeyBinding[], enableTimeout: boolean): void {
        if (this.pendingStateTimeoutHandle != null) {
            this.cancelPendingState();
        }
        this.pendingPartialMatches = pendingPartialMatches;
        if (enableTimeout) {
            this.pendingStateTimeoutHandle = setTimeout(
                () => this.terminatePendingState(true),
                this.partialMatchTimeout
            );
        }
    }

    private cancelPendingState(): void {
        if (this.pendingStateTimeoutHandle != null) {
            clearTimeout(this.pendingStateTimeoutHandle);
        }
        this.pendingStateTimeoutHandle = null;
        this.pendingPartialMatches = null;
    }

    private terminatePendingState(fromTimeout = false): void {
        let bindingsToDisable: KeyBinding[] | null = (this.pendingPartialMatches ?? []).concat(
            this.bindingsToDisable
        );
        const eventsToReplay = this.queuedKeyboardEvents;

        this.cancelPendingState();
        this.clearQueuedKeystrokes();

        const keyEventOptions: HandleKeyboardEventOptions = {
            replay: true,
            disabledBindings: bindingsToDisable,
        };

        for (const event of eventsToReplay) {
            keyEventOptions.disabledBindings = bindingsToDisable;
            this.handleKeyboardEvent(event, keyEventOptions);
            if (bindingsToDisable != null && this.pendingPartialMatches == null) {
                bindingsToDisable = null;
            }
        }

        if (fromTimeout && this.pendingPartialMatches != null) {
            this.terminatePendingState(true);
        }
    }

    private dispatchCommandEvent(
        command: string,
        target: Element,
        keyboardEvent: KeyboardEvent
    ): boolean {
        const commandEvent = new CustomEvent(command, {
            bubbles: true,
            cancelable: true,
        }) as unknown as CommandEvent;

        Object.setPrototypeOf(commandEvent, CommandEvent.prototype);
        commandEvent.originalEvent = keyboardEvent;

        if (
            typeof document !== 'undefined' &&
            typeof document.contains === 'function' &&
            document.contains(target as Node)
        ) {
            target.dispatchEvent(commandEvent);
        } else {
            this.simulateBubblingOnDetachedTarget(target, commandEvent);
        }

        const { keyBindingAborted } = commandEvent;
        if (!keyBindingAborted) {
            keyboardEvent.preventDefault();
        }
        return !keyBindingAborted;
    }

    private simulateBubblingOnDetachedTarget(target: Element, commandEvent: CommandEvent): void {
        let currentTarget: EventTarget | null = target;

        Object.defineProperty(commandEvent, 'target', {
            configurable: true,
            get: () => target,
        });
        Object.defineProperty(commandEvent, 'currentTarget', {
            configurable: true,
            get: () => currentTarget,
        });

        while (currentTarget != null) {
            currentTarget.dispatchEvent(commandEvent);
            if (commandEvent.propagationStopped) {
                break;
            }
            if (typeof window !== 'undefined' && currentTarget === window) {
                break;
            }
            currentTarget =
                (currentTarget as Node).parentNode ??
                (typeof window !== 'undefined' ? window : null);
        }
    }
}

export default KeymapManager;
