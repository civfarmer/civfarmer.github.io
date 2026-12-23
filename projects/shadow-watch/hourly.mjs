// Hourly transponder presence for a window: Global Fishing Watch public-global-presence, cells of a hundredth of a degree.
// One file per day; each record is a cell centre, the hour of the day and the number of vessels broadcasting from it.
// The hour on screen is drawn bright and the two hours before it fade, so ships under way read as short lines that move.
export function makeHourly({ C, scene, render, colour }) {
  const H = { base: null, t0: 0, days: new Map(), count: 0 };
  const col = [0.95, 0.6, 0.32].map((a) => C.Color.fromCssColorString(colour).withAlpha(a));
  const near = new C.NearFarScalar(3e4, 1.25, 4e6, 0.5);
  const stamp = (k) => new Date(H.t0 + k * 86400000).toISOString().slice(0, 10).replace(/-/g, '');
  function set(base, firstDay) { for (const k of [...H.days.keys()]) drop(k); H.base = base || null; H.t0 = firstDay ? Date.parse(firstDay + 'T00:00:00Z') : 0; H.count = 0; render(); }
  function drop(k) { const d = H.days.get(k); if (d && d.pts) scene.primitives.remove(d.pts); H.days.delete(k); }
  function ensure(k) {
    if (!H.base || k < 0) return null; if (H.days.has(k)) { const d = H.days.get(k); return d.promise || d; }
    const base = H.base;
    const promise = fetch(`${base}h${stamp(k)}.bin`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => {
      if (!b || H.base !== base || !H.days.has(k)) { if (H.days.get(k) && H.days.get(k).promise === promise) H.days.set(k, { k, P: [] }); return null; }
      const v = new DataView(b), n = v.getUint32(0, true); const pts = scene.primitives.add(new C.PointPrimitiveCollection());
      const P = new Array(n), hr = new Uint8Array(n), nv = new Uint8Array(n);
      for (let i = 0, o = 4; i < n; i++, o += 6) { hr[i] = v.getUint8(o + 4); nv[i] = v.getUint8(o + 5); P[i] = pts.add({ position: C.Cartesian3.fromDegrees(v.getInt16(o, true) / 182, v.getInt16(o + 2, true) / 364, 15), pixelSize: nv[i] > 1 ? 3.4 : 2.6, color: col[0], show: false, scaleByDistance: near }); }
      const d = { k, pts, P, hr, nv }; H.days.set(k, d); return d;
    }).catch(() => { H.days.set(k, { k, P: [] }); return null; });
    H.days.set(k, { k, promise, P: [] }); return promise;
  }
  // now: minutes from the first day's midnight
  async function show(now, on) {
    if (!H.base) return 0; const cur = Math.floor((now - 1) / 60), k1 = Math.floor((now - 1) / 1440), k0 = Math.floor((now - 181) / 1440);
    for (const k of [...H.days.keys()]) if (k > k1 + 1 || k < k0 - 1) drop(k);
    if (on) await Promise.all([...new Set([k0, k1])].map(ensure));
    let count = 0;
    for (const d of H.days.values()) {
      if (!d.pts) continue;
      for (let i = 0; i < d.P.length; i++) { const age = cur - (d.k * 24 + d.hr[i]); const vis = on && age >= 0 && age < 3; const p = d.P[i]; if (vis) { p.color = col[age]; if (age === 0) count += d.nv[i]; } if (p.show !== vis) p.show = vis; }
    }
    if (on) ensure(k1 + 1);
    H.count = count; render(); return count;
  }
  return { H, set, show };
}
