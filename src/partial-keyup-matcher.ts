import { KeyBinding } from './key-binding.js';

/**
 * Tracks multi-keystroke bindings waiting on key-release (`^...`) sequences.
 */
export class PartialKeyupMatcher {
    private readonly pendingMatches = new Set<KeyBinding>();

    addPendingMatch(keyBinding: KeyBinding): void {
        this.pendingMatches.add(keyBinding);
        keyBinding.nextKeyUpIndex = 0;
    }

    clear(): void {
        this.pendingMatches.clear();
    }

    /**
     * Returns matching bindings for a keyup stroke and advances internal state
     * for any remaining keyup strokes.
     */
    getMatches(userKeyupKeystroke: string): KeyBinding[] {
        const normalizedUserStroke = this.normalizeKeystroke(userKeyupKeystroke);
        const matches = new Set<KeyBinding>();

        for (const keyBinding of this.pendingMatches) {
            const keyups = keyBinding.getKeyups();
            if (!keyups) continue;

            const expectedStroke = this.normalizeKeystroke(keyups[keyBinding.nextKeyUpIndex]);
            if (normalizedUserStroke === expectedStroke) {
                this.updateStateForMatch(matches, keyBinding, keyups.length);
            }
        }

        return [...matches];
    }

    private normalizeKeystroke(keystroke: string): string {
        return keystroke.startsWith('^') ? keystroke.slice(1) : keystroke;
    }

    private updateStateForMatch(
        matches: Set<KeyBinding>,
        keyBinding: KeyBinding,
        totalKeyups: number
    ): void {
        if (keyBinding.nextKeyUpIndex === totalKeyups - 1) {
            this.pendingMatches.delete(keyBinding);
            matches.add(keyBinding);
        } else {
            keyBinding.nextKeyUpIndex++;
        }
    }
}

export default PartialKeyupMatcher;
