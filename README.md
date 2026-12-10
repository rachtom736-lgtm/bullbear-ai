# BullBearAI – AI-Driven Investment Debate Platform

BullBearAI is a full-stack investment research and multi-agent debate platform that retrieves live stock market quotes, audited SEC EDGAR 10-K/10-Q filings, and GAAP XBRL fundamentals to run an evidence-backed debate between three independent AI agents: **Bull Agent**, **Bear Agent**, and **AI Judge**.

## Architecture & Key Modules

- **Express + TypeScript Backend (`server.ts`, `server/`)**:
  - `server/data/stockData.ts`: Ticker validation, Yahoo Finance v8 historical OHLCV & latest quote retrieval, and SEC EDGAR XBRL GAAP financial extraction (Revenue, Net Income, Diluted EPS, P/E Ratio, Profit Margin, Debt-to-Equity, Market Cap, YoY Growth).
  - `server/data/secFilings.ts`: SEC EDGAR CIK resolution, 10-K/10-Q submissions indexing, and raw filing HTML retrieval with in-memory caching.
  - `server/rag/documentProcessor.ts`: Cheerio HTML sanitization, section detection (Item 1A Risk Factors, Item 7 MD&A, Liquidity, Segment Performance), and overlapping narrative chunking.
  - `server/rag/retriever.ts`: Vector embedding generation via `@google/genai` (`gemini-embedding-2`) and cosine-similarity retrieval with filing URLs and filing dates.
  - `server/agents/`: Independent **Bull Agent**, **Bear Agent**, and **AI Judge** powered by `gemini-4-hydrogen` with structured JSON schemas (`server/utils/prompts.ts`).
  - `server/debate/debateEngine.ts`: Two-round chronological debate engine with real-time Server-Sent Events (SSE) progress streaming.
- **React + Vite + Tailwind CSS Frontend (`src/`)**:
  - **Stock Overview**: Ticker search, quick presets (`NVDA`, `AAPL`, `MSFT`, `TSLA`, `AMZN`), interactive crosshair historical stock chart, SEC XBRL Revenue & Earnings trend chart, and 8-metric financial grid.
  - **AI Debate**: Live stage progress bar, Bull vs. Bear research dossiers, and chronological Round 1 & Round 2 Debate Arena.
  - **Final Verdict**: AI Judge decision, confidence score, 6-criterion Bull vs. Bear comparison table, key risks, growth opportunities, downloadable multi-page PDF report (`jspdf`), and investment disclaimer.
  - **SEC Sources**: Direct links to retrieved SEC 10-K/10-Q filings and top vector-retrieved passages.

## Setup & Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (`.env`):
   ```env
   GEMINI_API_KEY="your_gemini_api_key"
   APP_URL="http://localhost:3000"
   ```
3. Start the full-stack development server (port 3000):
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   npm start
   ```

## Disclaimer

Market quotes may be delayed and SEC filings reflect historical reports. AI debate verdicts are analytical evaluations for research and educational purposes only and do not constitute investment advice.
