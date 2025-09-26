const EARTH_RADIUS_KM = 6371;

function toRad(value) {
  return (value * Math.PI) / 180;
}

function haversineDistance(from, to) {
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLng / 2) * Math.sin(dLng / 2) * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_KM * c;
}

function bearingBetween(from, to) {
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLng = toRad(to.lng - from.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

function estimateEta(distanceKm, speedKph) {
  const safeSpeed = Math.max(speedKph || 20, 5);
  const hours = distanceKm / safeSpeed;
  return Math.round(hours * 60 * 60);
}

function smoothPolyline(points) {
  if (!points?.length) return [];
  const smoothed = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const current = points[i];
    const next = points[i + 1];
    smoothed.push({
      lat: (prev.lat + current.lat + next.lat) / 3,
      lng: (prev.lng + current.lng + next.lng) / 3
    });
  }
  smoothed.push(points[points.length - 1]);
  return smoothed;
}

export { haversineDistance, bearingBetween, estimateEta, smoothPolyline };
