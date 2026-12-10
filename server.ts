import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getStockOverview, validateTicker } from './server/data/stockData.ts';
import { getCachedDebate, runFullInvestmentDebate } from './server/debate/debateEngine.ts';
import type { DebateStreamEvent } from './src/types/finance.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'BullBearAI',
      timestamp: new Date().toISOString(),
    });
  });

  // Serve Interview Prep PPTX with explicit MIME type & attachment header
  app.get('/api/interview-deck.pptx', (_req, res) => {
    const candidates = [
      path.resolve(__dirname, 'BullBearAI_Interview_Prep.pptx'),
      path.resolve(__dirname, 'public', 'BullBearAI_Interview_Prep.pptx'),
    ];
    const filePath = candidates.find((p) => fs.existsSync(p));
    if (!filePath) {
      res.status(404).json({ error: 'Interview presentation file not found.' });
      return;
    }
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="BullBearAI_Interview_Prep.pptx"'
    );
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(filePath);
  });

  // Real stock market + SEC EDGAR XBRL fundamental overview
  app.get('/api/stock/:ticker', async (req, res) => {
    try {
      const ticker = validateTicker(req.params.ticker || '');
      const range = typeof req.query.range === 'string' ? req.query.range : '1y';
      const data = await getStockOverview(ticker, range);
      res.json(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load stock data.';
      res.status(400).json({ error: message });
    }
  });

  // Retrieve cached debate if available
  app.get('/api/debate/:ticker', (req, res) => {
    try {
      const ticker = validateTicker(req.params.ticker || '');
      const cached = getCachedDebate(ticker);
      if (!cached) {
        res.status(404).json({ error: 'No cached debate found for this ticker.' });
        return;
      }
      res.json(cached);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Invalid ticker.';
      res.status(400).json({ error: message });
    }
  });

  // Streaming SSE endpoint for live multi-agent RAG + 2-round debate + Judge verdict
  app.get('/api/debate/stream/:ticker', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
    });

    const sendEvent = (event: DebateStreamEvent) => {
      if (clientClosed) return;
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    };

    try {
      const forceRefresh = req.query.force === 'true';
      await runFullInvestmentDebate(req.params.ticker || '', {
        forceRefresh,
        onProgress: sendEvent,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'An unexpected error occurred during the AI debate.';
      sendEvent({
        stage: 'error',
        message,
        progress: 0,
        error: message,
      });
    } finally {
      if (!clientClosed) {
        res.end();
      }
    }
  });

  // Mount Vite middleware in development, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BullBearAI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BullBearAI server:', err);
  process.exit(1);
});
