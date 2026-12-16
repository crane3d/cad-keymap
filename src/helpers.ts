import './types';
import { US_KEYMAP, KeyCharacters } from './layouts/us-keymap.js';
import { SLOVAK_CMD_KEYMAP } from './layouts/slovak-cmd-keymap.js';
import { SLOVAK_QWERTY_CMD_KEYMAP } from './layouts/slovak-qwerty-cmd-keymap.js';

// Load clear-cut through a typed require so untyped module references do not leak into emitted .d.ts files.
const clearCut = require('clear-cut') as {
    calculateSpecificity(selector: string): number;
};

export function calculateSpecificity(selector: string): number {
    return clearCut.calculateSpecificity(selector);
}

export const MODIFIERS = new Set(['ctrl', 'alt', 'shift', 'cmd']);

const ENDS_IN_MODIFIER_REGEX = /(ctrl|alt|shift|cmd)$/;
const WHITESPACE_REGEX = /\s+/;

const KEY_NAMES_BY_KEYBOARD_EVENT_CODE: Record<string, string> = {
    Space: 'space',
    Backspace: 'backspace',
};

const NON_CHARACTER_KEY_NAMES_BY_KEYBOARD_EVENT_KEY: Record<string, string> = {
    Control: 'ctrl',
    Meta: 'cmd',
    ArrowDown: 'down',
    ArrowUp: 'up',
    ArrowLeft: 'left',
    ArrowRight: 'right',
};

const NUMPAD_KEY_NAMES_BY_KEYBOARD_EVENT_CODE: Record<string, string> = {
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

const DIGIT_KEYS_BY_KEYBOARD_EVENT_CODE: Record<string, string> = {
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

interface BrowserKeyboardLayoutMap {
    get(code: string): string | undefined;
}

interface NavigatorWithKeyboard {
    keyboard?: {
        getLayoutMap?: () => Promise<BrowserKeyboardLayoutMap>;
    };
}

let keyboardLayoutMap: BrowserKeyboardLayoutMap | null = null;
let layoutInitStarted = false;

function ensureKeyboardLayoutInitialized(): void {
    if (layoutInitStarted) return;
    layoutInitStarted = true;

    if (typeof navigator === 'undefined') return;
    const nav = navigator as unknown as NavigatorWithKeyboard;
    if (typeof nav.keyboard?.getLayoutMap === 'function') {
        nav.keyboard
            .getLayoutMap()
            .then((map) => {
                keyboardLayoutMap = map;
            })
            .catch(() => {
                // Ignore layout map failures in restricted or non-browser environments.
            });
    }
}

// Kick off layout map resolution eagerly when running in a browser context.
ensureKeyboardLayoutInitialized();

const LATIN_KEYMAP_CACHE = new WeakMap<object, boolean>();

export function isLatinKeymap(keymap?: Record<string, KeyCharacters | undefined> | null): boolean {
    if (keymap == null) return true;

    const cached = LATIN_KEYMAP_CACHE.get(keymap);
    if (cached !== undefined) return cached;

    const isLatin =
        (keymap.KeyA == null || isLatinCharacter(keymap.KeyA.unmodified)) &&
        (keymap.KeyS == null || isLatinCharacter(keymap.KeyS.unmodified)) &&
        (keymap.KeyD == null || isLatinCharacter(keymap.KeyD.unmodified)) &&
        (keymap.KeyF == null || isLatinCharacter(keymap.KeyF.unmodified));

    LATIN_KEYMAP_CACHE.set(keymap, isLatin);
    return isLatin;
}

export function isASCIICharacter(character?: string | null): boolean {
    return character != null && character.length === 1 && character.charCodeAt(0) <= 127;
}

export function isLatinCharacter(character?: string | null): boolean {
    return character != null && character.length === 1 && character.charCodeAt(0) <= 0x024f;
}

export function isUpperCaseCharacter(character?: string | null): boolean {
    return character != null && character.length === 1 && character.toLowerCase() !== character;
}

export function isLowerCaseCharacter(character?: string | null): boolean {
    return character != null && character.length === 1 && character.toUpperCase() !== character;
}

export function isNumericCharacter(character?: string | null): boolean {
    if (character == null || character.length !== 1) return false;
    const code = character.charCodeAt(0);
    return code >= 48 && code <= 57;
}

export function usCharactersForKeyCode(code: string): KeyCharacters | undefined {
    return US_KEYMAP[code];
}

export function slovakCmdCharactersForKeyCode(
    code: string,
    layout: string
): KeyCharacters | undefined {
    return layout === 'com.apple.keylayout.Slovak'
        ? SLOVAK_CMD_KEYMAP[code]
        : SLOVAK_QWERTY_CMD_KEYMAP[code];
}

export function normalizeKeystrokes(keystrokes: string): string | false {
    const normalizedKeystrokes: string[] = [];
    for (const keystroke of keystrokes.split(WHITESPACE_REGEX)) {
        const normalized = normalizeKeystroke(keystroke);
        if (!normalized) return false;
        normalizedKeystrokes.push(normalized);
    }
    return normalizedKeystrokes.join(' ');
}

function normalizeKeystroke(keystroke: string): string | false {
    const keyup = isKeyup(keystroke);
    const rawStroke = keyup ? keystroke.slice(1) : keystroke;

    const keys = parseKeystroke(rawStroke);
    if (!keys) return false;

    let primaryKey: string | null = null;
    const modifiers = new Set<string>();

    for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        if (MODIFIERS.has(key)) {
            modifiers.add(key);
        } else if (i === keys.length - 1) {
            primaryKey = key;
        } else {
            return false;
        }
    }

    if (keyup) {
        if (primaryKey != null) {
            primaryKey = primaryKey.toLowerCase();
        }
    } else if (isUpperCaseCharacter(primaryKey)) {
        modifiers.add('shift');
    }

    const parts: string[] = [];
    if (!keyup || primaryKey == null) {
        if (modifiers.has('ctrl')) parts.push('ctrl');
        if (modifiers.has('alt')) parts.push('alt');
        if (modifiers.has('shift')) parts.push('shift');
        if (modifiers.has('cmd')) parts.push('cmd');
    }

    if (primaryKey != null) {
        parts.push(primaryKey);
    }

    const joined = parts.join('-');
    return keyup ? `^${joined}` : joined;
}

function parseKeystroke(keystroke: string): string[] | false {
    const keys: string[] = [];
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

export function keystrokeForKeyboardEvent(
    event: KeyboardEvent,
    customKeystrokeResolvers?: Array<(event: AtomKeymap.Events.AddedKeystrokeResolver) => string>
): string {
    let key = event.key ?? '';
    const code = event.code ?? '';
    let { ctrlKey, altKey, shiftKey, metaKey } = event;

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
    } else {
        key = key.toLowerCase();
        const platform = typeof process !== 'undefined' ? process.platform : '';
        const hasAltGraph =
            typeof event.getModifierState === 'function' && event.getModifierState('AltGraph');

        if (hasAltGraph || (platform === 'darwin' && altKey)) {
            if (platform === 'darwin' && code) {
                const nonAltModifiedKey = nonAltModifiedKeyForKeyboardEvent(event);
                if (nonAltModifiedKey && (ctrlKey || metaKey || !isASCIICharacter(key))) {
                    key = nonAltModifiedKey;
                } else if (nonAltModifiedKey && key !== nonAltModifiedKey) {
                    altKey = false;
                }
            } else if (platform === 'win32' && code) {
                const nonAltModifiedKey = nonAltModifiedKeyForKeyboardEvent(event);
                if (nonAltModifiedKey && (metaKey || !isASCIICharacter(key))) {
                    key = nonAltModifiedKey;
                } else if (nonAltModifiedKey && key !== nonAltModifiedKey) {
                    ctrlKey = false;
                    altKey = false;
                }
            } else if (platform === 'linux') {
                const nonAltModifiedKey = nonAltModifiedKeyForKeyboardEvent(event);
                if (nonAltModifiedKey && (ctrlKey || altKey || metaKey)) {
                    key = nonAltModifiedKey;
                    altKey = hasAltGraph;
                }
            }
        }
    }

    if (code && key.length === 1 && !isLatinCharacter(key)) {
        const characters = usCharactersForKeyCode(code);
        if (characters) {
            if (event.shiftKey && characters.withShift != null) {
                key = characters.withShift;
            } else if (characters.unmodified != null) {
                key = characters.unmodified;
            }
        }
    }

    let keystroke = '';
    if (key === 'ctrl' || (ctrlKey && event.type !== 'keyup')) {
        keystroke += 'ctrl';
    }
    if (key === 'alt' || (altKey && event.type !== 'keyup')) {
        if (keystroke.length > 0) keystroke += '-';
        keystroke += 'alt';
    }
    if (key === 'shift' || shiftKey) {
        if (keystroke.length > 0) keystroke += '-';
        keystroke += 'shift';
    }
    if (key === 'cmd' || (metaKey && event.type !== 'keyup')) {
        if (keystroke.length > 0) keystroke += '-';
        keystroke += 'cmd';
    }
    if (!MODIFIERS.has(key)) {
        if (keystroke.length > 0) keystroke += '-';
        keystroke += key;
    }

    if (event.type === 'keyup') {
        const normalized = normalizeKeystroke(`^${keystroke}`);
        keystroke = normalized || `^${keystroke}`;
    }

    if (customKeystrokeResolvers && customKeystrokeResolvers.length > 0) {
        for (const resolver of customKeystrokeResolvers) {
            const customKeystroke = resolver({
                keystroke,
                event,
                layoutName: '',
                keymap: {},
            });
            if (customKeystroke) {
                const normalized = normalizeKeystrokes(customKeystroke);
                if (normalized) {
                    keystroke = normalized;
                }
            }
        }
    }

    return keystroke;
}

function nonAltModifiedKeyForKeyboardEvent(event: KeyboardEvent): string | undefined {
    ensureKeyboardLayoutInitialized();
    if (event.code && keyboardLayoutMap) {
        return keyboardLayoutMap.get(event.code);
    }
    return undefined;
}

export function characterForKeyboardEvent(event: KeyboardEvent): string | undefined {
    if (event.key != null && event.key.length === 1 && !(event.ctrlKey || event.metaKey)) {
        return event.key;
    }
    return undefined;
}

export function isBareModifier(keystroke: string): boolean {
    return ENDS_IN_MODIFIER_REGEX.test(keystroke);
}

export function isModifierKeyup(keystroke: string): boolean {
    return isKeyup(keystroke) && ENDS_IN_MODIFIER_REGEX.test(keystroke);
}

export function isKeyup(keystroke: string): boolean {
    return keystroke.startsWith('^') && keystroke !== '^';
}

export function keydownEvent(key: string, options?: AtomKeymap.Options.BuildKeyEvent): KeyboardEvent {
    return buildKeyboardEvent(key, 'keydown', options);
}

export function keyupEvent(key: string, options?: AtomKeymap.Options.BuildKeyEvent): KeyboardEvent {
    return buildKeyboardEvent(key, 'keyup', options);
}

export function getModifierKeys(keystroke: string): string[] {
    return keystroke.split('-').filter((key) => MODIFIERS.has(key));
}

function buildKeyboardEvent(
    key: string,
    eventType: 'keydown' | 'keyup',
    options: AtomKeymap.Options.BuildKeyEvent = {}
): KeyboardEvent {
    const { ctrl = false, shift = false, alt = false, cmd = false, target } = options;

    let event: KeyboardEvent;
    if (typeof KeyboardEvent !== 'undefined') {
        event = new KeyboardEvent(eventType, {
            key,
            ctrlKey: ctrl,
            altKey: alt,
            shiftKey: shift,
            metaKey: cmd,
            bubbles: true,
            cancelable: true,
        });
    } else {
        const fallback = new Event(eventType, {
            bubbles: true,
            cancelable: true,
        }) as unknown as Record<string, unknown>;
        fallback.key = key;
        fallback.code = '';
        fallback.ctrlKey = ctrl;
        fallback.altKey = alt;
        fallback.shiftKey = shift;
        fallback.metaKey = cmd;
        fallback.keyCode = options.keyCode ?? options.which ?? 0;
        fallback.getModifierState = () => false;
        event = fallback as unknown as KeyboardEvent;
    }

    if (target != null) {
        Object.defineProperty(event, 'target', {
            configurable: true,
            get: () => target,
        });
        Object.defineProperty(event, 'path', {
            configurable: true,
            get: () => [target],
        });
    }

    return event;
}
