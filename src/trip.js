import { validCoordinate } from './geo.js';
export const MAX_TRIP_STOPS = 3;
// Single destinations use Apple Map Links, including on iOS before 18.4.
// Multi-stop routes use Apple's unified directions URL with repeated waypoints.
export function navigationUrl(origin, destination, stops = []) {
  if (!destination) throw new Error('A destination is required');
  const points = stops.filter((s) => validCoordinate(s.coordinates)).slice(0, MAX_TRIP_STOPS);
  const url = new URL(points.length ? 'https://maps.apple.com/directions' : 'https://maps.apple.com/');
  const p = url.searchParams;
  if (origin) p.set(points.length ? 'source' : 'saddr', origin);
  p.set(points.length ? 'destination' : 'daddr', destination);
  for (const {
    coordinates: [lon, lat],
  } of points)
    p.append('waypoint', lat + ',' + lon);
  p.set(points.length ? 'mode' : 'dirflg', points.length ? 'driving' : 'd');
  return url.href.replaceAll('+', '%20');
}
export function markerUrl({ coordinates }, provider = 'apple') {
  if (!validCoordinate(coordinates)) throw new Error('Invalid marker coordinates');
  const ll = coordinates[1] + ',' + coordinates[0];
  if (provider === 'waze')
    return 'https://www.waze.com/ul?ll=' + encodeURIComponent(ll) + '&navigate=yes';
  return navigationUrl(null, ll);
}
export function orderedTripStops(markers, ids) {
  return markers
    .filter((m) => ids.has(m.id))
    .sort((a, b) => (a.alongKm ?? Infinity) - (b.alongKm ?? Infinity) || a.name.localeCompare(b.name))
    .slice(0, MAX_TRIP_STOPS);
}
export function stableSavedMarkerIds(saved) {
  return new Set([...saved].map((id) => String(id).replace(/^(\d{10})-\d+$/, '$1')));
}
