import React from 'react';
import { ExternalLink, Play, ShieldAlert, TrendingUp } from 'lucide-react';
import type { DebateResult, DebateStreamEvent } from '../types/finance.ts';
import { formatDateTime } from '../utils/formatters.ts';

interface DebateSectionProps {
  ticker: string;
  companyName: string;
  debate: DebateResult | null;
  streamStatus: DebateStreamEvent | null;
  isRunning: boolean;
  error: string | null;
  onStartDebate: () => void;
}

export const DebateSection: React.FC<DebateSectionProps> = ({
  ticker,
  companyName,
  debate,
  streamStatus,
  isRunning,
  error,
  onStartDebate,
}) => {
  const activeBull = debate?.bull || streamStatus?.partial?.bull;
  const activeBear = debate?.bear || streamStatus?.partial?.bear;
  const activeTranscript =
    debate?.debateTranscript || streamStatus?.partial?.debateTranscript || [];

  const round1Turns = activeTranscript.filter((t) => t.round === 1);
  const round2Turns = activeTranscript.filter((t) => t.round === 2);

  return (
    <section id="debate" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-50">
            Multi-Agent Investment Debate
          </h2>
          <p className="text-sm text-slate-400">
            Independent Bull and Bear research analysts grounded in SEC EDGAR filings for{' '}
            <span className="text-slate-200 font-medium">
              {companyName} ({ticker})
            </span>
          </p>
        </div>

        {debate && !isRunning && (
          <div className="text-xs font-mono tabular-nums text-slate-400">
            Completed {formatDateTime(debate.generatedAt)} ·{' '}
            {debate.ragStats.totalChunksIndexed} SEC chunks indexed
          </div>
        )}
      </div>

      {/* Live Streaming Progress Bar */}
      {isRunning && streamStatus && (
        <div className="rounded-lg border border-slate-800 bg-[#111824] p-5 space-y-3">
          <div className="flex items-center justify-between gap-4 text-sm">
            <span className="font-medium text-slate-100">{streamStatus.message}</span>
            <span className="font-mono tabular-nums text-emerald-400 font-semibold">
              {streamStatus.progress}%
            </span>
          </div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${Math.max(4, streamStatus.progress)}%` }}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-1 text-xs text-slate-400">
            {[
              { key: 'fetching_filings', label: '1. SEC Filings' },
              { key: 'building_rag', label: '2. FAISS/Vector RAG' },
              { key: 'analyzing_agents', label: '3. Bull & Bear Briefs' },
              { key: 'debate_round_1', label: '4. Debate Round 1' },
              { key: 'debate_round_2', label: '5. Debate Round 2' },
              { key: 'judging', label: '6. AI Judge' },
            ].map((step, i) => {
              const threshold = (i + 1) * 16;
              const active = streamStatus.progress >= threshold - 12;
              return (
                <div
                  key={step.key}
                  className={`truncate font-mono ${
                    active ? 'text-slate-100' : 'text-slate-600'
                  }`}
                >
                  {step.label}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-[#111824] p-5 space-y-2">
          <div className="text-sm font-semibold text-red-400">
            Debate Execution Error
          </div>
          <p className="text-sm text-slate-300">{error}</p>
        </div>
      )}

      {!isRunning && !activeBull && !activeBear && !error && (
        <div className="rounded-lg border border-slate-800/80 bg-[#111824] p-10 text-center space-y-4">
          <h3 className="text-lg font-semibold text-slate-100">
            Ready to Run Bull vs. Bear Analysis for {ticker}
          </h3>
          <p className="max-w-xl mx-auto text-sm text-slate-400 leading-relaxed">
            Launching the AI Debate retrieves live SEC 10-K and 10-Q filings, builds a
            vector RAG index, dispatches independent Bull and Bear research agents, runs
            a two-round rebuttal debate, and concludes with an impartial AI Judge verdict.
          </p>
          <button
            type="button"
            onClick={onStartDebate}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            Start AI Debate
          </button>
        </div>
      )}

      {/* Side-by-Side Bull Agent vs Bear Agent Dossiers */}
      {(activeBull || activeBear) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Bull Agent Card */}
          <div className="rounded-lg border border-emerald-500/25 bg-[#111824] p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-lg font-bold text-emerald-400">Bull Agent</h3>
                  <p className="text-xs text-slate-400">
                    Positive Investment Case · Growth & Catalysts
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs text-emerald-400/90">LONG THESIS</span>
            </div>

            {activeBull ? (
              <>
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 mb-1.5">
                    Investment Thesis
                  </h4>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activeBull.investmentThesis}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-400 mb-3">
                    Five Bullish Arguments
                  </h4>
                  <ol className="space-y-4">
                    {activeBull.arguments.map((arg, idx) => (
                      <li
                        key={idx}
                        className="pb-4 border-b border-slate-800/60 last:border-b-0 last:pb-0 space-y-1.5"
                      >
                        <div className="text-sm font-semibold text-slate-100">
                          {idx + 1}. {arg.title}
                        </div>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          {arg.analysis}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-emerald-400/90">
                          <span>{arg.supportingFigure}</span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className="text-slate-400">{arg.secCitation}</span>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-400 mb-2">
                    Supporting Financial Figures & Growth Opportunities
                  </h4>
                  <ul className="space-y-1.5 text-sm text-slate-300">
                    {activeBull.supportingFinancialFigures.map((fig, i) => (
                      <li key={i} className="font-mono text-xs text-emerald-300/90">
                        + {fig}
                      </li>
                    ))}
                    {activeBull.growthOpportunities.map((opp, i) => (
                      <li key={`opp-${i}`} className="text-sm text-slate-300">
                        • {opp}
                      </li>
                    ))}
                  </ul>
                </div>

                {activeBull.secEvidence.length > 0 && (
                  <div className="pt-3 border-t border-slate-800/80 space-y-2">
                    <h4 className="text-xs font-semibold text-slate-400">
                      SEC Filing Evidence
                    </h4>
                    {activeBull.secEvidence.map((ev, i) => (
                      <div key={i} className="text-xs text-slate-400 space-y-0.5">
                        <p className="text-slate-300">{ev.claim}</p>
                        <a
                          href={ev.filingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-emerald-400 hover:underline"
                        >
                          Form {ev.sourceForm} ({ev.filingDate})
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="py-12 text-center text-sm text-slate-400">
                Generating Bull Agent research dossier...
              </div>
            )}
          </div>

          {/* Bear Agent Card */}
          <div className="rounded-lg border border-red-500/25 bg-[#111824] p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-5 h-5 text-red-400" />
                <div>
                  <h3 className="text-lg font-bold text-red-400">Bear Agent</h3>
                  <p className="text-xs text-slate-400">
                    Independent Risk Case · Valuation & Downside
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs text-red-400/90">RISK THESIS</span>
            </div>

            {activeBear ? (
              <>
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 mb-1.5">
                    Bearish Thesis
                  </h4>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activeBear.bearishThesis}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-400 mb-3">
                    Five Bearish Arguments
                  </h4>
                  <ol className="space-y-4">
                    {activeBear.arguments.map((arg, idx) => (
                      <li
                        key={idx}
                        className="pb-4 border-b border-slate-800/60 last:border-b-0 last:pb-0 space-y-1.5"
                      >
                        <div className="text-sm font-semibold text-slate-100">
                          {idx + 1}. {arg.title}
                        </div>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          {arg.analysis}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono text-red-400/90">
                          <span>{arg.supportingFigure}</span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span className="text-slate-400">{arg.secCitation}</span>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-400 mb-2">
                    Supporting Financial Figures & Downside Risks
                  </h4>
                  <ul className="space-y-1.5 text-sm text-slate-300">
                    {activeBear.supportingFinancialFigures.map((fig, i) => (
                      <li key={i} className="font-mono text-xs text-red-300/90">
                        - {fig}
                      </li>
                    ))}
                    {activeBear.downsideRisks.map((risk, i) => (
                      <li key={`risk-${i}`} className="text-sm text-slate-300">
                        • {risk}
                      </li>
                    ))}
                  </ul>
                </div>

                {activeBear.secEvidence.length > 0 && (
                  <div className="pt-3 border-t border-slate-800/80 space-y-2">
                    <h4 className="text-xs font-semibold text-slate-400">
                      SEC Filing Evidence
                    </h4>
                    {activeBear.secEvidence.map((ev, i) => (
                      <div key={i} className="text-xs text-slate-400 space-y-0.5">
                        <p className="text-slate-300">{ev.claim}</p>
                        <a
                          href={ev.filingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-red-400 hover:underline"
                        >
                          Form {ev.sourceForm} ({ev.filingDate})
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="py-12 text-center text-sm text-slate-400">
                Generating Bear Agent risk dossier...
              </div>
            )}
          </div>
        </div>
      )}

      {/* Chronological Two-Round Debate Arena */}
      {activeTranscript.length > 0 && (
        <div className="rounded-lg border border-slate-800/80 bg-[#111824] p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
            <div>
              <h3 className="text-lg font-bold text-slate-50">Debate Arena</h3>
              <p className="text-xs text-slate-400">
                Two-round chronological rebuttal and concluding positions
              </p>
            </div>
            <span className="font-mono text-xs text-slate-400">
              {activeTranscript.length} Turns Recorded
            </span>
          </div>

          {[
            { round: 1, title: 'Round 1 · Opening Thesis, Challenge & Rebuttal', turns: round1Turns },
            { round: 2, title: 'Round 2 · Final Rebuttal & Concluding Positions', turns: round2Turns },
          ]
            .filter((grp) => grp.turns.length > 0)
            .map((grp) => (
              <div key={grp.round} className="space-y-4">
                <h4 className="text-xs font-mono font-semibold text-slate-300 pb-2 border-b border-slate-800/60">
                  {grp.title}
                </h4>

                <div className="space-y-4">
                  {grp.turns.map((turn) => {
                    const isBull = turn.speaker === 'Bull';
                    return (
                      <article
                        key={turn.id}
                        className={`rounded-md border p-5 space-y-3 ${
                          isBull
                            ? 'border-emerald-500/20 bg-[#0D161A]'
                            : 'border-red-500/20 bg-[#181116]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-mono">
                            <span
                              className={`font-bold ${
                                isBull ? 'text-emerald-400' : 'text-red-400'
                              }`}
                            >
                              {turn.speaker} Agent
                            </span>
                            <span aria-hidden="true" className="text-slate-600">
                              ·
                            </span>
                            <span className="text-slate-400">
                              Round {turn.round} — {turn.stageLabel}
                            </span>
                          </div>
                        </div>

                        <h5 className="text-base font-semibold text-slate-100">
                          {turn.headline}
                        </h5>

                        <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                          {turn.content}
                        </p>

                        {turn.keyPoints.length > 0 && (
                          <ul className="space-y-1 pt-1 text-xs text-slate-300">
                            {turn.keyPoints.map((kp, i) => (
                              <li key={i} className="flex items-start gap-2">
                                <span
                                  className={
                                    isBull ? 'text-emerald-400' : 'text-red-400'
                                  }
                                >
                                  —
                                </span>
                                <span>{kp}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {turn.citedSources.length > 0 && (
                          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-800/50 text-xs">
                            {turn.citedSources.map((src, i) => (
                              <a
                                key={i}
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-slate-400 hover:text-slate-200 underline decoration-slate-700"
                              >
                                {src.label}
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ))}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
        </div>
      )}
    </section>
  );
};
