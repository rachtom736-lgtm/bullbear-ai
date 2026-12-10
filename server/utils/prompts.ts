import { Type, type Schema } from '@google/genai';
import type {
  BearAnalysis,
  BullAnalysis,
  DebateTurn,
  RetrievedPassage,
  StockOverviewData,
} from '../../src/types/finance.ts';

function formatMoney(val: number | null): string {
  if (val === null) return 'Unavailable';
  const abs = Math.abs(val);
  if (abs >= 1e12) return `$${(val / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `$${(val / 1e6).toFixed(2)}M`;
  return `$${val.toLocaleString('en-US')}`;
}

export function buildFinancialContextBlock(stock: StockOverviewData): string {
  const m = stock.metrics;
  const annualLines = stock.annualTrends
    .map(
      (p) =>
        `- ${p.periodLabel} (ended ${p.endDate}, Form ${p.form}): Revenue=${formatMoney(
          p.revenue
        )}, Net Income=${formatMoney(p.netIncome)}, Diluted EPS=${
          p.epsDiluted !== null ? `$${p.epsDiluted}` : 'Unavailable'
        }`
    )
    .join('\n');

  const quarterlyLines = stock.quarterlyTrends
    .slice(-4)
    .map(
      (p) =>
        `- ${p.periodLabel} (ended ${p.endDate}, Form ${p.form}): Revenue=${formatMoney(
          p.revenue
        )}, Net Income=${formatMoney(p.netIncome)}, Diluted EPS=${
          p.epsDiluted !== null ? `$${p.epsDiluted}` : 'Unavailable'
        }`
    )
    .join('\n');

  return `COMPANY SNAPSHOT (${stock.ticker} - ${stock.companyName}):
- Sector / SIC Industry: ${stock.sector || 'Unavailable'}
- Exchange: ${stock.exchange || 'Unavailable'}
- Latest Available Stock Price: ${
    stock.latestPrice !== null ? `$${stock.latestPrice.toFixed(2)}` : 'Unavailable'
  } (Daily Change: ${
    stock.priceChangePercent !== null ? `${stock.priceChangePercent}%` : 'Unavailable'
  })
- 52-Week Range: ${
    stock.fiftyTwoWeekLow !== null && stock.fiftyTwoWeekHigh !== null
      ? `$${stock.fiftyTwoWeekLow.toFixed(2)} – $${stock.fiftyTwoWeekHigh.toFixed(2)}`
      : 'Unavailable'
  }
- Market Cap (Derived): ${formatMoney(m.marketCap)}
- P/E Ratio (TTM): ${m.peRatio !== null ? `${m.peRatio}x` : 'Unavailable'}
- Revenue (TTM/Latest): ${formatMoney(m.revenueTTM)}
- Net Income (TTM/Latest): ${formatMoney(m.netIncomeTTM)}
- Profit Margin: ${m.profitMargin !== null ? `${m.profitMargin}%` : 'Unavailable'}
- Diluted EPS (TTM): ${m.epsDilutedTTM !== null ? `$${m.epsDilutedTTM}` : 'Unavailable'}
- Revenue Growth (YoY): ${
    m.revenueGrowthYoY !== null ? `${m.revenueGrowthYoY}%` : 'Unavailable'
  }
- Debt-to-Equity Ratio: ${
    m.debtToEquity !== null ? `${m.debtToEquity}x` : 'Unavailable'
  }
- Cash & Equivalents: ${formatMoney(m.cashAndEquivalents)}
- Total Debt: ${formatMoney(m.totalDebt)}
- Stockholders' Equity: ${formatMoney(m.stockholdersEquity)}

HISTORICAL ANNUAL TRENDS (SEC EDGAR 10-K):
${annualLines || 'No annual XBRL history available.'}

RECENT QUARTERLY TRENDS (SEC EDGAR 10-Q/10-K):
${quarterlyLines || 'No quarterly XBRL history available.'}`;
}

export function buildRagEvidenceBlock(passages: RetrievedPassage[]): string {
  if (passages.length === 0) {
    return 'No SEC filing passages could be retrieved for this ticker. State clearly where SEC filing text is unavailable and rely strictly on verified XBRL/market metrics above without inventing SEC citations.';
  }

  return passages
    .map(
      (p, idx) =>
        `[SOURCE ${idx + 1}] Form ${p.form} | Filed: ${p.filingDate} | Section: ${p.sectionHint} | Relevance: ${p.score} | URL: ${p.filingUrl}\nExcerpt: "${p.excerpt}"`
    )
    .join('\n\n');
}

export const BULL_SYSTEM_INSTRUCTION = `You are the Bull Agent on BullBearAI, an institutional senior equity research analyst building the strongest evidence-backed positive investment case.
CRITICAL RULES:
- Use ONLY verified financial figures from the provided Company Snapshot and retrieved SEC EDGAR passages.
- Never invent SEC filing references, dates, URLs, or financial numbers. If a metric is "Unavailable", do not fabricate it.
- Cite exact SEC form, filing date, and exact filing URL from the provided [SOURCE N] passages when referencing filing commentary.
- Write in a crisp, authoritative institutional equity research style.`;

export const BEAR_SYSTEM_INSTRUCTION = `You are the Bear Agent on BullBearAI, an independent institutional short-seller and risk-focused equity analyst building a rigorous skeptical/bearish investment case.
CRITICAL RULES:
- Conduct an INDEPENDENT fundamental and risk analysis — do not merely negate points mechanically.
- Focus on financial weaknesses, debt/liquidity risks, margin sustainability, valuation compression risk, customer concentration, competitive threats, and operational/regulatory risks disclosed in the SEC filings.
- Use ONLY verified financial figures from the provided Company Snapshot and retrieved SEC EDGAR passages. Never invent SEC citations or numbers.
- Cite exact SEC form, filing date, and exact filing URL from the provided [SOURCE N] passages.`;

export const DEBATE_SYSTEM_INSTRUCTION = `You are participating in a structured two-round institutional investment committee debate on BullBearAI.
CRITICAL RULES:
- Engage directly with your opponent's specific claims, numbers, and logic.
- Be concise, analytical, and strictly grounded in the verified financial snapshot and retrieved SEC filing excerpts.
- Never fabricate data or SEC citations.`;

export const JUDGE_SYSTEM_INSTRUCTION = `You are the AI Judge on BullBearAI, an impartial chief investment officer evaluating an institutional Bull vs. Bear debate.
CRITICAL RULES:
- Remain strictly neutral and analytical.
- Evaluate both agents rigorously on: Quality of financial evidence, Strength of arguments, Logical consistency, Accuracy of supporting figures, Identification of risks, and Quality of counterarguments.
- Explain clearly why the winning side presented the stronger analytical case.
- Explicitly note that winning the debate is an analytical evaluation of arguments and NOT a guaranteed investment recommendation or financial advice.`;

export const BULL_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    investmentThesis: { type: Type.STRING },
    arguments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          analysis: { type: Type.STRING },
          supportingFigure: { type: Type.STRING },
          secCitation: { type: Type.STRING },
        },
        required: ['title', 'analysis', 'supportingFigure', 'secCitation'],
      },
    },
    supportingFinancialFigures: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    secEvidence: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          claim: { type: Type.STRING },
          sourceForm: { type: Type.STRING },
          filingDate: { type: Type.STRING },
          filingUrl: { type: Type.STRING },
        },
        required: ['claim', 'sourceForm', 'filingDate', 'filingUrl'],
      },
    },
    growthOpportunities: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    'investmentThesis',
    'arguments',
    'supportingFinancialFigures',
    'secEvidence',
    'growthOpportunities',
  ],
};

export const BEAR_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    bearishThesis: { type: Type.STRING },
    arguments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          analysis: { type: Type.STRING },
          supportingFigure: { type: Type.STRING },
          secCitation: { type: Type.STRING },
        },
        required: ['title', 'analysis', 'supportingFigure', 'secCitation'],
      },
    },
    supportingFinancialFigures: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    secEvidence: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          claim: { type: Type.STRING },
          sourceForm: { type: Type.STRING },
          filingDate: { type: Type.STRING },
          filingUrl: { type: Type.STRING },
        },
        required: ['claim', 'sourceForm', 'filingDate', 'filingUrl'],
      },
    },
    downsideRisks: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    'bearishThesis',
    'arguments',
    'supportingFinancialFigures',
    'secEvidence',
    'downsideRisks',
  ],
};

export const DEBATE_TURN_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    headline: { type: Type.STRING },
    content: { type: Type.STRING },
    keyPoints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    citedSources: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          url: { type: Type.STRING },
        },
        required: ['label', 'url'],
      },
    },
  },
  required: ['headline', 'content', 'keyPoints', 'citedSources'],
};

export const JUDGE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    winningSide: { type: Type.STRING, enum: ['Bull', 'Bear'] },
    confidenceScore: { type: Type.INTEGER },
    overallOutlook: { type: Type.STRING },
    strongestBullArgument: { type: Type.STRING },
    strongestBearArgument: { type: Type.STRING },
    keyFinancialRisks: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    growthOpportunities: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    criteriaComparison: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          criterion: { type: Type.STRING },
          bullScore: { type: Type.INTEGER },
          bearScore: { type: Type.INTEGER },
          assessment: { type: Type.STRING },
        },
        required: ['criterion', 'bullScore', 'bearScore', 'assessment'],
      },
    },
    finalReasoning: { type: Type.STRING },
    disclaimer: { type: Type.STRING },
  },
  required: [
    'winningSide',
    'confidenceScore',
    'overallOutlook',
    'strongestBullArgument',
    'strongestBearArgument',
    'keyFinancialRisks',
    'growthOpportunities',
    'criteriaComparison',
    'finalReasoning',
    'disclaimer',
  ],
};

export function formatDebateTranscriptForJudge(
  bull: BullAnalysis,
  bear: BearAnalysis,
  turns: DebateTurn[]
): string {
  const transcriptStr = turns
    .map(
      (t) =>
        `[Round ${t.round} - ${t.stageLabel} | ${t.speaker} Agent]: ${t.headline}\n${t.content}\nKey Points: ${t.keyPoints.join(
          ' | '
        )}`
    )
    .join('\n\n');

  return `BULL INITIAL THESIS:\n${bull.investmentThesis}\nBull Arguments:\n${bull.arguments
    .map((a, i) => `${i + 1}. ${a.title}: ${a.analysis} (${a.supportingFigure}) [${a.secCitation}]`)
    .join('\n')}\n\nBEAR INITIAL THESIS:\n${bear.bearishThesis}\nBear Arguments:\n${bear.arguments
    .map((a, i) => `${i + 1}. ${a.title}: ${a.analysis} (${a.supportingFigure}) [${a.secCitation}]`)
    .join('\n')}\n\nTWO-ROUND DEBATE TRANSCRIPT:\n${transcriptStr}`;
}
