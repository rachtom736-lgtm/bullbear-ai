import type {
  FinancialPeriod,
  PricePoint,
  SecFilingRef,
  StockOverviewData,
} from '../../src/types/finance.ts';
import {
  extractLatestFilings,
  fetchSecCompanyFacts,
  fetchSecSubmissions,
  lookupCompanyByTicker,
} from './secFilings.ts';

const VALID_RANGES = new Set(['1mo', '3mo', '6mo', '1y', '5y']);

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const overviewCache = new Map<string, CacheEntry<StockOverviewData>>();

export function validateTicker(raw: string): string {
  const cleaned = raw.trim().toUpperCase();
  if (!/^[A-Z]{1,6}([.-][A-Z]{1,2})?$/.test(cleaned)) {
    throw new Error(
      `Invalid stock ticker "${raw}". Enter a valid US ticker symbol such as NVDA, AAPL, MSFT, TSLA, or AMZN.`
    );
  }
  return cleaned;
}

interface XbrlFactItem {
  start?: string;
  end: string;
  val: number;
  accn: string;
  fy?: number;
  fp?: string;
  form?: string;
  filed?: string;
  frame?: string;
}

function getDurationDays(item: XbrlFactItem): number | null {
  if (!item.start || !item.end) return null;
  const start = new Date(item.start).getTime();
  const end = new Date(item.end).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

function pickUsGaapItems(
  facts: any,
  tagCandidates: string[],
  unitPreference: string[] = ['USD', 'USD/shares', 'shares']
): XbrlFactItem[] {
  const gaap = facts?.facts?.['us-gaap'] || {};
  const dei = facts?.facts?.['dei'] || {};

  // Merge available points across candidate tags, preferring earlier tags on duplicate end dates
  const combined: XbrlFactItem[] = [];
  for (const tag of tagCandidates) {
    const node = gaap[tag] || dei[tag];
    if (!node?.units) continue;
    for (const unit of unitPreference) {
      if (Array.isArray(node.units[unit])) {
        combined.push(...node.units[unit]);
        break;
      }
    }
  }
  return combined;
}

function extractAnnualSeries(
  items: XbrlFactItem[],
  maxYears = 5
): Map<string, { val: number; fy: number; endDate: string; form: string }> {
  const byEnd = new Map<
    string,
    { val: number; fy: number; endDate: string; form: string; filed: string }
  >();

  for (const item of items) {
    if (item.form !== '10-K') continue;
    const days = getDurationDays(item);
    // Annual flow items cover ~330–380 days
    if (days === null || days < 320 || days > 390) continue;
    if (typeof item.val !== 'number' || !Number.isFinite(item.val)) continue;

    const existing = byEnd.get(item.end);
    const filed = item.filed || '';
    if (!existing || filed > existing.filed) {
      byEnd.set(item.end, {
        val: item.val,
        fy: item.fy || Number(item.end.slice(0, 4)),
        endDate: item.end,
        form: item.form,
        filed,
      });
    }
  }

  const sorted = Array.from(byEnd.values())
    .sort((a, b) => b.endDate.localeCompare(a.endDate))
    .slice(0, maxYears)
    .reverse();

  const out = new Map<string, { val: number; fy: number; endDate: string; form: string }>();
  for (const row of sorted) {
    out.set(row.endDate, {
      val: row.val,
      fy: row.fy,
      endDate: row.endDate,
      form: row.form,
    });
  }
  return out;
}

function extractQuarterlySeries(
  items: XbrlFactItem[],
  maxQuarters = 8
): Map<string, { val: number; fy: number; fp: string; endDate: string; form: string }> {
  const byEnd = new Map<
    string,
    { val: number; fy: number; fp: string; endDate: string; form: string; filed: string }
  >();

  for (const item of items) {
    if (item.form !== '10-Q' && item.form !== '10-K') continue;
    const days = getDurationDays(item);
    // Standalone quarterly flow items cover ~75–105 days
    if (days === null || days < 70 || days > 110) continue;
    if (typeof item.val !== 'number' || !Number.isFinite(item.val)) continue;

    const existing = byEnd.get(item.end);
    const filed = item.filed || '';
    if (!existing || filed > existing.filed) {
      byEnd.set(item.end, {
        val: item.val,
        fy: item.fy || Number(item.end.slice(0, 4)),
        fp: item.fp || 'Q',
        endDate: item.end,
        form: item.form,
        filed,
      });
    }
  }

  const sorted = Array.from(byEnd.values())
    .sort((a, b) => b.endDate.localeCompare(a.endDate))
    .slice(0, maxQuarters)
    .reverse();

  const out = new Map<
    string,
    { val: number; fy: number; fp: string; endDate: string; form: string }
  >();
  for (const row of sorted) {
    out.set(row.endDate, {
      val: row.val,
      fy: row.fy,
      fp: row.fp,
      endDate: row.endDate,
      form: row.form,
    });
  }
  return out;
}

function extractLatestInstant(facts: any, tagCandidates: string[], unitPref: string[]): number | null {
  const items = pickUsGaapItems(facts, tagCandidates, unitPref);
  const valid = items
    .filter(
      (x) =>
        (x.form === '10-K' || x.form === '10-Q') &&
        typeof x.val === 'number' &&
        Number.isFinite(x.val) &&
        !x.start
    )
    .sort((a, b) => {
      const endCmp = b.end.localeCompare(a.end);
      if (endCmp !== 0) return endCmp;
      return (b.filed || '').localeCompare(a.filed || '');
    });
  return valid.length > 0 ? valid[0].val : null;
}

async function fetchYahooChart(
  ticker: string,
  range: string
): Promise<{
  companyName: string | null;
  exchange: string | null;
  currency: string;
  latestPrice: number | null;
  previousClose: number | null;
  fiftyTwoWeekHigh: number | null;
  fiftyTwoWeekLow: number | null;
  marketTimestamp: string | null;
  history: PricePoint[];
}> {
  const interval = range === '5y' ? '1wk' : '1d';
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    ticker
  )}?range=${encodeURIComponent(range)}&interval=${interval}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; BullBearAI/1.0)',
      Accept: 'application/json',
    },
  });

  if (!res.ok) {
    throw new Error(`Market quote service returned HTTP ${res.status} for ${ticker}`);
  }

  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result) {
    throw new Error(`No market price data found for ticker "${ticker}".`);
  }

  const meta = result.meta || {};
  const timestamps: number[] = result.timestamp || [];
  const quote = result.indicators?.quote?.[0] || {};
  const opens: (number | null)[] = quote.open || [];
  const highs: (number | null)[] = quote.high || [];
  const lows: (number | null)[] = quote.low || [];
  const closes: (number | null)[] = quote.close || [];
  const volumes: (number | null)[] = quote.volume || [];

  const history: PricePoint[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const c = closes[i];
    if (c === null || c === undefined || !Number.isFinite(c)) continue;
    const tsMs = timestamps[i] * 1000;
    const dateStr = new Date(tsMs).toISOString().slice(0, 10);
    history.push({
      date: dateStr,
      timestamp: tsMs,
      open: Number((opens[i] ?? c).toFixed(2)),
      high: Number((highs[i] ?? c).toFixed(2)),
      low: Number((lows[i] ?? c).toFixed(2)),
      close: Number(c.toFixed(2)),
      volume: Math.round(volumes[i] ?? 0),
    });
  }

  const latestPrice =
    typeof meta.regularMarketPrice === 'number'
      ? meta.regularMarketPrice
      : history.length > 0
      ? history[history.length - 1].close
      : null;

  const previousClose =
    typeof meta.chartPreviousClose === 'number'
      ? meta.chartPreviousClose
      : typeof meta.previousClose === 'number'
      ? meta.previousClose
      : history.length > 1
      ? history[history.length - 2].close
      : null;

  return {
    companyName: meta.longName || meta.shortName || null,
    exchange: meta.fullExchangeName || meta.exchangeName || null,
    currency: meta.currency || 'USD',
    latestPrice,
    previousClose,
    fiftyTwoWeekHigh:
      typeof meta.fiftyTwoWeekHigh === 'number' ? meta.fiftyTwoWeekHigh : null,
    fiftyTwoWeekLow:
      typeof meta.fiftyTwoWeekLow === 'number' ? meta.fiftyTwoWeekLow : null,
    marketTimestamp:
      typeof meta.regularMarketTime === 'number'
        ? new Date(meta.regularMarketTime * 1000).toISOString()
        : null,
    history,
  };
}

export async function getStockOverview(
  rawTicker: string,
  rawRange = '1y'
): Promise<StockOverviewData> {
  const ticker = validateTicker(rawTicker);
  const range = VALID_RANGES.has(rawRange) ? rawRange : '1y';
  const cacheKey = `${ticker}:${range}`;
  const now = Date.now();
  const cached = overviewCache.get(cacheKey);
  if (cached && now < cached.expiresAt) {
    return cached.data;
  }

  const warnings: string[] = [];

  const [yahooResult, secLookupResult] = await Promise.allSettled([
    fetchYahooChart(ticker, range),
    lookupCompanyByTicker(ticker),
  ]);

  if (yahooResult.status === 'rejected' && secLookupResult.status === 'rejected') {
    throw new Error(
      `Unable to retrieve market data or SEC records for "${ticker}". Verify the ticker symbol.`
    );
  }

  const yahoo = yahooResult.status === 'fulfilled' ? yahooResult.value : null;
  if (yahooResult.status === 'rejected') {
    warnings.push(`Market quote retrieval unavailable: ${yahooResult.reason?.message}`);
  }

  const secCompany =
    secLookupResult.status === 'fulfilled' ? secLookupResult.value : null;
  if (secLookupResult.status === 'rejected') {
    warnings.push(`SEC EDGAR lookup unavailable: ${secLookupResult.reason?.message}`);
  }

  let sector: string | null = null;
  let filings: SecFilingRef[] = [];
  let annualTrends: FinancialPeriod[] = [];
  let quarterlyTrends: FinancialPeriod[] = [];
  let revenueTTM: number | null = null;
  let netIncomeTTM: number | null = null;
  let epsDilutedTTM: number | null = null;
  let profitMargin: number | null = null;
  let peRatio: number | null = null;
  let debtToEquity: number | null = null;
  let revenueGrowthYoY: number | null = null;
  let marketCap: number | null = null;
  let cashAndEquivalents: number | null = null;
  let totalDebt: number | null = null;
  let stockholdersEquity: number | null = null;

  if (secCompany) {
    const [subsRes, factsRes] = await Promise.allSettled([
      fetchSecSubmissions(secCompany.cik),
      fetchSecCompanyFacts(secCompany.cik),
    ]);

    if (subsRes.status === 'fulfilled') {
      const subs = subsRes.value;
      sector = subs?.sicDescription || null;
      filings = extractLatestFilings(subs, secCompany.cikNumeric, 1, 2);
    } else {
      warnings.push('SEC filing submissions could not be retrieved.');
    }

    if (factsRes.status === 'fulfilled') {
      const facts = factsRes.value;
      const revItems = pickUsGaapItems(facts, [
        'Revenues',
        'RevenueFromContractWithCustomerExcludingAssessedTax',
        'SalesRevenueNet',
        'RevenueFromContractWithCustomerIncludingAssessedTax',
      ]);
      const niItems = pickUsGaapItems(facts, ['NetIncomeLoss', 'ProfitLoss']);
      const epsItems = pickUsGaapItems(
        facts,
        ['EarningsPerShareDiluted'],
        ['USD/shares']
      );

      const annualRev = extractAnnualSeries(revItems, 5);
      const annualNi = extractAnnualSeries(niItems, 5);
      const annualEps = extractAnnualSeries(epsItems, 5);

      const allAnnualDates = Array.from(
        new Set([...annualRev.keys(), ...annualNi.keys()])
      ).sort();

      annualTrends = allAnnualDates.map((endDate) => {
        const r = annualRev.get(endDate);
        const n = annualNi.get(endDate);
        const e = annualEps.get(endDate);
        const fy = r?.fy || n?.fy || Number(endDate.slice(0, 4));
        return {
          periodLabel: `FY${String(fy).slice(-2)}`,
          fiscalYear: fy,
          fiscalPeriod: 'FY',
          endDate,
          revenue: r?.val ?? null,
          netIncome: n?.val ?? null,
          epsDiluted: e?.val ?? null,
          form: '10-K',
        };
      });

      const qRev = extractQuarterlySeries(revItems, 8);
      const qNi = extractQuarterlySeries(niItems, 8);
      const qEps = extractQuarterlySeries(epsItems, 8);

      const allQDates = Array.from(new Set([...qRev.keys(), ...qNi.keys()])).sort();
      quarterlyTrends = allQDates.map((endDate) => {
        const r = qRev.get(endDate);
        const n = qNi.get(endDate);
        const e = qEps.get(endDate);
        const fy = r?.fy || n?.fy || Number(endDate.slice(0, 4));
        const fp = r?.fp || n?.fp || 'Q';
        return {
          periodLabel: `${endDate.slice(0, 7)}`,
          fiscalYear: fy,
          fiscalPeriod: fp,
          endDate,
          revenue: r?.val ?? null,
          netIncome: n?.val ?? null,
          epsDiluted: e?.val ?? null,
          form: r?.form || n?.form || '10-Q',
        };
      });

      // Compute TTM from last 4 standalone quarters when available, else latest FY
      const validQRevs = quarterlyTrends.filter((q) => q.revenue !== null);
      if (validQRevs.length >= 4) {
        const last4 = validQRevs.slice(-4);
        revenueTTM = last4.reduce((acc, q) => acc + (q.revenue || 0), 0);
      } else if (annualTrends.length > 0) {
        revenueTTM = annualTrends[annualTrends.length - 1].revenue;
      }

      const validQNi = quarterlyTrends.filter((q) => q.netIncome !== null);
      if (validQNi.length >= 4) {
        const last4 = validQNi.slice(-4);
        netIncomeTTM = last4.reduce((acc, q) => acc + (q.netIncome || 0), 0);
      } else if (annualTrends.length > 0) {
        netIncomeTTM = annualTrends[annualTrends.length - 1].netIncome;
      }

      const validQEps = quarterlyTrends.filter((q) => q.epsDiluted !== null);
      if (validQEps.length >= 4) {
        const last4 = validQEps.slice(-4);
        epsDilutedTTM = Number(
          last4.reduce((acc, q) => acc + (q.epsDiluted || 0), 0).toFixed(2)
        );
      } else if (annualTrends.length > 0) {
        epsDilutedTTM = annualTrends[annualTrends.length - 1].epsDiluted;
      }

      // YoY Revenue Growth
      if (annualTrends.length >= 2) {
        const prev = annualTrends[annualTrends.length - 2].revenue;
        const curr = annualTrends[annualTrends.length - 1].revenue;
        if (prev && curr && prev > 0) {
          revenueGrowthYoY = Number((((curr - prev) / prev) * 100).toFixed(2));
        }
      }

      if (revenueTTM && netIncomeTTM && revenueTTM > 0) {
        profitMargin = Number(((netIncomeTTM / revenueTTM) * 100).toFixed(2));
      }

      const latestPrice = yahoo?.latestPrice ?? null;
      if (latestPrice && epsDilutedTTM && epsDilutedTTM > 0) {
        peRatio = Number((latestPrice / epsDilutedTTM).toFixed(2));
      }

      stockholdersEquity = extractLatestInstant(
        facts,
        [
          'StockholdersEquity',
          'StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest',
        ],
        ['USD']
      );

      const ltDebt = extractLatestInstant(
        facts,
        [
          'LongTermDebtNoncurrent',
          'LongTermDebt',
          'LongTermDebtAndCapitalLeaseObligations',
        ],
        ['USD']
      );
      const stDebt = extractLatestInstant(
        facts,
        ['LongTermDebtCurrent', 'ShortTermBorrowings', 'DebtCurrent'],
        ['USD']
      );
      if (ltDebt !== null || stDebt !== null) {
        totalDebt = (ltDebt || 0) + (stDebt || 0);
      }

      if (totalDebt !== null && stockholdersEquity && stockholdersEquity > 0) {
        debtToEquity = Number((totalDebt / stockholdersEquity).toFixed(2));
      }

      cashAndEquivalents = extractLatestInstant(
        facts,
        [
          'CashAndCashEquivalentsAtCarryingValue',
          'CashCashEquivalentsAndShortTermInvestments',
        ],
        ['USD']
      );

      const shares = extractLatestInstant(
        facts,
        ['EntityCommonStockSharesOutstanding', 'CommonStockSharesOutstanding'],
        ['shares']
      );
      if (latestPrice && shares && shares > 0) {
        marketCap = latestPrice * shares;
      }
    } else {
      warnings.push('SEC XBRL financial facts could not be retrieved.');
    }
  } else {
    warnings.push(
      `No SEC EDGAR CIK found for "${ticker}". International or OTC tickers may lack SEC 10-K/10-Q filings.`
    );
  }

  const latestPrice = yahoo?.latestPrice ?? null;
  const previousClose = yahoo?.previousClose ?? null;
  const priceChange =
    latestPrice !== null && previousClose !== null
      ? Number((latestPrice - previousClose).toFixed(2))
      : null;
  const priceChangePercent =
    priceChange !== null && previousClose && previousClose > 0
      ? Number(((priceChange / previousClose) * 100).toFixed(2))
      : null;

  const data: StockOverviewData = {
    ticker,
    companyName: yahoo?.companyName || secCompany?.title || ticker,
    cik: secCompany?.cik || null,
    sector: sector || 'Sector Unavailable',
    exchange: yahoo?.exchange || null,
    currency: yahoo?.currency || 'USD',
    latestPrice,
    previousClose,
    priceChange,
    priceChangePercent,
    fiftyTwoWeekHigh: yahoo?.fiftyTwoWeekHigh ?? null,
    fiftyTwoWeekLow: yahoo?.fiftyTwoWeekLow ?? null,
    marketTimestamp: yahoo?.marketTimestamp ?? null,
    retrievedAt: new Date().toISOString(),
    dataDelayNotice:
      'Market quotes may be delayed up to 15 minutes; fundamentals reflect latest audited SEC EDGAR 10-K/10-Q filings.',
    range,
    priceHistory: yahoo?.history || [],
    metrics: {
      marketCap,
      peRatio,
      revenueTTM,
      netIncomeTTM,
      profitMargin,
      debtToEquity,
      epsDilutedTTM,
      revenueGrowthYoY,
      cashAndEquivalents,
      totalDebt,
      stockholdersEquity,
    },
    annualTrends,
    quarterlyTrends,
    filings,
    warnings,
  };

  overviewCache.set(cacheKey, { data, expiresAt: now + 1000 * 60 * 5 });
  return data;
}
