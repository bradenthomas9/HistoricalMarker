import test from 'node:test';
import assert from 'node:assert/strict';
import { topicLabels,availableTopics,matchesTopicFilters } from '../src/topics.js';
import { findMarkers } from '../src/geo.js';
test('official labels split only semicolon, dedupe case insensitively',()=>{
  assert.deepEqual(topicLabels('Railroads; railroads; houses, residential buildings'),['railroads','houses, residential buildings']);
});
test('include is OR; excluded topics always win',()=>{
  const m={category:'railroads; military topics'};
  assert.ok(matchesTopicFilters(m,{include:['Railroads','parks']}));
  assert.ok(!matchesTopicFilters(m,{include:['Railroads'],exclude:['MILITARY TOPICS']}));
  assert.ok(!matchesTopicFilters(m,{include:['parks']}));
});
test('family preset prioritizes official topics, not fabricated age ratings',()=>{
  assert.ok(matchesTopicFilters({category:'railroads; parks'},{family:true}));
  assert.ok(!matchesTopicFilters({category:'railroads; military topics'},{family:true}));
  assert.ok(!matchesTopicFilters({category:'Uncategorized'},{family:true}));
});
test('topic counts are case-insensitive',()=>{
  assert.deepEqual(availableTopics([{category:'Railroads; Parks'},{category:'railroads'}]).map(t=>[t.key,t.count]),[['parks',1],['railroads',2]]);
});
test('route query honors include and exclude prefs',()=>{
  const route=[[-97,30],[-97,31]];
  const m=[{id:'a',coordinates:[-97,30.5],category:'railroads; parks'},{id:'b',coordinates:[-97,30.6],category:'railroads; cemetery'}];
  assert.deepEqual(findMarkers(route,m,5,{include:['railroads'],exclude:['cemetery']}).map(x=>x.id),['a']);
});
