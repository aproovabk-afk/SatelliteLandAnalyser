
import React, { useState } from 'react';
import { CalendarDays, CheckCircle2, Sprout, FlaskConical } from 'lucide-react';

export default function TimetablePanel({ crop }) {
  const [activeStageIdx, setActiveStageIdx] = useState(0);

  if (!crop) return null;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 print-break-inside-avoid">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <span className="h-7 w-7 rounded-full bg-earth-700 text-white text-xs font-bold flex items-center justify-center">
            4
          </span>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-1.5">
              <CalendarDays className="h-5 w-5 text-earth-600" />
              Stage-by-Stage Cultivation & Processing Timetable:{' '}
              <span className="text-earth-700">{crop.name}</span>
            </h2>
            <p className="text-xs text-slate-500">
              End-to-end schedule from Day 1 Land Preparation through Post-Harvest Processing ({crop.durationDays} days cycle)
            </p>
          </div>
        </div>

        <span className="self-start sm:self-auto text-xs font-bold bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full">
          {crop.suitabilityScore}% Land Match
        </span>
      </div>

      {/* Horizontal Stepper Pills */}
      <div className="flex flex-wrap gap-2 mb-4 no-print">
        {crop.timetable.map((item, idx) => (
          <button
            key={item.stage}
            type="button"
            onClick={() => setActiveStageIdx(idx)}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition ${
              activeStageIdx === idx
                ? 'bg-earth-700 text-white border-earth-700'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {idx + 1}. {item.stage.replace(/^Stage \d+:\s*/, '')}
          </button>
        ))}
      </div>

      {/* Full Timeline Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
        {crop.timetable.map((step, idx) => {
          const isActive = activeStageIdx === idx;
          return (
            <div
              key={step.stage}
              onClick={() => setActiveStageIdx(idx)}
              className={`cursor-pointer rounded-xl border p-3.5 transition ${
                isActive
                  ? 'border-earth-600 bg-earth-50/70 shadow-sm'
                  : 'border-slate-200 bg-slate-50/40 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-earth-700 bg-earth-100 px-2 py-0.5 rounded">
                  {step.days}
                </span>
                {isActive && <CheckCircle2 className="h-4 w-4 text-earth-600" />}
              </div>
              <h3 className="text-xs font-bold text-slate-900 mb-1.5">
                {step.stage}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">{step.tasks}</p>
            </div>
          );
        })}
      </div>

      {/* Quick Nutrient Summary Strip for this Recommended Crop */}
      <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3">
          <p className="font-bold text-emerald-900 flex items-center gap-1.5 mb-1">
            <Sprout className="h-4 w-4 text-emerald-700" />
            Organic Option ({crop.name})
          </p>
          <p className="text-emerald-800">{crop.fertilizer.organic.summary}</p>
        </div>
        <div className="rounded-xl bg-sky-50/70 border border-sky-200 p-3">
          <p className="font-bold text-sky-900 flex items-center gap-1.5 mb-1">
            <FlaskConical className="h-4 w-4 text-sky-700" />
            Inorganic NPK Option ({crop.name})
          </p>
          <p className="text-sky-800">{crop.fertilizer.inorganic.summary}</p>
        </div>
      </div>
    </section>
  );
}
