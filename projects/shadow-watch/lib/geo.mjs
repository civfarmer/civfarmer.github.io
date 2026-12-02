// Minimal geodesy for rule evaluation and input validation.
const R = 6371.0088; // mean Earth radius, km

export function isValidLonLat(lon, lat) {
  return (
    Number.isFinite(lon) &&
    Number.isFinite(lat) &&
    lon >= -180 &&
    lon <= 180 &&
    lat >= -90 &&
    lat <= 90 &&
    !(lon === 0 && lat === 0) // AIS "null island" default — treat as invalid
  );
}

/** Great-circle distance in km between [lon,lat] pairs. */
export function haversineKm([lon1, lat1], [lon2, lat2]) {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Implied speed in knots between two timed positions. */
export function impliedKnots(a, b, seconds) {
  if (!(seconds > 0)) return Infinity;
  return haversineKm(a, b) / 1.852 / (seconds / 3600);
}
