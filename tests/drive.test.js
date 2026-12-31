import assert from 'node:assert/strict';
import test from 'node:test';
import { createReader } from '../src/reader.js';

test('GPS fix arriving during the greeting triggers one reading, with safe cancellation', () => {
  const nodes = new Map(),
    listeners = {},
    queue = [],
    cleared = [],
    heard = [];
  function node(id) {
    if (!nodes.has(id)) nodes.set(id, { value: 'device', querySelector: () => ({}) });
    return nodes.get(id);
  }
  let position, denied;
  const mocks = {
    localStorage: { getItem: () => 'device', setItem() {} },
    window: { addEventListener() {}, speechSynthesis: { speak: (v) => queue.push(v), cancel() {} } },
    document: { getElementById: node, addEventListener: (k, f) => (listeners[k] = f) },
    navigator: {
      geolocation: {
        watchPosition: (ok, err) => {
          position = ok;
          denied = err;
          return 0;
        },
        clearWatch: (id) => cleared.push(id),
      },
    },
    SpeechSynthesisUtterance: class {
      constructor(text) {
        this.text = text;
      }
    },
  };
  const originals = Object.getOwnPropertyDescriptors(globalThis);
  try {
    for (const [name, value] of Object.entries(mocks))
      Object.defineProperty(globalThis, name, { configurable: true, value });
    const reader = createReader(
      new Set(),
      (ids) => heard.push(ids),
      () => {},
      new Set(),
      () => '',
      () => {},
    );
    const marks = [1, 2].map((id) => ({
      id,
      name: 'Station ' + id,
      coordinates: [-96, 32 + id * 0.001],
      sourceUrl: 'https://example.org/',
    }));
    reader.update(marks, { 1: 'First station.', 2: 'Second station.' }, true, false);
    node('drive').onclick();
    const fix = { coords: { accuracy: 12, longitude: -96, latitude: 32 } };
    position(fix);
    assert.equal(queue.length, 1);
    queue.shift().onend();
    assert.equal(queue.length, 1);
    assert.match(queue[0].text, /First station/);
    queue.shift().onend();
    assert.deepEqual(heard, [[1]]);
    position(fix);
    assert.equal(queue.length, 0);
    document.hidden = true;
    listeners.visibilitychange();
    assert.deepEqual(cleared, [0]);
    position(fix);
    assert.equal(queue.length, 0);
    node('drive').onclick();
    denied({ code: 1 });
    assert.match(node('drive-status').textContent, /Allow location/);
    assert.deepEqual(cleared, [0, 0]);
  } finally {
    for (const k of Object.keys(mocks)) {
      if (originals[k]) Object.defineProperty(globalThis, k, originals[k]);
      else delete globalThis[k];
    }
  }
});
