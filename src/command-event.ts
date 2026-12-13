import './types';

/**
 * Custom subclass of CustomEvent providing `abortKeyBinding` and propagation
 * tracking so event bubbling can be simulated for detached DOM elements.
 */
export class CommandEvent extends CustomEvent<unknown> implements AtomKeymap.Events.CommandEvent {
    declare keyBindingAborted: boolean;
    declare propagationStopped: boolean;
    declare originalEvent?: KeyboardEvent;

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

// Define defaults on the prototype rather than ES2022 instance class fields,
// because KeymapManager upgrades CustomEvent instances via Object.setPrototypeOf
// without invoking the CommandEvent constructor.
CommandEvent.prototype.keyBindingAborted = false;
CommandEvent.prototype.propagationStopped = false;

export default CommandEvent;
