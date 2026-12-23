// The years 2017 to 2025: radar sightings summed by month, set against the sanctions record.
// Every number here is a sum or a share of dated sightings in ./data. Nothing is estimated or filled in.
import { caseOn, sideUnits, mi, TYPES, TYPE_LABEL } from '../sanctions-watch/core.mjs';
import { ARCHIVE } from '../shadow-watch/ship-data.mjs';

export const Y0 = mi(2017, 1);              // January 2017 in the sanctions record's month count
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthLabel = (j) => `${MONTHS[j % 12]} ${2017 + Math.floor(j / 12)}`;
export const monShort = (j) => `${MON[j % 12]} ${2017 + Math.floor(j / 12)}`;
export const pct = (u, t) => (t ? Math.round(u / t * 100) : null);

// yellow where most ships seen were broadcasting, red where most were not
const STOPS = [[240, 201, 58], [238, 150, 52], [225, 81, 47], [150, 30, 24]];
function shareColour(s) { const x = Math.max(0, Math.min(1, s)) * 3, i = Math.min(2, Math.floor(x)), f = x - i; return STOPS[i].map((v, k) => Math.round(v + (STOPS[i + 1][k] - v) * f)); }
export const SEA_RAMP = [0, 0.33, 0.5, 0.67, 1].map((s) => `rgb(${shareColour(s).join(',')})`);

export function makeYears({ C, viewer, render }) {
  const Y = { W: null, n: 0, years: new Map(), layer: null, layerKey: -1, sel: null, cache: new Map() };

  async function load() {
    if (!Y.W) { Y.W = await (await fetch(ARCHIVE + 'years/waters.json')).json(); Y.n = Y.W.months; Y.endKnown = new Set(Y.W.endMonthKnown || []); }
    return Y.W;
  }
  async function yearBuf(y) {
    if (!Y.years.has(y)) Y.years.set(y, fetch(`${ARCHIVE}years/sea-${y}.bin`).then((r) => { if (!r.ok) throw new Error('sea ' + y); return r.arrayBuffer(); }));
    return Y.years.get(y);
  }
  // one picture of the sea for a month: half-degree squares, coloured by the share not broadcasting
  async function seaImage(j) {
    if (Y.cache.has(j)) return Y.cache.get(j);
    const y = 2017 + Math.floor(j / 12), m = j % 12; const buf = await yearBuf(y); const v = new DataView(buf);
    let o = 48; for (let i = 0; i < m; i++) o += v.getUint32(i * 4, true) * 7; const n = v.getUint32(m * 4, true);
    const K = 4, c = document.createElement('canvas'); c.width = 720 * K; c.height = 320 * K; const g = c.getContext('2d');
    for (let i = 0; i < n; i++, o += 7) {
      const x = v.getUint16(o, true), yy = v.getUint16(o + 2, true), t = v.getUint16(o + 4, true), s = v.getUint8(o + 6);
      if (t < 3) continue;
      const col = shareColour(s / 250), a = Math.min(0.92, 0.3 + Math.log10(t) / 4);
      g.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${a.toFixed(2)})`; g.fillRect(x * K, (319 - yy) * K, K, K);
    }
    const url = c.toDataURL('image/png');
    if (Y.cache.size > 6) Y.cache.delete(Y.cache.keys().next().value);
    Y.cache.set(j, url); return url;
  }
  let token = 0;
  async function show(j) {
    const my = ++token; let url; try { url = await seaImage(j); } catch (e) { console.warn('[years] sea grid', e); return; }
    if (my !== token || Y.layerKey === j) return;
    const old = Y.layer; const at = Math.min(viewer.imageryLayers.length, 2);
    Y.layer = viewer.imageryLayers.addImageryProvider(new C.SingleTileImageryProvider({ url, rectangle: C.Rectangle.fromDegrees(-180, -80, 180, 80), tileWidth: 720 * 4, tileHeight: 320 * 4 }), at);
    Y.layerKey = j; if (old) setTimeout(() => { viewer.imageryLayers.remove(old, true); render(); }, 120); render();
  }
  function hide() { token++; if (Y.layer) viewer.imageryLayers.remove(Y.layer, true); Y.layer = null; Y.layerKey = -1; render(); }

  const series = (u) => (Y.W && Y.W.c[u]) ? { tot: Y.W.c[u][0], unm: Y.W.c[u][1] } : null;
  const world = () => ({ tot: Y.W.global.tot, unm: Y.W.global.unm });

  // the sanction cases against a country that touch 2017 to 2025, with cases in force month by month
  function casesFor(R, u) {
    const out = [], inForce = new Array(Y.n).fill(0);
    for (const c of R.cases) {
      if (c.b > Y0 + Y.n - 1 || (c.e !== null && c.e !== undefined && c.e < Y0)) continue;
      if (!sideUnits(c, 'target').has(u)) continue;
      let any = false;
      for (let j = 0; j < Y.n; j++) if (caseOn(c, Y0 + j) && sideUnits(c, 'target', Y0 + j).has(u)) { inForce[j]++; any = true; }
      if (any) out.push(c);
    }
    return { cases: out, inForce };
  }
  // three months before the month a case began, against the three months after it; the month itself is left out
  function beforeAfter(sr, j) {
    if (!sr || j - 3 < 0 || j + 3 >= Y.n) return null;
    let bt = 0, bu = 0, at = 0, au = 0;
    for (let k = j - 3; k < j; k++) { bt += sr.tot[k]; bu += sr.unm[k]; }
    for (let k = j + 1; k <= j + 3; k++) { at += sr.tot[k]; au += sr.unm[k]; }
    return { bt, bu, at, au, b: pct(bu, bt), a: pct(au, at), thin: bt < 150 || at < 150 };
  }
  const typesOf = (c) => TYPES.filter((t, i) => (c.ty >> i) & 1).map((t) => TYPE_LABEL[t] || t);

  // the chart: share not broadcasting in the country's waters (red), the world's (grey), cases in force (brass)
  function chart(cv, u, cur, R, opts = {}) {
    if (!cv || !Y.W) return; const sr = series(u); const wd = world(); const { cases, inForce } = casesFor(R, u);
    const r = cv.getBoundingClientRect(); const dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = r.width, H = r.height, L = 30, Rr = 26, T = 12, B = H - 18, w = W - L - Rr, X = (j) => L + (j + 0.5) / Y.n * w, Yp = (p) => B - p / 100 * (B - T);
    g.clearRect(0, 0, W, H); g.font = '10px ui-monospace,Menlo,Consolas,monospace'; g.textBaseline = 'middle';
    for (const p of [0, 50, 100]) { g.strokeStyle = 'rgba(194,185,164,.14)'; g.beginPath(); g.moveTo(L, Yp(p) + 0.5); g.lineTo(L + w, Yp(p) + 0.5); g.stroke(); g.fillStyle = '#8f8773'; g.fillText(p + '%', 2, Yp(p)); }
    for (let yr = 0; yr < 9; yr++) { const x = L + yr * 12 / Y.n * w; g.fillStyle = '#5b5345'; g.fillRect(x, B, 1, 4); if (W > 300 || yr % 2 === 0) { g.fillStyle = '#8f8773'; g.textBaseline = 'top'; g.fillText(String(2017 + yr).slice(W > 300 ? 0 : 2), x + 2, B + 4); g.textBaseline = 'middle'; } }
    // cases in force, as a step on its own scale
    const maxF = Math.max(1, ...inForce); g.strokeStyle = 'rgba(201,163,92,.85)'; g.lineWidth = 1.5; g.beginPath();
    inForce.forEach((n, j) => { const x0 = L + j / Y.n * w, x1 = L + (j + 1) / Y.n * w, y = B - n / maxF * (B - T) * 0.92; if (j === 0) g.moveTo(x0, y); else g.lineTo(x0, y); g.lineTo(x1, y); }); g.stroke();
    g.fillStyle = '#c9a35c'; g.textAlign = 'right'; g.fillText(String(maxF), W - 2, B - (B - T) * 0.92); g.fillText('0', W - 2, B); g.textAlign = 'left';
    const line = (s, col, wdt, dash) => { g.strokeStyle = col; g.lineWidth = wdt; g.setLineDash(dash || []); g.beginPath(); let on = false; for (let j = 0; j < Y.n; j++) { const p = pct(s.unm[j], s.tot[j]); if (p === null || s.tot[j] < 20) { on = false; continue; } const x = X(j), y = Yp(p); if (!on) { g.moveTo(x, y); on = true; } else g.lineTo(x, y); } g.stroke(); g.setLineDash([]); };
    line(wd, 'rgba(201,206,212,.55)', 1, [3, 3]);
    if (sr) line(sr, '#e1512f', 2);
    // where a case began
    for (const c of cases) { const j = c.b - Y0; if (j < 0 || j >= Y.n) continue; const x = X(j); g.fillStyle = '#e1512f'; g.beginPath(); g.moveTo(x - 3.5, T - 9); g.lineTo(x + 3.5, T - 9); g.lineTo(x, T - 3); g.closePath(); g.fill(); }
    // the month on screen
    if (cur >= 0) { const x = X(cur); g.strokeStyle = 'rgba(236,228,210,.85)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 0.5, T - 2); g.lineTo(x + 0.5, B); g.stroke(); }
    if (opts.mark !== undefined) { const x = X(opts.mark); g.fillStyle = 'rgba(201,163,92,.18)'; g.fillRect(X(opts.mark - 3) - w / Y.n / 2, T, w / Y.n * 7, B - T); }
    cv._map = (px) => Math.max(0, Math.min(Y.n - 1, Math.floor((px - L) / w * Y.n)));
  }

  return { Y, load, show, hide, series, world, casesFor, beforeAfter, typesOf, chart };
}
