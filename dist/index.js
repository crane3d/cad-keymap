"use strict";
require("./types");
const keymap_manager_js_1 = require("./keymap-manager.js");
const key_binding_js_1 = require("./key-binding.js");
const command_event_js_1 = require("./command-event.js");
const partial_keyup_matcher_js_1 = require("./partial-keyup-matcher.js");
const helpers_js_1 = require("./helpers.js");
const KeymapManager = Object.assign(keymap_manager_js_1.KeymapManager, {
    default: keymap_manager_js_1.KeymapManager,
    KeymapManager: keymap_manager_js_1.KeymapManager,
    KeyBinding: key_binding_js_1.KeyBinding,
    MATCH_TYPES: key_binding_js_1.MATCH_TYPES,
    CommandEvent: command_event_js_1.CommandEvent,
    PartialKeyupMatcher: partial_keyup_matcher_js_1.PartialKeyupMatcher,
    MODIFIERS: helpers_js_1.MODIFIERS,
    calculateSpecificity: helpers_js_1.calculateSpecificity,
    normalizeKeystrokes: helpers_js_1.normalizeKeystrokes,
    keystrokeForKeyboardEvent: helpers_js_1.keystrokeForKeyboardEvent,
    characterForKeyboardEvent: helpers_js_1.characterForKeyboardEvent,
    isBareModifier: helpers_js_1.isBareModifier,
    isModifierKeyup: helpers_js_1.isModifierKeyup,
    isKeyup: helpers_js_1.isKeyup,
    keydownEvent: helpers_js_1.keydownEvent,
    keyupEvent: helpers_js_1.keyupEvent,
    getModifierKeys: helpers_js_1.getModifierKeys,
    isLatinKeymap: helpers_js_1.isLatinKeymap,
    isASCIICharacter: helpers_js_1.isASCIICharacter,
    isLatinCharacter: helpers_js_1.isLatinCharacter,
    isUpperCaseCharacter: helpers_js_1.isUpperCaseCharacter,
    isLowerCaseCharacter: helpers_js_1.isLowerCaseCharacter,
    isNumericCharacter: helpers_js_1.isNumericCharacter,
    usCharactersForKeyCode: helpers_js_1.usCharactersForKeyCode,
    slovakCmdCharactersForKeyCode: helpers_js_1.slovakCmdCharactersForKeyCode,
});
module.exports = KeymapManager;
//# sourceMappingURL=index.js.map