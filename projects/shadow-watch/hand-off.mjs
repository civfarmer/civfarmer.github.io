// Moving between the three builds keeps the date and the view. Each build adds them to the links to the other two
// (?at=2022-02-24T12:00&view=lon,lat,height,heading,pitch) and reads them when it opens.
export function readHandOff() {
  const p = new URLSearchParams(location.search); const out = { at: null, view: null };
  const a = (p.get('at') || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
  if (a) out.at = Date.UTC(+a[1], +a[2] - 1, +a[3], a[4] ? +a[4] : 12, a[5] ? +a[5] : 0);
  const v = (p.get('view') || '').split(',').map(Number);
  if (v.length === 5 && v.every(Number.isFinite) && Math.abs(v[1]) <= 90 && v[2] > 0) out.view = { lon: v[0], lat: v[1], h: v[2], heading: v[3], pitch: v[4] };
  return out;
}
export function applyView(C, viewer, view) {
  if (!view) return false;
  viewer.camera.setView({ destination: C.Cartesian3.fromDegrees(view.lon, view.lat, view.h), orientation: { heading: C.Math.toRadians(view.heading), pitch: C.Math.toRadians(view.pitch), roll: 0 } });
  return true;
}
function viewOf(C, viewer) {
  const c = viewer.camera.positionCartographic, r = (x, n) => Number(x.toFixed(n));
  return [r(C.Math.toDegrees(c.longitude), 4), r(C.Math.toDegrees(c.latitude), 4), Math.round(c.height), r(C.Math.toDegrees(viewer.camera.heading), 1), r(C.Math.toDegrees(viewer.camera.pitch), 1)].join(',');
}
const iso = (t) => new Date(t).toISOString().slice(0, 16);
// getTime returns the moment on screen in milliseconds (UTC), or null if there is none yet
export function wireBuildLinks(C, viewer, getTime) {
  document.querySelectorAll('nav.builds a').forEach((a) => {
    if (a.classList.contains('on')) return;
    const upd = () => {
      const t = getTime(); const u = new URL(a.getAttribute('href').split('?')[0], location.href);
      if (t !== null && Number.isFinite(t)) u.searchParams.set('at', iso(t));
      u.searchParams.set('view', viewOf(C, viewer));
      a.href = u.pathname + u.search;
    };
    ['pointerdown', 'focus', 'click'].forEach((ev) => a.addEventListener(ev, upd, true));
  });
}
// a short note when the date asked for lies outside this build's record
export function handOffNote(text) {
  const n = document.createElement('div'); n.className = 'handoff'; n.textContent = text; n.setAttribute('role', 'status');
  (document.querySelector('.stage') || document.body).appendChild(n);
  setTimeout(() => { n.classList.add('out'); setTimeout(() => n.remove(), 600); }, 6500);
}
