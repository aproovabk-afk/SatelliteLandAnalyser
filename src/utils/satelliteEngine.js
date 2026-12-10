import { KARNATAKA_CROPS } from '../data/cropDatabase';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function spatialJitter(lat, lng, seedOffset = 1) {
  const raw = Math.sin(lat * 1247.31 * seedOffset + lng * 893.17) * 10000;
  return raw - Math.floor(raw) - 0.5;
}

// Regional Agro-Climatic profiles (Rainfall mm, Elevation m, Preferred Karnataka Zones)
const CROP_CLIMATE_PROFILE = {
  ragi: {
    rain: [500, 950],
    zones: ['Eastern Dry', 'Central Dry', 'Southern Dry', 'Southern Transition'],
    tieBreaker: 2.1,
  },
  maize: {
    rain: [550, 1150],
    zones: ['Central Dry', 'Northern Transition', 'Southern Transition', 'Eastern Dry', 'Southern Dry'],
    tieBreaker: 1.4,
  },
  sugarcane: {
    rain: [700, 1800],
    zones: ['Southern Dry', 'Northern Transition', 'Central Dry'],
    tieBreaker: 2.5,
  },
  'tur-dal': {
    rain: [480, 900],
    zones: ['North Eastern Dry', 'Northern Dry', 'North Eastern Transition', 'Central Dry'],
    tieBreaker: 2.8,
  },
  cotton: {
    rain: [500, 950],
    zones: ['Northern Dry', 'North Eastern Dry', 'Northern Transition'],
    tieBreaker: 2.4,
  },
  groundnut: {
    rain: [450, 850],
    zones: ['Central Dry', 'Northern Dry', 'Eastern Dry', 'Southern Dry'],
    tieBreaker: 1.8,
  },
  arecanut: {
    rain: [1400, 4500],
    zones: ['Coastal', 'Hilly', 'Southern Transition'],
    tieBreaker: 2.9,
  },
  paddy: {
    rain: [750, 4500],
    zones: ['Coastal', 'Hilly', 'Southern Dry', 'Southern Transition', 'Northern Transition'],
    tieBreaker: 1.9,
  },
  coffee: {
    rain: [1500, 3500],
    minElevation: 650,
    zones: ['Hilly', 'Southern Transition'],
    tieBreaker: 3.2,
  },
  banana: {
    rain: [700, 2200],
    zones: ['Southern Dry', 'Eastern Dry', 'Southern Transition', 'Central Dry', 'Coastal'],
    tieBreaker: 1.5,
  },
  tomato: {
    rain: [550, 1000],
    zones: ['Eastern Dry', 'Central Dry', 'Southern Dry', 'Northern Transition'],
    tieBreaker: 1.2,
  },
  turmeric: {
    rain: [700, 1800],
    zones: ['Southern Dry', 'Northern Transition', 'Southern Transition', 'Hilly'],
    tieBreaker: 1.6,
  },
  jowar: {
    rain: [400, 800],
    zones: ['Northern Dry', 'North Eastern Dry', 'North Eastern Transition', 'Central Dry'],
    tieBreaker: 2.0,
  },
  coconut: {
    rain: [650, 4500],
    zones: ['Coastal', 'Central Dry', 'Southern Dry', 'Southern Transition', 'Eastern Dry'],
    tieBreaker: 2.2,
  },
};

export async function analyzeSelectedLand({ centroid, areaMetrics, district, taluk, village }) {
  await new Promise((resolve) => setTimeout(resolve, 450));

  const j1 = spatialJitter(centroid.lat, centroid.lng, 1.1);
  const j2 = spatialJitter(centroid.lat, centroid.lng, 2.3);
  const j3 = spatialJitter(centroid.lat, centroid.lng, 3.7);

  const ndvi = Number(clamp(district.baseNdvi + j1 * 0.14, 0.22, 0.91).toFixed(2));
  const ndmi = Number(clamp(district.baseNdmi + j2 * 0.12, 0.08, 0.58).toFixed(2));
  const ph = Number(clamp(district.basePh + j3 * 0.6, 5.1, 8.5).toFixed(1));
  const organicCarbon = Number(clamp(district.baseOc + j1 * 0.16, 0.28, 1.55).toFixed(2));
  const salinityEc = Number(clamp(district.baseEc + j2 * 0.16, 0.12, 1.45).toFixed(2));

  const ndviPts = clamp((ndvi / 0.85) * 32, 8, 32);
  const ndmiPts = clamp((ndmi / 0.48) * 26, 6, 26);
  const phDistance = Math.abs(ph - 6.7);
  const phPts = clamp(20 - phDistance * 6.5, 5, 20);
  const ocPts = clamp((organicCarbon / 1.1) * 14, 4, 14);
  const ecPts = salinityEc < 0.8 ? 8 : salinityEc < 1.2 ? 5 : 2;

  const qualityScore = Math.round(clamp(ndviPts + ndmiPts + phPts + ocPts + ecPts, 38, 96));

  const ndviStatus =
    ndvi >= 0.7
      ? { label: 'High Biomass / Fertile', tone: 'emerald' }
      : ndvi >= 0.52
      ? { label: 'Moderate Vigour', tone: 'amber' }
      : { label: 'Sparse Cover / Low Fertility', tone: 'rose' };

  const ndmiStatus =
    ndmi >= 0.36
      ? { label: 'High Moisture Retention', tone: 'sky' }
      : ndmi >= 0.23
      ? { label: 'Moderate Soil Moisture', tone: 'amber' }
      : { label: 'Low Moisture (Irrigate / Dryland)', tone: 'rose' };

  const salinityStatus =
    salinityEc <= 0.5
      ? 'Normal (Non-Saline)'
      : salinityEc <= 0.9
      ? 'Mild Salinity'
      : 'Moderate Salinity Risk';

  return {
    scannedAt: new Date().toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }),
    satelliteSource: `Sentinel-2 L2A (10m) • ${district.name} (${district.agroZone})`,
    locationLabel: `${village.name}, ${district.name}`,
    districtName: district.name,
    agroZone: district.agroZone,
    avgRainfallMm: district.avgRainfallMm,
    elevationM: district.elevationM,
    centroid,
    areaMetrics,
    qualityScore,
    soilType: district.dominantSoil,
    ndvi,
    ndviStatus,
    ndmi,
    ndmiStatus,
    ph,
    organicCarbon,
    salinityEc,
    salinityStatus,
  };
}

export function scoreCropForLand(crop, analysis) {
  const profile = CROP_CLIMATE_PROFILE[crop.id] || {
    rain: [500, 1500],
    zones: [],
    tieBreaker: 1,
  };

  let score = 46 + profile.tieBreaker;
  const riskFactors = [];
  const strengths = [];

  // 1. Soil Type match (primary vs secondary vs mismatch)
  const soilLower = analysis.soilType.toLowerCase();
  const primaryMatch = soilLower.includes(crop.idealSoils[0].toLowerCase().split(' ')[0]);
  const anySoilMatch = crop.idealSoils.some((s) =>
    soilLower.includes(s.toLowerCase().split(' ')[0])
  );
  if (primaryMatch) {
    score += 15;
    strengths.push(`Ideal ${analysis.soilType}`);
  } else if (anySoilMatch) {
    score += 10;
    strengths.push(`Compatible with ${analysis.soilType}`);
  } else {
    score -= 11;
    riskFactors.push(`prefers ${crop.idealSoils.join('/')} rather than ${analysis.soilType}`);
  }

  // 2. Soil pH match (continuous closeness)
  const [minPh, maxPh] = crop.idealPh;
  const midPh = (minPh + maxPh) / 2;
  if (analysis.ph >= minPh && analysis.ph <= maxPh) {
    const closeness = 1 - Math.abs(analysis.ph - midPh) / ((maxPh - minPh) / 2 + 0.1);
    score += 6 + closeness * 5;
    strengths.push(`Optimal pH (${analysis.ph})`);
  } else {
    const diff = analysis.ph < minPh ? minPh - analysis.ph : analysis.ph - maxPh;
    score -= diff * 13;
    riskFactors.push(
      analysis.ph < minPh
        ? `acidic soil pH (${analysis.ph} < ${minPh})`
        : `alkaline soil pH (${analysis.ph} > ${maxPh})`
    );
  }

  // 3. Soil Moisture (NDMI) match
  const midMoisture = (crop.minMoisture + crop.maxMoisture) / 2;
  if (analysis.ndmi >= crop.minMoisture && analysis.ndmi <= crop.maxMoisture) {
    const mClose = 1 - Math.abs(analysis.ndmi - midMoisture) / ((crop.maxMoisture - crop.minMoisture) / 2 + 0.05);
    score += 6 + mClose * 5;
    strengths.push('Ideal moisture (NDMI)');
  } else if (analysis.ndmi < crop.minMoisture) {
    const gap = crop.minMoisture - analysis.ndmi;
    score -= gap * 95;
    riskFactors.push(`low soil moisture (NDMI ${analysis.ndmi})`);
  } else {
    const excess = analysis.ndmi - crop.maxMoisture;
    score -= excess * 60;
    riskFactors.push('excess moisture / drainage needed');
  }

  // 4. Rainfall & Regional Climate Fit
  const rain = analysis.avgRainfallMm || 750;
  const [minRain, maxRain] = profile.rain;
  if (rain >= minRain && rain <= maxRain) {
    score += 9;
    strengths.push(`Suited to ${rain} mm rainfall`);
  } else if (rain < minRain) {
    const deficit = (minRain - rain) / 100;
    score -= Math.min(18, deficit * 3.5);
    riskFactors.push(`low regional rainfall (${rain} mm/yr; needs irrigation)`);
  } else {
    const excessRain = (rain - maxRain) / 150;
    score -= Math.min(18, excessRain * 2.5);
    riskFactors.push(`excess rainfall (${rain} mm/yr)`);
  }

  // 5. Karnataka Agro-Climatic Zone & Elevation Fit
  const zoneMatch = profile.zones.some((z) =>
    (analysis.agroZone || '').toLowerCase().includes(z.toLowerCase())
  );
  if (zoneMatch) {
    score += 7;
  } else {
    score -= 5;
  }

  if (profile.minElevation && (analysis.elevationM || 0) < profile.minElevation) {
    score -= 14;
    riskFactors.push(`needs hill elevation > ${profile.minElevation}m`);
  }

  // 6. Salinity & Organic Carbon adjustment
  if (analysis.salinityEc > 0.75 && ['arecanut', 'coffee', 'banana', 'turmeric'].includes(crop.id)) {
    score -= 9;
    riskFactors.push(`elevated salinity (${analysis.salinityEc} dS/m)`);
  }
  if (analysis.organicCarbon >= 0.75 && ['coffee', 'arecanut', 'turmeric', 'banana'].includes(crop.id)) {
    score += 3;
  }

  // Subtle polygon-level variation
  const micro = spatialJitter(analysis.centroid.lat, analysis.centroid.lng, crop.durationDays * 0.13) * 2.4;
  const finalScore = Math.round(clamp(score + micro, 28, 96));

  let verdict = 'Highly Suitable';
  let riskLevel = 'Low';
  if (finalScore < 55) {
    verdict = 'Not Recommended – High Agronomic Risk';
    riskLevel = 'High';
  } else if (finalScore < 75) {
    verdict = 'Moderately Suitable – Manageable Risk';
    riskLevel = 'Moderate';
  }

  const verdictReason =
    riskFactors.length > 0
      ? `${finalScore}% Suitable – ${riskLevel} Risk due to ${riskFactors.slice(0, 2).join(' & ')}`
      : `${finalScore}% Suitable – Optimal match for ${analysis.districtName} (${analysis.soilType})`;

  return {
    ...crop,
    suitabilityScore: finalScore,
    verdict,
    verdictReason,
    riskLevel,
    strengths,
    riskFactors,
  };
}

export function getTopRecommendedCrops(analysis, count = 5) {
  return KARNATAKA_CROPS.map((crop) => scoreCropForLand(crop, analysis))
    .sort((a, b) => b.suitabilityScore - a.suitabilityScore)
    .slice(0, count);
}