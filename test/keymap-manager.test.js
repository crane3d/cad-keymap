const test = require('node:test');
const assert = require('node:assert/strict');

// clear-cut uses `document.createElement('div').webkitMatchesSelector` to validate CSS selectors.
if (typeof globalThis.document === 'undefined') {
    globalThis.document = {
        createElement() {
            return {
                webkitMatchesSelector() {
                    return true;
                },
            };
        },
        contains() {
            return false;
        },
    };
}

const KeymapManager = require('../dist/index.js');

test('KeymapManager registers and queries bindings in Node without navigator.keyboard', () => {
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

    const bindings = km.getKeyBindings();
    assert.equal(bindings.length, 5);

    const moveBindings = km.findKeyBindings({ command: 'command:move' });
    assert.equal(moveBindings.length, 1);
    assert.equal(moveBindings[0].keystrokes, 'g');

    disposable.dispose();
    assert.equal(km.getKeyBindings().length, 0);
});
