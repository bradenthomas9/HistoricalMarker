import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoutingClient, roadCorridor, ROUTING_PROVIDER } from '../src/routing.js';
import { nearestOnRoute, KM_PER_MILE } from '../src/geo.js';

const origin = { name: 'Tyler', coordinates: [-95.302, 32.351] },
  destination = { name: 'Nacogdoches', coordinates: [-94.655, 31.603] };
const polyline = [origin.coordinates, [-95.01, 31.99], destination.coordinates];
function success() {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      code: 'Ok',
      routes: [
        { geometry: { type: 'LineString', coordinates: polyline }, distance: 140000, duration: 6300 },
      ],
    }),
  };
}
test('OSRM client emits an explicit full route request and caches the immutable result', async () => {
  const calls = [];
  const client = createRoutingClient({
    fetchImpl: async (url, opts) => {
      calls.push([url, opts]);
      return success();
    },
  });
  const route = await client.fetchRoadRoute(origin, destination);
  assert.deepEqual(route.coordinates, polyline);
  assert.equal(route.distanceKm, 140);
  assert.equal(route.durationMinutes, 105);
  assert.equal(route.source, ROUTING_PROVIDER.name);
  assert.ok(Object.isFrozen(route.coordinates[0]));
  const url = new URL(calls[0][0]);
  assert.equal(url.origin, 'https://router.project-osrm.org');
  assert.equal(url.pathname, '/route/v1/driving/-95.302,32.351;-94.655,31.603');
  assert.equal(url.searchParams.get('overview'), 'full');
  assert.equal(url.searchParams.get('geometries'), 'geojson');
  assert.equal(url.searchParams.get('steps'), 'false');
  assert.equal(calls[0][1].credentials, 'omit');
  assert.strictEqual(await client.fetchRoadRoute(origin.coordinates, destination.coordinates), route);
  assert.equal(calls.length, 1);
});
test('invalid and identical endpoints cause no network requests', async () => {
  const client = createRoutingClient({ fetchImpl: () => assert.fail('unexpected request') });
  await assert.rejects(client.fetchRoadRoute([999, 22], destination), { code: 'INVALID_ENDPOINT' });
  await assert.rejects(client.fetchRoadRoute(origin, origin), { code: 'SAME_ENDPOINT' });
});
test('graceful provider failures do not create a fabricated route or cache the failure', async () => {
  const cases = [
    [() => ({ ok: false, status: 429 }), 'RATE_LIMIT'],
    [() => ({ ok: false, status: 503 }), 'HTTP'],
    [() => ({ ok: true, json: async () => ({ code: 'NoRoute' }) }), 'NO_ROUTE'],
    [
      () => ({
        ok: true,
        json: async () => ({
          code: 'Ok',
          routes: [
            {
              geometry: {
                type: 'LineString',
                coordinates: [
                  [999, 1],
                  [2, 3],
                ],
              },
              distance: 1,
              duration: 1,
            },
          ],
        }),
      }),
      'BAD_RESPONSE',
    ],
    [
      () => ({
        ok: true,
        json: async () => {
          throw new SyntaxError('bad json');
        },
      }),
      'BAD_RESPONSE',
    ],
    [
      () => {
        throw new TypeError('fetch failed');
      },
      'NETWORK',
    ],
  ];
  for (const [fn, code] of cases) {
    const client = createRoutingClient({ fetchImpl: async () => fn() });
    await assert.rejects(client.fetchRoadRoute(origin, destination), { code });
  }
});
test('timeout works even if the mocked fetch does not handle abort', async () => {
  const client = createRoutingClient({ fetchImpl: () => new Promise(() => {}), timeoutMs: 10 });
  await assert.rejects(client.fetchRoadRoute(origin, destination), { code: 'TIMEOUT' });
});
test('caller cancellation aborts a fetch and a pre-aborted signal sends nothing', async () => {
  const ac = new AbortController();
  let requests = 0;
  const client = createRoutingClient({
    fetchImpl: () => {
      requests++;
      return new Promise(() => {});
    },
  });
  setTimeout(() => ac.abort(), 20);
  await assert.rejects(client.fetchRoadRoute(origin, destination, { signal: ac.signal }), {
    code: 'ABORTED',
  });
  await assert.rejects(client.fetchRoadRoute(origin, destination, { signal: ac.signal }), {
    code: 'ABORTED',
  });
  assert.equal(requests, 1);
});
test('concurrent different routes respect minimum network request interval', async () => {
  const times = [];
  const client = createRoutingClient({
    fetchImpl: async () => {
      times.push(Date.now());
      return success();
    },
    minIntervalMs: 0,
  });
  await Promise.all([
    client.fetchRoadRoute(origin, destination),
    client.fetchRoadRoute(destination, origin),
  ]);
  assert.equal(times.length, 2);
  assert.ok(times[1] - times[0] >= 995, `interval was ${times[1] - times[0]} ms`);
});
test('coalesced cache hit and aborted queue avoid unnecessary network requests', async () => {
  const ac = new AbortController();
  let calls = 0;
  const client = createRoutingClient({
    fetchImpl: async () => {
      calls++;
      return success();
    },
  });
  const first = await client.fetchRoadRoute(origin, destination);
  const queued = client.fetchRoadRoute(destination, origin, { signal: ac.signal });
  setTimeout(() => ac.abort(), 20);
  await assert.rejects(queued, { code: 'ABORTED' });
  assert.strictEqual(await client.fetchRoadRoute(origin, destination), first);
  assert.equal(calls, 1);
});
test('road corridor matches original nearest-route geometry and preserves marker order', () => {
  const route = [
    [-95.3, 32.35],
    [-95.1, 32.07],
    [-95.1, 32.07],
    [-94.82, 31.91],
    [-94.65, 31.6],
  ];
  const markers = [];
  for (let i = 0; i < 200; i++)
    markers.push({ id: i, coordinates: [-96 + (i % 20) / 10, 31 + Math.floor(i / 20) / 5] });
  markers.push({ id: 'exact', coordinates: route[2] });
  const expected = markers
    .map((m) => ({ ...m, ...nearestOnRoute(m.coordinates, route) }))
    .filter((m) => m.distanceKm <= 15 * KM_PER_MILE);
  const actual = roadCorridor(markers, route, 15);
  assert.equal(actual.length, expected.length);
  for (let i = 0; i < actual.length; i++) {
    assert.equal(actual[i].id, expected[i].id);
    assert.ok(Math.abs(actual[i].distanceKm - expected[i].distanceKm) < 1e-9);
    assert.ok(Math.abs(actual[i].alongKm - expected[i].alongKm) < 1e-9);
  }
  assert.equal(roadCorridor(markers, route, 0).find((m) => m.id === 'exact').distanceKm, 0);
});
