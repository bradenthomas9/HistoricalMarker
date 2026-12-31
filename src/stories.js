import { distanceKm, KM_PER_MILE } from './geo.js';

export function opening(text) {
  const sentences = new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text);
  let lead = '';
  for (const { segment } of sentences) {
    if ((lead + segment).length > 390) break;
    lead += segment;
    if (
      lead.length >= 195 &&
      !/(?:^|\s)(?:[A-Z]|St|Dr|Mr|Mrs|Rev|Gen|Col|Ft|Capt|Lt|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\.\s*$/u.test(
        lead,
      )
    )
      break;
  }
  return lead.trim() || text.slice(0, 360).replace(/\s+\S*$/, '') + '…';
}

// Favor the middle of the trip over dense downtown clusters at either end.
export function pickStory(pool, seen, current, random = Math.random) {
  const others = pool.filter((m) => m.id !== current);
  const fresh = others.filter((m) => !seen.has(m.id));
  const choices = fresh.length ? fresh : others;
  if (!choices.length) return pool[0];
  const end = pool.reduce((n, m) => Math.max(n, m.alongKm || 0), 0);
  if (!end) return choices[Math.floor(random() * choices.length)];
  const target = end * (0.1 + random() * 0.8);
  const cost = (m) => Math.abs(target - m.alongKm) + m.distanceKm;
  return choices.reduce((a, b) => (cost(a) <= cost(b) ? a : b));
}

export function closestUnheard(pool, seen, point) {
  let closest,
    limit = 1.5 * KM_PER_MILE;
  for (const marker of pool) {
    if (seen.has(marker.id)) continue;
    const d = distanceKm(marker.coordinates, point);
    if (d <= limit) {
      closest = marker;
      limit = d;
    }
  }
  return closest;
}

export function sensitiveText(text = '') {
  return /\b(killed|fatal(?:ity|ities)?|murder\w*|lynch(?:ed|ing|ings)|massacr\w+|suicide|execution|slaughtered|drowned|burned to death|deaths)\b/i.test(
    text,
  );
}
