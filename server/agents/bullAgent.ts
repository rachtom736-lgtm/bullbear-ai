import { ThinkingLevel } from '@google/genai';
import type {
  BullAnalysis,
  DebateTurn,
  RetrievedPassage,
  StockOverviewData,
} from '../../src/types/finance.ts';
import { getGeminiClient, REASONING_MODEL, withRetry } from '../geminiClient.ts';
import {
  buildFinancialContextBlock,
  buildRagEvidenceBlock,
  BULL_SCHEMA,
  BULL_SYSTEM_INSTRUCTION,
  DEBATE_SYSTEM_INSTRUCTION,
  DEBATE_TURN_SCHEMA,
} from '../utils/prompts.ts';

function parseJsonResponse<T>(raw: string | undefined, label: string): T {
  if (!raw || raw.trim() === '') {
    throw new Error(`${label} returned an empty response.`);
  }
  return JSON.parse(raw) as T;
}

export async function runBullInitialAnalysis(
  stock: StockOverviewData,
  passages: RetrievedPassage[]
): Promise<BullAnalysis> {
  const ai = getGeminiClient();
  const financialBlock = buildFinancialContextBlock(stock);
  const ragBlock = buildRagEvidenceBlock(passages);

  const prompt = `Analyze ${stock.companyName} (${stock.ticker}) from a BULLISH institutional equity research perspective.

${financialBlock}

RETRIEVED SEC FILING EVIDENCE (RAG):
${ragBlock}

Produce a complete bullish research dossier containing:
1. "investmentThesis": A cohesive 2-3 sentence positive investment thesis.
2. "arguments": Exactly 5 distinct strongest bullish arguments covering revenue/earnings growth, financial strength, competitive moat, business expansion, and market catalysts. Each argument must include concrete supporting figures and an exact SEC citation (Form + Filing Date, or "Market Data Only" if SEC text is unavailable).
3. "supportingFinancialFigures": 4-6 concise verified financial highlights (e.g., TTM revenue, profit margin, YoY growth, cash balance).
4. "secEvidence": 2-4 specific claims grounded directly in the retrieved SEC passages above, using ONLY the exact filingUrl and filingDate from the [SOURCE N] metadata.
5. "growthOpportunities": 3-4 forward-looking growth catalysts.`;

  const res = await withRetry(
    () =>
      ai.models.generateContent({
        model: REASONING_MODEL,
        contents: prompt,
        config: {
          systemInstruction: BULL_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: BULL_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
    'Bull Agent analysis'
  );

  const parsed = parseJsonResponse<BullAnalysis>(res.text, 'Bull Agent');
  parsed.arguments = (parsed.arguments || []).slice(0, 5);
  return parsed;
}

export async function runBullDebateTurn(params: {
  round: 1 | 2;
  stageLabel: string;
  stock: StockOverviewData;
  passages: RetrievedPassage[];
  bullBrief: BullAnalysis;
  opponentTurns: DebateTurn[];
  instruction: string;
}): Promise<DebateTurn> {
  const ai = getGeminiClient();
  const financialBlock = buildFinancialContextBlock(params.stock);
  const ragBlock = buildRagEvidenceBlock(params.passages);

  const opponentContext =
    params.opponentTurns.length > 0
      ? params.opponentTurns
          .map(
            (t) =>
              `[${t.speaker} - Round ${t.round} ${t.stageLabel}]: ${t.headline}\n${t.content}\nKey Points: ${t.keyPoints.join(
                '; '
              )}`
          )
          .join('\n\n')
      : 'None yet (this is the opening statement).';

  const prompt = `Stock: ${params.stock.companyName} (${params.stock.ticker})
Your Role: BULL AGENT
Round: ${params.round} — ${params.stageLabel}
Task: ${params.instruction}

YOUR PREPARED BULL THESIS:
${params.bullBrief.investmentThesis}
Top Arguments: ${params.bullBrief.arguments.map((a) => a.title).join(' | ')}

OPPONENT STATEMENTS TO ADDRESS:
${opponentContext}

VERIFIED FINANCIAL DATA:
${financialBlock}

SEC FILING PASSAGES (use exact URLs if citing):
${ragBlock}

Keep "content" concise, sharp, and analytical (2 paragraphs, ~120-160 words). Include 3 crisp "keyPoints" and any "citedSources" using exact URLs from the SEC passages above.`;

  const res = await withRetry(
    () =>
      ai.models.generateContent({
        model: REASONING_MODEL,
        contents: prompt,
        config: {
          systemInstruction: `${BULL_SYSTEM_INSTRUCTION}\n\n${DEBATE_SYSTEM_INSTRUCTION}`,
          responseMimeType: 'application/json',
          responseSchema: DEBATE_TURN_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
    `Bull Debate Turn (${params.stageLabel})`
  );

  const parsed = parseJsonResponse<Omit<DebateTurn, 'id' | 'round' | 'stageLabel' | 'speaker'>>(
    res.text,
    'Bull Debate Turn'
  );

  return {
    id: `bull-r${params.round}-${params.stageLabel.toLowerCase().replace(/\s+/g, '-')}`,
    round: params.round,
    stageLabel: params.stageLabel,
    speaker: 'Bull',
    headline: parsed.headline,
    content: parsed.content,
    keyPoints: (parsed.keyPoints || []).slice(0, 4),
    citedSources: parsed.citedSources || [],
  };
}
