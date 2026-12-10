import type {
  DebateResult,
  DebateStreamEvent,
  DebateTurn,
  StockOverviewData,
} from '../../src/types/finance.ts';
import { runBearDebateTurn, runBearInitialAnalysis } from '../agents/bearAgent.ts';
import { runBullDebateTurn, runBullInitialAnalysis } from '../agents/bullAgent.ts';
import { runJudgeEvaluation } from '../agents/judgeAgent.ts';
import { getStockOverview, validateTicker } from '../data/stockData.ts';
import { EMBEDDING_MODEL, REASONING_MODEL } from '../geminiClient.ts';
import { retrieveEvidenceForDebate } from '../rag/retriever.ts';

interface CachedDebate {
  result: DebateResult;
  expiresAt: number;
}

const debateCache = new Map<string, CachedDebate>();

export function getCachedDebate(ticker: string): DebateResult | null {
  const key = ticker.toUpperCase();
  const cached = debateCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.result;
  }
  return null;
}

export async function runFullInvestmentDebate(
  rawTicker: string,
  options: {
    forceRefresh?: boolean;
    onProgress?: (event: DebateStreamEvent) => void;
  } = {}
): Promise<DebateResult> {
  const emit = options.onProgress || (() => {});

  emit({
    stage: 'validating',
    message: `Validating ticker symbol ${rawTicker.toUpperCase()}...`,
    progress: 5,
  });

  const ticker = validateTicker(rawTicker);

  if (!options.forceRefresh) {
    const cached = getCachedDebate(ticker);
    if (cached) {
      emit({
        stage: 'complete',
        message: 'Loaded cached AI debate analysis.',
        progress: 100,
        result: cached,
      });
      return cached;
    }
  }

  emit({
    stage: 'fetching_filings',
    message: `Retrieving market quotes, XBRL fundamentals, and SEC EDGAR 10-K/10-Q filings for ${ticker}...`,
    progress: 14,
  });

  const stock: StockOverviewData = await getStockOverview(ticker, '1y');

  emit({
    stage: 'building_rag',
    message: `Parsing SEC filings (${stock.filings.length} filings found) and generating vector embeddings...`,
    progress: 28,
  });

  const rag = await retrieveEvidenceForDebate(
    stock.ticker,
    stock.companyName,
    stock.filings
  );

  emit({
    stage: 'analyzing_agents',
    message: `Indexed ${rag.totalChunksIndexed} SEC filing chunks. Running independent Bull & Bear research agents...`,
    progress: 44,
    partial: {
      ticker: stock.ticker,
      companyName: stock.companyName,
      filingsUsed: rag.processedFilings.length > 0 ? rag.processedFilings : stock.filings,
      ragStats: {
        totalChunksIndexed: rag.totalChunksIndexed,
        passagesRetrieved: rag.passages.length,
        embeddingModel: EMBEDDING_MODEL,
        reasoningModel: REASONING_MODEL,
      },
      retrievedPassages: rag.passages,
    },
  });

  const [bull, bear] = await Promise.all([
    runBullInitialAnalysis(stock, rag.passages),
    runBearInitialAnalysis(stock, rag.passages),
  ]);

  const transcript: DebateTurn[] = [];

  emit({
    stage: 'debate_round_1',
    message: 'Round 1: Bull Agent presenting opening investment thesis...',
    progress: 58,
    partial: { bull, bear },
  });

  const turn1BullOpen = await runBullDebateTurn({
    round: 1,
    stageLabel: 'Opening Thesis',
    stock,
    passages: rag.passages,
    bullBrief: bull,
    opponentTurns: [],
    instruction:
      'Present your opening bullish investment thesis and strongest quantitative + SEC-backed growth catalysts.',
  });
  transcript.push(turn1BullOpen);

  emit({
    stage: 'debate_round_1',
    message: 'Round 1: Bear Agent challenging the investment thesis...',
    progress: 66,
    partial: { bull, bear, debateTranscript: [...transcript] },
  });

  const turn2BearChallenge = await runBearDebateTurn({
    round: 1,
    stageLabel: 'Bear Challenge',
    stock,
    passages: rag.passages,
    bearBrief: bear,
    opponentTurns: [turn1BullOpen],
    instruction:
      'Directly challenge the Bull opening thesis and introduce your sharpest valuation, risk, and SEC-disclosed vulnerabilities.',
  });
  transcript.push(turn2BearChallenge);

  emit({
    stage: 'debate_round_1',
    message: 'Round 1: Bull Agent responding to Bear challenges...',
    progress: 74,
    partial: { bull, bear, debateTranscript: [...transcript] },
  });

  const turn3BullResponse = await runBullDebateTurn({
    round: 1,
    stageLabel: 'Rebuttal to Bear',
    stock,
    passages: rag.passages,
    bullBrief: bull,
    opponentTurns: [turn2BearChallenge],
    instruction:
      'Respond directly to the Bear Agent’s strongest criticisms and defend why financial performance and secular catalysts outweigh those risks.',
  });
  transcript.push(turn3BullResponse);

  emit({
    stage: 'debate_round_2',
    message: 'Round 2: Bear Agent delivering final rebuttal...',
    progress: 82,
    partial: { bull, bear, debateTranscript: [...transcript] },
  });

  const turn4BearRebuttal = await runBearDebateTurn({
    round: 2,
    stageLabel: 'Final Rebuttal',
    stock,
    passages: rag.passages,
    bearBrief: bear,
    opponentTurns: [turn1BullOpen, turn3BullResponse],
    instruction:
      'Provide your Round 2 rebuttal dismantling Bull’s defense with balance sheet, margin sustainability, or competitive/valuation evidence.',
  });
  transcript.push(turn4BearRebuttal);

  emit({
    stage: 'debate_round_2',
    message: 'Round 2: Bull & Bear Agents submitting concluding positions...',
    progress: 89,
    partial: { bull, bear, debateTranscript: [...transcript] },
  });

  const [turn5BullClose, turn6BearClose] = await Promise.all([
    runBullDebateTurn({
      round: 2,
      stageLabel: 'Concluding Position',
      stock,
      passages: rag.passages,
      bullBrief: bull,
      opponentTurns: [turn2BearChallenge, turn4BearRebuttal],
      instruction:
        'Deliver a concise concluding bullish position summarizing why the upside case prevails over Bear’s objections.',
    }),
    runBearDebateTurn({
      round: 2,
      stageLabel: 'Concluding Position',
      stock,
      passages: rag.passages,
      bearBrief: bear,
      opponentTurns: [turn1BullOpen, turn3BullResponse],
      instruction:
        'Deliver a concise concluding bearish position summarizing why downside risks and valuation discipline prevail.',
    }),
  ]);
  transcript.push(turn5BullClose, turn6BearClose);

  emit({
    stage: 'judging',
    message: 'AI Judge independently evaluating evidence, logic, and counterarguments...',
    progress: 94,
    partial: { bull, bear, debateTranscript: [...transcript] },
  });

  const verdict = await runJudgeEvaluation({
    stock,
    passages: rag.passages,
    bull,
    bear,
    transcript,
  });

  const result: DebateResult = {
    ticker: stock.ticker,
    companyName: stock.companyName,
    generatedAt: new Date().toISOString(),
    filingsUsed: rag.processedFilings.length > 0 ? rag.processedFilings : stock.filings,
    ragStats: {
      totalChunksIndexed: rag.totalChunksIndexed,
      passagesRetrieved: rag.passages.length,
      embeddingModel: EMBEDDING_MODEL,
      reasoningModel: REASONING_MODEL,
    },
    retrievedPassages: rag.passages,
    bull,
    bear,
    debateTranscript: transcript,
    verdict,
  };

  debateCache.set(ticker, {
    result,
    expiresAt: Date.now() + 1000 * 60 * 30,
  });

  emit({
    stage: 'complete',
    message: 'Debate complete. Final AI Judge verdict ready.',
    progress: 100,
    result,
  });

  return result;
}
