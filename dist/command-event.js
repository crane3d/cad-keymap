"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandEvent = void 0;
/**
 * Custom subclass of CustomEvent providing `abortKeyBinding` and propagation
 * tracking so event bubbling can be simulated for detached DOM elements.
 */
class CommandEvent extends CustomEvent {
    keyBindingAborted = false;
    propagationStopped = false;
    abortKeyBinding() {
        this.stopImmediatePropagation();
        this.keyBindingAborted = true;
    }
    stopPropagation() {
        this.propagationStopped = true;
        super.stopPropagation();
    }
    stopImmediatePropagation() {
        this.propagationStopped = true;
        super.stopImmediatePropagation();
    }
}
exports.CommandEvent = CommandEvent;
exports.default = CommandEvent;
//# sourceMappingURL=command-event.js.map