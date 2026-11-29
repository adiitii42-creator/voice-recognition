import React, { useState } from 'react';
import { Download, History, Search, Trash2 } from 'lucide-react';
import { AnalysisResult, NavSection, RiskCategory } from '../types';
import { downloadAnalysisPdf } from '../utils/pdfReport';

interface SecurityHistoryViewProps {
  history: AnalysisResult[];
  onOpenReport: (result: AnalysisResult) => void;
  onClearHistory: () => void;
  onNavigate: (section: NavSection) => void;
}

export const SecurityHistoryView: React.FC<SecurityHistoryViewProps> = ({
  history,
  onOpenReport,
  onClearHistory,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [riskFilter, setRiskFilter] = useState<'All' | RiskCategory>('All');
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredHistory = history.filter((item) => {
    const matchesRisk = riskFilter === 'All' || item.riskCategory === riskFilter;
    const matchesSearch =
      !searchQuery.trim() ||
      item.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.transcript.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesRisk && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="glass-surface rounded-xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Recent Voice Analysis History
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            Stored locally in your browser for quick review and PDF report exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by filename or text..."
              aria-label="Filter history"
              className="pl-9 pr-3 py-2 rounded-lg bg-[#050814] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#050814] border border-slate-800">
            {(['All', RiskCategory.Low, RiskCategory.Medium, RiskCategory.High] as const).map(
              (level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setRiskFilter(level)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    riskFilter === level
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {level}
                </button>
              )
            )}
          </div>

          {history.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-red-950/60 text-slate-300 hover:text-red-300 border border-slate-700 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear All History</span>
            </button>
          )}

          {confirmClear && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
                className="px-3 py-2 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-500 text-white"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2.5 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-200"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {history.length === 0 ? (
        <div className="glass-surface rounded-xl p-10 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-400">
            <History className="w-6 h-6" />
          </div>
          <h3 className="font-display text-base font-semibold text-slate-100">
            Analysis History is Empty
          </h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Analyze an uploaded MP3/WAV/M4A file or a sample scenario to view risk assessments and
            exportable PDF reports here.
          </p>
          <button
            type="button"
            onClick={() => onNavigate(NavSection.Analyzer)}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white"
          >
            Open Voice Analyzer
          </button>
        </div>
      ) : (
        <div className="glass-surface rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 text-xs text-slate-400">
                  <th className="py-3.5 px-5 font-medium">Recording</th>
                  <th className="py-3.5 px-4 font-medium">Engine Mode</th>
                  <th className="py-3.5 px-4 font-medium text-right">Duration</th>
                  <th className="py-3.5 px-4 font-medium">Risk Category</th>
                  <th className="py-3.5 px-4 font-medium text-right">Indicative Score</th>
                  <th className="py-3.5 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {filteredHistory.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-800/35 transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      <button
                        type="button"
                        onClick={() => onOpenReport(item)}
                        className="font-medium text-slate-100 hover:text-blue-300 text-left"
                      >
                        {item.fileName}
                      </button>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {new Date(item.analyzedAt).toLocaleString()}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-300">
                      {item.analysisMode === 'ai' ? 'Live Gemini AI' : 'Demo Mode'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-300">
                      {item.acousticMetrics.durationSec.toFixed(1)}s
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-semibold ${
                          item.riskCategory === RiskCategory.High
                            ? 'text-red-400'
                            : item.riskCategory === RiskCategory.Medium
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {item.riskCategory} Risk
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-200">
                      {item.indicativeScore}% ±{item.uncertaintyMargin}%
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenReport(item)}
                          className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadAnalysisPdf(item)}
                          aria-label={`Download PDF report for ${item.fileName}`}
                          className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-blue-300"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredHistory.length === 0 && (
            <div className="p-8 text-center text-sm text-slate-400">
              No recordings match your current search or risk filter.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
