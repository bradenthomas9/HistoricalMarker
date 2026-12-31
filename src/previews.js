// Short editorial summaries keyed to individual Texas Historic Sites Atlas records.
// Never replace the source reading or infer an event from a marker dedication year.
const highlights = new Map([
  [
    '5217001142',
    'Czech settlers came to Hill County in the 1870s. The soil was so fertile that they encouraged others to join them.',
  ],
  [
    '5007002083',
    'George and Harriet Fulton called their home Oakhurst. Their three-story mansion, built between 1874 and 1877, featured gas lighting, plumbing and a heating system.',
  ],
  [
    '5139007062',
    'Bishop A. C. Garrett dedicated this church in 1885. Its windows and doors have pointed arches.',
  ],
  [
    '5139007081',
    'When the congregation formed in 1879, it was called Mount Nebo Baptist Church. Early worshippers met in a school and under an arbor.',
  ],
  [
    '5139007093',
    'Ellis County was carved out of Navarro County in 1849. Its namesake, Richard Ellis, presided over the Texas Constitutional Convention in 1836.',
  ],
  [
    '5139007109',
    'John Marr Hardeman was born in Tennessee in 1804 and served in the Texas army in 1836.',
  ],
  [
    '5139007118',
    'Dennis Mahoney came to Texas from Connecticut to build Trinity University in Waxahachie. He built this house in 1904.',
  ],
  [
    '5139007137',
    'Men from Ellis County and neighboring counties gathered at Rockett’s Spring in 1861 to form a Confederate cavalry unit.',
  ],
  [
    '5139007138',
    'Phillip R. Pierce served in the Madisonville Cavalry during the Texas Revolution. He died in Ellis County in 1891.',
  ],
  [
    '5139007141',
    'Frederick Harrison Rankin came to Texas in 1822 with Austin’s first colony. He was born in Kentucky in 1795.',
  ],
  [
    '5139007149',
    'In 1902, farmer and investor Nicholas P. Sims endowed a library and a lyceum in Getzendaner Park. Two of his stepsons served as trustees.',
  ],
  [
    '5139007154',
    'Edward H. Tarrant built his plantation house here in 1845. Nearby, he built the first mill in Ellis County.',
  ],
  [
    '5139012451',
    'Bessie Coleman grew up in Waxahachie. When no U.S. flight school would teach Black women, she went to France and earned her pilot’s license in 1921.',
  ],
  [
    '5139007064',
    'Sam and Jennie Fry bought 150 acres here in 1882. A year later, local carpenter Lewis Butcher helped them build this Queen Anne farmhouse.',
  ],
  [
    '5139007091',
    'Look above the east door of the courthouse. According to the marker, a sculptor carved the face of a local girl he admired.',
  ],
  [
    '5139007092',
    'Ellis County’s first courthouse was a cedar log building. The fourth, completed in 1897, has four main entrances facing north, south, east and west.',
  ],
  [
    '5309005448',
    'Wagons, pedestrians and cattle herds crossed this toll bridge. Its charter barred competing bridges and ferries within five miles.',
  ],
  [
    '5113006908',
    'Seven rail lines teamed up to build a single Dallas terminal. Union Station opened on October 14, 1916, just as the State Fair began.',
  ],
  [
    '5309005315',
    'In 1896, more than 30,000 people watched two trains collide in a railroad publicity stunt. The boilers exploded, killing two people and injuring many others.',
  ],
  [
    '5001008756',
    'The train station was called Frankport, but mail went to Ayres. In 1902, both took the name Frankston in honor of Frankie Miller, who donated land for a park.',
  ],
  [
    '5139007077',
    'Visitors camped here for concerts and lectures, some traveling from Oklahoma. The 2,500-seat hall could become an open-air auditorium.',
  ],
]);
const segmenter = new Intl.Segmenter('en', { granularity: 'sentence' });
const abbreviation =
  /(?:^|\s)(?:[A-Z]|St|Mt|Ave|Blvd|Rd|Dr|Mrs?|Ms|Rev|Gov|Prof|Hon|Gen|Col|Ft|Capt|Lt|Sgt|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|Jr|Sr|No|Co|[A-Z]\.[A-Z])\.$/;
const fragment =
  /^(?:came|originally comprised|created|built|born|erected|recorded texas|constructed|founded|organized|established|named|site of|in memory|dedicated|located|buried|opened|originally built|designed|settled|restored|chartered|died|moved|example of|RTHL|marker erected)\b/i;
const dependent =
  /^(?:he|she|they|it|his|her|their|its|these|the couple|both|later|then|also|here|there|however|another|afterward|today|by then|this was|the following|the next|that same)\b/i;
export function cleanReading(text) {
  return text
    .replace(/\barces\b/gi, 'acres')
    .replace(/\bteh\b/gi, 'the')
    .replace(/\brecieved\b/g, 'received')
    .replace(/\s+([,.!?])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
function catalog(m) {
  const year = /^(?:18|19|20)\d\d$/.test(m.markerYear);
  const subjects =
    m.category && m.category !== 'Uncategorized'
      ? m.category
          .split(';')
          .map((x) => x.trim())
          .filter(Boolean)
          .slice(0, 3)
          .join(' · ')
      : '';
  return (
    [subjects, year && 'Marker year ' + m.markerYear].filter(Boolean).join(' · ') ||
    (m.sourceUrl
      ? 'See the Atlas record for details about this marker.'
      : 'No description is available for this marker.')
  );
}
export function shortPreview(m, raw = '') {
  if (!m.sample && m.sourceUrl && highlights.has(m.id)) return highlights.get(m.id);
  const text = cleanReading(raw || m.description || '');
  let buffer = '',
    index = 0,
    lead = '';
  for (const { segment } of segmenter.segment(text)) {
    buffer += segment;
    const line = buffer.trim();
    if (abbreviation.test(line)) continue;
    buffer = '';
    const first = index++ === 0;
    // Do not cut a name or a sentence to fit, or start mid-story with a pronoun.
    const sentenceLike =
      m.sample ||
      !/^\d{10}$/.test(m.id) ||
      /\b(?:is|are|was|were|had|has|have|became|came|went|gave|took|grew|met|ran|began|built|made|held|[a-z]{3,}ed|stands|lies|marks|dates|remains|contains|sits|occupies|serves|bears|includes|flows|crosses)\b/i.test(
        line.replace(/^[^ ]+ /, ''),
      );
    const readable =
      sentenceLike &&
      line.length <= 185 &&
      /[.!?][”"’)]?$/.test(line) &&
      !fragment.test(line) &&
      !/^(?:[a-z]|\d+\s*[-–]|[(\[])|\.{2,}|\b(?:and|by|of|to|at|in|on|the|a|an|for)\.$/u.test(line) &&
      (!line.includes('(') || line.includes(')')) &&
      (line.match(/"/g) || []).length % 2 === 0;
    if (lead) return readable && lead.length + line.length < 170 ? lead + ' ' + line : lead;
    if (
      readable &&
      (first ||
        (!dependent.test(line) && line.length >= 35 && !/\b(he|she|his|her|they|their)\b/i.test(line)))
    ) {
      if (!first || line.length > 100) return line;
      lead = line;
    }
    if (index >= 7) break;
  }
  return lead || catalog(m);
}

const plates = [
  [/\b(house|home|mansion|residence|farmhouse|homestead|cabin)\b/i, 0, 'House'],
  [/court ?house|courts? building/i, 1, 'Courthouse'],
  [/\b(railroads?|railways?|trains?|station|depot|locomotive|crush)\b/i, 2, 'Railroad'],
  [/bridge|ferry|crossing/i, 3, 'Bridge'],
  [/church|cathedral|chapel|mission|congregation|synagogue/i, 4, 'Place of worship'],
  [
    /town|cities|community|settlement|square|street|building|store|hotel|theat(er|re)|district/i,
    5,
    'Town',
  ],
  [/ranch|cattle|farm|cowboy|agricultur/i, 6, 'Ranch'],
  [/\boil\b|petroleum|oilfield|drilling/i, 7, 'Oil field'],
  [/school|college|university|academy|education/i, 8, 'School'],
  [/cemeter|grave|burial/i, 9, 'Cemetery'],
  [/music|blues|jazz|guitar|singer/i, 10, 'Music'],
];
export function illustration(m) {
  const find = (value) => plates.find(([pattern]) => pattern.test(value));
  const [, index, subject] = find(m.name) || find(m.category) || [null, 11, 'Texas landscape'];
  return { index, subject };
}
