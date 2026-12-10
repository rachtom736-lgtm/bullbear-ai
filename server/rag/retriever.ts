import type { RetrievedPassage, SecFilingRef } from '../../src/types/finance.ts';
import { EMBEDDING_MODEL, getGeminiClient, withRetry } from '../geminiClient.ts';
import { buildCorpusFromFilings, type DocumentChunk } from './documentProcessor.ts';

interface IndexedChunk {
  chunk: DocumentChunk;
  embedding: number[];
}

interface VectorIndexCache {
  createdAt: number;
  filings: SecFilingRef[];
  items: IndexedChunk[];
}

const vectorIndexCache = new Map<string, VectorIndexCache>();

function normalizeVector(vec: number[]): number[] {
  let norm = 0;
  for (let i = 0; i < vec.length; i++) {
    norm += vec[i] * vec[i];
  }
  const denom = Math.sqrt(norm) || 1;
  return vec.map((v) => v / denom);
}

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
  }
  return dot;
}

async function embedBatch(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const ai = getGeminiClient();
  const vectors: number[][] = [];

  // Process in batches of 16 to respect payload limits cleanly
  const batchSize = 16;
  for (let i = 0; i < texts.length; i += batchSize) {
    const slice = texts.slice(i, i + batchSize);
    const response = await withRetry(
      () =>
        ai.models.embedContent({
          model: EMBEDDING_MODEL,
          contents: slice,
        }),
      'Gemini Embedding generation'
    );

    const embeddings = response.embeddings || [];
    for (const emb of embeddings) {
      if (emb?.values && Array.isArray(emb.values)) {
        vectors.push(normalizeVector(emb.values));
      } else {
        vectors.push([]);
      }
    }
  }
  return vectors;
}

export async function getOrBuildVectorIndex(
  ticker: string,
  filings: SecFilingRef[]
): Promise<VectorIndexCache> {
  const key = ticker.toUpperCase();
  const cached = vectorIndexCache.get(key);
  if (cached && Date.now() - cached.createdAt < 1000 * 60 * 30) {
    return cached;
  }

  const { chunks, processedFilings } = await buildCorpusFromFilings(filings);
  if (chunks.length === 0) {
    const empty: VectorIndexCache = {
      createdAt: Date.now(),
      filings: processedFilings,
      items: [],
    };
    vectorIndexCache.set(key, empty);
    return empty;
  }

  const embeddings = await embedBatch(chunks.map((c) => c.text));
  const items: IndexedChunk[] = [];
  for (let i = 0; i < chunks.length; i++) {
    if (embeddings[i] && embeddings[i].length > 0) {
      items.push({ chunk: chunks[i], embedding: embeddings[i] });
    }
  }

  const built: VectorIndexCache = {
    createdAt: Date.now(),
    filings: processedFilings,
    items,
  };
  vectorIndexCache.set(key, built);
  return built;
}

export async function retrieveEvidenceForDebate(
  ticker: string,
  companyName: string,
  filings: SecFilingRef[]
): Promise<{
  totalChunksIndexed: number;
  processedFilings: SecFilingRef[];
  passages: RetrievedPassage[];
}> {
  const index = await getOrBuildVectorIndex(ticker, filings);
  if (index.items.length === 0) {
    return {
      totalChunksIndexed: 0,
      processedFilings: index.filings,
      passages: [],
    };
  }

  const queries = [
    {
      tag: 'Growth & Competitive Moat',
      text: `${companyName} revenue growth drivers segment expansion competitive advantages AI demand`,
    },
    {
      tag: 'Profitability & Cash Generation',
      text: `${companyName} gross margin operating income net income cash flow capital allocation`,
    },
    {
      tag: 'Risks, Regulation & Competition',
      text: `${companyName} risk factors competition customer concentration regulatory export supply chain`,
    },
    {
      tag: 'Debt, Liquidity & Cost Pressures',
      text: `${companyName} debt obligations liquidity commitments cost pressure margin headwind`,
    },
  ];

  const queryVectors = await embedBatch(queries.map((q) => q.text));

  const bestByChunkId = new Map<string, RetrievedPassage>();

  for (let qi = 0; qi < queries.length; qi++) {
    const qVec = queryVectors[qi];
    if (!qVec || qVec.length === 0) continue;

    const scored = index.items
      .map((item) => ({
        item,
        score: cosineSimilarity(qVec, item.embedding),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    for (const { item, score } of scored) {
      const existing = bestByChunkId.get(item.chunk.id);
      if (!existing || score > existing.score) {
        bestByChunkId.set(item.chunk.id, {
          id: item.chunk.id,
          form: item.chunk.form,
          filingDate: item.chunk.filingDate,
          filingUrl: item.chunk.filingUrl,
          sectionHint: item.chunk.sectionHint,
          excerpt: item.chunk.text,
          score: Number(score.toFixed(4)),
          queryTag: queries[qi].tag,
        });
      }
    }
  }

  const passages = Array.from(bestByChunkId.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);

  return {
    totalChunksIndexed: index.items.length,
    processedFilings: index.filings,
    passages,
  };
}
