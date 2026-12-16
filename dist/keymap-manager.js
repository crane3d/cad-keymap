"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.KeymapManager = void 0;
require("./types");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const event_kit_1 = require("event-kit");
const key_binding_js_1 = require("./key-binding.js");
const command_event_js_1 = require("./command-event.js");
const helpers_js_1 = require("./helpers.js");
const partial_keyup_matcher_js_1 = require("./partial-keyup-matcher.js");
const PLATFORMS = ['darwin', 'freebsd', 'linux', 'sunos', 'win32'];
const OTHER_PLATFORMS = PLATFORMS.filter((platform) => typeof process === 'undefined' || platform !== process.platform);
function isDirectorySync(filePath) {
    try {
        return fs.statSync(filePath).isDirectory();
    }
    catch {
        return false;
    }
}
function isFileSync(filePath) {
    try {
        return fs.statSync(filePath).isFile();
    }
    catch {
        return false;
    }
}
function listJsonFilesSync(directoryPath) {
    return fs
        .readdirSync(directoryPath)
        .filter((entry) => path.extname(entry) === '.json')
        .map((entry) => path.join(directoryPath, entry))
        .sort();
}
function matchesSelector(element, selector) {
    if (typeof element.matches === 'function') {
        return element.matches(selector);
    }
    const legacyElement = element;
    return typeof legacyElement.webkitMatchesSelector === 'function'
        ? legacyElement.webkitMatchesSelector(selector)
        : false;
}
function isSelectorValid(selector) {
    if (!selector || selector.trim().length === 0) {
        return false;
    }
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
        return true;
    }
    const element = document.createElement('div');
    const matchFn = typeof element.matches === 'function'
        ? element.matches
        : element
            .webkitMatchesSelector;
    if (typeof matchFn !== 'function') {
        return true;
    }
    try {
        matchFn.call(element, selector);
        return true;
    }
    catch {
        return false;
    }
}
class KeymapManager {
    static buildKeydownEvent(key, options) {
        return (0, helpers_js_1.keydownEvent)(key, options);
    }
    static buildKeyupEvent(key, options) {
        return (0, helpers_js_1.keyupEvent)(key, options);
    }
    partialMatchTimeout = 1000;
    defaultTarget = null;
    pendingPartialMatches = null;
    pendingStateTimeoutHandle = null;
    pendingKeyupMatcher = new partial_keyup_matcher_js_1.PartialKeyupMatcher();
    watchSubscriptions = {};
    customKeystrokeResolvers = [];
    emitter = new event_kit_1.Emitter();
    keyBindings = [];
    queuedKeyboardEvents = [];
    queuedKeystrokes = [];
    bindingsToDisable = [];
    constructor(options = {}) {
        if (options.defaultTarget !== undefined) {
            this.defaultTarget = options.defaultTarget;
        }
        if (options.partialMatchTimeout !== undefined) {
            this.partialMatchTimeout = options.partialMatchTimeout;
        }
        this.clear();
    }
    clear() {
        this.cancelPendingState();
        this.pendingKeyupMatcher.clear();
        this.emitter = new event_kit_1.Emitter();
        this.keyBindings = [];
        this.queuedKeyboardEvents = [];
        this.queuedKeystrokes = [];
        this.bindingsToDisable = [];
    }
    destroy() {
        this.cancelPendingState();
        this.pendingKeyupMatcher.clear();
        for (const filePath of Object.keys(this.watchSubscriptions)) {
            this.watchSubscriptions[filePath].dispose();
        }
    }
    // -------------------------------------------------------------------------
    // Event Subscription
    // -------------------------------------------------------------------------
    onDidMatchBinding(callback) {
        return this.emitter.on('did-match-binding', callback);
    }
    onDidPartiallyMatchBindings(callback) {
        return this.emitter.on('did-partially-match-binding', callback);
    }
    onDidFailToMatchBinding(callback) {
        return this.emitter.on('did-fail-to-match-binding', callback);
    }
    onDidReloadKeymap(callback) {
        return this.emitter.on('did-reload-keymap', callback);
    }
    onDidUnloadKeymap(callback) {
        return this.emitter.on('did-unload-keymap', callback);
    }
    onDidFailToReadFile(callback) {
        return this.emitter.on('did-fail-to-read-file', callback);
    }
    // -------------------------------------------------------------------------
    // Adding and Removing Bindings
    // -------------------------------------------------------------------------
    build(source, keyBindingsBySelector, priority = 0, throwOnInvalidSelector = true) {
        const bindings = [];
        for (const [selector, keyBindings] of Object.entries(keyBindingsBySelector)) {
            if (throwOnInvalidSelector && !isSelectorValid(selector.replace(/!important/g, ''))) {
                console.warn(`Encountered an invalid selector adding key bindings from '${source}': '${selector}'`);
                continue;
            }
            if (typeof keyBindings !== 'object' || keyBindings === null || Array.isArray(keyBindings)) {
                console.warn(`Encountered an invalid key binding when adding key bindings from '${source}' '${String(keyBindings)}'`);
                continue;
            }
            for (const [keystrokes, rawCommand] of Object.entries(keyBindings)) {
                const command = rawCommand != null ? String(rawCommand) : '';
                if (command.length === 0) {
                    console.warn(`Empty command for binding: \`${selector}\` \`${keystrokes}\` in ${source}`);
                    continue;
                }
                const normalizedKeystrokes = (0, helpers_js_1.normalizeKeystrokes)(keystrokes);
                if (normalizedKeystrokes) {
                    bindings.push(new key_binding_js_1.KeyBinding(source, command, normalizedKeystrokes, selector, priority));
                }
                else {
                    console.warn(`Invalid keystroke sequence for binding: \`${keystrokes}: ${command}\` in ${source}`);
                }
            }
        }
        return bindings;
    }
    add(source, keyBindingsBySelector, priority = 0, throwOnInvalidSelector = true) {
        const addedKeyBindings = this.build(source, keyBindingsBySelector, priority, throwOnInvalidSelector);
        this.keyBindings.push(...addedKeyBindings);
        return new event_kit_1.Disposable(() => {
            for (const keyBinding of addedKeyBindings) {
                const index = this.keyBindings.indexOf(keyBinding);
                if (index !== -1) {
                    this.keyBindings.splice(index, 1);
                }
            }
        });
    }
    removeBindingsFromSource(source) {
        this.keyBindings = this.keyBindings.filter((keyBinding) => keyBinding.source !== source);
    }
    // -------------------------------------------------------------------------
    // Accessing Bindings
    // -------------------------------------------------------------------------
    getKeyBindings() {
        return this.keyBindings.slice();
    }
    findKeyBindings(params = {}) {
        const { keystrokes, command, target, keyBindings } = params;
        let bindings = (keyBindings ?? this.keyBindings);
        if (command != null) {
            bindings = bindings.filter((binding) => binding.command === command);
        }
        if (keystrokes != null) {
            bindings = bindings.filter((binding) => binding.keystrokes === keystrokes);
        }
        if (target != null) {
            const candidateBindings = bindings;
            bindings = [];
            let element = target;
            while (element != null &&
                (typeof document === 'undefined' || element !== document)) {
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
    loadKeymap(bindingsPath, options) {
        const checkIfDirectory = options?.checkIfDirectory ?? true;
        if (checkIfDirectory && isDirectorySync(bindingsPath)) {
            for (const filePath of listJsonFilesSync(bindingsPath)) {
                if (this.filePathMatchesPlatform(filePath)) {
                    this.loadKeymap(filePath, { checkIfDirectory: false });
                }
            }
        }
        else {
            const bindings = this.readKeymap(bindingsPath, options?.suppressErrors);
            if (bindings) {
                this.add(bindingsPath, bindings, options?.priority);
            }
            if (options?.watch) {
                this.watchKeymap(bindingsPath, { priority: options.priority ?? 0 });
            }
        }
    }
    watchKeymap(_filePath, _options) {
        // File watching is intentionally a no-op in CAD runtime environments.
    }
    reloadKeymap(filePath, options) {
        if (isFileSync(filePath)) {
            const bindings = this.readKeymap(filePath, true);
            if (bindings !== undefined) {
                this.removeBindingsFromSource(filePath);
                this.add(filePath, bindings, options?.priority);
                this.emitter.emit('did-reload-keymap', { path: filePath });
            }
        }
        else {
            this.removeBindingsFromSource(filePath);
            this.emitter.emit('did-unload-keymap', { path: filePath });
        }
    }
    readKeymap(filePath, suppressErrors = false) {
        if (suppressErrors) {
            try {
                return JSON.parse(fs.readFileSync(filePath, 'utf8'));
            }
            catch (err) {
                const error = err;
                console.warn(`Failed to reload key bindings file: ${filePath}`, error.stack ?? error);
                this.emitter.emit('did-fail-to-read-file', error);
                return undefined;
            }
        }
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
    filePathMatchesPlatform(filePath) {
        const otherPlatforms = this.getOtherPlatforms();
        const components = path.basename(filePath).split('.').slice(0, -1);
        return !components.some((component) => otherPlatforms.includes(component));
    }
    // -------------------------------------------------------------------------
    // Managing Keyboard Events
    // -------------------------------------------------------------------------
    handleKeyboardEvent(event, options = {}) {
        const { replay, disabledBindings } = options;
        if (event.keyCode === 229 && event.key !== 'Dead') {
            return;
        }
        const keystroke = this.keystrokeForKeyboardEvent(event);
        if (event.type === 'keydown' &&
            this.queuedKeystrokes.length > 0 &&
            (0, helpers_js_1.isBareModifier)(keystroke)) {
            event.preventDefault();
            return;
        }
        this.queuedKeystrokes.push(keystroke);
        this.queuedKeyboardEvents.push(event);
        const keystrokes = this.queuedKeystrokes.join(' ');
        let target = event.target;
        if ((target == null || (typeof document !== 'undefined' && target === document.body)) &&
            this.defaultTarget != null) {
            target = this.defaultTarget;
        }
        const { partialMatchCandidates, pendingKeyupMatchCandidates, exactMatchCandidates: initialExactCandidates, } = this.findMatchCandidates(this.queuedKeystrokes, disabledBindings);
        let exactMatchCandidates = initialExactCandidates;
        let dispatchedExactMatch = null;
        let lastExactMatchCandidate;
        const partialMatches = this.findPartialMatches(partialMatchCandidates, target);
        if (this.pendingPartialMatches != null) {
            const liveMatches = new Set([...partialMatches, ...exactMatchCandidates]);
            for (const binding of this.pendingPartialMatches) {
                if (!liveMatches.has(binding)) {
                    this.bindingsToDisable.push(binding);
                }
            }
        }
        const hasPartialMatches = partialMatches.length > 0;
        let shouldUsePartialMatches = hasPartialMatches;
        if ((0, helpers_js_1.isKeyup)(keystroke)) {
            exactMatchCandidates = exactMatchCandidates.concat(this.pendingKeyupMatcher.getMatches(keystroke));
        }
        if (exactMatchCandidates.length > 0 && target != null) {
            let currentTarget = target;
            let eventHandled = false;
            while (!eventHandled &&
                currentTarget != null &&
                (typeof document === 'undefined' ||
                    currentTarget !== document)) {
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
                        const allPartialMatchesContainKeyupRemainder = partialMatches.every((partialMatch) => pendingKeyupMatchCandidates.includes(partialMatch));
                        if (!allPartialMatchesContainKeyupRemainder) {
                            break;
                        }
                    }
                    else {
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
        }
        else if (hasPartialMatches && shouldUsePartialMatches) {
            event.preventDefault();
            this.emitter.emit('did-partially-match-binding', {
                keystrokes,
                eventType: event.type,
                partiallyMatchedBindings: partialMatches,
                keyboardEventTarget: target,
            });
        }
        else if (dispatchedExactMatch == null && !hasPartialMatches) {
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
            let enableTimeout = this.pendingStateTimeoutHandle != null ||
                lastExactMatchCandidate != null ||
                (0, helpers_js_1.characterForKeyboardEvent)(this.queuedKeyboardEvents[0]) != null;
            if (replay) {
                enableTimeout = false;
            }
            this.enterPendingState(partialMatches, enableTimeout);
        }
        else if (dispatchedExactMatch == null &&
            !hasPartialMatches &&
            this.pendingPartialMatches != null) {
            this.terminatePendingState();
        }
        else {
            this.clearQueuedKeystrokes();
        }
    }
    keystrokeForKeyboardEvent(event) {
        return (0, helpers_js_1.keystrokeForKeyboardEvent)(event, this.customKeystrokeResolvers);
    }
    addKeystrokeResolver(resolver) {
        this.customKeystrokeResolvers.push(resolver);
        return new event_kit_1.Disposable(() => {
            const index = this.customKeystrokeResolvers.indexOf(resolver);
            if (index >= 0) {
                this.customKeystrokeResolvers.splice(index, 1);
            }
        });
    }
    getPartialMatchTimeout() {
        return this.partialMatchTimeout;
    }
    clearQueuedKeystrokes() {
        this.queuedKeyboardEvents = [];
        this.queuedKeystrokes = [];
        this.bindingsToDisable = [];
    }
    // -------------------------------------------------------------------------
    // Private Helpers
    // -------------------------------------------------------------------------
    simulateTextInput(keydownEvent) {
        const character = (0, helpers_js_1.characterForKeyboardEvent)(keydownEvent);
        if (!character || typeof document === 'undefined')
            return;
        try {
            const textInputEvent = document.createEvent('TextEvent');
            if (typeof textInputEvent.initTextEvent !== 'function')
                return;
            textInputEvent.initTextEvent('textInput', true, true, window, character);
            const composed = typeof keydownEvent.composedPath === 'function'
                ? keydownEvent.composedPath()
                : undefined;
            const eventWithPath = keydownEvent;
            const dispatchTarget = composed?.[0] ?? eventWithPath.path?.[0] ?? keydownEvent.target;
            dispatchTarget?.dispatchEvent(textInputEvent);
        }
        catch {
            // TextEvent is deprecated and unsupported in some environments (e.g. jsdom).
        }
    }
    getOtherPlatforms() {
        return OTHER_PLATFORMS;
    }
    findMatchCandidates(keystrokeArray, disabledBindings) {
        const partialMatchCandidates = [];
        const exactMatchCandidates = [];
        const pendingKeyupMatchCandidates = [];
        const disabledBindingSet = new Set(disabledBindings ?? []);
        for (const binding of this.keyBindings) {
            if (disabledBindingSet.has(binding)) {
                continue;
            }
            const doesMatch = binding.matchesKeystrokes(keystrokeArray);
            if (doesMatch === key_binding_js_1.MATCH_TYPES.EXACT) {
                exactMatchCandidates.push(binding);
            }
            else if (doesMatch === key_binding_js_1.MATCH_TYPES.PARTIAL) {
                partialMatchCandidates.push(binding);
            }
            else if (doesMatch === key_binding_js_1.MATCH_TYPES.PENDING_KEYUP) {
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
    findPartialMatches(partialMatchCandidates, target) {
        const partialMatches = [];
        const ignoreKeystrokes = new Set();
        for (const binding of partialMatchCandidates) {
            if (binding.command === 'unset!') {
                ignoreKeystrokes.add(binding.keystrokes);
            }
        }
        let candidates = partialMatchCandidates;
        let currentTarget = target;
        while (candidates.length > 0 &&
            currentTarget != null &&
            (typeof document === 'undefined' ||
                currentTarget !== document)) {
            const element = currentTarget;
            candidates = candidates.filter((binding) => {
                if (!ignoreKeystrokes.has(binding.keystrokes) &&
                    matchesSelector(element, binding.selector)) {
                    partialMatches.push(binding);
                    return false;
                }
                return true;
            });
            currentTarget = currentTarget.parentElement;
        }
        return partialMatches.sort((a, b) => b.keystrokeCount - a.keystrokeCount);
    }
    findExactMatches(exactMatchCandidates, target) {
        return exactMatchCandidates
            .filter((binding) => matchesSelector(target, binding.selector))
            .sort((a, b) => a.compare(b));
    }
    enterPendingState(pendingPartialMatches, enableTimeout) {
        if (this.pendingStateTimeoutHandle != null) {
            this.cancelPendingState();
        }
        this.pendingPartialMatches = pendingPartialMatches;
        if (enableTimeout) {
            this.pendingStateTimeoutHandle = setTimeout(() => this.terminatePendingState(true), this.partialMatchTimeout);
        }
    }
    cancelPendingState() {
        if (this.pendingStateTimeoutHandle != null) {
            clearTimeout(this.pendingStateTimeoutHandle);
        }
        this.pendingStateTimeoutHandle = null;
        this.pendingPartialMatches = null;
    }
    terminatePendingState(fromTimeout = false) {
        let bindingsToDisable = (this.pendingPartialMatches ?? []).concat(this.bindingsToDisable);
        const eventsToReplay = this.queuedKeyboardEvents;
        this.cancelPendingState();
        this.clearQueuedKeystrokes();
        const keyEventOptions = {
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
    dispatchCommandEvent(command, target, keyboardEvent) {
        const commandEvent = new CustomEvent(command, {
            bubbles: true,
            cancelable: true,
        });
        Object.setPrototypeOf(commandEvent, command_event_js_1.CommandEvent.prototype);
        commandEvent.originalEvent = keyboardEvent;
        if (typeof document !== 'undefined' &&
            typeof document.contains === 'function' &&
            document.contains(target)) {
            target.dispatchEvent(commandEvent);
        }
        else {
            this.simulateBubblingOnDetachedTarget(target, commandEvent);
        }
        const { keyBindingAborted } = commandEvent;
        if (!keyBindingAborted) {
            keyboardEvent.preventDefault();
        }
        return !keyBindingAborted;
    }
    simulateBubblingOnDetachedTarget(target, commandEvent) {
        let currentTarget = target;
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
                currentTarget.parentNode ??
                    (typeof window !== 'undefined' ? window : null);
        }
    }
}
exports.KeymapManager = KeymapManager;
exports.default = KeymapManager;
//# sourceMappingURL=keymap-manager.js.map