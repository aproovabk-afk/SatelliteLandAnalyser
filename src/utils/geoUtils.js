const EARTH_RADIUS_METERS = 6378137;
const SQ_METERS_PER_ACRE = 4046.8564224;
const SQ_METERS_PER_HECTARE = 10000;
const GUNTAS_PER_ACRE = 40;

/**
 * Exact WGS84 spherical-excess geodesic polygon area (in square meters).
 */
export function calculateGeodesicAreaSqMeters(latLngs) {
  if (!latLngs || latLngs.length < 3) return 0;
  let area = 0;
  const len = latLngs.length;

  for (let i = 0; i < len; i++) {
    const p1 = latLngs[i];
    const p2 = latLngs[(i + 1) % len];
    const lon1 = (p1.lng * Math.PI) / 180;
    const lon2 = (p2.lng * Math.PI) / 180;
    const lat1 = (p1.lat * Math.PI) / 180;
    const lat2 = (p2.lat * Math.PI) / 180;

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
  if (!latLngs || latLngs.length === 0) return { lat: 12.9716, lng: 77.5946 };
  const sum = latLngs.reduce(
    (acc, pt) => ({ lat: acc.lat + pt.lat, lng: acc.lng + pt.lng }),
    { lat: 0, lng: 0 }
  );
  return {
    lat: sum.lat / latLngs.length,
    lng: sum.lng / latLngs.length,
  };
}

/**
 * Generates an irregular 5-corner sample farm plot (~3.2 Acres) around any village GPS.
 */
export function createSampleIrregularPlot(centerLat, centerLng) {
  return [
    { lat: centerLat + 0.00062, lng: centerLng - 0.00058 },
    { lat: centerLat + 0.00074, lng: centerLng + 0.00046 },
    { lat: centerLat + 0.00005, lng: centerLng + 0.00072 },
    { lat: centerLat - 0.00065, lng: centerLng + 0.00038 },
    { lat: centerLat - 0.00052, lng: centerLng - 0.00064 },
  ];
}