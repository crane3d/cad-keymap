"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PartialKeyupMatcher = void 0;
/**
 * Tracks multi-keystroke bindings waiting on key-release (`^...`) sequences.
 */
class PartialKeyupMatcher {
    pendingMatches = new Set();
    addPendingMatch(keyBinding) {
        this.pendingMatches.add(keyBinding);
        keyBinding.nextKeyUpIndex = 0;
    }
    clear() {
        this.pendingMatches.clear();
    }
    /**
     * Returns matching bindings for a keyup stroke and advances internal state
     * for any remaining keyup strokes.
     */
    getMatches(userKeyupKeystroke) {
        const normalizedUserStroke = this.normalizeKeystroke(userKeyupKeystroke);
        const matches = new Set();
        for (const keyBinding of this.pendingMatches) {
            const keyups = keyBinding.getKeyups();
            if (!keyups)
                continue;
            const expectedStroke = this.normalizeKeystroke(keyups[keyBinding.nextKeyUpIndex]);
            if (normalizedUserStroke === expectedStroke) {
                this.updateStateForMatch(matches, keyBinding, keyups.length);
            }
        }
        return [...matches];
    }
    normalizeKeystroke(keystroke) {
        return keystroke.startsWith('^') ? keystroke.slice(1) : keystroke;
    }
    updateStateForMatch(matches, keyBinding, totalKeyups) {
        if (keyBinding.nextKeyUpIndex === totalKeyups - 1) {
            this.pendingMatches.delete(keyBinding);
            matches.add(keyBinding);
        }
        else {
            keyBinding.nextKeyUpIndex++;
        }
    }
}
exports.PartialKeyupMatcher = PartialKeyupMatcher;
exports.default = PartialKeyupMatcher;
//# sourceMappingURL=partial-keyup-matcher.js.map