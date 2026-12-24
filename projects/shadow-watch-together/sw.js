// Shadow Watch — a frozen public record of vessel detections, read on a globe.
// Everything drawn is a dated observation from the shared ship-data archive and the sanctions record. Nothing is generated.
import { shadowPicture, tankerClass, SHADOW_LIMITATIONS, DEFAULT_EPS_KM } from '../shadow-watch/lib/shadows.mjs';
import { haversineKm } from '../shadow-watch/lib/geo.mjs';
import { SCENARIOS, ORDER, SOURCES, LISTS, BOXES, WORLD, YEARS, WINDOWS, WIN_ORDER } from './scenarios.js';
import { makeWorld, tailImage } from './world.mjs';
import { makeYears, Y0, monthLabel, monShort, pct, SEA_RAMP } from './years.mjs';
import { makeTracks } from './tracks.mjs';
import { ARCHIVE, WIN_DATA } from '../shadow-watch/ship-data.mjs';
import { readHandOff, applyView, wireBuildLinks, handOffNote } from '../shadow-watch/hand-off.mjs';
import { loadRecord, countsOn, makeLayerProvider, unitAt, shownFor, unitName, mi as sMonth, fmtMonth as sFmtMonth, TYPES as S_TYPES } from '../sanctions-watch/core.mjs';

const C = window.Cesium;
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const COL = { dark: '#e1512f', ais: '#f0c93a', ev: '#4fae8f', plat: '#c9ced4', brass: '#c9a35c', slate: '#8a94a3', ink: '#14120f' };
const cc = (hex, a = 1) => C.Color.fromCssColorString(hex).withAlpha(a);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const narrow = () => window.matchMedia('(max-width:860px)').matches;
const nf = (n) => Number(n).toLocaleString('en-GB');

const S = {
  id: null, data: null, t0: 0, tMax: 0, now: 0, trail: 72, speed: 360, playing: false, timer: null,
  panel: 'scenario', sel: null, vessel: null, watch: null, picture: null, passSel: null, drawing: false,
  cargo: 'none', refM: 0, vq: '', vf: 'all',
  layers: { radar: true, optical: true, matched: true, dark: true, events: true, passes: true, bounds: true, big: false, tails: true, sanctions: true, sea: false, hourly: true, tracks: true },
  world: false, heat: false, area: null, wAll: false, poly: null, years: false, win: null,
  imagery: 'sat',
};

// ---------- time ----------
const dateOf = (min) => new Date(S.t0 + min * 60000);
const fmtDay = (min) => { const d = dateOf(min); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const fmtDT = (min) => { const d = dateOf(min); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')} UTC`; };
const hhmm = (min) => { const d = dateOf(min); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
const iso = (min) => dateOf(min).toISOString();
const span = (h) => { const a = Math.abs(h); return a < 1 ? `${Math.round(a * 60)} min` : a < 48 ? `${Math.round(a)} h` : `${Math.round(a / 24)} days`; };

// ---------- globe ----------
C.Ion.defaultAccessToken = undefined;
const viewer = new C.Viewer('globe', {
  baseLayer: false, baseLayerPicker: false, geocoder: false, timeline: false, animation: false, homeButton: false,
  sceneModePicker: false, navigationHelpButton: false, fullscreenButton: false, infoBox: false, selectionIndicator: false,
  requestRenderMode: true, maximumRenderTimeChange: Infinity, contextOptions: { webgl: { alpha: false, preserveDrawingBuffer: true } },
});
const scene = viewer.scene;
window.__sw = { viewer, S };
viewer.useBrowserRecommendedResolution = false;
viewer.resolutionScale = Math.min(window.devicePixelRatio || 1, 1.5);
scene.globe.baseColor = cc('#0b1620');
scene.globe.showGroundAtmosphere = true;
scene.globe.enableLighting = false;
scene.screenSpaceCameraController.minimumZoomDistance = 1500;
scene.screenSpaceCameraController.maximumZoomDistance = 2.6e7;
viewer.cesiumWidget.screenSpaceEventHandler.removeInputAction(C.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
const render = () => scene.requestRender();

let baseLayer = null, satLayer = null;
async function initImagery() {
  try {
    const ne = await C.TileMapServiceImageryProvider.fromUrl(C.buildModuleUrl('Assets/Textures/NaturalEarthII'));
    baseLayer = viewer.imageryLayers.addImageryProvider(ne, 0);
  } catch (e) { console.warn('[sw] base imagery', e); }
  try {
    const eox = new C.UrlTemplateImageryProvider({
      url: 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg',
      maximumLevel: 13, tilingScheme: new C.WebMercatorTilingScheme(),
      credit: new C.Credit('<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless</a> by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016 and 2017)', true),
    });
    satLayer = viewer.imageryLayers.addImageryProvider(eox);
    satLayer.brightness = 0.92; satLayer.contrast = 1.08; satLayer.saturation = 0.9;
    satLayer.show = S.imagery === 'sat';
  } catch (e) { console.warn('[sw] satellite imagery', e); }
  render();
}

const pts = scene.primitives.add(new C.PointPrimitiveCollection());
const evPts = scene.primitives.add(new C.PointPrimitiveCollection());
const tailC = scene.primitives.add(new C.BillboardCollection());
const TAIL = tailImage();
let detP = [], evP = [], tailP = [];
const ents = { wboxes: [], area: null, areaFill: null, draftPts: [], bounds: null, passes: [], sel: null, track: null, watch: null, watchFill: null, shadows: [], draft: null };
const clearEnt = (k) => { const v = ents[k]; if (Array.isArray(v)) { v.forEach((e) => viewer.entities.remove(e)); ents[k] = []; } else if (v) { viewer.entities.remove(v); ents[k] = null; } };
const ring = (w, s, e, n) => C.Cartesian3.fromDegreesArray([w, s, e, s, e, n, w, n, w, s]);

function buildScene() {
  const D = S.data;
  pts.removeAll(); evPts.removeAll(); tailC.removeAll(); detP = []; evP = []; tailP = [];
  ['bounds', 'passes', 'sel', 'track', 'watch', 'watchFill', 'shadows', 'draft'].forEach(clearEnt);
  for (let i = 0; i < D.det.length; i++) {
    const d = D.det[i]; const opt = d[3] === 1; const dark = !d[4];
    const big = opt ? (d[5] >= 250 ? 8 : d[5] >= 120 ? 6.5 : d[5] >= 50 ? 4.5 : 3.2) : Math.min(8, 4.6 + (d[6] - 1) * 1.4);
    detP.push(pts.add({
      position: C.Cartesian3.fromDegrees(d[1], d[2], 20), pixelSize: big, color: cc(dark ? COL.dark : COL.ais, 0.95),
      outlineColor: cc('#000', 0.7), outlineWidth: 0.8, show: false, id: { k: 'det', i },
      scaleByDistance: new C.NearFarScalar(2e4, 1.9, 1.5e6, 0.7),
    }));
    // heading, as the provider estimated it from the optical image: a short tail trailing behind the hull
    tailP.push(d[9] >= 0 ? tailC.add({ position: C.Cartesian3.fromDegrees(d[1], d[2], 20), image: TAIL, alignedAxis: C.Cartesian3.UNIT_Z, rotation: -C.Math.toRadians(d[9]), color: cc(dark ? COL.dark : COL.ais, 0.95), show: false, scaleByDistance: new C.NearFarScalar(2e4, 1.6, 1.5e6, 0.6) }) : null);
  }
  for (let i = 0; i < D.ev.length; i++) {
    const e = D.ev[i];
    evP.push(evPts.add({
      position: C.Cartesian3.fromDegrees(e[3], e[4], 30), pixelSize: e[0] === 1 ? 8 : 6, color: cc(COL.ev, 0.9),
      outlineColor: cc(e[0] === 1 ? '#fff' : '#062', 0.9), outlineWidth: e[0] === 1 ? 1.6 : 0.8, show: false, id: { k: 'ev', i },
      scaleByDistance: new C.NearFarScalar(2e4, 1.8, 1.5e6, 0.7),
    }));
  }
  if (S.world) { ents.bounds = null; clearEnt('wboxes'); ents.wboxes = (S.win ? [] : ORDER).map((id) => viewer.entities.add({ polyline: { positions: ring(...BOXES[id]), width: 1.4, arcType: C.ArcType.RHUMB, material: cc(COL.brass, 0.9) } })); return; }
  clearEnt('wboxes');
  const [w, s, e, n] = D.bbox;
  ents.bounds = viewer.entities.add({ polyline: { positions: ring(w, s, e, n), width: 1.2, arcType: C.ArcType.RHUMB, material: cc(COL.brass, 0.75) } });
}

function inWin(t) { return t <= S.now && t > S.now - S.trail * 60; }
function detVisible(d) {
  const L = S.layers;
  if (d[3] === 0 ? !L.radar : !L.optical) return false;
  if (d[4] ? !L.matched : !L.dark) return false;
  if (L.big && !(d[3] === 1 && d[5] >= 120)) return false;
  return true;
}
function refresh() {
  if (S.years) return refreshYears();
  const D = S.data; if (!D) return;
  if (!S.world) updateSanctions();
  if (S.world) return refreshWorld();
  let seen = 0, dark = 0;
  const lo = S.now - S.trail * 60, wspan = S.trail * 60;
  for (let i = 0; i < D.det.length; i++) {
    const d = D.det[i]; const p = detP[i];
    const on = d[0] <= S.now && d[0] > lo && detVisible(d);
    if (on) {
      const age = (S.now - d[0]) / wspan; const a = S.trail > 5000 ? 0.95 : 1 - 0.4 * age;
      p.color = cc(d[4] ? COL.ais : COL.dark, a); seen += d[6]; if (!d[4]) dark += d[6];
    }
    if (p.show !== on) p.show = on;
    const tl2 = tailP[i]; if (tl2) { const ton = on && S.layers.tails; if (tl2.show !== ton) tl2.show = ton; if (ton) tl2.color = p.color; }
  }
  for (let i = 0; i < D.ev.length; i++) {
    const e = D.ev[i]; const on = S.layers.events && e[1] <= S.now && e[2] > lo;
    if (evP[i].show !== on) evP[i].show = on;
  }
  clearEnt('passes');
  if (S.layers.passes) {
    const plo = S.now - Math.min(S.trail, 24) * 60;
    for (const p of D.pass) {
      if (p[0] > S.now || p[0] <= plo) continue;
      ents.passes.push(viewer.entities.add({ polyline: { positions: C.Cartesian3.fromDegreesArray(p[2].flat()), width: 1, arcType: C.ArcType.GEODESIC, material: cc(COL.plat, 0.5) } }));
    }
  }
  if (ents.bounds) ents.bounds.show = S.layers.bounds;
  $('#nowDate').textContent = fmtDay(S.now);
  const d = dateOf(S.now);
  $('#nowSub').textContent = narrow() ? `${nf(seen)} seen · ${nf(dark)} dark` : `${hhmm(S.now)} UTC · ${nf(seen)} seen · ${nf(dark)} not broadcasting`;
  drawTimeline(); drawShadows(); render();
}

// ---------- sanctions in force, from the Sanctions Watch record ----------
const SAN = { R: null, loading: null, month: -1, layers: [], counts: null, n: 0, override: null, run: null };
const SAN_STEPS = [1, 2, 3, 5, 8, 13, 21], SAN_RAMP = ['#5c2219', '#7a2a1c', '#9b331f', '#bd3f22', '#dc5a2f', '#f0814f', '#ffb08a'];
const sanColour = (n) => { let i = 0; while (i < 6 && n >= SAN_STEPS[i + 1]) i++; return SAN_RAMP[i] + 'a8'; };
const sanMonthNow = () => { const d = dateOf(Math.max(0, S.now - 1)); return sMonth(d.getUTCFullYear(), d.getUTCMonth() + 1); };
async function updateSanctions(force) {
  if (!S.layers.sanctions) {
    if (SAN.layers.length) { SAN.layers.forEach((l) => viewer.imageryLayers.remove(l, true)); SAN.layers = []; SAN.month = -1; render(); }
    sanNote(); return;
  }
  if (!SAN.R) { try { SAN.R = await (SAN.loading = SAN.loading || loadRecord('../sanctions-watch/')); } catch (e) { console.warn('[sw] sanctions record', e); return; } }
  const m = SAN.override !== null ? SAN.override : sanMonthNow(); if (!force && m === SAN.month) return; SAN.month = m;
  const r = countsOn(SAN.R, m, { types: new Set(S_TYPES), obj: 'all', fs: 'all', sender: 'all' }, 'target');
  SAN.counts = r.counts; SAN.n = r.cases.length;
  SAN.layers.push(viewer.imageryLayers.addImageryProvider(makeLayerProvider(C, SAN.R, { m, counts: r.counts, mode: 'target', sel: S.years ? Years.Y.sel : null, palette: sanColour, zero: 'rgba(0,0,0,0)', border: 'rgba(201,206,212,.22)' })));
  // keep at most the layer still drawing and the one before it, so quick steps never stack shading
  if (SAN.layers.length > 2) SAN.layers.splice(0, SAN.layers.length - 2).forEach((l) => viewer.imageryLayers.remove(l, true));
  sanNote(); render();
}
scene.globe.tileLoadProgressEvent.addEventListener((q) => {
  if (q === 0 && SAN.layers.length > 1) { SAN.layers.splice(0, SAN.layers.length - 1).forEach((l) => viewer.imageryLayers.remove(l, true)); render(); }
});
function sanNote() {
  let n = document.getElementById('sanNote');
  if (!S.layers.sanctions || !SAN.R) { if (n) n.hidden = true; legendSan(); return; }
  if (!n) { n = document.createElement('div'); n.id = 'sanNote'; n.className = 'sannote'; document.querySelector('.stage').appendChild(n); }
  const last = SAN.R.meta.last;
  n.innerHTML = `<b>Sanctions in force · ${esc(sFmtMonth(Math.min(SAN.month, last)))}${SAN.month > last ? ' onward' : ''}</b>${nf(SAN.n)} cases against ${nf([...SAN.counts.keys()].filter((k) => k[0] !== '@').length)} countries. <span class="ex">${SAN.month > last ? 'The record ends in December 2025, so this shows the cases still in force then.' : 'Brighter red means more cases.'}</span> <a href="../sanctions-watch/index.html?date=${Math.floor(Math.min(SAN.month, last) / 12) + 1949}-${(Math.min(SAN.month, last) % 12) + 1}">Open in Sanctions Watch</a>`;
  n.hidden = false; legendSan();
}
function legendSan() {
  const lg = $('#legend'); const old = lg.querySelector('.san'); if (old) old.remove();
  if (!S.layers.sanctions) return;
  const s = document.createElement('span'); s.className = 'san'; s.innerHTML = `<i class="k" style="background:linear-gradient(90deg,${SAN_RAMP[0]},${SAN_RAMP[3]},${SAN_RAMP[6]});width:30px;border-radius:2px;height:8px"></i>land: sanction cases in force against the country`; lg.appendChild(s);
}
const sanTip = document.createElement('div'); sanTip.className = 'tip'; sanTip.hidden = true; document.querySelector('.stage').appendChild(sanTip);
new C.ScreenSpaceEventHandler(scene.canvas).setInputAction((mv) => {
  if (!S.layers.sanctions || !SAN.R || narrow() || S.poly) { sanTip.hidden = true; return; }
  const p = viewer.camera.pickEllipsoid(mv.endPosition, scene.globe.ellipsoid); if (!p) { sanTip.hidden = true; return; }
  const cg = C.Cartographic.fromCartesian(p); const u = unitAt(SAN.R, C.Math.toDegrees(cg.longitude), C.Math.toDegrees(cg.latitude), SAN.month);
  if (!u) { sanTip.hidden = true; return; }
  const sh = shownFor(SAN.R, u, SAN.month, SAN.counts);
  sanTip.innerHTML = `<b>${esc(unitName(SAN.R, sh.unit, SAN.month))}</b>${sh.n ? `${nf(sh.n)} sanction ${sh.n === 1 ? 'case' : 'cases'} in force against it` : 'No sanction cases in force against it'}`;
  const r = scene.canvas.getBoundingClientRect(); sanTip.style.left = Math.min(mv.endPosition.x + 14, r.width - 240) + 'px'; sanTip.style.top = (mv.endPosition.y + 14) + 'px'; sanTip.hidden = false;
}, C.ScreenSpaceEventType.MOUSE_MOVE);

// ---------- the years 2017 to 2025: the share of ships not broadcasting, month by month, under the sanctions ----------
const Years = makeYears({ C, viewer, render });
// the month on screen, counted from January 2017
const yMonth = () => { const d = dateOf(Math.max(0, S.now - 1)); return Math.max(0, Math.min(Years.Y.n - 1, (d.getUTCFullYear() - 2017) * 12 + d.getUTCMonth())); };
// minutes from 1 January 2017 to the start of month j (j counted from January 2017)
const monthStart = (j) => (Date.UTC(2017 + Math.floor(j / 12), j % 12, 1) - S.t0) / 60000;
const YLEGEND = () => '<span><i class="k dark"></i>seen, not broadcasting</span><span><i class="k ais"></i>seen and matched to a transponder</span>' + (S.layers.sea ? `<span class="sea"><i class="k" style="background:linear-gradient(90deg,${SEA_RAMP.join(',')});width:30px;border-radius:2px;height:8px"></i>sea, month by month: share not broadcasting, low to high</span>` : '');
async function loadYears(first) {
  stop(); if (S.world) leaveWorld(); S.id = 'years'; S.win = null; S.years = true; S.heat = false;
  $('#loading').classList.remove('off');
  [...$('#scen').children].forEach((b) => b.classList.toggle('on', b.dataset.id === 'years'));
  try { $('#scen').querySelector('.on').scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* older browsers */ }
  await Years.load(); if (!SAN.R) await updateSanctions(true);
  World.setSource(ARCHIVE, '2017-01-01', '2025-12-31'); World.setHourly(null); Tracks.clear(); S.trk = null;
  const idx = await World.index();
  S.data = { id: 'years', bbox: [-180, -80, 180, 80], window: [idx.days[0].d, idx.days[idx.days.length - 1].d], accessed: idx.accessed, det: [], ves: [], ev: [], pass: [], obs: [], stats: idx.stats };
  S.t0 = Date.parse(idx.days[0].d + 'T00:00:00Z'); S.tMax = idx.days.length * 1440;
  S.sel = null; S.vessel = null; S.watch = null; S.picture = null; S.passSel = null; buildScene();
  S.world = true; S.area = S.yArea || null; S.wAll = !S.area; World.setArea(S.area, S.wAll); drawArea();
  const G = Years.Y.W.global, n = Years.Y.n;
  bins = { days: n, a: G.tot.map((t, j) => t - G.unm[j]), d: G.unm.slice(), p: new Array(n).fill(0), max: Math.max(...G.tot) };
  setSpeedOptions(1440); setTrailOptions('years', 72);
  document.getElementById('app').classList.add('in-years', 'is-world'); clearEnt('wboxes'); clearEnt('bounds');
  $('#legend').innerHTML = YLEGEND(); legendSan();
  // open on the last place visited in this view, or on the week Russia invaded Ukraine
  S.now = S.yNow || Math.round((Date.UTC(2022, 1, 20, 12) - S.t0) / 60000);
  // arriving from one of the other builds: the same moment, or the nearest one this view holds
  const HO = S.handed;
  if (HO && HO.at !== null) {
    const m = Math.round((HO.at - S.t0) / 60000); S.now = m < 0 ? 720 : m >= S.tMax ? S.tMax - 720 : Math.max(1, m);
    if (m < 0) handOffNote(`This view starts on ${fmtDay(0)}, so it opened on that day.`);
    else if (m >= S.tMax) handOffNote(`This view ends on ${fmtDay(S.tMax - 1)}, where the sanctions record ends, so it opened on that day.`);
  }
  try { history.replaceState(null, '', '#years'); } catch (e) { /* file:// */ }
  document.title = 'Shadow and Sanctions Watch — 2017 to 2025 · Christopher Farmer';
  if (!(HO && applyView(C, viewer, HO.view))) home(first ? 3.2 : 1.8); await refreshYears(true); setPanel('scenario', true);
  setTimeout(() => $('#loading').classList.add('off'), 250);
}
function leaveYears() {
  if (!S.years) return; S.yNow = S.now; S.yArea = S.wAll ? null : S.area; cancelPoly(); S.years = false; Years.hide(); SAN.override = null; Years.Y.sel = null;
  document.getElementById('app').classList.remove('in-years'); leaveWorld(); S.area = null; S.wAll = false; S.speed = +$('#speed').value; updateSanctions(true);
}
async function refreshYears(full) {
  const j = yMonth(), k = S.now; SAN.override = null;
  await updateSanctions(full); if (!S.years) return;
  if (S.layers.sea) Years.show(j); else Years.hide();
  await refreshWorld(); if (!S.years || k !== S.now) return;
  if (!/loading|not in the record/.test($('#nowSub').textContent)) $('#nowSub').textContent += narrow() ? ` · ${nf(SAN.n)} cases` : ` · ${nf(SAN.n)} sanction cases in force`;
  updateYearsPanel(); render();
}
function drawYearsTimeline(g, W, H, top, base) {
  const X = (m) => m / S.tMax * W; const j = yMonth();
  g.fillStyle = 'rgba(201,163,92,.16)'; g.fillRect(X(monthStart(j)), top - 3, X(monthStart(j + 1)) - X(monthStart(j)), base - top + 3);
  for (let i = 0; i < bins.days; i++) {
    const x0 = X(monthStart(i)), x1 = X(monthStart(i + 1));
    const hA = bins.a[i] / bins.max * (base - top - 4), hD = bins.d[i] / bins.max * (base - top - 4), x = x0 + 0.5, w = Math.max(1, x1 - x0 - 1);
    g.fillStyle = COL.ais; g.globalAlpha = 0.8; g.fillRect(x, base - hA - hD, w, hA); g.fillStyle = COL.dark; g.globalAlpha = 0.95; g.fillRect(x, base - hD, w, hD); g.globalAlpha = 1;
  }
  g.strokeStyle = '#3a342a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, base + 0.5); g.lineTo(W, base + 0.5); g.stroke();
  g.font = '10px ui-monospace,Menlo,Consolas,monospace'; g.textBaseline = 'top';
  const every = W < 420 ? 2 : 1;
  for (let y = 0; y < 9; y += every) { const x = X(monthStart(y * 12)); g.fillStyle = '#5b5345'; g.fillRect(x, base, 1, 4); g.fillStyle = '#8f8773'; g.fillText(String(2017 + y), x + 3, base + 4); }
  // where a sanction against the selected country began (the record gives the month, so the mark sits on its first day)
  if (Years.Y.sel && SAN.R) for (const c of Years.casesFor(SAN.R, Years.Y.sel).cases) { const k = c.b - Y0; if (k < 0 || k >= bins.days) continue; const x = X(monthStart(k)); g.fillStyle = COL.brass; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4, 4); g.lineTo(x, 8); g.lineTo(x - 4, 4); g.closePath(); g.fill(); }
  const x1 = X(S.now); g.strokeStyle = COL.brass; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, 0); g.lineTo(x1, base); g.stroke();
  g.fillStyle = COL.brass; g.beginPath(); g.arc(x1, base, 4.5, 0, 7); g.fill();
}
// in a window, the brass diamonds mark the first day of each month in which a sanction against the country began
function winMarks() {
  const w = WINDOWS[S.win]; if (!w || !SAN.R) return [];
  const a = Date.parse(S.data.window[0] + 'T00:00:00Z'), z = Date.parse(S.data.window[1] + 'T00:00:00Z'); const seen = new Set(); const out = [];
  for (const c of Years.casesFor(SAN.R, w.u).cases) { const y = Math.floor(c.b / 12) + 1949, m = c.b % 12; const t = Date.UTC(y, m, 1); if (t < a || t > z || seen.has(c.b)) continue; seen.add(c.b); out.push({ date: new Date(t).toISOString().slice(0, 10) }); }
  return out;
}
function pickCountry(pos) {
  const p = viewer.camera.pickEllipsoid(pos, scene.globe.ellipsoid); if (!p || !SAN.R) return;
  const cg = C.Cartographic.fromCartesian(p); const u = unitAt(SAN.R, C.Math.toDegrees(cg.longitude), C.Math.toDegrees(cg.latitude), SAN.month);
  selectCountry(u ? shownFor(SAN.R, u, SAN.month, SAN.counts).unit : null);
}
function selectCountry(k) {
  Years.Y.sel = k || null; updateSanctions(true); drawTimeline();
  if (S.panel !== 'scenario') setPanel('scenario'); else { renderPanel(); if (k) document.getElementById('app').classList.add('open'); }
  // bring the country's chart into view
  if (k) requestAnimationFrame(() => { const b = $('#pbody'), h = document.getElementById('ycountry'); if (b && h) b.scrollTop += h.getBoundingClientRect().top - b.getBoundingClientRect().top - 12; });
}
const yCountryName = (k) => unitName(SAN.R, k, Y0 + yMonth());
function pYears() {
  const G = Years.Y.W.global, j = yMonth(), k = Years.Y.sel;
  const st = S.data.stats;
  let h = `<div class="eyebrow">2017 to 2025 · both records</div><h2>When sanctions change, do ships change how they broadcast?</h2>
  <p class="sub">Every day from 1 January 2017 to 31 December 2025 · ${nf(st.radar)} radar sightings and ${nf(st.optical)} optical detections · the sanctions record month by month</p>
  <p>Every ship the satellites saw, day by day, as in Shadow Watch: <b>red</b> where a ship was seen but not broadcasting its transponder, <b>yellow</b> where it was. The land is shaded by the sanction cases in force that month, as in Sanctions Watch. Select a country to set its waters against its sanctions, then step across the month a case began and watch the ships either side of it.</p>
  <div class="facts" id="yfacts">${yFacts()}</div>`;
  if (k) h += yCountry(k);
  else h += `<div class="alert low"><h4>Select a country</h4>Click a country on the globe, or start with one of these.</div>
  <div class="row">${['IRN', 'VEN', 'RUS', 'PRK', 'SYR'].map((c) => `<button class="btn" data-a="ycountry" data-k="${c}">${esc(yCountryName(c))}</button>`).join('')}</div>`;
  h += S.wAll ? `<div class="alert low"><h4>Ships: the whole world</h4>Every sighting on Earth is drawn for each day, which can make stepping through the days slow on some computers. Draw an area to load only the ships inside it: it is much quicker, and the countries keep their sanctions shading everywhere.<div class="row" style="margin-top:8px"><button class="btn" data-a="wdraw">Draw an area</button></div></div>`
    : `<div class="alert low"><h4>Ships: only inside your area</h4>The globe loads the ships inside the brass outline, so stepping through the days stays quick. The countries keep their sanctions shading everywhere.<div class="row" style="margin-top:8px"><button class="btn" data-a="wall">Show the whole world again</button><button class="btn" data-a="wdraw">Draw a new area</button></div></div>`;
  h += `<p class="sub">Under Layers, <b>The sea by month</b> shades the sea by the share not broadcasting each month, to see the long run at a glance.</p>
  <h3>Hour by hour, around a change</h3><p class="sub">Each window covers a few months either side of a month when sanctions changed and adds the ships broadcasting hour by hour. The Danish straits window follows every tanker by its own positions.</p>
  <ul class="vlist">${WIN_ORDER.map((id) => `<li data-a="scen" data-id="${id}"><b>${esc(WINDOWS[id].short)}</b><small>${esc(WINDOWS[id].when)}</small></li>`).join('')}<li data-a="scen" data-id="world"><b>December 2025</b><small>every sea, where the two records meet</small></li></ul>
  <div class="alert low"><h4>Read this with care</h4>Satellites do not look everywhere every day, so open sea with no points was mostly not looked at. Radar does not look everywhere every month, and less was imaged after one of the two Sentinel-1 satellites stopped working on 23 December 2021. The share not broadcasting also falls worldwide over these years, as transponder coverage grows. Compare a country with the world line on its chart, and read a change as something to look into, not as proof of what caused it.</div>`;
  return h;
}
function yFacts() {
  const G = Years.Y.W.global, j = yMonth();
  return `<div class="fact d"><b>${pct(G.unm[j], G.tot[j])}%</b><span>of radar sightings worldwide not broadcasting, ${esc(monthLabel(j))}</span></div><div class="fact"><b>${nf(SAN.n)}</b><span>sanction cases in force that month</span></div>`;
}
function yCountry(k) {
  const sr = Years.series(k), j = yMonth(), name = yCountryName(k); const { cases } = Years.casesFor(SAN.R, k);
  const inWin = cases.filter((c) => c.b >= Y0 && c.b < Y0 + Years.Y.n).sort((a, b) => a.b - b.b);
  let h = `<h3 id="ycountry">${esc(name)} <button class="link" data-a="ycountry" data-k="">clear</button></h3>
  <p class="sub" id="ycstat">${yCountryStat(k)}</p>
  <div class="ychart"><canvas id="ychart" aria-label="Chart: share of radar sightings not broadcasting in ${esc(name)}'s waters, month by month, with the sanction cases in force"></canvas></div>
  <p class="key"><span><i class="k dark"></i>its waters, share not broadcasting</span><span><i class="k wl"></i>the world</span><span><i class="k bl"></i>cases in force against it</span><span><i class="k tri"></i>a case began</span></p>`;
  if (!sr) h += `<div class="alert low"><h4>No sea of its own in this record</h4>${esc(name)} has no waters within reach of the radar sightings in this record, so only its sanctions are shown.</div>`;
  h += `<h3>Sanctions that began, 2017 to 2025</h3>`;
  if (!inWin.length) return h + '<p class="sub">None in these years.</p>';
  h += '<p class="sub">For each, the share not broadcasting in its waters over the three months before the case began and the three months after. The month itself is left out, because the record gives the month, not the day.</p><ul class="clist">';
  for (const c of inWin) {
    const ba = sr ? Years.beforeAfter(sr, c.b - Y0) : null; const d = ba && ba.b !== null && ba.a !== null ? ba.a - ba.b : null;
    const what = ba ? (ba.thin ? `too few sightings to compare (${nf(ba.bt)} before, ${nf(ba.at)} after)` : `before ${ba.b}% · after ${ba.a}% · <b class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? 'up' : d < 0 ? 'down' : 'no change'}${d ? ' ' + Math.abs(d) + (Math.abs(d) === 1 ? ' point' : ' points') : ''}</b>`) : (sr ? 'too close to the edge of the record to compare' : '');
    h += `<li data-a="ymonth" data-j="${c.b - Y0}"><span class="when">${esc(monShort(c.b - Y0))}</span><b>${esc(c.s)}</b><small>${esc(Years.typesOf(c).join(', '))}</small>${what ? `<em>${what}</em>` : ''}</li>`;
  }
  return h + '</ul><p class="sub">Cases that began in the same month share the same before and after. Select one to go to the first day of that month.</p>';
}
function yCountryStat(k) {
  const sr = Years.series(k), j = yMonth(); const { inForce } = Years.casesFor(SAN.R, k);
  const p = sr ? pct(sr.unm[j], sr.tot[j]) : null;
  return `${esc(monthLabel(j))}: ${sr && sr.tot[j] ? `${nf(sr.tot[j])} radar sightings in its waters, ${p}% not broadcasting` : 'no radar sightings in its waters'} · ${nf(inForce[j])} sanction ${inForce[j] === 1 ? 'case' : 'cases'} in force against it`;
}
function updateYearsPanel() {
  if (S.panel !== 'scenario' || !S.years) return;
  const f = document.getElementById('yfacts'); if (f) f.innerHTML = yFacts();
  const k = Years.Y.sel; if (!k) return; const st = document.getElementById('ycstat'); if (st) st.innerHTML = yCountryStat(k);
  Years.chart(document.getElementById('ychart'), k, yMonth(), SAN.R);
}
const Tracks = makeTracks({ C, scene, render });
S.trk = null;
// bring a tanker into view at a moment: its last position at or before that time
async function flyToTanker(v, t) {
  const T = Tracks.T; if (!T.idx) return; const k = Math.floor(t / 1440); let best = null;
  for (const kk of [k, k - 1]) { const d = await Tracks.day(kk); if (!d) continue; for (let i = 0; i < d.n; i++) if (d.vs[i] === v && d.t[i] <= t + 60 && (!best || d.t[i] > best.t)) best = { t: d.t[i], x: T.X(d.x[i]), y: T.Y(d.y[i]) }; if (best) break; }
  if (best) viewer.camera.flyTo({ destination: C.Cartesian3.fromDegrees(best.x, best.y - 0.12, 60000), orientation: { pitch: C.Math.toRadians(-60) }, duration: 1.4, complete: render });
}
function selectTanker(v) { S.trk = v; Tracks.T.sel = v; if (S.panel !== 'scenario') setPanel('scenario'); else renderPanel(); document.getElementById('app').classList.add('open'); refresh(); requestAnimationFrame(() => { const b = $('#pbody'); if (b) b.scrollTop = 0; }); }
const dayLabel = (k) => fmtDay(k * 1440);
const hrs = (m) => (m >= 90 ? `${Math.round(m / 60)} h` : `${m} min`);
function updateTrkLive() { const el = document.getElementById('trklive'); if (el) el.innerHTML = trkLive(S.trk); }
function trkLive(v) {
  const T = Tracks.T; const on = T.D[v] && T.D[v].show; const g = T.idx.gaps.find((x) => x[0] === v && S.now >= x[1] && S.now < x[4]);
  return g ? `<b class="sil">Silent now</b>, since ${esc(fmtDT(g[1]))}, for ${hrs(g[4] - g[1])} in all` : on ? '<b>Broadcasting</b> at the time shown' : 'Not in the box at the time shown';
}
function pTracks() {
  const w = WINDOWS[S.win], T = Tracks.T, I = T.idx; if (!I) return '<p>Loading the tanker record.</p>';
  const V = I.vessels; const nl = V.filter((v) => v.s).length;
  const lastDay = I.days[I.days.length - 1].d;
  let h = `<div class="eyebrow">Detailed window · every tanker's own positions</div><h2>${esc(w.title)}</h2><p class="sub">${esc(w.where)}</p>`;
  if (S.trk !== null && V[S.trk]) {
    const v = V[S.trk], L = Tracks.listings(v), gs = I.gaps.filter((g) => g[0] === S.trk);
    h += `<div class="alert low trk"><h4>${esc(v.n || 'Unnamed tanker')} <button class="link" data-a="trk" data-v="">close</button></h4>
    <p class="sub">IMO ${esc(v.i || 'not given')} · MMSI ${esc(v.m)}${v.L ? ` · ${nf(v.L)} m` : ''} · ${nf(Math.round(Object.values(v.h || {}).reduce((a, b) => a + b, 0) / 60))} hours with a position in the box</p>
    <p id="trklive">${trkLive(S.trk)}</p>
    ${L.length ? `<p class="sub">On a sanctions list in the OpenSanctions record of 2 August 2026:</p><ul class="clist">${L.map((x) => `<li><span class="when">${esc(x[1])}</span><b>${esc(x[0])}</b><small>${esc(x[2])}</small></li>`).join('')}</ul>` : '<p class="sub">Not matched to a sanctions list in the OpenSanctions record of 2 August 2026.</p>'}
    <h4>Silences in the inner waters</h4>${gs.length ? `<ul class="clist">${gs.map((g) => `<li data-a="trkgo" data-t="${g[1]}"><span class="when">${esc(fmtDT(g[1]).replace(' UTC', ''))}</span><b>silent for ${hrs(g[4] - g[1])}</b><small>from ${g[3].toFixed(2)}°, ${g[2].toFixed(2)}° to ${g[6].toFixed(2)}°, ${g[5].toFixed(2)}°</small></li>`).join('')}</ul>` : '<p class="sub">None: whenever it was under way well inside the box, a position came in at least every two hours.</p>'}</div>`;
  }
  h += `<p>Every tanker in the box, from its own transponder broadcasts as received by Danish coastal stations, one position every three minutes. Press play to watch them move. <b>Brass</b> tankers are on a sanctions list; the line behind each is its last hour. A <b>red ring</b> marks where a tanker went silent: no position for two hours or more while it was in the inner waters the Danish stations cover closely (see the note further down), and at least 2 km further on by the time it was heard again, so it was under way, not tied up. Select a tanker for its record.</p>
  <div class="facts"><div class="fact"><b>${nf(V.length)}</b><span>tankers in the box, ${esc(I.first)} to ${esc(lastDay)}</span></div><div class="fact"><b>${nf(nl)}</b><span>of them on a sanctions list by 2 August 2026</span></div><div class="fact d"><b>${nf(I.gaps.length)}</b><span>silences of two hours or more while under way in the inner waters</span></div><div class="fact"><b>${nf(I.gaps.filter((g) => V[g[0]].s).length)}</b><span>of them by listed tankers</span></div></div>`;
  const lg = I.gaps.map((g, i) => ({ g, i })).filter((x) => V[x.g[0]].s).sort((a, b) => (b.g[4] - b.g[1]) - (a.g[4] - a.g[1])).slice(0, 8).sort((a, b) => a.g[1] - b.g[1]);
  if (lg.length) h += `<h3>Listed tankers going silent</h3><p class="sub">The longest silences by tankers on a sanctions list, in the inner waters. Select one to go to the hour before it fell silent.</p>
  <ul class="clist">${lg.map(({ g }) => `<li data-a="trkgap" data-v="${g[0]}" data-t="${Math.max(1, g[1] - 60)}"><span class="when">${esc(fmtDT(g[1]).replace(' UTC', ''))}</span><b>${esc(V[g[0]].n || V[g[0]].m)}</b><small>silent for ${hrs(g[4] - g[1])}</small></li>`).join('')}</ul>`;
  // tankers listed while this window runs, grouped by the date and the authority that listed them
  const groups = {};
  V.forEach((v, k) => { if (!v.s) return; for (const [au, sd] of Tracks.listings(v)) if (sd >= I.first && sd <= lastDay) { const g = `${sd}|${au}`; const arr = (groups[g] = groups[g] || []); if (!arr.includes(k)) arr.push(k); } });
  const keys = Object.keys(groups).sort();
  if (keys.length) {
    h += `<h3>Tankers listed while this window runs</h3><p class="sub">Grouped by the day and the authority that listed them. For each tanker, the hours it spent in the box and its silences there, before that day and after it. The day itself is left out. A tanker already listed by someone else appears in more than one group.</p>`;
    for (const key of keys) {
      const [d, au] = key.split('|');
      const di = I.days.findIndex((x) => x.d === d); if (di < 0) continue; const rows = groups[key].map((k) => ({ k, v: V[k], ba: Tracks.beforeAfter(k, di) })).sort((a, b) => (b.ba.mb - b.ba.ma) - (a.ba.mb - a.ba.ma));
      const sum = rows.reduce((a, r) => ({ mb: a.mb + r.ba.mb, ma: a.ma + r.ba.ma, hb: a.hb + r.ba.hb, ha: a.ha + r.ba.ha }), { mb: 0, ma: 0, hb: 0, ha: 0 });
      const per = (g, m) => (m >= 600 ? Math.round(g / m * 1000) / 10 : null);
      const pb = per(sum.hb, sum.mb), pa = per(sum.ha, sum.ma);
      h += `<h4>${esc(fmtDay((Date.parse(d + 'T00:00:00Z') - S.t0) / 60000))} · ${esc(au)} · ${rows.length} ${rows.length === 1 ? 'tanker' : 'tankers'}</h4>
      <p class="sub">${(() => { const bo = rows.filter((r) => r.ba.mb > 0 && r.ba.ma === 0).length, ao = rows.filter((r) => r.ba.mb === 0 && r.ba.ma > 0).length, both = rows.filter((r) => r.ba.mb > 0 && r.ba.ma > 0).length; return `<b>${bo}</b> came through the straits before that day and not after it, to ${esc(fmtDay((Date.parse(lastDay + 'T00:00:00Z') - S.t0) / 60000))}; <b>${both}</b> came through both before and after; <b>${ao}</b> only after.`; })()} Together: ${nf(Math.round(sum.mb / 60))} hours in the box before, silent ${pb === null ? 'not enough time to compare' : `for ${pb} hours in every 100`}; ${nf(Math.round(sum.ma / 60))} hours after, silent ${pa === null ? 'not enough time to compare' : `for ${pa} hours in every 100`}.</p>
      <ul class="clist">${rows.map((r) => `<li data-a="trk" data-v="${r.k}"><span class="when">${nf(Math.round(r.ba.mb / 60))} h before<br>${nf(Math.round(r.ba.ma / 60))} h after</span><b>${esc(r.v.n || r.v.m)}</b><small>IMO ${esc(r.v.i)}</small><em>silences before ${r.ba.gb}, after ${r.ba.ga}</em></li>`).join('')}</ul>`;
    }
  }
  const began = Years.casesFor(SAN.R, w.u).cases.filter((x) => { const j = x.b - Y0; return j >= (2025 - 2017) * 12 + 2 && j <= (2025 - 2017) * 12 + 6; }).sort((x, y) => x.b - y.b);
  h += `<h3>Sanctions against ${esc(yCountryName(w.u))} that began around then</h3>
  <ul class="clist">${began.map((x) => `<li><span class="when">${esc(monShort(x.b - Y0))}</span><b>${esc(x.s)}</b><small>${esc(Years.typesOf(x).join(', '))}</small></li>`).join('') || '<li>None recorded.</li>'}</ul>
  <div class="alert low"><h4>Read this window with care</h4>${esc(w.note)} A change after a listing is something to look into, not proof that the listing caused it.</div>
  <div class="row"><button class="btn" data-a="scen" data-id="years">Back to the years</button></div>`;
  return h;
}
// the days in a window when the radar saw the largest share of ships not broadcasting, among days with a usual number of sightings
function winMoments(days) {
  const n = days.map((d) => (d.rm || 0) + (d.ru || 0)); const sorted = n.filter((x) => x > 0).sort((a, b) => a - b); const med = sorted[Math.floor(sorted.length / 2)] || 0;
  const top = days.map((d, k) => ({ k, d, t: n[k], p: n[k] ? d.ru / n[k] : 0 })).filter((x) => x.t >= med * 0.5 && x.t >= 20).sort((a, b) => b.p - a.p).slice(0, 5).sort((a, b) => a.k - b.k);
  if (!top.length) return '';
  return `<h3>Days worth seeing</h3><p class="sub">The five days when the radar saw the largest share of ships not broadcasting, among days with at least half the usual number of sightings. Select one to go there.</p>
  <ul class="clist">${top.map((x) => `<li data-a="trkgo" data-t="${x.k * 1440 + 719}"><span class="when">${esc(fmtDay(x.k * 1440))}</span><b>${Math.round(x.p * 100)}% not broadcasting</b><small>${nf(x.t)} radar sightings in the box</small></li>`).join('')}</ul>`;
}
function pWindow() {
  const w = WINDOWS[S.win], st = S.data.stats, idx = World.W.idx; const c = World.W.counts || {};
  const key = w.key; const days = idx.days; const pre = days.filter((d) => d.d.slice(0, 7) < key), post = days.filter((d) => d.d.slice(0, 7) > key);
  // radar only, so a window where optical images begin part-way through still compares like with like
  const sh = (a) => { const m = a.reduce((x, d) => x + (d.rm || 0), 0), u = a.reduce((x, d) => x + (d.ru || 0), 0); return { n: m + u, p: pct(u, m + u) }; };
  const b = sh(pre), a = sh(post); const [ky, km] = key.split('-').map(Number); const kj = (ky - 2017) * 12 + km - 1;
  const began = Years.casesFor(SAN.R, w.u).cases.filter((x) => x.b - Y0 >= kj - 3 && x.b - Y0 <= kj + 3).sort((x, y) => x.b - y.b);
  return `<div class="eyebrow">Detailed window · from the 2017 to 2025 archive</div><h2>${esc(w.title)}</h2><p class="sub">${esc(w.where)}</p>
  <p>Two records in the brass box. The <b>small yellow dots</b> are ships broadcasting their transponders, hour by hour, with the two hours before fading behind them, so traffic under way reads as short lines that move as you step. The <b>larger points</b> are satellite sightings at each pass: red where a ship was seen but not broadcasting, yellow where it was. The land shows the sanction cases in force each month.</p>
  <div class="facts"><div class="fact"><b>${b.p}%</b><span>of radar sightings in the box not broadcasting before ${esc(monthLabel(kj))}, of ${nf(b.n)}</span></div><div class="fact d"><b>${a.p}%</b><span>not broadcasting after it, of ${nf(a.n)}</span></div></div>
  ${winMoments(days)}
  <h3>Sanctions against ${esc(yCountryName(w.u))} that began around then</h3>
  <ul class="clist">${began.map((x) => `<li><span class="when">${esc(monShort(x.b - Y0))}</span><b>${esc(x.s)}</b><small>${esc(Years.typesOf(x).join(', '))}</small></li>`).join('') || '<li>None recorded.</li>'}</ul>
  <p class="sub">The brass diamonds on the timeline mark the first day of each month in which one began. The record gives the month, not the day.</p>
  <div class="alert low"><h4>Read this window with care</h4>${esc(w.note)} A change in the share is something to look into, not proof of what caused it.</div>
  <div class="row"><button class="btn" data-a="scen" data-id="years">Back to the years</button></div>
  <h3>What the window holds</h3>
  <p class="sub">${nf(st.radar)} radar sightings${st.optical ? ` and ${nf(st.optical)} optical detections` : ''} over ${nf(st.days)} days, read from the archive of daily sightings pulled on 21 and 22 December 2026 and not changed since.</p>`;
}

// ---------- timeline ----------
const tl = $('#tl'); let bins = null;
const LEGEND = $('#legend').innerHTML;
const HLEGEND = '<span><i class="k hr"></i>broadcasting this hour, faded for the two hours before</span>';
const TLEGEND = '<span><i class="k lst"></i>tanker on a sanctions list</span><span><i class="k oth"></i>other tanker</span><span><i class="k sil"></i>tanker silent for 2 hours or more</span><span><i class="k dark"></i>satellite: seen, not broadcasting</span><span><i class="k ais"></i>satellite: seen and matched</span>';
const WLEGEND = '<span><i class="k dark"></i>seen, not broadcasting</span><span><i class="k ais"></i>seen and matched to a transponder</span><span><i class="k tl"></i>tail: heading estimated from the image</span><span><i class="k box"></i>brass box: the Venezuela area</span>';
function buildBins() {
  const D = S.data; const days = Math.ceil(S.tMax / 1440);
  bins = { days, a: new Array(days).fill(0), d: new Array(days).fill(0), p: new Array(days).fill(0), max: 1 };
  for (const x of D.det) { const k = Math.floor(x[0] / 1440); if (k < 0 || k >= days) continue; if (x[4]) bins.a[k] += x[6]; else bins.d[k] += x[6]; }
  for (const p of D.pass) { const k = Math.floor(p[0] / 1440); if (k >= 0 && k < days) bins.p[k]++; }
  for (let i = 0; i < days; i++) bins.max = Math.max(bins.max, bins.a[i] + bins.d[i]);
}
function drawTimeline() {
  if (!bins) return;
  const r = tl.getBoundingClientRect(); const dpr = window.devicePixelRatio || 1;
  if (tl.width !== Math.round(r.width * dpr) || tl.height !== Math.round(r.height * dpr)) { tl.width = Math.round(r.width * dpr); tl.height = Math.round(r.height * dpr); }
  const g = tl.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, top = 9, base = H - 15, bw = W / bins.days;
  g.clearRect(0, 0, W, H);
  if (S.years) return drawYearsTimeline(g, W, H, top, base);
  const x1 = S.now / S.tMax * W, x0 = S.world && S.heat ? monthSpan()[0] / S.tMax * W : Math.max(0, (S.now - S.trail * 60) / S.tMax * W);
  const xEnd = S.world && S.heat ? monthSpan()[1] / S.tMax * W : x1;
  g.fillStyle = 'rgba(201,163,92,.13)'; g.fillRect(x0, top - 3, xEnd - x0, base - top + 3);
  for (let i = 0; i < bins.days; i++) {
    const hA = bins.a[i] / bins.max * (base - top - 4), hD = bins.d[i] / bins.max * (base - top - 4), x = i * bw + 1, w = Math.max(1, bw - 2);
    g.fillStyle = COL.ais; g.globalAlpha = 0.85; g.fillRect(x, base - hA - hD, w, hA);
    g.fillStyle = COL.dark; g.globalAlpha = 0.95; g.fillRect(x, base - hD, w, hD);
    g.globalAlpha = 1;
    if (bins.p[i]) { g.fillStyle = COL.plat; g.fillRect(x, 2, w, 2); }
  }
  g.strokeStyle = '#3a342a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, base + 0.5); g.lineTo(W, base + 0.5); g.stroke();
  g.font = '10px ui-monospace,Menlo,Consolas,monospace'; g.textBaseline = 'top';
  const every = Math.max(1, Math.ceil(bins.days / (W / 78)));
  for (let i = 0; i < bins.days; i += every) {
    const d = dateOf(i * 1440); const lab = `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`; const x = i * bw;
    g.fillStyle = '#5b5345'; g.fillRect(x, base, 1, 4); g.fillStyle = '#8f8773';
    g.fillText(lab, Math.min(x + 3, W - g.measureText(lab).width - 2), base + 4);
  }
  for (const c of (S.win ? winMarks() : S.world ? [] : SCENARIOS[S.id].context)) {
    const m = (Date.parse(c.date + 'T12:00:00Z') - S.t0) / 60000; if (m < 0 || m > S.tMax) continue;
    const x = m / S.tMax * W; g.fillStyle = COL.brass; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4, 4); g.lineTo(x, 8); g.lineTo(x - 4, 4); g.closePath(); g.fill();
  }
  g.strokeStyle = COL.brass; g.lineWidth = 2; g.beginPath(); g.moveTo(x1, 0); g.lineTo(x1, base); g.stroke();
  g.fillStyle = COL.brass; g.beginPath(); g.arc(x1, base, 4.5, 0, 7); g.fill();
}
function setNow(min, quiet) {
  S.now = Math.max(1, Math.min(S.tMax, Math.round(min)));
  refresh(); if (!quiet && (S.panel === 'watch')) renderPanel();
}
let dragging = false;
const tlAt = (ev) => { const r = tl.getBoundingClientRect(); return (ev.clientX - r.left) / r.width * S.tMax; };
tl.addEventListener('pointerdown', (e) => { dragging = true; tl.setPointerCapture(e.pointerId); stop(); setNow(tlAt(e), true); });
tl.addEventListener('pointermove', (e) => { if (dragging) setNow(tlAt(e), true); });
const endDrag = () => { if (dragging) { dragging = false; if (S.panel === 'watch') renderPanel(); } };
tl.addEventListener('pointerup', endDrag); tl.addEventListener('pointercancel', endDrag);
function stop() { S.playing = false; clearInterval(S.timer); $('#play').classList.remove('on'); $('#play').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z" fill="currentColor"/></svg>'; $('#play').setAttribute('aria-label', 'Play the period'); }
function play() {
  if (S.now >= S.tMax) S.now = 0;
  S.playing = true; $('#play').classList.add('on'); $('#play').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>'; $('#play').setAttribute('aria-label', 'Pause');
  const step = () => { if (S.now >= S.tMax) { stop(); if (S.panel === 'watch') renderPanel(); return; } if (S.world && World.W.loading && S.wAll) return; setNow(S.now + S.speed, true); };
  S.timer = setInterval(step, S.speed >= 1440 ? (S.world && S.wAll ? 1100 : 800) : S.world && S.wAll ? 600 : 260);
}
$('#play').addEventListener('click', () => (S.playing ? (stop(), S.panel === 'watch' && renderPanel()) : play()));
$('#speed').addEventListener('change', (e) => { S.speed = +e.target.value; if (S.playing) { stop(); play(); } });
$('#prevDay').addEventListener('click', () => { stop(); setNow(S.now - 1440); });
$('#nextDay').addEventListener('click', () => { stop(); setNow(S.now + 1440); });
$('#trail').addEventListener('change', (e) => { S.trail = +e.target.value; refresh(); });
$('#modeDots').addEventListener('click', () => setHeatMode(false));
$('#modeHeat').addEventListener('click', () => setHeatMode(true));
window.addEventListener('resize', () => { drawTimeline(); render(); });
document.addEventListener('keydown', (e) => {
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === ' ') { e.preventDefault(); $('#play').click(); }
  if (e.key === 'ArrowRight') { stop(); setNow(S.now + (e.shiftKey ? 1440 : S.speed)); }
  if (e.key === 'ArrowLeft') { stop(); setNow(S.now - (e.shiftKey ? 1440 : S.speed)); }
  if (e.key === 'Escape') { if (S.drawing) setDrawing(false); $('#about').hidden = true; }
});


// ---------- the world record ----------
const World = makeWorld({ C, scene, viewer, S, cc, COL, render });
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const TRAILS = { years: [[0, 'off'], [24, 'last 24 hours'], [72, 'last 3 days'], [168, 'last 7 days']], win: [[0, 'off'], [6, 'last 6 hours'], [24, 'last 24 hours'], [72, 'last 3 days'], [168, 'last 7 days'], [100000, 'whole period']], world: [[0, 'off'], [6, 'last 6 hours'], [24, 'last 24 hours'], [48, 'last 2 days'], [72, 'last 3 days']], area: [[0, 'off'], [6, 'last 6 hours'], [24, 'last 24 hours'], [72, 'last 3 days'], [168, 'last 7 days'], [336, 'last 14 days']] };
// steps follow the data: the hourly transponder record is the finest in the windows, so the shortest step is an hour
// (the Danish window holds every ship's own broadcast positions, so it also offers quarter-hour steps)
function setSpeedOptions(value) {
  const opts = S.years ? [[360, '6 h a step'], [1440, '1 day a step'], [10080, '1 week a step']] : [[60, '1 h a step'], [180, '3 h a step'], [360, '6 h a step'], [720, '12 h a step'], [1440, '1 day a step']];
  if (S.win && WINDOWS[S.win].tracks) opts.unshift([5, '5 min a step'], [10, '10 min a step'], [15, '15 min a step']);
  const sp = $('#speed'); sp.innerHTML = opts.map(([v, l]) => `<option value="${v}">${l}</option>`).join(''); sp.value = String(value); S.speed = +sp.value;
}
function setTrailOptions(kind, value) { const t = $('#trail'); t.innerHTML = TRAILS[kind].map(([v, l]) => `<option value="${v}">${l}</option>`).join(''); t.value = String(value); S.trail = value; }
const wDay = () => Math.max(0, Math.floor((S.now - 1) / 1440));
function monthSpan() { const d = dateOf(S.now - 1); const a = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1), b = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); return [Math.max(0, (a - S.t0) / 60000), Math.min(S.tMax, (b - S.t0) / 60000)]; }
const monthKey = () => { const d = dateOf(S.now - 1); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`; };
const monthName = () => { const d = dateOf(S.now - 1); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
async function refreshWorld() {
  updateSanctions();
  const k = S.now; $('#nowDate').textContent = S.heat ? monthName() : fmtDay(S.now - 1);
  drawTimeline();
  if (S.heat) {
    $('#nowSub').textContent = 'whole month · loading';
    const key = monthKey(); await World.show(S.now, 0);
    let h = null; try { h = await World.setHeat(key); } catch (e) { console.warn('[sw] heat', e); }
    if (key !== monthKey() || !S.heat) return;
    $('#nowSub').textContent = h ? (narrow() ? `${nf(h.total)} unmatched radar returns` : `whole month · ${nf(h.total)} radar returns with no transponder match, in ${nf(h.cells)} squares`) : 'no heat grid for this month';
    $('#heatNote').innerHTML = `<b>Heat layer · ${esc(monthName())}.</b> Radar sightings that matched no transponder, added up over the whole month. Each square is about 11 km across. Brighter means more. It shows where, not which ships, and it leaves out optical images.`;
    render(); return;
  }
  await World.setHeat(null);
  const empty = !S.area && !S.wAll; $('#wprompt').hidden = !empty || !!S.poly || S.promptOff;
  if (empty) { await World.show(S.now, 0); $('#nowSub').textContent = narrow() ? 'draw an area to load it' : 'no ships loaded · draw an area to load its sightings'; render(); return; }
  $('#nowSub').textContent = 'loading';
  const [ok, hb] = await Promise.all([World.show(S.now, S.trail * 60), World.showHourly(S.now, S.layers.hourly), Tracks.show(S.now, S.layers.tracks)]); if (!ok || k !== S.now) return;
  const c = World.W.counts; const TT = Tracks.T;
  const hs = TT.idx && S.layers.tracks ? (narrow() ? ` · ${nf(TT.shown)} tankers · ${nf(TT.silent)} silent` : ` · ${nf(TT.shown)} tankers broadcasting, ${nf(TT.silent)} silent`) : World.H.base && S.layers.hourly ? (narrow() ? ` · ${nf(hb)} broadcasting` : ` · ${nf(hb)} broadcasting this hour`) : '';
  if (S.trk !== null && S.trk !== undefined && S.panel === 'scenario') updateTrkLive();
  $('#nowSub').textContent = c.missing && !c.seen ? 'this day is not in the record' : !S.trail ? (narrow() ? `${hhmm(S.now)} · satellite off${hs}` : `${hhmm(S.now)} UTC · satellite sightings off${hs}`) : narrow() ? `${hhmm(S.now)} · ${nf(c.seen)} seen · ${nf(c.dark)} dark${hs}` : `${hhmm(S.now)} UTC · satellite: ${nf(c.seen)} seen, ${nf(c.dark)} not broadcasting${hs}`;
}
function setHeatMode(on) {
  S.heat = on; stop(); if (on) { cancelPoly(); $('#wprompt').hidden = true; } $('#modeDots').classList.toggle('on', !on); $('#modeHeat').classList.toggle('on', on); $('#heatNote').hidden = !on;
  $('#legend').innerHTML = on ? '<span><i class="k heat"></i>radar sightings with no transponder match, per 11 km square, whole month</span><span><i class="k box"></i>brass box: the Venezuela area</span>' : (S.world ? WLEGEND : LEGEND); legendSan();
  refresh(); if (S.panel === 'scenario') renderPanel();
}
async function loadWorld(first, win) {
  stop(); leaveYears(); const was = S.win; S.id = win || 'world'; S.win = win || null; S.world = true; S.heat = false;
  $('#loading').classList.remove('off');
  [...$('#scen').children].forEach((b) => b.classList.toggle('on', b.dataset.id === S.id));
  try { $('#scen').querySelector('.on').scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* older browsers */ }
  World.setSource(ARCHIVE, win ? WINDOWS[win].from : '2025-12-08', win ? WINDOWS[win].to : '2025-12-31');
  World.setHourly(win && !WINDOWS[win].tracks ? `${WIN_DATA}hourly/${win}/` : null); setSpeedOptions(win ? (WINDOWS[win].tracks ? 15 : 60) : 360);
  if (win && WINDOWS[win].tracks) { try { await Tracks.load(`${WIN_DATA}tracks/${WINDOWS[win].tracks}/`); } catch (e) { console.warn('[sw] tracks', e); } } else Tracks.clear();
  if (win) { const b = WINDOWS[win].sat || WINDOWS[win].box; S.area = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]; S.wAll = false; }
  else if (was) { S.area = null; S.wAll = false; }
  document.getElementById('app').classList.toggle('is-window', !!win);
  if (!SAN.R) await updateSanctions(true);
  S.trk = null; await Years.load();
  let idx = await World.index();
  // a window counts only the sightings inside its own box, kept beside the windows' other files
  if (win) {
    const cn = await (await fetch(`${WIN_DATA}counts/${win}.json`)).json(); const by = new Map(cn.days.map((d) => [d.d, d]));
    const days = idx.days.map((d) => ({ ...d, ...(by.get(d.d) || { m: 0, u: 0, rm: 0, ru: 0 }) }));
    const sum = (f) => days.reduce((a, d) => a + f(d), 0); const radar = sum((d) => d.rm + d.ru), all = sum((d) => d.m + d.u);
    idx = World.W.idx = { ...idx, days, stats: { ...idx.stats, all, radar, optical: all - radar, unmatched: sum((d) => d.u) } };
  }
  S.data = { id: 'world', bbox: [-180, -80, 180, 80], window: [idx.days[0].d, idx.days[idx.days.length - 1].d], accessed: idx.accessed, det: [], ves: [], ev: [], pass: [], obs: [], stats: idx.stats };
  S.t0 = Date.parse(idx.days[0].d + 'T00:00:00Z'); S.tMax = idx.days.length * 1440;
  S.sel = null; S.vessel = null; S.watch = null; S.picture = null; S.passSel = null;
  buildScene();
  bins = { days: idx.days.length, a: idx.days.map((d) => d.m), d: idx.days.map((d) => d.u), p: idx.days.map(() => 0), max: Math.max(1, ...idx.days.map((d) => d.m + d.u)) };
  S.now = 720;
  // a window opens on its month of change (or its own opening moment), not on its first quiet day
  if (win) { const W0 = WINDOWS[win]; const at = Date.parse((W0.open || W0.key + '-01T12:00') + ':00Z'); if (at > S.t0) S.now = Math.min(S.tMax, Math.round((at - S.t0) / 60000)); }
  World.setArea(S.area, S.wAll); setTrailOptions(S.wAll ? 'world' : 'area', S.wAll ? 24 : win && WINDOWS[win].tracks ? 6 : 72); document.getElementById('app').classList.add('is-world'); drawArea();
  $('#drawBtn').lastChild.textContent = 'Draw an area';
  $('#modeDots').classList.add('on'); $('#modeHeat').classList.remove('on'); $('#heatNote').hidden = true;
  $('#legend').innerHTML = !win ? WLEGEND : WINDOWS[win].tracks ? TLEGEND : WLEGEND.replace('the Venezuela area', 'edge of this window') + HLEGEND; legendSan();
  try { history.replaceState(null, '', '#' + S.id); } catch (e) { /* file:// */ }
  document.title = win ? `Shadow and Sanctions Watch — ${WINDOWS[win].title} · Christopher Farmer` : 'Shadow and Sanctions Watch — December 2025 · Christopher Farmer';
  home(first ? 3.2 : 1.8); await refreshWorld(); setPanel('scenario', true);
  setTimeout(() => $('#loading').classList.add('off'), 250);
}
function leaveWorld() { if (!S.world) return; S.win = null; S.trk = null; Tracks.clear(); World.setHourly(null); document.getElementById('app').classList.remove('is-window'); cancelPoly(); clearEnt('area'); clearEnt('areaFill'); $('#wprompt').hidden = true; $('#drawBtn').lastChild.textContent = 'Draw a watch area'; World.clear(); S.world = false; S.heat = false; document.getElementById('app').classList.remove('is-world'); $('#heatNote').hidden = true; $('#legend').innerHTML = LEGEND; legendSan(); setTrailOptions('win', 72); }

// ---------- scenario ----------
async function loadScenario(id, first) {
  if (id === 'years') return loadYears(first);
  if (WINDOWS[id]) return loadWorld(first, id);
  if (id === 'world') return loadWorld(first);
  leaveWorld();
  stop(); S.id = id; const meta = SCENARIOS[id];
  $('#loading').classList.remove('off');
  [...$('#scen').children].forEach((b) => b.classList.toggle('on', b.dataset.id === id));
  const D = await (await fetch(`data/${id}.json`)).json();
  S.data = D; S.t0 = Date.parse(D.window[0] + 'T00:00:00Z'); S.tMax = Math.round((Date.parse(D.window[1] + 'T00:00:00Z') - S.t0) / 60000) + 1440;
  S.sel = null; S.vessel = null; S.watch = null; S.picture = null; S.passSel = null; S.vq = ''; S.vf = 'all';
  D.obs = D.ves.map(() => ({ det: [], ev: [] }));
  D.det.forEach((d, i) => { if (d[7] >= 0) D.obs[d[7]].det.push(i); });
  D.ev.forEach((e, i) => { if (e[5] >= 0) D.obs[e[5]].ev.push(i); if (e[7] >= 0) D.obs[e[7]].ev.push(i); });
  buildScene(); buildBins();
  S.now = Math.min(S.tMax, Math.round((Date.parse(meta.open + 'Z') - S.t0) / 60000));
  S.trail = 72; $('#trail').value = '72';
  try { history.replaceState(null, '', '#' + id); } catch (e) { /* file:// */ }
  document.title = `Shadow Watch — ${meta.title} · Christopher Farmer`;
  home(first ? 3.2 : 1.8);
  refresh(); setPanel('scenario', true);
  setTimeout(() => $('#loading').classList.add('off'), 250);
}
function home(dur = 1.6) {
  if (S.win) { const [w, s, e, n] = WINDOWS[S.win].box; const px = (e - w) * 0.2, py = (n - s) * 0.3, low = narrow() ? (n - s) * 1.1 : 0; viewer.camera.flyTo({ destination: C.Rectangle.fromDegrees(w - px, s - py - low, e + px, n + py), duration: dur, complete: render }); return; }
  if (S.years) { viewer.camera.flyTo({ destination: C.Cartesian3.fromDegrees(narrow() ? 45 : 38, 25, narrow() ? 2.4e7 : 1.9e7), duration: dur, complete: render }); return; }
  if (S.world) { viewer.camera.flyTo({ destination: C.Cartesian3.fromDegrees(narrow() ? 60 : 55, 22, narrow() ? 2.3e7 : 1.75e7), duration: dur, complete: render }); return; }
  const [w, s, e, n] = S.data.bbox; const px = (e - w) * 0.35, py = (n - s) * 0.45; const low = narrow() ? (n - s) * 1.1 : 0;
  viewer.camera.flyTo({ destination: C.Rectangle.fromDegrees(w - px, s - py - low, e + px, n + py), duration: dur, complete: render });
}
$('#homeBtn').addEventListener('click', () => home());

// ---------- picking ----------
const handler = new C.ScreenSpaceEventHandler(scene.canvas);
handler.setInputAction((m) => {
  if (S.poly) { addVertex(m.position); return; }
  if (S.years) { pickCountry(m.position); return; }
  if (S.drawing) return;
  const hit = scene.pick(m.position);
  if (hit && hit.id && hit.id.k) { select(hit.id); } else if (S.sel) { S.sel = null; clearEnt('sel'); renderPanel(); render(); }
}, C.ScreenSpaceEventType.LEFT_CLICK);
handler.setInputAction((m) => {
  if (S.drawing) return; const hit = scene.pick(m.endPosition);
  scene.canvas.style.cursor = hit && hit.id && hit.id.k ? 'pointer' : '';
}, C.ScreenSpaceEventType.MOUSE_MOVE);
function select(id) {
  if (id.k === 'trk' || id.k === 'gap') { selectTanker(id.k === 'trk' ? id.v : Tracks.T.idx.gaps[id.g][0]); return; }
  S.sel = id; const D = S.data; const wr = id.k === 'w' ? World.record(id) : null; if (id.k === 'w' && !wr) return;
  const row = wr ? null : id.k === 'det' ? D.det[id.i] : D.ev[id.i];
  const lon = wr ? wr.lon : id.k === 'det' ? row[1] : row[3], lat = wr ? wr.lat : id.k === 'det' ? row[2] : row[4];
  clearEnt('sel');
  ents.sel = viewer.entities.add({ position: C.Cartesian3.fromDegrees(lon, lat, 40), point: { pixelSize: 22, color: cc('#fff', 0.02), outlineColor: cc(COL.brass, 1), outlineWidth: 2 } });
  S.panel = 'selected'; document.getElementById('app').classList.add('open'); renderPanel(); render();
}
function showVessel(vi, fly) {
  const D = S.data; S.vessel = vi; clearEnt('track');
  const o = D.obs[vi]; const pts2 = [];
  o.det.forEach((i) => pts2.push([D.det[i][0], D.det[i][1], D.det[i][2]]));
  o.ev.forEach((i) => pts2.push([D.ev[i][1], D.ev[i][3], D.ev[i][4]]));
  pts2.sort((a, b) => a[0] - b[0]);
  if (pts2.length > 1) ents.track = viewer.entities.add({ polyline: { positions: C.Cartesian3.fromDegreesArrayHeights(pts2.flatMap((p) => [p[1], p[2], 60])), width: 2, arcType: C.ArcType.RHUMB, material: new C.PolylineDashMaterialProperty({ color: cc(COL.slate, 0.95), dashLength: 12 }) } });
  if (fly && pts2.length) {
    const xs = pts2.map((p) => p[1]), ys = pts2.map((p) => p[2]); const pad = 0.25;
    viewer.camera.flyTo({ destination: C.Rectangle.fromDegrees(Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad), duration: 1.4, complete: render });
    S.trail = 100000; $('#trail').value = '100000'; S.now = S.tMax; refresh();
  }
  render();
}

// ---------- drawing a watch area ----------
function setDrawing(on) {
  S.drawing = on; $('#drawBtn').classList.toggle('on', on);
  scene.screenSpaceCameraController.enableInputs = !on; scene.canvas.style.cursor = on ? 'crosshair' : '';
  const h = $('#hint'); h.hidden = !on; h.textContent = 'Press and drag across the water to draw a watch area';
  if (on) document.getElementById('app').classList.remove('open');
  if (!on) clearEnt('draft');
}
$('#drawBtn').addEventListener('click', () => { if (S.world) { if (S.poly) cancelPoly(); else startPoly(); } else setDrawing(!S.drawing); });
let dStart = null, dRect = null;
const carto = (p) => { const c = viewer.camera.pickEllipsoid(p, scene.globe.ellipsoid); if (!c) return null; const g = C.Cartographic.fromCartesian(c); return [C.Math.toDegrees(g.longitude), C.Math.toDegrees(g.latitude)]; };
handler.setInputAction((m) => { if (!S.drawing) return; dStart = carto(m.position); dRect = null; }, C.ScreenSpaceEventType.LEFT_DOWN);
handler.setInputAction((m) => {
  if (S.poly) { if (S.poly.length) drawDraft(carto(m.endPosition)); return; }
  if (!S.drawing || !dStart) return; const p = carto(m.endPosition); if (!p) return;
  dRect = [Math.min(dStart[0], p[0]), Math.min(dStart[1], p[1]), Math.max(dStart[0], p[0]), Math.max(dStart[1], p[1])];
  clearEnt('draft');
  ents.draft = viewer.entities.add({ polyline: { positions: ring(...dRect), width: 2, arcType: C.ArcType.RHUMB, material: new C.PolylineDashMaterialProperty({ color: cc(COL.brass), dashLength: 10 }) } });
  render();
}, C.ScreenSpaceEventType.MOUSE_MOVE);
handler.setInputAction(() => {
  if (!S.drawing) return; const r = dRect; dStart = null; dRect = null;
  if (!r || (r[2] - r[0]) < 0.004 || (r[3] - r[1]) < 0.004) { $('#hint').textContent = 'That was too small to read. Press and drag a wider box.'; return; }
  setDrawing(false); setWatch(r);
}, C.ScreenSpaceEventType.LEFT_UP);


// ---------- world: click round an area, and only that area is loaded ----------
const closed = (p) => C.Cartesian3.fromDegreesArray([...p, p[0]].flat());
function polyHint() {
  const n = S.poly ? S.poly.length : 0; $('#polybar').hidden = !S.poly; if (!S.poly) return;
  $('#polyMsg').textContent = n === 0 ? 'Click to place the first corner. Drag to move the globe.' : n < 3 ? 'Click to place the next corner. Drag still moves the globe.' : 'Add more corners, or finish the shape';
  $('#polyDone').disabled = n < 3; $('#polyUndo').disabled = n === 0;
}
function drawDraft(extra) {
  clearEnt('draft'); clearEnt('draftPts'); if (!S.poly || !S.poly.length) { render(); return; }
  if (extra) { const l = S.poly[S.poly.length - 1]; while (extra[0] - l[0] > 180) extra[0] -= 360; while (extra[0] - l[0] < -180) extra[0] += 360; }
  const p = extra ? [...S.poly, extra] : S.poly;
  if (p.length > 1) ents.draft = viewer.entities.add({ polyline: { positions: p.length > 2 ? closed(p) : C.Cartesian3.fromDegreesArray(p.flat()), width: 2, arcType: C.ArcType.RHUMB, material: new C.PolylineDashMaterialProperty({ color: cc(COL.brass), dashLength: 10 }) } });
  ents.draftPts = S.poly.map((q, i) => viewer.entities.add({ position: C.Cartesian3.fromDegrees(q[0], q[1], 30), point: { pixelSize: i === 0 ? 11 : 8, color: cc(i === 0 ? COL.brass : '#fff', 0.95), outlineColor: cc('#000', 0.8), outlineWidth: 1 } }));
  render();
}
function startPoly() { stop(); if (S.heat) setHeatMode(false); S.poly = []; $('#wprompt').hidden = true; $('#drawBtn').classList.add('on'); if (narrow()) document.getElementById('app').classList.remove('open'); polyHint(); }
function cancelPoly() { if (!S.poly) return; S.poly = null; clearEnt('draft'); clearEnt('draftPts'); $('#drawBtn').classList.remove('on'); scene.canvas.style.cursor = ''; polyHint(); if (S.world && !S.heat) $('#wprompt').hidden = !!S.area || S.wAll || S.promptOff; render(); }
function addVertex(pos) {
  const c = carto(pos); if (!c || !S.poly) return; const n = S.poly.length;
  if (n) { while (c[0] - S.poly[n - 1][0] > 180) c[0] -= 360; while (c[0] - S.poly[n - 1][0] < -180) c[0] += 360; }   // keep going the short way round, so a shape can cross the 180° meridian
  if (n) { const l = S.poly[n - 1]; if (Math.abs(l[0] - c[0]) < 1e-4 && Math.abs(l[1] - c[1]) < 1e-4) return; }   // the second half of a double click
  if (n >= 3) { const f = C.SceneTransforms.worldToWindowCoordinates(scene, C.Cartesian3.fromDegrees(S.poly[0][0], S.poly[0][1])); if (f && Math.hypot(f.x - pos.x, f.y - pos.y) < 16) { finishPoly(); return; } }
  S.poly.push(c); drawDraft(); polyHint();
}
function finishPoly() { if (!S.poly || S.poly.length < 3) return; const p = S.poly; cancelPoly(); setArea(p); }
function drawArea() {
  clearEnt('area'); clearEnt('areaFill'); if (!S.area) return;
  // where a window's satellite sightings cover a wider region, the brass outline marks the window's own box
  const W0 = S.win && WINDOWS[S.win]; const ob = W0 && W0.sat ? W0.box : null; const outline = ob ? [[ob[0], ob[1]], [ob[2], ob[1]], [ob[2], ob[3]], [ob[0], ob[3]]] : S.area;
  ents.area = viewer.entities.add({ polyline: { positions: closed(outline), width: 2.2, arcType: C.ArcType.RHUMB, material: cc(COL.brass, 0.95) } });
}
function setArea(poly, fly = true) {
  S.area = poly; S.wAll = false; World.setArea(poly, false); drawArea(); if (S.years) setTrailOptions('years', S.trail || 72); else setTrailOptions('area', 72); $('#wprompt').hidden = true;
  if (fly && poly) { const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]); const px = (Math.max(...xs) - Math.min(...xs)) * 0.25 + 0.05, py = (Math.max(...ys) - Math.min(...ys)) * 0.25 + 0.05; viewer.camera.flyTo({ destination: C.Rectangle.fromDegrees(Math.min(...xs) - px, Math.min(...ys) - py, Math.max(...xs) + px, Math.max(...ys) + py), duration: 1.3, complete: render }); }
  S.sel = null; clearEnt('sel'); refresh(); if (S.panel === 'scenario' || S.panel === 'selected') { S.panel = 'scenario'; renderPanel(); }
}
function clearArea() { if (S.years) { loadWholeWorld(); return; } stop(); S.area = null; S.wAll = false; World.setArea(null, false); drawArea(); S.sel = null; clearEnt('sel'); refresh(); renderPanel(); }
function loadWholeWorld() { stop(); S.area = null; S.wAll = true; World.setArea(null, true); drawArea(); if (S.years) setTrailOptions('years', S.trail || 72); else setTrailOptions('world', 24); $('#wprompt').hidden = true; refresh(); renderPanel(); }
$('#polyDone').addEventListener('click', finishPoly);
$('#polyUndo').addEventListener('click', () => { if (S.poly && S.poly.length) { S.poly.pop(); drawDraft(); polyHint(); } });
$('#polyCancel').addEventListener('click', cancelPoly);
$('#wpDraw').addEventListener('click', startPoly);
$('#wpClose').addEventListener('click', () => { S.promptOff = true; $('#wprompt').hidden = true; });
handler.setInputAction(() => { if (S.poly && S.poly.length >= 3) finishPoly(); }, C.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);

// ---------- zoom slider ----------
const zs = $('#zoom'); const ZMIN = Math.log(3e3), ZMAX = Math.log(2.6e7);
const camH = () => viewer.camera.positionCartographic.height;
function zoomTo(h) { const d = camH() - h; if (Math.abs(d) < 1) return; if (d > 0) viewer.camera.zoomIn(d); else viewer.camera.zoomOut(-d); render(); }
zs.addEventListener('input', () => zoomTo(Math.exp(ZMAX - (zs.value / 1000) * (ZMAX - ZMIN))));
$('#zoomIn').addEventListener('click', () => zoomTo(Math.max(3e3, camH() * 0.6)));
$('#zoomOut').addEventListener('click', () => zoomTo(Math.min(2.6e7, camH() * 1.6)));
viewer.camera.percentageChanged = 0.02;
viewer.camera.changed.addEventListener(() => { if (document.activeElement !== zs) zs.value = String(Math.round((ZMAX - Math.log(Math.max(3e3, Math.min(2.6e7, camH())))) / (ZMAX - ZMIN) * 1000)); });

function setWatch(r) {
  S.watch = r; S.passSel = null; clearEnt('watch'); clearEnt('watchFill');
  if (r) {
    ents.watch = viewer.entities.add({ polyline: { positions: ring(...r), width: 2, arcType: C.ArcType.RHUMB, material: new C.PolylineDashMaterialProperty({ color: cc(COL.brass), dashLength: 10 }) } });
    ents.watchFill = viewer.entities.add({ rectangle: { coordinates: C.Rectangle.fromDegrees(...r), material: cc(COL.brass, 0.07), height: 5 } });
  }
  if (r) { const px = (r[2] - r[0]) * 0.9 + 0.05, py = (r[3] - r[1]) * 0.9 + 0.05; viewer.camera.flyTo({ destination: C.Rectangle.fromDegrees(r[0] - px, r[1] - py, r[2] + px, r[3] + py), duration: 1.2, complete: render }); }
  analyse(); S.panel = 'watch'; document.getElementById('app').classList.add('open');
  [...document.querySelectorAll('.rail button')].forEach((b) => b.classList.toggle('on', b.dataset.p === 'watch'));
  renderPanel(); refresh();
}
const ptIn = (lon, lat, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) c = !c; } return c; };
function analyse() {
  const D = S.data, r = S.watch; S.picture = null; if (!r) return;
  const dets = [];
  D.det.forEach((d, i) => {
    if (d[1] < r[0] || d[1] > r[2] || d[2] < r[1] || d[2] > r[3] || !detVisible(d)) return;
    for (let k = 0; k < d[6]; k++) dets.push({ detection_id: `${String(i).padStart(6, '0')}-${k}`, lat: d[2], lon: d[1], observed_at: iso(d[0]), matched: !!d[4], length_m: d[5] || null, size_basis: d[5] ? 'measured' : null, src: d[3], idx: i });
  });
  const pic = shadowPicture(dets, { cargo: S.cargo, referenceM: S.refM || null, epsKm: DEFAULT_EPS_KM });
  const corners = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]];
  const rows = pic.passes.map((p) => {
    const t = Math.round((Date.parse(p.pass_at) - S.t0) / 60000); const src = dets.find((x) => x.observed_at.slice(0, 13) === p.pass_key).src;
    let cover = src === 1 ? 'not known' : 'part';
    if (src === 0) { const sc = D.pass.filter((q) => Math.abs(q[0] - t) <= 90); if (sc.some((q) => corners.every((c) => ptIn(c[0], c[1], q[2])))) cover = 'whole area'; }
    return { t, src, cover, p, empty: false };
  });
  // radar scenes that covered the whole area but have no published detection inside it
  const have = rows.filter((x) => x.src === 0).map((x) => x.t);
  if (S.layers.radar) for (const q of D.pass) { if (!corners.every((c) => ptIn(c[0], c[1], q[2]))) continue; if (have.some((t) => Math.abs(t - q[0]) <= 90)) continue; have.push(q[0]); rows.push({ t: q[0], src: 0, cover: 'whole area', p: null, empty: true }); }
  rows.sort((a, b) => a.t - b.t);
  // change rule, like with like: same sensor, and never against a pass with nothing published
  const alerts = []; const last = {};
  for (const x of rows) {
    if (x.empty) continue; const pv = last[x.src];
    if (pv) {
      const dR = x.p.returns - pv.p.returns, dD = x.p.dark - pv.p.dark;
      if (Math.abs(dR) >= Math.max(3, Math.ceil(pv.p.returns / 2)) || Math.abs(dD) >= 3) alerts.push({ from: pv, to: x, dR, dD, weak: x.cover !== 'whole area' || pv.cover !== 'whole area' });
    }
    last[x.src] = x;
  }
  S.picture = { pic, rows, alerts, n: dets.length };
}
function currentRow() {
  const P = S.picture; if (!P) return null; const live = P.rows.filter((x) => !x.empty);
  if (S.passSel != null) return live.find((x) => x.t === S.passSel) || null;
  let best = null; for (const x of live) if (x.t <= S.now) best = x; return best || live[0] || null;
}
function drawShadows() {
  clearEnt('shadows'); const P = S.picture; if (!P || !S.watch) return; const row = currentRow(); if (!row) return;
  for (const c of row.p.clusters) {
    if (c.returns < 2) continue;
    ents.shadows.push(viewer.entities.add({ position: C.Cartesian3.fromDegrees(c.lon, c.lat, 30), ellipse: { semiMajorAxis: Math.max(600, c.radius_km * 1000 + 500), semiMinorAxis: Math.max(600, c.radius_km * 1000 + 500), height: 30, fill: false, outline: true, outlineColor: cc(COL.plat, 0.95), outlineWidth: 2 } }));
  }
  const byId = new Map(); P.pic.passes.forEach((p) => p.clusters.forEach((c) => byId.set(c.shadow_id, c)));
  for (const t of P.pic.tracks) {
    const pos = t.shadow_ids.map((id) => byId.get(id)).filter(Boolean).flatMap((c) => [c.lon, c.lat, 40]);
    if (pos.length >= 6) ents.shadows.push(viewer.entities.add({ polyline: { positions: C.Cartesian3.fromDegreesArrayHeights(pos), width: 1.6, arcType: C.ArcType.RHUMB, material: new C.PolylineDashMaterialProperty({ color: cc(COL.slate, 0.9), dashLength: 10 }) } }));
  }
}

// ---------- panels ----------
const TYPES = ['Loitering', 'Meeting at sea', 'Transponder gap'];
function setPanel(p, keepClosed) {
  S.panel = p; const app = document.getElementById('app');
  [...document.querySelectorAll('.rail button')].forEach((b) => b.classList.toggle('on', b.dataset.p === p));
  if (!keepClosed) app.classList.add('open'); renderPanel();
}
document.querySelectorAll('.rail button').forEach((b) => b.addEventListener('click', () => {
  const app = document.getElementById('app');
  if (S.panel === b.dataset.p && app.classList.contains('open') && window.matchMedia('(max-width:860px)').matches) { app.classList.remove('open'); return; }
  setPanel(b.dataset.p);
}));
$('#grab').addEventListener('click', () => document.getElementById('app').classList.toggle('open'));

function vesselName(v) { return v.n || (v.listed && v.listed.as) || (v.imo ? `IMO ${v.imo}` : v.mmsi ? `MMSI ${v.mmsi}` : 'Unnamed vessel'); }
function vesselCard(vi, compact) {
  const v = S.data.ves[vi]; if (!v) return '';
  const bits = [v.flag && `Flag ${esc(v.flag)}`, v.imo && `IMO ${esc(v.imo)}`, v.mmsi && `MMSI ${esc(v.mmsi)}`].filter(Boolean).join(' · ');
  let h = `<b>${esc(vesselName(v))}</b><span class="m">${bits || 'No registry details in the record'}</span>`;
  if (v.type) h += `<span class="tag">${esc(v.type)}</span>`;
  if (v.gt) h += `<span class="tag">${nf(v.gt)} GT</span>`;
  if (v.listed) h += `<span class="tag listed">On a sanctions list</span>`;
  if (compact) return h;
  if (v.aka && v.aka.length) h += `<p class="sub">Also recorded as: ${v.aka.map(esc).join(', ')}</p>`;
  if (v.flags && v.flags.length > 1) h += `<p class="sub">Flags recorded over time: ${v.flags.map(esc).join(', ')}</p>`;
  if (v.listed) {
    const names = v.listed.ds.map((d) => LISTS[d] || d);
    h += `<div class="alert"><h4>Appears on ${names.length} published list${names.length > 1 ? 's' : ''}</h4>${names.map(esc).join('; ')}.${v.listed.as && v.listed.as !== v.n ? ` Listed under the name ${esc(v.listed.as)}.` : ''}<small>Matched on IMO number against the OpenSanctions snapshot of 2 August 2026. The listing may be later than the dates shown on the globe. This is a list match, not a finding about what the vessel was doing here.</small></div>`;
  }
  return h;
}
const WHY = `<div class="note"><b>Why a ship can be seen but not matched</b><br>The transponder was switched off. Or the vessel is small enough not to need one. Or the signal was broadcast but not received, which is common in crowded water. Or satellite navigation was being jammed or spoofed, so the broadcast position was wrong. Or the return is a platform, a buoy or image noise rather than a ship. The record cannot say which.</div>`;

function candidates(i) {
  const D = S.data, d = D.det[i]; const best = new Map();
  const consider = (vi, t, lon, lat, how) => {
    if (vi < 0) return; const dh = (t - d[0]) / 60; if (Math.abs(dh) > 48) return;
    const km = haversineKm([d[1], d[2]], [lon, lat]); if (km > Math.max(3, 25 * 1.852 * Math.abs(dh))) return;
    const score = km + Math.abs(dh) * 4; const b = best.get(vi); if (!b || score < b.score) best.set(vi, { vi, km, dh, how, score });
  };
  D.det.forEach((x) => { if (x[4] && x[7] >= 0) consider(x[7], x[0], x[1], x[2], x[3] ? 'optical match' : 'radar match'); });
  D.ev.forEach((e) => { const mid = (e[1] + e[2]) / 2; const t = d[0] >= e[1] && d[0] <= e[2] ? d[0] : mid; consider(e[5], t, e[3], e[4], TYPES[e[0]].toLowerCase()); });
  return [...best.values()].sort((a, b) => a.score - b.score).slice(0, 6);
}

function pScenario() {
  if (S.years) return pYears();
  if (S.win && WINDOWS[S.win].tracks) return pTracks();
  if (S.win) return pWindow();
  if (S.world) return pWorld();
  const m = SCENARIOS[S.id], st = S.data.stats;
  const dark = st.radar_unmatched + st.optical_unmatched, all = st.radar_returns + st.optical;
  return `<div class="eyebrow">Scenario · frozen record</div><h2>${esc(m.title)}</h2><p class="sub">${esc(m.where)}</p>
  <p>${m.intro}</p>
  <div class="facts">
    <div class="fact d"><b>${nf(dark)}</b><span>detections with no transponder match, of ${nf(all)}</span></div>
    <div class="fact"><b>${nf(st.optical_unmatched_120)}</b><span>of those were measured at 120 m or longer</span></div>
    <div class="fact a"><b>${nf(st.vessels)}</b><span>identified vessels in the record</span></div>
    <div class="fact"><b>${nf(st.listed)}</b><span>of them appear on a sanctions list</span></div>
  </div>
  <div class="row"><button class="btn primary" data-a="draw">Draw a watch area</button><button class="btn" data-a="goto" data-p="vessels">Browse the vessels</button></div>
  ${m.caveat ? `<div class="alert low"><h4>Read this window with care</h4>${m.caveat}</div>` : ''}
  <h3>What was happening</h3>
  <ul class="ctx">${m.context.map((c) => `<li><time>${esc(c.label)}</time>${esc(c.text)} <cite>Source: <a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.src)}</a></cite></li>`).join('')}</ul>
  <p class="sub">The brass diamonds on the timeline mark these dates. They are context from published reporting, not part of the detection record.</p>
  <h3>What the record holds</h3>
  <p class="sub">${nf(st.radar_returns)} radar returns in ${nf(st.radar_cells)} cells from ${nf(st.scenes)} Sentinel-1 scenes; ${nf(st.optical)} optical detections from Sentinel-2; ${nf(st.events)} loitering, meeting and gap events. Pulled on ${esc(fmtAccess(S.data.accessed))} and not changed since.</p>`;
}

function pWorld() {
  const m = WORLD, st = S.data.stats; const c = World.W.counts || {};
  const state = S.area ? `<div class="alert low"><h4>Your area is loaded</h4>Only sightings inside the brass shape are drawn, for any date on the timeline. Step a day at a time with the arrows, or press play.</div><div class="row"><button class="btn primary" data-a="wdraw">Draw a new area</button><button class="btn" data-a="wclear">Clear the area</button></div>`
    : S.wAll ? `<div class="alert low"><h4>The whole world is loaded</h4>Every sighting for the date shown, up to about 100,000 points a day. This is slow on most devices. An area is much quicker.</div><div class="row"><button class="btn primary" data-a="wdraw">Draw an area instead</button><button class="btn" data-a="wclear">Unload</button></div>`
      : `<div class="alert low"><h4>Nothing is loaded yet</h4>Click round a stretch of sea and only that area is loaded, which keeps it quick. Place as many corners as you like, then finish the shape.</div><div class="row"><button class="btn primary" data-a="wdraw">Draw an area</button></div>`;
  return `<div class="eyebrow">World · frozen record</div><h2>${esc(m.title)}</h2><p class="sub">${esc(m.where)}</p>
  <p>${m.intro}</p>
  ${state}
  <h3>Or start from a known area</h3>
  <ul class="vlist">${ORDER.map((id) => `<li data-a="wbox" data-id="${id}"><b>${esc(SCENARIOS[id].short)}</b><small>load this box on the world timeline</small></li>`).join('')}</ul>
  <div class="facts">
    <div class="fact d"><b>${nf(st.unmatched)}</b><span>sightings worldwide with no transponder match, of ${nf(st.all)}</span></div>
    <div class="fact"><b>${nf(st.days)}</b><span>days in the record, one file each</span></div>
  </div>
  <h3>Two ways to look</h3>
  <div class="row"><span class="seg"><button data-a="mode" data-v="dots" class="${S.heat ? '' : 'on'}">Sightings by day</button><button data-a="mode" data-v="heat" class="${S.heat ? 'on' : ''}">Heat by month</button></span></div>
  <p class="sub"><b>Sightings by day</b> draws every detection inside your area for the date shown, red where nothing matched a transponder and yellow where something did. Older days fade, so a group of ships under way reads as a trail. A short tail behind a point is the heading estimated from the optical image.</p>
  <p class="sub"><b>Heat by month</b> covers the whole world at once: radar sightings with no transponder match, added up over the calendar month, in squares about 11 km across. It is a quick way to see where to draw. It does not show individual ships or single days.</p>
  <div class="alert low"><h4>Read the gaps with care</h4>${m.caveat}</div>
  <h3>The years before</h3>
  <p class="sub">The ship archive runs back to January 2017. Set the share not broadcasting in each country's waters against its sanctions, month by month.</p>
  <div class="row"><button class="btn primary" data-a="scen" data-id="years">Go to 2017 to 2025</button></div>
  <h3>What the record holds</h3>
  <p class="sub">${nf(st.optical)} optical detections from Sentinel-2 and ${nf(st.radar)} radar returns from Sentinel-1, as published by Global Fishing Watch. Positions are rounded to about 600 m for this view. Pulled on ${esc(fmtAccess(S.data.accessed))} and not changed since.</p>
  <p class="sub"><button class="link" data-a="wall">Load the whole world instead (slow)</button></p>`;
}
function pWorldSel(id) {
  const r = World.record(id); if (!r) return `<div class="eyebrow">Selection</div><h2>Nothing selected</h2><p>Select any point on the globe to see what it is.</p>`;
  const dayMin = r.day * 1440; const cls = r.opt && r.len ? tankerClass(r.len) : null;
  let h = `<div class="eyebrow">${r.opt ? 'Optical detection · Sentinel-2' : 'Radar detection · Sentinel-1'}</div>
  <h2>${r.matched ? 'Seen and matched' : 'Seen, not broadcasting'}</h2>
  <p class="sub">${r.opt ? fmtDT(dayMin + r.mins) : r.timed ? fmtDT(dayMin + r.mins) + ' (time of the radar scene covering this cell)' : fmtDay(dayMin) + ' (no scene time found; shown at midday)'}<br>${r.lat.toFixed(2)}°, ${r.lon.toFixed(2)}°${r.opt ? ' (rounded to about 600 m)' : ' (cell centre, about 1 km)'}</p>
  <p>${r.opt ? `<span class="tag s2">Length ${r.len ? 'about ' + r.len + ' m' : 'not measured'}</span>${r.hdg >= 0 ? `<span class="tag s2">Heading about ${r.hdg}°</span>` : ''}` : `<span class="tag">${r.cnt} return${r.cnt > 1 ? 's' : ''} in this cell</span>`}</p>`;
  if (cls) h += `<p class="sub">A hull of about ${r.len} m sits in the size band of a <b>${esc(cls.name)}</b>. That is a size class, not an identification: container ships and bulk carriers come in the same lengths.</p>`;
  h += `<p class="sub">${r.matched ? 'The provider matched this sighting to a transponder. The world record keeps the match but not the name. Names are held in the detailed windows of Shadow Watch.' : 'No transponder signal was matched to this sighting. Small craft, fixed structures the provider missed, and gaps in transponder reception all produce the same result.'}</p>`;
  if (r.hdg >= 0) h += `<p class="sub">The tail on the globe trails behind the hull along this heading. Length and heading are the provider's estimates from the image.</p>`;
  return h;
}
function pWindowsOnly(what) {
  return `<div class="eyebrow">${esc(what)}</div><h2>Open a detailed window for this</h2><p>${esc(what)} use the named vessels, events and radar pass times, which the record holds for the four detailed windows. The world view carries the sightings only.</p>
  <ul class="vlist">${ORDER.map((id) => `<li data-a="scen" data-id="${id}"><b>${esc(SCENARIOS[id].short)}</b><small>${esc(SCENARIOS[id].when)}</small></li>`).join('')}</ul>`;
}
const fmtAccess = (s) => { const d = new Date(s + 'T00:00:00Z'); return `${d.getUTCDate()} ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getUTCMonth()]} ${d.getUTCFullYear()}`; };

function pSelected() {
  const D = S.data, id = S.sel; if (!id) return `<div class="eyebrow">Selection</div><h2>Nothing selected</h2><p>Select any point on the globe to see what it is.</p>`;
  if (id.k === 'w') return pWorldSel(id);
  if (id.k === 'ev') {
    const e = D.ev[id.i];
    return `<div class="eyebrow">Vessel event · from transponder data</div><h2>${TYPES[e[0]]}</h2>
    <p class="sub">${fmtDT(e[1])} to ${fmtDT(e[2])} · about ${span(e[6])}<br>${e[4].toFixed(3)}°, ${e[3].toFixed(3)}°</p>
    <ul class="vlist"><li data-a="vessel" data-v="${e[5]}">${vesselCard(e[5], true)}</li>${e[7] >= 0 ? `<li data-a="vessel" data-v="${e[7]}">${vesselCard(e[7], true)}</li>` : ''}</ul>
    <p class="sub">${e[0] === 0 ? 'Loitering means the vessel stayed slow and away from port for a period. It is common before a ship-to-ship transfer and equally common while waiting for a berth or orders.' : e[0] === 1 ? 'Two vessels stayed close together and slow, as reported by their own transponders. This can be a transfer of cargo, fuel or stores, or two vessels at the same anchorage.' : 'The vessel stopped being received for a period and then reappeared. Reception gaps have ordinary causes as well as deliberate ones.'}</p>`;
  }
  const d = D.det[id.i]; const opt = d[3] === 1; const cls = opt && d[5] ? tankerClass(d[5]) : null;
  let h = `<div class="eyebrow">${opt ? 'Optical detection · Sentinel-2' : 'Radar detection · Sentinel-1'}</div>
  <h2>${d[4] ? 'Seen and matched' : 'Seen, not broadcasting'}</h2>
  <p class="sub">${fmtDT(d[0])}${opt ? '' : ' (time of the radar scene covering this cell)'}<br>${d[2].toFixed(opt ? 4 : 2)}°, ${d[1].toFixed(opt ? 4 : 2)}°${opt ? '' : ' (cell centre, about 1 km)'}</p>
  <p>${opt ? `<span class="tag s2">Length ${d[5] ? d[5] + ' m' : 'not measured'}</span>${d[9] >= 0 ? `<span class="tag s2">Heading ${d[9]}°</span>` : ''}` : `<span class="tag">${d[6]} return${d[6] > 1 ? 's' : ''} in this cell</span><span class="tag">No length published</span>`}</p>`;
  if (cls) h += `<p class="sub">A hull of ${d[5]} m sits in the size band of a <b>${esc(cls.name)}</b>. That is a size class, not an identification: container ships and bulk carriers come in the same lengths.</p>`;
  if (d[4] && d[7] >= 0) h += `<h3>Matched vessel</h3><ul class="vlist"><li data-a="vessel" data-v="${d[7]}">${vesselCard(d[7], false)}</li></ul>`;
  else if (d[4]) h += `<p class="sub">The provider matched this detection to a transponder but publishes no identity for it at this level of detail.</p>`;
  else {
    h += WHY; const c = candidates(id.i);
    h += `<h3>Who was recorded nearby</h3><div class="note inf">These vessels were recorded close to this point within two days of it, and could have covered the distance at 25 knots or less. Time and distance are the only link. None of them is identified as this detection.</div>`;
    h += c.length ? `<ul class="vlist">${c.map((x) => `<li data-a="vessel" data-v="${x.vi}">${vesselCard(x.vi, true)}<span class="m">${x.km < 1 ? 'under 1' : Math.round(x.km)} km away, ${Math.abs(x.dh) < 0.5 ? 'at the same time' : span(x.dh) + (x.dh < 0 ? ' earlier' : ' later')} · ${x.how}</span></li>`).join('')}</ul>` : `<p class="sub">No identified vessel in the record was close enough in time and distance.</p>`;
  }
  return h;
}

function pWatch() {
  const P = S.picture;
  if (!S.watch) return `<div class="eyebrow">Watch area</div><h2>Draw round a cluster</h2><p>Draw a box over any patch of water. Shadow Watch then reads every satellite pass over that box in turn: how many returns, how many were not broadcasting, how many hulls that could be, and where the count changed sharply from one pass to the next.</p><div class="row"><button class="btn primary" data-a="draw">Draw a watch area</button></div><p class="sub">On a phone, press and drag with one finger after choosing the button.</p>`;
  if (!P || !P.n) return `<div class="eyebrow">Watch area</div><h2>Nothing detected here</h2><p>No detection in the record falls inside this box with the current layers. That can mean empty water, or that no satellite looked.</p><div class="row"><button class="btn primary" data-a="draw">Draw another</button><button class="btn" data-a="clearwatch">Clear</button></div>`;
  const row = currentRow(); const t = P.pic.totals; const live = P.rows.filter((x) => !x.empty);
  const maxR = Math.max(1, ...live.map((x) => x.p.returns));
  let h = `<div class="eyebrow">Watch area · ${live.length} pass${live.length > 1 ? 'es' : ''} with detections</div><h2>${nf(t.dark)} of ${nf(t.returns)} not broadcasting</h2>
  <p class="sub">Across the whole period, inside the box you drew. Each bar is one satellite pass; red is the part with no transponder match.</p>
  <div class="bars">${live.map((x) => `<i data-a="pass" data-t="${x.t}" class="${row && row.t === x.t ? 'cur' : ''}" style="height:${Math.max(6, x.p.returns / maxR * 100)}%" title="${fmtDT(x.t)}"><u style="height:${x.p.returns ? x.p.dark / x.p.returns * 100 : 0}%"></u></i>`).join('')}</div>`;
  if (row) {
    const p = row.p; const sh = p.clusters.filter((c) => c.returns >= 2);
    h += `<h3>${row.t <= S.now && S.passSel == null ? 'Latest pass at this date' : 'Selected pass'}</h3><p class="sub">${fmtDT(row.t)} · ${row.src ? 'optical, Sentinel-2' : 'radar, Sentinel-1'} · cover of your box: ${row.cover}</p>
    <div class="facts"><div class="fact"><b>${p.returns}</b><span>returns</span></div><div class="fact d"><b>${p.dark}</b><span>not broadcasting</span></div>
    <div class="fact"><b>${p.hulls.low === p.hulls.high ? p.hulls.low : p.hulls.low + ' to ' + p.hulls.high}</b><span>hulls, as a range</span></div><div class="fact"><b>${sh.length}</b><span>shadows: groups of two or more within ${DEFAULT_EPS_KM} km</span></div></div>`;
    if (sh.length) h += `<p class="sub">Shadows on this pass are ringed in platinum on the globe. Dashed grey lines join a shadow to the nearest one on the next pass: an inferred link, not an observed movement.</p>`;
    if (S.cargo !== 'none') {
      const tot = p.clusters.reduce((a, c) => ({ n: a.n + c.cargo.hulls_counted, x: a.x + c.cargo.excluded, b0: a.b0 + c.cargo.barrels[0], b1: a.b1 + c.cargo.barrels[1] }), { n: 0, x: 0, b0: 0, b1: 0 });
      h += `<div class="note inf"><b>If every hull of tanker size were a laden ${S.cargo === 'crude' ? 'crude' : 'product'} tanker</b>, this pass would hold ${tot.n ? `between ${(tot.b0 / 1e6).toFixed(1)} and ${(tot.b1 / 1e6).toFixed(1)} million barrels across ${tot.n} hull${tot.n > 1 ? 's' : ''}` : 'no cargo, because no hull here reaches tanker size'}. ${tot.x} smaller hull${tot.x === 1 ? ' is' : 's are'} left out. Nothing in a satellite return shows what a ship carries or whether it is loaded. Returns with no measured length are counted at the reference length.</div>`;
    }
  }
  h += `<div class="row" style="align-items:center"><span class="sub">Cargo what-if</span><span class="seg">${[['none', 'Off'], ['crude', 'Crude'], ['products', 'Products']].map(([k, l]) => `<button data-a="cargo" data-v="${k}" class="${S.cargo === k ? 'on' : ''}">${l}</button>`).join('')}</span></div>
  <div class="row" style="align-items:center"><span class="sub">Reference hull</span><span class="seg">${[[0, 'Default'], [183, '183 m'], [245, '245 m'], [330, '330 m']].map(([k, l]) => `<button data-a="ref" data-v="${k}" class="${S.refM === k ? 'on' : ''}">${l}</button>`).join('')}</span></div>
  <p class="sub">${P.pic.reference.mode === 'manual' ? `Reference hull set to ${P.pic.reference.m} m. A return at least 1.6 times that length is read as more than one hull.` : 'No reference hull set. Each return counts as one hull unless it is longer than any ship afloat, about 400 m.'}</p>`;
  h += `<h3>Sharp changes between passes</h3>`;
  h += P.alerts.length ? P.alerts.slice(-6).reverse().map((a) => `<div class="alert ${a.weak ? 'low' : ''}" data-a="pass" data-t="${a.to.t}" style="cursor:pointer"><h4>${fmtDay(a.to.t)}: ${a.dR >= 0 ? 'up' : 'down'} ${Math.abs(a.dR)} return${Math.abs(a.dR) === 1 ? '' : 's'}, ${a.dD >= 0 ? 'up' : 'down'} ${Math.abs(a.dD)} not broadcasting</h4>From ${a.from.p.returns} to ${a.to.p.returns} returns since the previous ${a.to.src ? 'optical' : 'radar'} pass ${span((a.to.t - a.from.t) / 60)} earlier.
    <small><b>Explanations that fit:</b> vessels arrived or left; ${a.to.src ? 'cloud hid part of one image, or one image covered only part of your box' : a.weak ? 'one of the two scenes covered only part of your box' : 'sea state changed what the radar could resolve'}; transponder reception or jamming changed while the same ships stayed put; small craft or fixed structures were picked up on one pass and not the other.</small></div>`).join('') : `<p class="sub">None. The rule compares each pass with the previous pass from the same sensor and flags a change of at least three returns and half the earlier count, or at least three more or fewer not broadcasting.</p>`;
  h += `<h3>Every pass</h3><table class="t"><thead><tr><th>Pass (UTC)</th><th>Sensor</th><th>Returns</th><th>Dark</th><th>Hulls</th></tr></thead><tbody>${P.rows.map((x) => x.empty ? `<tr data-a="pass" data-t="${x.t}"><td>${fmtDT(x.t).replace(' UTC', '')}</td><td>radar</td><td colspan="3" style="text-align:center;color:var(--mute)">scene overhead, nothing published</td></tr>` : `<tr data-a="pass" data-t="${x.t}" class="${row && row.t === x.t ? 'cur' : ''}"><td>${fmtDT(x.t).replace(' UTC', '')}</td><td>${x.src ? 'optical' : 'radar'}</td><td>${x.p.returns}</td><td class="dk">${x.p.dark}</td><td>${x.p.hulls.low === x.p.hulls.high ? x.p.hulls.low : x.p.hulls.low + '–' + x.p.hulls.high}</td></tr>`).join('')}</tbody></table>
  <p class="sub">A radar scene that passed overhead with nothing published inside the box is listed but not used by the change rule, because the record does not show whether the water was empty or the scene was not processed.</p>
  <div class="row"><button class="btn" data-a="draw">Draw another</button><button class="btn" data-a="clearwatch">Clear</button></div>`;
  return h;
}

function pVessels() {
  const D = S.data; const q = S.vq.trim().toLowerCase();
  let list = D.ves.map((v, i) => ({ v, i, n: D.obs[i].det.length + D.obs[i].ev.length, enc: D.obs[i].ev.some((e) => D.ev[e][0] === 1), loi: D.obs[i].ev.some((e) => D.ev[e][0] === 0) }));
  if (S.vf === 'listed') list = list.filter((x) => x.v.listed); if (S.vf === 'loi') list = list.filter((x) => x.loi); if (S.vf === 'enc') list = list.filter((x) => x.enc);
  if (q) list = list.filter((x) => `${x.v.n} ${x.v.imo} ${x.v.mmsi} ${x.v.flag} ${(x.v.listed && x.v.listed.as) || ''} ${(x.v.aka || []).join(' ')}`.toLowerCase().includes(q));
  list.sort((a, b) => (b.v.listed ? 1 : 0) - (a.v.listed ? 1 : 0) || b.n - a.n);
  const total = list.length; list = list.slice(0, 60);
  return `<div class="eyebrow">Vessels · identified by transponder</div><h2>${nf(D.ves.length)} in this record</h2>
  <p class="sub">These are the ships that were broadcasting. Choose one to trace where it was recorded. The dashed line joins its recorded positions in order of time; the route between them is inferred.</p>
  <input class="search" id="vq" type="search" placeholder="Name, IMO, MMSI or flag" value="${esc(S.vq)}" aria-label="Search vessels">
  <div class="row"><span class="seg">${[['all', 'All'], ['listed', 'On a list'], ['loi', 'Loitered'], ['enc', 'Met at sea']].map(([k, l]) => `<button data-a="vf" data-v="${k}" class="${S.vf === k ? 'on' : ''}">${l}</button>`).join('')}</span></div>
  <ul class="vlist" id="vl">${list.map((x) => `<li data-a="vessel" data-v="${x.i}" class="${S.vessel === x.i ? 'on' : ''}">${vesselCard(x.i, S.vessel !== x.i)}<span class="m">${x.n} record${x.n === 1 ? '' : 's'} in this window</span></li>`).join('') || '<p class="sub">No vessel matches.</p>'}</ul>
  ${total > 60 ? `<p class="sub">Showing 60 of ${nf(total)}. Search to narrow the list.</p>` : ''}`;
}

function pLayers() {
  const L = S.layers; const row = (k, t, s) => `<label class="chk"><input type="checkbox" data-l="${k}" ${L[k] ? 'checked' : ''}><span>${t}<small>${s}</small></span></label>`;
  return `<div class="eyebrow">Layers</div><h2>What is drawn</h2>
  ${row('dark', 'Seen, not broadcasting', 'Detections with no transponder match. Red.')}
  ${row('matched', 'Seen and matched', 'Detections matched to a transponder. Yellow.')}
  ${row('radar', 'Radar detections', 'Sentinel-1. Works at night and through cloud. Positions are cell centres, about 1 km. Each appears at the time of the radar scene that covered its cell.')}
  ${row('optical', 'Optical detections', 'Sentinel-2. Daylight and clear sky only. Each has a measured length and an exact position.')}
  ${row('tails', 'Heading tails', 'A short tail trailing behind each optical detection, along the heading the provider estimated from the image. Radar detections carry no heading.')}
  ${row('big', 'Only hulls of 120 m or more', 'Keeps optical detections of tanker size and hides the rest, including radar cells, which carry no length.')}
  ${row('hourly', 'Broadcasting ships, hour by hour (detailed windows)', 'Every cell of about a kilometre where a ship was broadcasting its transponder in the hour shown, with the two hours before fading behind it. No names, and no ships that were not broadcasting: those appear only as red satellite sightings.')}
  ${row('sea', 'The sea by month (2017 to 2025 view)', 'Off unless you turn it on. Half-degree squares shaded by the share of radar sightings that matched no transponder that month: yellow where most were broadcasting, red where most were not. Fainter squares had fewer sightings.')}
  ${row('sanctions', 'Sanctions in force', 'Shades each country by the sanction cases in force against it in the month shown, from the Global Sanctions Data Base. That record ends in December 2025; later months show the cases still in force then.')}
  <h3>Imagery</h3><div class="row"><span class="seg"><button data-a="img" data-v="sat" class="${S.imagery === 'sat' ? 'on' : ''}">Satellite</button><button data-a="img" data-v="ne" class="${S.imagery === 'ne' ? 'on' : ''}">Natural Earth</button></span></div>
  <p class="sub">The satellite layer is a cloud-free mosaic from 2016 and 2017, used as a backdrop. It does not show the ships or the dates on the timeline. Its tiles are fetched from a public map server run by EOX, which sees your IP address as any map server does. Natural Earth is stored with the page and works with no connection.</p>`;
}

function pMethod() {
  return `<div class="eyebrow">Method</div><h2>How this view reads the two records</h2>
  <p><b>1. Two independent witnesses at sea.</b> A satellite image shows that a vessel was at a place at a time. A transponder broadcast says who claims to be there. The data provider compares the two and publishes whether each detection was matched.</p>
  <p><b>2. The unmatched ones are the question.</b> A ship that was imaged but not matched is drawn in red. That is where a person should look next. It is not a conclusion.</p>
  <p><b>3. On land, a count of cases.</b> Each country is shaded by the sanction cases in force against it in the month on screen, as the Global Sanctions Data Base records them. A case is one sender's measures against one target for one set of purposes. The count shows how much has been imposed and recorded, not how severe it was.</p>
  <p><b>4. Groups are counted by member.</b> A case imposed on a group of states counts against each member in that year. The full method, with the cases behind each count, is in ${'<a href="../sanctions-watch/index.html" target="_blank" rel="noopener">Sanctions Watch</a>'}.</p>
  <p><b>5. A country's waters.</b> Every radar sighting within 200 nautical miles of a coast is counted for the country whose coast is nearest. That is close to, but not the same as, the exclusive economic zones in law, which are set by treaty and agreement. Sightings further out are left out of the country figures but still shade the sea.</p>
  <p><b>6. Days on the globe, months in the figures.</b> The globe shows every sighting on the day it was made. For the charts and the before and after, the radar sightings are summed by calendar month, matched and unmatched, for each country's waters and for half-degree squares of sea. The sanctions record gives the month a case began, not the day, so a before and after compares the three months either side and leaves the month itself out.</p>
  <p><b>7. Shares, not counts.</b> How much the radar imaged changed over these years, most of all when one of the two Sentinel-1 satellites stopped working on 23 December 2021. The share not broadcasting is far less affected by that than the number of sightings, so the share is what is compared.</p>
  <h3>What this cannot tell you</h3>
  <ol class="lim">
    <li>Why a detection was not matched. Switched off, not required, not received, jammed, or not a ship: the record does not separate them.</li>
    <li>Whether a sanction caused a change. Ships stop broadcasting for many reasons, transponder coverage grew over these years, and other events fall in the same months. A before and after shows what moved, not why.</li>
    <li>Whether a ship near a sanctioned country had anything to do with that country's sanctions. The sightings carry no names here, and nothing joins a ship to a case.</li>
    <li>What any vessel was carrying, who owned it, or whether anything unlawful took place. Nothing here is a legal determination.</li>
    <li>What happened between passes. Radar scenes are days apart and optical images need clear daylight.</li>
    <li>Radar cells are published by day. Their time is taken from the Sentinel-1 scene that covers the cell on that day.</li>
  </ol>
  <h3>Where this comes from</h3><p class="sub">This page is a preview on a frozen historical record: it has no live feed and takes no keys.</p>`;
}

function pSources() {
  return `<div class="eyebrow">Sources</div><h2>Data streams and credits</h2><p class="sub">Every stream used by this page, with its licence and the date it was pulled.</p>
  ${SOURCES.map((s) => `<div class="src"><b>${esc(s.what)}</b><span>${s.cite}</span><em>${esc(s.lic)}</em></div>`).join('')}
  <p class="sub" style="margin-top:14px">The detection data is licensed for non-commercial use. This page is a research preview and is not offered as a service.</p>`;
}

function renderPanel() {
  const b = $('#pbody'); const keep = S.panel === 'vessels' && document.activeElement && document.activeElement.id === 'vq';
  const wOnly = S.world && (S.panel === 'watch' || S.panel === 'vessels');
  b.innerHTML = wOnly ? pWindowsOnly(S.panel === 'watch' ? 'Watch areas' : 'Vessel lists') : ({ scenario: pScenario, selected: pSelected, watch: pWatch, vessels: pVessels, layers: pLayers, method: pMethod, sources: pSources }[S.panel] || pScenario)();
  if (!keep) b.scrollTop = 0;
  if (keep) { const i = $('#vq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  if (S.years && S.panel === 'scenario') updateYearsPanel();
}
$('#pbody').addEventListener('pointerdown', (ev) => { const cv = ev.target.closest('#ychart'); if (!cv || !cv._map) return; stop(); const r = cv.getBoundingClientRect(); setNow(monthStart(cv._map(ev.clientX - r.left)) + 720); });
$('#pbody').addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-a]'); if (!el) return; const a = el.dataset.a;
  if (a === 'draw') setDrawing(true);
  if (a === 'scen') { loadScenario(el.dataset.id); return; }
  if (a === 'mode') { setHeatMode(el.dataset.v === 'heat'); return; }
  if (a === 'wdraw') { startPoly(); return; }
  if (a === 'wclear') { clearArea(); return; }
  if (a === 'wall') { loadWholeWorld(); return; }
  if (a === 'ycountry') { selectCountry(el.dataset.k); return; }
  if (a === 'trk') { if (el.dataset.v === '') { S.trk = null; Tracks.T.sel = null; renderPanel(); refresh(); } else selectTanker(+el.dataset.v); return; }
  if (a === 'trkgo') { stop(); setNow(+el.dataset.t + 1); return; }
  if (a === 'trkgap') { stop(); S.now = +el.dataset.t; selectTanker(+el.dataset.v); flyToTanker(+el.dataset.v, +el.dataset.t); return; }
  if (a === 'ymonth') { stop(); setNow(monthStart(+el.dataset.j) + 720); return; }
  if (a === 'wbox') { const b = BOXES[el.dataset.id]; if (S.heat) setHeatMode(false); setArea([[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]); return; }
  if (a === 'goto') setPanel(el.dataset.p);
  if (a === 'clearwatch') { setWatch(null); S.picture = null; renderPanel(); }
  if (a === 'vessel') { const vi = +el.dataset.v; if (vi < 0) return; S.panel = 'vessels'; S.vq = ''; S.vf = 'all'; [...document.querySelectorAll('.rail button')].forEach((x) => x.classList.toggle('on', x.dataset.p === 'vessels')); showVessel(vi, true); S.vq = vesselName(S.data.ves[vi]) === 'Unnamed vessel' ? '' : (S.data.ves[vi].imo || S.data.ves[vi].mmsi || S.data.ves[vi].n); renderPanel(); }
  if (a === 'pass') { stop(); S.passSel = +el.dataset.t; S.now = Math.min(S.tMax, Math.ceil((S.passSel + 1) / 60) * 60); refresh(); renderPanel(); }
  if (a === 'cargo') { S.cargo = el.dataset.v; analyse(); renderPanel(); }
  if (a === 'ref') { S.refM = +el.dataset.v; analyse(); renderPanel(); refresh(); }
  if (a === 'vf') { S.vf = el.dataset.v; renderPanel(); }
  if (a === 'img') { S.imagery = el.dataset.v; if (satLayer) satLayer.show = S.imagery === 'sat'; renderPanel(); render(); }
});
$('#pbody').addEventListener('input', (ev) => { if (ev.target.id === 'vq') { S.vq = ev.target.value; renderPanel(); } });
$('#pbody').addEventListener('change', (ev) => { const k = ev.target.dataset.l; if (!k) return; S.layers[k] = ev.target.checked; if (k === 'sanctions') { updateSanctions(true); return; } if (k === 'sea' || k === 'hourly') { if (S.years) { $('#legend').innerHTML = YLEGEND(); legendSan(); } refresh(); return; } if (S.watch) analyse(); refresh(); });

Object.assign(window.__sw, { setArea, loadWholeWorld, setWatch, select, setPanel, loadScenario, showVessel, setNow, SAN, updateSanctions, Years, selectCountry, Tracks, selectTanker });

// ---------- start ----------
const sc = $('#scen');
['years', ...WIN_ORDER, 'world'].forEach((id) => { const M = id === 'world' ? WORLD : id === 'years' ? YEARS : WINDOWS[id]; const b = document.createElement('button'); b.type = 'button'; b.dataset.id = id; if (id === 'world') b.className = 'world'; b.innerHTML = `${esc(M.short)}<small>${esc(M.when)}</small>`; b.addEventListener('click', () => { if (S.id !== id) loadScenario(id); }); sc.appendChild(b); });
$('#aboutBtn').addEventListener('click', () => { $('#about').hidden = false; });
$('#aboutClose').addEventListener('click', () => { $('#about').hidden = true; try { sessionStorage.setItem('sw-seen', '1'); } catch (e) { /* private mode */ } });
$('#about').addEventListener('click', (e) => { if (e.target.id === 'about') $('#about').hidden = true; });
let seen = false; try { seen = sessionStorage.getItem('sw-seen') === '1'; } catch (e) { /* private mode */ }
if (!seen) $('#about').hidden = false;
viewer.camera.setView({ destination: C.Cartesian3.fromDegrees(78, 12, 2.2e7) });
initImagery();
const want = (location.hash || '').slice(1);
wireBuildLinks(C, viewer, () => (S.data ? S.t0 + S.now * 60000 : null));
const HO0 = readHandOff(); if (HO0.at !== null || HO0.view) S.handed = HO0;
loadScenario(!S.handed && (want === 'world' || WINDOWS[want]) ? want : 'years', true).then(() => { S.handed = null; }).catch((e) => { console.error(e); $('#loading').innerHTML = '<div class="ld"><span>The record could not be loaded. Reload the page to try again.</span></div>'; });
