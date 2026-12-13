/**
 * Custom subclass of CustomEvent providing `abortKeyBinding` and propagation
 * tracking so event bubbling can be simulated for detached DOM elements.
 */
export class CommandEvent extends CustomEvent<unknown> implements AtomKeymap.Events.CommandEvent {
    keyBindingAborted = false;
    propagationStopped = false;

    abortKeyBinding(): void {
        this.stopImmediatePropagation();
        this.keyBindingAborted = true;
    }

    override stopPropagation(): void {
        this.propagationStopped = true;
        super.stopPropagation();
    }

    override stopImmediatePropagation(): void {
        this.propagationStopped = true;
        super.stopImmediatePropagation();
    }
}

export default CommandEvent;
