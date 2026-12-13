import './types';
/**
 * Custom subclass of CustomEvent providing `abortKeyBinding` and propagation
 * tracking so event bubbling can be simulated for detached DOM elements.
 */
export declare class CommandEvent extends CustomEvent<unknown> implements AtomKeymap.Events.CommandEvent {
    keyBindingAborted: boolean;
    propagationStopped: boolean;
    originalEvent?: KeyboardEvent;
    abortKeyBinding(): void;
    stopPropagation(): void;
    stopImmediatePropagation(): void;
}
export default CommandEvent;
//# sourceMappingURL=command-event.d.ts.map