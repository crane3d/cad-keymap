import './types';
import { calculateSpecificity, isKeyup } from './helpers.js';

export const MATCH_TYPES = {
    EXACT: 'exact',
    PARTIAL: 'partial',
    PENDING_KEYUP: 'pendingKeyup',
} as const;

export type MatchType = (typeof MATCH_TYPES)[keyof typeof MATCH_TYPES] | false;

export class KeyBinding implements AtomKeymap.KeyBinding {
    static currentIndex = 1;

    enabled = true;
    readonly source: string;
    readonly command: string;
    readonly keystrokes: string;
    readonly priority: number;
    readonly keystrokeArray: string[];
    readonly keystrokeCount: number;
    readonly selector: string;
    readonly specificity: number;
    readonly index: number;

    nextKeyUpIndex = 0;
    private cachedKeyups: string[] | undefined;

    constructor(
        source: string,
        command: string,
        keystrokes: string,
        selector: string,
        priority: number
    ) {
        this.source = source;
        this.command = command;
        this.keystrokes = keystrokes;
        this.priority = priority;
        this.keystrokeArray = this.keystrokes.split(' ');
        this.keystrokeCount = this.keystrokeArray.length;
        this.selector = selector.replace(/!important/g, '');
        this.specificity = calculateSpecificity(selector);
        this.index = KeyBinding.currentIndex++;
    }

    matches(keystroke: string): boolean {
        const isMultiKeystroke = /\s/.test(keystroke);
        if (isMultiKeystroke) {
            return keystroke === this.keystrokes;
        }
        return keystroke.split(' ')[0] === this.keystrokeArray[0];
    }

    compare(other: AtomKeymap.KeyBinding): number {
        if (other.priority !== this.priority) {
            return other.priority - this.priority;
        }
        if (other.specificity !== this.specificity) {
            return other.specificity - this.specificity;
        }
        return other.index - this.index;
    }

    getKeyups(): string[] | undefined {
        if (this.cachedKeyups !== undefined) {
            return this.cachedKeyups;
        }
        for (let i = 0; i < this.keystrokeArray.length; i++) {
            if (isKeyup(this.keystrokeArray[i])) {
                this.cachedKeyups = this.keystrokeArray.slice(i);
                return this.cachedKeyups;
            }
        }
        return undefined;
    }

    matchesKeystrokes(userKeystrokes: string[]): MatchType {
        let userKeystrokeIndex = -1;
        let userKeystrokesHasKeydownEvent = false;

        const matchesNextUserKeystroke = (bindingKeystroke: string): boolean | null => {
            while (userKeystrokeIndex < userKeystrokes.length - 1) {
                userKeystrokeIndex += 1;
                const userKeystroke = userKeystrokes[userKeystrokeIndex];
                const isKeydownEvent = !isKeyup(userKeystroke);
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
                    } else {
                        return false;
                    }
                }
            }

            if (isPartialMatch && !isKeyup(bindingKeystroke)) {
                bindingRemainderContainsOnlyKeyups = false;
            }
        }

        if (userKeystrokeIndex < userKeystrokes.length - 1) {
            return false;
        }

        if (isPartialMatch && bindingRemainderContainsOnlyKeyups) {
            return MATCH_TYPES.PENDING_KEYUP;
        }
        if (isPartialMatch) {
            return MATCH_TYPES.PARTIAL;
        }
        return MATCH_TYPES.EXACT;
    }
}

export default KeyBinding;
