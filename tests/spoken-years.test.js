import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spokenYears } from '../src/spoken-years.js';
test('narration distinguishes years, decades and date ranges', () => {
  assert.equal(
    spokenYears('In 1800, in the 1800s, 1895–1897.'),
    'In eighteen hundred, in the eighteen hundreds, eighteen ninety five to eighteen ninety seven.',
  );
  assert.equal(
    spokenYears('From 1904 to 1920, in the 1980s.'),
    'From nineteen oh four to nineteen twenty, in the nineteen eighties.',
  );
  assert.equal(spokenYears('In 2000 and 2008.'), 'In two thousand and two thousand eight.');
});
test('land, counts, prices and roads stay numeric', () => {
  const line = 'In 1800 acres, 1,800 people, 1800 cattle, $1800, FM 1800.';
  assert.equal(spokenYears(line), line);
});
