import test from 'node:test';
import assert from 'node:assert/strict';
import { opening, pickStory, closestUnheard, sensitiveText } from '../src/stories.js';

const a = {id:'a',coordinates:[-96,32],alongKm:1,distanceKm:0};
const b = {id:'b',coordinates:[-96,32.01],alongKm:50,distanceKm:1};
const c = {id:'c',coordinates:[-96,33],alongKm:100,distanceKm:1};

test('short text stays intact and longer text ends on a sentence',()=>{
  assert.equal(opening('A bridge was built.'),'A bridge was built.');
  const lead = 'An old station. '.repeat(15);
  const excerpt = opening(lead+'The next chapter. '.repeat(20));
  assert.ok(lead.startsWith(excerpt) && excerpt.endsWith('.'));
});
test('prefer a fresh midpoint and skip the current selection',()=>{
  assert.equal(pickStory([a,b,c],new Set(),null,()=>.5),b);
  assert.equal(pickStory([a,b,c],new Set(['b']),a.id,()=>.5),c);
});
test('do not prompt for distant or heard records',()=>{
  assert.equal(closestUnheard([a,b,c],new Set(['a']),a.coordinates),b);
  assert.equal(closestUnheard([a,b,c],new Set(['a','b']),a.coordinates),undefined);
});
test('sensitive text filter sees details missing from a title',()=>{
  assert.equal(sensitiveText('Two were killed in the crash.'),true);
  assert.equal(sensitiveText('The town opened a depot.'),false);
});
