import { test } from 'node:test';
import assert from 'node:assert/strict';
import { visibleDots, nearestDot } from '../src/marker-picker.js';
import { shortPreview, illustration, cleanReading } from '../src/previews.js';
function hit(id, x, y) {
  return { x, y, m: { id, name: 'Marker ' + id } };
}
test('crowded locations prioritize the current marker, saved places, then readings', () => {
  const all = [hit('a', 45, 50), hit('b', 45, 50), hit('c', 50, 50), hit('d', 87, 50)];
  const selected = (m) => m.id === 'b';
  assert.deepEqual(visibleDots(all, 'a', selected, { c: 'text' }), [all[0], all[3]]);
  assert.deepEqual(visibleDots(all, null, selected, { c: 'text' }), [all[1], all[3]]);
  assert.deepEqual(
    visibleDots(all, null, () => false, { c: 'text' }),
    [all[2], all[3]],
  );
  assert.equal(all.length, 4);
});
test('overlapping tap areas open only the nearest dot and ignore empty space', () => {
  const dots = [hit(1, 44, 44), hit(2, 68, 44)];
  assert.equal(nearestDot(dots, 55, 44).m.id, 1);
  assert.equal(nearestDot(dots, 57, 44).m.id, 2);
  assert.equal(nearestDot(dots, 35, 28).m.id, 1);
  assert.equal(nearestDot(dots, 20, 44), undefined);
});
test('Ellis County previews correct shorthand and give each subject its own plate', () => {
  const house = { id: '5139007064', name: 'Fry–Butcher House', sourceUrl: 'atlas' };
  const court = { id: '5139007091', name: 'Ellis County Courthouse', sourceUrl: 'atlas' };
  assert.match(shortPreview(house, '150 arces'), /150 acres/);
  assert.match(shortPreview(court, 'Built in 1895.'), /the east door/);
  assert.equal(illustration(house).index, 0);
  assert.equal(illustration(court).index, 1);
  assert.equal(cleanReading('150 arces'), '150 acres');
  assert.equal(shortPreview({ ...house, sample: true }, 'An original sample.'), 'An original sample.');
});
test('short previews keep names intact, avoid clipped clauses and preserve catalog-only records', () => {
  const line = 'Dr. J. C. Brown came to St. Louis in 1885.';
  assert.equal(shortPreview({}, line + ' The ' + 'word '.repeat(80) + '.'), line);
  assert.equal(
    shortPreview({}, 'Built 1895. The courthouse opened to the public in 1897.'),
    'The courthouse opened to the public in 1897.',
  );
  assert.equal(
    shortPreview({ category: 'education', markerYear: '1978' }, 'Built 1901.'),
    'education · Marker year 1978',
  );
  assert.doesNotMatch(shortPreview({}, 'x '.repeat(300)), /…/);
});
