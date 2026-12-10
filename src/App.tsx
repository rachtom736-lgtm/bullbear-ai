import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Presentation, Search } from 'lucide-react';
import { DebateSection } from './components/DebateSection.tsx';
import { InterviewDeckModal } from './components/InterviewDeckModal.tsx';
import { SecSourcesSection } from './components/SecSourcesSection.tsx';
import { StockOverviewSection } from './components/StockOverviewSection.tsx';
import { VerdictSection } from './components/VerdictSection.tsx';
import type {
  DebateResult,
  DebateStreamEvent,
  StockOverviewData,
} from './types/finance.ts';
import { downloadDebatePdfReport } from './utils/pdfReport.ts';

const PRESET_TICKERS = [
  { symbol: 'NVDA', name: 'NVIDIA' },
  { symbol: 'AAPL', name: 'Apple' },
  { symbol: 'MSFT', name: 'Microsoft' },
  { symbol: 'TSLA', name: 'Tesla' },
  { symbol: 'AMZN', name: 'Amazon' },
];

const TICKER_REGEX = /^[A-Z]{1,6}([.-][A-Z]{1,2})?$/;

export default function App() {
  const [tickerInput, setTickerInput] = useState('NVDA');
  const [activeTicker, setActiveTicker] = useState('NVDA');
  const [inputError, setInputError] = useState<string | null>(null);
  const [range, setRange] = useState('1y');

  const [stock, setStock] = useState<StockOverviewData | null>(null);
  const [stockLoading, setStockLoading] = useState(true);
  const [stockError, setStockError] = useState<string | null>(null);

  const [debate, setDebate] = useState<DebateResult | null>(null);
  const [debateRunning, setDebateRunning] = useState(false);
  const [streamStatus, setStreamStatus] = useState<DebateStreamEvent | null>(null);
  const [debateError, setDebateError] = useState<string | null>(null);

  const [deckOpen, setDeckOpen] = useState(false);
  const [pptxDownloading, setPptxDownloading] = useState(false);
  const [pptxError, setPptxError] = useState<string | null>(null);

  const eventSourceRef = useRef<EventSource | null>(null);

  const handleDownloadPptx = async () => {
    setPptxDownloading(true);
    setPptxError(null);
    try {
      const res = await fetch('/api/interview-deck.pptx');
      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }
      const buffer = await res.arrayBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'BullBearAI_Interview_Prep.pptx';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
    } catch (err: unknown) {
      setPptxError(
        err instanceof Error
          ? `Unable to download .pptx: ${err.message}. You can view all 11 slides directly in the Interview Slides viewer.`
          : 'Unable to download .pptx file.'
      );
    } finally {
      setPptxDownloading(false);
    }
  };

  const closeActiveStream = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  const loadStockOverview = useCallback(async (symbol: string, chartRange: string) => {
    setStockLoading(true);
    setStockError(null);
    try {
      const res = await fetch(
        `/api/stock/${encodeURIComponent(symbol)}?range=${encodeURIComponent(chartRange)}`
      );
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.error || `Failed to load data for ${symbol}`);
      }
      setStock(body as StockOverviewData);
    } catch (err: unknown) {
      setStockError(err instanceof Error ? err.message : 'Unable to retrieve stock data.');
      setStock(null);
    } finally {
      setStockLoading(false);
    }
  }, []);

  const loadCachedDebate = useCallback(async (symbol: string) => {
    try {
      const res = await fetch(`/api/debate/${encodeURIComponent(symbol)}`);
      if (res.ok) {
        const cached = (await res.json()) as DebateResult;
        setDebate(cached);
        setDebateError(null);
        setStreamStatus(null);
      } else {
        setDebate(null);
        setStreamStatus(null);
        setDebateError(null);
      }
    } catch {
      setDebate(null);
    }
  }, []);

  useEffect(() => {
    loadStockOverview(activeTicker, range);
  }, [activeTicker, range, loadStockOverview]);

  useEffect(() => {
    loadCachedDebate(activeTicker);
  }, [activeTicker, loadCachedDebate]);

  useEffect(() => {
    return () => closeActiveStream();
  }, [closeActiveStream]);

  const selectTicker = (raw: string) => {
    const cleaned = raw.trim().toUpperCase();
    if (!TICKER_REGEX.test(cleaned)) {
      setInputError(
        'Enter a valid US stock ticker (1–6 letters, e.g. NVDA, AAPL, MSFT).'
      );
      return;
    }
    setInputError(null);
    setTickerInput(cleaned);
    if (cleaned !== activeTicker) {
      closeActiveStream();
      setDebateRunning(false);
      setDebate(null);
      setStreamStatus(null);
      setDebateError(null);
      setActiveTicker(cleaned);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    selectTicker(tickerInput);
  };

  const startDebate = (force = false) => {
    if (debateRunning) return;
    closeActiveStream();
    setDebateError(null);
    setDebate(null);
    setDebateRunning(true);
    setStreamStatus({
      stage: 'validating',
      message: `Initializing BullBearAI pipeline for ${activeTicker}...`,
      progress: 4,
    });

    const debateEl = document.getElementById('debate');
    if (debateEl) {
      debateEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    const url = `/api/debate/stream/${encodeURIComponent(activeTicker)}${
      force ? '?force=true' : ''
    }`;
    const es = new EventSource(url);
    eventSourceRef.current = es;

    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as DebateStreamEvent;
        if (payload.stage === 'error') {
          setDebateError(payload.error || payload.message || 'Debate failed.');
          setDebateRunning(false);
          es.close();
          eventSourceRef.current = null;
          return;
        }

        if (payload.stage === 'complete' && payload.result) {
          setDebate(payload.result);
          setStreamStatus(payload);
          setDebateRunning(false);
          es.close();
          eventSourceRef.current = null;
          return;
        }

        setStreamStatus((prev) => ({
          ...payload,
          partial: {
            ...(prev?.partial || {}),
            ...(payload.partial || {}),
          },
        }));
      } catch {
        // Ignore malformed frame
      }
    };

    es.onerror = () => {
      setDebateError(
        'Connection interrupted while streaming the AI debate. Please verify server connectivity and try again.'
      );
      setDebateRunning(false);
      es.close();
      eventSourceRef.current = null;
    };
  };

  return (
    <div className="min-h-screen bg-[#090D14] text-slate-100 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#090D14]/95 backdrop-blur-sm">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="text-lg font-bold tracking-tight text-slate-50 whitespace-nowrap shrink-0"
          >
            BullBearAI
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400"
          >
            <a
              href="#overview"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#debate"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              AI Debate
            </a>
            <a
              href="#verdict"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Final Verdict
            </a>
            <a
              href="#sources"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              SEC Sources
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => startDebate(Boolean(debate))}
              disabled={debateRunning || stockLoading || Boolean(stockError)}
              className="px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-400 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              {debateRunning ? 'Debate Running...' : 'Start AI Debate'}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Search & Ticker Bar */}
      <div className="border-b border-slate-800/70 bg-[#0D131D]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={tickerInput}
                  onChange={(e) => {
                    setTickerInput(e.target.value.toUpperCase());
                    if (inputError) setInputError(null);
                  }}
                  placeholder="Enter ticker (e.g. NVDA)"
                  aria-label="Stock ticker symbol"
                  className="w-48 sm:w-56 pl-9 pr-3 py-1.5 rounded-md border border-slate-700/80 bg-[#090D14] text-sm font-mono text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Load Ticker
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-1.5">
              {PRESET_TICKERS.map((p) => {
                const isSelected = activeTicker === p.symbol;
                return (
                  <button
                    key={p.symbol}
                    type="button"
                    onClick={() => selectTicker(p.symbol)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-slate-100 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70'
                    }`}
                  >
                    {p.symbol}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5">
            {inputError && <span className="text-xs text-red-400">{inputError}</span>}
            {debate && stock && (
              <button
                type="button"
                onClick={() => downloadDebatePdfReport(stock, debate)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-700 bg-[#090D14] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export PDF Report
              </button>
            )}
            <button
              type="button"
              onClick={() => setDeckOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-700 bg-[#090D14] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Presentation className="w-3.5 h-3.5 text-emerald-400" />
              View Interview Slides
            </button>
            <button
              type="button"
              onClick={handleDownloadPptx}
              disabled={pptxDownloading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-700/80 bg-[#090D14] hover:bg-slate-800 disabled:opacity-60 text-xs font-medium text-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {pptxDownloading ? 'Downloading...' : 'Download .pptx'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-8 py-8 space-y-12">
        <StockOverviewSection
          stock={stock}
          loading={stockLoading}
          error={stockError}
          range={range}
          onRangeChange={setRange}
          onStartDebate={() => startDebate(Boolean(debate))}
          debateRunning={debateRunning}
          hasDebateResult={Boolean(debate)}
        />

        <DebateSection
          ticker={activeTicker}
          companyName={stock?.companyName || activeTicker}
          debate={debate}
          streamStatus={streamStatus}
          isRunning={debateRunning}
          error={debateError}
          onStartDebate={() => startDebate(Boolean(debate))}
        />

        <VerdictSection stock={stock} debate={debate} />

        <SecSourcesSection stock={stock} debate={debate} />
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-slate-800/80 bg-[#090D14] py-6">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            BullBearAI · Multi-Agent Equity Debate & SEC EDGAR RAG Workstation
          </div>
          <div>
            Investment Disclaimer: Market data may be delayed; SEC filings reflect
            historical reports. AI debate verdicts are for research only and do not
            constitute financial advice.
          </div>
        </div>
      </footer>

      <InterviewDeckModal
        open={deckOpen}
        onClose={() => setDeckOpen(false)}
        onDownloadPptx={handleDownloadPptx}
        downloading={pptxDownloading}
        downloadError={pptxError}
      />
    </div>
  );
}
