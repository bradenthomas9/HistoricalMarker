import test from 'node:test';
import assert from 'node:assert/strict';
import { distanceKm, nearestOnRoute, findMarkers, routeLengthKm } from '../src/geo.js';
import { readRoute, readMarkers } from '../src/imports.js';
import { demoRoute, demoMarkers } from '../src/demo.js';

test('one degree on equator is approximately 111 km', () => {
  assert.ok(Math.abs(distanceKm([0,0],[1,0])-111.195)<.01);
});
test('nearest route uses segment, not only vertices', () => {
  const r=nearestOnRoute([.5,.01],[[0,0],[1,0]]);
  assert.ok(Math.abs(r.distanceKm-1.112)<.01);
  assert.ok(Math.abs(r.alongKm-55.598)<.01);
});
test('distance beyond endpoint is clamped', () => {
  assert.ok(nearestOnRoute([2,0],[[0,0],[1,0]]).distanceKm>111);
});
test('duplicate route vertices are supported', () => {
  assert.equal(nearestOnRoute([0,0],[[0,0],[0,0],[1,0]]).distanceKm,0);
});
test('demo filtering excludes distant records and sorts by trip progress', () => {
  const results=findMarkers(demoRoute,demoMarkers,5);
  assert.ok(results.length>0 && results.length<demoMarkers.length);
  assert.ok(results.every((m,i)=>i===0||m.alongKm>=results[i-1].alongKm));
  assert.ok(!results.some(m=>m.id==='d9'));
});
test('category filter and radius monotonicity', () => {
  assert.ok(findMarkers(demoRoute,demoMarkers,30,'Railroads').every(m=>m.category==='Railroads'));
  assert.ok(findMarkers(demoRoute,demoMarkers,10).length>=findMarkers(demoRoute,demoMarkers,3).length);
});
test('route length is positive and import validates geometry', () => {
  assert.ok(routeLengthKm(demoRoute)>200);
  assert.deepEqual(readRoute({type:'LineString',coordinates:[[0,0],[1,1]]}),[[0,0],[1,1]]);
  assert.throws(()=>readRoute({type:'LineString',coordinates:[[300,0],[1,1]]}));
});
test('marker import handles names and rejects invalid points', () => {
  const f={type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:[1,2]},properties:{name:'A',category:'Architecture'}}]};
  assert.equal(readMarkers(f)[0].name,'A');
  assert.throws(()=>readMarkers({type:'FeatureCollection',features:[{geometry:{type:'Point',coordinates:[1,200]}}]}));
});

test('import preserves factual marker metadata and only Atlas source links', () => {
  const f={type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Point',coordinates:[-97,31]},properties:{name:'Example',county:'Travis',marker_year:1970,source_url:'https://atlas.thc.texas.gov/Details/5000000001'}}]};
  const marker=readMarkers(f)[0];
  assert.equal(marker.county,'Travis');
  assert.equal(marker.markerYear,'1970');
  assert.equal(marker.sourceUrl,'https://atlas.thc.texas.gov/Details/5000000001');
  f.features[0].properties.source_url='javascript:alert(1)';
  assert.equal(readMarkers(f)[0].sourceUrl,null);
});
