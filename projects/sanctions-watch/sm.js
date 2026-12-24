// Sanctions Watch: the Global Sanctions Data Base read on a globe, month by month.
// Every shaded country and every listed case comes from ./data, derived from GSDB-R5 and GSDB-FS. Nothing is generated.
import {
  loadRecord, countsOn, caseOn, passes, sideUnits, makeLayerProvider, unitAt, shownFor, unitName, eraUnit, centreOf,
  TYPES, TYPE_LABEL, OBJ_LABEL, SUCC_LABEL, FS_LABEL, TRADE_LABEL, MON, MONTHS, Y0, mi, yearOf, monOf, fmtMonth, fmtMon,
} from './core.mjs';
import { readHandOff, applyView, wireBuildLinks, handOffNote } from '../shadow-watch/hand-off.mjs';

const C = window.Cesium;
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nf = (n) => Number(n).toLocaleString('en-GB');
const narrow = () => window.matchMedia('(max-width:860px)').matches;
const COL = { dark: '#e1512f', brass: '#c9a35c', plat: '#c9ced4', ais: '#f0c93a' };
const cc = (hex, a = 1) => C.Color.fromCssColorString(hex).withAlpha(a);

// colour steps for the count of cases in force
const STEPS = [1, 2, 3, 5, 8, 13, 21];
const RAMP = {
  target: ['#5c2219', '#7a2a1c', '#9b331f', '#bd3f22', '#dc5a2f', '#f0814f', '#ffb08a'],
  sender: ['#3d3220', '#5a4826', '#7a612d', '#9c7c36', '#bf9a48', '#dcb965', '#f4dc97'],
};
const stepOf = (n) => { let i = 0; while (i < STEPS.length - 1 && n >= STEPS[i + 1]) i++; return i; };
const palette = (mode) => (n) => RAMP[mode][stepOf(n)] + 'd0';

const S = {
  R: null, m: 0, last: 0, mode: 'target', speed: 3, playing: false, timer: null, panel: 'now',
  F: { types: new Set(TYPES), obj: 'all', fs: 'all', sender: 'all' },
  sel: null, open: null, arcs: true, caseScope: 'now', cq: '', counts: new Map(), cases: [], series: null,
};
window.__sm = { S };

// ---------- globe ----------
C.Ion.defaultAccessToken = undefined;
const viewer = new C.Viewer('globe', {
  baseLayer: false, baseLayerPicker: false, geocoder: false, timeline: false, animation: false, homeButton: false,
  sceneModePicker: false, navigationHelpButton: false, fullscreenButton: false, infoBox: false, selectionIndicator: false,
  requestRenderMode: true, maximumRenderTimeChange: Infinity, contextOptions: { webgl: { alpha: false, preserveDrawingBuffer: true } },
});
const scene = viewer.scene;
window.__sm.viewer = viewer;
viewer.useBrowserRecommendedResolution = false;
viewer.resolutionScale = Math.min(window.devicePixelRatio || 1, 1.5);
scene.globe.baseColor = cc('#0b1620');
scene.globe.showGroundAtmosphere = true;
scene.screenSpaceCameraController.minimumZoomDistance = 2e5;
scene.screenSpaceCameraController.maximumZoomDistance = 2.6e7;
viewer.cesiumWidget.screenSpaceEventHandler.removeInputAction(C.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
const render = () => scene.requestRender();

async function initImagery() {
  try {
    const ne = await C.TileMapServiceImageryProvider.fromUrl(C.buildModuleUrl('Assets/Textures/NaturalEarthII'));
    const l = viewer.imageryLayers.addImageryProvider(ne, 0);
    l.brightness = 0.5; l.saturation = 0.35; l.contrast = 1.1;
  } catch (e) { console.warn('[sm] base imagery', e); }
  render();
}

// the country layer is rebuilt when the date, filters or selection change; the old one goes once the new tiles are in
let layers = [];
let pending = false;
function paint() {
  if (pending) return; pending = true;
  requestAnimationFrame(() => {
    pending = false;
    const prov = makeLayerProvider(C, S.R, { m: S.m, counts: S.counts, mode: S.mode, sel: S.sel, palette: palette(S.mode) });
    const l = viewer.imageryLayers.addImageryProvider(prov);
    layers.push(l);
    if (layers.length > 2) layers.splice(0, layers.length - 2).forEach((o) => viewer.imageryLayers.remove(o, true));
    render();
  });
}
scene.globe.tileLoadProgressEvent.addEventListener((q) => {
  if (q === 0 && layers.length > 1) { const old = layers.splice(0, layers.length - 1); old.forEach((l) => viewer.imageryLayers.remove(l, true)); render(); }
});

// ---------- the record on a date ----------
function compute() {
  const { counts, cases } = countsOn(S.R, S.m, S.F, S.mode);
  S.counts = counts; S.cases = cases;
}
function series() {
  // cases in force each month under the current filters
  const n = S.last + 1; const d = new Int32Array(n + 1);
  for (const c of S.R.cases) { if (!passes(c, S.F)) continue; const a = Math.max(0, c.b); const b = c.e === null ? S.last : Math.min(S.last, c.e); if (b < a) continue; d[a]++; d[b + 1]--; }
  const s = new Int32Array(n); let v = 0, max = 1; for (let i = 0; i < n; i++) { v += d[i]; s[i] = v; if (v > max) max = v; }
  S.series = { s, max };
}
function setMonth(m, quiet) {
  S.m = Math.max(0, Math.min(S.last, Math.round(m)));
  compute(); paint(); drawTimeline(); header(); drawArcs();
  if (!quiet || S.panel === 'now' || S.panel === 'country' || S.panel === 'cases') renderPanel();
}
function refilter() { series(); setMonth(S.m); fltNote(); }

function header() {
  $('#nowDate').textContent = fmtMonth(S.m);
  const units = new Set(); for (const c of S.cases) sideUnits(c, S.mode, S.m).forEach((u) => units.add(u));
  $('#nowSub').textContent = `${nf(S.cases.length)} cases in force · ${nf(units.size)} ${S.mode === 'sender' ? 'imposing' : 'under sanctions'}`;
}
function legend() {
  const r = RAMP[S.mode].map((c) => `<i style="background:${c}"></i>`).join('');
  $('#legend').innerHTML = `<span>${S.mode === 'sender' ? 'Cases a country is part of imposing' : 'Cases in force against a country'}</span>
    <span class="num">1</span><span class="ramp">${r}</span><span class="num">21+</span>
    <span><i class="k" style="background:none;border:1.5px solid #e6c27a"></i>selected</span>
    <span><i class="k inf"></i>lines: the other side of each case in force (point at one for its cases)</span>`;
}

// ---------- timeline ----------
const tl = $('#tl');
function drawTimeline() {
  if (!S.series) return;
  const r = tl.getBoundingClientRect(); const dpr = window.devicePixelRatio || 1;
  if (tl.width !== Math.round(r.width * dpr) || tl.height !== Math.round(r.height * dpr)) { tl.width = Math.round(r.width * dpr); tl.height = Math.round(r.height * dpr); }
  const g = tl.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, top = 6, base = H - 15; const N = S.last + 1;
  g.clearRect(0, 0, W, H);
  const { s, max } = S.series;
  g.beginPath(); g.moveTo(0, base);
  for (let i = 0; i < N; i++) g.lineTo(i / (N - 1) * W, base - s[i] / max * (base - top));
  g.lineTo(W, base); g.closePath();
  g.fillStyle = S.mode === 'sender' ? 'rgba(201,163,92,.5)' : 'rgba(225,81,47,.55)'; g.fill();
  g.strokeStyle = S.mode === 'sender' ? COL.brass : COL.dark; g.lineWidth = 1; g.stroke();
  g.strokeStyle = '#3a342a'; g.beginPath(); g.moveTo(0, base + 0.5); g.lineTo(W, base + 0.5); g.stroke();
  g.font = '10px ui-monospace,Menlo,Consolas,monospace'; g.textBaseline = 'top';
  const yrs = yearOf(S.last) - Y0 + 1; const every = [5, 10, 20].find((e) => yrs / e * 40 < W) || 25;
  for (let y = Math.ceil(Y0 / every) * every; y <= yearOf(S.last); y += every) {
    const x = mi(y, 1) / (N - 1) * W; g.fillStyle = '#5b5345'; g.fillRect(x, base, 1, 4); g.fillStyle = '#8f8773';
    g.fillText(String(y), Math.min(x + 3, W - 30), base + 4);
  }
  const x1 = S.m / (N - 1) * W;
  g.strokeStyle = COL.brass; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, 0); g.lineTo(x1, base); g.stroke();
  g.fillStyle = COL.brass; g.beginPath(); g.arc(x1, base, 4.5, 0, 7); g.fill();
  g.fillStyle = '#ece4d2'; g.font = '10.5px ui-monospace,Menlo,Consolas,monospace'; g.textBaseline = 'top';
  const lab = `${nf(s[S.m])}`; g.fillText(lab, Math.min(x1 + 6, W - g.measureText(lab).width - 2), 2);
}
let dragging = false;
const tlAt = (ev) => { const r = tl.getBoundingClientRect(); return (ev.clientX - r.left) / r.width * S.last; };
tl.addEventListener('pointerdown', (e) => { dragging = true; tl.setPointerCapture(e.pointerId); stop(); setMonth(tlAt(e), true); });
tl.addEventListener('pointermove', (e) => { if (dragging) setMonth(tlAt(e), true); });
const endDrag = () => { if (dragging) { dragging = false; renderPanel(); } };
tl.addEventListener('pointerup', endDrag); tl.addEventListener('pointercancel', endDrag);

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z" fill="currentColor"/></svg>';
const PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>';
function stop() { S.playing = false; clearInterval(S.timer); $('#play').classList.remove('on'); $('#play').innerHTML = PLAY; $('#play').setAttribute('aria-label', 'Play through the years'); }
function play() {
  if (S.m >= S.last) S.m = 0;
  S.playing = true; $('#play').classList.add('on'); $('#play').innerHTML = PAUSE; $('#play').setAttribute('aria-label', 'Pause');
  S.timer = setInterval(() => { if (S.m >= S.last) { stop(); renderPanel(); return; } setMonth(S.m + S.speed, true); }, S.speed >= 12 ? 650 : 330);
}
$('#play').addEventListener('click', () => (S.playing ? (stop(), renderPanel()) : play()));
$('#speed').addEventListener('change', (e) => { S.speed = +e.target.value; if (S.playing) { stop(); play(); } });
$('#prevM').addEventListener('click', () => { stop(); setMonth(S.m - 1); });
$('#nextM').addEventListener('click', () => { stop(); setMonth(S.m + 1); });
$('#mode').addEventListener('change', (e) => setMode(e.target.value));
function setMode(v) { S.mode = v; $('#mode').value = v; legend(); refilter(); }
window.addEventListener('resize', () => { drawTimeline(); render(); });
document.addEventListener('keydown', (e) => {
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === ' ') { e.preventDefault(); $('#play').click(); }
  if (e.key === 'ArrowRight') { stop(); setMonth(S.m + (e.shiftKey ? 12 : 1)); }
  if (e.key === 'ArrowLeft') { stop(); setMonth(S.m - (e.shiftKey ? 12 : 1)); }
  if (e.key === 'Escape') { $('#about').hidden = true; if (S.sel) select(null); }
});

// ---------- pointing at the globe ----------
const handler = new C.ScreenSpaceEventHandler(scene.canvas);
const lonLatAt = (pos) => { const p = viewer.camera.pickEllipsoid(pos, scene.globe.ellipsoid); if (!p) return null; const c = C.Cartographic.fromCartesian(p); return [C.Math.toDegrees(c.longitude), C.Math.toDegrees(c.latitude)]; };
const tip = $('#tip');
// the line under the pointer, if any: the cases it stands for
function arcAt(pos) { if (!arcEnts.length) return null; const hit = scene.pick(pos, 6, 6); return hit && hit.id && hit.id.swArc ? hit.id.swArc : null; }
function arcTip(a) {
  const me = unitName(S.R, S.sel, S.m), them = unitName(S.R, a.k, S.m);
  const head = a.side === 'target' ? `${esc(them)} against ${esc(me)}` : `${esc(me)} against ${esc(them)}`;
  const on = a.cases.filter((c) => caseOn(c, S.m)), list = (on.length ? on : a.cases).slice().sort((x, y) => y.b - x.b);
  const line = (c) => `<li><span>${esc(when(c))}</span> ${esc(TYPES.filter((t, i) => (c.ty >> i) & 1).map((t) => TYPE_LABEL[t]).join(', ') || 'Measures not recorded')}${c.ob.length ? ` · <i>${esc(c.ob.map((o) => OBJ_LABEL[o] || o).join('; '))}</i>` : ''}</li>`;
  return `<b>${head}</b>${nf(on.length)} ${on.length === 1 ? 'case' : 'cases'} in force in ${esc(fmtMonth(S.m))}${a.cases.length > on.length ? `, ${nf(a.cases.length - on.length)} more in the cases shown` : ''}
    <ul class="arcl">${list.slice(0, 4).map(line).join('')}</ul>${list.length > 4 ? `<span class="more">and ${nf(list.length - 4)} more. Click the line to list them all.</span>` : '<span class="more">Click the line to list them.</span>'}`;
}
handler.setInputAction((mv) => {
  if (narrow()) return;
  const arc = arcAt(mv.endPosition);
  if (arc) {
    tip.innerHTML = arcTip(arc); tip.classList.add('wide'); const r = scene.canvas.getBoundingClientRect();
    tip.style.left = Math.min(mv.endPosition.x + 14, r.width - 340) + 'px'; tip.style.top = Math.min(mv.endPosition.y + 14, r.height - 200) + 'px'; tip.hidden = false; scene.canvas.style.cursor = 'pointer'; return;
  }
  tip.classList.remove('wide');
  const ll = lonLatAt(mv.endPosition); const u = ll && unitAt(S.R, ll[0], ll[1], S.m);
  if (!u) { tip.hidden = true; scene.canvas.style.cursor = ''; return; }
  const sh = shownFor(S.R, u, S.m, S.counts); const name = unitName(S.R, sh.unit, S.m);
  tip.innerHTML = `<b>${esc(name)}</b>${sh.n ? `${nf(sh.n)} ${sh.n === 1 ? 'case' : 'cases'} ${S.mode === 'sender' ? 'it is part of imposing' : 'in force against it'}` : (S.mode === 'sender' ? 'Imposing none on this date' : 'None in force on this date')}`;
  const r = scene.canvas.getBoundingClientRect();
  tip.style.left = Math.min(mv.endPosition.x + 14, r.width - 240) + 'px'; tip.style.top = (mv.endPosition.y + 14) + 'px'; tip.hidden = false;
  scene.canvas.style.cursor = 'pointer';
}, C.ScreenSpaceEventType.MOUSE_MOVE);
handler.setInputAction((ev) => {
  const arc = arcAt(ev.position);
  if (arc) { S.pair = { me: S.sel, ...arc }; S.cq = ''; tip.hidden = true; setPanel('cases'); return; }
  const ll = lonLatAt(ev.position); const u = ll && unitAt(S.R, ll[0], ll[1], S.m);
  if (!u) { select(null); return; }
  const sh = shownFor(S.R, u, S.m, S.counts); select(sh.unit);
}, C.ScreenSpaceEventType.LEFT_CLICK);

function select(k, fly) {
  S.sel = k; S.open = null; paint(); drawArcs();
  if (k) { setPanel('country'); if (fly) flyTo(k); } else renderPanel();
}
function flyTo(k) {
  const c = centreOf(S.R, k); if (!c) return;
  viewer.camera.flyTo({ destination: C.Cartesian3.fromDegrees(c[0], c[1] - 8, 9.5e6), orientation: { pitch: C.Math.toRadians(-75) }, duration: 1.4 });
}

// ---------- lines from the selected country to the other side of each case ----------
let arcEnts = [];
function arcPositions(a, b) {
  const g = new C.EllipsoidGeodesic(C.Cartographic.fromDegrees(a[0], a[1]), C.Cartographic.fromDegrees(b[0], b[1]));
  const d = g.surfaceDistance; const peak = Math.min(7e5, 0.07 * d); const out = [];
  for (let i = 0; i <= 48; i++) { const f = i / 48; const p = g.interpolateUsingFraction(f); out.push(C.Cartesian3.fromRadians(p.longitude, p.latitude, Math.sin(Math.PI * f) * peak + 2e4)); }
  return out;
}
function involved(c, k, side, m) { return sideUnits(c, side, caseOn(c, S.m) ? S.m : undefined).has(k); }
function drawArcs() {
  arcEnts.forEach((e) => viewer.entities.remove(e)); arcEnts = [];
  if (!S.sel || !S.arcs) { render(); return; }
  const me = centreOf(S.R, S.sel); if (!me) { render(); return; }
  const seen = new Map();
  const side0 = S.mode === 'sender' ? 'sender' : 'target';
  for (const c of S.cases) {
    for (const side of [side0]) {
      if (!involved(c, S.sel, side)) continue;
      const other = sideUnits(c, side === 'target' ? 'sender' : 'target', S.m);
      if (other.size > 8) continue; // bodies with many members are listed, not drawn
      for (const k of other) { if (k === S.sel) continue; const key = k + side; const was = seen.get(key); seen.set(key, { k, side, n: (was?.n || 0) + 1, cases: [...(was?.cases || []), c] }); }
    }
  }
  for (const { k, side, n, cases } of [...seen.values()].sort((x, y) => y.n - x.n).slice(0, 60)) {
    const p = centreOf(S.R, k); if (!p) continue;
    const col = side === 'target' ? COL.dark : COL.brass;
    arcEnts.push(viewer.entities.add({ swArc: { k, side, cases }, polyline: { positions: arcPositions(p, me), width: Math.min(4.5, 1.4 + n * 0.5), arcType: C.ArcType.NONE, material: new C.PolylineGlowMaterialProperty({ glowPower: 0.18, color: cc(col, 0.85) }) } }));
  }
  render();
}
$('#arcBtn').addEventListener('click', () => { S.arcs = !S.arcs; $('#arcBtn').classList.toggle('on', S.arcs); drawArcs(); });

// ---------- zoom and home ----------
const camH = () => scene.globe.ellipsoid.cartesianToCartographic(viewer.camera.positionWC).height;
const ZMIN = 4e5, ZMAX = 2.6e7;
const zFromH = (h) => Math.round(1000 * (Math.log(ZMAX) - Math.log(Math.max(ZMIN, Math.min(ZMAX, h)))) / (Math.log(ZMAX) - Math.log(ZMIN)));
const hFromZ = (z) => Math.exp(Math.log(ZMAX) - z / 1000 * (Math.log(ZMAX) - Math.log(ZMIN)));
function zoomTo(h) { const d = camH() - h; if (Math.abs(d) < 1) return; if (d > 0) viewer.camera.zoomIn(d); else viewer.camera.zoomOut(-d); render(); }
$('#zoom').addEventListener('input', (e) => zoomTo(hFromZ(+e.target.value)));
$('#zoomIn').addEventListener('click', () => zoomTo(camH() / 1.8));
$('#zoomOut').addEventListener('click', () => zoomTo(camH() * 1.8));
viewer.camera.changed.addEventListener(() => { $('#zoom').value = zFromH(camH()); });
viewer.camera.percentageChanged = 0.02;
function home() { viewer.camera.flyTo({ destination: C.Cartesian3.fromDegrees(30, 20, 2.1e7), duration: 1.2 }); }
$('#homeBtn').addEventListener('click', home);

// ---------- panels ----------
function setPanel(p) {
  S.panel = p; [...document.querySelectorAll('.rail button')].forEach((b) => b.classList.toggle('on', b.dataset.p === p));
  if (narrow()) $('#app').classList.add('open');
  renderPanel();
}
document.querySelectorAll('.rail button').forEach((b) => b.addEventListener('click', () => {
  if (narrow() && S.panel === b.dataset.p && $('#app').classList.contains('open')) { $('#app').classList.remove('open'); return; }
  setPanel(b.dataset.p);
}));
$('#grab').addEventListener('click', () => $('#app').classList.toggle('open'));

const tags = (c) => TYPES.map((t, i) => ((c.ty >> i) & 1 ? `<span class="tag t-${t}">${esc(TYPE_LABEL[t])}</span>` : '')).join('');
const when = (c) => {
  const a = c.bm === 0 ? `${yearOf(c.b)}` : fmtMon(c.b);
  if (c.e === null) return `${a} to now`;
  const b = c.em === 0 ? `${yearOf(c.e)}` : fmtMon(c.e);
  return a === b ? a : `${a} to ${b}`;
};
const senderName = (c) => c.s.length > 48 ? c.s.split(',').slice(0, 3).join(',') + ` and ${c.s.split(',').length - 3} more` : c.s;
function caseItem(c) {
  const open = S.open === c.id;
  const det = open ? `<div class="det"><dl>
    <dt>Imposed by</dt><dd>${esc(c.s)}${c.sm ? ' <span class="sub">(jointly)</span>' : ''}</dd>
    <dt>Against</dt><dd>${esc(c.t)}${c.tl ? ` <span class="sub">(recorded as ${esc(c.tl)})</span>` : ''}</dd>
    <dt>From</dt><dd>${c.bm === 0 ? `${yearOf(c.b)} <span class="sub">(month not recorded)</span>` : fmtMonth(c.b)}</dd>
    <dt>To</dt><dd>${c.e === null ? 'Still in force at the end of 2025' : c.em === 0 ? `${yearOf(c.e)} <span class="sub">(month not recorded)</span>` : fmtMonth(c.e)}</dd>
    <dt>Measures</dt><dd>${tags(c)}${c.dt ? `<br><span class="sub">Trade: ${c.dt.map((x) => esc(TRADE_LABEL[x] || x)).join(', ')}</span>` : ''}${c.fs ? `<br><span class="sub">Financial: ${c.fs.map((x) => esc(FS_LABEL[x] || x)).join(', ')}</span>` : ''}</dd>
    <dt>Purpose</dt><dd>${c.ob.map((o) => esc(OBJ_LABEL[o] || o)).join('; ') || '—'}</dd>
    <dt>Outcome</dt><dd>${c.su.map((o) => esc(SUCC_LABEL[o] || o)).join('; ') || '—'}</dd>
    <dt>Case</dt><dd><span class="sub">GSDB case ${c.id}</span></dd></dl></div>` : '';
  return `<li class="${open ? 'open' : ''}"><div class="hd" data-a="open" data-id="${c.id}"><b>${esc(senderName(c))} <span class="sub">against</span> ${esc(c.t)}</b><time>${esc(when(c))}</time></div>
    <div class="ln2">${tags(c)}${c.ob.length ? ' ' + c.ob.map((o) => esc(OBJ_LABEL[o] || o)).join('; ') : ''}</div>${det}</li>`;
}
function rankHtml(rows, kind) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return `<ol class="rank ${kind === 'sender' ? 'snd' : ''}">${rows.map(([k, n, label]) => `<li data-a="${kind === 'sender' ? 'fsender' : 'pick'}" data-k="${esc(k)}"><span>${esc(label)}</span><span class="bw"><u style="width:${Math.max(4, n / max * 100)}%"></u></span><i>${nf(n)}</i></li>`).join('')}</ol>`;
}

function pNow() {
  const tg = new Map(), sd = new Map(); let nonState = 0, began = 0, ended = 0;
  const y = yearOf(S.m);
  for (const c of S.R.cases) { if (!passes(c, S.F)) continue; if (yearOf(c.b) === y) began++; if (c.e !== null && yearOf(c.e) === y) ended++; }
  for (const c of S.cases) {
    if (!c.T.u.length) nonState++;
    for (const k of sideUnits(c, 'target', S.m)) tg.set(k, (tg.get(k) || 0) + 1);
    sd.set(c.s, (sd.get(c.s) || 0) + 1);
  }
  const tRows = [...tg].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, n]) => [k, n, unitName(S.R, k, S.m)]);
  const sRows = [...sd].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, n]) => [k, n, k.length > 40 ? senderName({ s: k }) : k]);
  return `<div class="eyebrow">On this date</div><h2>${esc(fmtMonth(S.m))}</h2>
  ${S.m >= S.last ? '<p class="sub">The last month in the record. Cases still in force then stay shown as in force after it.</p>' : ''}
  <div class="facts">
    <div class="fact d"><b>${nf(S.cases.length)}</b><span>cases in force</span></div>
    <div class="fact"><b>${nf(tg.size)}</b><span>countries under sanctions</span></div>
    <div class="fact"><b>${nf(began)}</b><span>cases begun in ${y}</span></div>
    <div class="fact"><b>${nf(ended)}</b><span>cases ended in ${y}</span></div>
  </div>
  <h3>Most sanctioned on this date</h3><p class="sub">Cases in force against each country. Select one to see them.</p>${rankHtml(tRows, 'target')}
  ${nonState ? `<p class="sub">Also in force: ${nf(nonState)} ${nonState === 1 ? 'case' : 'cases'} against groups rather than states (Al-Qaeda, the Taliban, ISIL). They have no shape on the map.</p>` : ''}
  <h3>Most active senders</h3><p class="sub">By the sender as recorded, so the EU and the UN count once per case. Select one to show only its cases.</p>${rankHtml(sRows, 'sender')}`;
}

function countrySeries(k, side) {
  const n = S.last + 1; const d = new Int32Array(n + 1);
  for (const c of S.R.cases) { if (!passes(c, S.F) || !involved(c, k, side)) continue; const a = c.b, b = c.e === null ? S.last : Math.min(S.last, c.e); d[a]++; d[b + 1]--; }
  const s = new Int32Array(n); let v = 0; for (let i = 0; i < n; i++) { v += d[i]; s[i] = v; } return s;
}
function pCountry() {
  if (!S.sel) return `<div class="eyebrow">Country</div><h2>Select a country</h2><p>Click a country on the globe, or one of the names under On this date, to see every case in force against it and every case it took part in imposing.</p>`;
  const k = S.sel; const name = unitName(S.R, k, S.m);
  const all = S.R.cases.filter((c) => passes(c, S.F) && (involved(c, k, 'target') || involved(c, k, 'sender')));
  const now = S.cases.filter((c) => involved(c, k, 'target') || involved(c, k, 'sender'));
  const asT = (S.caseScope === 'now' ? now : all).filter((c) => involved(c, k, 'target')).sort((a, b) => b.b - a.b);
  const asS = (S.caseScope === 'now' ? now : all).filter((c) => involved(c, k, 'sender')).sort((a, b) => b.b - a.b);
  const tNow = now.filter((c) => involved(c, k, 'target')).length, sNow = now.filter((c) => involved(c, k, 'sender')).length;
  return `<div class="eyebrow">Country · ${esc(fmtMonth(S.m))}</div><h2>${esc(name)}</h2>
  <div class="facts">
    <div class="fact d"><b>${nf(tNow)}</b><span>cases in force against it</span></div>
    <div class="fact"><b>${nf(sNow)}</b><span>cases it is part of imposing</span></div>
  </div>
  <canvas class="spark" id="spark" aria-label="Cases over time: click to go to a year"></canvas>
  <p class="sub">Red: cases in force against ${esc(name)}. Brass: cases it was part of imposing. Click to move to that year.</p>
  <div class="row"><span class="seg"><button data-a="scope" data-v="now" class="${S.caseScope === 'now' ? 'on' : ''}">In force on this date</button><button data-a="scope" data-v="all" class="${S.caseScope === 'all' ? 'on' : ''}">Every case</button></span></div>
  <h3>Against ${esc(name)} <span class="sub">(${nf(asT.length)})</span></h3>${asT.length ? `<ul class="clist">${asT.map(caseItem).join('')}</ul>` : '<p class="sub">None.</p>'}
  <h3>Imposed with ${esc(name)} as a sender <span class="sub">(${nf(asS.length)})</span></h3>${asS.length ? `<ul class="clist">${asS.slice(0, 120).map(caseItem).join('')}</ul>${asS.length > 120 ? `<p class="sub">Showing the 120 most recent.</p>` : ''}` : '<p class="sub">None.</p>'}
  <div class="row"><button class="btn" data-a="clearsel">Clear selection</button></div>`;
}
function drawSpark() {
  const cv = $('#spark'); if (!cv || !S.sel) return;
  const r = cv.getBoundingClientRect(); const dpr = window.devicePixelRatio || 1; cv.width = r.width * dpr; cv.height = r.height * dpr;
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, base = H - 2; const a = countrySeries(S.sel, 'target'), b = countrySeries(S.sel, 'sender');
  const max = Math.max(1, ...a, ...b); const N = a.length;
  for (const [s, col] of [[b, 'rgba(201,163,92,.55)'], [a, 'rgba(225,81,47,.7)']]) {
    g.beginPath(); g.moveTo(0, base); for (let i = 0; i < N; i++) g.lineTo(i / (N - 1) * W, base - s[i] / max * (H - 6)); g.lineTo(W, base); g.closePath(); g.fillStyle = col; g.fill();
  }
  const x = S.m / (N - 1) * W; g.fillStyle = COL.brass; g.fillRect(x - 1, 0, 2, H);
}

function pCases() {
  const q = S.cq.trim().toLowerCase();
  const base = S.caseScope === 'all' ? S.R.cases.filter((c) => passes(c, S.F)) : S.cases;
  // from a line on the globe: only the cases between the two countries it joins
  const P = S.pair && S.pair.me === S.sel ? S.pair : null; if (!P) S.pair = null;
  const pairIds = P ? new Set(P.cases.map((c) => c.id)) : null;
  const list = base.filter((c) => (!pairIds || pairIds.has(c.id)) && (!q || c.s.toLowerCase().includes(q) || c.t.toLowerCase().includes(q) || String(c.id) === q)).sort((a, b) => b.b - a.b);
  return `<div class="eyebrow">Cases</div><h2>${S.caseScope === 'all' ? 'Every case' : `In force in ${esc(fmtMonth(S.m))}`}</h2>
  <div class="row"><span class="seg"><button data-a="scope" data-v="now" class="${S.caseScope === 'now' ? 'on' : ''}">In force on this date</button><button data-a="scope" data-v="all" class="${S.caseScope === 'all' ? 'on' : ''}">Every case</button></span></div>
  ${P ? `<p class="sub">Only the cases on the line between <b>${esc(unitName(S.R, P.me, S.m))}</b> and <b>${esc(unitName(S.R, P.k, S.m))}</b>. <button class="link" data-a="unpair">Show all cases</button></p>` : ''}
  <input class="search" id="cq" placeholder="Search a country or sender" value="${esc(S.cq)}" autocomplete="off">
  <p class="sub">${nf(list.length)} ${list.length === 1 ? 'case' : 'cases'}${q ? ' matching' : ''}, newest first. Open one for its measures, purpose and outcome.</p>
  <ul class="clist">${list.slice(0, 200).map(caseItem).join('')}</ul>${list.length > 200 ? '<p class="sub">Showing the first 200. Narrow the search to see the rest.</p>' : ''}`;
}

let senderOpts = null;
function pFilters() {
  if (!senderOpts) { const m = new Map(); for (const c of S.R.cases) m.set(c.s, (m.get(c.s) || 0) + 1); senderOpts = [...m].sort((a, b) => b[1] - a[1]); }
  const F = S.F;
  const objs = Object.keys(OBJ_LABEL), fss = Object.keys(FS_LABEL);
  return `<div class="eyebrow">Filters</div><h2>What is counted</h2>
  <span class="flab">Showing</span>
  <div class="row"><span class="seg"><button data-a="mode" data-v="target" class="${S.mode === 'target' ? 'on' : ''}">Under sanctions</button><button data-a="mode" data-v="sender" class="${S.mode === 'sender' ? 'on' : ''}">Imposing sanctions</button></span></div>
  <span class="flab">Type of measure</span>
  <div class="chips">${TYPES.map((t) => `<button class="chip ${F.types.has(t) ? 'on' : ''}" data-a="type" data-v="${t}">${esc(TYPE_LABEL[t])}</button>`).join('')}</div>
  <p class="sub">A case counts if it includes any type that is on. Most cases combine several.</p>
  <span class="flab">Financial measure</span>
  <select class="full" id="fFs"><option value="all">Any</option>${fss.map((f) => `<option value="${f}" ${F.fs === f ? 'selected' : ''}>${esc(FS_LABEL[f])}</option>`).join('')}</select>
  <span class="flab">Purpose</span>
  <select class="full" id="fObj"><option value="all">Any</option>${objs.map((o) => `<option value="${o}" ${F.obj === o ? 'selected' : ''}>${esc(OBJ_LABEL[o])}</option>`).join('')}</select>
  <span class="flab">Sender</span>
  <select class="full" id="fSnd"><option value="all">Any</option>${senderOpts.map(([s, n]) => `<option value="${esc(s)}" ${F.sender === s ? 'selected' : ''}>${esc(s.length > 60 ? senderName({ s }) : s)} (${n})</option>`).join('')}</select>
  <div class="row"><button class="btn" data-a="reset">Clear all filters</button></div>`;
}

function pMethod() {
  return `<div class="eyebrow">Method</div><h2>How Sanctions Watch reads the record</h2>
  <p><b>1. A case is the unit.</b> Each case is one sender's measures against one target for one set of purposes, as the Global Sanctions Data Base records it. Rounds imposed by the same sender on the same target in the same year for the same purpose are one case. A different purpose is a separate case.</p>
  <p><b>2. In force means between its first and last month.</b> A case is shown from the month it began to the month it ended. Where the month was not recorded, the case is shown from January of its first year or to December of its last.</p>
  <p><b>3. Shading counts cases, not severity.</b> A long campaign that escalated year on year is several cases; a single total embargo is one. Read the colour as how much has been imposed and recorded, and open the cases for what they were.</p>
  <p><b>4. Groups are counted by member.</b> When the EU, the UN or another body imposes a case, each member state in that year is counted as imposing it. When a case targets a group of states, such as Comecon, each member in that year is counted as under it. This follows the database's own sender and target lists by year. The ranking of senders under On this date keeps the body as one sender.</p>
  <p><b>5. States that no longer exist</b> are drawn on present-day borders: the Soviet Union on its fifteen successors, Yugoslavia on its successors (Serbia, Montenegro and Kosovo from 1992), Czechoslovakia on the Czech Republic and Slovakia, East Germany on the five eastern Länder and Berlin, and North and South Vietnam either side of the 17th parallel until 1976.</p>
  <p><b>6. Names.</b> The record lists Yemen from 1990 as "Yemen, North" and Vietnam from 1976 as "South Vietnam". The map uses Yemen and Vietnam for those years and shows the recorded name inside each case.</p>
  <h3>What this cannot tell you</h3>
  <ol class="lim">
    <li>How strict a measure was, how many people or firms it named, or what it cost anyone.</li>
    <li>Sanctions threatened but not imposed. Only enforced measures are recorded.</li>
    <li>Anything after December 2025. Cases still in force then are shown as in force after it; newer cases are not in this release.</li>
    <li>Whether a measure was lawful. Nothing here is legal advice or a legal opinion.</li>
  </ol>`;
}

function pSources() {
  const a = (h, t) => `<a href="${h}" target="_blank" rel="noopener">${t}</a>`;
  return `<div class="eyebrow">Sources</div><h2>Data and credits</h2>
  <div class="src"><b>Sanction cases</b><span>Felbermayr, G., A. Kirilakha, C. Syropoulos, E. Yalcin and Y. V. Yotov (2020), "The Global Sanctions Data Base", <i>European Economic Review</i>, 129, 103561. Release 5, cases 1949 to 2025.</span><em>Data obtained from ${a('https://www.globalsanctionsdatabase.com/data/', 'globalsanctionsdatabase.com')}</em></div>
  <div class="src"><b>Financial measures</b><span>Yotov, Y. V., G. Felbermayr, H. Kariem, A. Kirilakha, O. Kwon, C. Syropoulos and E. Yalcin (2026), "Financial Sanctions and International Trade: Evidence from a New Database", Working Paper 2026014, Center for Global Policy Analysis, LeBow College of Business, Drexel University.</span><em>GSDB-FS, first edition</em></div>
  <div class="src"><b>Country borders</b><span>${a('https://www.naturalearthdata.com/', 'Natural Earth')}, admin-0 countries at 1:50m and admin-1 states and provinces at 1:10m (for East Germany and the two Vietnams).</span><em>Public domain</em></div>
  <div class="src"><b>Backdrop</b><span>Natural Earth II, as bundled with CesiumJS.</span><em>Public domain</em></div>
  <div class="src"><b>Globe engine</b><span>${a('https://cesium.com/platform/cesiumjs/', 'CesiumJS')} 1.124, stored with this page.</span><em>Apache License 2.0</em></div>
  <p class="sub" style="margin-top:14px">Errors in the record can be reported to the database's authors at gsdb@drexel.edu. To use the data yourself, request it from them directly.</p>`;
}

function renderPanel() {
  const b = $('#pbody'); const keep = S.panel === 'cases' && document.activeElement && document.activeElement.id === 'cq';
  const st = b.scrollTop;
  b.innerHTML = ({ now: pNow, country: pCountry, cases: pCases, filters: pFilters, method: pMethod, sources: pSources }[S.panel] || pNow)();
  if (S.panel === 'country') drawSpark();
  b.scrollTop = keep || S.panel === 'country' || S.panel === 'cases' ? st : 0;
  if (keep) { const i = $('#cq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
}
$('#pbody').addEventListener('click', (ev) => {
  const sp = ev.target.closest('#spark');
  if (sp) { const r = sp.getBoundingClientRect(); stop(); setMonth((ev.clientX - r.left) / r.width * S.last); return; }
  const el = ev.target.closest('[data-a]'); if (!el) return; const a = el.dataset.a;
  if (a === 'pick') { select(el.dataset.k, true); return; }
  if (a === 'fsender') { S.F.sender = el.dataset.k; refilter(); setPanel('filters'); return; }
  if (a === 'open') { const id = +el.dataset.id; S.open = S.open === id ? null : id; renderPanel(); return; }
  if (a === 'unpair') { S.pair = null; renderPanel(); return; }
  if (a === 'scope') { S.caseScope = el.dataset.v; renderPanel(); return; }
  if (a === 'mode') { setMode(el.dataset.v); return; }
  if (a === 'type') { const t = el.dataset.v; if (S.F.types.has(t) && S.F.types.size > 1) S.F.types.delete(t); else S.F.types.add(t); refilter(); return; }
  if (a === 'reset') { S.F = { types: new Set(TYPES), obj: 'all', fs: 'all', sender: 'all' }; refilter(); return; }
  if (a === 'clearsel') { select(null); return; }
  if (a === 'clearf') { S.F = { types: new Set(TYPES), obj: 'all', fs: 'all', sender: 'all' }; refilter(); }
});
$('#pbody').addEventListener('change', (ev) => {
  const id = ev.target.id;
  if (id === 'fFs') { S.F.fs = ev.target.value; refilter(); }
  if (id === 'fObj') { S.F.obj = ev.target.value; refilter(); }
  if (id === 'fSnd') { S.F.sender = ev.target.value; refilter(); }
});
$('#pbody').addEventListener('input', (ev) => { if (ev.target.id === 'cq') { S.cq = ev.target.value; renderPanel(); } });

function fltNote() {
  const F = S.F; const bits = [];
  if (F.types.size < TYPES.length) bits.push([...F.types].map((t) => TYPE_LABEL[t]).join(', '));
  if (F.fs !== 'all') bits.push(FS_LABEL[F.fs]);
  if (F.obj !== 'all') bits.push(OBJ_LABEL[F.obj]);
  if (F.sender !== 'all') bits.push('sender ' + (F.sender.length > 40 ? senderName({ s: F.sender }) : F.sender));
  const n = $('#fltNote');
  if (!bits.length) { n.hidden = true; return; }
  n.innerHTML = `<b>Filtered:</b> ${esc(bits.join(' · '))} <button class="link" data-a="clearf" type="button">Clear</button>`; n.hidden = false;
}
$('#fltNote').addEventListener('click', (e) => { if (e.target.closest('[data-a="clearf"]')) { S.F = { types: new Set(TYPES), obj: 'all', fs: 'all', sender: 'all' }; refilter(); renderPanel(); } });

// ---------- start ----------
$('#aboutBtn').addEventListener('click', () => { $('#about').hidden = false; });
$('#aboutClose').addEventListener('click', () => { $('#about').hidden = true; try { sessionStorage.setItem('sm-seen', '1'); } catch (e) { /* private mode */ } });
$('#about').addEventListener('click', (e) => { if (e.target.id === 'about') $('#about').hidden = true; });
let seen = false; try { seen = sessionStorage.getItem('sm-seen') === '1'; } catch (e) { /* private mode */ }
if (!seen) $('#about').hidden = false;
const HO = readHandOff();
if (!applyView(C, viewer, HO.view)) viewer.camera.setView({ destination: C.Cartesian3.fromDegrees(30, 20, 2.1e7) });
initImagery();
// the record is monthly: hand the exact moment back if the month has not changed, or the first of the month otherwise
const monthOfT = (t) => { const d = new Date(t); return mi(d.getUTCFullYear(), d.getUTCMonth() + 1); };
wireBuildLinks(C, viewer, () => (S.m === undefined || S.m === null ? null : S.at && monthOfT(S.at) === S.m ? S.at : Date.UTC(yearOf(S.m), monOf(S.m), 1, 12)));

function fromUrl() {
  const p = new URLSearchParams(location.search);
  const d = (p.get('date') || '').match(/^(\d{4})(?:-(\d{1,2}))?$/);
  if (d) S.m = mi(+d[1], d[2] ? +d[2] : 1);
  if (p.get('mode') === 'sender') S.mode = 'sender';
  return p.get('country');
}
loadRecord('./').then((R) => {
  S.R = R; S.last = R.meta.last; S.m = S.last;
  const want = fromUrl();
  if (HO.at !== null) {
    const m = monthOfT(HO.at); S.m = Math.max(0, Math.min(S.last, m)); S.at = m === S.m ? HO.at : null;
    if (m > S.last) handOffNote(`Sanctions Watch's record ends in ${fmtMonth(S.last)}, so it opened there.`);
  }
  $('#mode').value = S.mode; legend(); series(); setMonth(S.m);
  if (want && R.units[want]) select(want, true);
  $('#loading').classList.add('off');
}).catch((e) => { console.error(e); $('#loading').innerHTML = '<div class="ld"><span>The record could not be loaded. Reload the page to try again.</span></div>'; });
Object.assign(window.__sm, { setMonth, select, setMode, viewer, arcEnts: () => arcEnts });
