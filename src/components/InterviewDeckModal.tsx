import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';

interface SlideSection {
  heading: string;
  accent?: 'emerald' | 'red' | 'amber' | 'sky' | 'neutral';
  items: string[];
}

interface SlideContent {
  number: number;
  tag: string;
  title: string;
  subtitle: string;
  sections: SlideSection[];
  talkingPoint: string;
}

const SLIDES: SlideContent[] = [
  {
    number: 1,
    tag: 'Project Deep Dive',
    title: 'BullBearAI — AI-Driven Investment Debate Platform',
    subtitle:
      'End-to-end multi-agent Generative AI application combining live Yahoo Finance market quotes, audited SEC EDGAR 10-K/10-Q filings, a vector RAG pipeline, three independent Gemini agents, and real-time SSE streaming.',
    sections: [
      {
        heading: 'Core Architecture Pillars',
        accent: 'emerald',
        items: [
          'Three Independent AI Agents: Bull Agent, Bear Agent, and AI Judge (gemini-4-hydrogen)',
          'Vector RAG Pipeline: SEC 10-K/10-Q HTML parsing + gemini-embedding-2 cosine similarity search',
          'Real Financial Data: Yahoo Finance v8 historical OHLCV + SEC EDGAR XBRL GAAP fundamentals',
          'Real-Time Workstation: Express SSE streaming + React SVG charts + multi-page jsPDF export',
        ],
      },
    ],
    talkingPoint:
      '30-second pitch: "I built BullBearAI to solve confirmation bias and hallucination in AI financial tools. Instead of one prompt summarizing a stock, it retrieves live market quotes and real SEC 10-K/10-Q filings, builds a vector RAG index, and runs a two-round structured debate between independent Bull and Bear agents before an impartial AI Judge scores both sides."',
  },
  {
    number: 2,
    tag: '01 · Motivation & Problem',
    title: 'Why Build an Adversarial Multi-Agent Debate Platform?',
    subtitle:
      'Single-prompt LLM financial summaries suffer from sycophancy, stale cutoffs, and ungrounded numbers.',
    sections: [
      {
        heading: 'Limitations of Single-LLM Tools',
        accent: 'red',
        items: [
          'Single-Perspective Bias: One prompt hedges vaguely rather than stress-testing bull and bear hypotheses.',
          'Hallucinated Figures: Ungrounded models invent P/E multiples, revenue growth, or fake SEC citations.',
          'Stale Training Data: Static weights miss current stock prices and latest quarterly 10-Q disclosures.',
          'Black-Box Outputs: Users cannot verify reasoning trails or inspect primary SEC filing passages.',
        ],
      },
      {
        heading: 'The BullBearAI Approach',
        accent: 'emerald',
        items: [
          'Isolated Personas: Bull, Bear, and Judge run as separate LLM calls with dedicated system instructions.',
          'Primary Source Grounding: Every claim references live Yahoo/XBRL metrics and retrieved sec.gov URLs.',
          'Chronological Cross-Examination: Two debate rounds force agents to directly rebut opponent claims.',
          'Transparent Auditability: Users inspect the exact RAG excerpts, similarity scores, and 6-criteria rubric.',
        ],
      },
    ],
    talkingPoint:
      'Explain why adversarial separation works: forcing one agent to maximize the upside thesis and another to independently audit downside risks surfaces nuanced trade-offs that a single balanced summary glosses over.',
  },
  {
    number: 3,
    tag: '02 · System Architecture',
    title: 'Full-Stack 4-Layer Architecture',
    subtitle: 'Modular Express + TypeScript backend paired with a React 19 financial terminal frontend.',
    sections: [
      {
        heading: '1. Client Layer (React 19 + Vite + Tailwind v4)',
        accent: 'sky',
        items: [
          'Stock Overview: Ticker validation, 8-metric grid, SVG crosshair price chart, XBRL revenue/earnings bars.',
          'Debate Arena: Live SSE EventSource client rendering Bull/Bear dossiers and Round 1–2 turns progressively.',
          'Verdict & Export: 6-criterion Judge scorecard, SEC RAG inspector, and multi-page jsPDF export.',
        ],
      },
      {
        heading: '2. Express Gateway & SSE Engine (server.ts)',
        accent: 'neutral',
        items: [
          'GET /api/stock/:ticker?range=1y — Normalized market quotes, XBRL trends, and SEC filing metadata.',
          'GET /api/debate/stream/:ticker — Real-time Server-Sent Events streaming 8 pipeline stages.',
          'GET /api/debate/:ticker — Serves 30-minute cached debate results instantaneously.',
        ],
      },
      {
        heading: '3. Data, RAG & Multi-Agent Layer (server/*)',
        accent: 'emerald',
        items: [
          'server/data/: Yahoo Finance v8 + SEC EDGAR CIK map, submissions, and XBRL companyfacts.',
          'server/rag/: Cheerio HTML parser, narrative chunker, and gemini-embedding-2 cosine vector retriever.',
          'server/agents/ & debate/: Strict responseSchema JSON agents with exponential backoff retries.',
        ],
      },
    ],
    talkingPoint:
      'Walk interviewers top-down from React → Express SSE → Data/RAG → Gemini Agents, emphasizing strict separation of concerns and server-side API key isolation.',
  },
  {
    number: 4,
    tag: '03 · Financial Data Engineering',
    title: 'Live Market Quotes & SEC EDGAR XBRL Integration',
    subtitle: '100% real, auditable market and GAAP data with strict zero-fabrication guardrails.',
    sections: [
      {
        heading: 'Market Feed & SEC Submissions',
        accent: 'sky',
        items: [
          'Yahoo Finance v8 Chart API: Daily/weekly OHLCV history across 1M, 3M, 6M, 1Y, and 5Y ranges.',
          'Strict ticker regex validation (/^[A-Z]{1,6}([.-][A-Z]{1,2})?$/) on both client and server.',
          'SEC EDGAR CIK lookup (12h cache) + submissions API to locate the latest Form 10-K and 10-Q filings.',
        ],
      },
      {
        heading: 'XBRL GAAP Extraction & Derived Ratios',
        accent: 'amber',
        items: [
          'Multi-Tag Resolution: Handles company-specific us-gaap revenue/debt tag variations seamlessly.',
          'Duration Filtering: Separates standalone quarters (70–110 days) from annual 10-K flows (320–390 days) for accurate TTM totals.',
          'Live Derived Metrics: P/E (Price / TTM EPS), Profit Margin, Debt-to-Equity, Market Cap, YoY Growth.',
          'Honesty Guardrail: Unavailable metrics remain null and render explicitly as "Unavailable" in UI and prompts.',
        ],
      },
    ],
    talkingPoint:
      'This is a great data-engineering story: 10-Q XBRL facts mix 3-month, 6-month, and 9-month YTD durations under the same tag, so filtering by start-to-end day duration was essential for accurate TTM calculations.',
  },
  {
    number: 5,
    tag: '04 · Vector RAG Pipeline',
    title: 'Lightweight Vector RAG over SEC 10-K & 10-Q Filings',
    subtitle: 'Transforming dense SEC HTML filings into high-signal, citation-backed evidence passages.',
    sections: [
      {
        heading: '4-Stage Ingestion & Retrieval Pipeline',
        accent: 'sky',
        items: [
          '01. Ingest & Clean: Downloads latest 10-K & 10-Q HTML; Cheerio strips scripts, styles, and hidden ix:hidden tags.',
          '02. Section-Aware Chunking: ~1,050-char chunks with 150-char overlap, tagging Item 1A Risk Factors, Item 7 MD&A, and Liquidity.',
          '03. Narrative Signal Filter: Drops numeric-only boilerplate tables (alpha ratio < 58%) and scores chunks on financial terms to keep top ~38 passages.',
          '04. Embed & Rank: Batched gemini-embedding-2 embeddings, L2-normalized vectors, and cosine similarity search.',
        ],
      },
      {
        heading: 'Targeted Multi-Query Retrieval',
        accent: 'emerald',
        items: [
          'Q1: Growth drivers, segment expansion, competitive moat, AI/cloud demand',
          'Q2: Gross margin, operating income, net income, cash flow, capital allocation',
          'Q3: Risk factors, competition, customer concentration, regulatory & supply chain',
          'Q4: Debt obligations, liquidity commitments, cost pressure, margin headwinds',
        ],
      },
    ],
    talkingPoint:
      'Highlight the narrative signal filter: SEC filings contain massive XBRL formatting tables that waste embedding tokens. Filtering low-alpha chunks keeps only high-value management commentary and risk disclosures.',
  },
  {
    number: 6,
    tag: '05 · Multi-Agent Debate Engine',
    title: 'Two-Round Adversarial Debate & Prompt Design',
    subtitle: 'Independent research dossiers followed by structured cross-examination.',
    sections: [
      {
        heading: 'Debate Execution Flow (debateEngine.ts)',
        accent: 'emerald',
        items: [
          'Phase 0 (Parallel): Bull Agent & Bear Agent independently build 5-argument dossiers from the exact same financial snapshot and RAG passages.',
          'Round 1: Bull Opening Thesis → Bear Challenge (attacks thesis & valuation) → Bull Rebuttal.',
          'Round 2: Bear Final Rebuttal → Parallel Bull & Bear Concluding Positions.',
        ],
      },
      {
        heading: 'Prompt & Schema Reliability',
        accent: 'amber',
        items: [
          'Independent Bear Mandate: Explicitly instructed to run independent risk analysis, not merely negate Bull points.',
          'Strict JSON Schemas: Type.OBJECT responseSchema guarantees deterministic arrays, figures, and sec.gov URLs.',
          'Latency & Resilience: Uses ThinkingLevel.LOW for fast debate turns + exponential backoff on transient 429/5xx errors.',
        ],
      },
    ],
    talkingPoint:
      'Emphasize parallelization + schema enforcement: running initial dossiers and concluding positions concurrently cuts latency, while responseSchema eliminates brittle regex/JSON parsing failures.',
  },
  {
    number: 7,
    tag: '06 · AI Judge Evaluation',
    title: 'Impartial Rubric Scoring & Final Verdict',
    subtitle: 'Evaluating argument quality rather than acting as a generic buy/sell recommender.',
    sections: [
      {
        heading: '6-Criterion Comparative Matrix',
        accent: 'amber',
        items: [
          '1. Quality of Financial Evidence (SEC 10-K/10-Q & XBRL grounding)',
          '2. Strength of Core Arguments (materiality of growth or risk catalysts)',
          '3. Logical Consistency (coherence from opening dossier through Round 2)',
          '4. Accuracy of Supporting Figures (strict adherence to verified numbers)',
          '5. Identification of Material Risks (depth of downside sensitivity)',
          '6. Quality of Counterarguments (direct engagement with opponent claims)',
        ],
      },
      {
        heading: 'Judge Output & Compliance Safeguards',
        accent: 'neutral',
        items: [
          'Uses ThinkingLevel.MEDIUM to synthesize the full transcript and assign a calibrated 1–100 confidence score.',
          'Highlights Strongest Bull Argument, Strongest Bear Argument, Key Risks, and Growth Opportunities.',
          'Includes explicit non-advice disclaimer: winning the analytical debate is not a guaranteed stock recommendation.',
        ],
      },
    ],
    talkingPoint:
      'Interviewers love seeing AI safety/compliance awareness: the Judge evaluates analytical rigor ("which side argued better with evidence") and separates research synthesis from personalized investment advice.',
  },
  {
    number: 8,
    tag: '07 · Frontend & Real-Time UX',
    title: 'Dark Financial Terminal, SSE Streaming & PDF Export',
    subtitle: 'Designed for zero-latency readability and transparent evidence inspection.',
    sections: [
      {
        heading: 'Progressive SSE Streaming',
        accent: 'emerald',
        items: [
          'A full RAG + 8-LLM-call workflow takes ~15–25s; blocking HTTP would feel frozen or risk timeouts.',
          'Express streams DebateStreamEvent frames so users watch SEC retrieval, Bull/Bear dossiers, and each debate turn arrive live.',
        ],
      },
      {
        heading: 'Custom SVG Visualizations & PDF Export',
        accent: 'sky',
        items: [
          'Interactive Stock Price SVG: Crosshair hover OHLCV telemetry, volume histogram, and 1M–5Y timeframe switcher.',
          'Fundamentals Bar Chart: Annual (10-K) vs. Quarterly (10-Q) Revenue & Net Income toggle with tabular-nums alignment.',
          'Client-Side PDF Report: Multi-page institutional report generated locally via jsPDF with full transcript, metrics, and SEC links.',
        ],
      },
    ],
    talkingPoint:
      'Building custom SVG financial charts instead of heavy chart wrappers avoided React 19 compatibility issues and delivered crisp crosshair telemetry.',
  },
  {
    number: 9,
    tag: '08 · Architecture Trade-Offs',
    title: 'Key Engineering Decisions & Trade-Offs',
    subtitle: 'Clear rationale behind every technical choice in the system.',
    sections: [
      {
        heading: 'Core Trade-Offs',
        accent: 'sky',
        items: [
          'In-Memory Normalized Vector Index vs. Pinecone/pgvector: Sub-ms search over ~38 high-signal chunks/ticker with zero infra overhead; cleanly swappable behind retriever.ts.',
          'SEC XBRL JSON API vs. Paid Data Vendors: Free, auditable GAAP numbers with multi-tag fallbacks, trading off minor coverage gaps on non-US/OTC tickers.',
          'Strict JSON responseSchema vs. Free-Form Markdown: Deterministic UI rendering and PDF generation at the cost of slightly tighter output structure.',
          'Parallel Agent Calls + SSE vs. Blocking REST: ~40% lower wall-clock latency and real-time user feedback.',
        ],
      },
    ],
    talkingPoint:
      'Senior interviews test judgment, not buzzwords. Explaining why an in-memory normalized vector store is optimal for 40 chunks per filing—and exactly when you would upgrade to pgvector—shows pragmatic engineering.',
  },
  {
    number: 10,
    tag: '09 · Security & Scaling',
    title: 'Production Readiness & Multi-Node Scaling Roadmap',
    subtitle: 'Current security safeguards and how to evolve for 10,000+ concurrent users.',
    sections: [
      {
        heading: 'Verified Safeguards Implemented',
        accent: 'emerald',
        items: [
          'Server-Only Secrets: GEMINI_API_KEY stays strictly in server process.env; zero keys exposed to browser.',
          'SSRF & Input Hygiene: Strict ticker regex validation; outbound requests limited to allowlisted Yahoo & SEC domains.',
          'Resilience: Promise.allSettled partial-failure tolerance, multi-tier TTL caching (5m/30m/12h), and React safe text bindings.',
        ],
      },
      {
        heading: 'Scaling Beyond Single-Node',
        accent: 'amber',
        items: [
          'Distributed State: Move in-memory caches to Redis and vector indices to PostgreSQL + pgvector.',
          'Async Workers: Offload debates to BullMQ/Cloud Tasks workers publishing progress over Redis Pub/Sub to SSE.',
          'Pre-Indexed Ingestion: Background SEC EDGAR watcher pre-embeds new S&P 500 10-K/10-Q filings on arrival.',
        ],
      },
    ],
    talkingPoint:
      'Always connect today’s clean modular boundaries (cache maps, retriever interface, SSE event emitter) to how easily they swap to Redis, pgvector, and worker queues at scale.',
  },
  {
    number: 11,
    tag: '10 · Interview Q&A Prep',
    title: 'High-Signal Answers to Likely Interview Questions',
    subtitle: 'Concise talking points for technical, GenAI, and system-design rounds.',
    sections: [
      {
        heading: 'Top 4 Interview Questions',
        accent: 'emerald',
        items: [
          'Q: How do you prevent LLM financial hallucinations? → Pre-compute verified XBRL/Yahoo metrics into the prompt, mark missing fields "Unavailable", ground claims in RAG chunks with exact sec.gov URLs, and enforce citations in JSON schemas.',
          'Q: Why 3 separate agents instead of 1 prompt? → Single prompts average out arguments; adversarial isolation forces deep evidence mining on both sides before a neutral Judge scores a 6-criterion rubric.',
          'Q: How did you manage latency? → Chunk signal filtering (~38 chunks), batched embeddings, parallel Bull/Bear runs, ThinkingLevel.LOW on debate turns, TTL caching, and SSE streaming.',
          'Q: Hardest data bug solved? → SEC XBRL mixes YTD and standalone quarterly durations under identical tags; solved via start/end duration filtering (70–110d vs 320–390d) and tag-priority fallbacks.',
        ],
      },
    ],
    talkingPoint:
      'End with concrete impact: you can demo NVDA live in under 30 seconds, inspect real SEC filings, stream the 2-round debate, and export both the PDF equity report and this PPTX deck.',
  },
];

interface InterviewDeckModalProps {
  open: boolean;
  onClose: () => void;
  onDownloadPptx: () => void;
  downloading: boolean;
  downloadError: string | null;
}

export const InterviewDeckModal: React.FC<InterviewDeckModalProps> = ({
  open,
  onClose,
  onDownloadPptx,
  downloading,
  downloadError,
}) => {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIdx((i) => Math.min(SLIDES.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const slide = SLIDES[idx];

  const accentBorder = (accent?: SlideSection['accent']) => {
    switch (accent) {
      case 'emerald':
        return 'border-emerald-500/25 bg-[#0D161A]';
      case 'red':
        return 'border-red-500/25 bg-[#181116]';
      case 'amber':
        return 'border-amber-500/25 bg-[#16130C]';
      case 'sky':
        return 'border-sky-500/25 bg-[#0C141E]';
      default:
        return 'border-slate-800 bg-[#0B1018]';
    }
  };

  const accentText = (accent?: SlideSection['accent']) => {
    switch (accent) {
      case 'emerald':
        return 'text-emerald-400';
      case 'red':
        return 'text-red-400';
      case 'amber':
        return 'text-amber-400';
      case 'sky':
        return 'text-sky-400';
      default:
        return 'text-slate-200';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="BullBearAI Interview Preparation Slides"
    >
      <div className="w-full max-w-5xl max-h-[92vh] rounded-lg border border-slate-700/80 bg-[#090D14] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 bg-[#0D131D]">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-semibold text-emerald-400">
              SLIDE {slide.number} / {SLIDES.length}
            </span>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span className="text-sm font-semibold text-slate-100">
              BullBearAI Interview Prep Deck
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onDownloadPptx}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {downloading ? 'Preparing .pptx...' : 'Download .pptx'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close slide viewer"
              className="p-1.5 rounded-md border border-slate-700 text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {downloadError && (
          <div className="px-6 py-2 bg-red-950/50 border-b border-red-500/30 text-xs text-red-300">
            {downloadError}
          </div>
        )}

        {/* Slide Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-6">
          <div className="space-y-2 pb-4 border-b border-slate-800/80">
            <div className="font-mono text-xs font-semibold text-emerald-400">
              {slide.tag}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-50">
              {slide.title}
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">{slide.subtitle}</p>
          </div>

          <div
            className={`grid gap-5 ${
              slide.sections.length > 1 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {slide.sections.map((sec, sIdx) => (
              <div
                key={sIdx}
                className={`rounded-md border p-5 space-y-3 ${accentBorder(sec.accent)}`}
              >
                <h3 className={`text-sm font-semibold ${accentText(sec.accent)}`}>
                  {sec.heading}
                </h3>
                <ul className="space-y-2 text-sm text-slate-300 leading-relaxed">
                  {sec.items.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-slate-500 font-mono">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Interviewer Talking Point */}
          <div className="rounded-md border border-slate-800 bg-[#111824] p-4 space-y-1">
            <div className="font-mono text-xs font-semibold text-amber-400">
              Interview Talking Point
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {slide.talkingPoint}
            </p>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-[#0D131D] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
            disabled={idx === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-700 bg-[#090D14] hover:bg-slate-800 disabled:opacity-40 text-xs font-medium text-slate-200 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <div className="hidden sm:flex items-center gap-1">
            {SLIDES.map((s, i) => (
              <button
                key={s.number}
                type="button"
                onClick={() => setIdx(i)}
                aria-label={`Go to slide ${s.number}`}
                className={`w-7 h-7 rounded-sm font-mono text-xs transition-colors cursor-pointer ${
                  i === idx
                    ? 'bg-emerald-600 text-white font-semibold'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                }`}
              >
                {s.number}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIdx((i) => Math.min(SLIDES.length - 1, i + 1))}
            disabled={idx === SLIDES.length - 1}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-700 bg-[#090D14] hover:bg-slate-800 disabled:opacity-40 text-xs font-medium text-slate-200 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
