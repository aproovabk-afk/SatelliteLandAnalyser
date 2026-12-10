
import React from 'react';
import { Satellite, Printer, MapPin, ShieldCheck } from 'lucide-react';

export default function Header({ hasAnalysis, onPrint }) {
  return (
    <header className="bg-gradient-to-r from-earth-900 via-earth-800 to-emerald-900 text-white shadow-md border-b border-emerald-700/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
            <Satellite className="h-6 w-6 text-emerald-300" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                BhoomiScan Karnataka
              </h1>
              <span className="text-[11px] font-semibold uppercase tracking-wider bg-emerald-500/25 text-emerald-200 border border-emerald-400/30 px-2 py-0.5 rounded-full">
                Smart Satellite Land & Crop Advisor
              </span>
            </div>
            <p className="text-xs text-emerald-100/80 flex items-center gap-2 mt-0.5">
              <MapPin className="h-3.5 w-3.5 text-emerald-300" />
              All 31 Karnataka Districts • Revenue Units (Acres & Guntas: 1 Acre = 40 Guntas)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 no-print">
          <div className="hidden sm:flex items-center gap-1.5 text-xs bg-white/10 border border-white/15 px-3 py-1.5 rounded-lg text-emerald-100">
            <ShieldCheck className="h-4 w-4 text-emerald-300" />
            <span>Pre-Loaded Satellite Simulation Ready</span>
          </div>
          <button
            onClick={onPrint}
            disabled={!hasAnalysis}
            title={
              hasAnalysis
                ? 'Download or Print Land & Crop Report'
                : 'Analyze land first to export report'
            }
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition ${
              hasAnalysis
                ? 'bg-white text-earth-900 hover:bg-emerald-50 shadow-sm'
                : 'bg-white/15 text-white/50 cursor-not-allowed'
            }`}
          >
            <Printer className="h-4 w-4" />
            Export PDF / Print
          </button>
        </div>
      </div>
    </header>
  );
}
