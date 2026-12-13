import { Disposable } from 'event-kit';

declare global {
    namespace AtomKeymap {
        /**
         * The event objects passed into callbacks provided to specific API calls.
         */
        namespace Events {
            interface CommandEvent extends CustomEvent {
                keyBindingAborted: boolean;
                propagationStopped: boolean;
                originalEvent?: KeyboardEvent;

                abortKeyBinding(): void;
                stopPropagation(): void;
                stopImmediatePropagation(): void;
            }

            interface FullKeybindingMatch {
                keystrokes: string;
                eventType?: string;
                binding: KeyBinding;
                keyboardEventTarget: Element;
            }

            interface PartialKeybindingMatch {
                keystrokes: string;
                eventType?: string;
                partiallyMatchedBindings: KeyBinding[];
                keyboardEventTarget: Element;
            }

            interface FailedKeybindingMatch {
                keystrokes: string;
                eventType?: string;
                keyboardEventTarget: Element;
            }

            interface FailedKeymapFileRead {
                message: string;
                stack?: string;
            }

            interface KeymapLoaded {
                path: string;
            }

            interface AddedKeystrokeResolver {
                keystroke: string;
                event: KeyboardEvent;
                layoutName: string;
                keymap: Record<string, unknown>;
            }
        }

        namespace Options {
            interface BuildKeyEvent {
                ctrl?: boolean;
                alt?: boolean;
                shift?: boolean;
                cmd?: boolean;
                which?: number;
                keyCode?: number;
                location?: number;
                target?: Element;
            }
        }

        interface KeyBinding {
            enabled: boolean;
            source: string;
            command: string;
            keystrokes: string;
            keystrokeArray: string[];
            keystrokeCount: number;
            selector: string;
            specificity: number;
            priority: number;
            index: number;

            matches(keystroke: string): boolean;
            compare(other: KeyBinding): number;
        }

        interface KeymapManager {
            defaultTarget: HTMLElement | null;
            partialMatchTimeout: number;

            clear(): void;
            destroy(): void;

            onDidMatchBinding(callback: (event: Events.FullKeybindingMatch) => void): Disposable;
            onDidPartiallyMatchBindings(callback: (event: Events.PartialKeybindingMatch) => void): Disposable;
            onDidFailToMatchBinding(callback: (event: Events.FailedKeybindingMatch) => void): Disposable;
            onDidReloadKeymap(callback: (event: Events.KeymapLoaded) => void): Disposable;
            onDidUnloadKeymap(callback: (event: Events.KeymapLoaded) => void): Disposable;
            onDidFailToReadFile(callback: (error: Events.FailedKeymapFileRead) => void): Disposable;

            build(
                source: string,
                bindings: Record<string, Record<string, string>>,
                priority?: number,
                throwOnInvalidSelector?: boolean
            ): KeyBinding[];

            add(
                source: string,
                bindings: Record<string, Record<string, string>>,
                priority?: number,
                throwOnInvalidSelector?: boolean
            ): Disposable;

            removeBindingsFromSource(source: string): void;

            getKeyBindings(): KeyBinding[];

            findKeyBindings(params?: {
                keystrokes?: string;
                command?: string;
                target?: Element;
                keyBindings?: KeyBinding[];
            }): KeyBinding[];

            loadKeymap(
                bindingsPath: string,
                options?: {
                    checkIfDirectory?: boolean;
                    suppressErrors?: boolean;
                    watch?: boolean;
                    priority?: number;
                }
            ): void;

            watchKeymap(filePath: string, options?: { priority?: number }): void;
            reloadKeymap(filePath: string, options?: { priority?: number }): void;
            readKeymap(
                filePath: string,
                suppressErrors?: boolean
            ): Record<string, Record<string, string>> | undefined;

            handleKeyboardEvent(
                event: KeyboardEvent,
                options?: { replay?: boolean; disabledBindings?: KeyBinding[] | null }
            ): void;
            keystrokeForKeyboardEvent(event: KeyboardEvent): string;
            addKeystrokeResolver(resolver: (event: Events.AddedKeystrokeResolver) => string): Disposable;
            getPartialMatchTimeout(): number;
            clearQueuedKeystrokes(): void;
        }

        interface KeymapManagerStatic {
            buildKeydownEvent(key: string, options?: Options.BuildKeyEvent): KeyboardEvent;
            buildKeyupEvent(key: string, options?: Options.BuildKeyEvent): KeyboardEvent;
            new(options?: { defaultTarget?: HTMLElement | null; partialMatchTimeout?: number }): KeymapManager;
        }
    }
}

export {};
