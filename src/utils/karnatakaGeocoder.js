import { KARNATAKA_DISTRICTS } from '../data/karnatakaData';

const boundaryCache = new Map();
let cachedKgisVillageLayerId = undefined;

function isInsideKarnataka(lat, lng) {
  return lat >= 11.4 && lat <= 18.65 && lng >= 73.9 && lng <= 78.7;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

export function matchKarnatakaDistrict(rawDistrictName = '') {
  const clean = rawDistrictName
    .toLowerCase()
    .replace(/\b(district|taluk|taluku|taluq)\b/g, '')
    .trim();
  if (!clean) return null;

  const aliases = {
    bangalore: 'bengaluru-urban',
    'bangalore urban': 'bengaluru-urban',
    'bangalore rural': 'bengaluru-rural',
    mysore: 'mysuru',
    bellary: 'ballari',
    belgaum: 'belagavi',
    gulbarga: 'kalaburagi',
    bijapur: 'vijayapura',
    shimoga: 'shivamogga',
    tumkur: 'tumakuru',
    chickmagalur: 'chikkamagaluru',
    chikmagalur: 'chikkamagaluru',
    chikballapur: 'chikkaballapura',
    chikkaballapur: 'chikkaballapura',
    chamarajanagar: 'chamarajanagara',
    bagalkot: 'bagalkote',
    yadgir: 'yadgir',
    davanagere: 'davanagere',
    'north canara': 'uttara-kannada',
    'south canara': 'dakshina-kannada',
    mudhola: 'bagalkote',
    gangavati: 'koppal',
  };

  for (const [alias, id] of Object.entries(aliases)) {
    if (clean === alias || new RegExp(`\\b${alias}\\b`, 'i').test(clean)) {
      return KARNATAKA_DISTRICTS.find((d) => d.id === id) || null;
    }
  }

  const byDistrict = KARNATAKA_DISTRICTS.find(
    (d) =>
      clean.includes(d.name.toLowerCase()) ||
      d.name.toLowerCase().includes(clean)
  );
  if (byDistrict) return byDistrict;

  for (const dist of KARNATAKA_DISTRICTS) {
    for (const taluk of dist.taluks) {
      const tName = taluk.name.toLowerCase().split('(')[0].trim();
      if (tName.length >= 3 && new RegExp(`\\b${tName}\\b`, 'i').test(clean)) {
        return dist;
      }
    }
  }

  return null;
}

export function findNearestKarnatakaDistrict(lat, lng) {
  let bestDistrict = null;
  let minDistanceSq = Infinity;

  for (const dist of KARNATAKA_DISTRICTS) {
    for (const taluk of dist.taluks) {
      const tLat = taluk.lat ?? taluk.villages?.[0]?.lat;
      const tLng = taluk.lng ?? taluk.villages?.[0]?.lng;
      if (Number.isFinite(Number(tLat)) && Number.isFinite(Number(tLng))) {
        const d2 = (lat - Number(tLat)) ** 2 + (lng - Number(tLng)) ** 2;
        if (d2 < minDistanceSq) {
          minDistanceSq = d2;
          bestDistrict = dist;
        }
      }
      for (const v of taluk.villages || []) {
        if (Number.isFinite(Number(v.lat)) && Number.isFinite(Number(v.lng))) {
          const vd2 = (lat - Number(v.lat)) ** 2 + (lng - Number(v.lng)) ** 2;
          if (vd2 < minDistanceSq) {
            minDistanceSq = vd2;
            bestDistrict = dist;
          }
        }
      }
    }
  }

  return bestDistrict;
}

export async function reverseGeocodePlace(lat, lng) {
  try {
    const res = await fetchWithTimeout(
      `/nominatim-api/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1`
    );
    if (res.ok) {
      const data = await res.json();
      const addr = data.address || {};
      const place =
        addr.village ||
        addr.hamlet ||
        addr.suburb ||
        addr.neighbourhood ||
        addr.town ||
        addr.city ||
        addr.county ||
        data.name;
      const district = addr.state_district || addr.county || '';
      if (place) {
        return {
          name: place,
          subtitle: [place, addr.county, district, addr.state]
            .filter(Boolean)
            .join(', '),
          districtHint: district,
        };
      }
    }
  } catch {
    // Fallback below
  }

  try {
    const res = await fetchWithTimeout(
      `/photon-api/reverse?lat=${lat}&lon=${lng}&lang=en`
    );
    if (res.ok) {
      const data = await res.json();
      const p = data.features?.[0]?.properties;
      if (p) {
        const place = p.name || p.village || p.town || p.city || p.county;
        if (place) {
          return {
            name: place,
            subtitle: [place, p.county || p.district, p.state]
              .filter(Boolean)
              .join(', '),
            districtHint: p.county || p.district || '',
          };
        }
      }
    }
  } catch {
    // Fallback below
  }

  try {
    const res = await fetchWithTimeout(
      `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?location=${lng},${lat}&f=json`
    );
    if (res.ok) {
      const data = await res.json();
      const a = data.address || {};
      const place = a.Neighborhood || a.City || a.Subregion || a.Match_addr;
      if (place) {
        return {
          name: place,
          subtitle: [place, a.Subregion, a.Region].filter(Boolean).join(', '),
          districtHint: a.Subregion || '',
        };
      }
    }
  } catch {
    // Ignore
  }

  return null;
}

export function searchLocalKarnatakaPlaces(query) {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];

  const matches = [];
  for (const dist of KARNATAKA_DISTRICTS) {
    for (const taluk of dist.taluks) {
      const tLat = taluk.lat ?? taluk.villages?.[0]?.lat;
      const tLng = taluk.lng ?? taluk.villages?.[0]?.lng;

      if (
        taluk.name.toLowerCase().includes(q) &&
        Number.isFinite(Number(tLat)) &&
        Number.isFinite(Number(tLng))
      ) {
        matches.push({
          id: `local-taluk-${dist.id}-${taluk.name}`,
          name: taluk.name,
          subtitle: `${taluk.name} Taluk, ${dist.name} District, Karnataka`,
          districtHint: dist.name,
          lat: Number(tLat),
          lng: Number(tLng),
          source: 'Taluk',
        });
      }
      for (const v of taluk.villages || []) {
        if (
          !v.name.endsWith('(HQ)') &&
          v.name.toLowerCase().includes(q) &&
          Number.isFinite(Number(v.lat)) &&
          Number.isFinite(Number(v.lng))
        ) {
          matches.push({
            id: `local-village-${dist.id}-${taluk.name}-${v.name}`,
            name: v.name,
            subtitle: `${taluk.name} Taluk, ${dist.name} District, Karnataka`,
            districtHint: dist.name,
            lat: Number(v.lat),
            lng: Number(v.lng),
            source: 'Village',
          });
        }
      }
    }
  }
  return matches.slice(0, 5);
}

export async function searchKarnatakaPlaces(query, biasLat = 14.5, biasLng = 75.8) {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const localHits = searchLocalKarnatakaPlaces(trimmed);
  let remoteHits = [];

  try {
    const url = `/photon-api/api/?q=${encodeURIComponent(
      trimmed
    )}&lat=${biasLat}&lon=${biasLng}&limit=15&lang=en`;
    const res = await fetchWithTimeout(url, {}, 4000);
    if (res.ok) {
      const data = await res.json();
      const features = (data.features || []).filter((f) => {
        const [lng, lat] = f.geometry?.coordinates || [];
        if (lat == null || lng == null || !isInsideKarnataka(lat, lng)) {
          return false;
        }
        const state = (f.properties?.state || '').toLowerCase();
        return !state || state.includes('karnataka') || state.includes('ಕರ್ನಾಟಕ');
      });

      remoteHits = features.map((f, idx) => {
        const p = f.properties || {};
        const [lng, lat] = f.geometry.coordinates;
        const subtitle = [
          p.city || p.town || p.village || p.locality,
          p.county || p.district,
          p.state,
        ]
          .filter(Boolean)
          .join(', ');
        return {
          id: `photon-${p.osm_id || idx}-${lat.toFixed(4)}`,
          name: p.name || trimmed,
          subtitle: subtitle || 'Karnataka, India',
          districtHint: p.county || p.district || '',
          lat,
          lng,
          source: p.osm_value || 'Place',
        };
      });
    }
  } catch {
    // Fall through to Nominatim
  }

  if (remoteHits.length < 3) {
    try {
      const nomUrl = `/nominatim-api/search?format=jsonv2&addressdetails=1&limit=10&countrycodes=in&viewbox=74.0,18.6,78.6,11.5&q=${encodeURIComponent(
        `${trimmed}, Karnataka, India`
      )}`;
      const res = await fetchWithTimeout(nomUrl, {}, 4500);
      if (res.ok) {
        const items = await res.json();
        const nomMapped = items
          .filter((item) =>
            isInsideKarnataka(parseFloat(item.lat), parseFloat(item.lon))
          )
          .map((item) => ({
            id: `nom-${item.place_id}`,
            name: item.name || item.display_name.split(',')[0],
            subtitle: item.display_name,
            districtHint:
              item.address?.state_district || item.address?.county || '',
            lat: parseFloat(item.lat),
            lng: parseFloat(item.lon),
            source: item.type || 'Village',
          }));
        remoteHits = [...remoteHits, ...nomMapped];
      }
    } catch {
      // Fall through to ArcGIS
    }
  }

  if (localHits.length === 0 && remoteHits.length < 2) {
    try {
      const arcUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?SingleLine=${encodeURIComponent(
        `${trimmed}, Karnataka, India`
      )}&countryCode=IND&searchExtent=74.0,11.5,78.6,18.6&outFields=PlaceName,Subregion,Region,Match_addr,Type&maxLocations=8&f=json`;
      const res = await fetchWithTimeout(arcUrl, {}, 4500);
      if (res.ok) {
        const data = await res.json();
        const arcMapped = (data.candidates || [])
          .filter(
            (c) =>
              c.location &&
              isInsideKarnataka(c.location.y, c.location.x) &&
              (c.score || 0) >= 65
          )
          .map((c, idx) => ({
            id: `arc-${idx}-${c.location.y.toFixed(4)}`,
            name: c.attributes?.PlaceName || c.address.split(',')[0] || trimmed,
            subtitle:
              c.attributes?.Match_addr || c.address || 'Karnataka, India',
            districtHint: c.attributes?.Subregion || '',
            lat: c.location.y,
            lng: c.location.x,
            source: c.attributes?.Type || 'Place',
          }));
        remoteHits = [...remoteHits, ...arcMapped];
      }
    } catch {
      // Ignore
    }
  }

  const combined = [...localHits, ...remoteHits];
  const deduped = [];
  for (const item of combined) {
    const duplicate = deduped.some(
      (existing) =>
        existing.name.toLowerCase() === item.name.toLowerCase() &&
        Math.abs(existing.lat - item.lat) < 0.025 &&
        Math.abs(existing.lng - item.lng) < 0.025
    );
    if (!duplicate) deduped.push(item);
  }

  return deduped.slice(0, 10);
}

function getGeoJsonLatLngSpan(geojson) {
  let minLat = 90,
    maxLat = -90,
    minLng = 180,
    maxLng = -180;
  const walk = (coords) => {
    if (typeof coords[0] === 'number') {
      const [lng, lat] = coords;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
    } else {
      for (const c of coords) walk(c);
    }
  };
  if (geojson?.coordinates) walk(geojson.coordinates);
  return {
    latSpan: maxLat - minLat,
    lngSpan: maxLng - minLng,
  };
}

function pickVillageNameFromProps(props = {}, fallbackName = '') {
  return (
    props.KGISVillageName ||
    props.KGISHobliName ||
    props.Village_Name ||
    props.VILLAGE_NAME ||
    props.VillageName ||
    props.VILNAME ||
    props.vilname ||
    props.vil_name ||
    props.VILLAGE ||
    props.village ||
    props.gpname ||
    props.GPNAME ||
    props.NAME ||
    props.name ||
    fallbackName
  );
}

async function queryArcGisVillagePoint(queryBaseUrl, lat, lng, fallbackName) {
  const params = `geometry=${lng},${lat}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=true&outSR=4326`;

  const res = await fetchWithTimeout(`${queryBaseUrl}?f=json&${params}`, {}, 3500);
  if (!res.ok) return null;
  const data = await res.json();

  if (data.error || !data.features || data.features.length === 0) return null;
  const feat = data.features[0];
  const rings = feat.geometry?.rings;
  if (!rings || rings.length === 0) return null;

  const geojson = { type: 'Polygon', coordinates: rings };
  const span = getGeoJsonLatLngSpan(geojson);
  if (span.latSpan > 0.25 || span.lngSpan > 0.25) return null;

  return {
    geojson,
    boundaryName: pickVillageNameFromProps(feat.attributes, fallbackName),
    isExactMatch: true,
  };
}

async function getKgisVillageLayerId() {
  if (cachedKgisVillageLayerId !== undefined) return cachedKgisVillageLayerId;
  try {
    const res = await fetchWithTimeout(
      '/kgis-api/kgismaps/rest/services/Boundaries/Admin_Dynamic/MapServer?f=json',
      {},
      3000
    );
    if (res.ok) {
      const data = await res.json();
      const vLayer = (data.layers || []).find((l) =>
        /village/i.test(l.name || '')
      );
      cachedKgisVillageLayerId = vLayer ? vLayer.id : null;
      return cachedKgisVillageLayerId;
    }
  } catch {
    // Ignore
  }
  cachedKgisVillageLayerId = null;
  return null;
}

export async function fetchPlaceBoundaryGeoJSON(
  placeName,
  lat,
  lng,
  subtitle = ''
) {
  const cleanName = (placeName || '').replace(/\s*\(HQ\)\s*$/i, '').trim();
  const cacheKey = `${cleanName}::${lat?.toFixed(4)}::${lng?.toFixed(4)}`;
  if (boundaryCache.has(cacheKey)) {
    return boundaryCache.get(cacheKey);
  }

  if (lat != null && lng != null) {
    try {
      const layerId = await getKgisVillageLayerId();
      if (layerId !== null) {
        const kgisResult = await queryArcGisVillagePoint(
          `/kgis-api/kgismaps/rest/services/Boundaries/Admin_Dynamic/MapServer/${layerId}/query`,
          lat,
          lng,
          cleanName
        );
        if (kgisResult) {
          boundaryCache.set(cacheKey, kgisResult);
          return kgisResult;
        }
      }
    } catch {
      // Continue
    }

    for (const layerNum of [3, 4]) {
      try {
        const bharatResult = await queryArcGisVillagePoint(
          `/bharatmap-api/gismapservice/rest/services/BharatMapService/Admin_Boundary_Village/MapServer/${layerNum}/query`,
          lat,
          lng,
          cleanName
        );
        if (bharatResult) {
          boundaryCache.set(cacheKey, bharatResult);
          return bharatResult;
        }
      } catch {
        // Continue
      }
    }
  }

  const subtitleFirstPart = (subtitle || '').split(',')[0]?.trim();
  const candidates = [cleanName];
  if (
    subtitleFirstPart &&
    subtitleFirstPart.toLowerCase() !== cleanName.toLowerCase()
  ) {
    candidates.push(subtitleFirstPart);
  }
  const firstWord = cleanName.split(/\s+/)[0];
  if (firstWord && firstWord.length > 3 && !candidates.includes(firstWord)) {
    candidates.push(firstWord);
  }

  for (const name of candidates) {
    try {
      const q = `${name}, Karnataka, India`;
      const url = `/nominatim-api/search?format=jsonv2&polygon_geojson=1&limit=5&countrycodes=in&q=${encodeURIComponent(
        q
      )}`;
      const res = await fetchWithTimeout(url, {}, 4500);
      if (res.ok) {
        const items = await res.json();
        for (const it of items) {
          if (
            it.geojson &&
            (it.geojson.type === 'Polygon' || it.geojson.type === 'MultiPolygon')
          ) {
            const span = getGeoJsonLatLngSpan(it.geojson);
            if (span.latSpan <= 0.18 && span.lngSpan <= 0.18) {
              const result = {
                geojson: it.geojson,
                boundaryName: it.name || name,
                isExactMatch: true,
              };
              boundaryCache.set(cacheKey, result);
              return result;
            }
          }
        }
      }
    } catch {
      // Continue
    }
  }

  if (lat != null && lng != null) {
    try {
      const q = `[out:json][timeout:6];is_in(${lat},${lng})->.a;(way(pivot.a)["place"~"village|town|suburb|hamlet|neighbourhood"];rel(pivot.a)["boundary"="administrative"]["admin_level"~"^(8|9|10|11)$"];);out tags;`;
      const res = await fetchWithTimeout(
        'https://overpass-api.de/api/interpreter',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `data=${encodeURIComponent(q)}`,
        },
        5000
      );

      if (res.ok) {
        const data = await res.json();
        const elements = (data.elements || []).sort((a, b) => {
          const levelA = a.tags?.place ? 12 : Number(a.tags?.admin_level || 0);
          const levelB = b.tags?.place ? 12 : Number(b.tags?.admin_level || 0);
          return levelB - levelA;
        });

        if (elements.length > 0) {
          const tightest = elements[0];
          const prefix = tightest.type === 'way' ? 'W' : 'R';
          const lookupUrl = `/nominatim-api/lookup?osm_ids=${prefix}${tightest.id}&format=jsonv2&polygon_geojson=1`;
          const lRes = await fetchWithTimeout(lookupUrl, {}, 4500);
          if (lRes.ok) {
            const lItems = await lRes.json();
            const polyItem = lItems.find(
              (it) =>
                it.geojson &&
                (it.geojson.type === 'Polygon' ||
                  it.geojson.type === 'MultiPolygon')
            );
            if (polyItem) {
              const result = {
                geojson: polyItem.geojson,
                boundaryName:
                  tightest.tags?.['name:en'] ||
                  tightest.tags?.name ||
                  polyItem.name ||
                  cleanName,
                isExactMatch: true,
              };
              boundaryCache.set(cacheKey, result);
              return result;
            }
          }
        }
      }
    } catch {
      // Ignore
    }
  }

  boundaryCache.set(cacheKey, null);
  return null;
}