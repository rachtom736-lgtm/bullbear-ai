import * as cheerio from 'cheerio';
import type { SecFilingRef } from '../../src/types/finance.ts';
import { downloadFilingHtml } from '../data/secFilings.ts';

export interface DocumentChunk {
  id: string;
  form: '10-K' | '10-Q';
  filingDate: string;
  filingUrl: string;
  sectionHint: string;
  text: string;
  signalScore: number;
}

const SECTION_PATTERNS: { regex: RegExp; label: string }[] = [
  { regex: /item\s+1a[\.\s:\-]+risk\s+factors/i, label: 'Risk Factors (Item 1A)' },
  { regex: /item\s+7[\.\s:\-]+management/i, label: 'MD&A (Item 7)' },
  { regex: /item\s+2[\.\s:\-]+management/i, label: 'MD&A (Item 2)' },
  { regex: /liquidity\s+and\s+capital\s+resources/i, label: 'Liquidity & Capital Resources' },
  { regex: /results\s+of\s+operations/i, label: 'Results of Operations' },
  { regex: /item\s+1[\.\s:\-]+business/i, label: 'Business Overview (Item 1)' },
  { regex: /competition|competitive/i, label: 'Competitive Landscape' },
  { regex: /segment\s+information|reportable\s+segments/i, label: 'Segment Performance' },
  { regex: /gross\s+margin|operating\s+income|revenue\s+recognition/i, label: 'Financial Performance' },
];

const HIGH_SIGNAL_TERMS = [
  'revenue',
  'margin',
  'growth',
  'operating',
  'cash flow',
  'liquidity',
  'debt',
  'risk',
  'competition',
  'competitive',
  'demand',
  'data center',
  'ai',
  'cloud',
  'customer',
  'regulatory',
  'tariffs',
  'supply chain',
  'outlook',
  'guidance',
  'capital expenditure',
  'research and development',
  'gross profit',
  'net income',
  'repurchase',
  'dividend',
];

function computeNarrativeSignal(text: string): number {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length < 40) return 0;

  // Penalize number/punctuation-heavy boilerplate tables
  const alphaChars = (text.match(/[a-zA-Z]/g) || []).length;
  const ratio = alphaChars / Math.max(text.length, 1);
  if (ratio < 0.58) return 0;

  const lower = text.toLowerCase();
  let score = ratio * 10;
  for (const term of HIGH_SIGNAL_TERMS) {
    if (lower.includes(term)) score += 2.5;
  }
  // Prefer chunks with complete sentences
  const sentenceCount = (text.match(/[.!?]\s+[A-Z]/g) || []).length;
  score += Math.min(sentenceCount, 8) * 1.2;

  return score;
}

function detectSectionHint(text: string, currentHint: string): string {
  for (const { regex, label } of SECTION_PATTERNS) {
    if (regex.test(text)) {
      return label;
    }
  }
  return currentHint;
}

export function cleanSecHtmlToText(html: string): string {
  const $ = cheerio.load(html);

  // Remove non-narrative XBRL metadata, scripts, styles, and hidden blocks
  $('script, style, noscript, ix\\:header, ix\\:hidden, header, footer').remove();
  $('[style*="display:none"], [style*="display: none"]').remove();

  // Add spacing around block elements so words do not fuse together
  $('p, div, h1, h2, h3, h4, li, tr, td, th').each((_, el) => {
    $(el).append(' ');
  });

  const rawText = $.root().text();
  return rawText
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function chunkFilingText(
  cleanText: string,
  filing: SecFilingRef,
  chunkSize = 1050,
  overlap = 150
): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  if (!cleanText || cleanText.length < 200) return chunks;

  let currentHint = `Form ${filing.form} Disclosure`;
  let cursor = 0;
  let index = 0;

  while (cursor < cleanText.length && index < 260) {
    let end = Math.min(cursor + chunkSize, cleanText.length);
    if (end < cleanText.length) {
      const lastPeriod = cleanText.lastIndexOf('. ', end);
      if (lastPeriod > cursor + chunkSize * 0.55) {
        end = lastPeriod + 1;
      }
    }

    const slice = cleanText.slice(cursor, end).trim();
    currentHint = detectSectionHint(slice, currentHint);
    const signalScore = computeNarrativeSignal(slice);

    if (signalScore > 0) {
      chunks.push({
        id: `${filing.accessionNumber}-${index}`,
        form: filing.form,
        filingDate: filing.filingDate,
        filingUrl: filing.url,
        sectionHint: currentHint,
        text: slice,
        signalScore,
      });
    }

    if (end >= cleanText.length) break;
    cursor = Math.max(end - overlap, cursor + 300);
    index++;
  }

  return chunks;
}

export async function buildCorpusFromFilings(
  filings: SecFilingRef[],
  maxTotalChunks = 38
): Promise<{ chunks: DocumentChunk[]; processedFilings: SecFilingRef[] }> {
  // Select latest 10-K and latest 10-Q for fast, deep SEC RAG coverage
  const latest10K = filings.find((f) => f.form === '10-K');
  const latest10Q = filings.find((f) => f.form === '10-Q');
  const selected = [latest10Q, latest10K].filter(Boolean) as SecFilingRef[];

  if (selected.length === 0) {
    return { chunks: [], processedFilings: [] };
  }

  const allChunks: DocumentChunk[] = [];
  const processedFilings: SecFilingRef[] = [];

  const downloadResults = await Promise.allSettled(
    selected.map(async (filing) => {
      const html = await downloadFilingHtml(filing.url);
      const cleanText = cleanSecHtmlToText(html);
      const rawChunks = chunkFilingText(cleanText, filing);
      return { filing, rawChunks };
    })
  );

  for (const res of downloadResults) {
    if (res.status === 'fulfilled' && res.value.rawChunks.length > 0) {
      processedFilings.push(res.value.filing);
      // Keep top signal chunks per filing balanced between 10-K and 10-Q
      const perFilingLimit = Math.ceil(maxTotalChunks / selected.length);
      const topForFiling = res.value.rawChunks
        .sort((a, b) => b.signalScore - a.signalScore)
        .slice(0, perFilingLimit);
      allChunks.push(...topForFiling);
    }
  }

  return {
    chunks: allChunks.slice(0, maxTotalChunks),
    processedFilings,
  };
}
