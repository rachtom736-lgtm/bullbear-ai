export interface PricePoint {
  date: string;
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface FinancialPeriod {
  periodLabel: string;
  fiscalYear: number;
  fiscalPeriod: string; // 'FY', 'Q1', 'Q2', 'Q3', 'Q4'
  endDate: string;
  revenue: number | null;
  netIncome: number | null;
  epsDiluted: number | null;
  form: string;
}

export interface SecFilingRef {
  form: '10-K' | '10-Q';
  filingDate: string;
  reportDate: string;
  accessionNumber: string;
  primaryDocument: string;
  url: string;
  description: string;
}

export interface StockOverviewData {
  ticker: string;
  companyName: string;
  cik: string | null;
  sector: string | null;
  exchange: string | null;
  currency: string;
  latestPrice: number | null;
  previousClose: number | null;
  priceChange: number | null;
  priceChangePercent: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  marketTimestamp: string | null;
  retrievedAt: string;
  dataDelayNotice: string;
  range: string;
  priceHistory: PricePoint[];
  metrics: {
    marketCap: number | null;
    peRatio: number | null;
    revenueTTM: number | null;
    netIncomeTTM: number | null;
    profitMargin: number | null;
    debtToEquity: number | null;
    epsDilutedTTM: number | null;
    revenueGrowthYoY: number | null;
    cashAndEquivalents: number | null;
    totalDebt: number | null;
    stockholdersEquity: number | null;
  };
  annualTrends: FinancialPeriod[];
  quarterlyTrends: FinancialPeriod[];
  filings: SecFilingRef[];
  warnings: string[];
}

export interface RetrievedPassage {
  id: string;
  form: '10-K' | '10-Q';
  filingDate: string;
  filingUrl: string;
  sectionHint: string;
  excerpt: string;
  score: number;
  queryTag: string;
}

export interface BullArgumentItem {
  title: string;
  analysis: string;
  supportingFigure: string;
  secCitation: string;
}

export interface BullAnalysis {
  investmentThesis: string;
  arguments: BullArgumentItem[];
  supportingFinancialFigures: string[];
  secEvidence: {
    claim: string;
    sourceForm: string;
    filingDate: string;
    filingUrl: string;
  }[];
  growthOpportunities: string[];
}

export interface BearArgumentItem {
  title: string;
  analysis: string;
  supportingFigure: string;
  secCitation: string;
}

export interface BearAnalysis {
  bearishThesis: string;
  arguments: BearArgumentItem[];
  supportingFinancialFigures: string[];
  secEvidence: {
    claim: string;
    sourceForm: string;
    filingDate: string;
    filingUrl: string;
  }[];
  downsideRisks: string[];
}

export interface DebateTurn {
  id: string;
  round: 1 | 2;
  stageLabel: string;
  speaker: 'Bull' | 'Bear';
  headline: string;
  content: string;
  keyPoints: string[];
  citedSources: {
    label: string;
    url: string;
  }[];
}

export interface JudgeVerdict {
  winningSide: 'Bull' | 'Bear';
  confidenceScore: number;
  overallOutlook: string;
  strongestBullArgument: string;
  strongestBearArgument: string;
  keyFinancialRisks: string[];
  growthOpportunities: string[];
  criteriaComparison: {
    criterion: string;
    bullScore: number;
    bearScore: number;
    assessment: string;
  }[];
  finalReasoning: string;
  disclaimer: string;
}

export interface DebateResult {
  ticker: string;
  companyName: string;
  generatedAt: string;
  filingsUsed: SecFilingRef[];
  ragStats: {
    totalChunksIndexed: number;
    passagesRetrieved: number;
    embeddingModel: string;
    reasoningModel: string;
  };
  retrievedPassages: RetrievedPassage[];
  bull: BullAnalysis;
  bear: BearAnalysis;
  debateTranscript: DebateTurn[];
  verdict: JudgeVerdict;
}

export type DebateStreamStage =
  | 'validating'
  | 'fetching_filings'
  | 'building_rag'
  | 'analyzing_agents'
  | 'debate_round_1'
  | 'debate_round_2'
  | 'judging'
  | 'complete'
  | 'error';

export interface DebateStreamEvent {
  stage: DebateStreamStage;
  message: string;
  progress: number;
  partial?: Partial<DebateResult>;
  result?: DebateResult;
  error?: string;
}
