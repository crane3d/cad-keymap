import './types';
import { KeymapManager as KeymapManagerClass } from './keymap-manager.js';
import { KeyBinding } from './key-binding.js';
import { CommandEvent } from './command-event.js';
import { PartialKeyupMatcher } from './partial-keyup-matcher.js';
import { calculateSpecificity, normalizeKeystrokes, keystrokeForKeyboardEvent, characterForKeyboardEvent, isBareModifier, isModifierKeyup, isKeyup, keydownEvent, keyupEvent, getModifierKeys, isLatinKeymap, isASCIICharacter, isLatinCharacter, isUpperCaseCharacter, isLowerCaseCharacter, isNumericCharacter, usCharactersForKeyCode, slovakCmdCharactersForKeyCode } from './helpers.js';
declare const KeymapManager: typeof KeymapManagerClass & {
    default: typeof KeymapManagerClass;
    KeymapManager: typeof KeymapManagerClass;
    KeyBinding: typeof KeyBinding;
    MATCH_TYPES: {
        readonly EXACT: "exact";
        readonly PARTIAL: "partial";
        readonly PENDING_KEYUP: "pendingKeyup";
    };
    CommandEvent: typeof CommandEvent;
    PartialKeyupMatcher: typeof PartialKeyupMatcher;
    MODIFIERS: Set<string>;
    calculateSpecificity: typeof calculateSpecificity;
    normalizeKeystrokes: typeof normalizeKeystrokes;
    keystrokeForKeyboardEvent: typeof keystrokeForKeyboardEvent;
    characterForKeyboardEvent: typeof characterForKeyboardEvent;
    isBareModifier: typeof isBareModifier;
    isModifierKeyup: typeof isModifierKeyup;
    isKeyup: typeof isKeyup;
    keydownEvent: typeof keydownEvent;
    keyupEvent: typeof keyupEvent;
    getModifierKeys: typeof getModifierKeys;
    isLatinKeymap: typeof isLatinKeymap;
    isASCIICharacter: typeof isASCIICharacter;
    isLatinCharacter: typeof isLatinCharacter;
    isUpperCaseCharacter: typeof isUpperCaseCharacter;
    isLowerCaseCharacter: typeof isLowerCaseCharacter;
    isNumericCharacter: typeof isNumericCharacter;
    usCharactersForKeyCode: typeof usCharactersForKeyCode;
    slovakCmdCharactersForKeyCode: typeof slovakCmdCharactersForKeyCode;
};
export = KeymapManager;
//# sourceMappingURL=index.d.ts.map