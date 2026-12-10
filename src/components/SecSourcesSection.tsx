import React from 'react';
import { ExternalLink, FileText } from 'lucide-react';
import type { DebateResult, StockOverviewData } from '../types/finance.ts';

interface SecSourcesSectionProps {
  stock: StockOverviewData | null;
  debate: DebateResult | null;
}

export const SecSourcesSection: React.FC<SecSourcesSectionProps> = ({
  stock,
  debate,
}) => {
  const filings = debate?.filingsUsed || stock?.filings || [];
  const passages = debate?.retrievedPassages || [];

  return (
    <section id="sources" className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-50">
          SEC EDGAR Filings & RAG Evidence
        </h2>
        <p className="text-sm text-slate-400">
          Primary 10-K and 10-Q filings retrieved from SEC EDGAR and vector-indexed for
          agent grounding
        </p>
      </div>

      {/* Filings Table */}
      <div className="rounded-lg border border-slate-800/80 bg-[#111824] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-100">
            Retrieved SEC Filings ({filings.length})
          </h3>
          {stock?.cik && (
            <span className="font-mono text-xs text-slate-400">CIK {stock.cik}</span>
          )}
        </div>

        {filings.length === 0 ? (
          <div className="p-6 text-sm text-slate-400">
            No SEC 10-K or 10-Q filings were retrieved for this ticker.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {filings.map((f) => (
              <div
                key={f.accessionNumber}
                className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 text-sm"
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                  <div>
                    <div className="font-medium text-slate-100">
                      Form {f.form} · {f.description}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-slate-400">
                      Filed {f.filingDate} · Period Ending {f.reportDate} · Accession{' '}
                      {f.accessionNumber}
                    </div>
                  </div>
                </div>
                <a
                  href={f.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-sky-400 hover:underline whitespace-nowrap shrink-0"
                >
                  View Filing on SEC.gov
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Retrieved Vector Passages */}
      {passages.length > 0 && (
        <div className="rounded-lg border border-slate-800/80 bg-[#111824] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800/70">
            <h3 className="text-sm font-semibold text-slate-100">
              Top Vector-Retrieved Passages ({passages.length})
            </h3>
            <span className="font-mono text-xs text-slate-400">
              Embedding: {debate?.ragStats.embeddingModel} · Indexed Chunks:{' '}
              {debate?.ragStats.totalChunksIndexed}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {passages.map((p) => (
              <div
                key={p.id}
                className="rounded-md border border-slate-800/80 bg-[#0B1018] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span className="text-slate-200 font-semibold">
                    Form {p.form} · {p.sectionHint}
                  </span>
                  <span className="text-emerald-400 tabular-nums">
                    Score {(p.score * 100).toFixed(1)}%
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed line-clamp-5">
                  "{p.excerpt}"
                </p>
                <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-mono text-slate-400">
                  <span>{p.queryTag}</span>
                  <a
                    href={p.filingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sky-400 hover:underline"
                  >
                    Filed {p.filingDate}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
