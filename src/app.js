import { findMarkers, routeLengthKm, KM_PER_MILE } from './geo.js';
import { readRoute, readMarkers } from './imports.js';
import { demoRoute, demoMarkers } from './demo.js';
import { availableTopics, topicKey } from './topics.js';

const $ = id => document.getElementById(id);
let route = demoRoute, markers = demoMarkers;
let routeDemo = true, markersDemo = true, selected = null;
let includeTopics = new Set(), excludeTopics = new Set(), family = false;
let topics = [];
const currentFilters = () => ({include:[...includeTopics],exclude:[...excludeTopics],family});
const canvas = $('map');
const ctx = canvas.getContext('2d');

function updateCategories() {
  topics = availableTopics(markers);
  const keys = new Set(topics.map(t=>t.key));
  includeTopics = new Set([...includeTopics].filter(k=>keys.has(k)));
  excludeTopics = new Set([...excludeTopics].filter(k=>keys.has(k)));
  const options = $('topic-options'); options.replaceChildren();
  for(const topic of topics){
    const option=document.createElement('option');option.value=topic.label;option.label=topic.count+' markers';options.append(option);
  }
  renderFilterChips();
}
function renderFilterChips(){
  $('family-mode').setAttribute('aria-pressed',String(family));
  const container=$('topic-chips');container.replaceChildren();
  for(const [set,prefix] of [[includeTopics,'Include'],[excludeTopics,'Hide']]){
    for(const key of set){
      const label=topics.find(t=>t.key===key)?.label??key;
      const chip=document.createElement('button');chip.type='button';chip.className='topic-chip';
      chip.textContent=prefix+': '+label+' ×';chip.setAttribute('aria-label','Remove '+prefix.toLowerCase()+' filter '+label);
      chip.addEventListener('click',()=>{set.delete(key);selected=null;renderFilterChips();render();});
      container.append(chip);
    }
  }
}
function addTopic(hide){
  const key=topicKey($('topic-input').value);
  if(!topics.some(t=>t.key===key)){$('filter-message').textContent='Choose an available official subject.';return;}
  const target=hide?excludeTopics:includeTopics, other=hide?includeTopics:excludeTopics;
  other.delete(key);target.add(key);$('topic-input').value='';$('filter-message').textContent='';
  selected=null;renderFilterChips();render();
}
function resetTopics(){
  includeTopics.clear();excludeTopics.clear();family=false;$('topic-input').value='';$('filter-message').textContent='';
  renderFilterChips();
}

function draw(matches) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = w * dpr; canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  const points = [...route, ...matches.map(m => m.coordinates)];
  let minLon=Infinity, maxLon=-Infinity, minLat=Infinity, maxLat=-Infinity;
  for(const [lon,lat] of points){minLon=Math.min(minLon,lon);maxLon=Math.max(maxLon,lon);minLat=Math.min(minLat,lat);maxLat=Math.max(maxLat,lat);}
  const lonScale = Math.max(.01, Math.cos((maxLat + minLat) * Math.PI / 360));
  const spanX = Math.max(.02, (maxLon - minLon) * lonScale);
  const spanY = Math.max(.02, maxLat - minLat);
  const padding = 42;
  const scale = Math.min((w - 2 * padding) / spanX, (h - 2 * padding) / spanY);
  const midLon = (maxLon + minLon) / 2, midLat = (maxLat + minLat) / 2;
  const project = p => [w / 2 + (p[0] - midLon) * lonScale * scale, h / 2 - (p[1] - midLat) * scale];
  ctx.fillStyle = '#e9eddf'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#d9e0d0'; ctx.lineWidth = 1;
  for (let x = 24; x < w; x += 36) {ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
  for (let y = 24; y < h; y += 36) {ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  ctx.fillStyle = '#91a18c'; ctx.font = '10px system-ui'; ctx.fillText('N ↑', 14, 22);
  function path() {ctx.beginPath();route.forEach((p,i)=>{const [x,y]=project(p);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});}
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  path(); ctx.strokeStyle = 'rgba(76,125,98,0.16)'; ctx.lineWidth = Math.max(3, Number($('radius').value) * KM_PER_MILE / 111.195 * scale * 2); ctx.stroke();
  path(); ctx.strokeStyle = '#fffdf8'; ctx.lineWidth = 7; ctx.stroke();
  path(); ctx.strokeStyle = '#346f5d'; ctx.lineWidth = 4; ctx.stroke();
  function dot(p, r, color) {const [x,y]=project(p);ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#fffdf8';ctx.stroke();}
  dot(route[0], 6, '#243b32'); dot(route.at(-1),6,'#243b32');
  ctx.font='600 12px system-ui';ctx.fillStyle='#243b32';
  for (const [p,label] of [[route[0],routeDemo?'Dallas':'Start'], [route.at(-1),routeDemo?'Austin':'End']]) {
    const [x,y]=project(p);ctx.fillText(label,Math.min(w-56,x+10),Math.max(16,y-10));
  }
  matches.forEach(m => dot(m.coordinates, m.id===selected?9:5, m.id===selected?'#bf7733':'#a26a39'));
}

function render() {
  const radius = Number($('radius').value);
  const matches = findMarkers(route, markers, radius, currentFilters());
  $('radius-value').textContent = radius + ' mi';
  $('count').textContent = matches.length;
  $('route-label').textContent = routeDemo ? 'Dallas to Austin' : 'Imported route';
  $('route-info').textContent = Math.round(routeLengthKm(route)/KM_PER_MILE) + ' mi · ' + (routeDemo?'illustrative line':'imported geometry');
  $('route-status').textContent = routeDemo ? 'Demo line' : 'Imported';
  const list = $('results'); list.replaceChildren();
  if (!matches.length) {const p=document.createElement('p');p.className='empty';p.textContent='No markers match this corridor. Increase distance or adjust topic preferences.';list.append(p);}
  matches.forEach(m => {
    const button=document.createElement('button');button.type='button';button.className='marker';button.setAttribute('aria-pressed',String(m.id===selected));
    const title=document.createElement('span');title.className='marker-title';
    const name=document.createElement('span');name.textContent=m.name;
    const dist=document.createElement('small');dist.textContent=(m.distanceKm/KM_PER_MILE).toFixed(1)+' mi away';
    title.append(name,dist);
    const meta=document.createElement('span');meta.className='marker-meta';meta.textContent=m.category+' · Mile '+Math.round(m.alongKm/KM_PER_MILE)+(m.county?' · '+m.county:'')+(markersDemo?' · Demo':' · Imported');
    button.append(title,meta);
    if (m.id===selected && m.description) {const detail=document.createElement('span');detail.className='marker-details';detail.textContent=m.description;button.append(detail);}
    button.addEventListener('click',()=>{selected=selected===m.id?null:m.id;render();[...list.children].find(b=>b.getAttribute('aria-pressed')==='true')?.focus();});
    list.append(button);
  });
  const sourcePanel=$('marker-source');
  sourcePanel.replaceChildren();
  const active=matches.find(m=>m.id===selected);
  sourcePanel.hidden=!active;
  if (active) {
    const facts=document.createElement('p');
    facts.className='muted';
    facts.textContent=[
      active.markerYear && 'Marker installed: '+active.markerYear,
      active.condition && 'Recorded condition: '+active.condition,
      active.access && 'Recorded access: '+active.access
    ].filter(Boolean).join(' · ') || (markersDemo?'Fabricated example marker.':'No additional source metadata available.');
    sourcePanel.append(facts);
    if(active.sourceUrl){
      const a=document.createElement('a');a.href=active.sourceUrl;a.target='_blank';a.rel='noopener noreferrer';
      a.textContent='Open original Texas Historic Sites Atlas record ↗';
      sourcePanel.append(a);
    }
  }
  draw(matches);
}

function report() {
  $('messages').textContent=(routeDemo?'Illustrative demo route':'Imported route geometry')+' · '+(markersDemo?'Fabricated demo markers':'User-imported markers; verify source and permissions')+'. Distances are estimated straight-line proximity, not driving time.';
}
async function importFile(event, parser, apply) {
  const file=event.target.files[0]; if(!file)return;
  try {
    if(file.size>20*1024*1024) throw new Error('Please select a GeoJSON file under 20 MB.');
    const parsed=parser(JSON.parse(await file.text()));
    apply(parsed);selected=null;resetTopics();updateCategories();report();render();
  } catch(error) {$('messages').textContent='Import failed: '+error.message;}
  finally {event.target.value='';}
}
$('radius').addEventListener('input',render);
$('include-topic').addEventListener('click',()=>addTopic(false));
$('exclude-topic').addEventListener('click',()=>addTopic(true));
$('clear-topics').addEventListener('click',()=>{resetTopics();selected=null;render();});
$('family-mode').addEventListener('click',()=>{family=!family;selected=null;renderFilterChips();render();});
$('route-file').addEventListener('change',e=>importFile(e,readRoute,v=>{route=v;routeDemo=false;}));
$('marker-file').addEventListener('change',e=>importFile(e,readMarkers,v=>{markers=v;markersDemo=false;}));
$('reset').addEventListener('click',()=>{route=demoRoute;markers=demoMarkers;routeDemo=markersDemo=true;selected=null;$('radius').value=5;resetTopics();updateCategories();report();render();});
new ResizeObserver(()=>draw(findMarkers(route,markers,Number($('radius').value),currentFilters()))).observe(canvas);
updateCategories();report();render();
