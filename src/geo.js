import { matchesTopicFilters } from './topics.js';

// Coordinates use GeoJSON convention: [longitude, latitude].
// Corridor distances approximate straight-line distance, not road detours.
const KM_PER_DEGREE = Math.PI * 6371.0088 / 180;
export const KM_PER_MILE = 1.609344;

export function validCoordinate(p) {
  return Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) &&
    Number.isFinite(p[1]) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90;
}

export function distanceKm(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b[1] - a[1]) * rad;
  const dLon = (b[0] - a[0]) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) *
    Math.cos(b[1] * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function nearestOnRoute(point, route) {
  if (!validCoordinate(point) || !Array.isArray(route) || route.length < 2 ||
      !route.every(validCoordinate)) throw new Error('Invalid point or route.');
  let best = { distanceKm: Infinity, alongKm: 0 };
  let traversed = 0;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i];
    const xScale = KM_PER_DEGREE * Math.cos((a[1] + b[1]) * Math.PI / 360);
    const dx = (b[0] - a[0]) * xScale, dy = (b[1] - a[1]) * KM_PER_DEGREE;
    const px = (point[0] - a[0]) * xScale, py = (point[1] - a[1]) * KM_PER_DEGREE;
    const len2 = dx * dx + dy * dy;
    const t = len2 ? Math.max(0, Math.min(1, (px * dx + py * dy) / len2)) : 0;
    const segmentKm = distanceKm(a, b);
    const d = Math.hypot(px - t * dx, py - t * dy);
    if (d < best.distanceKm) best = { distanceKm: d, alongKm: traversed + t * segmentKm };
    traversed += segmentKm;
  }
  return best;
}

export function routeLengthKm(route) {
  return route.slice(1).reduce((sum, p, i) => sum + distanceKm(route[i], p), 0);
}

export function findMarkers(route, markers, radiusMiles, category = 'all') {
  if (!Number.isFinite(radiusMiles) || radiusMiles < 0) throw new Error('Invalid search radius.');
  const filters = typeof category === 'string' ? { include: category === 'all' ? [] : [category] } : category;
  return markers
    .filter(m => matchesTopicFilters(m, filters))
    .map(m => ({ ...m, ...nearestOnRoute(m.coordinates, route) }))
    .filter(m => m.distanceKm <= radiusMiles * KM_PER_MILE)
    .sort((a, b) => a.alongKm - b.alongKm || a.distanceKm - b.distanceKm);
}
