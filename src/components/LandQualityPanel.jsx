
import React from 'react';
import {
  ScanLine,
  Droplets,
  Leaf,
  FlaskConical,
  Layers,
  Sparkles,
  Loader2,
} from 'lucide-react';

function QualityGauge({ score }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const strokeColor =
    score >= 78 ? '#16a34a' : score >= 58 ? '#d97706' : '#e11d48';

  return (
    <div className="relative h-28 w-28 flex items-center justify-center shrink-0">
      <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="9"
        />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-extrabold text-slate-900">{score}</span>
        <span className="text-[10px] font-semibold uppercase text-slate-500">
          / 100
        </span>
      </div>
    </div>
  );
}

export default function LandQualityPanel({
  hasValidPolygon,
  isScanning,
  analysis,
  onAnalyze,
}) {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 print-break-inside-avoid">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="h-7 w-7 rounded-full bg-earth-700 text-white text-xs font-bold flex items-center justify-center">
            2
          </span>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              Satellite Land Quality Analysis
            </h2>
            <p className="text-xs text-slate-500">
              Spectral NDVI vegetation vigour, NDMI soil moisture & soil chemistry for your drawn polygon
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onAnalyze}
          disabled={!hasValidPolygon || isScanning}
          className={`no-print inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold shadow-sm transition ${
            !hasValidPolygon
              ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
              : 'bg-earth-700 hover:bg-earth-800 text-white'
          }`}
        >
          {isScanning ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Scanning Satellite Pixels...
            </>
          ) : (
            <>
              <ScanLine className="h-4 w-4" />
              Analyze Selected Land
            </>
          )}
        </button>
      </div>

      {!hasValidPolygon && (
        <div className="mt-4 rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-800">
          Please draw a polygon with at least 3 corners on the map above (or click{' '}
          <strong>Sample Plot</strong>) to run satellite analysis.
        </div>
      )}

      {analysis && (
        <div className="mt-5 space-y-4">
          {/* Metadata strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-earth-50 border border-earth-200/80 rounded-xl px-3.5 py-2 text-earth-900">
            <span className="flex items-center gap-1.5 font-medium">
              <Sparkles className="h-3.5 w-3.5 text-earth-600" />
              Source: {analysis.satelliteSource}
            </span>
            <span className="text-earth-700">Scanned: {analysis.scannedAt}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Overall Quality & Soil Type */}
            <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex items-center gap-4">
              <QualityGauge score={analysis.qualityScore} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Land Quality Index
                </p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {analysis.qualityScore >= 78
                    ? 'Prime Agricultural Land'
                    : analysis.qualityScore >= 58
                    ? 'Good Cultivable Land'
                    : 'Needs Soil Enrichment'}
                </p>
                <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold bg-white border border-slate-200 px-2.5 py-1 rounded-lg text-earth-800">
                  <Layers className="h-3.5 w-3.5 text-earth-600" />
                  {analysis.soilType}
                </div>
              </div>
            </div>

            {/* NDVI Gauge Card */}
            <div className="lg:col-span-4 rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                    <Leaf className="h-3.5 w-3.5 text-emerald-600" />
                    Soil Fertility / NDVI
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">
                    {analysis.ndvi}
                  </p>
                </div>
                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                    analysis.ndviStatus.tone === 'emerald'
                      ? 'bg-emerald-100 text-emerald-800'
                      : analysis.ndviStatus.tone === 'amber'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {analysis.ndviStatus.label}
                </span>
              </div>

              <div className="mt-3">
                <div className="h-2.5 w-full rounded-full bg-gradient-to-r from-rose-400 via-amber-400 to-emerald-600 relative">
                  <div
                    className="absolute -top-1 h-4 w-2.5 rounded-sm bg-slate-900 border border-white shadow"
                    style={{ left: `calc(${Math.min(100, Math.max(0, analysis.ndvi * 100))}% - 5px)` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                  <span>0.0 Barren</span>
                  <span>0.5 Moderate</span>
                  <span>0.9+ Lush</span>
                </div>
              </div>
            </div>

            {/* NDMI Moisture Gauge Card */}
            <div className="lg:col-span-4 rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                    <Droplets className="h-3.5 w-3.5 text-sky-600" />
                    Moisture Retention / NDMI
                  </p>
                  <p className="text-2xl font-extrabold text-slate-900 mt-1">
                    {analysis.ndmi}
                  </p>
                </div>
                <span
                  className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                    analysis.ndmiStatus.tone === 'sky'
                      ? 'bg-sky-100 text-sky-800'
                      : analysis.ndmiStatus.tone === 'amber'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {analysis.ndmiStatus.label}
                </span>
              </div>

              <div className="mt-3">
                <div className="h-2.5 w-full rounded-full bg-gradient-to-r from-amber-300 via-sky-400 to-blue-700 relative">
                  <div
                    className="absolute -top-1 h-4 w-2.5 rounded-sm bg-slate-900 border border-white shadow"
                    style={{
                      left: `calc(${Math.min(100, Math.max(0, (analysis.ndmi / 0.6) * 100))}% - 5px)`,
                    }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                  <span>0.0 Dry</span>
                  <span>0.3 Optimal</span>
                  <span>0.6 Wet</span>
                </div>
              </div>
            </div>
          </div>

          {/* Soil Chemistry Row: pH, Organic Carbon, Salinity */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-medium flex items-center gap-1">
                  <FlaskConical className="h-3.5 w-3.5 text-earth-600" />
                  Soil pH Level
                </p>
                <p className="text-lg font-bold text-slate-900 mt-0.5">{analysis.ph}</p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                {analysis.ph < 6.0
                  ? 'Acidic'
                  : analysis.ph <= 7.5
                  ? 'Neutral (Ideal)'
                  : 'Alkaline'}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-medium">Organic Carbon (OC)</p>
                <p className="text-lg font-bold text-slate-900 mt-0.5">
                  {analysis.organicCarbon}%
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                {analysis.organicCarbon >= 0.75
                  ? 'High Humus'
                  : analysis.organicCarbon >= 0.5
                  ? 'Medium'
                  : 'Low (Add FYM)'}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-500 font-medium">Salinity (EC)</p>
                <p className="text-lg font-bold text-slate-900 mt-0.5">
                  {analysis.salinityEc} <span className="text-xs font-normal text-slate-500">dS/m</span>
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                {analysis.salinityStatus}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
