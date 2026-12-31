// Original summaries of facts in individual Texas Historic Sites Atlas records.
// Approximate coordinates are for route discovery. Check the Atlas before visiting.
import { readMarkers } from './imports.js';

const stops = [
  ['5113006908', 'Union Station', 'Dallas', -96.807, 32.776, 'railroads; architecture',
    'Seven rail lines joined forces in 1912 to give Dallas a single passenger terminal. They formed the Union Terminal Company and hired Chicago architect Jarvis Hunt.'],
  ['5139007077', 'Waxahachie Chautauqua Building', 'Ellis', -96.866, 32.396, 'education; music',
    'Starting in 1899, people traveled to Waxahachie for an annual gathering devoted to the arts and education. Some came from Oklahoma and camped here between lectures and performances.'],
  ['5139007092', 'Ellis County Courthouse', 'Ellis', -96.848, 32.386, 'courthouses',
    'The first courthouse here was a cedar log building. Ellis County built it in 1850 and replaced it just three years later. By 1894 the county was commissioning its fourth courthouse.'],
  ['5507013891', 'Abbott', 'Hill', -97.072, 31.885, 'railroads; cities and towns',
    'The Katy railroad came through in 1881. The new town took its name from Joseph Abbott, a lawyer from Hill County. One of its early businesses was a general store opened by Winston W. Treadwell.'],
  ['5309005448', 'The Waco Suspension Bridge', 'McLennan', -97.128, 31.56, 'bridges; transportation',
    'For a traveler crossing the Brazos, the terms of an 1866 charter mattered. The Waco Bridge Company could collect tolls, and the charter kept competing bridges and ferries five miles away. Construction began two years later.'],
  ['5349007222', 'Kerens', 'Navarro', -96.228, 32.131, 'railroads; cities and towns',
    'A narrow-gauge railroad shaped this part of Navarro County in 1881. The railway surveyed 270 acres for a town and named it after Richard C. Kerens, a railroad official based in St. Louis.'],
  ['5001008756', 'Frankston Railroad Depot', 'Anderson', -95.507, 32.05, 'railroad depots; cities and towns',
    'For a time the local station and post office had different names. A train passenger would have known Frankport, while letters went to Ayres. In 1902 both adopted the name Frankston in honor of Frankie Miller. She had donated land for a city park.'],
  ['5347009393', 'Old Stone Fort', 'Nacogdoches', -94.649, 31.619, 'buildings; pioneers',
    'The replica in Nacogdoches contains stones from an eighteenth-century house. The original stood near the corner of what are now Main and Fredonia streets.']
];

export function sampleTrip() {
  const features = stops.map(([id, name, county, lon, lat, category]) => ({
    type: 'Feature', id, geometry: { type: 'Point', coordinates: [lon, lat] },
    properties: { name, county, category, source_url: 'https://atlas.thc.texas.gov/Details/' + id,
      access: 'Approximate sample point. Check the official record before visiting.' },
  }));
  return {
    markers: readMarkers({ type: 'FeatureCollection', features }).map(m => ({ ...m, sample: true })),
    readings: Object.fromEntries(stops.map(row => [row[0], row.at(-1)])),
  };
}
