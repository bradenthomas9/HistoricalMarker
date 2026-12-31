import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, filterCandidates, corridor, orderStops, directionsUrl } from '../src/discovery.js';
const marker = (id, name, category, coordinates = [-95, 31]) => ({ id, name, category, coordinates });
const records = [
  marker('a', 'Old depot', 'railroads'),
  marker('b', 'Historic Cemetery', 'cemetery; railroads'),
  marker('c', 'Railroad massacre', 'massacres; railroads'),
  marker('d', 'Caddo site', 'Native Americans'),
];
test('interests and avoidance are separate', () => {
  assert.deepEqual(
    filterCandidates(records, { selected: ['work'] }).map((m) => m.id),
    ['a', 'c'],
  );
  assert.deepEqual(
    filterCandidates(records, { selected: ['work'], hideDifficult: true }).map((m) => m.id),
    ['a'],
  );
  assert.deepEqual(
    filterCandidates(records, { hideCemeteries: false, hideDifficult: false }).map((m) => m.id),
    ['a', 'b', 'c', 'd'],
  );
});
test('source topics identify Indigenous history and no fabricated category', () => {
  assert.ok(classify(records[3]).groups.includes('culture'));
  assert.equal(classify(marker('z', 'Unknown', 'Uncategorized')).groups.length, 0);
});
test('query and corridor limit and routes can be ordered', () => {
  assert.equal(filterCandidates(records, { query: 'Caddo' }).length, 1);
  const found = corridor(
    records,
    [
      [-95, 30],
      [-95, 32],
    ],
    5,
  );
  assert.equal(found.length, 4);
  assert.equal(orderStops(found, 'route').length, 4);
});
test('directions destination uses marker coordinates', () => {
  const u = new URL(directionsUrl(records[0]));
  assert.equal(u.hostname, 'maps.apple.com');
  assert.equal(u.searchParams.get('daddr'), '31,-95');
  const waze = new URL(directionsUrl(records[0], 'waze'));
  assert.equal(waze.hostname, 'www.waze.com');
  assert.equal(waze.searchParams.get('ll'), '31,-95');
  assert.equal(waze.searchParams.get('navigate'), 'yes');
});
