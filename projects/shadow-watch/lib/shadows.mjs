// Shadows — the radar returns inside an analyst-drawn watch area, pass by
// pass: clustered into "shadows", linked across passes into tracks, and read
// for how many hulls they are likely to hold and, as a labelled hypothesis,
// what cargo that would be.
//
// Everything here is arithmetic over stored detections (platform/core/sar.mjs)
// and their measurements (sarMeasure/sarCalibrate). A shadow is a cluster of
// returns on one pass; a track is the same shadow found again on later
// passes within a plausible drift. The hull estimate starts from the number
// of returns (the provider reports one return per target it resolved) and
// corrects for merged targets: a calibrated footprint much longer than the
// reference length of the registered vessels seen in the same picture is
// read as more than one hull. The cargo estimate maps each hull's length to
// an indicative tanker class and its deadweight; it is a hypothesis about
// what the shadow would carry *if* it were laden tankers, never an
// observation, and it says so on every number.
//
// Pure arithmetic, no dependencies, runs in Node and the browser.
import { haversineKm } from './geo.mjs';

export const SHADOW_METHOD = 'shadows/1';
export const DEFAULT_EPS_KM = 2.5; // returns closer than this on one pass belong to one shadow
export const MERGE_RATIO = 1.6; // a footprint this much longer than the reference may be two hulls
export const MAX_DRIFT_KNOTS = 20; // the fastest a shadow may move between passes and still be the same one
export const MIN_SHADOW_RETURNS = 2; // a single return is a detection, not a shadow; tracks link shadows only
export const DEFAULT_REFERENCE_M = 150; // used only when the picture holds no registered vessel
export const LONGEST_HULL_M = 400; // longer than any hull afloat: a return this long is more than one

/**
 * Indicative tanker classes by length overall, with deadweight ranges.
 * Class lengths and deadweights follow the table in Rodrigue, *Port Economics,
 * Management and Policy* (porteconomicsmanagement.org/tanker-size); the
 * Panamax/LR1 band and the small-coastal floor are common industry figures.
 * A hull shorter than the smallest band is not read as a tanker.
 */
export const TANKER_CLASSES = Object.freeze([
  {
    name: 'Coastal / product tanker',
    min_m: 120,
    max_m: 215,
    dwt: [10_000, 50_000],
  },
  { name: 'Panamax / LR1', min_m: 215, max_m: 236, dwt: [50_000, 80_000] },
  { name: 'Aframax / LR2', min_m: 236, max_m: 265, dwt: [80_000, 120_000] },
  { name: 'Suezmax', min_m: 265, max_m: 305, dwt: [125_000, 180_000] },
  { name: 'VLCC', min_m: 305, max_m: 365, dwt: [200_000, 320_000] },
  { name: 'ULCC', min_m: 365, max_m: 10_000, dwt: [320_000, 440_000] },
]);

/** Cargo as a share of deadweight when laden (bunkers, stores and water take the rest). */
export const LADEN_CARGO_SHARE = Object.freeze([0.9, 0.95]);
/** Barrels per tonne: crude about 7.33 (the usual statistical conversion); refined products lighter, 7.5–8.5. */
export const BARRELS_PER_TONNE = Object.freeze({
  crude: [7.2, 7.5],
  products: [7.5, 8.5],
});

export const SHADOW_LIMITATIONS = Object.freeze([
  'A shadow is a cluster of radar returns on one pass; the provider reports one return per target it resolved at 10 m pixels, so two hulls alongside, a hull and its wake, or a hull and a lighter can be one return, and a long hull can be two.',
  'The hull estimate starts from the number of returns and corrects only for merged targets whose calibrated footprint is much longer than the reference length of the registered vessels seen in the same picture; unmeasured returns count as one hull each. The range is the honest answer, not the midpoint.',
  'A single return is a detection, not a shadow: shadows are clusters of two or more returns, and only shadows are linked into tracks. A track links the nearest shadows on consecutive passes within a plausible drift; passes are days apart, so a track is a hypothesis that the same shadow was seen again, not an observation of movement.',
  'The cargo estimate assumes every hull in the shadow is a laden tanker of the class its length suggests, carrying 90–95 % of its deadweight; nothing in a radar return says what a vessel carries or whether it is laden. It is a what-if for the analyst, labelled as such wherever it is shown.',
  'Vessels shorter than 120 m are not read as tankers; vessels under about 30 m are below what the measurement resolves at all.',
]);

const passKey = (d) => String(d.observed_at ?? '').slice(0, 13); // one pass = one hour bucket

/** Detections grouped by pass, oldest first. */
export function groupByPass(detections) {
  const map = new Map();
  for (const d of detections ?? []) {
    if (d?.lat == null || d?.lon == null || !d.observed_at) continue;
    const key = passKey(d);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(d);
  }
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, rows]) => ({
      pass_key: key,
      pass_at: rows.map((r) => r.observed_at).sort()[0],
      detections: rows,
    }));
}

/** The best length a detection offers: calibrated measurement, then raw measurement, then a declared length. */
export function lengthOf(d) {
  const size = d.size ?? {};
  if (size.measured_m != null)
    return {
      m: size.measured_m,
      basis: size.calibrated ? 'measured, calibrated' : 'measured, raw',
    };
  if (d.measurement?.target && d.measurement.length_m != null)
    return { m: d.measurement.length_m, basis: 'measured, raw' };
  if (d.length_m != null && d.size_basis && d.size_basis !== 'measured')
    return { m: d.length_m, basis: `declared (${d.size_basis})` };
  if (d.length_m != null)
    return { m: d.length_m, basis: d.size_basis ?? 'declared' };
  return null;
}

/**
 * The reference hull length: the median of the registry lengths of matched
 * (identified) vessels in the picture, or the default with a note.
 */
export function referenceLength(detections) {
  const lengths = (detections ?? [])
    .filter(
      (d) => d.matched && d.length_m != null && d.size_basis === 'registry',
    )
    .map((d) => d.length_m)
    .sort((a, b) => a - b);
  if (!lengths.length)
    return {
      m: DEFAULT_REFERENCE_M,
      from: 0,
      mode: 'default',
      basis:
        'default (no registered vessel in the picture): returns count as one hull each unless longer than any hull afloat',
    };
  const mid = Math.floor(lengths.length / 2);
  const median =
    lengths.length % 2 ? lengths[mid] : (lengths[mid - 1] + lengths[mid]) / 2;
  return {
    m: Math.round(median),
    from: lengths.length,
    mode: 'picture',
    basis: 'median registry length of matched vessels in the picture',
  };
}

/** A reference the analyst set by hand (e.g. "assume Aframax hulls of about 245 m"). */
export const manualReference = (m) => ({
  m: Math.round(m),
  from: 0,
  mode: 'manual',
  basis: 'analyst-set hull length',
});

/** Single-linkage clustering of one pass's detections within `epsKm`. */
export function clusterPass(pass, { epsKm = DEFAULT_EPS_KM } = {}) {
  const rows = pass.detections;
  const n = rows.length;
  const parent = rows.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      if (
        haversineKm([rows[i].lon, rows[i].lat], [rows[j].lon, rows[j].lat]) <=
        epsKm
      )
        union(i, j);
  const groups = new Map();
  rows.forEach((d, i) => {
    const r = find(i);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(d);
  });
  const clusters = [];
  for (const members of groups.values()) {
    const lat = members.reduce((a, d) => a + d.lat, 0) / members.length;
    const lon = members.reduce((a, d) => a + d.lon, 0) / members.length;
    const radius = Math.max(
      0.3,
      ...members.map((d) => haversineKm([lon, lat], [d.lon, d.lat])),
    );
    const sorted = [...members].sort((a, b) =>
      a.detection_id.localeCompare(b.detection_id),
    );
    clusters.push({
      shadow_id: `sh-${pass.pass_key.replace(/[^0-9]/g, '')}-${sorted[0].detection_id.slice(-8)}`,
      pass_key: pass.pass_key,
      pass_at: pass.pass_at,
      lat: Math.round(lat * 1e4) / 1e4,
      lon: Math.round(lon * 1e4) / 1e4,
      radius_km: Math.round(radius * 100) / 100,
      bbox: {
        west: Math.min(...members.map((d) => d.lon)),
        south: Math.min(...members.map((d) => d.lat)),
        east: Math.max(...members.map((d) => d.lon)),
        north: Math.max(...members.map((d) => d.lat)),
      },
      returns: members.length,
      dark: members.filter((d) => !d.matched).length,
      matched: members.filter((d) => d.matched).length,
      detection_ids: sorted.map((d) => d.detection_id),
      members,
    });
  }
  return clusters.sort(
    (a, b) => b.returns - a.returns || a.shadow_id.localeCompare(b.shadow_id),
  );
}

/** How many hulls a shadow is likely to hold, from its returns and their lengths. */
export function hullsInReturn(lengthM, reference) {
  const ref = reference?.m ?? DEFAULT_REFERENCE_M;
  const ratio = lengthM / ref;
  // With no registered vessel to compare against, only a return longer than
  // any hull afloat is read as more than one.
  if (!reference || reference.mode === 'default') {
    const hulls =
      lengthM > LONGEST_HULL_M
        ? Math.max(2, Math.round(lengthM / LONGEST_HULL_M))
        : 1;
    return { hulls, high: hulls };
  }
  const hulls = ratio >= MERGE_RATIO ? Math.max(1, Math.round(ratio)) : 1;
  // A return at least 30 % longer than the reference may hold one more hull
  // than the estimate says; shorter ones are one hull at most.
  return { hulls, high: Math.max(hulls, ratio >= 1.3 ? Math.ceil(ratio) : 1) };
}

export function estimateHulls(cluster, reference) {
  const ref = reference?.m ?? DEFAULT_REFERENCE_M;
  let estimate = 0;
  let high = 0;
  let unmeasured = 0;
  const lengths = [];
  for (const d of cluster.members) {
    const L = lengthOf(d);
    if (!L) {
      unmeasured += 1;
      estimate += 1;
      high += 1;
      continue;
    }
    lengths.push(L.m);
    const h = hullsInReturn(L.m, reference);
    estimate += h.hulls;
    high += h.high;
  }
  return {
    low: cluster.returns,
    estimate,
    high: Math.max(high, cluster.returns),
    measured: cluster.returns - unmeasured,
    unmeasured,
    reference_m: ref,
    lengths,
    mean_length_m: lengths.length
      ? Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length)
      : null,
  };
}

/** The tanker class a hull length suggests, or null below the smallest class. */
export function tankerClass(lengthM) {
  if (!(lengthM > 0)) return null;
  return (
    TANKER_CLASSES.find((c) => lengthM >= c.min_m && lengthM < c.max_m) ?? null
  );
}

/**
 * Cargo, if every hull were a laden tanker of its class: tonnes and barrels
 * as ranges, with the class breakdown and the hulls left out. Unmeasured
 * returns take the reference length. `cargo` is 'crude', 'products' or 'none'.
 */
export function estimateCargo(cluster, reference, { cargo = 'crude' } = {}) {
  if (cargo === 'none')
    return {
      cargo,
      hulls_counted: 0,
      excluded: cluster.returns,
      tonnes: [0, 0],
      barrels: [0, 0],
      classes: [],
    };
  const ref = reference?.m ?? DEFAULT_REFERENCE_M;
  const bpt = BARRELS_PER_TONNE[cargo] ?? BARRELS_PER_TONNE.crude;
  const classes = new Map();
  let tLow = 0;
  let tHigh = 0;
  let counted = 0;
  let excluded = 0;
  for (const d of cluster.members) {
    const L = lengthOf(d)?.m ?? ref;
    const hulls = hullsInReturn(L, reference).hulls;
    const each = hulls > 1 ? L / hulls : L;
    const cls = tankerClass(each);
    if (!cls) {
      excluded += hulls;
      continue;
    }
    counted += hulls;
    classes.set(cls.name, (classes.get(cls.name) ?? 0) + hulls);
    tLow += hulls * cls.dwt[0] * LADEN_CARGO_SHARE[0];
    tHigh += hulls * cls.dwt[1] * LADEN_CARGO_SHARE[1];
  }
  return {
    cargo,
    hulls_counted: counted,
    excluded,
    tonnes: [Math.round(tLow), Math.round(tHigh)],
    barrels: [Math.round(tLow * bpt[0]), Math.round(tHigh * bpt[1])],
    classes: [...classes.entries()].map(([name, hulls]) => ({ name, hulls })),
    assumptions: `every hull a laden tanker of its length class carrying ${Math.round(LADEN_CARGO_SHARE[0] * 100)}–${Math.round(LADEN_CARGO_SHARE[1] * 100)} % of deadweight; ${bpt[0]}–${bpt[1]} barrels per tonne`,
  };
}

/**
 * Link shadows across consecutive passes: the nearest shadow on the next
 * pass within `maxKnots` × hours is the same one. Greedy, largest first.
 */
export function linkShadows(
  passes,
  { maxKnots = MAX_DRIFT_KNOTS, minReturns = MIN_SHADOW_RETURNS } = {},
) {
  const tracks = [];
  const open = new Map(); // shadow_id of the last cluster → track
  const shadowsOf = (pass) =>
    pass.clusters.filter((c) => c.returns >= minReturns);
  for (let p = 0; p < passes.length; p++) {
    const clusters = shadowsOf(passes[p]);
    const taken = new Set();
    const next = new Map();
    if (p > 0) {
      const prev = shadowsOf(passes[p - 1]);
      const hours = Math.max(
        0.5,
        (Date.parse(passes[p].pass_at) - Date.parse(passes[p - 1].pass_at)) /
          3_600_000,
      );
      const limitKm = maxKnots * 1.852 * hours;
      for (const a of prev) {
        let best = null;
        for (const b of clusters) {
          if (taken.has(b.shadow_id)) continue;
          const km = haversineKm([a.lon, a.lat], [b.lon, b.lat]);
          if (km <= limitKm && (!best || km < best.km)) best = { b, km };
        }
        if (!best) continue;
        taken.add(best.b.shadow_id);
        const track = open.get(a.shadow_id) ?? {
          track_id: `tr-${a.shadow_id.slice(3)}`,
          shadow_ids: [a.shadow_id],
          legs: [],
        };
        track.shadow_ids.push(best.b.shadow_id);
        track.legs.push({
          from: a.shadow_id,
          to: best.b.shadow_id,
          km: Math.round(best.km * 10) / 10,
          hours: Math.round(hours * 10) / 10,
          knots: Math.round((best.km / 1.852 / hours) * 100) / 100,
          returns_from: a.returns,
          returns_to: best.b.returns,
        });
        if (!open.has(a.shadow_id)) tracks.push(track);
        open.delete(a.shadow_id);
        next.set(best.b.shadow_id, track);
      }
    }
    for (const [id, track] of next) open.set(id, track);
  }
  return tracks.map((t) => ({
    ...t,
    passes: t.shadow_ids.length,
    total_km: Math.round(t.legs.reduce((a, l) => a + l.km, 0) * 10) / 10,
    net_change: t.legs.length
      ? t.legs.at(-1).returns_to - t.legs[0].returns_from
      : 0,
  }));
}

/**
 * The whole picture of a watch area: passes, shadows with hull and cargo
 * estimates, tracks, and totals. `detections` are the stored detections in
 * the area (with measurements applied); `cargo` the analyst's hypothesis.
 */
export function shadowPicture(
  detections,
  {
    epsKm = DEFAULT_EPS_KM,
    cargo = 'crude',
    maxKnots = MAX_DRIFT_KNOTS,
    referenceM = null,
  } = {},
) {
  const reference =
    referenceM > 0 ? manualReference(referenceM) : referenceLength(detections);
  const passes = groupByPass(detections).map((pass) => {
    const clusters = clusterPass(pass, { epsKm }).map((c) => {
      const hulls = estimateHulls(c, reference);
      const cargoEstimate = estimateCargo(c, reference, { cargo });
      const { members, ...rest } = c;
      return { ...rest, hulls, cargo: cargoEstimate };
    });
    return {
      pass_key: pass.pass_key,
      pass_at: pass.pass_at,
      returns: pass.detections.length,
      dark: pass.detections.filter((d) => !d.matched).length,
      matched: pass.detections.filter((d) => d.matched).length,
      shadows: clusters.filter((c) => c.returns >= MIN_SHADOW_RETURNS).length,
      singles: clusters.filter((c) => c.returns < MIN_SHADOW_RETURNS).length,
      hulls: clusters.reduce(
        (a, c) => ({
          low: a.low + c.hulls.low,
          estimate: a.estimate + c.hulls.estimate,
          high: a.high + c.hulls.high,
        }),
        { low: 0, estimate: 0, high: 0 },
      ),
      clusters,
    };
  });
  const tracks = linkShadows(passes, { maxKnots });
  const last = passes.at(-1) ?? null;
  const prev = passes.length > 1 ? passes.at(-2) : null;
  return {
    method: SHADOW_METHOD,
    reference,
    cargo_hypothesis: cargo,
    eps_km: epsKm,
    passes,
    tracks,
    totals: {
      passes: passes.length,
      returns: detections.length,
      dark: detections.filter((d) => !d.matched).length,
      matched: detections.filter((d) => d.matched).length,
      shadows: passes.reduce((a, p) => a + p.shadows, 0),
      singles: passes.reduce((a, p) => a + p.singles, 0),
      latest: last
        ? {
            pass_at: last.pass_at,
            returns: last.returns,
            dark: last.dark,
            shadows: last.shadows,
            singles: last.singles,
            hulls: last.hulls,
          }
        : null,
      change_since_previous_pass:
        last && prev
          ? {
              returns: last.returns - prev.returns,
              dark: last.dark - prev.dark,
              shadows: last.shadows - prev.shadows,
            }
          : null,
    },
    limitations: SHADOW_LIMITATIONS,
  };
}
