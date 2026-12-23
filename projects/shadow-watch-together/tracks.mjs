// Tanker tracks in the Danish straits, from the Danish Maritime Authority's historical AIS: each tanker's own broadcast
// positions, kept one every three minutes. A dot moves between two positions only when they are 30 minutes apart or less;
// across anything longer it stops. A red ring marks where a tanker went silent for two hours or more inside the box while under way.
const LISTED = '#c9a35c', OTHER = '#c9ced4', SILENT = '#e1512f';

export function makeTracks({ C, scene, render }) {
  const T = { base: null, idx: null, days: new Map(), dots: null, trails: null, rings: null, D: [], R: [], sel: null, shown: 0, listedShown: 0, silent: 0 };
  const near = new C.NearFarScalar(2e4, 1.4, 2.5e6, 0.55);

  async function load(base) {
    if (T.base === base && T.idx) return T.idx;
    clear(); T.base = base; T.idx = await (await fetch(base + 'index.json')).json();
    const [W, S, E, N] = T.idx.box; T.X = (x) => W + x / 65535 * (E - W); T.Y = (y) => S + y / 65535 * (N - S);
    T.dots = scene.primitives.add(new C.PointPrimitiveCollection());
    T.trails = scene.primitives.add(new C.PolylineCollection());
    T.rings = scene.primitives.add(new C.PointPrimitiveCollection());
    T.D = T.idx.vessels.map((v, k) => T.dots.add({ position: C.Cartesian3.ZERO, pixelSize: v.s ? 8 : 5.5, color: C.Color.fromCssColorString(v.s ? LISTED : OTHER), outlineColor: C.Color.BLACK.withAlpha(0.7), outlineWidth: 1, show: false, id: { k: 'trk', v: k }, scaleByDistance: near }));
    T.L = T.idx.vessels.map((v) => T.trails.add({ positions: [], width: v.s ? 2.2 : 1.3, material: C.Material.fromType('Color', { color: C.Color.fromCssColorString(v.s ? LISTED : OTHER).withAlpha(v.s ? 0.75 : 0.4) }), show: false }));
    T.R = T.idx.gaps.map((g, i) => T.rings.add({ position: C.Cartesian3.fromDegrees(g[2], g[3], 30), pixelSize: 13, color: C.Color.TRANSPARENT, outlineColor: C.Color.fromCssColorString(SILENT), outlineWidth: 2.5, show: false, id: { k: 'gap', g: i }, scaleByDistance: near }));
    return T.idx;
  }
  function clear() {
    for (const p of [T.dots, T.trails, T.rings]) if (p) scene.primitives.remove(p);
    T.dots = T.trails = T.rings = null; T.days.clear(); T.idx = null; T.base = null; T.sel = null; render();
  }
  async function day(k) {
    if (!T.idx || k < 0 || k >= T.idx.days.length) return null;
    if (T.days.has(k)) return T.days.get(k);
    const p = fetch(T.base + T.idx.days[k].f).then((r) => r.arrayBuffer()).then((b) => {
      const v = new DataView(b), n = v.getUint32(0, true); const vs = new Uint16Array(n), t = new Int32Array(n), x = new Uint16Array(n), y = new Uint16Array(n), sog = new Uint8Array(n), fl = new Uint8Array(n);
      for (let i = 0, o = 4; i < n; i++, o += 10) { vs[i] = v.getUint16(o, true); t[i] = k * 1440 + v.getUint16(o + 2, true); x[i] = v.getUint16(o + 4, true); y[i] = v.getUint16(o + 6, true); sog[i] = v.getUint8(o + 8); fl[i] = v.getUint8(o + 9); }
      return { n, vs, t, x, y, sog, fl };
    });
    T.days.set(k, p); return p;
  }
  // now: minutes from the first day's midnight. Draws every tanker where it was, its last hour as a line, and silences in progress.
  async function show(now, on) {
    if (!T.idx) return; const k1 = Math.floor((now - 1) / 1440), k0 = Math.floor((now - 61) / 1440);
    for (const k of [...T.days.keys()]) if (k < k0 - 1 || k > k1 + 2) T.days.delete(k);
    const ds = on ? (await Promise.all([k0 - 1, k0, k1, k1 + 1].filter((k, i, a) => a.indexOf(k) === i).map(day))).filter(Boolean) : [];
    const V = T.idx.vessels; const prev = new Array(V.length).fill(-1), next = new Array(V.length).fill(-1), trail = V.map(() => []);
    const pd = new Array(V.length), nd = new Array(V.length);
    for (const d of ds) for (let i = 0; i < d.n; i++) {
      const v = d.vs[i], t = d.t[i];
      if (t <= now) { if (prev[v] < 0 || t > pd[v].t[prev[v]]) { prev[v] = i; pd[v] = d; } if (t > now - 60) trail[v].push([t, d.x[i], d.y[i]]); }
      else if (t <= now + 30 && (next[v] < 0 || t < nd[v].t[next[v]])) { next[v] = i; nd[v] = d; }
    }
    let shown = 0, listed = 0;
    for (let v = 0; v < V.length; v++) {
      const dot = T.D[v], line = T.L[v]; let pos = null;
      if (on && prev[v] >= 0) {
        const a = pd[v], i = prev[v], ta = a.t[i];
        if (next[v] >= 0 && !(a.fl[i] & 2)) { const b = nd[v], j = next[v], tb = b.t[j]; const f = tb > ta ? (now - ta) / (tb - ta) : 0; if (tb - ta <= 30) pos = [a.x[i] + (b.x[j] - a.x[i]) * f, a.y[i] + (b.y[j] - a.y[i]) * f]; }
        if (!pos && now - ta <= 15) pos = [a.x[i], a.y[i]];
      }
      if (pos) {
        const c = C.Cartesian3.fromDegrees(T.X(pos[0]), T.Y(pos[1]), 40); dot.position = c; dot.show = true; shown++; if (V[v].s) listed++;
        const tr = trail[v].sort((p, q) => p[0] - q[0]).map((p) => C.Cartesian3.fromDegrees(T.X(p[1]), T.Y(p[2]), 30)); tr.push(c);
        if (tr.length > 1) { line.positions = tr; line.show = true; } else line.show = false;
        dot.pixelSize = (V[v].s ? 8 : 5.5) * (T.sel === v ? 1.6 : 1);
      } else { dot.show = false; line.show = false; }
    }
    let silent = 0;
    T.idx.gaps.forEach((g, i) => { const v = on && now >= g[1] && now < g[4]; T.R[i].show = v; if (v) silent++; });
    T.shown = shown; T.listedShown = listed; T.silent = silent; render();
  }
  // the listing dates in the record for a tanker, earliest first
  const listings = (v) => { const L = T.idx && v.i && T.idx.listed[v.i]; return L ? L.l.filter((x) => x[1]).sort((a, b) => a[1].localeCompare(b[1])) : []; };
  // minutes seen and silences before and after a date, for one tanker; day index d splits the window
  function beforeAfter(vk, d) {
    const v = T.idx.vessels[vk]; let mb = 0, ma = 0;
    for (const [k, m] of Object.entries(v.h || {})) { if (+k < d) mb += m; else if (+k > d) ma += m; }
    let gb = 0, ga = 0, hb = 0, ha = 0;
    for (const g of T.idx.gaps) if (g[0] === vk) { const gd = Math.floor(g[1] / 1440); if (gd < d) { gb++; hb += g[4] - g[1]; } else if (gd > d) { ga++; ha += g[4] - g[1]; } }
    return { mb, ma, gb, ga, hb, ha };
  }
  return { T, load, clear, show, listings, beforeAfter, day };
}
