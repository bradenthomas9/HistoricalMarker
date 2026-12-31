// Alternate names and local search terms, keyed to the Texas Historic Sites Atlas.
const aliases = new Map([
  ['5007002083', ['Oakhurst', 'Fulton Mansion State Historic Site', 'Fulton Mansion Rockport', 'Rockport']],
]);

export function normalize(value) {
  return String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

export function searchFields(marker) {
  const names = [marker.name, ...(aliases.get(marker.id) ?? [])].map(normalize);
  const place = [...names, normalize(marker.county)].join(' ');
  return { names, place, all: place + ' ' + normalize(marker.category) };
}

export function searchTerms(value) {
  const query = normalize(value).replace(/\s+(?:texas|tx)$/, '');
  const terms = query.split(' ').filter(t => !['in', 'near', 'county'].includes(t));
  return { query, terms: terms.length ? terms : [query] };
}

// Name lookup is independent of the route. Never insert out-of-range matches
// into the route, suggested stops, or automatic narration.
export function placeMatches(markers, value, allowed = () => true) {
  const { query, terms } = searchTerms(value);
  if (query.length < 3) return [];
  const matches = [];
  for (const marker of markers) {
    const { names, place } = marker.searchFields ?? searchFields(marker);
    if (!terms.every(t => place.includes(t))) continue;
    if (!terms.some(t => names.some(n => n.includes(t)))) continue;
    const rank = names[0] === query ? 0 : names.includes(query) ? 1 :
      names[0].startsWith(query) ? 2 : names[0].includes(query) ? 3 : 4;
    if (rank > 1 && !allowed(marker)) continue;
    matches.push({ marker, rank });
  }
  return matches.sort((a,b) => a.rank - b.rank || a.marker.name.localeCompare(b.marker.name))
    .slice(0, 5).map(item => item.marker);
}
