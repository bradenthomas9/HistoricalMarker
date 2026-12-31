import { validCoordinate } from './geo.js';

export function readRoute(data) {
  const geometry = data?.type === 'Feature' ? data.geometry : data;
  if (geometry?.type !== 'LineString' || !Array.isArray(geometry.coordinates) ||
      geometry.coordinates.length < 2 || !geometry.coordinates.every(validCoordinate)) {
    throw new Error('Import a GeoJSON LineString or Feature containing a LineString.');
  }
  return geometry.coordinates.map(p => p.slice(0, 2));
}

export function readMarkers(data) {
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
    throw new Error('Import a GeoJSON FeatureCollection of Point features.');
  }
  if (!data.features.length) throw new Error('No markers found in the file.');
  return data.features.map((feature, i) => {
    if (feature?.geometry?.type !== 'Point' || !validCoordinate(feature.geometry.coordinates)) {
      throw new Error('Marker ' + (i + 1) + ' has invalid Point coordinates.');
    }
    const p = feature.properties ?? {};
    return {
      id: String(feature.id ?? p.id ?? i + 1) + '-' + i,
      name: String(p.name ?? p.title ?? p.Name ?? 'Unnamed marker'),
      category: String(p.category ?? 'Uncategorized'),
      description: String(p.description ?? ''),
      coordinates: feature.geometry.coordinates.slice(0, 2)
    };
  });
}
