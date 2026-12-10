
import React from 'react';
import { Award, Droplet, TrendingUp, Sprout, CalendarClock } from 'lucide-react';

export default function TopCropsGrid({ topCrops, selectedCropId, onSelectCrop }) {
  if (!topCrops || topCrops.length === 0) return null;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 print-break-inside-avoid">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <span className="h-7 w-7 rounded-full bg-earth-700 text-white text-xs font-bold flex items-center justify-center">
            3
          </span>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-1.5">
              <Award className="h-5 w-5 text-amber-500" />
              Top 5 Recommended Crops for Your Land
            </h2>
            <p className="text-xs text-slate-500">
              Ranked by soil match, pH, NDMI moisture, and Karnataka regional climate. Click any crop to open its Cultivation Timetable.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5">
        {topCrops.map((crop, index) => {
          const isSelected = selectedCropId === crop.id;
          return (
            <button
              key={crop.id}
              type="button"
              onClick={() => onSelectCrop(crop)}
              className={`text-left rounded-2xl border p-4 transition flex flex-col justify-between ${
                isSelected
                  ? 'border-earth-600 bg-earth-50/70 ring-2 ring-earth-600/25 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-earth-400 hover:bg-slate-50/60'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                      index === 0
                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    #{index + 1} Pick
                  </span>
                  <span className="text-xs font-extrabold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                    {crop.suitabilityScore}% Match
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 leading-snug">
                  {crop.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {crop.kannadaName} • {crop.category}
                </p>

                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-start gap-1.5 text-slate-700">
                    <Sprout className="h-3.5 w-3.5 text-earth-600 shrink-0 mt-0.5" />
                    <span>
                      Yield: <strong>{crop.yieldPerAcre}</strong>
                    </span>
                  </div>
                  <div className="flex items-start gap-1.5 text-slate-700">
                    <Droplet className="h-3.5 w-3.5 text-sky-600 shrink-0 mt-0.5" />
                    <span>
                      Water: <strong>{crop.waterNeed}</strong>
                    </span>
                  </div>
                  <div className="flex items-start gap-1.5 text-slate-700">
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      Profit: <strong className="text-emerald-800">{crop.profitPotential}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div
                className={`mt-4 pt-2.5 border-t text-xs font-semibold flex items-center justify-between ${
                  isSelected
                    ? 'border-earth-200 text-earth-800'
                    : 'border-slate-100 text-earth-700'
                }`}
              >
                <span className="flex items-center gap-1">
                  <CalendarClock className="h-3.5 w-3.5" />
                  {isSelected ? 'Viewing Timetable' : 'View Timetable'}
                </span>
                <span>→</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}