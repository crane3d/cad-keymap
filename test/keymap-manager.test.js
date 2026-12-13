const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const KeymapManager = require('../dist/index.js');
const {
    CommandEvent,
    KeyBinding,
    MATCH_TYPES,
    PartialKeyupMatcher,
    normalizeKeystrokes,
} = KeymapManager;

function createMockElement(selectors, parent = null) {
    const target = new EventTarget();
    const selectorSet = new Set(selectors);
    target.matches = (selector) => selectorSet.has(selector);
    target.parentElement = parent;
    target.parentNode = parent;
    return target;
}

test('KeymapManager registers, queries, and disposes bindings in pure Node', () => {
    const km = new KeymapManager();
    const disposable = km.add('default', {
        'body:not([gizmo])': {
            'g': 'command:move',
            'shift-a': 'command:add',
        },
        'plasticity-viewport': {
            'mouse1': 'orbit:rotate',
            'wheel+up': 'orbit:zoom-in',
            '^tab': 'selection:mode:exit',
        },
    });

    assert.equal(km.defaultTarget, null);
    assert.equal(km.getKeyBindings().length, 5);

    const moveBindings = km.findKeyBindings({ command: 'command:move' });
    assert.equal(moveBindings.length, 1);
    assert.equal(moveBindings[0].keystrokes, 'g');

    disposable.dispose();
    assert.equal(km.getKeyBindings().length, 0);
});

test('normalizeKeystrokes normalizes modifiers, uppercase, keyup, and rejects invalid sequences', () => {
    assert.equal(normalizeKeystrokes('shift-ctrl-a'), 'ctrl-shift-a');
    assert.equal(normalizeKeystrokes('A'), 'shift-A');
    assert.equal(normalizeKeystrokes('ctrl-shift-Z'), 'ctrl-shift-Z');
    assert.equal(normalizeKeystrokes('^shift-A'), '^a');
    assert.equal(normalizeKeystrokes('^shift'), '^shift');
    assert.equal(normalizeKeystrokes('ctrl-x ctrl-s'), 'ctrl-x ctrl-s');
    assert.equal(normalizeKeystrokes('ctrl-'), false);
    assert.equal(normalizeKeystrokes('a-ctrl'), false);
    assert.equal(normalizeKeystrokes('custom-key'), false);
});

test('CommandEvent prototype defaults work when upgraded via Object.setPrototypeOf', () => {
    const raw = new CustomEvent('command:move', { bubbles: true, cancelable: true });
    Object.setPrototypeOf(raw, CommandEvent.prototype);

    assert.equal(raw.keyBindingAborted, false);
    assert.equal(raw.propagationStopped, false);

    raw.abortKeyBinding();
    assert.equal(raw.keyBindingAborted, true);
    assert.equal(raw.propagationStopped, true);
});

test('KeyBinding.matches and matchesKeystrokes handle exact, partial, and pending keyup', () => {
    const multi = new KeyBinding('src', 'cmd:save', 'ctrl-x ctrl-s', 'body', 0);
    assert.equal(multi.matches('ctrl-x ctrl-s'), true);
    assert.equal(multi.matches('ctrl-x'), true);
    assert.equal(multi.matches('ctrl-s'), false);
    assert.equal(multi.matchesKeystrokes(['ctrl-x']), MATCH_TYPES.PARTIAL);
    assert.equal(multi.matchesKeystrokes(['ctrl-x', 'ctrl-s']), MATCH_TYPES.EXACT);

    const holdRelease = new KeyBinding('src', 'cmd:release', 'tab ^tab', 'body', 0);
    assert.equal(holdRelease.matchesKeystrokes(['tab']), MATCH_TYPES.PENDING_KEYUP);
    assert.equal(holdRelease.matchesKeystrokes(['tab', '^tab']), MATCH_TYPES.EXACT);
});

test('PartialKeyupMatcher matches and clears pending keyup sequences', () => {
    const matcher = new PartialKeyupMatcher();
    const binding = new KeyBinding('src', 'cmd:release', 'tab ^tab', 'body', 0);
    matcher.addPendingMatch(binding);

    assert.deepEqual(matcher.getMatches('^a'), []);
    assert.deepEqual(matcher.getMatches('^tab'), [binding]);
    assert.deepEqual(matcher.getMatches('^tab'), []);

    matcher.addPendingMatch(binding);
    matcher.clear();
    assert.deepEqual(matcher.getMatches('^tab'), []);
});

test('KeymapManager dispatches DOM commands, CAD mouse/wheel strokes, abortKeyBinding, and resolvers', () => {
    const km = new KeymapManager();
    const body = createMockElement(['body', 'body:not([gizmo])']);
    const viewport = createMockElement(['plasticity-viewport'], body);

    km.add('default', {
        'body:not([gizmo])': {
            'g': 'command:move-fallback',
        },
        'plasticity-viewport': {
            'g': 'command:move-viewport',
            'mouse1': 'orbit:rotate',
            'wheel+up': 'orbit:zoom-in',
            'customkey': 'command:custom',
        },
    });

    const received = [];
    viewport.addEventListener('command:move-viewport', (e) => {
        received.push('viewport');
        assert.equal(e.keyBindingAborted, false);
        e.abortKeyBinding();
    });
    body.addEventListener('command:move-fallback', () => {
        received.push('fallback');
    });
    viewport.addEventListener('orbit:rotate', () => received.push('rotate'));
    viewport.addEventListener('orbit:zoom-in', () => received.push('zoom-in'));
    viewport.addEventListener('command:custom', () => received.push('custom'));

    // Aborting in viewport should fall through to parent body binding
    km.handleKeyboardEvent(KeymapManager.buildKeydownEvent('g', { target: viewport }));
    assert.deepEqual(received, ['viewport', 'fallback']);

    // CAD mouse & wheel synthetic keystrokes
    km.handleKeyboardEvent(KeymapManager.buildKeydownEvent('mouse1', { target: viewport }));
    km.handleKeyboardEvent(KeymapManager.buildKeydownEvent('wheel+up', { target: viewport }));
    assert.deepEqual(received, ['viewport', 'fallback', 'rotate', 'zoom-in']);

    // Custom keystroke resolver
    const resolverDisposable = km.addKeystrokeResolver(({ keystroke }) => {
        if (keystroke === 'f13') return 'customkey';
        return '';
    });
    km.handleKeyboardEvent(KeymapManager.buildKeydownEvent('F13', { target: viewport }));
    assert.deepEqual(received, ['viewport', 'fallback', 'rotate', 'zoom-in', 'custom']);
    resolverDisposable.dispose();
});

test('KeymapManager loads and reloads JSON keymap files using built-in fs', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cad-keymap-'));
    const filePath = path.join(tmpDir, 'keymap.json');
    try {
        fs.writeFileSync(
            filePath,
            JSON.stringify({ 'plasticity-viewport': { 'e': 'command:extrude' } }),
            'utf8'
        );

        const km = new KeymapManager();
        km.loadKeymap(tmpDir);
        assert.equal(km.findKeyBindings({ command: 'command:extrude' }).length, 1);

        fs.writeFileSync(
            filePath,
            JSON.stringify({ 'plasticity-viewport': { 'b': 'command:fillet' } }),
            'utf8'
        );
        km.reloadKeymap(filePath);
        assert.equal(km.findKeyBindings({ command: 'command:extrude' }).length, 0);
        assert.equal(km.findKeyBindings({ command: 'command:fillet' }).length, 1);
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
});
