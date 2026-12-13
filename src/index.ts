import './types';
import { KeymapManager as KeymapManagerClass } from './keymap-manager';
import { KeyBinding, MATCH_TYPES } from './key-binding';
import { CommandEvent } from './command-event';
import { PartialKeyupMatcher } from './partial-keyup-matcher';
import {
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

const KeymapManager = Object.assign(KeymapManagerClass, {
    default: KeymapManagerClass,
    KeymapManager: KeymapManagerClass,
    KeyBinding,
    MATCH_TYPES,
    CommandEvent,
    PartialKeyupMatcher,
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
});

export = KeymapManager;
