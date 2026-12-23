// Shadow Watch — the world record. One frozen file of real public detections per day, loaded as the date moves,
// and one frozen grid per month for the heat layer. Nothing here is generated: every point is a dated sighting.

export function tailImage() {
  const c = document.createElement('canvas'); c.width = 8; c.height = 48; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 24, 0, 48); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.strokeStyle = gr; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(4, 24); g.lineTo(4, 47); g.stroke();
  return c;
}

// The record in use: the shared archive of daily sightings, read for the span of the view on screen (2017 to 2025,
// one of the detailed windows, or December 2025). The archive is kept once and Shadow Watch reads the same files.
import { ARCHIVE } from '../shadow-watch/ship-data.mjs';
let DATA = ARCHIVE;
let FIRST_DAY = '2017-01-01', LAST_DAY = '2025-12-31';
let RAW = null;   // the archive's index, fetched once and shared by every view

export function makeWorld({ C, scene, viewer, S, cc, COL, render }) {
  const W = { idx: null, days: new Map(), want: [], heat: new Map(), heatLayer: null, heatKey: null, loading: 0, counts: { seen: 0, dark: 0 }, area: null, all: false };
  const inPoly = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const xi = p[i][0], yi = p[i][1], xj = p[j][0], yj = p[j][1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  // Only sightings inside the area are kept and drawn. Null area with all=false draws nothing.
  function setArea(poly, all) { [...W.days.keys()].forEach(drop); W.all = !!all; W.area = poly && poly.length >= 3 ? { poly, w: Math.min(...poly.map((q) => q[0])), e: Math.max(...poly.map((q) => q[0])), s: Math.min(...poly.map((q) => q[1])), n: Math.max(...poly.map((q) => q[1])) } : null; }
  // A shape may run across the 180° meridian in the Pacific: its corners are then stored past ±180, so each sighting is tried one turn either way.
  const hit = (x, y, A) => x >= A.w && x <= A.e && inPoly(x, y, A.poly);
  const keep = (x, y) => { if (W.all) return true; const A = W.area; return !!A && y >= A.s && y <= A.n && (hit(x, y, A) || hit(x + 360, y, A) || hit(x - 360, y, A)); };
  const TAIL = tailImage();
  const AGE = [0.97, 0.78, 0.6, 0.44, 0.3, 0.2];
  const colours = { d: AGE.map((a) => cc(COL.dark, a)), a: AGE.map((a) => cc(COL.ais, a)) };
  const near = new C.NearFarScalar(3e4, 1.7, 9e6, 0.42);
  const tailScale = new C.NearFarScalar(3e4, 1.5, 2.5e6, 0.55);
  const tailFade = new C.NearFarScalar(1.6e6, 1, 4.5e6, 0);

  function setSource(base, first, last) { first = first || '0000-01-01'; last = last || '9999-12-31'; if (base === DATA && first === FIRST_DAY && last === LAST_DAY) return; clear(); W.idx = null; if (base !== DATA) RAW = null; DATA = base; FIRST_DAY = first; LAST_DAY = last; }
  const source = () => DATA;
  async function index() {
    if (!W.idx) {
      if (!RAW) RAW = fetch(DATA + 'index.json').then((r) => { if (!r.ok) throw new Error('index ' + r.status); return r.json(); });
      const R = await RAW; const days = R.days.filter((d) => d.d >= FIRST_DAY && d.d <= LAST_DAY);
      const sum = (f) => days.reduce((a, d) => a + f(d), 0); const radar = sum((d) => (d.rm || 0) + (d.ru || 0)), all = sum((d) => d.m + d.u);
      // the archive's latest pull starts on 8 December 2025
      W.idx = { ...R, days, accessed: FIRST_DAY >= '2025-12-08' ? '2026-12-04' : '2026-12-22', stats: { days: days.length, all, radar, optical: all - radar, unmatched: sum((d) => d.u), missing: days.filter((d) => !d.f).length } };
    }
    return W.idx;
  }

  // tb: one byte per radar cell, the time of the Sentinel-1 scene that covered it (6-minute units), 255 where none was found
  function parse(buf, tb) {
    const v = new DataView(buf); const nO = v.getUint32(0, true), nR = v.getUint32(4, true);
    const lon = [], lat = [], m = [], len = [], hdg = [], t = [], cnt = [], timed = []; let o = 8, kO = 0;
    for (let i = 0; i < nO; i++, o += 8) { const x = v.getInt16(o, true) / 182, y = v.getInt16(o + 2, true) / 364; if (!keep(x, y)) continue; const h = v.getUint8(o + 6); lon.push(x); lat.push(y); m.push(v.getUint8(o + 4)); len.push(v.getUint8(o + 5) * 2); hdg.push(h === 255 ? -1 : h * 2); t.push(v.getUint8(o + 7) * 6); cnt.push(1); timed.push(1); kO++; }
    for (let i = 0; i < nR; i++, o += 6) { const x = v.getInt16(o, true) / 182, y = v.getInt16(o + 2, true) / 364; if (!keep(x, y)) continue; const b = tb && i < tb.length ? tb[i] : 255; lon.push(x); lat.push(y); cnt.push(v.getUint8(o + 4)); m.push(v.getUint8(o + 5)); len.push(0); hdg.push(-1); t.push(b === 255 ? 720 : b * 6); timed.push(b === 255 ? 0 : 1); }
    return { n: lon.length, nO: kO, lon, lat, m, len, hdg, t, cnt, timed };
  }

  function build(k, R) {
    const pts = scene.primitives.add(new C.PointPrimitiveCollection()); const tails = scene.primitives.add(new C.BillboardCollection());
    const P = new Array(R.n), T = new Array(R.n);
    for (let i = 0; i < R.n; i++) {
      const opt = i < R.nO; const size = opt ? (R.len[i] >= 250 ? 6.5 : R.len[i] >= 120 ? 5.2 : R.len[i] >= 50 ? 3.8 : 2.8) : Math.min(5.5, 3 + (R.cnt[i] - 1) * 0.8);
      const pos = C.Cartesian3.fromDegrees(R.lon[i], R.lat[i], 20);
      P[i] = pts.add({ position: pos, pixelSize: size, color: R.m[i] ? colours.a[0] : colours.d[0], outlineColor: C.Color.BLACK.withAlpha(0.55), outlineWidth: 0.6, show: false, id: { k: 'w', day: k, i }, scaleByDistance: near });
      T[i] = R.hdg[i] >= 0 ? tails.add({ position: pos, image: TAIL, alignedAxis: C.Cartesian3.UNIT_Z, rotation: -C.Math.toRadians(R.hdg[i]), color: R.m[i] ? colours.a[0] : colours.d[0], show: false, scaleByDistance: tailScale, translucencyByDistance: tailFade }) : null;
    }
    return { k, R, pts, tails, P, T, age: -2 };
  }
  function drop(k) { const d = W.days.get(k); if (!d) return; if (d.pts) { scene.primitives.remove(d.pts); scene.primitives.remove(d.tails); } W.days.delete(k); }
  function clear() { [...W.days.keys()].forEach(drop); setHeat(false); }

  async function ensure(k) {
    const idx = W.idx; if (k < 0 || k >= idx.days.length) return null;
    let d = W.days.get(k); if (d) return d.promise || d;
    const rec = idx.days[k];
    if (!rec.f) { d = { k, R: null, P: [], T: [], missing: true, age: -2 }; W.days.set(k, d); return d; }
    const promise = (async () => {
      W.loading++;
      try { const [buf, tbuf] = await Promise.all([fetch(DATA + rec.f).then((r) => r.arrayBuffer()), rec.t ? fetch(DATA + rec.t).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null) : null]); const day = build(k, parse(buf, tbuf ? new Uint8Array(tbuf) : null)); if (!W.days.has(k)) { scene.primitives.remove(day.pts); scene.primitives.remove(day.tails); return null; } W.days.set(k, day); return day; }
      finally { W.loading--; }
    })();
    W.days.set(k, { k, promise, P: [], T: [], age: -2 });
    return promise;
  }

  function visible(R, i) {
    const L = S.layers; const opt = i < R.nO;
    if (opt ? !L.optical : !L.radar) return false;
    if (R.m[i] ? !L.matched : !L.dark) return false;
    if (L.big && !(opt && R.len[i] >= 120)) return false;
    return true;
  }
  // Draw what was sighted in the span (now - trail, now], in minutes from the first day. Older sightings fade.
  function paint(day, now, trail) {
    const R = day.R; if (!R) return; let seen = 0, dark = 0; const base = day.k * 1440, lo = now - trail, on = trail > 0 && !S.heat;
    for (let i = 0; i < R.n; i++) {
      const T = base + R.t[i]; const v = on && T <= now && T > lo && visible(R, i); const p = day.P[i];
      if (v) { const ai = Math.min(AGE.length - 1, Math.floor((now - T) / trail * AGE.length)); const col = R.m[i] ? colours.a[ai] : colours.d[ai]; p.color = col; seen += R.cnt[i]; if (!R.m[i]) dark += R.cnt[i]; const t = day.T[i]; if (t) { t.color = col; t.show = S.layers.tails; } } else if (day.T[i] && day.T[i].show) day.T[i].show = false;
      if (p.show !== v) p.show = v;
    }
    day.seen = seen; day.dark = dark;
  }

  let token = 0;
  async function show(now, trail) {
    await index(); const my = ++token; const need = []; const k1 = Math.max(0, Math.floor((now - 1) / 1440)), k0 = Math.max(0, Math.floor((now - trail) / 1440));
    if ((W.all || W.area) && trail > 0) for (let k = k0; k <= k1; k++) need.push(k);
    for (const key of [...W.days.keys()]) if (key > k1 + 3 || key < k0 - 1) drop(key);
    const days = await Promise.all(need.map(ensure)); if (my !== token) return false;
    let seen = 0, dark = 0;
    for (const d of W.days.values()) { if (!d.R) continue; paint(d, now, d.k >= k0 && d.k <= k1 ? trail : 0); if (d.k >= k0 && d.k <= k1) { seen += d.seen; dark += d.dark; } }
    W.counts = { seen, dark, missing: days.some((d) => d && d.missing) }; render();
    if ((W.all || W.area) && trail > 0) for (let a = 1; a <= (W.all ? 1 : 2); a++) if (k1 + a < W.idx.days.length) ensure(k1 + a);   // have the next days ready
    return true;
  }
  const repaint = () => {};
  function record(id) { const d = W.days.get(id.day); if (!d || !d.R) return null; const R = d.R, i = id.i; return { opt: i < R.nO, lon: R.lon[i], lat: R.lat[i], matched: !!R.m[i], len: R.len[i], hdg: R.hdg[i], mins: R.t[i], timed: !!R.timed[i], cnt: R.cnt[i], day: id.day }; }

  // ---------- heat layer: one grid per month of radar sightings that matched no transponder ----------
  function ramp(c) { const t = Math.min(1, Math.log(1 + c) / Math.log(1 + 60)); const stops = [[110, 22, 14, 150], [200, 58, 30, 205], [240, 140, 46, 232], [255, 226, 150, 250]]; const x = t * 3, i = Math.min(2, Math.floor(x)), f = x - i; return stops[i].map((v, j) => Math.round(v + (stops[i + 1][j] - v) * f)); }
  async function heatCanvas(key) {
    if (W.heat.has(key)) return W.heat.get(key);
    const buf = await (await fetch(`${ARCHIVE}heat/heat-${key}.bin`)).arrayBuffer(); const v = new DataView(buf); const n = v.getUint32(0, true);
    const c = document.createElement('canvas'); c.width = 3600; c.height = 1600; const g = c.getContext('2d'); const im = g.createImageData(3600, 1600); let cells = 0, total = 0;
    for (let i = 0, o = 4; i < n; i++, o += 6) {
      const x = v.getInt16(o, true) + 1800, y = 800 - 1 - v.getInt16(o + 2, true), cnt = v.getUint16(o + 4, true);
      if (x < 0 || x >= 3600 || y < 0 || y >= 1600 || !cnt) continue; const col = ramp(cnt), p = (y * 3600 + x) * 4;
      im.data[p] = col[0]; im.data[p + 1] = col[1]; im.data[p + 2] = col[2]; im.data[p + 3] = col[3]; cells++; total += cnt;
    }
    g.putImageData(im, 0, 0);
    // a soft glow under the squares so the pattern reads from far out; the squares themselves stay sharp on top
    const o = document.createElement('canvas'); o.width = 3600; o.height = 1600; const og = o.getContext('2d');
    og.filter = 'blur(3px)'; og.globalAlpha = 0.9; og.drawImage(c, 0, 0); og.drawImage(c, 0, 0); og.drawImage(c, 0, 0); og.filter = 'none'; og.globalAlpha = 1; og.drawImage(c, 0, 0);
    const out = { url: o.toDataURL('image/png'), cells, total }; W.heat.clear(); W.heat.set(key, out); return out;
  }
  async function setHeat(key) {
    if (!key) { if (W.heatLayer) { viewer.imageryLayers.remove(W.heatLayer); W.heatLayer = null; } W.heatKey = null; render(); return null; }
    if (W.heatKey === key && W.heatLayer) return W.heat.get(key);
    const h = await heatCanvas(key); if (W.heatLayer) viewer.imageryLayers.remove(W.heatLayer);
    W.heatLayer = viewer.imageryLayers.addImageryProvider(new C.SingleTileImageryProvider({ url: h.url, rectangle: C.Rectangle.fromDegrees(-180, -80, 180, 80), tileWidth: 3600, tileHeight: 1600 }));
    W.heatKey = key; render(); return h;
  }

  // ---------- hourly transponder presence: broadcasting ships, hour by hour, in cells of a hundredth of a degree ----------
  // One file per day. Each record: cell centre, hour of the day, number of vessels broadcasting from that cell in that hour.
  const H = { base: null, days: new Map(), count: 0 };
  const hCol = [0.95, 0.6, 0.32].map((a) => cc(COL.ais, a));
  const hNear = new C.NearFarScalar(3e4, 1.25, 4e6, 0.5);
  function setHourly(base) { for (const k of [...H.days.keys()]) hDrop(k); H.base = base || null; H.count = 0; }
  function hDrop(k) { const d = H.days.get(k); if (d && d.pts) scene.primitives.remove(d.pts); H.days.delete(k); }
  async function hEnsure(k) {
    if (!H.base || !W.idx || k < 0 || k >= W.idx.days.length) return null;
    let d = H.days.get(k); if (d) return d.promise || d;
    const day = W.idx.days[k].d.replace(/-/g, '');
    const promise = (async () => {
      try {
        const r = await fetch(`${H.base}h${day}.bin`); if (!r.ok) throw new Error('hourly ' + day);
        const v = new DataView(await r.arrayBuffer()); const n = v.getUint32(0, true);
        const pts = scene.primitives.add(new C.PointPrimitiveCollection()); const P = new Array(n), hr = new Uint8Array(n), nv = new Uint8Array(n);
        for (let i = 0, o = 4; i < n; i++, o += 6) {
          const x = v.getInt16(o, true) / 182, y = v.getInt16(o + 2, true) / 364; hr[i] = v.getUint8(o + 4); nv[i] = v.getUint8(o + 5);
          P[i] = pts.add({ position: C.Cartesian3.fromDegrees(x, y, 15), pixelSize: nv[i] > 1 ? 3.4 : 2.6, color: hCol[0], show: false, scaleByDistance: hNear });
        }
        const out = { k, pts, P, hr, nv }; if (!H.days.has(k)) { scene.primitives.remove(pts); return null; } H.days.set(k, out); return out;
      } catch (e) { console.warn('[world] hourly', e); H.days.set(k, { k, P: [], hr: [], nv: [] }); return null; }
    })();
    H.days.set(k, { k, promise, P: [], hr: [], nv: [] }); return promise;
  }
  // the hour on screen is bright; the two hours before it fade, so a ship under way reads as a short line of dots
  async function showHourly(now, on) {
    if (!H.base) return 0; const cur = Math.floor((now - 1) / 60); const k1 = Math.floor((now - 1) / 1440), k0 = Math.floor((now - 181) / 1440);
    for (const k of [...H.days.keys()]) if (k > k1 + 1 || k < k0 - 1) hDrop(k);
    if (on) await Promise.all([k0, k1].filter((k, i, a) => a.indexOf(k) === i).map(hEnsure));
    let count = 0;
    for (const d of H.days.values()) {
      if (!d.pts) continue;
      for (let i = 0; i < d.P.length; i++) {
        const age = cur - (d.k * 24 + d.hr[i]); const v = on && age >= 0 && age < 3; const p = d.P[i];
        if (v) { p.color = hCol[age]; if (age === 0) count += d.nv[i]; }
        if (p.show !== v) p.show = v;
      }
    }
    if (on && k1 + 1 < W.idx.days.length) hEnsure(k1 + 1);
    H.count = count; render(); return count;
  }
  return { W, H, index, show, repaint, record, clear, setHeat, drop, setArea, setSource, source, setHourly, showHourly };
}
