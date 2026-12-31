import { opening } from './stories.js';
import { KM_PER_MILE } from './geo.js';

// Keep each target on a real marker. A square clearance keeps 44px buttons
// from overlapping, even on a diagonal or after the screen rotates.
export function groupMarkers(hits, size = 44) {
  const groups = [];
  for (const hit of hits) {
    let nearest,
      best = Infinity;
    for (const g of groups) {
      const dx = Math.abs(hit.x - g.x);
      const dy = Math.abs(hit.y - g.y);
      if (dx >= size || dy >= size) continue;
      const cost = dx * dx + dy * dy;
      if (cost < best) {
        nearest = g;
        best = cost;
      }
    }
    if (nearest) nearest.items.push(hit);
    else groups.push({ x: hit.x, y: hit.y, items: [hit] });
  }
  return groups;
}

export function orderedMarkers(items, readings) {
  return items
    .map((hit) => hit.m)
    .sort(
      (a, b) =>
        Number(!!readings[b.id]) - Number(!!readings[a.id]) ||
        (a.alongKm ?? 0) - (b.alongKm ?? 0) ||
        a.name.localeCompare(b.name),
    );
}

export function paintPins(layer, hits, active, selected, open) {
  const groups = groupMarkers(hits);
  // Small residual dots can sit between buttons on a curved route.
  // Tap those directly to open their exact record first.
  layer.parentElement.onclick = (e) => {
    if (e.target.closest('button')) return;
    const bounds = layer.getBoundingClientRect();
    const dx = e.clientX - bounds.left,
      dy = e.clientY - bounds.top;
    let match,
      target,
      distance = 23;
    for (const group of groups)
      for (const hit of group.items) {
        const d = Math.hypot(dx - hit.x, dy - hit.y);
        if (d < distance) {
          match = group;
          target = hit;
          distance = d;
        }
      }
    if (match) open(match.items, target.m.id);
  };
  const nodes = Array.from(layer.children);
  groups.forEach(({ x, y, items }, i) => {
    const pin = nodes[i] || document.createElement('button');
    pin.type = 'button';
    pin.className = 'route-pin';
    pin.style.left = x + 'px';
    pin.style.top = y + 'px';
    pin.classList.toggle(
      'is-current',
      items.some((h) => h.m.id === active),
    );
    pin.classList.toggle(
      'is-saved',
      items.some((h) => selected(h.m)),
    );
    pin.textContent = items.length > 1 ? String(items.length) : '';
    const label = items.length > 1 ? items.length + ' markers near ' + items[0].m.name : items[0].m.name;
    pin.title = label;
    pin.setAttribute('aria-label', label);
    pin.setAttribute('aria-haspopup', 'dialog');
    pin.onclick = () => open(items);
    if (!nodes[i]) layer.append(pin);
  });
  nodes.slice(groups.length).forEach((node) => node.remove());
}

export function markerPicker({ reader, readings, directions, highlight, saved, save }) {
  const $ = (id) => document.getElementById(id);
  const sheet = $('peek'),
    content = $('peek-body'),
    select = $('peek-select');
  let markers = [],
    index = 0;
  function display(next) {
    reader.stop();
    index = (next + markers.length) % markers.length;
    const m = markers[index];
    const text = m.sourceUrl && readings()[m.id];
    const lead = text ? opening(text) : '';
    const rest = text ? text.slice(lead.replace(/…$/, '').length).trim() : '';
    $('peek-count').textContent = markers.length > 1 ? index + 1 + ' of ' + markers.length : 'Marker';
    $('peek-name').textContent = m.name;
    $('peek-meta').textContent = [
      m.county ? m.county + ' County' : 'Texas',
      Number.isFinite(m.alongKm) ? 'Mile ' + Math.round(m.alongKm / KM_PER_MILE) : null,
      m.sample ? 'Demo summary' : null,
    ]
      .filter(Boolean)
      .join(' · ');
    $('peek-lead').textContent =
      lead ||
      [m.category, m.condition, m.access].filter(Boolean).join(' · ') ||
      'No local reading available.';
    $('peek-more').open = false;
    $('peek-more').hidden = !rest;
    $('peek-rest').textContent = rest;
    $('peek-source').hidden = !m.sourceUrl;
    if (m.sourceUrl) $('peek-source').href = m.sourceUrl;
    $('peek-maps').href = directions(m);
    $('peek-listen').hidden = !text || !reader.canSpeak;
    $('peek-save').textContent = saved.has(m.id) ? 'Saved' : 'Save';
    $('peek-save').setAttribute('aria-pressed', String(saved.has(m.id)));
    browse(false);
    content.scrollTop = 0;
    highlight(m.id);
  }
  $('peek-close').onclick = () => sheet.close();
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) sheet.close();
  });
  sheet.addEventListener('close', () => {
    reader.stop();
    highlight(null);
  });
  $('peek-prev').onclick = () => display(index - 1);
  $('peek-next').onclick = () => display(index + 1);
  const search = $('peek-search'),
    options = $('peek-options');
  function results() {
    const q = search.value.trim().toLowerCase();
    options.replaceChildren();
    markers.forEach((m, i) => {
      if (![m.name, m.county].join(' ').toLowerCase().includes(q)) return;
      const option = document.createElement('button');
      option.type = 'button';
      option.textContent = m.name;
      const detail = document.createElement('small');
      detail.textContent = [
        m.county && m.county + ' County',
        Number.isFinite(m.alongKm) && 'Mile ' + Math.round(m.alongKm / KM_PER_MILE),
      ]
        .filter(Boolean)
        .join(' · ');
      option.append(detail);
      option.setAttribute('aria-current', String(index === i));
      option.onclick = () => {
        display(i);
        select.focus({ preventScroll: true });
      };
      options.append(option);
    });
    if (!options.childElementCount) options.textContent = 'No matches in this group.';
    options.scrollTop = 0;
  }
  function browse(open) {
    $('peek-directory').hidden = !open;
    content.hidden = open;
    sheet.querySelector('.peek-actions').hidden = open;
    select.textContent = open ? 'Back ↑' : 'Browse ⌄';
    select.setAttribute('aria-expanded', String(open));
    if (open) {
      reader.stop();
      search.value = '';
      results();
    }
  }
  select.onclick = () => browse($('peek-directory').hidden);
  search.oninput = results;
  $('peek-more').ontoggle = () => {
    if (sheet.open && $('peek-more').open) reader.mark(markers[index]);
  };
  $('peek-listen').onclick = () => reader.preview(markers[index], $('peek-more').open);
  $('peek-save').onclick = () => {
    const m = markers[index];
    save(m);
    $('peek-save').textContent = saved.has(m.id) ? 'Saved' : 'Save';
    $('peek-save').setAttribute('aria-pressed', String(saved.has(m.id)));
  };
  const status = $('voice-status');
  const mirror = () => {
    $('peek-status').textContent =
      sheet.open && $('peek-listen').textContent === 'Stop audio' ? status.textContent : '';
  };
  const observer = new MutationObserver(mirror);
  for (const node of [status, $('peek-listen')])
    observer.observe(node, { childList: true, subtree: true, characterData: true });
  return (items, first) => {
    if (!items.length) return;
    markers = orderedMarkers(items, readings());
    $('peek-pager').hidden = markers.length < 2;
    sheet.classList.toggle('multi', markers.length > 1);
    display(
      Math.max(
        0,
        markers.findIndex((m) => m.id === first),
      ),
    );
    sheet.showModal();
  };
}
