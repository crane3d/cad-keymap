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

                abortKeyBinding(): void;
                stopPropagation(): void;
                stopImmediatePropagation(): void;
            }

            interface FullKeybindingMatch {
                keystrokes: string;
                binding: KeyBinding;
                keyboardEventTarget: Element;
            }

            interface PartialKeybindingMatch {
                keystrokes: string;
                partiallyMatchedBindings: KeyBinding[];
                keyboardEventTarget: Element;
            }

            interface FailedKeybindingMatch {
                keystrokes: string;
                keyboardEventTarget: Element;
            }

            interface FailedKeymapFileRead {
                message: string;
                stack: string;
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

            matches(keystroke: string): boolean;
            compare(other: KeyBinding): number;
        }

        interface KeymapManager {
            defaultTarget: HTMLElement;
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
                priority?: number
            ): KeyBinding[];

            add(
                source: string,
                bindings: Record<string, Record<string, string>>,
                priority?: number
            ): Disposable;

            getKeyBindings(): KeyBinding[];

            findKeyBindings(params?: {
                keystrokes?: string;
                command?: string;
                target?: Element;
            }): KeyBinding[];

            loadKeymap(
                bindingsPath: string,
                options?: { watch?: boolean; priority?: number }
            ): void;

            watchKeymap(filePath: string, options?: { priority: number }): void;

            handleKeyboardEvent(event: KeyboardEvent): void;
            keystrokeForKeyboardEvent(event: KeyboardEvent): string;
            addKeystrokeResolver(resolver: (event: Events.AddedKeystrokeResolver) => string): Disposable;
            getPartialMatchTimeout(): number;
            clearQueuedKeystrokes(): void;
        }

        interface KeymapManagerStatic {
            buildKeydownEvent(key: string, options?: Options.BuildKeyEvent): KeyboardEvent;
            buildKeyupEvent(key: string, options?: Options.BuildKeyEvent): KeyboardEvent;
            new(options?: { defaultTarget?: HTMLElement }): KeymapManager;
        }
    }
}

export {};
