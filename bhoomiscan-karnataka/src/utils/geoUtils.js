const EARTH_RADIUS_METERS = 6378137;
const SQ_METERS_PER_ACRE = 4046.8564224;
const SQ_METERS_PER_HECTARE = 10000;
const GUNTAS_PER_ACRE = 40;

function validPoints(latLngs) {
  if (!Array.isArray(latLngs)) return [];
  return latLngs.filter(
    (p) =>
      p &&
      Number.isFinite(Number(p.lat)) &&
      Number.isFinite(Number(p.lng))
  );
}

export function calculateGeodesicAreaSqMeters(latLngs) {
  const pts = validPoints(latLngs);
  if (pts.length < 3) return 0;
  let area = 0;
  const len = pts.length;

  for (let i = 0; i < len; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % len];
    const lon1 = (Number(p1.lng) * Math.PI) / 180;
    const lon2 = (Number(p2.lng) * Math.PI) / 180;
    const lat1 = (Number(p1.lat) * Math.PI) / 180;
    const lat2 = (Number(p2.lat) * Math.PI) / 180;

    area += (lon2 - lon1) * (2 + Math.sin(lat1) + Math.sin(lat2));
  }

  return Math.abs((area * EARTH_RADIUS_METERS * EARTH_RADIUS_METERS) / 2);
}

export function computeLandAreaMetrics(latLngs) {
  const sqMeters = calculateGeodesicAreaSqMeters(latLngs);
  const acres = sqMeters / SQ_METERS_PER_ACRE;
  const hectares = sqMeters / SQ_METERS_PER_HECTARE;
  const totalGuntas = acres * GUNTAS_PER_ACRE;

  const wholeAcres = Math.floor(acres);
  const remainingGuntas = (acres - wholeAcres) * GUNTAS_PER_ACRE;

  return {
    sqMeters,
    acres,
    hectares,
    totalGuntas,
    wholeAcres,
    remainingGuntas,
    revenueFormat: `${wholeAcres} Ac ${remainingGuntas.toFixed(1)} Guntas`,
  };
}

export function computePolygonCentroid(latLngs) {
  const pts = validPoints(latLngs);
  if (pts.length === 0) return { lat: 12.5218, lng: 76.8951 };
  const sum = pts.reduce(
    (acc, pt) => ({
      lat: acc.lat + Number(pt.lat),
      lng: acc.lng + Number(pt.lng),
    }),
    { lat: 0, lng: 0 }
  );
  return {
    lat: sum.lat / pts.length,
    lng: sum.lng / pts.length,
  };
}

export function createSampleIrregularPlot(centerLat, centerLng) {
  const lat = Number.isFinite(Number(centerLat)) ? Number(centerLat) : 12.5218;
  const lng = Number.isFinite(Number(centerLng)) ? Number(centerLng) : 76.8951;
  return [
    { lat: lat + 0.00062, lng: lng - 0.00058 },
    { lat: lat + 0.00074, lng: lng + 0.00046 },
    { lat: lat + 0.00005, lng: lng + 0.00072 },
    { lat: lat - 0.00065, lng: lng + 0.00038 },
    { lat: lat - 0.00052, lng: lng - 0.00064 },
  ];
}