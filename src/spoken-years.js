// Expand dates only at the speech boundary, before either voice splits the text.
const small =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  );
const tens = 'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
function pair(n) {
  return small[n] || tens[Math.floor(n / 10)] + (n % 10 ? ' ' + small[n % 10] : '');
}
function speakYear(year, plural) {
  const century = Math.floor(year / 100),
    end = year % 100;
  let words;
  if (century === 20 && end < 10) words = 'two thousand' + (end ? ' ' + pair(end) : '');
  else words = pair(century) + ' ' + (end === 0 ? 'hundred' : end < 10 ? 'oh ' + pair(end) : pair(end));
  return plural ? words.replace(/y$/, 'ie') + 's' : words;
}
export function spokenYears(text) {
  const normalized = text.replace(/\b(1\d{3}|20\d{2})\s*[-–—]\s*(?=(?:1\d{3}|20\d{2})\b)/g, '$1 to ');
  return normalized.replace(/\b(1[0-9]{3}|20[0-9]{2})(['’]?s)?\b/gi, (match, digits, plural, i) => {
    const before = normalized.slice(0, i),
      after = normalized.slice(i + match.length);
    if (
      /(?:[$#]|\d[.,]|\b(?:FM|RM|SH|US|road|route|highway|population|number|no\.|nearly|over|than|total of)\s+)$/i.test(
        before,
      ) ||
      /^(?:[.,]\d|[\s-]+(?:acres?|feet|foot|miles?|yards?|pounds?|dollars?|men|women|children|families|residents|inhabitants|settlers|people|spectators|soldiers|visitors|students|members|cattle|head|seats?|persons?|years?|block|sq\.?|square|tons?|bales?|barrels?)\b)/i.test(
        after,
      )
    )
      return match;
    const date =
      plural ||
      !before ||
      /(?:\b(?:in|by|on|since|about|from|between|until|before|after|around|circa|of|early|late|during|through|year|winter|spring|summer|fall|january|february|march|april|may|june|july|august|september|october|november|december)|\d,|[.(])\s*$/i.test(
        before,
      ) ||
      /\d{4}\s*(?:[-–—]|and|to)\s*$/i.test(before) ||
      /^\s*to\s*\d{4}\b/.test(after) ||
      /^\s*[-–—]\s*\d{4}\b/.test(after) ||
      /^(?:[.,;)]|$)/.test(after);
    return date ? speakYear(Number(digits), plural) : match;
  });
}
