import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleTrip } from '../src/sample.js';
import { roads } from '../src/roads.js';
import { roadCorridor } from '../src/routing.js';

test('every public summary has a distinct, validated Atlas reference', () => {
  const { markers, readings } = sampleTrip();
  assert.equal(markers.length, 8);
  assert.equal(Object.keys(readings).length, markers.length);
  for (const m of markers) {
    assert.ok(m.sample && readings[m.id]?.length > 80);
    assert.equal(m.sourceUrl, 'https://atlas.thc.texas.gov/Details/' + m.id);
  }
});

test('the two packaged drives cover all sample points within the default radius', () => {
  const { markers } = sampleTrip();
  const ids = new Set();
  for (const road of Object.values(roads)) {
    const matches = roadCorridor(markers, road.coordinates, 5);
    assert.ok(matches.length >= 3);
    matches.forEach(m => ids.add(m.id));
  }
  assert.equal(ids.size, markers.length);
});
