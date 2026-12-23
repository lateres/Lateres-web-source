// Generates the route map data from OpenStreetMap.
//
//   npm run map
//
// Downloads streets, buildings, forests and water around the route from the
// OpenStreetMap API, finds a walking route through the given waypoints and writes
// an SVG-ready file to src/data/maps/<id>.json. The site never loads anything
// from OpenStreetMap at runtime – the map is drawn from this file.
//
// The route's places (start, via, destination) are read from the `map:` section of
// content/activities/<id>/index.md. Everything else about the map is set below.
//
// Map data © OpenStreetMap contributors (ODbL).

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse as parseYaml } from 'yaml';

const MAPS = {
  // Used by content/activities/kerhoilta (folder name = id)
  kerhoilta: {
    // Visible area
    bounds: { south: 61.0515, north: 61.0682, west: 28.0850, east: 28.1075 },
    // Extra markers (e.g. bus stops)
    // Bus stops at Skinnarilankatu / Punkkerikatu (both directions)
    markers: [
      { name: 'Punkkerinmäki', direction: 'keskustasta', lat: 61.0607838, lon: 28.1035769, type: 'bus' },
      { name: 'Punkkerinmäki', direction: 'keskustaan', lat: 61.0600276, lon: 28.1032919, type: 'bus' },
    ],
    // Buildings drawn in the campus colour (OSM name)
    highlight: [{ osm: 'Lappeenrannan Ylioppilastalo', name: 'Ylioppilastalo' }],
    // Campus: every building inside this OSM area is drawn darker and labelled
    campus: { area: 'Lappeenrannan teknillinen yliopisto', name: 'LUT-yliopisto' },
    // Street names to print on the map
    labels: ['Skinnarilankatu', 'Punkkerikatu', 'Lampisuonkatu', 'Laserkatu', 'Teknologiapuistonkatu', 'Linnunrata', 'Ostosraitti'],
  },
};

const WIDTH = 1000; // SVG units

// ---------------------------------------------------------------------------

for (const [id, k] of Object.entries(MAPS)) {
  k.route = readRoute(id);
  const r = k.bounds;
  for (const q of k.route) {
    if (q.lat < r.south || q.lat > r.north || q.lon < r.west || q.lon > r.east)
      throw new Error(`[${id}] "${q.name}" (${q.lat}, ${q.lon}) is outside the map area. Change bounds in scripts/build-map.mjs.`);
  }
  const pad = 0.004;
  const url = `https://api.openstreetmap.org/api/0.6/map?bbox=${r.west - pad},${r.south - pad},${r.east + pad},${r.north + pad}`;
  console.log(`[${id}] Downloading ${url}`);
  const res = await fetch(url, { headers: { 'User-Agent': 'lateres-web-map-build/1.0' } });
  if (!res.ok) throw new Error(`OSM API: ${res.status} ${await res.text()}`);
  const osm = parse(await res.text());

  // Equirectangular projection around the centre (accurate enough at this scale)
  const lat0 = (r.south + r.north) / 2;
  const kx = Math.cos((lat0 * Math.PI) / 180);
  const scale = WIDTH / ((r.east - r.west) * kx);
  const HEIGHT = Math.round((r.north - r.south) * scale);
  const p = ([lat, lon]) => [(lon - r.west) * kx * scale, (r.north - lat) * scale];
  const metresPerUnit = 111320 / scale; // metres per SVG unit

  const inView = (pts, m = 60) => pts.some(([x, y]) => x > -m && x < WIDTH + m && y > -m && y < HEIGHT + m);
  const d = (pts, closed) => {
    const s = simplify(pts, 0.7);
    return 'M' + s.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + (closed ? 'Z' : '');
  };

  const layers = { water: [], green: [], buildings: [], highlighted: [], campus: [], main_roads: [], roads: [], paths: [] };

  // Campus outline (lat/lon) for point-in-polygon tests
  let campusArea = null;
  if (k.campus) {
    const w = [...osm.ways.values()].find((w) => w.tags.name === k.campus.area && w.tags.amenity);
    if (w) campusArea = w.nd.map((n) => osm.nodes.get(n)).filter(Boolean);
    else console.warn(`[${id}] Campus area "${k.campus.area}" not found`);
  }
  const centroid = (nd) => {
    const q = nd.map((n) => osm.nodes.get(n)).filter(Boolean);
    return [q.reduce((s, v) => s + v[0], 0) / q.length, q.reduce((s, v) => s + v[1], 0) / q.length];
  };
  let campusMain = null;
  const addBuilding = (dd, nd, name, size) => {
    const hl = (k.highlight ?? []).find((q) => q.osm === name);
    if (hl) return layers.highlighted.push({ d: dd, name: hl.name, xy: p(centroid(nd)).map((v) => +v.toFixed(1)) });
    const c = centroid(nd);
    if (campusArea && insidePolygon(c, campusArea)) {
      layers.campus.push(dd);
      if (!campusMain || size > campusMain.size) campusMain = { size, c };
    } else layers.buildings.push(dd);
  };
  const wayPts = (w) => w.nd.map((n) => osm.nodes.get(n)).filter(Boolean).map(p);

  for (const w of osm.ways.values()) {
    const t = w.tags;
    const pts = wayPts(w);
    if (pts.length < 2 || !inView(pts)) continue;
    const closed = w.nd[0] === w.nd.at(-1);
    if (t.natural === 'water' || t.landuse === 'reservoir') closed && layers.water.push(d(pts, true));
    else if (['wood', 'scrub', 'heath', 'grassland'].includes(t.natural) || ['forest', 'grass', 'meadow'].includes(t.landuse) || t.leisure === 'park')
      closed && layers.green.push(d(pts, true));
    else if (t.building || (k.highlight ?? []).some((q) => q.osm === t.name)) {
      if (!closed) continue;
      addBuilding(d(pts, true), w.nd, t.name, polygonArea(pts));
    }
    else if (t.highway) {
      const h = t.highway;
      if (['secondary', 'tertiary', 'primary', 'trunk'].includes(h)) layers.main_roads.push(d(pts));
      else if (['residential', 'unclassified', 'service', 'road', 'living_street', 'pedestrian'].includes(h)) layers.roads.push(d(pts));
      else if (['footway', 'cycleway', 'path', 'track', 'steps', 'bridleway'].includes(h)) layers.paths.push(d(pts));
    }
  }

  // Buildings mapped as multipolygons (outer ring + holes)
  for (const rel of osm.relations) {
    if (!rel.tags.building) continue;
    const rings = chain(rel.members.map((m) => osm.ways.get(m.ref)?.nd).filter(Boolean)).filter((r) => r[0] === r.at(-1));
    const parts = rings.map((r) => r.map((n) => osm.nodes.get(n)).filter(Boolean).map(p)).filter((q) => q.length > 2);
    if (!parts.length || !parts.some((q) => inView(q))) continue;
    const outer = parts.reduce((a, q) => (polygonArea(q) > polygonArea(a) ? q : a));
    addBuilding(parts.map((q) => d(q, true)).join(''), rings.flat(), rel.tags.name, polygonArea(outer));
  }

  // Big lakes are multipolygons whose shore continues far outside the area:
  // chain the outer ways we have and close the ring around the far side.
  for (const rel of osm.relations) {
    if (rel.tags.natural !== 'water') continue;
    for (const chained of chain(rel.members.filter((m) => m.role === 'outer').map((m) => osm.ways.get(m.ref)?.nd).filter(Boolean))) {
      const pts = chained.map((n) => osm.nodes.get(n)).filter(Boolean).map(p);
      if (pts.length < 2 || !inView(pts, 0)) continue;
      if (chained[0] !== chained.at(-1)) {
        // Close via the side of the frame the open shore is on (the lake side)
        const [a, b] = [pts[0], pts.at(-1)];
        const farY = Math.min(...pts.map((q) => q[1])) < HEIGHT / 2 ? -2000 : HEIGHT + 2000;
        pts.push([b[0], farY], [a[0], farY]);
      }
      layers.water.push(d(pts, true));
    }
  }

  // ---- Walking route (Dijkstra over the street/path network) ----
  const penalty = { path: 1.6, track: 1.5, steps: 1.2, service: 1.1 };
  const walkable = new Set(['footway', 'cycleway', 'path', 'track', 'steps', 'pedestrian', 'residential', 'unclassified', 'service', 'living_street', 'tertiary', 'secondary', 'road']);
  const graph = new Map();
  const addEdge = (a, b, c) => (graph.get(a) ?? graph.set(a, []).get(a)).push([b, c]);
  for (const w of osm.ways.values()) {
    const h = w.tags.highway;
    if (!walkable.has(h) || w.tags.access === 'private' || w.tags.foot === 'no') continue;
    for (let i = 1; i < w.nd.length; i++) {
      const [a, b] = [w.nd[i - 1], w.nd[i]];
      if (!osm.nodes.has(a) || !osm.nodes.has(b)) continue;
      const c = distance(osm.nodes.get(a), osm.nodes.get(b)) * (penalty[h] ?? 1);
      addEdge(a, b, c);
      addEdge(b, a, c);
    }
  }
  const nearest = ({ lat, lon }) => {
    let best, bestD = Infinity;
    for (const n of graph.keys()) {
      const e = distance(osm.nodes.get(n), [lat, lon]);
      if (e < bestD) [best, bestD] = [n, e];
    }
    return [best, bestD];
  };

  const route = [];
  const legs = [];
  for (let i = 1; i < k.route.length; i++) {
    const [a] = nearest(k.route[i - 1]);
    const [b, bd] = nearest(k.route[i]);
    const path = dijkstra(graph, a, b).map((n) => osm.nodes.get(n));
    // Last bit off the network (e.g. into the forest to the bunker)
    if (bd > 3) path.push([k.route[i].lat, k.route[i].lon]);
    if (route.length) path.shift();
    route.push(...path);
    legs.push(route.length - 1);
  }
  const routePts = route.map(p);
  // Cumulative length → fraction of the route where each leg ends
  const cumulative = [0];
  for (let i = 1; i < routePts.length; i++) cumulative.push(cumulative[i - 1] + Math.hypot(routePts[i][0] - routePts[i - 1][0], routePts[i][1] - routePts[i - 1][1]));
  const total = cumulative.at(-1);

  // ---- Street name labels (longest piece of each named street, left→right) ----
  const labels = [];
  for (const name of k.labels) {
    let best;
    for (const w of osm.ways.values()) {
      if (w.tags.name !== name || !w.tags.highway) continue;
      const pts = wayPts(w).filter(([x, y]) => x > 20 && x < WIDTH - 20 && y > 20 && y < HEIGHT - 20);
      const len = pts.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) : 0), 0);
      if (pts.length > 1 && len > 90 && (!best || len > best.len)) best = { pts, len };
    }
    if (!best) continue;
    let pts = best.pts;
    if (pts[0][0] > pts.at(-1)[0]) pts = pts.reverse();
    labels.push({ name, d: d(pts), length: Math.round(best.len) });
  }

  const result = {
    source: '© OpenStreetMap contributors (ODbL)',
    width: WIDTH,
    height: HEIGHT,
    metres_per_unit: +metresPerUnit.toFixed(3),
    ...layers,
    labels,
    route: d(routePts),
    route_length_m: Math.round(total * metresPerUnit),
    legs: legs.map((i) => +(cumulative[i] / total).toFixed(4)),
    campus_label: campusMain ? { name: k.campus.name, xy: p(campusMain.c).map((v) => +v.toFixed(1)) } : null,
    // The start marker sits exactly where the drawn route begins
    points: k.route.map((q, i) => ({ name: q.name, destination: !!q.destination, xy: (i === 0 ? routePts[0] : p([q.lat, q.lon])).map((v) => +v.toFixed(1)), lat: q.lat, lon: q.lon })),
    markers: (k.markers ?? []).map((q) => ({ ...q, xy: p([q.lat, q.lon]).map((v) => +v.toFixed(1)) })),
  };
  mkdirSync('src/data/maps', { recursive: true });
  writeFileSync(`src/data/maps/${id}.json`, JSON.stringify(result));
  console.log(`[${id}] Done: route ${result.route_length_m} m, ${layers.buildings.length} buildings → src/data/maps/${id}.json`);
}

// ---------------------------------------------------------------------------

/** start → via… → destination from the `map:` section of the activity's index.md. */
function readRoute(id) {
  const file = `content/activities/${id}/index.md`;
  const front = readFileSync(file, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const m = front && parseYaml(front[1])?.map;
  if (!m?.start || !m?.destination) throw new Error(`${file}: map.start and map.destination are required`);
  const place = (q) => ({ name: q.name, lat: Number(q.lat), lon: Number(q.lon) });
  return [place(m.start), ...(m.via ?? []).map(place), { ...place(m.destination), destination: true }];
}

function parse(xml) {
  const nodes = new Map();
  const ways = new Map();
  const relations = [];
  const attrs = (s) => Object.fromEntries([...s.matchAll(/(\w[\w:]*)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  const tags = (s) => Object.fromEntries([...s.matchAll(/<tag k="([^"]*)" v="([^"]*)"/g)].map((m) => [m[1], unescape(m[2])]));
  for (const m of xml.matchAll(/<node ([^>]*?)\/?>/g)) {
    const a = attrs(m[1]);
    nodes.set(a.id, [+a.lat, +a.lon]);
  }
  for (const m of xml.matchAll(/<way ([^>]*)>([\s\S]*?)<\/way>/g)) {
    const a = attrs(m[1]);
    ways.set(a.id, { nd: [...m[2].matchAll(/<nd ref="(\d+)"/g)].map((x) => x[1]), tags: tags(m[2]) });
  }
  for (const m of xml.matchAll(/<relation ([^>]*)>([\s\S]*?)<\/relation>/g)) {
    relations.push({
      members: [...m[2].matchAll(/<member type="way" ref="(\d+)" role="([^"]*)"/g)].map((x) => ({ ref: x[1], role: x[2] })),
      tags: tags(m[2]),
    });
  }
  return { nodes, ways, relations };
}

function insidePolygon([y, x], poly) {
  let inView = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i], [yj, xj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inView = !inView;
  }
  return inView;
}

function polygonArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length - 1; i++) a += pts[i][0] * pts[i + 1][1] - pts[i + 1][0] * pts[i][1];
  return Math.abs(a / 2);
}

function unescape(s) {
  return s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

function distance([la1, lo1], [la2, lo2]) {
  const kx = Math.cos((((la1 + la2) / 2) * Math.PI) / 180);
  return Math.hypot((la2 - la1) * 111320, (lo2 - lo1) * 111320 * kx);
}

function dijkstra(g, start, end) {
  const dist = new Map([[start, 0]]);
  const prev = new Map();
  const queue = [[0, start]];
  while (queue.length) {
    let mi = 0;
    for (let i = 1; i < queue.length; i++) if (queue[i][0] < queue[mi][0]) mi = i;
    const [dd, u] = queue.splice(mi, 1)[0];
    if (u === end) break;
    if (dd > dist.get(u)) continue;
    for (const [v, c] of g.get(u) ?? []) {
      const nd = dd + c;
      if (nd < (dist.get(v) ?? Infinity)) {
        dist.set(v, nd);
        prev.set(v, u);
        queue.push([nd, v]);
      }
    }
  }
  if (!dist.has(end)) throw new Error('No route found');
  const path = [end];
  while (path[0] !== start) path.unshift(prev.get(path[0]));
  return path;
}

// Joins way node lists that share end points into longer chains
function chain(list) {
  const chains = list.map((l) => [...l]);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < chains.length && !changed; i++) {
      for (let j = 0; j < chains.length && !changed; j++) {
        if (i === j) continue;
        const [a, b] = [chains[i], chains[j]];
        if (a.at(-1) === b[0]) a.push(...b.slice(1));
        else if (a.at(-1) === b.at(-1)) a.push(...b.reverse().slice(1));
        else continue;
        chains.splice(j, 1);
        changed = true;
      }
    }
  }
  return chains;
}

// Ramer–Douglas–Peucker
function simplify(pts, tol) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts.at(-1)];
  let mi = 0, md = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const dd = segmentDistance(pts[i], a, b);
    if (dd > md) [mi, md] = [i, dd];
  }
  if (md <= tol) return [a, b];
  return [...simplify(pts.slice(0, mi + 1), tol).slice(0, -1), ...simplify(pts.slice(mi), tol)];
}
function segmentDistance([x, y], [x1, y1], [x2, y2]) {
  const dx = x2 - x1, dy = y2 - y1;
  const l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / l)) : 0;
  return Math.hypot(x - x1 - t * dx, y - y1 - t * dy);
}
