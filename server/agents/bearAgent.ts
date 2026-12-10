import { ThinkingLevel } from '@google/genai';
import type {
  BearAnalysis,
  DebateTurn,
  RetrievedPassage,
  StockOverviewData,
} from '../../src/types/finance.ts';
import { getGeminiClient, REASONING_MODEL, withRetry } from '../geminiClient.ts';
import {
  BEAR_SCHEMA,
  BEAR_SYSTEM_INSTRUCTION,
  buildFinancialContextBlock,
  buildRagEvidenceBlock,
  DEBATE_SYSTEM_INSTRUCTION,
  DEBATE_TURN_SCHEMA,
} from '../utils/prompts.ts';

function parseJsonResponse<T>(raw: string | undefined, label: string): T {
  if (!raw || raw.trim() === '') {
    throw new Error(`${label} returned an empty response.`);
  }
  return JSON.parse(raw) as T;
}

export async function runBearInitialAnalysis(
  stock: StockOverviewData,
  passages: RetrievedPassage[]
): Promise<BearAnalysis> {
  const ai = getGeminiClient();
  const financialBlock = buildFinancialContextBlock(stock);
  const ragBlock = buildRagEvidenceBlock(passages);

  const prompt = `Independently analyze ${stock.companyName} (${stock.ticker}) from a BEARISH, risk-focused institutional research perspective.

${financialBlock}

RETRIEVED SEC FILING EVIDENCE (RAG):
${ragBlock}

Produce an independent bearish research dossier containing:
1. "bearishThesis": A cohesive 2-3 sentence skeptical thesis explaining valuation, concentration, financial, or competitive risks.
2. "arguments": Exactly 5 distinct strongest bearish arguments covering financial/liquidity weaknesses, overvaluation risk, margin/growth deceleration risks, competitive threats, and regulatory/operational vulnerabilities. Each argument must cite concrete verified figures and an exact SEC citation (Form + Filing Date, or "Market Data Only" if SEC text is unavailable).
3. "supportingFinancialFigures": 4-6 verified figures highlighting risk, leverage, valuation multiples, or decelerating dynamics.
4. "secEvidence": 2-4 specific risk disclosures grounded directly in the retrieved SEC passages above, using ONLY the exact filingUrl and filingDate from the [SOURCE N] metadata.
5. "downsideRisks": 3-4 concrete downside scenarios or risk triggers.`;

  const res = await withRetry(
    () =>
      ai.models.generateContent({
        model: REASONING_MODEL,
        contents: prompt,
        config: {
          systemInstruction: BEAR_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: BEAR_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
    'Bear Agent analysis'
  );

  const parsed = parseJsonResponse<BearAnalysis>(res.text, 'Bear Agent');
  parsed.arguments = (parsed.arguments || []).slice(0, 5);
  return parsed;
}

export async function runBearDebateTurn(params: {
  round: 1 | 2;
  stageLabel: string;
  stock: StockOverviewData;
  passages: RetrievedPassage[];
  bearBrief: BearAnalysis;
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
      : 'None yet.';

  const prompt = `Stock: ${params.stock.companyName} (${params.stock.ticker})
Your Role: BEAR AGENT
Round: ${params.round} — ${params.stageLabel}
Task: ${params.instruction}

YOUR INDEPENDENT BEAR THESIS:
${params.bearBrief.bearishThesis}
Top Arguments: ${params.bearBrief.arguments.map((a) => a.title).join(' | ')}

BULL STATEMENTS TO CHALLENGE:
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
          systemInstruction: `${BEAR_SYSTEM_INSTRUCTION}\n\n${DEBATE_SYSTEM_INSTRUCTION}`,
          responseMimeType: 'application/json',
          responseSchema: DEBATE_TURN_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      }),
    `Bear Debate Turn (${params.stageLabel})`
  );

  const parsed = parseJsonResponse<Omit<DebateTurn, 'id' | 'round' | 'stageLabel' | 'speaker'>>(
    res.text,
    'Bear Debate Turn'
  );

  return {
    id: `bear-r${params.round}-${params.stageLabel.toLowerCase().replace(/\s+/g, '-')}`,
    round: params.round,
    stageLabel: params.stageLabel,
    speaker: 'Bear',
    headline: parsed.headline,
    content: parsed.content,
    keyPoints: (parsed.keyPoints || []).slice(0, 4),
    citedSources: parsed.citedSources || [],
  };
}
