"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandEvent = void 0;
require("./types");
/**
 * Custom subclass of CustomEvent providing `abortKeyBinding` and propagation
 * tracking so event bubbling can be simulated for detached DOM elements.
 */
class CommandEvent extends CustomEvent {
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
// Define defaults on the prototype rather than ES2022 instance class fields,
// because KeymapManager upgrades CustomEvent instances via Object.setPrototypeOf
// without invoking the CommandEvent constructor.
CommandEvent.prototype.keyBindingAborted = false;
CommandEvent.prototype.propagationStopped = false;
exports.default = CommandEvent;
//# sourceMappingURL=command-event.js.map