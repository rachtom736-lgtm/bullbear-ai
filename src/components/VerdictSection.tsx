import React from 'react';
import { Download, Scale } from 'lucide-react';
import type { DebateResult, StockOverviewData } from '../types/finance.ts';
import { downloadDebatePdfReport } from '../utils/pdfReport.ts';

interface VerdictSectionProps {
  stock: StockOverviewData | null;
  debate: DebateResult | null;
}

export const VerdictSection: React.FC<VerdictSectionProps> = ({ stock, debate }) => {
  if (!debate || !stock) {
    return (
      <section
        id="verdict"
        className="rounded-lg border border-slate-800/80 bg-[#111824] p-8 text-center space-y-2"
      >
        <h2 className="text-lg font-semibold text-slate-100">AI Judge Final Verdict</h2>
        <p className="text-sm text-slate-400">
          Run the AI Debate to generate the impartial Judge assessment, confidence score,
          Bull vs. Bear evaluation matrix, and downloadable PDF report.
        </p>
      </section>
    );
  }

  const v = debate.verdict;
  const bullWon = v.winningSide === 'Bull';

  return (
    <section id="verdict" className="space-y-6">
      {/* AI Judge Decision Banner */}
      <div className="rounded-lg border border-amber-500/25 bg-[#111824] p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 pb-5 border-b border-slate-800/80">
          <div className="flex items-start gap-3">
            <Scale className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-mono text-amber-400">
                AI JUDGE ASSESSMENT · {debate.ticker}
              </div>
              <h2 className="text-2xl font-bold text-slate-50 mt-0.5">
                Stronger Analytical Case:{' '}
                <span className={bullWon ? 'text-emerald-400' : 'text-red-400'}>
                  {v.winningSide} Agent
                </span>
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div className="min-w-[180px]">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                <span>Analytical Confidence</span>
                <span className="font-mono tabular-nums font-semibold text-slate-100">
                  {v.confidenceScore} / 100
                </span>
              </div>
              <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${
                    bullWon ? 'bg-emerald-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${v.confidenceScore}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => downloadDebatePdfReport(stock, debate)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download PDF Report
            </button>
          </div>
        </div>

        {/* Overall Investment Outlook */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-slate-400">
            Overall Investment Outlook
          </h3>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
            {v.overallOutlook}
          </p>
        </div>

        {/* Strongest Bull vs Strongest Bear */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="rounded-md border border-emerald-500/20 bg-[#0D161A] p-4 space-y-1.5">
            <div className="text-xs font-mono font-semibold text-emerald-400">
              Strongest Bull Argument
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">
              {v.strongestBullArgument}
            </p>
          </div>

          <div className="rounded-md border border-red-500/20 bg-[#181116] p-4 space-y-1.5">
            <div className="text-xs font-mono font-semibold text-red-400">
              Strongest Bear Argument
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">
              {v.strongestBearArgument}
            </p>
          </div>
        </div>
      </div>

      {/* Bull vs Bear Comparison Matrix */}
      <div className="rounded-lg border border-slate-800/80 bg-[#111824] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800/80">
          <h3 className="text-base font-semibold text-slate-100">
            Bull vs. Bear Evaluation Matrix
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800/80 text-xs text-slate-400 bg-[#0B1018]">
                <th className="py-3 px-6 font-medium">Evaluation Criterion</th>
                <th className="py-3 px-4 font-medium text-right">Bull</th>
                <th className="py-3 px-4 font-medium text-right">Bear</th>
                <th className="py-3 px-6 font-medium">Judge Assessment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {v.criteriaComparison.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-800/25 transition-colors">
                  <td className="py-3.5 px-6 font-medium text-slate-100 whitespace-nowrap">
                    {row.criterion}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-emerald-400">
                    {row.bullScore}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-red-400">
                    {row.bearScore}
                  </td>
                  <td className="py-3.5 px-6 text-slate-300 text-xs sm:text-sm">
                    {row.assessment}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Risks, Opportunities & Final Reasoning */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-lg border border-slate-800/80 bg-[#111824] p-6 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-slate-100 mb-3">
              Key Financial Risks
            </h3>
            <ul className="space-y-2 text-sm text-slate-300">
              {v.keyFinancialRisks.map((risk, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="font-mono text-red-400">•</span>
                  <span>{risk}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-800/70">
            <h3 className="text-base font-semibold text-slate-100 mb-3">
              Growth Opportunities
            </h3>
            <ul className="space-y-2 text-sm text-slate-300">
              {v.growthOpportunities.map((opp, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="font-mono text-emerald-400">•</span>
                  <span>{opp}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-lg border border-slate-800/80 bg-[#111824] p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-slate-100">
              Final Investment Reasoning
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
              {v.finalReasoning}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-800/80 text-xs text-slate-400 leading-relaxed">
            <strong className="text-slate-300">Investment Disclaimer:</strong>{' '}
            {v.disclaimer}
          </div>
        </div>
      </div>
    </section>
  );
};
