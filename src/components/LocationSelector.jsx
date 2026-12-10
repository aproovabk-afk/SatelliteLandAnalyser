import React, { useMemo } from 'react';
import { MapPinned, RotateCcw, Compass, Loader2 } from 'lucide-react';
import { KARNATAKA_DISTRICTS } from '../data/karnatakaData';

export default function LocationSelector({
  selectedDistrictId,
  selectedTalukName,
  selectedVillageName,
  talukVillages = [],
  isLoadingVillages,
  activeVillage = null,
  onDistrictChange,
  onTalukChange,
  onVillageChange,
  onResetSamplePlot,
}) {
  const activeDistrict = useMemo(
    () =>
      KARNATAKA_DISTRICTS.find((d) => d.id === selectedDistrictId) ||
      KARNATAKA_DISTRICTS[0],
    [selectedDistrictId]
  );

  const activeTaluk = useMemo(
    () =>
      activeDistrict.taluks.find((t) => t.name === selectedTalukName) ||
      activeDistrict.taluks[0],
    [activeDistrict, selectedTalukName]
  );

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <span className="h-7 w-7 rounded-full bg-earth-700 text-white text-xs font-bold flex items-center justify-center">
            1
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
              <MapPinned className="h-4 w-4 text-earth-600" />
              Karnataka Location Selector (31 Districts & 240 Taluks)
            </h2>
            <p className="text-xs text-slate-500">
              Select District → Taluk → Village below, or search any place directly on the Google Satellite Map
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onResetSamplePlot}
          className="no-print self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-semibold text-earth-700 bg-earth-50 hover:bg-earth-100 border border-earth-200 px-3 py-1.5 rounded-lg transition"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Sample Plot
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            District ({KARNATAKA_DISTRICTS.length} Districts)
          </label>
          <select
            value={selectedDistrictId}
            onChange={(e) => onDistrictChange(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 focus:border-earth-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-earth-600/20"
          >
            {KARNATAKA_DISTRICTS.map((dist) => (
              <option key={dist.id} value={dist.id}>
                {dist.name} ({dist.taluks.length} Taluks)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Taluk ({activeDistrict.taluks.length} in {activeDistrict.name})
          </label>
          <select
            value={activeTaluk.name}
            onChange={(e) => onTalukChange(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 focus:border-earth-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-earth-600/20"
          >
            {activeDistrict.taluks.map((taluk) => (
              <option key={taluk.name} value={taluk.name}>
                {taluk.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1 flex items-center justify-between">
            <span>
              Village in {activeTaluk.name} ({talukVillages.length} loaded)
            </span>
            {isLoadingVillages && (
              <span className="inline-flex items-center gap-1 text-[11px] text-earth-700">
                <Loader2 className="h-3 w-3 animate-spin" /> Loading...
              </span>
            )}
          </label>
          <select
            value={selectedVillageName}
            onChange={(e) => onVillageChange(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 focus:border-earth-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-earth-600/20"
          >
            {talukVillages.map((v) => (
              <option key={`${v.name}-${v.lat}`} value={v.name}>
                {v.name} ({v.lat.toFixed(3)}°N, {v.lng.toFixed(3)}°E)
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1 font-medium text-earth-800">
          <Compass className="h-3.5 w-3.5 text-earth-600" />
          {activeDistrict.agroZone}
        </span>
        <span>
          Dominant Soil: <strong className="text-slate-800">{activeDistrict.dominantSoil}</strong>
        </span>
        <span>
          Normal Rainfall: <strong className="text-slate-800">{activeDistrict.avgRainfallMm} mm/yr</strong>
        </span>
        <span>
          Active Pin: <strong className="text-slate-800">{activeVillage?.name ?? '-'}</strong>
        </span>
      </div>
    </section>
  );
}