// A low-volume, opt-in road-routing client. The public OSRM demo has no
// uptime guarantee and logs requests. Only send GPS coordinates with explicit consent. Never call it
// from a background timer, or as an automatic fallback. See:
// https://routing.openstreetmap.de/about.html
import { distanceKm, KM_PER_MILE, validCoordinate } from './geo.js';

export const ROUTING_PROVIDER = Object.freeze({
  name: 'OSRM / OpenStreetMap',
  endpoint: 'https://router.project-osrm.org/route/v1/driving/',
  usageUrl: 'https://routing.openstreetmap.de/about.html',
  attributionUrl: 'https://www.openstreetmap.org/copyright',
  fixMapUrl: 'https://www.openstreetmap.org/fixthemap',
});
const KM_PER_DEGREE = (Math.PI * 6371.0088) / 180;
const MAX_ROUTE_POINTS = 25000;

function routingError(message, code) {
  const e = new Error(message);
  e.code = code;
  return e;
}
function cancelled() {
  return routingError('Road route request cancelled.', 'ABORTED');
}
function normalizePoint(value) {
  const p = Array.isArray(value) ? value : value?.coordinates;
  if (!validCoordinate(p))
    throw routingError('Choose a valid start and destination.', 'INVALID_ENDPOINT');
  return [Number(p[0].toFixed(6)), Number(p[1].toFixed(6))];
}
function pause(ms, signal) {
  if (signal?.aborted) return Promise.reject(cancelled());
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const cleanup = () => signal?.removeEventListener('abort', abort);
    const timer = setTimeout(() => {
      cleanup();
      resolve();
    }, ms);
    const abort = () => {
      clearTimeout(timer);
      cleanup();
      reject(cancelled());
    };
    signal?.addEventListener('abort', abort, { once: true });
  });
}
// Reject promptly on cancellation even if the fetch implementation (or the
// predecessor in the rate-limit queue) does not respond to AbortSignal.
function withAbort(promise, signal, error = cancelled) {
  if (signal.aborted) return Promise.reject(error());
  return new Promise((resolve, reject) => {
    const cleanup = () => signal.removeEventListener('abort', abort);
    const abort = () => {
      cleanup();
      reject(error());
    };
    signal.addEventListener('abort', abort, { once: true });
    Promise.resolve(promise).then(
      (v) => {
        cleanup();
        resolve(v);
      },
      (e) => {
        cleanup();
        reject(e);
      },
    );
  });
}
function immutableRoute(raw) {
  if (raw?.code === 'NoRoute' || raw?.code === 'NoSegment')
    throw routingError('No road route was found. Try different cities or open Maps.', 'NO_ROUTE');
  if (raw?.code !== 'Ok')
    throw routingError('The routing service did not return a route.', 'BAD_RESPONSE');
  const r = raw.routes?.[0],
    p = r?.geometry?.coordinates;
  if (
    r?.geometry?.type !== 'LineString' ||
    !Array.isArray(p) ||
    p.length < 2 ||
    p.length > MAX_ROUTE_POINTS ||
    !p.every(validCoordinate) ||
    !Number.isFinite(r.distance) ||
    r.distance <= 0 ||
    !Number.isFinite(r.duration) ||
    r.duration <= 0
  ) {
    throw routingError('The routing service returned invalid route data.', 'BAD_RESPONSE');
  }
  const coordinates = Object.freeze(p.map((x) => Object.freeze([x[0], x[1]])));
  return Object.freeze({
    coordinates,
    distanceKm: r.distance / 1000,
    durationMinutes: r.duration / 60,
    source: ROUTING_PROVIDER.name,
  });
}

/** A client instance with a memory-only LRU cache and serial rate limiter.
 * Each network request begins at least one second after the previous one.
 * There are no retries. Cache hits make no network calls.
 */
export function createRoutingClient({
  fetchImpl = globalThis.fetch?.bind(globalThis),
  timeoutMs = 12000,
  minIntervalMs = 1000,
  cacheTTLms = 15 * 60 * 1000,
  maxCacheEntries = 24,
  now = Date.now,
} = {}) {
  if (
    !Number.isFinite(timeoutMs) ||
    timeoutMs <= 0 ||
    !Number.isFinite(cacheTTLms) ||
    cacheTTLms < 0 ||
    !Number.isFinite(minIntervalMs) ||
    minIntervalMs < 0 ||
    !Number.isInteger(maxCacheEntries) ||
    maxCacheEntries < 0
  )
    throw new TypeError('Invalid routing client configuration.');
  // Enforce the provider's maximum request frequency even if a caller supplies
  // a shorter interval; a larger interval is always allowed.
  const interval = Math.max(1000, minIntervalMs);
  let lastStart = -Infinity,
    gate = Promise.resolve();
  const cache = new Map();
  function readCache(key) {
    const item = cache.get(key);
    if (!item) return null;
    if (item.expires <= now()) {
      cache.delete(key);
      return null;
    }
    cache.delete(key);
    cache.set(key, item);
    return item.value;
  }
  function remember(key, value) {
    if (maxCacheEntries === 0 || cacheTTLms === 0) return;
    cache.delete(key);
    cache.set(key, { value, expires: now() + cacheTTLms });
    while (cache.size > maxCacheEntries) cache.delete(cache.keys().next().value);
  }
  async function fetchRoadRoute(origin, destination, { signal } = {}) {
    if (signal?.aborted) throw cancelled();
    const start = normalizePoint(origin),
      end = normalizePoint(destination);
    if (start[0] === end[0] && start[1] === end[1])
      throw routingError('Start and destination must be different.', 'SAME_ENDPOINT');
    const key = start.join(',') + ';' + end.join(',');
    const hit = readCache(key);
    if (hit) return hit;
    if (typeof fetchImpl !== 'function')
      throw routingError('Road routing is unavailable in this browser.', 'UNAVAILABLE');
    const controller = new AbortController();
    const abort = () => controller.abort(signal?.reason);
    signal?.addEventListener('abort', abort, { once: true });
    let timer;
    let timedOut = false;
    try {
      const turn = gate.then(async () => {
        if (controller.signal.aborted) throw cancelled();
        // Rechecking after queue wait also avoids unnecessary requests for routes
        // which another caller completed while this caller waited.
        const cached = readCache(key);
        if (cached) return cached;
        await pause(Math.max(0, lastStart + interval - now()), controller.signal);
        if (controller.signal.aborted) throw cancelled();
        const lateCache = readCache(key);
        if (lateCache) return lateCache;
        lastStart = now();
        return null;
      });
      gate = turn.then(
        () => undefined,
        () => undefined,
      );
      const fromGate = await withAbort(turn, controller.signal);
      if (fromGate) return fromGate;
      const url =
        ROUTING_PROVIDER.endpoint +
        key +
        '?overview=full&geometries=geojson&steps=false&alternatives=false&generate_hints=false';
      timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs);
      const onAbort = () =>
        timedOut
          ? routingError('Road routing timed out. Try again or open Maps.', 'TIMEOUT')
          : cancelled();
      let response;
      try {
        response = await withAbort(
          fetchImpl(url, {
            method: 'GET',
            signal: controller.signal,
            credentials: 'omit',
            cache: 'no-store',
          }),
          controller.signal,
          onAbort,
        );
      } catch (e) {
        if (controller.signal.aborted) throw onAbort();
        throw routingError(
          'Could not reach the road-routing service. Check your connection or open Maps.',
          'NETWORK',
        );
      }
      if (!response?.ok)
        throw routingError(
          response?.status === 429
            ? 'Road routing is busy. Please wait before trying again.'
            : 'Road routing is temporarily unavailable. Try again or open Maps.',
          response?.status === 429 ? 'RATE_LIMIT' : 'HTTP',
        );
      let raw;
      try {
        raw = await withAbort(response.json(), controller.signal, onAbort);
      } catch (e) {
        if (controller.signal.aborted) throw onAbort();
        throw routingError('The routing service returned an unreadable response.', 'BAD_RESPONSE');
      }
      const value = immutableRoute(raw);
      remember(key, value);
      return value;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
    }
  }
  return Object.freeze({ fetchRoadRoute, clearCache: () => cache.clear() });
}

const defaultClient = createRoutingClient();
export const fetchRoadRoute = (origin, destination, options) =>
  defaultClient.fetchRoadRoute(origin, destination, options);

/** Select markers within the straight-line corridor of a route polyline.
 * Unlike the prototype corridor, this precomputes segment projections and
 * spatially bins expanded segment bounds once, rather than revalidating and
 * recomputing route geometry for every marker. Distances and route order are
 * identical in intent to nearestOnRoute(), not roadway detour estimates.
 * Primarily intended for regional routes, including Texas.
 */
export function roadCorridor(markers, route, radiusMiles) {
  if (!Array.isArray(route) || route.length < 2 || !route.every(validCoordinate))
    throw new Error('Invalid route.');
  if (!Number.isFinite(radiusMiles) || radiusMiles < 0) throw new Error('Invalid search radius.');
  const radius = radiusMiles * KM_PER_MILE;
  const cell = 0.25;
  const bins = new Map();
  const segments = [];
  let traversed = 0,
    entries = 0,
    indexed = true;
  const latPad = radius / KM_PER_DEGREE;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1],
      b = route[i];
    const xScale = KM_PER_DEGREE * Math.cos(((a[1] + b[1]) * Math.PI) / 360);
    const dx = (b[0] - a[0]) * xScale,
      dy = (b[1] - a[1]) * KM_PER_DEGREE,
      len2 = dx * dx + dy * dy;
    const segmentKm = distanceKm(a, b);
    const lonPad = xScale > 1e-12 ? Math.min(360, radius / xScale) : 360;
    // Tiny epsilon keeps cell-boundary candidates from disappearing due to
    // floating-point rounding at the exact search radius.
    const s = {
      a,
      xScale,
      dx,
      dy,
      len2,
      segmentKm,
      alongKm: traversed,
      minX: Math.min(a[0], b[0]) - lonPad - 1e-10,
      maxX: Math.max(a[0], b[0]) + lonPad + 1e-10,
      minY: Math.min(a[1], b[1]) - latPad - 1e-10,
      maxY: Math.max(a[1], b[1]) + latPad + 1e-10,
    };
    segments.push(s);
    traversed += segmentKm;
    if (indexed) {
      const left = Math.floor(s.minX / cell),
        right = Math.floor(s.maxX / cell),
        bottom = Math.floor(s.minY / cell),
        top = Math.floor(s.maxY / cell);
      entries += (right - left + 1) * (top - bottom + 1);
      // Extremely large or geographically unusual routes avoid unbounded
      // spatial-index allocations and fall back to the precomputed segments.
      if (entries > 1000000) {
        indexed = false;
        bins.clear();
        continue;
      }
      for (let x = left; x <= right; x++)
        for (let y = bottom; y <= top; y++) {
          const k = x + ',' + y;
          if (!bins.has(k)) bins.set(k, []);
          bins.get(k).push(s);
        }
    }
  }
  const result = [];
  for (const m of markers) {
    const p = m?.coordinates;
    if (!validCoordinate(p)) continue;
    const candidates = indexed
      ? (bins.get(Math.floor(p[0] / cell) + ',' + Math.floor(p[1] / cell)) ?? [])
      : segments;
    let best = Infinity,
      alongKm = 0;
    for (const s of candidates) {
      if (p[0] < s.minX || p[0] > s.maxX || p[1] < s.minY || p[1] > s.maxY) continue;
      const px = (p[0] - s.a[0]) * s.xScale,
        py = (p[1] - s.a[1]) * KM_PER_DEGREE;
      const t = s.len2 ? Math.max(0, Math.min(1, (px * s.dx + py * s.dy) / s.len2)) : 0;
      const d = Math.hypot(px - t * s.dx, py - t * s.dy);
      if (d < best) {
        best = d;
        alongKm = s.alongKm + t * s.segmentKm;
      }
    }
    if (best <= radius) result.push({ ...m, distanceKm: best, alongKm });
  }
  return result;
}
