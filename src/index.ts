import './types';
import { KeymapManager } from './keymap-manager';

export { KeymapManager };
export { KeyBinding, MATCH_TYPES } from './key-binding';
export { CommandEvent } from './command-event';
export { PartialKeyupMatcher } from './partial-keyup-matcher';
export {
    MODIFIERS,
    calculateSpecificity,
    normalizeKeystrokes,
    keystrokeForKeyboardEvent,
    characterForKeyboardEvent,
    isBareModifier,
    isModifierKeyup,
    isKeyup,
    keydownEvent,
    keyupEvent,
    getModifierKeys,
    isLatinKeymap,
    isASCIICharacter,
    isLatinCharacter,
    isUpperCaseCharacter,
    isLowerCaseCharacter,
    isNumericCharacter,
    usCharactersForKeyCode,
    slovakCmdCharactersForKeyCode,
} from './helpers';

export default KeymapManager;
