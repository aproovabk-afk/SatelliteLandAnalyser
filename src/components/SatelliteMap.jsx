import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '@geoman-io/leaflet-geoman-free';
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css';
import {
  Layers,
  Crosshair,
  Maximize2,
  MousePointerClick,
  Trash2,
  PencilRuler,
  LocateFixed,
  Expand,
  Shrink,
  Search,
  X,
  MapPin,
  Loader2,
  Move,
  Navigation,
  ExternalLink,
} from 'lucide-react';
import {
  searchKarnatakaPlaces,
  searchLocalKarnatakaPlaces,
  fetchPlaceBoundaryGeoJSON,
} from '../utils/karnatakaGeocoder';

function getCompassDirection(fromLat, fromLng, toLat, toLng) {
  const lat1 = (fromLat * Math.PI) / 180;
  const lat2 = (toLat * Math.PI) / 180;
  const dLng = ((toLng - fromLng) * Math.PI) / 180;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const deg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  const dirs = [
    'North (N)',
    'North-East (NE)',
    'East (E)',
    'South-East (SE)',
    'South (S)',
    'South-West (SW)',
    'West (W)',
    'North-West (NW)',
  ];
  return { deg: Math.round(deg), label: dirs[Math.round(deg / 45) % 8] };
}

function getHaversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function SatelliteMap({
  village = { name: 'Mandya', lat: 12.5218, lng: 76.8951 },
  polygonCoords = [],
  areaMetrics = {
    acres: 0,
    totalGuntas: 0,
    sqMeters: 0,
    hectares: 0,
    revenueFormat: '0 Ac 0.0 Guntas',
  },
  centroid = { lat: 12.5218, lng: 76.8951 },
  onPolygonChange,
  onResetSamplePlot,
  onLocateUserGps,
  onSelectSearchPlace,
  onMoveLocation,
}) {
  const wrapperRef = useRef(null);
  const mapContainerRef = useRef(null);
  const searchOverlayRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const drawnLayerRef = useRef(null);
  const pinMarkerRef = useRef(null);
  const boundaryLayerRef = useRef(null);
  const boundaryBoundsRef = useRef(null);
  const routeLayerRef = useRef(null);
  const layerGroupsRef = useRef({});
  const skipNextSearchRef = useRef(false);

  const onPolygonChangeRef = useRef(onPolygonChange);
  const onMoveLocationRef = useRef(onMoveLocation || onLocateUserGps);
  const cursorModeRef = useRef('edit');

  const [mapStyle, setMapStyle] = useState('google-hybrid');
  const [zoomLevel, setZoomLevel] = useState(16);
  const [boundaryLabel, setBoundaryLabel] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [cursorMode, setCursorMode] = useState('edit');

  const [isRouting, setIsRouting] = useState(false);
  const [routeInfo, setRouteInfo] = useState(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);

  useEffect(() => {
    onPolygonChangeRef.current = onPolygonChange;
  }, [onPolygonChange]);

  useEffect(() => {
    onMoveLocationRef.current = onMoveLocation || onLocateUserGps;
  }, [onMoveLocation, onLocateUserGps]);

  useEffect(() => {
    cursorModeRef.current = cursorMode;
  }, [cursorMode]);

  useEffect(() => {
    if (searchOverlayRef.current) {
      L.DomEvent.disableClickPropagation(searchOverlayRef.current);
      L.DomEvent.disableScrollPropagation(searchOverlayRef.current);
    }
  }, []);

  useEffect(() => {
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setShowSuggestions(false);
      setHasSearched(false);
      setHighlightedIdx(-1);
      return;
    }

    const instantLocal = searchLocalKarnatakaPlaces(trimmed);
    if (instantLocal.length > 0) {
      setResults(instantLocal);
      setShowSuggestions(true);
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsSearching(true);
      const biasLat = Number.isFinite(Number(village?.lat))
        ? Number(village.lat)
        : 14.5;
      const biasLng = Number.isFinite(Number(village?.lng))
        ? Number(village.lng)
        : 75.8;

      const hits = await searchKarnatakaPlaces(trimmed, biasLat, biasLng);
      if (!cancelled) {
        setResults(hits);
        setHasSearched(true);
        setShowSuggestions(true);
        setHighlightedIdx(-1);
        setIsSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const pickPlace = (place) => {
    if (!place) return;
    skipNextSearchRef.current = true;
    setQuery(place.name);
    setShowSuggestions(false);
    setHighlightedIdx(-1);
    if (typeof onSelectSearchPlace === 'function') {
      onSelectSearchPlace(place);
    }
  };

  const handleSearchKeyDown = async (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setShowSuggestions(true);
      setHighlightedIdx((prev) =>
        results.length > 0 ? (prev + 1) % results.length : -1
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) =>
        results.length > 0 ? (prev - 1 + results.length) % results.length : -1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIdx >= 0 && results[highlightedIdx]) {
        pickPlace(results[highlightedIdx]);
      } else if (results.length > 0) {
        pickPlace(results[0]);
      } else if (query.trim().length >= 2) {
        setIsSearching(true);
        const biasLat = Number.isFinite(Number(village?.lat))
          ? Number(village.lat)
          : 14.5;
        const biasLng = Number.isFinite(Number(village?.lng))
          ? Number(village.lng)
          : 75.8;
        const hits = await searchKarnatakaPlaces(
          query.trim(),
          biasLat,
          biasLng
        );
        setIsSearching(false);
        setResults(hits);
        setHasSearched(true);
        if (hits.length > 0) {
          pickPlace(hits[0]);
        } else {
          setShowSuggestions(true);
        }
      }
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  const extractLatLngs = (layer) => {
    const raw = layer.getLatLngs();
    const ring = Array.isArray(raw[0]) ? raw[0] : raw;
    return ring.map((pt) => ({ lat: pt.lat, lng: pt.lng }));
  };

  const bindPolygonListeners = (layer) => {
    const syncCoords = () => {
      if (typeof onPolygonChangeRef.current === 'function') {
        onPolygonChangeRef.current(extractLatLngs(layer));
      }
    };
    layer.on('click', (ev) => L.DomEvent.stopPropagation(ev));
    layer.on('pm:edit', syncCoords);
    layer.on('pm:dragend', syncCoords);
    layer.on('pm:markerdragend', syncCoords);
    layer.on('pm:vertexadded', syncCoords);
    layer.on('pm:vertexremoved', syncCoords);
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const startLat = Number.isFinite(Number(village?.lat))
      ? Number(village.lat)
      : 12.5218;
    const startLng = Number.isFinite(Number(village?.lng))
      ? Number(village.lng)
      : 76.8951;

    const map = L.map(mapContainerRef.current, {
      center: [startLat, startLng],
      zoom: 16,
      minZoom: 6,
      maxZoom: 21,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 70,
      scrollWheelZoom: true,
      doubleClickZoom: true,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const googleHybrid = L.tileLayer(
      'https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
      {
        maxZoom: 21,
        maxNativeZoom: 19,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        attribution: 'Imagery © Google',
      }
    );

    const googleSat = L.tileLayer(
      'https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
      {
        maxZoom: 21,
        maxNativeZoom: 19,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        attribution: 'Imagery © Google',
      }
    );

    const googleStreet = L.tileLayer(
      'https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
      {
        maxZoom: 21,
        maxNativeZoom: 19,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        attribution: 'Map © Google',
      }
    );

    const esriHybrid = L.layerGroup([
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 21, maxNativeZoom: 18, attribution: 'Tiles © Esri' }
      ),
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 21, maxNativeZoom: 18 }
      ),
    ]);

    let googleTileErrors = 0;
    let switchedBackup = false;
    googleHybrid.on('tileerror', () => {
      googleTileErrors += 1;
      if (googleTileErrors >= 5 && !switchedBackup) {
        switchedBackup = true;
        setMapStyle('esri-hybrid');
      }
    });

    googleHybrid.addTo(map);
    layerGroupsRef.current = {
      'google-hybrid': googleHybrid,
      'google-sat': googleSat,
      'google-street': googleStreet,
      'esri-hybrid': esriHybrid,
    };

    map.on('zoomend', () => {
      setZoomLevel(Number(map.getZoom().toFixed(1)));
    });

    map.on('click', (e) => {
      setShowSuggestions(false);
      if (
        map.pm.globalDrawModeEnabled() ||
        map.pm.globalRemovalModeEnabled() ||
        map.pm.globalDragModeEnabled()
      ) {
        return;
      }
      if (typeof onMoveLocationRef.current === 'function') {
        onMoveLocationRef.current(e.latlng.lat, e.latlng.lng);
      }
    });

    map.pm.addControls({
      position: 'topright',
      drawMarker: false,
      drawCircleMarker: false,
      drawPolyline: false,
      drawRectangle: false,
      drawCircle: false,
      drawText: false,
      cutPolygon: false,
      rotateMode: false,
      drawPolygon: true,
      editMode: true,
      dragMode: true,
      removalMode: true,
    });

    map.pm.setPathOptions({
      color: '#22c55e',
      fillColor: '#4ade80',
      fillOpacity: 0.25,
      weight: 3,
    });

    map.on('pm:create', (e) => {
      if (drawnLayerRef.current && map.hasLayer(drawnLayerRef.current)) {
        map.removeLayer(drawnLayerRef.current);
      }
      const newLayer = e.layer;
      drawnLayerRef.current = newLayer;
      bindPolygonListeners(newLayer);
      if (typeof onPolygonChangeRef.current === 'function') {
        onPolygonChangeRef.current(extractLatLngs(newLayer));
      }
      setCursorMode('edit');
    });

    map.on('pm:remove', (e) => {
      if (e.layer === drawnLayerRef.current) {
        drawnLayerRef.current = null;
        if (typeof onPolygonChangeRef.current === 'function') {
          onPolygonChangeRef.current([]);
        }
      }
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Safe cursorMode toggle (only disables global drag if currently active)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const container = mapContainerRef.current;
    if (!map || !container) return;

    const poly = drawnLayerRef.current;

    if (cursorMode === 'drag-plot') {
      container.style.cursor = 'grab';
      if (poly) poly.pm.disable();
      map.pm.enableGlobalDragMode();
    } else {
      container.style.cursor = 'crosshair';
      if (map.pm.globalDragModeEnabled?.()) {
        map.pm.disableGlobalDragMode();
      }
      if (poly) poly.pm.enable({ allowSelfIntersection: false });
    }
  }, [cursorMode]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    Object.values(layerGroupsRef.current).forEach((grp) => {
      if (map.hasLayer(grp)) map.removeLayer(grp);
    });
    const nextGroup = layerGroupsRef.current[mapStyle];
    if (nextGroup) nextGroup.addTo(map);
  }, [mapStyle]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (
      !map ||
      !village ||
      !Number.isFinite(Number(village.lat)) ||
      !Number.isFinite(Number(village.lng))
    ) {
      return;
    }

    const targetLat = Number(village.lat);
    const targetLng = Number(village.lng);

    const curCenter = map.getCenter();
    const isNearbyMove =
      Math.abs(curCenter.lat - targetLat) < 0.03 &&
      Math.abs(curCenter.lng - targetLng) < 0.03;

    if (isNearbyMove) {
      if (!map.getBounds().pad(-0.15).contains([targetLat, targetLng])) {
        map.panTo([targetLat, targetLng], { animate: true });
      }
    } else {
      map.flyTo([targetLat, targetLng], 16.5, { duration: 1.1 });
    }

    if (pinMarkerRef.current && map.hasLayer(pinMarkerRef.current)) {
      map.removeLayer(pinMarkerRef.current);
    }

    const googlePinIcon = L.divIcon({
      className: 'custom-google-pin',
      html: `<div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);cursor:grab;">
        <div style="background:#ea4335;width:26px;height:26px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);border:2.5px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;">
          <div style="width:9px;height:9px;background:#fff;border-radius:50%;transform:rotate(45deg);"></div>
        </div>
      </div>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    const marker = L.marker([targetLat, targetLng], {
      icon: googlePinIcon,
      draggable: true,
      autoPan: true,
      interactive: true,
    })
      .bindTooltip(`${village.name}`, {
        permanent: true,
        direction: 'right',
        offset: [14, -14],
        className: 'font-semibold text-xs text-slate-900 shadow-md',
      })
      .addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      if (typeof onMoveLocationRef.current === 'function') {
        onMoveLocationRef.current(pos.lat, pos.lng);
      }
    });

    pinMarkerRef.current = marker;
  }, [village]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !village?.name) return;

    if (
      village.isMovedPin ||
      village.name.startsWith('Locating') ||
      village.name.startsWith('Finding')
    ) {
      return;
    }

    let cancelled = false;
    setBoundaryLabel('');
    boundaryBoundsRef.current = null;

    if (boundaryLayerRef.current && map.hasLayer(boundaryLayerRef.current)) {
      map.removeLayer(boundaryLayerRef.current);
      boundaryLayerRef.current = null;
    }

    fetchPlaceBoundaryGeoJSON(
      village.name,
      village.lat,
      village.lng,
      village.subtitle || ''
    ).then((res) => {
      if (cancelled || !res?.geojson || !mapInstanceRef.current) return;

      const currentMap = mapInstanceRef.current;

      const whiteBase = L.geoJSON(res.geojson, {
        interactive: false,
        style: {
          color: '#ffffff',
          weight: 5.5,
          opacity: 0.95,
          fillColor: '#ef4444',
          fillOpacity: 0.05,
        },
      });

      const redStripe = L.geoJSON(res.geojson, {
        interactive: false,
        style: {
          color: '#dc2626',
          weight: 3.5,
          dashArray: '6, 6',
          opacity: 1,
          fillOpacity: 0,
        },
      });

      const group = L.layerGroup([whiteBase, redStripe]).addTo(currentMap);
      boundaryLayerRef.current = group;
      setBoundaryLabel(res.boundaryName || village.name);

      const bounds = whiteBase.getBounds();
      if (bounds.isValid()) {
        boundaryBoundsRef.current = bounds;
        const latSpan = bounds.getNorth() - bounds.getSouth();
        const lngSpan = bounds.getEast() - bounds.getWest();
        if (
          (res.isExactMatch && latSpan < 0.8 && lngSpan < 0.8) ||
          (latSpan < 0.16 && lngSpan < 0.16)
        ) {
          currentMap.fitBounds(bounds, { padding: [36, 36], maxZoom: 16.5 });
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [village]);

  // Safe polygon render (filters out any NaN/undefined coordinates)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const validCoords = (polygonCoords || []).filter(
      (p) =>
        p &&
        Number.isFinite(Number(p.lat)) &&
        Number.isFinite(Number(p.lng))
    );

    const currentLayer = drawnLayerRef.current;
    const currentCoords = currentLayer ? extractLatLngs(currentLayer) : [];
    const isSame =
      currentCoords.length === validCoords.length &&
      currentCoords.every(
        (pt, i) =>
          Math.abs(pt.lat - Number(validCoords[i].lat)) < 1e-7 &&
          Math.abs(pt.lng - Number(validCoords[i].lng)) < 1e-7
      );

    if (isSame) return;

    if (currentLayer && map.hasLayer(currentLayer)) {
      map.removeLayer(currentLayer);
      drawnLayerRef.current = null;
    }

    if (validCoords.length >= 3) {
      const poly = L.polygon(
        validCoords.map((p) => [Number(p.lat), Number(p.lng)]),
        {
          color: '#22c55e',
          fillColor: '#4ade80',
          fillOpacity: 0.25,
          weight: 3,
        }
      ).addTo(map);

      if (cursorModeRef.current === 'edit') {
        poly.pm.enable({ allowSelfIntersection: false });
      }
      bindPolygonListeners(poly);
      drawnLayerRef.current = poly;
    }
  }, [polygonCoords]);

  const clearRoute = () => {
    const map = mapInstanceRef.current;
    if (map && routeLayerRef.current && map.hasLayer(routeLayerRef.current)) {
      map.removeLayer(routeLayerRef.current);
      routeLayerRef.current = null;
    }
    setRouteInfo(null);
  };

  const handleShowDirections = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const destLat = Number.isFinite(Number(centroid?.lat))
      ? Number(centroid.lat)
      : Number(village?.lat ?? 12.5218);
    const destLng = Number.isFinite(Number(centroid?.lng))
      ? Number(centroid.lng)
      : Number(village?.lng ?? 76.8951);

    if (!navigator.geolocation) {
      window.open(
        `https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLng}`,
        '_blank',
        'noopener,noreferrer'
      );
      return;
    }

    setIsRouting(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const startLat = pos.coords.latitude;
        const startLng = pos.coords.longitude;

        const dir = getCompassDirection(startLat, startLng, destLat, destLng);

        if (routeLayerRef.current && map.hasLayer(routeLayerRef.current)) {
          map.removeLayer(routeLayerRef.current);
          routeLayerRef.current = null;
        }

        let routeDrawn = false;
        let distanceKm = getHaversineKm(startLat, startLng, destLat, destLng);
        let durationMin = Math.max(1, Math.round((distanceKm / 35) * 60));

        try {
          const url = `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${destLng},${destLat}?overview=full&geometries=geojson`;
          const res = await fetch(url);
          if (res.ok) {
            const data = await res.json();
            const route = data.routes?.[0];
            if (route?.geometry) {
              distanceKm = route.distance / 1000;
              durationMin = Math.max(1, Math.round(route.duration / 60));

              const startPin = L.circleMarker([startLat, startLng], {
                radius: 7,
                color: '#ffffff',
                weight: 2.5,
                fillColor: '#2563eb',
                fillOpacity: 1,
              }).bindTooltip('Your Location', { direction: 'top' });

              const roadOutline = L.geoJSON(route.geometry, {
                interactive: false,
                style: { color: '#ffffff', weight: 7, opacity: 0.9 },
              });
              const roadLine = L.geoJSON(route.geometry, {
                interactive: false,
                style: { color: '#2563eb', weight: 4.5, opacity: 0.95 },
              });

              const grp = L.layerGroup([roadOutline, roadLine, startPin]).addTo(
                map
              );
              routeLayerRef.current = grp;
              map.fitBounds(roadLine.getBounds(), { padding: [50, 50] });
              routeDrawn = true;
            }
          }
        } catch {
          // Fallback
        }

        if (!routeDrawn) {
          const line = L.polyline(
            [
              [startLat, startLng],
              [destLat, destLng],
            ],
            { color: '#2563eb', weight: 4, dashArray: '8, 6' }
          );
          const startPin = L.circleMarker([startLat, startLng], {
            radius: 7,
            color: '#ffffff',
            weight: 2.5,
            fillColor: '#2563eb',
            fillOpacity: 1,
          }).bindTooltip('Your Location', { direction: 'top' });
          const grp = L.layerGroup([line, startPin]).addTo(map);
          routeLayerRef.current = grp;
          map.fitBounds(line.getBounds(), { padding: [50, 50] });
        }

        setRouteInfo({
          distanceKm: distanceKm.toFixed(1),
          durationMin,
          bearingLabel: dir.label,
          deg: dir.deg,
        });
        setIsRouting(false);
      },
      () => {
        setIsRouting(false);
        window.open(
          `https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLng}`,
          '_blank',
          'noopener,noreferrer'
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleClearPolygon = () => {
    const map = mapInstanceRef.current;
    if (map && drawnLayerRef.current && map.hasLayer(drawnLayerRef.current)) {
      map.removeLayer(drawnLayerRef.current);
      drawnLayerRef.current = null;
    }
    if (typeof onPolygonChange === 'function') {
      onPolygonChange([]);
    }
    if (map) {
      setCursorMode('edit');
      map.pm.enableDraw('Polygon');
    }
  };

  const handleGpsLocate = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (typeof onLocateUserGps === 'function') {
          onLocateUserGps(pos.coords.latitude, pos.coords.longitude);
        }
      },
      () => {
        alert('Location permission denied or unavailable.');
      },
      { enableHighAccuracy: true }
    );
  };

  const handleZoomToBoundary = () => {
    const map = mapInstanceRef.current;
    if (map && boundaryBoundsRef.current?.isValid()) {
      map.fitBounds(boundaryBoundsRef.current, { padding: [36, 36], maxZoom: 16.5 });
    }
  };

  const toggleFullscreen = () => {
    if (!wrapperRef.current) return;
    if (!document.fullscreenElement) {
      wrapperRef.current.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
    setTimeout(() => mapInstanceRef.current?.invalidateSize(), 250);
  };

  const safeCenterLat = Number.isFinite(Number(centroid?.lat))
    ? Number(centroid.lat)
    : 12.5218;
  const safeCenterLng = Number.isFinite(Number(centroid?.lng))
    ? Number(centroid.lng)
    : 76.8951;
  const googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${safeCenterLat},${safeCenterLng}`;

  return (
    <section
      ref={wrapperRef}
      className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
    >
      <div className="px-4 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <MousePointerClick className="h-4 w-4 text-earth-600 shrink-0" />
          <span>
            <strong>Click anywhere on the map</strong> (or drag the red pin) to move the green border there.
          </span>
          <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5 text-xs font-semibold no-print">
            <button
              type="button"
              onClick={() => setCursorMode('edit')}
              className={`px-2.5 py-1 rounded-md transition flex items-center gap-1 ${
                cursorMode === 'edit'
                  ? 'bg-earth-700 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <PencilRuler className="h-3.5 w-3.5" />
              Point & Edit Corners
            </button>
            <button
              type="button"
              onClick={() => setCursorMode('drag-plot')}
              className={`px-2.5 py-1 rounded-md transition flex items-center gap-1 ${
                cursorMode === 'drag-plot'
                  ? 'bg-earth-700 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Move className="h-3.5 w-3.5" />
              Drag Green Border
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white p-0.5 text-xs font-medium">
            <Layers className="h-3.5 w-3.5 text-slate-400 mx-1.5" />
            {[
              { id: 'google-hybrid', label: 'Google Hybrid' },
              { id: 'google-sat', label: 'Satellite' },
              { id: 'google-street', label: 'Map' },
              { id: 'esri-hybrid', label: 'Esri' },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setMapStyle(mode.id)}
                className={`px-2.5 py-1 rounded-md transition ${
                  mapStyle === mode.id
                    ? 'bg-earth-700 text-white font-semibold'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleGpsLocate}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 px-2.5 py-1.5 rounded-lg transition"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            My GPS
          </button>

          <button
            type="button"
            onClick={handleClearPolygon}
            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1.5 rounded-lg transition"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear & Redraw
          </button>

          <button
            type="button"
            onClick={onResetSamplePlot}
            className="inline-flex items-center gap-1 text-xs font-semibold text-earth-700 bg-earth-50 hover:bg-earth-100 border border-earth-200 px-2.5 py-1.5 rounded-lg transition"
          >
            <PencilRuler className="h-3.5 w-3.5" />
            Sample Plot
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title="Toggle Fullscreen Map"
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 px-2.5 py-1.5 rounded-lg transition"
          >
            {isFullscreen ? (
              <Shrink className="h-3.5 w-3.5" />
            ) : (
              <Expand className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      <div
        className={`relative w-full bg-slate-900 ${
          isFullscreen ? 'h-[82vh]' : 'h-[450px] sm:h-[520px]'
        }`}
      >
        <div ref={mapContainerRef} className="h-full w-full" />

        {/* FLOATING GOOGLE MAPS SEARCH BAR */}
        <div
          ref={searchOverlayRef}
          className="no-print absolute top-3 left-3 z-[1000] w-[calc(100%-70px)] sm:w-[390px]"
        >
          <div className="bg-white rounded-full shadow-lg border border-slate-200 flex items-center px-3.5 py-2 transition focus-within:ring-2 focus-within:ring-emerald-500">
            <Search className="h-4 w-4 text-slate-500 shrink-0 mr-2.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              onFocus={() => {
                if (results.length > 0) setShowSuggestions(true);
              }}
              placeholder="Search any Karnataka village or place..."
              className="w-full text-sm text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
            />
            {isSearching ? (
              <Loader2 className="h-4 w-4 text-emerald-600 animate-spin shrink-0 ml-2" />
            ) : query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setResults([]);
                  setHasSearched(false);
                  setShowSuggestions(false);
                }}
                title="Clear search"
                className="p-1 rounded-full hover:bg-slate-100 text-slate-500 ml-1"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          {showSuggestions && (
            <div className="mt-1.5 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-72 overflow-y-auto divide-y divide-slate-100">
              {results.length > 0 ? (
                results.map((place, idx) => (
                  <button
                    key={place.id}
                    type="button"
                    onClick={() => pickPlace(place)}
                    className={`w-full text-left px-4 py-2.5 flex items-start gap-3 transition ${
                      highlightedIdx === idx
                        ? 'bg-emerald-50'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                      <MapPin className="h-4 w-4 text-rose-500" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {place.name}
                        </p>
                        {place.source && (
                          <span className="text-[10px] font-semibold uppercase text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded shrink-0">
                            {place.source}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate">
                        {place.subtitle}
                      </p>
                    </div>
                  </button>
                ))
              ) : hasSearched && !isSearching ? (
                <div className="px-4 py-3 text-xs text-slate-500">
                  No exact match found. Try adding Taluk name (e.g.,{' '}
                  <strong>"Kalloli, Gokak"</strong>) and press Enter.
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* North Compass Badge */}
        <div className="pointer-events-none absolute right-3 bottom-24 z-[400] bg-slate-950/85 backdrop-blur-sm text-white h-10 w-10 rounded-full border border-white/20 shadow-lg flex flex-col items-center justify-center">
          <span className="text-[9px] font-bold text-rose-400 leading-none">▲</span>
          <span className="text-[11px] font-extrabold tracking-tight leading-none">N</span>
        </div>

        {/* Bottom-Left Status Pills + Directions */}
        <div className="absolute left-3 bottom-3 z-[400] flex flex-wrap items-center gap-2">
          <div className="pointer-events-none bg-slate-950/85 backdrop-blur-sm text-white text-xs px-3 py-1.5 rounded-lg border border-white/15">
            Pin: <strong className="text-emerald-300">{village?.name || 'Plot'}</strong> ({polygonCoords.length} corners)
          </div>

          <div className="pointer-events-none bg-slate-950/85 backdrop-blur-sm text-emerald-200 text-xs px-2.5 py-1.5 rounded-lg border border-white/15 font-mono">
            Zoom {zoomLevel} / 21
          </div>

          <button
            type="button"
            onClick={handleShowDirections}
            disabled={isRouting}
            className="no-print inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow transition cursor-pointer"
          >
            {isRouting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Navigation className="h-3.5 w-3.5" />
            )}
            Directions
          </button>

          {routeInfo && (
            <div className="no-print inline-flex items-center gap-2 bg-blue-950/95 text-blue-100 text-xs px-3 py-1.5 rounded-lg border border-blue-400/50 shadow">
              <span>
                <strong>{routeInfo.distanceKm} km</strong> ({routeInfo.durationMin} min) •{' '}
                <strong>{routeInfo.bearingLabel}</strong> ({routeInfo.deg}°)
              </span>
              <button
                type="button"
                onClick={clearRoute}
                title="Clear directions route"
                className="hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {boundaryLabel && (
            <button
              type="button"
              onClick={handleZoomToBoundary}
              title="Click to zoom out and see the full red-and-white boundary"
              className="no-print bg-rose-950/95 hover:bg-rose-900 text-rose-100 text-xs px-3 py-1.5 rounded-lg border border-rose-400/50 shadow transition cursor-pointer"
            >
              Boundary: <strong>{boundaryLabel}</strong> (Click to View)
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200 bg-white border-t border-slate-200">
        <div className="p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <Maximize2 className="h-3.5 w-3.5 text-earth-600" />
            Area in Acres
          </p>
          <p className="text-lg font-bold text-slate-900 mt-0.5">
            {(areaMetrics?.acres ?? 0).toFixed(2)}{' '}
            <span className="text-xs font-medium text-slate-500">Acres</span>
          </p>
          <p className="text-[11px] text-earth-700 font-medium">
            Revenue: {areaMetrics?.revenueFormat || '0 Ac 0.0 Guntas'}
          </p>
        </div>

        <div className="p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Karnataka Guntas (1 Ac = 40 G)
          </p>
          <p className="text-lg font-bold text-slate-900 mt-0.5">
            {(areaMetrics?.totalGuntas ?? 0).toFixed(1)}{' '}
            <span className="text-xs font-medium text-slate-500">Guntas</span>
          </p>
          <p className="text-[11px] text-slate-500">
            {Math.round(areaMetrics?.sqMeters ?? 0).toLocaleString('en-IN')} sq. meters
          </p>
        </div>

        <div className="p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Area in Hectares
          </p>
          <p className="text-lg font-bold text-slate-900 mt-0.5">
            {(areaMetrics?.hectares ?? 0).toFixed(2)}{' '}
            <span className="text-xs font-medium text-slate-500">Ha</span>
          </p>
          <p className="text-[11px] text-slate-500">1 Hectare = 2.471 Acres</p>
        </div>

        <div className="p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <Crosshair className="h-3.5 w-3.5 text-earth-600" />
            Center GPS & Direction
          </p>
          <p className="text-sm font-bold text-slate-900 mt-1 font-mono">
            {safeCenterLat.toFixed(5)}°N, {safeCenterLng.toFixed(5)}°E
          </p>
          <a
            href={googleMapsDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="no-print mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:underline"
          >
            Open Google Maps Directions
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </section>
  );
}