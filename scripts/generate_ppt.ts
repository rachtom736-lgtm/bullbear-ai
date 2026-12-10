import PptxGenJS from 'pptxgenjs';
import fs from 'fs';
import path from 'path';

const BG = '090D14';
const SURFACE = '111824';
const SURFACE_ALT = '0D1420';
const BORDER = '1E293B';
const TEXT_PRIMARY = 'F8FAFC';
const TEXT_SECONDARY = 'CBD5E1';
const TEXT_MUTED = '94A3B8';
const EMERALD = '10B981';
const CRIMSON = 'EF4444';
const AMBER = 'F59E0B';
const SKY = '38BDF8';

const FONT_HEAD = 'Arial';
const FONT_BODY = 'Arial';
const FONT_MONO = 'Courier New';

function addSlideHeader(
  slide: PptxGenJS.Slide,
  sectionTag: string,
  title: string,
  slideNum: number,
  accentColor = EMERALD
) {
  slide.background = { color: BG };

  // Top subtle accent line
  slide.addShape('rect', {
    x: 0.6,
    y: 0.42,
    w: 0.45,
    h: 0.04,
    fill: { color: accentColor },
  });

  slide.addText(sectionTag.toUpperCase(), {
    x: 1.15,
    y: 0.32,
    w: 8.0,
    h: 0.25,
    fontFace: FONT_MONO,
    fontSize: 10,
    bold: true,
    color: accentColor,
  });

  slide.addText(title, {
    x: 0.6,
    y: 0.58,
    w: 11.8,
    h: 0.52,
    fontFace: FONT_HEAD,
    fontSize: 24,
    bold: true,
    color: TEXT_PRIMARY,
  });

  // Hairline divider
  slide.addShape('rect', {
    x: 0.6,
    y: 1.18,
    w: 12.13,
    h: 0.015,
    fill: { color: BORDER },
  });

  // Footer
  slide.addText('BullBearAI · Technical Interview Preparation Deck', {
    x: 0.6,
    y: 7.05,
    w: 8.0,
    h: 0.25,
    fontFace: FONT_BODY,
    fontSize: 9,
    color: TEXT_MUTED,
  });
  slide.addText(`${slideNum} / 11`, {
    x: 11.2,
    y: 7.05,
    w: 1.53,
    h: 0.25,
    align: 'right',
    fontFace: FONT_MONO,
    fontSize: 9,
    color: TEXT_MUTED,
  });
}

function addCard(
  slide: PptxGenJS.Slide,
  x: number,
  y: number,
  w: number,
  h: number,
  borderColor = BORDER,
  fillColor = SURFACE
) {
  slide.addShape('roundRect', {
    x,
    y,
    w,
    h,
    rectRadius: 0.06,
    fill: { color: fillColor },
    line: { color: borderColor, width: 1 },
  });
}

async function generatePresentation() {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 inches
  pptx.author = 'BullBearAI Engineering';
  pptx.company = 'BullBearAI';
  pptx.subject = 'Technical Interview Prep – Multi-Agent Equity Debate Platform';
  pptx.title = 'BullBearAI – Architecture & Interview Deep Dive';

  // =========================================================================
  // SLIDE 1: TITLE SLIDE
  // =========================================================================
  {
    const s = pptx.addSlide();
    s.background = { color: BG };

    // Left vertical decorative terminal bar
    s.addShape('rect', { x: 0.7, y: 1.45, w: 0.07, h: 4.3, fill: { color: EMERALD } });

    s.addText('PROJECT DEEP DIVE & SYSTEM DESIGN', {
      x: 1.05,
      y: 1.5,
      w: 10.5,
      h: 0.35,
      fontFace: FONT_MONO,
      fontSize: 12,
      bold: true,
      color: EMERALD,
    });

    s.addText('BullBearAI', {
      x: 1.05,
      y: 1.95,
      w: 10.5,
      h: 0.9,
      fontFace: FONT_HEAD,
      fontSize: 48,
      bold: true,
      color: TEXT_PRIMARY,
    });

    s.addText('AI-Driven Multi-Agent Investment Debate & SEC RAG Platform', {
      x: 1.05,
      y: 2.9,
      w: 11.2,
      h: 0.55,
      fontFace: FONT_HEAD,
      fontSize: 22,
      color: TEXT_SECONDARY,
    });

    s.addText(
      'An end-to-end Generative AI application combining live Yahoo Finance quotes, audited SEC EDGAR 10-K/10-Q filings, a vector RAG pipeline, three independent Gemini agents (Bull, Bear, AI Judge), and real-time SSE streaming.',
      {
        x: 1.05,
        y: 3.62,
        w: 10.6,
        h: 0.85,
        fontFace: FONT_BODY,
        fontSize: 14,
        color: TEXT_MUTED,
        lineSpacingMultiple: 1.3,
      }
    );

    // Bottom 4-pillar tech summary cards
    const pillars = [
      { label: 'AI AGENTS', val: 'Bull · Bear · Judge', col: EMERALD },
      { label: 'RAG PIPELINE', val: 'SEC 10-K/10-Q + Embeddings', col: SKY },
      { label: 'FINANCIAL DATA', val: 'Yahoo Finance + XBRL GAAP', col: AMBER },
      { label: 'DELIVERY', val: 'Express SSE + React + PDF', col: TEXT_SECONDARY },
    ];

    pillars.forEach((p, idx) => {
      const cx = 1.05 + idx * 2.88;
      addCard(s, cx, 4.9, 2.7, 0.95, BORDER, SURFACE);
      s.addText(p.label, {
        x: cx + 0.18,
        y: 5.05,
        w: 2.34,
        h: 0.22,
        fontFace: FONT_MONO,
        fontSize: 9.5,
        bold: true,
        color: p.col,
      });
      s.addText(p.val, {
        x: cx + 0.18,
        y: 5.34,
        w: 2.34,
        h: 0.35,
        fontFace: FONT_BODY,
        fontSize: 12,
        bold: true,
        color: TEXT_PRIMARY,
      });
    });

    s.addText('Interview Prep Deck · Architecture, Trade-Offs & Q&A', {
      x: 1.05,
      y: 6.75,
      w: 10,
      h: 0.3,
      fontFace: FONT_MONO,
      fontSize: 10,
      color: TEXT_MUTED,
    });
  }

  // =========================================================================
  // SLIDE 2: PROBLEM STATEMENT & ELEVATOR PITCH
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, '01 · Motivation & Elevator Pitch', 'Why Build an Adversarial Multi-Agent Debate Platform?', 2, EMERALD);

    // Left: Limitations of Single-Prompt LLM Analysis
    addCard(s, 0.6, 1.45, 5.9, 5.25, '3F1D24', SURFACE);
    s.addText('The Problem with Standard AI Stock Tools', {
      x: 0.85,
      y: 1.65,
      w: 5.4,
      h: 0.35,
      fontFace: FONT_HEAD,
      fontSize: 16,
      bold: true,
      color: CRIMSON,
    });

    const problems = [
      ['Single-Perspective Bias', 'A single LLM prompt tends to hedge vaguely or suffer from sycophancy rather than stress-testing both sides.'],
      ['Hallucinated Numbers', 'General models invent P/E ratios, revenue figures, or fake SEC citations when ungrounded in primary filings.'],
      ['Stale Market Cutoffs', 'Static model weights lack current stock prices, recent 10-Q disclosures, and latest quarterly earnings.'],
      ['Black-Box Conclusions', 'Users get a generic paragraph with no transparent reasoning trail, rebuttal logic, or verifiable sources.'],
    ];

    problems.forEach(([head, body], i) => {
      const py = 2.2 + i * 1.05;
      s.addText(`•  ${head}`, {
        x: 0.85,
        y: py,
        w: 5.4,
        h: 0.28,
        fontFace: FONT_HEAD,
        fontSize: 13,
        bold: true,
        color: TEXT_PRIMARY,
      });
      s.addText(body, {
        x: 1.05,
        y: py + 0.3,
        w: 5.2,
        h: 0.62,
        fontFace: FONT_BODY,
        fontSize: 11.5,
        color: TEXT_SECONDARY,
        lineSpacingMultiple: 1.25,
      });
    });

    // Right: BullBearAI Approach
    addCard(s, 6.83, 1.45, 5.9, 5.25, '144332', SURFACE);
    s.addText('The BullBearAI Solution', {
      x: 7.08,
      y: 1.65,
      w: 5.4,
      h: 0.35,
      fontFace: FONT_HEAD,
      fontSize: 16,
      bold: true,
      color: EMERALD,
    });

    const solutions = [
      ['3 Independent AI Personas', 'Bull Agent (growth), Bear Agent (risks), and AI Judge (impartial rubric scorer) run as isolated analytical calls.'],
      ['Live SEC EDGAR + Yahoo Data', 'Fetches real OHLCV history, audited XBRL GAAP numbers, and live 10-K/10-Q HTML documents on demand.'],
      ['Vector RAG Grounding', 'Chunks filings, embeds with gemini-embedding-2, and passes ranked passages with exact sec.gov URLs to every agent.'],
      ['Structured 2-Round Debate', 'Agents challenge each other chronologically over SSE streaming and export a complete institutional PDF report.'],
    ];

    solutions.forEach(([head, body], i) => {
      const py = 2.2 + i * 1.05;
      s.addText(`•  ${head}`, {
        x: 7.08,
        y: py,
        w: 5.4,
        h: 0.28,
        fontFace: FONT_HEAD,
        fontSize: 13,
        bold: true,
        color: TEXT_PRIMARY,
      });
      s.addText(body, {
        x: 7.28,
        y: py + 0.3,
        w: 5.2,
        h: 0.62,
        fontFace: FONT_BODY,
        fontSize: 11.5,
        color: TEXT_SECONDARY,
        lineSpacingMultiple: 1.25,
      });
    });
  }

  // =========================================================================
  // SLIDE 3: SYSTEM ARCHITECTURE
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, '02 · System Architecture', 'Full-Stack End-to-End Architecture', 3, SKY);

    const layers = [
      {
        title: '1. CLIENT WORKSTATION (React 19 + Vite + Tailwind v4)',
        color: SKY,
        y: 1.42,
        items: [
          'Stock Overview: Ticker validation, 8-metric grid, SVG crosshair price chart & XBRL bar chart',
          'Debate Arena: Live SSE EventSource client rendering Bull/Bear dossiers & Round 1–2 turns progressively',
          'Final Verdict & Export: 6-criteria Judge matrix, SEC RAG inspector, and multi-page jsPDF report export',
        ],
      },
      {
        title: '2. EXPRESS API & STREAMING GATEWAY (server.ts)',
        color: TEXT_SECONDARY,
        y: 2.82,
        items: [
          'GET /api/stock/:ticker?range=1y  →  Returns normalized quotes, historical prices, XBRL trends & filing refs',
          'GET /api/debate/stream/:ticker   →  Streams 8 progress stages & partial agent outputs via Server-Sent Events',
          'GET /api/debate/:ticker          →  Serves 30-min cached DebateResult for instant repeat inspection',
        ],
      },
      {
        title: '3. REAL DATA & RAG PIPELINE (server/data/* & server/rag/*)',
        color: AMBER,
        y: 4.22,
        items: [
          'stockData.ts & secFilings.ts: Yahoo Finance v8 Chart + SEC EDGAR CIK map, Submissions & XBRL companyfacts',
          'documentProcessor.ts: Cheerio HTML sanitizer, section tagger (10-K/10-Q), overlapping narrative chunker',
          'retriever.ts: Batched gemini-embedding-2 vectorization, L2 normalization & cosine similarity top-K search',
        ],
      },
      {
        title: '4. MULTI-AGENT DEBATE ENGINE (server/agents/* & server/debate/*)',
        color: EMERALD,
        y: 5.62,
        items: [
          'Independent Bull & Bear Dossiers (parallel) → Round 1 (Open/Challenge/Rebuttal) → Round 2 (Final/Closing)',
          'judgeAgent.ts: Evaluates full transcript + RAG evidence using gemini-4-hydrogen & ThinkingLevel.MEDIUM',
          'Enforces strict JSON responseSchema (Type.OBJECT) + exponential backoff retry (server/geminiClient.ts)',
        ],
      },
    ];

    layers.forEach((layer) => {
      addCard(s, 0.6, layer.y, 12.13, 1.22, BORDER, SURFACE);
      s.addShape('rect', {
        x: 0.6,
        y: layer.y,
        w: 0.08,
        h: 1.22,
        fill: { color: layer.color },
      });
      s.addText(layer.title, {
        x: 0.85,
        y: layer.y + 0.1,
        w: 11.6,
        h: 0.25,
        fontFace: FONT_MONO,
        fontSize: 10.5,
        bold: true,
        color: layer.color,
      });
      s.addText(layer.items.map((item) => `•  ${item}`).join('\n'), {
        x: 0.85,
        y: layer.y + 0.37,
        w: 11.6,
        h: 0.78,
        fontFace: FONT_BODY,
        fontSize: 10.8,
        color: TEXT_SECONDARY,
        lineSpacingMultiple: 1.25,
      });
    });
  }

  // =========================================================================
  // SLIDE 4: FINANCIAL DATA & SEC EDGAR ENGINEERING
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, '03 · Financial Data Engineering', 'Live Market Quotes & SEC EDGAR XBRL Integration', 4, AMBER);

    // Left card: Market Quotes
    addCard(s, 0.6, 1.45, 5.9, 2.5, BORDER, SURFACE);
    s.addText('Yahoo Finance v8 Market Feed', {
      x: 0.85,
      y: 1.62,
      w: 5.4,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 15,
      bold: true,
      color: SKY,
    });
    s.addText(
      '• Strict ticker validation: /^[A-Z]{1,6}([.-][A-Z]{1,2})?$/\n' +
      '• Timeframes: 1M, 3M, 6M, 1Y (1d interval) and 5Y (1wk interval)\n' +
      '• Extracts OHLCV history, regularMarketPrice, 52W High/Low, and exact market timestamp\n' +
      '• Explicit delayed-data disclosure & retrieval date tracked in API payload',
      {
        x: 0.85,
        y: 2.0,
        w: 5.4,
        h: 1.75,
        fontFace: FONT_BODY,
        fontSize: 11.5,
        color: TEXT_SECONDARY,
        lineSpacingMultiple: 1.35,
      }
    );

    // Bottom Left card: SEC Submissions
    addCard(s, 0.6, 4.15, 5.9, 2.55, BORDER, SURFACE);
    s.addText('SEC EDGAR Submissions & Filings', {
      x: 0.85,
      y: 4.32,
      w: 5.4,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 15,
      bold: true,
      color: EMERALD,
    });
    s.addText(
      '• Maps ticker → 10-digit CIK via company_tickers.json (12h cache)\n' +
      '• Fetches data.sec.gov/submissions/CIK{cik}.json with compliant SEC User-Agent\n' +
      '• Identifies latest Form 10-K (annual) and Form 10-Q (quarterly) reports\n' +
      '• Constructs canonical sec.gov/Archives/edgar/data/... URLs for verifiable links',
      {
        x: 0.85,
        y: 4.7,
        w: 5.4,
        h: 1.8,
        fontFace: FONT_BODY,
        fontSize: 11.5,
        color: TEXT_SECONDARY,
        lineSpacingMultiple: 1.35,
      }
    );

    // Right card: XBRL Extraction & Derived Ratios
    addCard(s, 6.83, 1.45, 5.9, 5.25, BORDER, SURFACE);
    s.addText('XBRL GAAP Facts & Derived Metrics', {
      x: 7.08,
      y: 1.62,
      w: 5.4,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 15,
      bold: true,
      color: AMBER,
    });
    s.addText(
      'Parses data.sec.gov/api/xbrl/companyfacts/CIK{cik}.json directly instead of fragile HTML scraping for numbers:',
      {
        x: 7.08,
        y: 2.0,
        w: 5.4,
        h: 0.48,
        fontFace: FONT_BODY,
        fontSize: 11.5,
        color: TEXT_MUTED,
      }
    );

    const xbrlRows = [
      ['Multi-Tag Resolution', 'Handles taxonomy variations across companies (e.g., Revenues vs. RevenueFromContractWithCustomerExcludingAssessedTax)'],
      ['Duration Filtering', 'Separates standalone quarterly flows (70–110 days) from annual 10-K flows (320–390 days) to compute accurate TTM sums'],
      ['Instant Balance Items', 'Pulls latest Stockholders Equity, Short/Long-Term Debt, Cash, and Common Shares Outstanding'],
      ['Real Computed Ratios', 'Market Cap = Price × Shares · P/E = Price / TTM EPS · Margin = Net Income / Revenue · D/E = Debt / Equity'],
      ['Zero-Fabrication Rule', 'Unavailable fields stay null and render cleanly as "Unavailable" in UI and agent prompts'],
    ];

    xbrlRows.forEach(([k, v], i) => {
      const ry = 2.6 + i * 0.78;
      s.addText(k, {
        x: 7.08,
        y: ry,
        w: 5.4,
        h: 0.24,
        fontFace: FONT_MONO,
        fontSize: 10.5,
        bold: true,
        color: TEXT_PRIMARY,
      });
      s.addText(v, {
        x: 7.08,
        y: ry + 0.24,
        w: 5.4,
        h: 0.48,
        fontFace: FONT_BODY,
        fontSize: 10.5,
        color: TEXT_SECONDARY,
      });
    });
  }

  // =========================================================================
  // SLIDE 5: RAG PIPELINE OVER SEC FILINGS
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, '04 · Retrieval-Augmented Generation', 'Lightweight Vector RAG Pipeline on 10-K & 10-Q Filings', 5, SKY);

    const steps = [
      {
        num: '01',
        title: 'Ingest & Clean',
        detail: 'Downloads latest 10-K & 10-Q HTML (capped 1.8MB/doc). Uses Cheerio to strip scripts, styles, and hidden ix:hidden XBRL tags while preserving block spacing.',
        col: SKY,
      },
      {
        num: '02',
        title: 'Section-Aware Chunking',
        detail: 'Splits text into ~1,050-char chunks (150-char overlap) respecting sentence boundaries and tagging Item 1A Risk Factors, Item 7 MD&A, Liquidity, and Segments.',
        col: EMERALD,
      },
      {
        num: '03',
        title: 'Narrative Signal Filter',
        detail: 'Filters out numeric-only boilerplate tables (alpha ratio < 58%) and scores chunks on financial keywords to retain the top ~38 high-signal narrative passages.',
        col: AMBER,
      },
      {
        num: '04',
        title: 'Embed & Vector Search',
        detail: 'Batches chunks through gemini-embedding-2, L2-normalizes vectors, caches per ticker (30m TTL), and ranks top-12 passages via cosine similarity.',
        col: SKY,
      },
    ];

    steps.forEach((st, i) => {
      const cx = 0.6 + i * 3.08;
      addCard(s, cx, 1.48, 2.9, 2.75, BORDER, SURFACE);
      s.addText(st.num, {
        x: cx + 0.2,
        y: 1.65,
        w: 2.5,
        h: 0.3,
        fontFace: FONT_MONO,
        fontSize: 16,
        bold: true,
        color: st.col,
      });
      s.addText(st.title, {
        x: cx + 0.2,
        y: 2.02,
        w: 2.5,
        h: 0.32,
        fontFace: FONT_HEAD,
        fontSize: 13.5,
        bold: true,
        color: TEXT_PRIMARY,
      });
      s.addText(st.detail, {
        x: cx + 0.2,
        y: 2.42,
        w: 2.5,
        h: 1.65,
        fontFace: FONT_BODY,
        fontSize: 10.5,
        color: TEXT_SECONDARY,
        lineSpacingMultiple: 1.25,
      });
    });

    // Bottom: Targeted Multi-Query Retrieval & Grounding Contract
    addCard(s, 0.6, 4.48, 12.13, 2.25, BORDER, SURFACE_ALT);
    s.addText('4 Targeted Semantic Queries Executed Per Debate', {
      x: 0.85,
      y: 4.65,
      w: 11.6,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 14,
      bold: true,
      color: TEXT_PRIMARY,
    });

    const queries = [
      ['Q1 · Growth & Competitive Moat', '"revenue growth drivers, segment expansion, competitive advantages, AI demand"'],
      ['Q2 · Profitability & Cash Flow', '"gross margin, operating income, net income, cash flow, capital allocation"'],
      ['Q3 · Risks & Regulation', '"risk factors, competition, customer concentration, regulatory, export, supply chain"'],
      ['Q4 · Debt & Cost Pressures', '"debt obligations, liquidity commitments, cost pressure, margin headwind"'],
    ];

    queries.forEach(([qName, qText], idx) => {
      const colX = idx % 2 === 0 ? 0.85 : 6.75;
      const rowY = idx < 2 ? 5.08 : 5.82;
      s.addText(qName, {
        x: colX,
        y: rowY,
        w: 5.5,
        h: 0.24,
        fontFace: FONT_MONO,
        fontSize: 10,
        bold: true,
        color: EMERALD,
      });
      s.addText(qText, {
        x: colX,
        y: rowY + 0.24,
        w: 5.5,
        h: 0.4,
        fontFace: FONT_BODY,
        fontSize: 10.5,
        color: TEXT_SECONDARY,
      });
    });
  }

  // =========================================================================
  // SLIDE 6: MULTI-AGENT DEBATE ENGINE
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, '05 · Multi-Agent Orchestration', 'Two-Round Adversarial Debate Workflow & Prompt Design', 6, EMERALD);

    // Left column: Bull vs Bear Agents
    addCard(s, 0.6, 1.45, 5.7, 2.45, '144332', SURFACE);
    s.addText('Bull Agent (bullAgent.ts)', {
      x: 0.85,
      y: 1.6,
      w: 5.2,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 14.5,
      bold: true,
      color: EMERALD,
    });
    s.addText(
      '• Independent positive research dossier executed in parallel with Bear\n' +
      '• Outputs: Investment thesis, 5 numbered arguments, supporting figures, SEC citations, growth opportunities\n' +
      '• Grounded strictly in Company Snapshot + [SOURCE N] RAG excerpts',
      {
        x: 0.85,
        y: 1.98,
        w: 5.2,
        h: 1.75,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: TEXT_SECONDARY,
        lineSpacingMultiple: 1.3,
      }
    );

    addCard(s, 0.6, 4.1, 5.7, 2.55, '4A1E24', SURFACE);
    s.addText('Bear Agent (bearAgent.ts)', {
      x: 0.85,
      y: 4.25,
      w: 5.2,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 14.5,
      bold: true,
      color: CRIMSON,
    });
    s.addText(
      '• Prompted for INDEPENDENT risk & valuation analysis (never passive contradiction)\n' +
      '• Examines leverage, margin sustainability, concentration, competition & regulation\n' +
      '• Outputs: Bearish thesis, 5 risk arguments, figures, SEC citations & downside triggers',
      {
        x: 0.85,
        y: 4.63,
        w: 5.2,
        h: 1.85,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: TEXT_SECONDARY,
        lineSpacingMultiple: 1.3,
      }
    );

    // Right column: Chronological 2-Round Timeline
    addCard(s, 6.6, 1.45, 6.13, 5.2, BORDER, SURFACE);
    s.addText('Chronological Debate Arena (debateEngine.ts)', {
      x: 6.85,
      y: 1.62,
      w: 5.6,
      h: 0.3,
      fontFace: FONT_HEAD,
      fontSize: 15,
      bold: true,
      color: TEXT_PRIMARY,
    });

    const turns = [
      ['Phase 0 · Parallel', 'Bull & Bear Initial Dossiers generated concurrently (Promise.all)', TEXT_MUTED],
      ['Round 1 · Turn 1', 'Bull Opening Thesis — presents core upside catalysts', EMERALD],
      ['Round 1 · Turn 2', 'Bear Challenge — directly attacks Bull thesis & valuation', CRIMSON],
      ['Round 1 · Turn 3', 'Bull Rebuttal — defends margins & secular growth against Bear', EMERALD],
      ['Round 2 · Turn 4', 'Bear Final Rebuttal — counters Bull defense with balance sheet risks', CRIMSON],
      ['Round 2 · Turns 5 & 6', 'Parallel Concluding Positions — final summary from both agents', SKY],
      ['Reliability Layer', 'Strict responseSchema JSON + ThinkingLevel.LOW + exponential backoff', AMBER],
    ];

    turns.forEach(([stage, desc, col], idx) => {
      const ty = 2.08 + idx * 0.64;
      s.addText(stage, {
        x: 6.85,
        y: ty,
        w: 1.9,
        h: 0.25,
        fontFace: FONT_MONO,
        fontSize: 9.5,
        bold: true,
        color: col,
      });
      s.addText(desc, {
        x: 8.8,
        y: ty,
        w: 3.7,
        h: 0.45,
        fontFace: FONT_BODY,
        fontSize: 10.5,
        color: TEXT_SECONDARY,
      });
    });
  }

  // =========================================================================
  // SLIDE 7: AI JUDGE EVALUATION FRAMEWORK
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, '06 · Impartial Evaluation', 'AI Judge Rubric & Structured Verdict Generation', 7, AMBER);

    addCard(s, 0.6, 1.45, 7.1, 5.25, BORDER, SURFACE);
    s.addText('6-Criterion Comparative Evaluation Matrix', {
      x: 0.85,
      y: 1.65,
      w: 6.6,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 15,
      bold: true,
      color: AMBER,
    });
    s.addText(
      'judgeAgent.ts uses ThinkingLevel.MEDIUM and receives the verified financial snapshot, SEC passages, both initial dossiers, and the full 6-turn debate transcript.',
      {
        x: 0.85,
        y: 2.02,
        w: 6.6,
        h: 0.55,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: TEXT_MUTED,
      }
    );

    const criteria = [
      ['1. Quality of Financial Evidence', 'Evaluates depth and relevance of SEC 10-K/10-Q & XBRL citations'],
      ['2. Strength of Core Arguments', 'Measures persuasiveness and materiality of key thesis drivers'],
      ['3. Logical Consistency', 'Checks internal coherence across initial dossier and rebuttals'],
      ['4. Accuracy of Supporting Figures', 'Verifies claims strictly match retrieved GAAP & market data'],
      ['5. Identification of Material Risks', 'Rewards surfacing real downside catalysts vs. hand-waving'],
      ['6. Quality of Counterarguments', 'Scores how directly each agent addressed opponent points'],
    ];

    criteria.forEach(([cTitle, cDesc], i) => {
      const cy = 2.7 + i * 0.64;
      s.addText(cTitle, {
        x: 0.85,
        y: cy,
        w: 3.1,
        h: 0.25,
        fontFace: FONT_HEAD,
        fontSize: 11,
        bold: true,
        color: TEXT_PRIMARY,
      });
      s.addText(cDesc, {
        x: 3.95,
        y: cy,
        w: 3.55,
        h: 0.45,
        fontFace: FONT_BODY,
        fontSize: 10,
        color: TEXT_SECONDARY,
      });
    });

    // Right: Judge Output Schema & Guardrails
    addCard(s, 7.95, 1.45, 4.78, 5.25, '4A3814', SURFACE);
    s.addText('Structured Judge Output', {
      x: 8.2,
      y: 1.65,
      w: 4.3,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 15,
      bold: true,
      color: TEXT_PRIMARY,
    });

    const outputs = [
      '• winningSide: "Bull" | "Bear" (stronger analytical case)',
      '• confidenceScore: Calibrated 1–100 score reflecting margin',
      '• overallOutlook: Neutral synthesis of risk/reward profile',
      '• strongestBullArgument & strongestBearArgument',
      '• keyFinancialRisks & growthOpportunities arrays',
      '• finalReasoning: Multi-paragraph analytical justification',
      '• disclaimer: Explicit non-recommendation safeguard (winning debate ≠ buy/sell advice)',
    ];

    s.addText(outputs.join('\n\n'), {
      x: 8.2,
      y: 2.15,
      w: 4.3,
      h: 4.3,
      fontFace: FONT_BODY,
      fontSize: 11,
      color: TEXT_SECONDARY,
      lineSpacingMultiple: 1.2,
    });
  }

  // =========================================================================
  // SLIDE 8: FRONTEND UX, STREAMING & VISUALIZATION
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, '07 · Frontend & Real-Time UX', 'Dark Financial Terminal, SSE Streaming & PDF Reporting', 8, SKY);

    const cards = [
      {
        title: 'SSE Progressive Streaming',
        col: EMERALD,
        body:
          '• Multi-agent RAG + 2-round debate takes ~15–25s end-to-end\n' +
          '• Express streams DebateStreamEvent frames over text/event-stream\n' +
          '• Client EventSource updates progress bar (0–100%) and renders Bull/Bear briefs and Debate Arena turns live as they complete',
      },
      {
        title: 'Custom Interactive SVG Charts',
        col: SKY,
        body:
          '• Zero bloated chart deps or React 19 peer conflicts\n' +
          '• Historical Stock Price SVG: crosshair cursor, OHLCV readout, volume histogram, 1M–5Y switcher\n' +
          '• Fundamentals Bar Chart: Annual (10-K) vs. Quarterly (10-Q) Revenue & Net Income toggle',
      },
      {
        title: 'Institutional Terminal UI',
        col: AMBER,
        body:
          '• 60-30-10 dark slate palette (#090D14 / #111824) with emerald Bull & crimson Bear accents\n' +
          '• JetBrains Mono tabular-nums for vertical numeric alignment\n' +
          '• NVDA pre-loaded on launch; quick presets for AAPL, MSFT, TSLA, AMZN + arbitrary ticker search',
      },
      {
        title: 'Multi-Page PDF Export',
        col: TEXT_PRIMARY,
        body:
          '• Client-side report synthesis using jsPDF (pdfReport.ts)\n' +
          '• Exports financial metrics, Judge verdict & confidence score, all Bull/Bear arguments, full 2-round transcript, SEC links, and disclaimer\n' +
          '• Instant offline download with zero extra server load',
      },
    ];

    cards.forEach((c, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = 0.6 + col * 6.2;
      const cy = 1.45 + row * 2.72;
      addCard(s, cx, cy, 5.93, 2.5, BORDER, SURFACE);
      s.addText(c.title, {
        x: cx + 0.25,
        y: cy + 0.2,
        w: 5.4,
        h: 0.3,
        fontFace: FONT_HEAD,
        fontSize: 15,
        bold: true,
        color: c.col,
      });
      s.addText(c.body, {
        x: cx + 0.25,
        y: cy + 0.6,
        w: 5.4,
        h: 1.75,
        fontFace: FONT_BODY,
        fontSize: 11.2,
        color: TEXT_SECONDARY,
        lineSpacingMultiple: 1.32,
      });
    });
  }

  // =========================================================================
  // SLIDE 9: ENGINEERING TRADE-OFFS & DESIGN DECISIONS
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, '08 · Architecture Trade-Offs', 'Key Engineering Decisions to Highlight in Interviews', 9, EMERALD);

    const tradeoffs = [
      [
        'In-Memory Cosine Vector Index vs. External Vector DB',
        'Chosen: Per-ticker in-memory L2-normalized vector index (~38 chunks, 30m TTL cache).',
        'Why: Sub-millisecond dot-product search with zero external DB latency/ops overhead. Easy migration path to pgvector/FAISS service for persistent multi-user corpora.',
      ],
      [
        'SEC XBRL JSON API vs. HTML Table Scraping / Paid APIs',
        'Chosen: Official data.sec.gov/api/xbrl/companyfacts JSON + Yahoo Finance v8 Chart.',
        'Why: Free, auditable, structured GAAP numbers without brittle scraper breakage. Paired with multi-tag fallback arrays to handle company-specific taxonomy names.',
      ],
      [
        'Strict JSON responseSchema vs. Free-Form Text Parsing',
        'Chosen: @google/genai Type.OBJECT schemas on every agent and debate turn.',
        'Why: Eliminates markdown parsing failures, guarantees structured 5-argument dossiers & 6-criteria scorecards, and enables deterministic UI & PDF generation.',
      ],
      [
        'SSE Streaming + Parallel Execution vs. Sequential Blocking REST',
        'Chosen: Parallel Bull/Bear calls + SSE progress stream + ThinkingLevel.LOW for turns.',
        'Why: Cuts wall-clock latency significantly (~40% faster than pure sequential) and prevents HTTP timeouts while keeping users engaged.',
      ],
    ];

    tradeoffs.forEach(([title, choice, rationale], i) => {
      const ty = 1.45 + i * 1.34;
      addCard(s, 0.6, ty, 12.13, 1.2, BORDER, SURFACE);
      s.addText(title, {
        x: 0.85,
        y: ty + 0.12,
        w: 11.6,
        h: 0.26,
        fontFace: FONT_HEAD,
        fontSize: 13.5,
        bold: true,
        color: SKY,
      });
      s.addText(`${choice}\n${rationale}`, {
        x: 0.85,
        y: ty + 0.42,
        w: 11.6,
        h: 0.7,
        fontFace: FONT_BODY,
        fontSize: 10.8,
        color: TEXT_SECONDARY,
        lineSpacingMultiple: 1.25,
      });
    });
  }

  // =========================================================================
  // SLIDE 10: SECURITY, RELIABILITY & SCALABILITY
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, '09 · Production Readiness', 'Security, Resilience & Scaling Roadmap', 10, CRIMSON);

    addCard(s, 0.6, 1.45, 5.9, 5.25, BORDER, SURFACE);
    s.addText('Security & Reliability Safeguards', {
      x: 0.85,
      y: 1.65,
      w: 5.4,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 15.5,
      bold: true,
      color: EMERALD,
    });

    const secPoints = [
      ['Server-Only API Credentials', 'GEMINI_API_KEY lives strictly in server process.env; zero keys or key UI exposed to browser bundles.'],
      ['Strict Input & URL Discipline', 'Ticker symbols validated on client & server via regex; outbound fetches restricted to fixed Yahoo & SEC EDGAR hosts (no arbitrary SSRF).'],
      ['Safe Rendering & No Fabrication', 'React safe text bindings prevent XSS; Promise.allSettled tolerates partial feed outages; missing metrics stay null.'],
      ['Multi-Tier Caching & Backoff', '5m quote cache, 30m XBRL/RAG/debate cache, 12h SEC CIK map, and exponential backoff on 429/5xx upstream errors.'],
    ];

    secPoints.forEach(([head, desc], i) => {
      const py = 2.18 + i * 1.08;
      s.addText(`•  ${head}`, {
        x: 0.85,
        y: py,
        w: 5.4,
        h: 0.25,
        fontFace: FONT_HEAD,
        fontSize: 12.5,
        bold: true,
        color: TEXT_PRIMARY,
      });
      s.addText(desc, {
        x: 1.05,
        y: py + 0.28,
        w: 5.2,
        h: 0.68,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: TEXT_SECONDARY,
        lineSpacingMultiple: 1.25,
      });
    });

    addCard(s, 6.83, 1.45, 5.9, 5.25, BORDER, SURFACE);
    s.addText('How to Scale Beyond Single-Node (Interview Follow-Up)', {
      x: 7.08,
      y: 1.65,
      w: 5.4,
      h: 0.32,
      fontFace: FONT_HEAD,
      fontSize: 15.5,
      bold: true,
      color: AMBER,
    });

    const scalePoints = [
      ['Distributed Cache & Persistence', 'Replace in-memory Maps with Redis (quotes/SSE state) and PostgreSQL + pgvector for durable SEC filing embeddings & historical debate archives.'],
      ['Async Job Queue for Debates', 'Decouple long-running agent orchestration onto BullMQ/Cloud Tasks workers with Redis Pub/Sub driving SSE across horizontal Express replicas.'],
      ['Pre-Indexed S&P 500 Ingestion', 'Run scheduled SEC EDGAR watcher cron jobs as new 10-K/10-Q/8-K filings drop so RAG queries hit warm embeddings immediately.'],
      ['Automated Evaluation & Guardrails', 'Add deterministic post-generation numeric verification checks asserting cited figures match XBRL values within tolerance.'],
    ];

    scalePoints.forEach(([head, desc], i) => {
      const py = 2.18 + i * 1.08;
      s.addText(`•  ${head}`, {
        x: 7.08,
        y: py,
        w: 5.4,
        h: 0.25,
        fontFace: FONT_HEAD,
        fontSize: 12.5,
        bold: true,
        color: TEXT_PRIMARY,
      });
      s.addText(desc, {
        x: 7.28,
        y: py + 0.28,
        w: 5.2,
        h: 0.68,
        fontFace: FONT_BODY,
        fontSize: 11,
        color: TEXT_SECONDARY,
        lineSpacingMultiple: 1.25,
      });
    });
  }

  // =========================================================================
  // SLIDE 11: INTERVIEW Q&A CHEATSHEET
  // =========================================================================
  {
    const s = pptx.addSlide();
    addSlideHeader(s, '10 · Interview Q&A Prep', 'Likely Interview Questions & High-Signal Answers', 11, AMBER);

    const qas = [
      [
        'Q1: How do you prevent the AI agents from hallucinating financial numbers or SEC citations?',
        'We inject a pre-computed Company Snapshot from SEC XBRL and Yahoo Finance directly into system prompts, explicitly mark missing fields as "Unavailable", and pass RAG passages tagged with exact Form, filingDate, and sec.gov URLs. Every schema field enforces citation provenance.',
      ],
      [
        'Q2: Why use three separate agents and two debate rounds instead of one structured prompt?',
        'Single prompts suffer from averaging/hedging bias. Isolating Bull and Bear with adversarial system instructions forces deep evidence mining on both sides, while Round 1–2 cross-examination exposes weak assumptions before the impartial AI Judge scores them on a 6-criterion rubric.',
      ],
      [
        'Q3: How did you handle latency across SEC HTML parsing, embeddings, and 8+ LLM calls?',
        'We cap filing downloads, score & filter chunks to top ~38 high-signal narrative passages, batch embeddings, parallelize Bull & Bear initial dossiers and closing statements, use ThinkingLevel.LOW for debate turns, cache results per ticker, and stream live progress via SSE.',
      ],
      [
        'Q4: What was the trickiest data engineering challenge with SEC EDGAR XBRL?',
        'Different companies report under different us-gaap revenue/debt tags and mix YTD cumulative flows with standalone quarterly flows in 10-Q filings. We solved this with tag-priority arrays and duration filtering (70–110 days for quarters, 320–390 days for annual 10-K) to compute accurate TTM metrics.',
      ],
    ];

    qas.forEach(([q, a], i) => {
      const qy = 1.42 + i * 1.35;
      addCard(s, 0.6, qy, 12.13, 1.22, BORDER, SURFACE);
      s.addText(q, {
        x: 0.85,
        y: qy + 0.1,
        w: 11.6,
        h: 0.28,
        fontFace: FONT_HEAD,
        fontSize: 12,
        bold: true,
        color: EMERALD,
      });
      s.addText(a, {
        x: 0.85,
        y: qy + 0.4,
        w: 11.6,
        h: 0.74,
        fontFace: FONT_BODY,
        fontSize: 10.6,
        color: TEXT_SECONDARY,
        lineSpacingMultiple: 1.25,
      });
    });
  }

  const rootOut = path.resolve(process.cwd(), 'BullBearAI_Interview_Prep.pptx');
  const publicDir = path.resolve(process.cwd(), 'public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }
  const publicOut = path.join(publicDir, 'BullBearAI_Interview_Prep.pptx');

  await pptx.writeFile({ fileName: rootOut });
  fs.copyFileSync(rootOut, publicOut);
  console.log('Generated PPTX at:', rootOut);
  console.log('Copied PPTX to public:', publicOut);
}

generatePresentation().catch((err) => {
  console.error('Failed to generate PPTX:', err);
  process.exit(1);
});
