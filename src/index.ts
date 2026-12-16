import './types';
import { KeymapManager as KeymapManagerClass } from './keymap-manager.js';
import { KeyBinding, MATCH_TYPES } from './key-binding.js';
import { CommandEvent } from './command-event.js';
import { PartialKeyupMatcher } from './partial-keyup-matcher.js';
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
} from './helpers.js';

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
