
import React from 'react';
import { FileDown, Printer } from 'lucide-react';

export default function PrintReportFooter({ analysis, onPrint }) {
  return (
    <footer className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div>
        <h3 className="text-sm font-bold text-slate-900">
          BhoomiScan Karnataka Advisory Summary
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          {analysis
            ? `Report ready for ${analysis.locationLabel} • ${analysis.areaMetrics.revenueFormat} (${analysis.areaMetrics.hectares.toFixed(2)} Ha)`
            : 'Draw/adjust your land boundary and click "Analyze Selected Land" to generate your printable PDF report.'}
        </p>
      </div>

      <button
        type="button"
        onClick={onPrint}
        disabled={!analysis}
        className={`no-print inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold transition shadow-sm ${
          analysis
            ? 'bg-earth-700 hover:bg-earth-800 text-white'
            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
        }`}
      >
        <FileDown className="h-4 w-4" />
        <Printer className="h-4 w-4" />
        Download Full Land & Crop Report (PDF/Print)
      </button>
    </footer>
  );
}
