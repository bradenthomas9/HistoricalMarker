import { shortPreview, illustration } from './previews.js';
import { KM_PER_MILE } from './geo.js';

// At overview scale, keep one real location wherever dots would collide.
// More records appear on zoom. The results list includes every match.
export function visibleDots(hits, active, selected, readings) {
  const rank = ({ m }) => (m.id === active ? 3 : selected(m) ? 2 : readings[m.id] ? 1 : 0);
  const dots = [];
  for (const hit of [...hits].sort((a, b) => rank(b) - rank(a))) {
    if (!dots.some((p) => (hit.x - p.x) ** 2 + (hit.y - p.y) ** 2 < 21 ** 2)) dots.push(hit);
  }
  return dots;
}
export function nearestDot(dots, x, y) {
  let best = 23,
    target;
  for (const hit of dots) {
    const distance = Math.hypot(hit.x - x, hit.y - y);
    if (distance < best) {
      best = distance;
      target = hit;
    }
  }
  return target;
}
export function paintPins(layer, hits, active, selected, open, readings) {
  const dots = visibleDots(hits, active, selected, readings);
  layer.parentElement.onclick = (e) => {
    if (e.detail === 0 && e.target.closest('button')) return;
    const box = layer.getBoundingClientRect();
    const target = nearestDot(dots, e.clientX - box.left, e.clientY - box.top);
    if (target) open(target.m);
  };
  const unused = new Map(Array.from(layer.children, (n) => [n.dataset.id, n]));
  for (const { x, y, m } of dots) {
    const pin = unused.get(m.id) || document.createElement('button');
    unused.delete(m.id);
    pin.type = 'button';
    pin.dataset.id = m.id;
    pin.className = 'route-pin';
    pin.style.left = x + 'px';
    pin.style.top = y + 'px';
    pin.classList.toggle('is-current', m.id === active);
    pin.classList.toggle('is-saved', selected(m));
    pin.title = m.name;
    pin.setAttribute('aria-label', m.name);
    pin.setAttribute('aria-haspopup', 'dialog');
    pin.onclick = (e) => {
      if (e.detail === 0) open(m);
    };
    if (!pin.parentElement) layer.append(pin);
  }
  for (const node of unused.values()) node.remove();
}

export function markerPicker({ reader, readings, directions, highlight, saved, save }) {
  const $ = (id) => document.getElementById(id);
  const sheet = $('peek'),
    more = $('peek-more');
  let current;
  function syncSave() {
    const on = saved.has(current.id);
    $('peek-save').textContent = on ? 'Saved' : 'Save';
    $('peek-save').setAttribute('aria-pressed', String(on));
  }
  $('peek-close').onclick = () => sheet.close();
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) sheet.close();
  });
  sheet.addEventListener('close', () => {
    if (sheet.open) return;
    reader.stop();
    highlight(null);
  });
  more.ontoggle = () => {
    if (sheet.open && more.open) reader.mark(current);
  };
  $('peek-listen').onclick = () => reader.preview(current, more.open);
  $('peek-save').onclick = () => {
    save(current);
    syncSave();
  };
  const status = $('voice-status');
  const observer = new MutationObserver(() => {
    $('peek-status').textContent =
      sheet.open && $('peek-listen').textContent === 'Stop audio' ? status.textContent : '';
  });
  for (const node of [status, $('peek-listen')])
    observer.observe(node, { childList: true, subtree: true, characterData: true });
  return (m) => {
    reader.stop();
    current = m;
    const text = m.sourceUrl && readings()[m.id];
    const { index, subject } = illustration(m);
    const art = $('peek-art');
    art.style.backgroundPosition = (index % 3) * 50 + '% ' + (Math.floor(index / 3) * 100) / 3 + '%';
    art.setAttribute('aria-label', subject + ' illustration');
    $('peek-name').textContent = m.name;
    $('peek-meta').textContent = [
      m.county ? m.county + ' County' : 'Texas',
      Number.isFinite(m.alongKm) ? 'Mile ' + Math.round(m.alongKm / KM_PER_MILE) : null,
      m.sample ? 'Demo' : null,
    ]
      .filter(Boolean)
      .join(' · ');
    $('peek-lead').textContent = shortPreview(m, text || '');
    more.open = false;
    more.hidden = !text;
    more.querySelector('summary').textContent = m.sample ? 'Full summary' : 'Original inscription';
    $('peek-rest').textContent = text || '';
    $('peek-source').hidden = !m.sourceUrl;
    if (m.sourceUrl) $('peek-source').href = m.sourceUrl;
    else $('peek-source').removeAttribute('href');
    $('peek-maps').href = directions(m);
    $('peek-waze').href = directions(m, 'waze');
    $('peek-listen').hidden = !text || !reader.canSpeak;
    syncSave();
    highlight(m.id);
    sheet.showModal();
    $('peek-body').scrollTop = 0;
  };
}
