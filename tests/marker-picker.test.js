import { test } from 'node:test';
import assert from 'node:assert/strict';
import { groupMarkers, orderedMarkers } from '../src/marker-picker.js';

function hit(id, x, y) {
  return { x, y, m: { id, name: 'Marker ' + id, alongKm: id } };
}

test('touch areas never overlap and each underlying record appears once', () => {
  const points = Array.from({ length: 550 }, (_, i) =>
    hit(i, 32 + ((i * 19) % 300), 38 + ((i * 67) % 200)),
  );
  const groups = groupMarkers(points);
  assert.deepEqual(
    groups.flatMap((g) => g.items).sort((a, b) => a.m.id - b.m.id),
    points,
  );
  for (const [i, a] of groups.entries()) {
    for (const b of groups.slice(i + 1)) {
      assert.ok(Math.abs(a.x - b.x) >= 44 || Math.abs(a.y - b.y) >= 44);
    }
    assert.ok(a.items.every((h) => Math.abs(h.x - a.x) < 44 && Math.abs(h.y - a.y) < 44));
  }
});

test('coincident markers can be picked individually including records without text', () => {
  const points = [hit(3, 50, 50), hit(1, 50, 50), hit(2, 50, 50)];
  const groups = groupMarkers(points);
  assert.equal(groups.length, 1);
  assert.deepEqual(
    orderedMarkers(groups[0].items, { 2: 'Two', 3: 'Three' }).map((m) => m.id),
    [2, 3, 1],
  );
});

test('separate points stay separate at exactly one target width', () => {
  assert.equal(groupMarkers([hit(1, 0, 0), hit(2, 44, 0), hit(3, 0, 44)]).length, 3);
  assert.deepEqual(groupMarkers([]), []);
});
