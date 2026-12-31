import { topicKey, topicLabels } from './topics.js';
import { nearestOnRoute, KM_PER_MILE } from './geo.js';

export const interests = [
  [
    'culture',
    'People & culture',
    [
      'Native Americans',
      'Native American topics',
      'African American topics',
      'Hispanic topics',
      'Mexican topics',
      "women, women's history topics",
      'women',
      "women's topics",
      'music',
      'artists',
      'writers and poets',
      'fairs and festivals',
      'opera houses and theatre',
      'immigration',
      'segregation, Jim Crow',
    ],
  ],
  [
    'indigenous',
    'Indigenous histories',
    [
      'Native Americans',
      'Native American topics',
      'Native American',
      'Native Americans, Colonization',
      'Native American, Comanche, Texas Rangers',
      'archeology',
    ],
  ],
  [
    'tejano',
    'Mexican & Tejano history',
    [
      'Hispanic topics',
      'Mexican topics',
      'Mexican American topics',
      'Mexican American',
      'Mexican Texas',
      'Mexican immigrants/immigration',
      'Spanish Texas',
      'Spanish topics',
      'Spanish language',
      'Spanish immigrants/immigration',
    ],
  ],
  [
    'music',
    'Music & arts',
    [
      'music',
      'music topics',
      'artists',
      'writers and poets',
      'opera houses and theatre',
      'fairs and festivals',
    ],
  ],
  [
    'towns',
    'Old towns & frontier',
    [
      'pioneers',
      'cities and towns',
      'settlements',
      'ghost towns',
      'communities',
      'colonization',
      'Exploration and expeditions',
      'Texas Revolution, Republic of Texas',
      'Texas Revolution',
      'Republic of Texas',
      'cabins, log houses',
      'stagecoach routes, stands, etc.',
      'missions',
    ],
  ],
  [
    'land',
    'Land & water',
    [
      'parks',
      'geology',
      'water topics',
      'botany',
      'animals',
      'wildlife management',
      'mountains and mountain passes',
      'rivers',
      'trails',
      'parks and recreation',
    ],
  ],
  [
    'work',
    'Railroads & industry',
    [
      'railroads',
      'railroad',
      'railroad depots',
      'aviation',
      'transportation',
      'oil/petroleum topics',
      'lumber topics',
      'manufacturing',
      'factories, industrial buildings',
      'mills - textile, fiber, gristmills, cotton gins',
      'ports',
      'bridges',
      'boats, ships, ferries, barges, and other marine vessels',
    ],
  ],
  [
    'ranch',
    'Ranching & agriculture',
    [
      'ranches/ranching',
      'ranching',
      'cattle, cattle industry topics',
      'cowboys',
      'agriculture, general',
      'agriculture',
      'farms',
      'cotton',
    ],
  ],
  [
    'built',
    'Architecture & places',
    [
      'design and construction',
      'buildings',
      'houses, residential buildings',
      'commercial buildings',
      'courthouses',
      'markets, merchantiles',
      'Victorian (architectural term)',
      'Classical Revival (architectural style)',
      'bridges',
      'schools',
      'churches',
      'inns, hotels, motels',
    ],
  ],
  [
    'conflict',
    'Military & political history',
    [
      'military topics',
      'forts',
      'Civil War',
      'Texas Revolution, Republic of Texas',
      'Texas Revolution',
      'Republic of Texas',
      'World War II',
      'World War I',
      'Mexican War',
      'rangers',
      'state official',
      'governors',
      'battles',
    ],
  ],
  [
    'learning',
    'Science & learning',
    [
      'educational topics',
      'educational buildings',
      'schools',
      'libraries',
      'scientific topics',
      'geology',
      'aviation',
      'museums',
      'medical topics and health professionals',
    ],
  ],
].map(([id, label, topics]) => ({ id, label, topics: new Set(topics.map(topicKey)) }));
const cemetery = /cemeter|burial ground|graveyard|grave site/;
const difficult = /^(massacres?|lynchings?|executions?|assassinations?|murders?)$/;
export function classify(marker) {
  const keys = topicLabels(marker.topics ?? marker.category).map(topicKey);
  return {
    groups: interests.filter((g) => keys.some((k) => g.topics.has(k))).map((g) => g.id),
    cemetery: keys.some((k) => cemetery.test(k)) || cemetery.test(topicKey(marker.name)),
    difficult:
      keys.some((k) => difficult.test(k)) ||
      /\b(massacre|lynching|murder|assassination)\b/i.test(marker.name),
  };
}
export function filterCandidates(
  markers,
  { selected = [], hideCemeteries = true, hideDifficult = false, query = '', county = '' } = {},
) {
  const q = query.trim().toLowerCase();
  return markers.filter((m) => {
    const c = m.classification ?? classify(m);
    return (
      (!hideCemeteries || !c.cemetery) &&
      (!hideDifficult || !c.difficult) &&
      (!selected.length || selected.some((g) => c.groups.includes(g))) &&
      (!county || m.county === county) &&
      (!q ||
        [m.name, m.category, m.county].some((x) =>
          String(x ?? '')
            .toLowerCase()
            .includes(q),
        ))
    );
  });
}
export function corridor(markers, route, radius) {
  return markers
    .map((m) => ({ ...m, ...nearestOnRoute(m.coordinates, route) }))
    .filter((m) => m.distanceKm <= radius * KM_PER_MILE);
}
export function orderStops(markers, sort = 'recommended', selected = []) {
  const score = (m) => {
    const c = m.classification ?? classify(m);
    return (
      (selected.length
        ? c.groups.filter((g) => selected.includes(g)).length * 5
        : c.groups.length * 1.5) +
      (m.sourceUrl ? 1 : 0) -
      ((m.distanceKm ?? 0) / KM_PER_MILE) * 0.15
    );
  };
  return [...markers].sort((a, b) =>
    sort === 'route'
      ? (a.alongKm ?? 0) - (b.alongKm ?? 0)
      : sort === 'nearest'
        ? (a.distanceKm ?? 0) - (b.distanceKm ?? 0)
        : score(b) - score(a) ||
          (a.distanceKm ?? 0) - (b.distanceKm ?? 0) ||
          a.name.localeCompare(b.name),
  );
}
export function directionsUrl(marker) {
  const [lon, lat] = marker.coordinates;
  return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(lat + ',' + lon);
}
export const cities = [
  ['Abilene', -99.733, 32.449, 'plains'],
  ['Amarillo', -101.831, 35.222, 'plains'],
  ['Austin', -97.743, 30.267, 'hill'],
  ['Beaumont', -94.126, 30.08, 'pine'],
  ['Brownsville', -97.498, 25.902, 'south'],
  ['Corpus Christi', -97.396, 27.8, 'coast'],
  ['Dallas', -96.797, 32.777, 'prairie'],
  ['El Paso', -106.485, 31.762, 'west'],
  ['Fort Worth', -97.33, 32.755, 'prairie'],
  ['Fredericksburg', -98.871, 30.275, 'hill'],
  ['Galveston', -94.798, 29.302, 'coast'],
  ['Houston', -95.37, 29.76, 'coast'],
  ['Huntsville', -95.55, 30.723, 'pine'],
  ['Jefferson', -94.345, 32.757, 'pine'],
  ['Laredo', -99.507, 27.503, 'south'],
  ['Longview', -94.74, 32.501, 'pine'],
  ['Lubbock', -101.855, 33.577, 'plains'],
  ['Lufkin', -94.729, 31.338, 'pine'],
  ['Marfa', -104.021, 30.31, 'west'],
  ['Nacogdoches', -94.655, 31.603, 'pine'],
  ['Palestine', -95.631, 31.762, 'pine'],
  ['Rockport', -97.054, 28.02, 'coast'],
  ['San Antonio', -98.494, 29.425, 'hill'],
  ['San Angelo', -100.438, 31.463, 'plains'],
  ['Texarkana', -94.048, 33.425, 'pine'],
  ['Tyler', -95.302, 32.351, 'pine'],
  ['Victoria', -97.003, 28.805, 'coast'],
  ['Waco', -97.146, 31.549, 'prairie'],
  ['Wichita Falls', -98.493, 33.914, 'plains'],
].map(([name, lon, lat, region]) => ({ name, coordinates: [lon, lat], region }));
