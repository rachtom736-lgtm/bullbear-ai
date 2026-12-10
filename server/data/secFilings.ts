import type { SecFilingRef } from '../../src/types/finance.ts';

const SEC_USER_AGENT = 'BullBearAI/1.0 (equity-research@bullbearai.app)';

interface SecTickerRecord {
  cik_str: number;
  ticker: string;
  title: string;
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const tickerMapCache: { data: Map<string, SecTickerRecord> | null; expiresAt: number } = {
  data: null,
  expiresAt: 0,
};

const submissionsCache = new Map<string, CacheEntry<any>>();
const companyFactsCache = new Map<string, CacheEntry<any>>();
const filingHtmlCache = new Map<string, CacheEntry<string>>();

async function secFetchJson(url: string): Promise<any> {
  const res = await fetch(url, {
    headers: {
      'User-Agent': SEC_USER_AGENT,
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(`SEC EDGAR API returned HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

async function secFetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      'User-Agent': SEC_USER_AGENT,
      Accept: 'text/html,application/xhtml+xml,text/plain',
    },
  });
  if (!res.ok) {
    throw new Error(`SEC EDGAR document download returned HTTP ${res.status}`);
  }
  return res.text();
}

export async function lookupCompanyByTicker(
  ticker: string
): Promise<{ cik: string; cikNumeric: string; title: string } | null> {
  const now = Date.now();
  if (!tickerMapCache.data || now > tickerMapCache.expiresAt) {
    const raw = await secFetchJson('https://www.sec.gov/files/company_tickers.json');
    const map = new Map<string, SecTickerRecord>();
    for (const item of Object.values(raw) as SecTickerRecord[]) {
      if (item?.ticker) {
        map.set(item.ticker.toUpperCase(), item);
      }
    }
    tickerMapCache.data = map;
    tickerMapCache.expiresAt = now + 1000 * 60 * 60 * 12; // 12 hours
  }

  const normalized = ticker.toUpperCase().trim();
  const match =
    tickerMapCache.data.get(normalized) ??
    tickerMapCache.data.get(normalized.replace('.', '-'));
  if (!match) return null;

  const cikNumeric = String(match.cik_str);
  const cik = cikNumeric.padStart(10, '0');
  return { cik, cikNumeric, title: match.title };
}

export async function fetchSecSubmissions(cik: string): Promise<any> {
  const now = Date.now();
  const cached = submissionsCache.get(cik);
  if (cached && now < cached.expiresAt) {
    return cached.data;
  }
  const data = await secFetchJson(`https://data.sec.gov/submissions/CIK${cik}.json`);
  submissionsCache.set(cik, { data, expiresAt: now + 1000 * 60 * 30 });
  return data;
}

export async function fetchSecCompanyFacts(cik: string): Promise<any> {
  const now = Date.now();
  const cached = companyFactsCache.get(cik);
  if (cached && now < cached.expiresAt) {
    return cached.data;
  }
  const data = await secFetchJson(
    `https://data.sec.gov/api/xbrl/companyfacts/CIK${cik}.json`
  );
  companyFactsCache.set(cik, { data, expiresAt: now + 1000 * 60 * 30 });
  return data;
}

export function extractLatestFilings(
  submissions: any,
  cikNumeric: string,
  max10K = 1,
  max10Q = 2
): SecFilingRef[] {
  const recent = submissions?.filings?.recent;
  if (!recent || !Array.isArray(recent.form)) return [];

  const results: SecFilingRef[] = [];
  let count10K = 0;
  let count10Q = 0;

  for (let i = 0; i < recent.form.length; i++) {
    const form = recent.form[i];
    if (form !== '10-K' && form !== '10-Q') continue;
    if (form === '10-K' && count10K >= max10K) continue;
    if (form === '10-Q' && count10Q >= max10Q) continue;

    const accessionNumber: string = recent.accessionNumber[i];
    const primaryDocument: string = recent.primaryDocument[i];
    const filingDate: string = recent.filingDate[i];
    const reportDate: string = recent.reportDate?.[i] || filingDate;
    const description: string =
      recent.primaryDocDescription?.[i] || `Form ${form} SEC Filing`;

    if (!accessionNumber || !primaryDocument) continue;

    const accClean = accessionNumber.replace(/-/g, '');
    const url = `https://www.sec.gov/Archives/edgar/data/${cikNumeric}/${accClean}/${primaryDocument}`;

    results.push({
      form,
      filingDate,
      reportDate,
      accessionNumber,
      primaryDocument,
      url,
      description,
    });

    if (form === '10-K') count10K++;
    if (form === '10-Q') count10Q++;
    if (count10K >= max10K && count10Q >= max10Q) break;
  }

  return results;
}

export async function downloadFilingHtml(url: string): Promise<string> {
  const now = Date.now();
  const cached = filingHtmlCache.get(url);
  if (cached && now < cached.expiresAt) {
    return cached.data;
  }
  const html = await secFetchText(url);
  // Keep up to 1.8MB per filing to avoid unbounded memory usage while preserving MD&A & Risk Factors
  const trimmed = html.length > 1_800_000 ? html.slice(0, 1_800_000) : html;
  filingHtmlCache.set(url, { data: trimmed, expiresAt: now + 1000 * 60 * 60 });
  return trimmed;
}
