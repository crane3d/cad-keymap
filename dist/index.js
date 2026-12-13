"use strict";
require("./types");
const keymap_manager_1 = require("./keymap-manager");
const key_binding_1 = require("./key-binding");
const command_event_1 = require("./command-event");
const partial_keyup_matcher_1 = require("./partial-keyup-matcher");
const helpers_1 = require("./helpers");
const KeymapManager = Object.assign(keymap_manager_1.KeymapManager, {
    default: keymap_manager_1.KeymapManager,
    KeymapManager: keymap_manager_1.KeymapManager,
    KeyBinding: key_binding_1.KeyBinding,
    MATCH_TYPES: key_binding_1.MATCH_TYPES,
    CommandEvent: command_event_1.CommandEvent,
    PartialKeyupMatcher: partial_keyup_matcher_1.PartialKeyupMatcher,
    MODIFIERS: helpers_1.MODIFIERS,
    calculateSpecificity: helpers_1.calculateSpecificity,
    normalizeKeystrokes: helpers_1.normalizeKeystrokes,
    keystrokeForKeyboardEvent: helpers_1.keystrokeForKeyboardEvent,
    characterForKeyboardEvent: helpers_1.characterForKeyboardEvent,
    isBareModifier: helpers_1.isBareModifier,
    isModifierKeyup: helpers_1.isModifierKeyup,
    isKeyup: helpers_1.isKeyup,
    keydownEvent: helpers_1.keydownEvent,
    keyupEvent: helpers_1.keyupEvent,
    getModifierKeys: helpers_1.getModifierKeys,
    isLatinKeymap: helpers_1.isLatinKeymap,
    isASCIICharacter: helpers_1.isASCIICharacter,
    isLatinCharacter: helpers_1.isLatinCharacter,
    isUpperCaseCharacter: helpers_1.isUpperCaseCharacter,
    isLowerCaseCharacter: helpers_1.isLowerCaseCharacter,
    isNumericCharacter: helpers_1.isNumericCharacter,
    usCharactersForKeyCode: helpers_1.usCharactersForKeyCode,
    slovakCmdCharactersForKeyCode: helpers_1.slovakCmdCharactersForKeyCode,
});
module.exports = KeymapManager;
//# sourceMappingURL=index.js.map