import './types';
import { Disposable } from 'event-kit';
import { KeyBinding } from './key-binding.js';
export interface KeymapManagerOptions {
    defaultTarget?: HTMLElement | null;
    partialMatchTimeout?: number;
}
export interface HandleKeyboardEventOptions {
    replay?: boolean;
    disabledBindings?: KeyBinding[] | null;
}
export declare class KeymapManager implements AtomKeymap.KeymapManager {
    static buildKeydownEvent(key: string, options?: AtomKeymap.Options.BuildKeyEvent): KeyboardEvent;
    static buildKeyupEvent(key: string, options?: AtomKeymap.Options.BuildKeyEvent): KeyboardEvent;
    partialMatchTimeout: number;
    defaultTarget: HTMLElement | null;
    private pendingPartialMatches;
    private pendingStateTimeoutHandle;
    private readonly pendingKeyupMatcher;
    private readonly watchSubscriptions;
    private readonly customKeystrokeResolvers;
    private emitter;
    private keyBindings;
    private queuedKeyboardEvents;
    private queuedKeystrokes;
    private bindingsToDisable;
    constructor(options?: KeymapManagerOptions);
    clear(): void;
    destroy(): void;
    onDidMatchBinding(callback: (event: AtomKeymap.Events.FullKeybindingMatch) => void): Disposable;
    onDidPartiallyMatchBindings(callback: (event: AtomKeymap.Events.PartialKeybindingMatch) => void): Disposable;
    onDidFailToMatchBinding(callback: (event: AtomKeymap.Events.FailedKeybindingMatch) => void): Disposable;
    onDidReloadKeymap(callback: (event: AtomKeymap.Events.KeymapLoaded) => void): Disposable;
    onDidUnloadKeymap(callback: (event: AtomKeymap.Events.KeymapLoaded) => void): Disposable;
    onDidFailToReadFile(callback: (error: AtomKeymap.Events.FailedKeymapFileRead) => void): Disposable;
    build(source: string, keyBindingsBySelector: Record<string, Record<string, string>>, priority?: number, throwOnInvalidSelector?: boolean): KeyBinding[];
    add(source: string, keyBindingsBySelector: Record<string, Record<string, string>>, priority?: number, throwOnInvalidSelector?: boolean): Disposable;
    removeBindingsFromSource(source: string): void;
    getKeyBindings(): KeyBinding[];
    findKeyBindings(params?: {
        keystrokes?: string;
        command?: string;
        target?: Element;
        keyBindings?: AtomKeymap.KeyBinding[];
    }): KeyBinding[];
    loadKeymap(bindingsPath: string, options?: {
        checkIfDirectory?: boolean;
        suppressErrors?: boolean;
        watch?: boolean;
        priority?: number;
    }): void;
    watchKeymap(_filePath: string, _options?: {
        priority?: number;
    }): void;
    reloadKeymap(filePath: string, options?: {
        priority?: number;
    }): void;
    readKeymap(filePath: string, suppressErrors?: boolean): Record<string, Record<string, string>> | undefined;
    filePathMatchesPlatform(filePath: string): boolean;
    handleKeyboardEvent(event: KeyboardEvent, options?: HandleKeyboardEventOptions): void;
    keystrokeForKeyboardEvent(event: KeyboardEvent): string;
    addKeystrokeResolver(resolver: (event: AtomKeymap.Events.AddedKeystrokeResolver) => string): Disposable;
    getPartialMatchTimeout(): number;
    clearQueuedKeystrokes(): void;
    private simulateTextInput;
    private getOtherPlatforms;
    private findMatchCandidates;
    private findPartialMatches;
    private findExactMatches;
    private enterPendingState;
    private cancelPendingState;
    private terminatePendingState;
    private dispatchCommandEvent;
    private simulateBubblingOnDetachedTarget;
}
export default KeymapManager;
//# sourceMappingURL=keymap-manager.d.ts.map