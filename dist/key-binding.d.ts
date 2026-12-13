import './types';
export declare const MATCH_TYPES: {
    readonly EXACT: "exact";
    readonly PARTIAL: "partial";
    readonly PENDING_KEYUP: "pendingKeyup";
};
export type MatchType = (typeof MATCH_TYPES)[keyof typeof MATCH_TYPES] | false;
export declare class KeyBinding implements AtomKeymap.KeyBinding {
    static currentIndex: number;
    enabled: boolean;
    readonly source: string;
    readonly command: string;
    readonly keystrokes: string;
    readonly priority: number;
    readonly keystrokeArray: string[];
    readonly keystrokeCount: number;
    readonly selector: string;
    readonly specificity: number;
    readonly index: number;
    nextKeyUpIndex: number;
    private cachedKeyups;
    constructor(source: string, command: string, keystrokes: string, selector: string, priority: number);
    matches(keystroke: string): boolean;
    compare(other: AtomKeymap.KeyBinding): number;
    getKeyups(): string[] | undefined;
    matchesKeystrokes(userKeystrokes: string[]): MatchType;
}
export default KeyBinding;
//# sourceMappingURL=key-binding.d.ts.map