
import React, { useMemo, useState } from 'react';
import {
  SearchCheck,
  AlertTriangle,
  CheckCircle,
  Scale,
  Sprout,
  FlaskConical,
  CalendarClock,
} from 'lucide-react';
import { KARNATAKA_CROPS } from '../data/cropDatabase';
import { scoreCropForLand } from '../utils/satelliteEngine';

export default function CustomCropChecker({ analysis, topRecommendedCrop }) {
  const [chosenCropId, setChosenCropId] = useState('banana');
  const [fertilizerTab, setFertilizerTab] = useState('both'); // 'both' | 'organic' | 'inorganic'

  const evaluatedCustomCrop = useMemo(() => {
    if (!analysis) return null;
    const cropObj =
      KARNATAKA_CROPS.find((c) => c.id === chosenCropId) || KARNATAKA_CROPS[0];
    return scoreCropForLand(cropObj, analysis);
  }, [analysis, chosenCropId]);

  if (!analysis || !evaluatedCustomCrop || !topRecommendedCrop) return null;

  const badgeStyles =
    evaluatedCustomCrop.suitabilityScore >= 76
      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
      : evaluatedCustomCrop.suitabilityScore >= 55
      ? 'bg-amber-100 text-amber-900 border-amber-300'
      : 'bg-rose-100 text-rose-900 border-rose-300';

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-6 print-break-inside-avoid">
      {/* Header + Crop Dropdown */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="h-7 w-7 rounded-full bg-earth-700 text-white text-xs font-bold flex items-center justify-center">
            5
          </span>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-1.5">
              <SearchCheck className="h-5 w-5 text-earth-600" />
              Test Your Own Crop Choice, Comparison & Dual Fertilizer Plan
            </h2>
            <p className="text-xs text-slate-500">
              Select any crop you want to plant to compare against the #1 system recommendation and view Organic & Inorganic dosages
            </p>
          </div>
        </div>

        <div className="w-full lg:w-80">
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Choose Any Crop to Test on This Land
          </label>
          <select
            value={chosenCropId}
            onChange={(e) => setChosenCropId(e.target.value)}
            className="w-full rounded-xl border border-earth-300 bg-earth-50/50 px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-earth-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-earth-600/20"
          >
            {KARNATAKA_CROPS.map((crop) => (
              <option key={crop.id} value={crop.id}>
                {crop.name} ({crop.kannadaName})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Verdict Banner */}
      <div className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${badgeStyles}`}>
        <div className="flex items-start gap-3">
          {evaluatedCustomCrop.suitabilityScore >= 76 ? (
            <CheckCircle className="h-6 w-6 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="h-6 w-6 shrink-0 mt-0.5" />
          )}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider opacity-80">
              Custom Crop Suitability Verdict — {evaluatedCustomCrop.name}
            </p>
            <p className="text-sm sm:text-base font-extrabold mt-0.5">
              {evaluatedCustomCrop.verdictReason}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-center bg-white/80 rounded-xl px-4 py-2 border border-black/10">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Score</p>
          <p className="text-2xl font-extrabold text-slate-900">
            {evaluatedCustomCrop.suitabilityScore}%
          </p>
        </div>
      </div>

      {/* Side-by-Side Comparison Table */}
      <div>
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 mb-2.5">
          <Scale className="h-4 w-4 text-earth-600" />
          Side-by-Side Comparison: Your Choice vs. #1 Recommended Crop
        </h3>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-bold">Agronomic Parameter</th>
                <th className="px-4 py-3 font-bold text-earth-800 bg-earth-50/70">
                  Your Choice: {evaluatedCustomCrop.name}
                </th>
                <th className="px-4 py-3 font-bold text-amber-900 bg-amber-50/70">
                  #1 System Pick: {topRecommendedCrop.name}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-700">Suitability Score</td>
                <td className="px-4 py-2.5 font-bold text-slate-900">
                  {evaluatedCustomCrop.suitabilityScore}% ({evaluatedCustomCrop.riskLevel} Risk)
                </td>
                <td className="px-4 py-2.5 font-bold text-emerald-700">
                  {topRecommendedCrop.suitabilityScore}% ({topRecommendedCrop.riskLevel} Risk)
                </td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-700">Expected Yield / Acre</td>
                <td className="px-4 py-2.5">{evaluatedCustomCrop.yieldPerAcre}</td>
                <td className="px-4 py-2.5 font-medium">{topRecommendedCrop.yieldPerAcre}</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-700">Water Requirement</td>
                <td className="px-4 py-2.5">{evaluatedCustomCrop.waterNeed}</td>
                <td className="px-4 py-2.5">{topRecommendedCrop.waterNeed}</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-700">Est. Input Cost / Acre</td>
                <td className="px-4 py-2.5">{evaluatedCustomCrop.inputCostPerAcre}</td>
                <td className="px-4 py-2.5">{topRecommendedCrop.inputCostPerAcre}</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-700">Crop Duration</td>
                <td className="px-4 py-2.5">{evaluatedCustomCrop.durationDays} Days</td>
                <td className="px-4 py-2.5">{topRecommendedCrop.durationDays} Days</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 font-semibold text-slate-700">Risk Level & Profit</td>
                <td className="px-4 py-2.5">
                  <span className="font-semibold">{evaluatedCustomCrop.riskLevel}</span> •{' '}
                  {evaluatedCustomCrop.profitPotential}
                </td>
                <td className="px-4 py-2.5">
                  <span className="font-semibold text-emerald-800">{topRecommendedCrop.riskLevel}</span> •{' '}
                  {topRecommendedCrop.profitPotential}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Custom Processing Timetable for User's Chosen Crop */}
      <div>
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 mb-2.5">
          <CalendarClock className="h-4 w-4 text-earth-600" />
          Custom Processing Timetable for {evaluatedCustomCrop.name}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {evaluatedCustomCrop.timetable.map((step) => (
            <div
              key={step.stage}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
            >
              <span className="inline-block text-[11px] font-bold text-earth-700 bg-earth-100 px-2 py-0.5 rounded mb-1">
                {step.days}
              </span>
              <h4 className="text-xs font-bold text-slate-900 mb-1">{step.stage}</h4>
              <p className="text-xs text-slate-600 leading-relaxed">{step.tasks}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Dual Fertilizer & Nutrient Recommendation (Organic vs Inorganic) */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold text-slate-900">
            Fertilizer & Nutrient Recommendation per Acre ({evaluatedCustomCrop.name})
          </h3>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold no-print">
            {[
              { id: 'both', label: 'Side-by-Side' },
              { id: 'organic', label: 'Organic Only' },
              { id: 'inorganic', label: 'Inorganic NPK Only' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFertilizerTab(tab.id)}
                className={`px-3 py-1 rounded-md transition ${
                  fertilizerTab === tab.id
                    ? 'bg-earth-700 text-white'
                    : 'text-slate-600 hover:bg-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`grid gap-4 ${
            fertilizerTab === 'both' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {/* Organic Method */}
          {(fertilizerTab === 'both' || fertilizerTab === 'organic') && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h4 className="text-sm font-extrabold text-emerald-900 flex items-center gap-1.5">
                  <Sprout className="h-4 w-4 text-emerald-700" />
                  Organic Method (Bio & Natural)
                </h4>
                <span className="text-[11px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                  Zero Chemical
                </span>
              </div>
              <p className="text-xs text-emerald-800 mb-3">
                {evaluatedCustomCrop.fertilizer.organic.summary}
              </p>
              <div className="space-y-2.5">
                {evaluatedCustomCrop.fertilizer.organic.items.map((item) => (
                  <div
                    key={item.input}
                    className="rounded-xl bg-white border border-emerald-200/80 p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1 font-bold text-slate-900">
                      <span>{item.input}</span>
                      <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        {item.dosage}
                      </span>
                    </div>
                    <p className="text-slate-600 mt-1">Timing: {item.timing}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Inorganic (Chemical) Method */}
          {(fertilizerTab === 'both' || fertilizerTab === 'inorganic') && (
            <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h4 className="text-sm font-extrabold text-sky-900 flex items-center gap-1.5">
                  <FlaskConical className="h-4 w-4 text-sky-700" />
                  Inorganic (Chemical) NPK Method
                </h4>
                <span className="text-[11px] font-bold bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full">
                  Stage-Split Dosage
                </span>
              </div>
              <p className="text-xs font-semibold text-sky-900 mb-3">
                {evaluatedCustomCrop.fertilizer.inorganic.summary}
              </p>
              <div className="space-y-2.5">
                {evaluatedCustomCrop.fertilizer.inorganic.stages.map((st) => (
                  <div
                    key={st.stage}
                    className="rounded-xl bg-white border border-sky-200/80 p-3 text-xs"
                  >
                    <p className="font-bold text-sky-900">{st.stage}</p>
                    <p className="text-slate-700 mt-1 leading-relaxed">{st.nutrients}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}