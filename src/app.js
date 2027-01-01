import { illustration } from './previews.js';
import { placeMatches, searchFields } from './place-search.js';
import { paintPins, markerPicker } from './marker-picker.js';
import { sampleTrip } from './sample.js';
import { countyShapes, plotRoute } from './atlas-map.js';
import { roads } from './roads.js';
import { sensitiveText } from './stories.js';
import { createReader } from './reader.js';
import {
  cities,
  interests,
  classify,
  filterCandidates,
  corridor,
  orderStops,
  directionsUrl,
} from './discovery.js';
import { readMarkers, readRoute } from './imports.js';
import { KM_PER_MILE, distanceKm, nearestOnRoute } from './geo.js';
import { fetchRoadRoute, roadCorridor } from './routing.js';
import { navigationUrl, orderedTripStops, stableSavedMarkerIds, MAX_TRIP_STOPS } from './trip.js';
import { fieldGuide, regionForPoint, fieldMarker } from './fieldguide.js';
const $ = (id) => document.getElementById(id);
const state = {
  markers: [],
  mode: 'route',
  road: null,
  tripStops: new Set(),
  selected: new Set(),
  limit: 18,
  route: null,
  cache: null,
  external: false,
  location: null,
  saved: new Set(),
  hideCemeteries: true,
  hideDifficult: false,
};
let region = 'pine',
  routeGeneration = 0,
  routeController = null,
  markerGeneration = 0;
function readLocal(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
const pref = readLocal('historyroute.preferences', {});
state.selected = new Set((pref.selected ?? []).filter((id) => interests.some((g) => g.id === id)));
state.saved = stableSavedMarkerIds(new Set(readLocal('historyroute.saved', [])));
writeLocal('historyroute.saved', [...state.saved]);
$('hide-cemeteries').checked = pref.hideCemeteries ?? true;
$('hide-difficult').checked = pref.skipFatal ?? false;
function el(tag, cls, txt) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (txt != null) n.textContent = txt;
  return n;
}
function button(text, cls, fn) {
  const n = el('button', cls, text);
  n.type = 'button';
  n.addEventListener('click', fn);
  return n;
}
function link(text, url, cls) {
  const n = el('a', cls, text);
  n.href = url;
  n.target = '_blank';
  n.rel = 'noopener noreferrer';
  return n;
}
function applyRegion(id) {
  if (!fieldGuide[id]) return;
  region = id;
  const f = fieldGuide[id];
  document.body.dataset.region = id;
  $('region-select').value = id;
  $('region-tag').textContent = f.region;
  $('region-ecology').textContent = f.ecology;
  $('plant-name').textContent = f.plant;
  $('plant-latin').textContent = f.latin;
  $('hero-art').style.backgroundPosition = f.position;
  $('hero-art').setAttribute('aria-label', 'Original field-guide illustration of ' + f.plant);
  $('palette').replaceChildren(
    ...f.palette.map((color) => {
      const e = el('span');
      e.style.backgroundColor = color;
      return e;
    }),
  );
  document.querySelector('meta[name=theme-color]').content = f.palette[0];
  renderField();
}
function renderField() {
  const f = fieldGuide[region];
  $('field-title').textContent = f.plant;
  $('plant-fact').textContent = f.fact;
  $('plant-context').textContent = f.connection;
  const sources = $('plant-sources');
  sources.replaceChildren(
    ...[f.source, ...(f.extra ?? [])].map(([name, url]) => link(name, url, 'source-link')),
  );
  const place = $('field-marker');
  place.replaceChildren();
  place.append(
    el('div', 'plant-kicker', 'A marker in this landscape'),
    el('h3', '', f.place.name),
    el('p', 'subtle', f.place.county + ' County · Texas Historic Sites Atlas'),
  );
  const actions = el('div', 'actions');
  actions.append(
    link('Read official marker', 'https://atlas.thc.texas.gov/Details/' + f.place.id, 'action-primary'),
  );
  const marker = fieldMarker(state.markers, region);
  if (marker) {
    actions.append(
      link('Apple Maps', directionsUrl(marker), 'action'),
      link('Waze', directionsUrl(marker, 'waze'), 'action'),
    );
    const saved = state.saved.has(marker.id);
    actions.append(
      button(saved ? 'Place saved' : 'Save place', 'action', () => {
        state.saved.has(marker.id) ? state.saved.delete(marker.id) : state.saved.add(marker.id);
        writeLocal('historyroute.saved', [...state.saved]);
        render();
      }),
    );
  }
  place.append(actions);
}

for (const [id, f] of Object.entries(fieldGuide)) $('region-select').add(new Option(f.region, id));
$('region-select').onchange = () => {
  applyRegion($('region-select').value);
  if (state.mode === 'route') mapDraw(displayed);
};
$('field-open').setAttribute('aria-expanded', 'false');
$('field-open').onclick = () => {
  const open = $('field-note').hidden;
  $('field-note').hidden = !open;
  $('field-open').setAttribute('aria-expanded', String(open));
  if (open) $('field-note').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};
$('field-close').onclick = () => {
  $('field-note').hidden = true;
  $('field-open').setAttribute('aria-expanded', 'false');
  $('field-open').focus();
};
$('field-interests').onclick = () => {
  state.selected = new Set(fieldGuide[region].topics);
  changed();
  setFilters(true);
  document.querySelector('.preferences').scrollIntoView({ behavior: 'smooth', block: 'start' });
};
function countyRegion() {
  const c = $('county').value;
  if (!c) return;
  const arr = state.markers.filter((m) => m.county === c);
  if (arr.length) {
    const point = arr.reduce(
      (a, m) => [a[0] + m.coordinates[0] / arr.length, a[1] + m.coordinates[1] / arr.length],
      [0, 0],
    );
    applyRegion(regionForPoint(point));
  }
}
function prefs() {
  writeLocal('historyroute.preferences', {
    selected: [...state.selected],
    hideCemeteries: $('hide-cemeteries').checked,
    skipFatal: $('hide-difficult').checked,
  });
}
function setMarkers(m) {
  state.markers = m.map((v) => {
    const name =
      v.id === '5139007064' ? 'Fry–Butcher House' : v.name.replace(/\bWahington\b/g, 'Washington');
    const category = v.category
      .replace(/eccesiastical/gi, 'ecclesiastical')
      .replace(/Gothic Revial/g, 'Gothic Revival');
    const marker = { ...v, name, category, classification: classify(v) };
    return { ...marker, searchFields: searchFields(marker) };
  });
  state.cache = null;
  const county = $('county');
  county.replaceChildren(new Option('All counties', ''));
  [...new Set(state.markers.map((x) => x.county).filter(Boolean))]
    .sort()
    .forEach((c) => county.add(new Option(c, c)));
  render();
}
for (const c of cities) {
  $('origin').add(new Option(c.name, c.name));
  $('destination').add(new Option(c.name, c.name));
}
const pair = readLocal('historyroute.lastPair', []);
const validPair =
  Array.isArray(pair) && pair.length === 2 && pair.every((name) => cities.some((c) => c.name === name));
$('origin').value = validPair ? pair[0] : 'Dallas';
$('destination').value = validPair ? pair[1] : 'Waco';
function originPoint() {
  return $('origin').value === 'gps'
    ? state.start && { name: 'My location', coordinates: state.start }
    : cities.find((c) => c.name === $('origin').value);
}
function originLabel() {
  return $('origin').value === 'gps'
    ? state.start.slice().reverse().join(',')
    : $('origin').value + ', Texas';
}
function useRoad(road) {
  state.road = road;
  state.route = road.coordinates;
  state.cache = null;
  const minutes = Math.round(road.durationMinutes);
  $('route-note').textContent =
    Math.round(road.distanceKm / KM_PER_MILE) +
    ' mi · about ' +
    (minutes >= 60 ? Math.floor(minutes / 60) + ' hr ' : '') +
    (minutes % 60) +
    ' min';
  $('road-route').textContent = 'Refresh road route';
  render();
}
function updateRoute() {
  routeController?.abort();
  routeGeneration++;
  state.road = null;
  state.tripStops.clear();
  state.external = false;
  state.cache = null;
  const gps = $('origin').value === 'gps';
  const a = originPoint(),
    b = cities.find((c) => c.name === $('destination').value);
  $('swap').disabled = gps;
  $('here').textContent = gps ? 'Refresh location' : 'Use my location';
  $('gps-status').textContent = '';
  $('road-route').disabled = !a || a.name === b.name;
  $('road-route').textContent = gps ? 'Route from my location' : 'Get road route';
  $('road-consent').textContent = gps
    ? 'Sends your starting coordinates and destination to OSRM, which logs requests.'
    : 'Sends selected cities to OSRM.';
  state.route = a ? [a.coordinates, b.coordinates] : [];
  if (a) {
    applyRegion(regionForPoint(a.coordinates));
    $('open-trip').href = navigationUrl(originLabel(), b.name + ', Texas');
    $('open-waze').href = directionsUrl(b, 'waze');
  }
  const road = !gps && a && roads[a.coordinates.join(',') + ';' + b.coordinates.join(',')];
  if (road) {
    writeLocal('historyroute.lastPair', [a.name, b.name]);
    return useRoad(road);
  }
  $('route-note').textContent = !a
    ? 'Location needed'
    : a.name === b.name
      ? 'Choose a different destination.'
      : '';
  render();
}
let locating = 0;
function locateStart() {
  const attempt = ++locating;
  $('origin').value = 'gps';
  state.start = null;
  updateRoute();
  const status = $('gps-status');
  if (!navigator.geolocation) {
    status.textContent = 'Location unavailable. Choose a city.';
    return;
  }
  status.textContent = 'Finding you…';
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      if (attempt !== locating || $('origin').value !== 'gps' || state.external) return;
      state.start = [coords.longitude, coords.latitude];
      updateRoute();
      status.textContent = 'Located · within ' + Math.round(coords.accuracy) + ' m';
    },
    (error) => {
      if (attempt !== locating || $('origin').value !== 'gps' || state.external) return;
      status.textContent =
        error.code === 1
          ? 'Allow location in browser settings or choose a city.'
          : 'No GPS fix. Retry or choose a city.';
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 15000 },
  );
}
$('here').onclick = locateStart;
const modeSort = { route: 'route', nearby: 'nearest', state: 'recommended', saved: 'recommended' };
const modeSearch = { route: '', nearby: '', state: '', saved: '' };
function setMode(mode) {
  modeSort[state.mode] = $('sort').value;
  modeSearch[state.mode] = $('search').value;
  state.mode = mode;
  $('sort').value = modeSort[mode];
  $('search').value = modeSearch[mode];
  state.limit = 18;
  if (mode === 'nearby' && state.location) applyRegion(regionForPoint(state.location));
  if (mode === 'state') countyRegion();
  render();
}
function renderChips() {
  const container = $('interests');
  if (container.children.length === interests.length) {
    [...container.children].forEach((b, i) =>
      b.setAttribute('aria-pressed', String(state.selected.has(interests[i].id))),
    );
    return;
  }
  container.replaceChildren();
  for (const i of interests) {
    const b = button(i.label, 'chip', () => {
      state.selected.has(i.id) ? state.selected.delete(i.id) : state.selected.add(i.id);
      state.limit = 18;
      prefs();
      render();
    });
    b.setAttribute('aria-pressed', String(state.selected.has(i.id)));
    container.append(b);
  }
}
let counties = [],
  activeId,
  previewId,
  livePoint;

const surface = $('route-pins').parentElement;
let view = { zoom: 1, x: 0, y: 0 },
  drag,
  dragged = false,
  focusPoint,
  drawnRoute;
function changeZoom(zoom) {
  const factor = zoom / view.zoom;
  const x = focusPoint?.x ?? 0,
    y = focusPoint?.y ?? 0;
  view =
    zoom === 1 ? { zoom, x: 0, y: 0 } : { zoom, x: (view.x - x) * factor, y: (view.y - y) * factor };
  focusPoint = null;
  mapDraw(displayed);
}
$('map-in').onclick = () => changeZoom(Math.min(view.zoom * 2, 128));
$('map-out').onclick = () => changeZoom(Math.max(1, view.zoom / 2));
$('map-fit').onclick = () => changeZoom(1);
surface.addEventListener('pointerdown', (e) => {
  dragged = false;
  if (view.zoom === 1 || !e.isPrimary || e.button !== 0) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: view };
});
surface.addEventListener('pointermove', (e) => {
  if (drag?.id !== e.pointerId) return;
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (!dragged && Math.hypot(dx, dy) < 6) return;
  if (!dragged) surface.setPointerCapture(e.pointerId);
  dragged = true;
  focusPoint = null;
  view = { zoom: view.zoom, x: drag.start.x + dx, y: drag.start.y + dy };
  mapDraw(displayed);
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
  surface.addEventListener(event, (e) => {
    if (drag?.id === e.pointerId) drag = null;
  });
surface.addEventListener(
  'click',
  (e) => {
    if (dragged && e.detail) {
      e.stopImmediatePropagation();
      dragged = false;
      return;
    }
    const pin = e.target.closest('.route-pin');
    const bounds = surface.getBoundingClientRect();
    const x = pin ? pin.offsetLeft : e.clientX - bounds.left;
    const y = pin ? pin.offsetTop : e.clientY - bounds.top;
    focusPoint = { x: x - bounds.width / 2, y: y - bounds.height / 2 };
  },
  true,
);
function mapDraw(markers) {
  if (state.mode !== 'route' || !(state.road || state.external)) return;
  if (drawnRoute !== state.route) {
    drawnRoute = state.route;
    view = { zoom: 1, x: 0, y: 0 };
    focusPoint = null;
  }
  const clamp = (v, size) => Math.sign(v) * Math.min(Math.abs(v), (size * (view.zoom - 1)) / 2);
  view.x = clamp(view.x, surface.clientWidth);
  view.y = clamp(view.y, surface.clientHeight);
  $('map-out').disabled = $('map-fit').disabled = view.zoom === 1;
  $('map-in').disabled = view.zoom === 128;
  surface.classList.toggle('zoomed', view.zoom > 1);
  const hits = plotRoute($('map'), {
    route: state.route,
    markers,
    boundsMarkers: state.cache?.markers ?? markers,
    region,
    counties,

    labels: state.external
      ? ['Start', 'End']
      : [$('origin').value === 'gps' ? 'You' : $('origin').value, $('destination').value],
    view,
    live: livePoint,
  });
  paintPins(
    $('route-pins'),
    hits,
    previewId ?? activeId,
    (m) => state.saved.has(m.id) || state.tripStops.has(m.id),
    openMarkers,
    inscriptions,
  );
}
fetch('./data/local/counties.json')
  .then((r) => r.json())
  .then((data) => {
    counties = countyShapes(data);
    mapDraw(displayed);
  })
  .catch(() => {
    /* Optional background for private Atlas installations. */
  });
let displayed = [],
  inscriptions = {};
const reader = createReader(
  new Set(readLocal('historyroute.heard', [])),
  (ids) => writeLocal('historyroute.heard', ids),
  (m) => {
    if (state.saved.has(m.id)) state.saved.delete(m.id);
    else state.saved.add(m.id);
    writeLocal('historyroute.saved', [...state.saved]);
    render();
  },
  state.saved,
  directionsUrl,
  (point, marker, live) => {
    if (marker) activeId = marker.id;
    if (live !== undefined) livePoint = live;
    if (!point) {
      mapDraw(displayed);
      return;
    }
    const id = regionForPoint(point);
    if (id && id !== region) applyRegion(id);
    mapDraw(displayed);
  },
);

const showPreview = markerPicker({
  reader,
  readings: () => inscriptions,
  directions: directionsUrl,
  saved: state.saved,
  highlight: (id) => {
    previewId = id;
    mapDraw(displayed);
  },
  save: (m) => {
    if (state.saved.has(m.id)) state.saved.delete(m.id);
    else state.saved.add(m.id);
    writeLocal('historyroute.saved', [...state.saved]);
    render();
  },
});

function openMarkers(m) {
  showPreview(m);
  const record = [
    m.category !== 'Uncategorized' && m.category,
    m.markerYear && 'Marker year ' + m.markerYear,
    m.condition,
    m.access,
  ]
    .filter(Boolean)
    .join(' · ');
  $('peek-record').textContent = record;
  if ($('peek-more').hidden && record) {
    $('peek-more').hidden = false;
    $('peek-more').querySelector('summary').textContent = 'Record details';
  }
  const stop = $('peek-stop');
  stop.hidden = !(state.mode === 'route' && state.road && Number.isFinite(m.alongKm));
  function syncStop() {
    const added = state.tripStops.has(m.id);
    stop.disabled = !added && state.tripStops.size >= MAX_TRIP_STOPS;
    stop.textContent = added ? 'Remove stop' : stop.disabled ? 'Stops full' : 'Add stop';
    stop.setAttribute('aria-pressed', String(added));
  }
  stop.onclick = () => {
    toggleStop(m.id);
    syncStop();
  };
  syncStop();
}

function showPlaceMatches() {
  const box = $('place-results');
  const matches =
    state.mode === 'saved'
      ? []
      : placeMatches(
          state.markers,
          $('search').value,
          (m) =>
            (!$('hide-cemeteries').checked || !m.classification.cemetery) &&
            (!$('hide-difficult').checked ||
              (!m.classification.difficult && !sensitiveText(inscriptions[m.id]))),
        );
  box.replaceChildren();
  box.hidden = !matches.length;
  if (!matches.length) return;
  box.append(el('p', 'subtle', 'Texas name matches · All distances and interests'));
  for (const marker of matches) {
    const local = displayed.find((m) => m.id === marker.id);
    const result = button(marker.name, 'text-btn', () => openMarkers(local ?? marker));
    result.setAttribute('aria-haspopup', 'dialog');
    result.append(el('small', '', marker.county ? marker.county + ' County' : 'Texas'));
    box.append(result);
  }
}

function render() {
  const activeKey = document.activeElement?.dataset?.focusKey;
  renderField();
  renderChips();
  const mode = state.mode,
    routeMode = mode === 'route',
    nearbyMode = mode === 'nearby';
  $('route-tab').setAttribute('aria-pressed', String(routeMode));
  $('state-tab').setAttribute('aria-pressed', String(mode === 'state'));
  $('nearby-tab').setAttribute('aria-pressed', String(nearbyMode));
  $('nearby-fields').hidden = !nearbyMode;
  $('saved-tab').setAttribute('aria-pressed', String(mode === 'saved'));
  $('saved-count').textContent = state.saved.size;
  $('route-fields').hidden = !routeMode;
  $('route-fields')
    .querySelectorAll('select')
    .forEach((x) => (x.disabled = !routeMode));
  $('county-fields').hidden = mode !== 'state';
  $('radius-fields').hidden = !(routeMode || nearbyMode);
  $('map-wrap').hidden = !routeMode;
  $('open-trip').hidden = !routeMode || state.external;
  $('route-note').hidden = !routeMode;
  $('road-controls').hidden = !routeMode || state.external;
  $('road-credit').hidden = !state.road;
  $('trip-brief').hidden = !routeMode || state.external;
  $('map-mode-label').textContent = state.road
    ? 'Road route · OpenStreetMap'
    : state.external
      ? 'Imported route geometry'
      : 'Planning line · no road basemap';
  $('sort').options[2].textContent = nearbyMode ? 'Nearest location' : 'Nearest route';
  $('radius-value').textContent = $('radius').value + ' mi';
  $('sort').options[1].disabled = !routeMode;
  $('sort').options[2].disabled = !(routeMode || nearbyMode);
  if (!routeMode && !nearbyMode && $('sort').value !== 'recommended') $('sort').value = 'recommended';
  const ready = !!(state.road || state.external);
  $('route-actions').hidden = !routeMode || state.external;
  $('map-wrap').hidden = !routeMode || !ready;
  $('trip-brief').hidden = !routeMode || !state.road;
  $('open-trip').hidden =
    !routeMode || state.external || !originPoint() || $('origin').value === $('destination').value;
  $('open-waze').hidden = $('open-trip').hidden;
  $('road-route').hidden = !!state.road;
  $('road-consent').hidden = !!state.road || !originPoint();
  $('radius-fields').hidden = !((routeMode && ready) || nearbyMode);
  document.querySelector('.discovery').hidden = routeMode && !ready;
  const hideCemeteries = $('hide-cemeteries').checked,
    hideDifficult = $('hide-difficult').checked;
  const radius = Number($('radius').value);
  let source = state.markers;
  if (routeMode && !ready) source = [];
  else if (routeMode) {
    if (!state.cache || state.cache.radius !== radius) {
      state.cache = { radius, markers: roadCorridor(source, state.route, radius) };
    }
    source = state.cache.markers;
  }
  if (nearbyMode) {
    source = state.location
      ? source
          .map((m) => ({ ...m, distanceKm: distanceKm(state.location, m.coordinates) }))
          .filter((m) => m.distanceKm <= radius * KM_PER_MILE)
      : [];
  }
  if (mode === 'saved') {
    source = source.filter((x) => state.saved.has(x.id));
    displayed = orderStops(
      filterCandidates(source, { query: $('search').value, hideCemeteries: false }),
    );
  } else {
    displayed = orderStops(
      filterCandidates(source, {
        selected: [...state.selected],
        hideCemeteries,
        hideDifficult,
        query: $('search').value,
        county: mode === 'state' ? $('county').value : '',
      }),
      $('sort').value,
      [...state.selected],
    );
  }
  if (mode !== 'saved' && hideDifficult)
    displayed = displayed.filter((m) => !sensitiveText(inscriptions[m.id]));
  showPlaceMatches();
  reader.update(displayed, inscriptions, routeMode, nearbyMode);
  $('results-title').textContent =
    mode === 'saved'
      ? 'Your saved places'
      : mode === 'state'
        ? 'Explore Texas'
        : nearbyMode
          ? 'Places near you'
          : 'Historical markers';
  $('result-count').textContent =
    displayed.length.toLocaleString() + (displayed.length === 1 ? ' marker' : ' markers');
  const count = state.selected.size + Number(hideCemeteries) + Number(hideDifficult);
  $('filter-count').textContent = count ? ' · ' + count : '';
  $('search').placeholder = mode === 'saved' ? 'Search saved places' : 'Search Texas markers';
  $('filters').hidden = mode === 'saved';
  if (mode === 'saved') setFilters(false);
  $('sort').parentElement.hidden = !routeMode && !nearbyMode;
  const list = $('results');
  list.replaceChildren();
  if (!displayed.length)
    list.append(
      el(
        'p',
        'empty',
        nearbyMode && !state.location
          ? 'Allow location to find nearby markers.'
          : mode === 'saved' && !source.length
            ? 'Tap a bookmark to save a place here.'
            : state.markers.length
              ? 'No matches in this view. Try a wider distance or different filters.'
              : 'Marker data is loading, or import a source file below.',
      ),
    );
  for (const m of displayed.slice(0, state.limit)) {
    const card = el('article', 'marker');
    card.dataset.markerId = m.id;
    const entry = button('', 'marker-entry', () => openMarkers(m));
    entry.setAttribute('aria-haspopup', 'dialog');
    const art = el('span', 'entry-art');
    const { index } = illustration(m);
    art.style.backgroundPosition = (index % 3) * 50 + '% ' + (Math.floor(index / 3) * 100) / 3 + '%';
    art.setAttribute('aria-hidden', 'true');
    const meta = [
      routeMode && 'Mile ' + Math.round(m.alongKm / KM_PER_MILE),
      m.county && m.county + ' County',
      nearbyMode && (m.distanceKm / KM_PER_MILE).toFixed(1) + ' mi away',
    ]
      .filter(Boolean)
      .join(' · ');
    const label = el('span', 'entry-label');
    label.append(el('span', 'marker-meta', meta), el('span', 'entry-title', m.name));
    if (routeMode)
      label.append(
        el(
          'small',
          'entry-distance',
          (state.tripStops.has(m.id) ? 'Trip stop · ' : '') +
            (m.distanceKm / KM_PER_MILE).toFixed(1) +
            ' mi from route',
        ),
      );
    entry.append(art, label);
    const saved = state.saved.has(m.id);
    const save = button('', 'bookmark', () => {
      if (saved) state.saved.delete(m.id);
      else state.saved.add(m.id);
      writeLocal('historyroute.saved', [...state.saved]);
      render();
    });
    save.innerHTML =
      '<svg aria-hidden="true" width="19" height="23" viewBox="0 0 20 24"><path d="M3 2H17V22L10 17L3 22Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    save.setAttribute('aria-pressed', String(saved));
    save.setAttribute('aria-label', (saved ? 'Unsave ' : 'Save ') + m.name);
    save.dataset.focusKey = 'save-' + m.id;
    card.append(entry, save);
    list.append(card);
  }
  $('more').hidden = displayed.length <= state.limit;
  if (routeMode && ready) {
    mapDraw(displayed);
    renderTrip(displayed);
  }
  if (activeKey) {
    [...document.querySelectorAll('[data-focus-key]')]
      .find((e) => e.dataset.focusKey === activeKey)
      ?.focus({ preventScroll: true });
  }
}
function toggleStop(id) {
  if (state.tripStops.has(id)) state.tripStops.delete(id);
  else if (state.tripStops.size < MAX_TRIP_STOPS) state.tripStops.add(id);
  render();
}
function renderTrip(matches) {
  if (state.external) return;
  const selected = orderedTripStops(
    state.markers
      .filter((m) => state.tripStops.has(m.id))
      .map((m) => ({ ...m, ...nearestOnRoute(m.coordinates, state.route) })),
    state.tripStops,
  );
  $('trip-count').textContent = selected.length ? selected.length + ' of ' + MAX_TRIP_STOPS : '';
  const container = $('trip-stops');
  container.replaceChildren();
  const a = originLabel(),
    b = $('destination').value + ', Texas';
  if (selected.length) {
    for (const m of selected) {
      const row = el('div', 'trip-stop');
      row.append(
        el('span', '', m.name),
        link('Waze', directionsUrl(m, 'waze'), 'action'),
        button('Remove', 'text-btn', () => toggleStop(m.id)),
      );
      container.append(row);
    }
  } else if (matches.length) {
    container.append(el('p', 'subtle', 'Suggestions based on your interests and proximity.'));
    const ranked = orderStops(matches, 'recommended', [...state.selected]);
    const picks = [];
    for (const m of ranked) {
      if (!picks.some((p) => Math.abs(p.alongKm - m.alongKm) < 15) && picks.length < 3) picks.push(m);
    }
    for (const m of ranked) {
      if (picks.length >= 3) break;
      if (!picks.includes(m)) picks.push(m);
    }
    for (const m of picks.sort((a, b) => a.alongKm - b.alongKm)) {
      const row = el('div', 'trip-stop');
      row.append(
        el('span', '', m.name),
        button('Add stop', 'action', () => toggleStop(m.id)),
      );
      container.append(row);
    }
  }
  const actions = $('trip-actions');
  actions.replaceChildren();
  if (selected.length)
    actions.append(
      link('Apple Maps with stops', navigationUrl(a, b, selected), 'action-primary'),
      button('Clear stops', 'action', () => {
        state.tripStops.clear();
        render();
      }),
    );
}
async function calculateRoad() {
  const a = originPoint(),
    b = cities.find((c) => c.name === $('destination').value);
  if (!a || a.name === b.name) {
    $('route-note').textContent = 'Choose two different cities to calculate a road route.';
    return;
  }
  routeController?.abort();
  const controller = new AbortController();
  routeController = controller;
  const generation = ++routeGeneration;
  $('road-route').disabled = true;
  $('road-route').textContent = 'Calculating…';
  $('route-note').textContent = 'Requesting road geometry from OSRM…';
  try {
    const road = await fetchRoadRoute(a, b, { signal: controller.signal });
    if (generation !== routeGeneration) return;
    useRoad(road);
  } catch (e) {
    if (generation !== routeGeneration) return;
    $('route-note').textContent =
      'Road route unavailable. ' +
      (state.road ? 'Keeping the previous road geometry.' : 'Retry or open Maps.');
    $('road-route').textContent = 'Retry road route';
  } finally {
    if (generation === routeGeneration) $('road-route').disabled = false;
  }
}
$('road-route').onclick = calculateRoad;
function setFilters(open) {
  $('preferences-panel').hidden = !open;
  $('filters').setAttribute('aria-expanded', String(open));
}
$('filters').onclick = () => setFilters($('preferences-panel').hidden);
function changed() {
  state.limit = 18;
  prefs();
  render();
}
$('route-tab').onclick = () => setMode('route');
$('state-tab').onclick = () => setMode('state');
$('nearby-tab').onclick = () => setMode('nearby');
$('locate').onclick = () => {
  if (!navigator.geolocation) {
    $('location-status').textContent = 'Location is unavailable on this device.';
    return;
  }
  $('location-status').textContent = 'Waiting for location permission…';
  navigator.geolocation.getCurrentPosition(
    (p) => {
      state.location = [p.coords.longitude, p.coords.latitude];
      if (state.mode === 'nearby') applyRegion(regionForPoint(state.location));
      $('location-status').textContent =
        'Location refreshed just now. Distances are straight-line estimates.';
      if (state.mode === 'nearby') {
        $('sort').value = 'nearest';
        render();
      }
    },
    () => {
      $('location-status').textContent =
        'Could not get location. Check your browser location permission.';
    },
    { enableHighAccuracy: false, timeout: 12000, maximumAge: 30000 },
  );
};
$('saved-tab').onclick = () => setMode('saved');
$('clear').onclick = () => {
  state.selected.clear();
  changed();
};
for (const id of ['hide-cemeteries', 'hide-difficult', 'sort']) $(id).onchange = changed;
$('county').onchange = () => {
  countyRegion();
  changed();
};
$('search').oninput = changed;
$('radius').oninput = changed;
$('origin').onchange = () => {
  if ($('origin').value === 'gps') return locateStart();
  state.start = null;
  updateRoute();
};
$('destination').onchange = updateRoute;
$('swap').onclick = () => {
  const v = $('origin').value;
  $('origin').value = $('destination').value;
  $('destination').value = v;
  updateRoute();
};
$('more').onclick = () => {
  state.limit += 18;
  render();
};
async function file(event, parser, apply) {
  try {
    const f = event.target.files[0];
    if (!f) return;
    if (f.size > 20 * 1024 * 1024) throw Error('Choose a GeoJSON file under 20 MB');
    apply(parser(JSON.parse(await f.text())));
  } catch (e) {
    $('data-status').textContent = 'Import failed: ' + e.message;
  } finally {
    event.target.value = '';
  }
}
$('route-file').onchange = (e) =>
  file(e, readRoute, (r) => {
    routeController?.abort();
    routeGeneration++;
    state.road = null;
    state.tripStops.clear();
    state.route = r;
    state.external = true;
    state.cache = null;
    state.mode = 'route';
    applyRegion(regionForPoint(r[0]));
    $('route-note').textContent = 'Imported route geometry';
    render();
  });
$('marker-file').onchange = (e) =>
  file(e, readMarkers, (m) => {
    markerGeneration++;
    $('read-status').hidden = true;
    inscriptions = {};
    setMarkers(m);
    $('data-status').textContent = m.length.toLocaleString() + ' imported markers.';
  });
new ResizeObserver(() => {
  if (state.mode === 'route') mapDraw(displayed);
}).observe($('map'));
updateRoute();
const initialMarkerGeneration = markerGeneration;
let usingSample = false;
fetch('./data/local/texas_markers_app.geojson')
  .then((r) => {
    if (!r.ok) throw Error('No local data');
    return r.json();
  })
  .then((data) => {
    if (usingSample || markerGeneration !== initialMarkerGeneration) return;
    const markers = readMarkers(data);
    setMarkers(markers);
    $('data-status').textContent =
      markers.length.toLocaleString() +
      ' mapped Texas Historical Commission records. Source snapshot: December 2026. Unresolved locations excluded.';
  })
  .catch(() => {
    if (usingSample || markerGeneration !== initialMarkerGeneration) return;
    const sample = sampleTrip();
    usingSample = true;
    inscriptions = sample.readings;
    $('read-status').hidden = false;
    $('read-status').textContent = 'Eight-stop demo · Try Dallas to Waco or Waco to Nacogdoches.';
    $('data-status').textContent =
      'Sample points are approximate. Readings summarize individual Atlas records. Import your own GeoJSON to change the dataset.';
    setMarkers(sample.markers);
  });
fetch('./data/local/inscriptions.json')
  .then((response) => {
    if (!response.ok) throw Error('No reading file');
    return response.json();
  })
  .then((data) => {
    if (usingSample || markerGeneration !== initialMarkerGeneration) return;
    $('read-status').hidden = true;
    inscriptions = data;
    render();
  })
  .catch(() => {
    if (!usingSample && markerGeneration === initialMarkerGeneration)
      $('read-status').textContent =
        'No local readings loaded. Open an Atlas record for the original text.';
  });
