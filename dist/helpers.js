"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MODIFIERS = exports.calculateSpecificity = void 0;
exports.isLatinKeymap = isLatinKeymap;
exports.isASCIICharacter = isASCIICharacter;
exports.isLatinCharacter = isLatinCharacter;
exports.isUpperCaseCharacter = isUpperCaseCharacter;
exports.isLowerCaseCharacter = isLowerCaseCharacter;
exports.isNumericCharacter = isNumericCharacter;
exports.usCharactersForKeyCode = usCharactersForKeyCode;
exports.slovakCmdCharactersForKeyCode = slovakCmdCharactersForKeyCode;
exports.normalizeKeystrokes = normalizeKeystrokes;
exports.keystrokeForKeyboardEvent = keystrokeForKeyboardEvent;
exports.characterForKeyboardEvent = characterForKeyboardEvent;
exports.isBareModifier = isBareModifier;
exports.isModifierKeyup = isModifierKeyup;
exports.isKeyup = isKeyup;
exports.keydownEvent = keydownEvent;
exports.keyupEvent = keyupEvent;
exports.getModifierKeys = getModifierKeys;
const clear_cut_1 = require("clear-cut");
Object.defineProperty(exports, "calculateSpecificity", { enumerable: true, get: function () { return clear_cut_1.calculateSpecificity; } });
const us_keymap_1 = require("./layouts/us-keymap");
const slovak_cmd_keymap_1 = require("./layouts/slovak-cmd-keymap");
const slovak_qwerty_cmd_keymap_1 = require("./layouts/slovak-qwerty-cmd-keymap");
exports.MODIFIERS = new Set(['ctrl', 'alt', 'shift', 'cmd']);
const ENDS_IN_MODIFIER_REGEX = /(ctrl|alt|shift|cmd)$/;
const WHITESPACE_REGEX = /\s+/;
const KEY_NAMES_BY_KEYBOARD_EVENT_CODE = {
    Space: 'space',
    Backspace: 'backspace',
};
const NON_CHARACTER_KEY_NAMES_BY_KEYBOARD_EVENT_KEY = {
    Control: 'ctrl',
    Meta: 'cmd',
    ArrowDown: 'down',
    ArrowUp: 'up',
    ArrowLeft: 'left',
    ArrowRight: 'right',
};
const NUMPAD_KEY_NAMES_BY_KEYBOARD_EVENT_CODE = {
    Numpad0: 'numpad0',
    Numpad1: 'numpad1',
    Numpad2: 'numpad2',
    Numpad3: 'numpad3',
    Numpad4: 'numpad4',
    Numpad5: 'numpad5',
    Numpad6: 'numpad6',
    Numpad7: 'numpad7',
    Numpad8: 'numpad8',
    Numpad9: 'numpad9',
};
const DIGIT_KEYS_BY_KEYBOARD_EVENT_CODE = {
    Digit0: '0',
    Digit1: '1',
    Digit2: '2',
    Digit3: '3',
    Digit4: '4',
    Digit5: '5',
    Digit6: '6',
    Digit7: '7',
    Digit8: '8',
    Digit9: '9',
};
let keyboardLayoutMap = null;
let layoutInitStarted = false;
function ensureKeyboardLayoutInitialized() {
    if (layoutInitStarted)
        return;
    layoutInitStarted = true;
    if (typeof navigator === 'undefined')
        return;
    const nav = navigator;
    if (typeof nav.keyboard?.getLayoutMap === 'function') {
        nav.keyboard.getLayoutMap().then((map) => {
            keyboardLayoutMap = map;
        }).catch(() => {
            // Ignore layout map failures in restricted or non-browser environments.
        });
    }
}
// Kick off layout map resolution eagerly when running in a browser context.
ensureKeyboardLayoutInitialized();
const LATIN_KEYMAP_CACHE = new WeakMap();
function isLatinKeymap(keymap) {
    if (keymap == null)
        return true;
    const cached = LATIN_KEYMAP_CACHE.get(keymap);
    if (cached !== undefined)
        return cached;
    const isLatin = (keymap.KeyA == null || isLatinCharacter(keymap.KeyA.unmodified)) &&
        (keymap.KeyS == null || isLatinCharacter(keymap.KeyS.unmodified)) &&
        (keymap.KeyD == null || isLatinCharacter(keymap.KeyD.unmodified)) &&
        (keymap.KeyF == null || isLatinCharacter(keymap.KeyF.unmodified));
    LATIN_KEYMAP_CACHE.set(keymap, isLatin);
    return isLatin;
}
function isASCIICharacter(character) {
    return character != null && character.length === 1 && character.charCodeAt(0) <= 127;
}
function isLatinCharacter(character) {
    return character != null && character.length === 1 && character.charCodeAt(0) <= 0x024f;
}
function isUpperCaseCharacter(character) {
    return character != null && character.length === 1 && character.toLowerCase() !== character;
}
function isLowerCaseCharacter(character) {
    return character != null && character.length === 1 && character.toUpperCase() !== character;
}
function isNumericCharacter(character) {
    if (character == null || character.length !== 1)
        return false;
    const code = character.charCodeAt(0);
    return code >= 48 && code <= 57;
}
function usCharactersForKeyCode(code) {
    return us_keymap_1.US_KEYMAP[code];
}
function slovakCmdCharactersForKeyCode(code, layout) {
    return layout === 'com.apple.keylayout.Slovak'
        ? slovak_cmd_keymap_1.SLOVAK_CMD_KEYMAP[code]
        : slovak_qwerty_cmd_keymap_1.SLOVAK_QWERTY_CMD_KEYMAP[code];
}
function normalizeKeystrokes(keystrokes) {
    const normalizedKeystrokes = [];
    for (const keystroke of keystrokes.split(WHITESPACE_REGEX)) {
        const normalized = normalizeKeystroke(keystroke);
        if (!normalized)
            return false;
        normalizedKeystrokes.push(normalized);
    }
    return normalizedKeystrokes.join(' ');
}
function normalizeKeystroke(keystroke) {
    const keyup = isKeyup(keystroke);
    const rawStroke = keyup ? keystroke.slice(1) : keystroke;
    const keys = parseKeystroke(rawStroke);
    if (!keys)
        return false;
    let primaryKey = null;
    const modifiers = new Set();
    for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        if (exports.MODIFIERS.has(key)) {
            modifiers.add(key);
        }
        else if (i === keys.length - 1) {
            primaryKey = key;
        }
        else {
            return false;
        }
    }
    if (keyup) {
        if (primaryKey != null) {
            primaryKey = primaryKey.toLowerCase();
        }
    }
    else if (isUpperCaseCharacter(primaryKey)) {
        modifiers.add('shift');
    }
    const parts = [];
    if (!keyup || primaryKey == null) {
        if (modifiers.has('ctrl'))
            parts.push('ctrl');
        if (modifiers.has('alt'))
            parts.push('alt');
        if (modifiers.has('shift'))
            parts.push('shift');
        if (modifiers.has('cmd'))
            parts.push('cmd');
    }
    if (primaryKey != null) {
        parts.push(primaryKey);
    }
    const joined = parts.join('-');
    return keyup ? `^${joined}` : joined;
}
function parseKeystroke(keystroke) {
    const keys = [];
    let keyStart = 0;
    for (let index = 0; index < keystroke.length; index++) {
        if (keystroke[index] === '-' && index > keyStart) {
            keys.push(keystroke.substring(keyStart, index));
            keyStart = index + 1;
            if (keyStart === keystroke.length) {
                return false;
            }
        }
    }
    if (keyStart < keystroke.length) {
        keys.push(keystroke.substring(keyStart));
    }
    return keys;
}
function keystrokeForKeyboardEvent(event, _customKeystrokeResolvers) {
    let { key, code, ctrlKey, altKey, shiftKey, metaKey } = event;
    if (NUMPAD_KEY_NAMES_BY_KEYBOARD_EVENT_CODE[code] != null) {
        key = NUMPAD_KEY_NAMES_BY_KEYBOARD_EVENT_CODE[code];
    }
    if (DIGIT_KEYS_BY_KEYBOARD_EVENT_CODE[code] != null) {
        key = DIGIT_KEYS_BY_KEYBOARD_EVENT_CODE[code];
    }
    if (KEY_NAMES_BY_KEYBOARD_EVENT_CODE[code] != null) {
        key = KEY_NAMES_BY_KEYBOARD_EVENT_CODE[code];
    }
    const isNonCharacterKey = key.length > 1;
    if (isNonCharacterKey) {
        key = NON_CHARACTER_KEY_NAMES_BY_KEYBOARD_EVENT_KEY[key] ?? key.toLowerCase();
        if (key === 'altgraph' && typeof process !== 'undefined' && process.platform === 'win32') {
            key = 'alt';
        }
    }
    else {
        key = key.toLowerCase();
        const platform = typeof process !== 'undefined' ? process.platform : '';
        const hasAltGraph = typeof event.getModifierState === 'function' && event.getModifierState('AltGraph');
        if (hasAltGraph || (platform === 'darwin' && altKey)) {
            if (platform === 'darwin' && event.code) {
                const nonAltModifiedKey = nonAltModifiedKeyForKeyboardEvent(event);
                if (nonAltModifiedKey && (ctrlKey || metaKey || !isASCIICharacter(key))) {
                    key = nonAltModifiedKey;
                }
                else if (nonAltModifiedKey && key !== nonAltModifiedKey) {
                    altKey = false;
                }
            }
            else if (platform === 'win32' && event.code) {
                const nonAltModifiedKey = nonAltModifiedKeyForKeyboardEvent(event);
                if (nonAltModifiedKey && (metaKey || !isASCIICharacter(key))) {
                    key = nonAltModifiedKey;
                }
                else if (nonAltModifiedKey && key !== nonAltModifiedKey) {
                    ctrlKey = false;
                    altKey = false;
                }
            }
            else if (platform === 'linux') {
                const nonAltModifiedKey = nonAltModifiedKeyForKeyboardEvent(event);
                if (nonAltModifiedKey && (ctrlKey || altKey || metaKey)) {
                    key = nonAltModifiedKey;
                    altKey = hasAltGraph;
                }
            }
        }
    }
    if (event.code && key.length === 1 && !isLatinCharacter(key)) {
        const characters = usCharactersForKeyCode(event.code);
        if (characters) {
            if (event.shiftKey && characters.withShift != null) {
                key = characters.withShift;
            }
            else if (characters.unmodified != null) {
                key = characters.unmodified;
            }
        }
    }
    let keystroke = '';
    if (key === 'ctrl' || (ctrlKey && event.type !== 'keyup')) {
        keystroke += 'ctrl';
    }
    if (key === 'alt' || (altKey && event.type !== 'keyup')) {
        if (keystroke.length > 0)
            keystroke += '-';
        keystroke += 'alt';
    }
    if (key === 'shift' || shiftKey) {
        if (keystroke.length > 0)
            keystroke += '-';
        keystroke += 'shift';
    }
    if (key === 'cmd' || (metaKey && event.type !== 'keyup')) {
        if (keystroke.length > 0)
            keystroke += '-';
        keystroke += 'cmd';
    }
    if (!exports.MODIFIERS.has(key)) {
        if (keystroke.length > 0)
            keystroke += '-';
        keystroke += key;
    }
    if (event.type === 'keyup') {
        const normalized = normalizeKeystroke(`^${keystroke}`);
        return normalized || `^${keystroke}`;
    }
    return keystroke;
}
function nonAltModifiedKeyForKeyboardEvent(event) {
    ensureKeyboardLayoutInitialized();
    if (event.code && keyboardLayoutMap) {
        return keyboardLayoutMap.get(event.code);
    }
    return undefined;
}
function characterForKeyboardEvent(event) {
    if (event.key.length === 1 && !(event.ctrlKey || event.metaKey)) {
        return event.key;
    }
    return undefined;
}
function isBareModifier(keystroke) {
    return ENDS_IN_MODIFIER_REGEX.test(keystroke);
}
function isModifierKeyup(keystroke) {
    return isKeyup(keystroke) && ENDS_IN_MODIFIER_REGEX.test(keystroke);
}
function isKeyup(keystroke) {
    return keystroke.startsWith('^') && keystroke !== '^';
}
function keydownEvent(key, options) {
    return buildKeyboardEvent(key, 'keydown', options);
}
function keyupEvent(key, options) {
    return buildKeyboardEvent(key, 'keyup', options);
}
function getModifierKeys(keystroke) {
    return keystroke.split('-').filter((key) => exports.MODIFIERS.has(key));
}
function buildKeyboardEvent(key, eventType, options = {}) {
    const { ctrl = false, shift = false, alt = false, cmd = false, target } = options;
    const event = new KeyboardEvent(eventType, {
        key,
        ctrlKey: ctrl,
        altKey: alt,
        shiftKey: shift,
        metaKey: cmd,
        bubbles: true,
        cancelable: true,
    });
    if (target != null) {
        Object.defineProperty(event, 'target', {
            get: () => target,
        });
        Object.defineProperty(event, 'path', {
            get: () => [target],
        });
    }
    return event;
}
//# sourceMappingURL=helpers.js.map