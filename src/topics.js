// Preserve semicolon-delimited official topics; comma punctuation may be part of
// a single official subject label. No inferred historical themes or age ratings.
export function topicLabels(value) {
  const values = Array.isArray(value) ? value : String(value ?? '').split(';');
  const seen = new Map();
  for (const item of values) {
    const label = String(item).trim();
    if (label) seen.set(label.toLocaleLowerCase('en-US'), label);
  }
  return seen.size ? [...seen.values()] : ['Uncategorized'];
}
export const topicKey = value => String(value ?? '').trim().toLocaleLowerCase('en-US');
export function availableTopics(markers) {
  const seen = new Map();
  for (const marker of markers) {
    for (const label of topicLabels(marker.topics ?? marker.category)) {
      const key = topicKey(label);
      if (!seen.has(key)) seen.set(key,{key,label,count:0});
      seen.get(key).count += 1;
    }
  }
  return [...seen.values()].sort((a,b)=>a.label.localeCompare(b.label));
}
// Transparent preference preset based on actual Atlas subject labels.
// It is not an assessment of whether a marker is appropriate for a child.
const familyTopics = new Set([
  'railroads','railroad','railroad depots','railroad depot','parks','parks and recreation',
  'animals','wildlife management','geology','aviation','transportation','bridges',
  'schools','school','educational topics','educational buildings','education','education topics',
  'museums','science topics','trails','rivers','water topics',
  'boats, ships, ferries, barges, and other marine vessels'
]);
const familyHidden = new Set([
  'cemetery','cemeteries','family cemetery','military topics','military','civil war',
  'world war i','world war ii','world war i topics','world war ii topics',
  'jails and prisons','battles','mexican war','u.s.-mexico war','vietnam war','korean war'
]);
export function matchesTopicFilters(marker, filters = {}) {
  const keys = new Set(topicLabels(marker.topics ?? marker.category).map(topicKey));
  const include = new Set((filters.include ?? []).map(topicKey));
  const exclude = new Set((filters.exclude ?? []).map(topicKey));
  if ([...keys].some(k=>exclude.has(k))) return false;
  if (include.size && ![...keys].some(k=>include.has(k))) return false;
  if (filters.family && (![...keys].some(k=>familyTopics.has(k)) || [...keys].some(k=>familyHidden.has(k)))) return false;
  return true;
}
