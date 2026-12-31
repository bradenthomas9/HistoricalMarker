import { fieldGuide } from './fieldguide.js';

export function countyShapes(collection) {
  return collection.features.map(({ geometry, properties }) => {
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    const rings = polygons.map((polygon) => polygon[0]);
    const all = rings.flat();
    const xs = all.map((p) => p[0]),
      ys = all.map((p) => p[1]);
    const west = Math.min(...xs),
      east = Math.max(...xs);
    const north = Math.max(...ys),
      south = Math.min(...ys);
    return {
      rings,
      west,
      east,
      north,
      south,
      name: properties.CNTY_NM,
      center: [(west + east) / 2, (north + south) / 2],
    };
  });
}

export function plotRoute(canvas, { route, markers, region, counties, active, labels, selected, live }) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h || !route?.length) return [];
  const d = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * d;
  canvas.height = h * d;
  const ctx = canvas.getContext('2d');
  ctx.scale(d, d);
  const [paper, fill, gold, bloom] = fieldGuide[region].palette;
  const points = route.concat(markers.map((m) => m.coordinates));
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  const lo = Math.min(...xs),
    hi = Math.max(...xs),
    bot = Math.min(...ys),
    top = Math.max(...ys);
  const mx = (lo + hi) / 2,
    my = (bot + top) / 2,
    cos = Math.cos((my * Math.PI) / 180);
  const scale = Math.min(
    (w - 64) / Math.max(0.04, (hi - lo) * cos),
    (h - 76) / Math.max(0.04, top - bot),
  );
  const project = ([x, y]) => [w / 2 + (x - mx) * cos * scale, h / 2 - (y - my) * scale];
  function line(coords, width, color, closed = false) {
    ctx.beginPath();
    coords.forEach((p, i) => (i ? ctx.lineTo(...project(p)) : ctx.moveTo(...project(p))));
    if (closed) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function dot(x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);
  ctx.lineJoin = ctx.lineCap = 'round';
  const names = [];
  for (const c of counties) {
    const [x, y] = project([c.west, c.north]),
      [right, bottom] = project([c.east, c.south]);
    if (right < 0 || bottom < 0 || x > w || y > h) continue;
    ctx.globalAlpha = 0.45;
    for (const ring of c.rings) line(ring, 1, gold + '77', true);
    if (right - x > 64 && bottom - y > 42) names.push(c);
  }
  ctx.globalAlpha = 1;
  const occupied = [];
  function label(p, text, primary) {
    let [x, y] = project(p);
    ctx.font = primary ? 'bold 13px system-ui' : 'italic 12px Georgia';
    const r = ctx.measureText(text).width / 2 + 5;
    if (primary) {
      x = Math.max(r + 4, Math.min(w - r - 4, x));
      y = y < h / 2 ? y - 18 : y + 18;
    }
    if (
      !primary &&
      (x < r ||
        x > w - r ||
        y < 12 ||
        y > h - 12 ||
        occupied.some((a) => Math.abs(x - a.x) < a.r + r && Math.abs(y - a.y) < 25))
    )
      return;
    occupied.push({ x, y, r });
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = paper;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = primary ? '#fff2d9' : '#fce5c5aa';
    ctx.fillText(text, x, y);
  }
  const endpoints = [route[0], route.at(-1)];
  endpoints.forEach((p, i) => label(p, labels[i], true));
  for (const c of names) {
    const [cx, cy] = project(c.center);
    const congested = route.some((p) => {
      const [x, y] = project(p);
      return Math.abs(cx - x) < 30 && Math.abs(cy - y) < 12;
    });
    const point = congested ? [c.center[0], c.center[1] + (c.north - c.south) * 0.23] : c.center;
    label(point, c.name, false);
  }
  line(route, 7, paper);
  line(route, 3, gold);
  const hits = [];
  let focus;
  for (const m of markers) {
    const [x, y] = project(m.coordinates);
    hits.push({ x, y, m });
    dot(x, y, selected(m) ? 4 : 2.5, selected(m) ? '#fff0bb' : bloom);
    if (active === m.id) focus = [x, y];
  }
  for (const p of endpoints) {
    const [x, y] = project(p);
    dot(x, y, 6, paper);
    dot(x, y, 4, gold);
  }
  if (focus) {
    dot(...focus, 10, paper);
    dot(...focus, 8, '#fff1d9');
    dot(...focus, 5, paper);
    dot(...focus, 3, bloom);
  }
  if (live) {
    const [x, y] = project(live);
    dot(x, y, 12, '#7dcfea66');
    dot(x, y, 7, 'white');
    dot(x, y, 5, '#167ab0');
  }
  return hits;
}
