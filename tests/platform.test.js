import test from 'node:test';
import assert from 'node:assert/strict';
import { roads } from '../src/roads.js';
import { distanceKm } from '../src/geo.js';
import { countyShapes } from '../src/atlas-map.js';
import { phrases } from '../src/narrator.js';
import { opening, sensitiveText } from '../src/stories.js';
import { regionForPoint } from '../src/fieldguide.js';
import { filterCandidates } from '../src/discovery.js';

test('four road snapshots start and end within 1 km of the chosen cities', () => {
  assert.equal(Object.keys(roads).length, 4);
  for (const [pair, road] of Object.entries(roads)) {
    const [start, end] = pair.split(';').map((point) => point.split(',').map(Number));
    assert.ok(road.coordinates.length > 100);
    assert.ok(distanceKm(start, road.coordinates[0]) < 1);
    assert.ok(distanceKm(end, road.coordinates.at(-1)) < 1);
    assert.ok(road.distanceKm > distanceKm(start, end));
    assert.ok(road.durationMinutes > 0);
  }
});
test('regional theme changes along the eastbound drive', () => {
  const road = roads['-97.146,31.549;-94.655,31.603'];
  assert.equal(regionForPoint(road.coordinates[0]), 'prairie');
  assert.equal(regionForPoint(road.coordinates.at(-1)), 'pine');
});
test('narration chunks preserve the text and handle long sentences', () => {
  const text =
    'A. B. Smith was here. ' +
    'A long sentence with a place name. '.repeat(50) +
    'North Texas '.repeat(50);
  assert.equal(phrases(text).join(''), text);
  assert.ok(phrases(text).every((s) => s.length <= 181));
});
test('an excerpt does not stop at a street abbreviation', () => {
  const text = 'An early road '.repeat(15) + 'ran to St. Louis. Other details follow.';
  assert.ok(opening(text).endsWith('Louis.'));
});
test('exclusions do not erase historical eras', () => {
  const records = ['Civil War', 'segregation, Jim Crow', 'World War II'].map((name) => ({
    name,
    category: name,
  }));
  assert.equal(filterCandidates(records, { hideDifficult: true }).length, 3);
  assert.equal(sensitiveText('A story of slavery and emancipation.'), false);
});
test('county map accepts multipart features', () => {
  const ring = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 0],
  ];
  const shape = countyShapes({
    features: [
      {
        properties: { CNTY_NM: 'Test' },
        geometry: { type: 'MultiPolygon', coordinates: [[ring], [ring]] },
      },
    ],
  })[0];
  assert.deepEqual(shape.center, [0.5, 0.5]);
  assert.equal(shape.rings.length, 2);
});
