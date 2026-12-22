// Sanctions Watch core: the case record, what is in force on a date, and the country layer drawn onto the globe.
// Used by Sanctions Watch and by the Together build in the Shadow Watch Suite. Everything drawn comes from ./data.

export const Y0 = 1949;
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const TYPES = ['trade', 'arms', 'military', 'financial', 'travel', 'other'];
export const TYPE_LABEL = { trade: 'Trade', arms: 'Arms', military: 'Military assistance', financial: 'Financial', travel: 'Travel', other: 'Other' };
export const OBJ_LABEL = {
  policy_change: 'Change a policy', destab_regime: 'Destabilise a regime', territorial_conflict: 'Territorial conflict',
  prevent_war: 'Prevent a war', terrorism: 'Terrorism', end_war: 'End a war', human_rights: 'Human rights',
  democracy: 'Restore democracy', other: 'Other (mostly crime and corruption)',
};
export const SUCC_LABEL = { success_total: 'Full success', success_part: 'Partial success', nego_settlement: 'Settled by negotiation', failed: 'Lifted without success', ongoing: 'Still in force' };
export const FS_LABEL = { asset_freeze: 'Asset freeze', financial_services: 'Financial services', aid: 'Aid', investment_restrictions: 'Investment restrictions', payment_service_infrastructure: 'Payment systems (e.g. SWIFT)' };
export const TRADE_LABEL = { exp_compl: 'all exports', exp_part: 'some exports', imp_compl: 'all imports', imp_part: 'some imports' };

export const mi = (y, m) => (y - Y0) * 12 + (m - 1);
export const yearOf = (m) => Y0 + Math.floor(m / 12);
export const monOf = (m) => ((m % 12) + 12) % 12;
export const fmtMonth = (m) => `${MONTHS[monOf(m)]} ${yearOf(m)}`;
export const fmtMon = (m) => `${MON[monOf(m)]} ${yearOf(m)}`;

// Era boundaries (first month of the new state of affairs)
const GER_UNITY = mi(1990, 10), VN_UNITY = mi(1976, 7), USSR_END = mi(1991, 12), SFRY_END = mi(1992, 4), CSK_END = mi(1993, 1);
const FRY_END = mi(2006, 6);
const SOVIET = ['RUS', 'UKR', 'BLR', 'EST', 'LVA', 'LTU', 'MDA', 'GEO', 'ARM', 'AZE', 'KAZ', 'UZB', 'TKM', 'KGZ', 'TJK'];
const SFRY = ['SVN', 'HRV', 'BIH', 'SRB', 'MNE', 'MKD', 'KOS'];
const FRY = ['SRB', 'MNE', 'KOS'];

// the state a piece of land belonged to on a date, for naming and selecting
export function eraUnit(u, m) {
  if (m < USSR_END && SOVIET.includes(u)) return 'SVU';
  if (m < SFRY_END && SFRY.includes(u)) return 'YUG';
  if (m >= SFRY_END && m < FRY_END && FRY.includes(u)) return 'FRY';
  if (m < CSK_END && (u === 'CZE' || u === 'SVK')) return 'CSK';
  if (m < VN_UNITY && u === 'VNM') return null; // drawn as North and South
  return u;
}

export async function loadRecord(base) {
  const [rec, geo] = await Promise.all([
    fetch(base + 'data/sanctions.json').then((r) => r.json()),
    fetch(base + 'data/geo.json').then((r) => r.json()),
  ]);
  const sets = rec.sets.map((s) => {
    if (!s.length) return { u: [], lo: [], hi: [] };
    const y0 = Math.min(...s.map((x) => x[1])), y1 = Math.max(...s.map((x) => x[2]));
    return { u: s.map((x) => x[0]), lo: s.map((x) => (x[1] === y0 ? -1e9 : x[1])), hi: s.map((x) => (x[2] === y1 ? 1e9 : x[2])) };
  });
  for (const c of rec.cases) { c.S = sets[c.su]; c.T = sets[c.tu]; }
  // geometry: rings as Float32Array [lon,lat,...] with a bounding box per unit
  const units = {};
  for (const [k, v] of Object.entries(geo)) {
    const u = { k, n: v.n, rings: [], bb: [180, 90, -180, -90], m: v.m || null, pt: v.pt || null };
    for (const r of v.p || []) {
      const a = new Float32Array(r.length * 2);
      r.forEach(([x, y], i) => { a[i * 2] = x; a[i * 2 + 1] = y; u.bb[0] = Math.min(u.bb[0], x); u.bb[1] = Math.min(u.bb[1], y); u.bb[2] = Math.max(u.bb[2], x); u.bb[3] = Math.max(u.bb[3], y); });
      u.rings.push(a);
    }
    if (u.pt) u.bb = [u.pt[0] - 0.6, u.pt[1] - 0.6, u.pt[0] + 0.6, u.pt[1] + 0.6];
    units[k] = u;
  }
  // West Germany before unification: Germany without the five eastern Länder and Berlin
  units.FRG = { k: 'FRG', n: 'Germany (West)', rings: units.DEU.rings, bb: units.DEU.bb, m: null, pt: null, cut: 'DDR' };
  rec.units = units;
  rec.meta.lastM = rec.meta.last;
  return rec;
}

// which pieces of land are drawn on a date, each with the unit whose count it shows
export function drawList(R, m) {
  const out = [];
  for (const u of Object.values(R.units)) {
    if (u.m || !u.k || u.k === 'FRG') continue;
    if (u.k === 'DDR' || u.k === 'VNN' || u.k === 'VNS') continue;
    if (u.k === 'DEU' && m < GER_UNITY) continue;
    if (u.k === 'VNM' && m < VN_UNITY) continue;
    out.push(u);
  }
  if (m < GER_UNITY) out.push(R.units.FRG, R.units.DDR);
  if (m < VN_UNITY) out.push(R.units.VNN, R.units.VNS);
  return out;
}

const FRG_LABEL = 'DEU';
export function caseOn(c, m) { return c.b <= m && (c.e === null || c.e === undefined || m <= c.e); }

export function passes(c, F) {
  if (F.types && F.types.size < TYPES.length) { let any = false; for (let i = 0; i < 6; i++) if ((c.ty >> i) & 1 && F.types.has(TYPES[i])) { any = true; break; } if (!any) return false; }
  if (F.obj && F.obj !== 'all' && !c.ob.includes(F.obj)) return false;
  if (F.fs && F.fs !== 'all' && !(c.fs && c.fs.includes(F.fs))) return false;
  if (F.sender && F.sender !== 'all' && c.s !== F.sender) return false;
  if (F.target && F.target !== 'all' && c.t !== F.target) return false;
  return true;
}

// counts per unit code for cases in force on month m
export function countsOn(R, m, F, mode = 'target') {
  const y = Math.min(yearOf(m), 2025);
  const counts = new Map(); const cases = [];
  for (const c of R.cases) {
    if (!caseOn(c, m) || !passes(c, F)) continue;
    cases.push(c);
    const set = mode === 'sender' ? c.S : c.T;
    for (let i = 0; i < set.u.length; i++) {
      if (y < set.lo[i] || y > set.hi[i]) continue;
      const k = set.u[i];
      counts.set(k, (counts.get(k) || 0) + 1);
    }
  }
  // a dissolved state's count lights each part of its territory
  for (const [k, n] of [...counts]) {
    const u = R.units[k];
    if (u && u.m) for (const p of u.m) counts.set('@' + p, (counts.get('@' + p) || 0) + n);
  }
  return { counts, cases };
}

// the states a case touches on one side on month m (or when it began), one entry per state
export function sideUnits(c, side, m) {
  const set = side === 'sender' ? c.S : c.T; const at = m === undefined ? c.b : m; const y = Math.min(yearOf(at), 2025);
  const out = new Set();
  for (let i = 0; i < set.u.length; i++) {
    if (m !== undefined && (y < set.lo[i] || y > set.hi[i])) continue;
    const e = eraUnit(set.u[i], at); out.add(e === null ? set.u[i] : e);
  }
  return out;
}

// the count shown on a piece of land, and the unit it belongs to on that date
export function shownFor(R, u, m, counts) {
  const k = u.k === 'FRG' ? FRG_LABEL : u.k;
  const own = counts.get(k) || 0, via = counts.get('@' + k) || 0;
  const era = eraUnit(k, m);
  return { n: own + via, unit: era === null ? k : era };
}

export function unitName(R, k, m) {
  if (k === 'DEU' && m !== undefined && m < GER_UNITY) return 'Germany (West)';
  if (k === 'VNM' && m !== undefined && m < VN_UNITY) return 'South Vietnam';
  const u = R.units[k]; return u ? u.n : k;
}

// ---------- point in polygon, for hover and click ----------
function inRing(a, x, y) {
  let ins = false;
  for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) {
    const xi = a[i], yi = a[i + 1], xj = a[j], yj = a[j + 1];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}
export function unitAt(R, lon, lat, m) {
  const list = drawList(R, m);
  let hit = null;
  for (const u of list) {
    const b = u.bb; if (lon < b[0] || lon > b[2] || lat < b[1] || lat > b[3]) continue;
    if (u.pt) { hit = hit || u; continue; }
    if (u.cut) { const d = R.units[u.cut]; if (d.rings.some((r) => inRing(r, lon, lat))) continue; }
    if (u.rings.some((r) => inRing(r, lon, lat))) { if (u.k === 'DDR' || u.k === 'VNN' || u.k === 'VNS') return u; hit = u; }
  }
  return hit;
}

// ---------- the country layer, drawn tile by tile ----------
export function makeLayerProvider(C, R, state) {
  // state: { m, counts, mode, sel, palette }
  const tilingScheme = new C.GeographicTilingScheme();
  const list = drawList(R, state.m);
  const TILE = 256;
  return {
    tilingScheme, tileWidth: TILE, tileHeight: TILE, minimumLevel: 0, maximumLevel: 8,
    rectangle: tilingScheme.rectangle, tileDiscardPolicy: undefined, errorEvent: new C.Event(), credit: undefined,
    proxy: undefined, hasAlphaChannel: true, ready: true, readyPromise: Promise.resolve(true),
    getTileCredits() { return []; },
    pickFeatures() { return undefined; },
    requestImage(x, y, level) {
      const r = tilingScheme.tileXYToRectangle(x, y, level);
      const w = C.Math.toDegrees(r.west), e = C.Math.toDegrees(r.east), s = C.Math.toDegrees(r.south), n = C.Math.toDegrees(r.north);
      const cv = document.createElement('canvas'); cv.width = TILE; cv.height = TILE;
      const g = cv.getContext('2d');
      const sx = TILE / (e - w), sy = TILE / (n - s);
      const pad = 0.5 / sx;
      const path = (u) => {
        g.beginPath();
        for (const a of u.rings) {
          g.moveTo((a[0] - w) * sx, (n - a[1]) * sy);
          for (let i = 2; i < a.length; i += 2) g.lineTo((a[i] - w) * sx, (n - a[i + 1]) * sy);
          g.closePath();
        }
      };
      const lw = Math.max(0.5, Math.min(1.6, 0.4 + level * 0.18));
      for (const u of list) {
        const b = u.bb; if (b[2] < w - pad || b[0] > e + pad || b[3] < s - pad || b[1] > n + pad) continue;
        const sh = shownFor(R, u, state.m, state.counts);
        const sel = state.sel && sh.unit === state.sel;
        if (u.pt) {
          if (!sh.n && !sel) continue;
          const px = (u.pt[0] - w) * sx, py = (n - u.pt[1]) * sy;
          g.beginPath(); g.arc(px, py, Math.max(3, 2 + level), 0, 7);
          g.fillStyle = sh.n ? state.palette(sh.n) : 'rgba(0,0,0,0)'; g.fill();
          g.lineWidth = sel ? 2 : 0.8; g.strokeStyle = sel ? '#c9a35c' : 'rgba(201,206,212,.6)'; g.stroke();
          continue;
        }
        if (u.cut) { g.save(); path(R.units[u.cut]); g.rect(0, 0, TILE, TILE); g.clip('evenodd'); }
        path(u);
        g.fillStyle = sh.n ? state.palette(sh.n) : (state.zero || 'rgba(20,18,15,.62)'); g.fill('evenodd');
        g.lineWidth = lw; g.strokeStyle = state.border || 'rgba(201,206,212,.34)'; g.stroke();
        if (u.cut) g.restore();
      }
      if (state.sel) {
        for (const u of list) {
          const sh = eraUnit(u.k === 'FRG' ? 'DEU' : u.k, state.m);
          if ((sh === null ? u.k : sh) !== state.sel || u.pt) continue;
          const b = u.bb; if (b[2] < w || b[0] > e || b[3] < s || b[1] > n) continue;
          if (u.cut) { g.save(); path(R.units[u.cut]); g.rect(0, 0, TILE, TILE); g.clip('evenodd'); }
          path(u); g.lineWidth = lw + 1.4; g.strokeStyle = '#e6c27a'; g.stroke();
          if (u.cut) g.restore();
        }
      }
      return Promise.resolve(cv);
    },
  };
}

// centre of a unit's largest ring, for arcs
export function centreOf(R, k) {
  const u = R.units[k]; if (!u) return null;
  if (u.pt) return u.pt;
  const parts = u.m ? u.m.map((p) => R.units[p]).filter(Boolean) : [u];
  let best = null, area = -1;
  for (const p of parts) for (const a of p.rings) {
    let A = 0, cx = 0, cy = 0;
    for (let i = 0, j = a.length - 2; i < a.length; j = i, i += 2) { const f = a[j] * a[i + 1] - a[i] * a[j + 1]; A += f; cx += (a[j] + a[i]) * f; cy += (a[j + 1] + a[i + 1]) * f; }
    if (Math.abs(A) > area && A) { area = Math.abs(A); best = [cx / (3 * A), cy / (3 * A)]; }
  }
  return best;
}
