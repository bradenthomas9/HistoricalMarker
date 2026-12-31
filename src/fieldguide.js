// Seven visual lenses, not formal ecoregion polygons. Artwork is an original,
// generated editorial illustration, not documentary evidence or an identification aid.
import { cities } from './discovery.js';
import { distanceKm } from './geo.js';
const tpwd = 'https://tpwd.texas.gov/';
export const fieldGuide = {
  pine: {
    region: 'Piney Woods',
    ecology: 'East Texas forests',
    plant: 'Longleaf pine',
    latin: 'Pinus palustris',
    position: '0% 0%',
    palette: ['#152e26', '#264638', '#c5ae69', '#d7a276'],
    fact: 'In southeastern East Texas, longleaf pine once covered extensive sandy uplands. Shortleaf and loblolly pines dominate other parts of the Piney Woods.',
    connection:
      'Forests also sustained a major timber industry. The regional marker below records a piece of that working landscape.',
    source: ['Texas Parks & Wildlife', tpwd + 'landwater/land/habitats/pineywood/endangered_species/'],
    place: { id: '5005008723', name: 'Southern Pine Lumber Company Commissary', county: 'Angelina' },
    topics: ['work', 'land'],
  },
  coast: {
    region: 'Gulf Coast',
    ecology: 'Coastal dunes & marshes',
    plant: 'Sea oats',
    latin: 'Uniola paniculata',
    position: '33.333333% 0%',
    palette: ['#12333b', '#22535b', '#e1bc71', '#6cbfc1'],
    fact: 'On Padre Island, sea oats grow on coastal dunes. Their deep root systems help hold windblown sand together.',
    connection:
      'Dunes, bays and inlets are part of a coastal landscape shaped by wind, water and the people who have lived and worked along its shores.',
    source: ['National Park Service', 'https://home.nps.gov/pais/learn/nature/plants.htm'],
    place: { id: '5007000184', name: 'Aransas Pass Light Station', county: 'Aransas' },
    topics: ['land', 'work'],
  },
  hill: {
    region: 'Hill Country',
    ecology: 'Edwards Plateau',
    plant: 'Plateau live oak',
    latin: 'Quercus fusiformis',
    position: '66.666667% 0%',
    palette: ['#393f27', '#525b36', '#e6c28a', '#b8cc85'],
    fact: 'Plateau live oak often forms woodland groves on the rocky limestone of the Edwards Plateau.',
    connection:
      'Limestone is also a material of local history. Explore the record of a Hill Country lime kiln to see another side of this landscape.',
    source: [
      'Texas Parks & Wildlife',
      tpwd +
        'landwater/land/programs/landscape-ecology/ems/emst/forests-woodlands-and-savannas/edwards-plateau-limestone-savanna-and-woodland/',
    ],
    place: { id: '5031006391', name: 'Peyton Colony Lime Kiln', county: 'Blanco' },
    topics: ['built', 'land'],
  },
  prairie: {
    region: 'Blackland & Cross Timbers',
    ecology: 'Central Texas prairies',
    plant: 'Little bluestem',
    latin: 'Schizachyrium scoparium',
    position: '100% 0%',
    palette: ['#44372b', '#624b35', '#e7b772', '#e5a5b6'],
    fact: 'Little bluestem was a dominant grass of the Blackland tallgrass prairie, growing above rich, dark clay soils.',
    connection:
      'Those productive soils drew agriculture; much of the original prairie was converted to cropland. Farm and mill markers record part of that change.',
    source: [
      'Texas Parks & Wildlife',
      tpwd +
        'wildlife/wildlife-diversity/wildscapes/wildscapes-plant-guidance-by-ecoregion/the-blackland-prairies/',
    ],
    place: { id: '5000022633', name: 'The Grange in Texas', county: 'McLennan' },
    topics: ['ranch', 'land'],
  },
  west: {
    region: 'West Texas',
    ecology: 'Chihuahuan Desert',
    plant: 'Prickly pear · nopal',
    latin: 'Opuntia spp.',
    position: '0% 100%',
    palette: ['#492a2a', '#744136', '#f5cd78', '#f19eb7'],
    fact: 'Big Bend has many kinds of prickly pear. Their flat pads are water-storing stems, and their fruit is called tuna. Even tiny hairlike spines can injure skin.',
    connection:
      'Archaeological evidence records prickly pear as a food of Indigenous peoples in South Texas and the Lower Pecos. In the distinct Mexica tradition of central Mexico, the nopal is part of the founding account of Tenochtitlan and remains a national symbol. These histories are related through the plant, not interchangeable.',
    source: ['National Park Service', 'https://www.nps.gov/bibe/learn/nature/bibecacti.htm'],
    extra: [
      [
        'Texas Beyond History',
        'https://www.texasbeyondhistory.net/st-plains/nature/images/prickly.html',
      ],
      ['INAH · Mexico', 'https://www.inah.gob.mx/foto-del-dia/nopal-simbolo-de-identidad-y-sustento'],
    ],
    place: { id: '5141002592', name: 'Hueco Tanks', county: 'El Paso' },
    topics: ['indigenous', 'tejano', 'land'],
  },
  plains: {
    region: 'Panhandle & Plains',
    ecology: 'High Plains',
    plant: 'Yucca',
    latin: 'Yucca spp.',
    position: '33.333333% 100%',
    palette: ['#263648', '#344e60', '#e9c47d', '#e2ab70'],
    fact: 'The High Plains are historically a grassland. Yucca grows in parts of the region, including sandy areas with shinnery oak and native grasses.',
    connection:
      'Grassland and ranching histories meet here. The marker below provides a starting point for learning about ranching on the southern Great Plains.',
    source: [
      'Texas Parks & Wildlife',
      tpwd +
        'wildlife/wildlife-diversity/wildscapes/wildscapes-plant-guidance-by-ecoregion/high-plains/',
    ],
    place: { id: '5069005019', name: 'Spring Lake Pasture Division of the XIT Ranch', county: 'Castro' },
    topics: ['ranch', 'land'],
  },
  south: {
    region: 'South Texas',
    ecology: 'Tamaulipan thornscrub',
    plant: 'Texas ebony · ébano',
    latin: 'Ebenopsis ebano',
    position: '66.666667% 100%',
    palette: ['#183a3b', '#2d5550', '#dfb976', '#f29f80'],
    fact: 'Texas ebony is native to the brushlands from Aransas Bay to the Rio Grande Valley and into Mexico. Look for dense dark foliage, pale flower clusters and curved woody seed pods.',
    connection:
      'Los Ebanos takes its name from an ebony tree associated with the hand-pulled Rio Grande ferry, a tangible connection between a native plant and a border community.',
    source: ['Texas A&M Forest Service', 'https://texastreeid.tfs.tamu.edu/content/TreeDetails/?id=39'],
    place: { id: '5215003127', name: 'Los Ebanos Ferry Crossing', county: 'Hidalgo' },
    topics: ['tejano', 'work', 'land'],
  },
};
export function regionForPoint(point) {
  if (
    !Array.isArray(point) ||
    point.length < 2 ||
    !point.every(Number.isFinite) ||
    point[0] < -107 ||
    point[0] > -93 ||
    point[1] < 25 ||
    point[1] > 37
  )
    return null;
  // For visual theming only; nearest reference city is not an ecological boundary.
  // Keep the Blackland strip east of Waco in the prairie illustration.
  if (point[0] >= -97.5 && point[0] < -96 && point[1] >= 31.4 && point[1] <= 33.3) return 'prairie';
  return (
    cities.reduce(
      (best, c) =>
        !best || distanceKm(point, c.coordinates) < distanceKm(point, best.coordinates) ? c : best,
      null,
    )?.region ?? null
  );
}
export function fieldMarker(markers, region) {
  const id = fieldGuide[region]?.place.id;
  return markers.find((m) => String(m.id).split('-')[0] === id) ?? null;
}
