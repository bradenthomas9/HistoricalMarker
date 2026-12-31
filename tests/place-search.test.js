import test from 'node:test';
import assert from 'node:assert/strict';
import { placeMatches } from '../src/place-search.js';
import { filterCandidates } from '../src/discovery.js';

const mansion = { id: '5007002083', name: 'Fulton Mansion', county: 'Aransas', category: 'houses' };
const nearby = { id: '5007002537', name: 'Home of George W. Fulton', county: 'Aransas' };
const markers = [nearby, mansion];

test('Rockport visitors can search by common name, locality, or historical name', () => {
  for (const q of ['Fulton Mansion', 'FULTON MANSION, Rockport TX', 'Rockport', 'Oakhurst',
    'Fulton Mansion in Rockport, Texas', 'Aransas County Fulton Mansion', 'Fulton Mansion State Historic Site']) {
    assert.equal(placeMatches(markers, q)[0], mansion, q);
    assert.ok(filterCandidates(markers, { query: q }).includes(mansion), q);
  }
});

test('repeated name searches are independent of route and preferences', () => {
  const query = 'Fulton Mansion';
  assert.deepEqual(filterCandidates(markers, { selected: ['work'], query }), []);
  assert.deepEqual(filterCandidates([], { query }), []);
  assert.deepEqual(placeMatches(markers, query), [mansion]);
  assert.deepEqual(placeMatches(markers, ''), []);
  assert.deepEqual(placeMatches(markers, query), [mansion]);
});
