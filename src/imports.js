import { validCoordinate } from './geo.js';
import { topicLabels } from './topics.js';

export function readRoute(data) {
  const geometry = data?.type === 'Feature' ? data.geometry : data;
  if (geometry?.type !== 'LineString' || !Array.isArray(geometry.coordinates) ||
      geometry.coordinates.length < 2 || !geometry.coordinates.every(validCoordinate)) {
    throw new Error('Import a GeoJSON LineString or Feature containing a LineString.');
  }
  return geometry.coordinates.map(p => p.slice(0, 2));
}

function atlasSource(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && url.hostname === 'atlas.thc.texas.gov' &&
        !url.username && !url.password && !url.port &&
        /^\/Details\/[0-9]{10}$/.test(url.pathname)) return url.href;
  } catch { /* invalid source URL */ }
  return null;
}

export function readMarkers(data) {
  if (data?.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
    throw new Error('Import a GeoJSON FeatureCollection of Point features.');
  }
  if (!data.features.length) throw new Error('No markers found in the file.');
  const usedIds = new Set();
  return data.features.map((feature, i) => {
    if (feature?.geometry?.type !== 'Point' || !validCoordinate(feature.geometry.coordinates)) {
      throw new Error('Marker ' + (i + 1) + ' has invalid Point coordinates.');
    }
    const p = feature.properties ?? {};
    const sourceUrl=atlasSource(p.source_url);
    const baseId=sourceUrl?.split('/').at(-1) ?? String(feature.id ?? p.id ?? 'local-'+feature.geometry.coordinates.slice(0,2).join(',')+'-'+(p.name??p.title??''));
    let id=baseId;
    for(let n=2;usedIds.has(id);n++) id=baseId+'~'+n;
    usedIds.add(id);
    return {
      id,
      name: String(p.name ?? p.title ?? p.Name ?? 'Unnamed marker'),
      category: String(p.category ?? 'Uncategorized'),
      topics: topicLabels(p.category),
      description: String(p.description ?? ''),
      sourceUrl,
      county: typeof p.county === 'string' ? p.county : '',
      markerYear: p.marker_year == null ? '' : String(p.marker_year),
      condition: typeof p.condition === 'string' ? p.condition : '',
      access: typeof p.access === 'string' ? p.access : '',
      coordinates: feature.geometry.coordinates.slice(0, 2)
    };
  });
}
