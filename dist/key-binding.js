"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KeyBinding = exports.MATCH_TYPES = void 0;
require("./types");
const helpers_js_1 = require("./helpers.js");
exports.MATCH_TYPES = {
    EXACT: 'exact',
    PARTIAL: 'partial',
    PENDING_KEYUP: 'pendingKeyup',
};
class KeyBinding {
    static currentIndex = 1;
    enabled = true;
    source;
    command;
    keystrokes;
    priority;
    keystrokeArray;
    keystrokeCount;
    selector;
    specificity;
    index;
    nextKeyUpIndex = 0;
    cachedKeyups;
    constructor(source, command, keystrokes, selector, priority) {
        this.source = source;
        this.command = command;
        this.keystrokes = keystrokes;
        this.priority = priority;
        this.keystrokeArray = this.keystrokes.split(' ');
        this.keystrokeCount = this.keystrokeArray.length;
        this.selector = selector.replace(/!important/g, '');
        this.specificity = (0, helpers_js_1.calculateSpecificity)(selector);
        this.index = KeyBinding.currentIndex++;
    }
    matches(keystroke) {
        const isMultiKeystroke = /\s/.test(keystroke);
        if (isMultiKeystroke) {
            return keystroke === this.keystrokes;
        }
        return keystroke.split(' ')[0] === this.keystrokeArray[0];
    }
    compare(other) {
        if (other.priority !== this.priority) {
            return other.priority - this.priority;
        }
        if (other.specificity !== this.specificity) {
            return other.specificity - this.specificity;
        }
        return other.index - this.index;
    }
    getKeyups() {
        if (this.cachedKeyups !== undefined) {
            return this.cachedKeyups;
        }
        for (let i = 0; i < this.keystrokeArray.length; i++) {
            if ((0, helpers_js_1.isKeyup)(this.keystrokeArray[i])) {
                this.cachedKeyups = this.keystrokeArray.slice(i);
                return this.cachedKeyups;
            }
        }
        return undefined;
    }
    matchesKeystrokes(userKeystrokes) {
        let userKeystrokeIndex = -1;
        let userKeystrokesHasKeydownEvent = false;
        const matchesNextUserKeystroke = (bindingKeystroke) => {
            while (userKeystrokeIndex < userKeystrokes.length - 1) {
                userKeystrokeIndex += 1;
                const userKeystroke = userKeystrokes[userKeystrokeIndex];
                const isKeydownEvent = !(0, helpers_js_1.isKeyup)(userKeystroke);
                if (isKeydownEvent) {
                    userKeystrokesHasKeydownEvent = true;
                }
                if (bindingKeystroke === userKeystroke) {
                    return true;
                }
                if (isKeydownEvent) {
                    return false;
                }
            }
            return null;
        };
        let isPartialMatch = false;
        let bindingRemainderContainsOnlyKeyups = true;
        for (const bindingKeystroke of this.keystrokeArray) {
            if (!isPartialMatch) {
                const doesMatch = matchesNextUserKeystroke(bindingKeystroke);
                if (doesMatch === false) {
                    return false;
                }
                if (doesMatch === null) {
                    if (userKeystrokesHasKeydownEvent) {
                        isPartialMatch = true;
                    }
                    else {
                        return false;
                    }
                }
            }
            if (isPartialMatch && !(0, helpers_js_1.isKeyup)(bindingKeystroke)) {
                bindingRemainderContainsOnlyKeyups = false;
            }
        }
        if (userKeystrokeIndex < userKeystrokes.length - 1) {
            return false;
        }
        if (isPartialMatch && bindingRemainderContainsOnlyKeyups) {
            return exports.MATCH_TYPES.PENDING_KEYUP;
        }
        if (isPartialMatch) {
            return exports.MATCH_TYPES.PARTIAL;
        }
        return exports.MATCH_TYPES.EXACT;
    }
}
exports.KeyBinding = KeyBinding;
exports.default = KeyBinding;
//# sourceMappingURL=key-binding.js.map