import test from 'node:test';
import assert from 'node:assert/strict';
import { navigationUrl, orderedTripStops, stableSavedMarkerIds } from '../src/trip.js';
import { readMarkers } from '../src/imports.js';
test('maps handoff includes no more than three stops in route order', () => {
  const list = [
    { id: 'b', name: 'B', coordinates: [-95, 31], alongKm: 20 },
    { id: 'a', name: 'A', coordinates: [-96, 32], alongKm: 5 },
    { id: 'c', name: 'C', coordinates: [-94, 30], alongKm: 40 },
    { id: 'd', name: 'D', coordinates: [-93, 30], alongKm: 50 },
  ];
  const ordered = orderedTripStops(list, new Set(list.map((x) => x.id)));
  assert.deepEqual(
    ordered.map((m) => m.id),
    ['a', 'b', 'c'],
  );
  const url = new URL(navigationUrl('Tyler, Texas', 'Nacogdoches, Texas', ordered));
  assert.equal(url.hostname, 'maps.apple.com');
  assert.deepEqual(url.searchParams.getAll('waypoint'), ['32,-96', '31,-95', '30,-94']);
  assert.equal(url.searchParams.get('source'), 'Tyler, Texas');
  assert.equal(url.searchParams.get('destination'), 'Nacogdoches, Texas');
});
test('old saved statewide marker IDs migrate to stable identities', () =>
  assert.deepEqual(
    [...stableSavedMarkerIds(new Set(['5215003127-55', 'custom-id']))],
    ['5215003127', 'custom-id'],
  ));
test('Atlas record IDs do not depend on data order', () => {
  const f = (id) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [-97, 31] },
    properties: { source_url: 'https://atlas.thc.texas.gov/Details/' + id },
  });
  const a = f('5000000001'),
    b = f('5000000002');
  const parse = (features) => readMarkers({ type: 'FeatureCollection', features });
  assert.equal(parse([a, b])[0].id, parse([b, a])[1].id);
  assert.equal(parse([a, b])[0].id, '5000000001');
});
