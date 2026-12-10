import { ThinkingLevel } from '@google/genai';
import type {
  BearAnalysis,
  BullAnalysis,
  DebateTurn,
  JudgeVerdict,
  RetrievedPassage,
  StockOverviewData,
} from '../../src/types/finance.ts';
import { getGeminiClient, REASONING_MODEL, withRetry } from '../geminiClient.ts';
import {
  buildFinancialContextBlock,
  buildRagEvidenceBlock,
  formatDebateTranscriptForJudge,
  JUDGE_SCHEMA,
  JUDGE_SYSTEM_INSTRUCTION,
} from '../utils/prompts.ts';

export async function runJudgeEvaluation(params: {
  stock: StockOverviewData;
  passages: RetrievedPassage[];
  bull: BullAnalysis;
  bear: BearAnalysis;
  transcript: DebateTurn[];
}): Promise<JudgeVerdict> {
  const ai = getGeminiClient();
  const financialBlock = buildFinancialContextBlock(params.stock);
  const ragBlock = buildRagEvidenceBlock(params.passages);
  const debateSummary = formatDebateTranscriptForJudge(
    params.bull,
    params.bear,
    params.transcript
  );

  const prompt = `Evaluate the Bull vs. Bear investment debate for ${params.stock.companyName} (${params.stock.ticker}).

VERIFIED FINANCIAL SNAPSHOT:
${financialBlock}

RETRIEVED SEC FILINGS EVIDENCE:
${ragBlock}

FULL DEBATE RECORD:
${debateSummary}

Score both sides fairly across these 6 criteria (each out of 100) in "criteriaComparison":
1. Quality of Financial Evidence
2. Strength of Core Arguments
3. Logical Consistency
4. Accuracy of Supporting Figures
5. Identification of Material Risks
6. Quality of Counterarguments

Then determine:
- "winningSide": "Bull" or "Bear" (the agent that made the stronger, better-substantiated analytical case)
- "confidenceScore": integer 0-100 reflecting analytical margin of victory
- "overallOutlook": concise neutral synthesis of the company's investment profile
- "strongestBullArgument": the single most compelling bullish point with evidence
- "strongestBearArgument": the single most compelling bearish risk with evidence
- "keyFinancialRisks": 3-4 key financial/operational risks
- "growthOpportunities": 3-4 key growth catalysts
- "finalReasoning": 2-3 cohesive paragraphs explaining why one side prevailed and what investors must weigh
- "disclaimer": clear statement that this debate verdict is an analytical evaluation for educational/research purposes only and not personalized financial advice or a buy/sell recommendation.`;

  const res = await withRetry(
    () =>
      ai.models.generateContent({
        model: REASONING_MODEL,
        contents: prompt,
        config: {
          systemInstruction: JUDGE_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: JUDGE_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        },
      }),
    'AI Judge evaluation'
  );

  if (!res.text || res.text.trim() === '') {
    throw new Error('AI Judge returned an empty response.');
  }

  const parsed = JSON.parse(res.text) as JudgeVerdict;
  parsed.confidenceScore = Math.max(
    1,
    Math.min(100, Math.round(parsed.confidenceScore || 50))
  );
  return parsed;
}
