import { KeyBinding } from './key-binding.js';
/**
 * Tracks multi-keystroke bindings waiting on key-release (`^...`) sequences.
 */
export declare class PartialKeyupMatcher {
    private readonly pendingMatches;
    addPendingMatch(keyBinding: KeyBinding): void;
    clear(): void;
    /**
     * Returns matching bindings for a keyup stroke and advances internal state
     * for any remaining keyup strokes.
     */
    getMatches(userKeyupKeystroke: string): KeyBinding[];
    private normalizeKeystroke;
    private updateStateForMatch;
}
export default PartialKeyupMatcher;
//# sourceMappingURL=partial-keyup-matcher.d.ts.map