import React, { useEffect, useMemo, useState } from 'react';
import { KARNATAKA_DISTRICTS } from './data/karnatakaData';
import {
  computeLandAreaMetrics,
  computePolygonCentroid,
  createSampleIrregularPlot,
} from './utils/geoUtils';
import {
  analyzeSelectedLand,
  getTopRecommendedCrops,
} from './utils/satelliteEngine';
import {
  matchKarnatakaDistrict,
  findNearestKarnatakaDistrict,
  reverseGeocodePlace,
} from './utils/karnatakaGeocoder';

import Header from './components/Header';
import SatelliteMap from './components/SatelliteMap';
import LandQualityPanel from './components/LandQualityPanel';
import TopCropsGrid from './components/TopCropsGrid';
import TimetablePanel from './components/TimetablePanel';
import CustomCropChecker from './components/CustomCropChecker';
import PrintReportFooter from './components/PrintReportFooter';

export default function App() {
  const defaultDistrict =
    KARNATAKA_DISTRICTS.find((d) => d.id === 'mandya') || KARNATAKA_DISTRICTS[0];
  const defaultTaluk = defaultDistrict.taluks[0];
  const defaultVillage = defaultTaluk.villages[0];

  const [selectedDistrictId, setSelectedDistrictId] = useState(defaultDistrict.id);
  const [activeVillage, setActiveVillage] = useState(defaultVillage);

  const [polygonCoords, setPolygonCoords] = useState(() =>
    createSampleIrregularPlot(defaultVillage.lat, defaultVillage.lng)
  );

  const [isScanning, setIsScanning] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [selectedTopCropId, setSelectedTopCropId] = useState(null);

  const activeDistrict = useMemo(
    () =>
      KARNATAKA_DISTRICTS.find((d) => d.id === selectedDistrictId) ||
      KARNATAKA_DISTRICTS[0],
    [selectedDistrictId]
  );

  const activeTaluk = activeDistrict.taluks[0];

  const areaMetrics = useMemo(
    () => computeLandAreaMetrics(polygonCoords),
    [polygonCoords]
  );

  const centroid = useMemo(
    () => computePolygonCentroid(polygonCoords),
    [polygonCoords]
  );

  const hasValidPolygon = polygonCoords.length >= 3 && areaMetrics.sqMeters > 25;

  const topCrops = useMemo(() => {
    if (!analysis) return [];
    return getTopRecommendedCrops(analysis, 5);
  }, [analysis]);

  const activeTimetableCrop = useMemo(() => {
    if (topCrops.length === 0) return null;
    return topCrops.find((c) => c.id === selectedTopCropId) || topCrops[0];
  }, [topCrops, selectedTopCropId]);

  const runAnalysis = async (customCoords, distObj, talukObj, villageObj) => {
    const coordsToUse = customCoords || polygonCoords;
    const metrics = computeLandAreaMetrics(coordsToUse);
    if (coordsToUse.length < 3 || metrics.sqMeters <= 25) return;

    setIsScanning(true);
    try {
      const targetCentroid = computePolygonCentroid(coordsToUse);
      const detectedDistrict =
        distObj ||
        findNearestKarnatakaDistrict(targetCentroid.lat, targetCentroid.lng) ||
        activeDistrict;

      const result = await analyzeSelectedLand({
        centroid: targetCentroid,
        areaMetrics: metrics,
        district: detectedDistrict,
        taluk: talukObj || detectedDistrict.taluks[0],
        village: villageObj || activeVillage,
      });
      setAnalysis(result);
      const ranked = getTopRecommendedCrops(result, 5);
      if (ranked.length > 0) {
        setSelectedTopCropId(ranked[0].id);
      }
    } finally {
      setIsScanning(false);
    }
  };

  useEffect(() => {
    runAnalysis(polygonCoords, defaultDistrict, defaultTaluk, defaultVillage);
  }, []);

  const handleSelectSearchPlace = (place) => {
    const matchedDist =
      matchKarnatakaDistrict(place.districtHint) ||
      matchKarnatakaDistrict(place.subtitle) ||
      findNearestKarnatakaDistrict(place.lat, place.lng) ||
      activeDistrict;

    const pickedVillage = {
      name: place.name,
      subtitle: place.subtitle,
      lat: place.lat,
      lng: place.lng,
      isMovedPin: false,
    };

    setSelectedDistrictId(matchedDist.id);
    setActiveVillage(pickedVillage);

    const newPlot = createSampleIrregularPlot(place.lat, place.lng);
    setPolygonCoords(newPlot);
    runAnalysis(newPlot, matchedDist, matchedDist.taluks[0], pickedVillage);
  };

  const resolvePlaceNameAndAnalyze = async (lat, lng, fallbackLabel) => {
    const detectedDist = findNearestKarnatakaDistrict(lat, lng) || activeDistrict;
    setSelectedDistrictId(detectedDist.id);

    const initialVillage = {
      name: fallbackLabel,
      lat,
      lng,
      isMovedPin: true,
    };
    setActiveVillage(initialVillage);

    const newPlot = createSampleIrregularPlot(lat, lng);
    setPolygonCoords(newPlot);
    runAnalysis(newPlot, detectedDist, detectedDist.taluks[0], initialVillage);

    // Fetch real Village / Locality name in background so red pin shows the place name!
    const geo = await reverseGeocodePlace(lat, lng);
    if (geo?.name) {
      const matchedDist =
        matchKarnatakaDistrict(geo.districtHint) || detectedDist;
      const namedVillage = {
        name: geo.name,
        subtitle: geo.subtitle,
        lat,
        lng,
        isMovedPin: true,
      };
      setSelectedDistrictId(matchedDist.id);
      setActiveVillage(namedVillage);
      runAnalysis(newPlot, matchedDist, matchedDist.taluks[0], namedVillage);
    }
  };

  const handleLocateUserGps = (lat, lng) => {
    resolvePlaceNameAndAnalyze(lat, lng, 'Locating place...');
  };

  const handleMoveLocation = (lat, lng) => {
    resolvePlaceNameAndAnalyze(lat, lng, 'Finding place name...');
  };

  const handleResetSamplePlot = () => {
    const newPlot = createSampleIrregularPlot(activeVillage.lat, activeVillage.lng);
    setPolygonCoords(newPlot);
    runAnalysis(newPlot, activeDistrict, activeTaluk, activeVillage);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-100/80">
      <Header hasAnalysis={Boolean(analysis)} onPrint={handlePrint} />

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6 flex-1">
        <SatelliteMap
          village={activeVillage}
          polygonCoords={polygonCoords}
          areaMetrics={areaMetrics}
          centroid={centroid}
          onPolygonChange={setPolygonCoords}
          onResetSamplePlot={handleResetSamplePlot}
          onLocateUserGps={handleLocateUserGps}
          onSelectSearchPlace={handleSelectSearchPlace}
          onMoveLocation={handleMoveLocation}
        />

        <LandQualityPanel
          hasValidPolygon={hasValidPolygon}
          isScanning={isScanning}
          analysis={analysis}
          onAnalyze={() => runAnalysis()}
        />

        <TopCropsGrid
          topCrops={topCrops}
          selectedCropId={activeTimetableCrop?.id}
          onSelectCrop={(crop) => setSelectedTopCropId(crop.id)}
        />

        <TimetablePanel crop={activeTimetableCrop} />

        <CustomCropChecker
          analysis={analysis}
          topRecommendedCrop={topCrops[0]}
        />

        <PrintReportFooter analysis={analysis} onPrint={handlePrint} />
      </main>
    </div>
  );
}