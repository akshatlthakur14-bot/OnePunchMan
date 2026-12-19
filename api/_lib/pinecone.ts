// Minimal Pinecone REST client (integrated-embedding index, no SDK needed).
const API = 'https://api.pinecone.io';
const VERSION = '2025-04';

export const INDEX_NAME = process.env.PINECONE_INDEX || 'one-punch-man';
export const NAMESPACE = process.env.PINECONE_NAMESPACE || 'qa';
export const EMBED_MODEL = 'llama-text-embed-v2';

function key(): string {
  const k = process.env.PINECONE_API_KEY;
  if (!k) throw new Error('PINECONE_API_KEY is not set');
  return k;
}

function headers(extra: Record<string, string> = {}) {
  return {
    'Api-Key': key(),
    'X-Pinecone-API-Version': VERSION,
    'Content-Type': 'application/json',
    ...extra,
  };
}

let cachedHost: string | null = null;

export async function describeIndex(): Promise<{
  host: string;
  ready: boolean;
} | null> {
  const res = await fetch(`${API}/indexes/${INDEX_NAME}`, {
    headers: headers(),
  });
  if (res.status === 404) return null;
  if (!res.ok)
    throw new Error(
      `Pinecone describe failed: ${res.status} ${await res.text()}`,
    );
  const j = (await res.json()) as {
    host: string;
    status?: { ready?: boolean };
  };
  return { host: j.host, ready: Boolean(j.status?.ready) };
}

export async function ensureIndex(): Promise<string> {
  let info = await describeIndex();
  if (!info) {
    const res = await fetch(`${API}/indexes/create-for-model`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        name: INDEX_NAME,
        cloud: 'aws',
        region: 'us-east-1',
        embed: { model: EMBED_MODEL, field_map: { text: 'chunk_text' } },
      }),
    });
    if (!res.ok && res.status !== 409)
      throw new Error(
        `Pinecone create failed: ${res.status} ${await res.text()}`,
      );
  }
  for (let i = 0; i < 30; i++) {
    info = await describeIndex();
    if (info?.ready) break;
    await new Promise((r) => setTimeout(r, 2000));
  }
  if (!info?.host)
    throw new Error('Pinecone index is not ready yet, try again in a minute');
  cachedHost = info.host;
  return info.host;
}

async function host(): Promise<string> {
  if (cachedHost) return cachedHost;
  const info = await describeIndex();
  if (!info)
    throw new Error(
      `Pinecone index "${INDEX_NAME}" not found. Run /api/ingest first.`,
    );
  cachedHost = info.host;
  return info.host;
}

export type UpsertRecord = { _id: string; chunk_text: string } & Record<
  string,
  string
>;

export async function upsertRecords(records: UpsertRecord[]): Promise<void> {
  const h = await host();
  for (let i = 0; i < records.length; i += 90) {
    const batch = records.slice(i, i + 90);
    const res = await fetch(
      `https://${h}/records/namespaces/${NAMESPACE}/upsert`,
      {
        method: 'POST',
        headers: headers({ 'Content-Type': 'application/x-ndjson' }),
        body: batch.map((r) => JSON.stringify(r)).join('\n'),
      },
    );
    if (!res.ok)
      throw new Error(
        `Pinecone upsert failed: ${res.status} ${await res.text()}`,
      );
  }
}

export interface QAHit {
  id: string;
  score: number;
  question: string;
  answer: string;
  section: string;
}

async function rerankedSearch(
  h: string,
  query: string,
  rankField: 'questions' | 'chunk_text',
  topN: number,
): Promise<QAHit[]> {
  const res = await fetch(
    `https://${h}/records/namespaces/${NAMESPACE}/search`,
    {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({
        query: { inputs: { text: query }, top_k: 12 },
        fields: ['question', 'answer', 'section'],
        rerank: {
          model: 'bge-reranker-v2-m3',
          rank_fields: [rankField],
          top_n: topN,
        },
      }),
    },
  );
  if (!res.ok)
    throw new Error(
      `Pinecone search failed: ${res.status} ${await res.text()}`,
    );
  const j = (await res.json()) as {
    result: {
      hits: {
        _id: string;
        _score: number;
        fields: { question: string; answer: string; section: string };
      }[];
    };
  };
  return j.result.hits.map((x) => ({
    id: x._id,
    score: x._score,
    question: x.fields.question,
    answer: x.fields.answer,
    section: x.fields.section,
  }));
}

/**
 * Semantic search over the Q&A records. Candidates are re-ranked twice — against
 * the question phrasings and against the full entry — and each keeps its best score (0-1).
 */
export async function searchQA(query: string, topN = 4): Promise<QAHit[]> {
  const h = await host();
  const [byQuestion, byEntry] = await Promise.all([
    rerankedSearch(h, query, 'questions', topN),
    rerankedSearch(h, query, 'chunk_text', topN),
  ]);
  const best = new Map<string, QAHit>();
  for (const hit of [...byQuestion, ...byEntry]) {
    const prev = best.get(hit.id);
    if (!prev || hit.score > prev.score) best.set(hit.id, hit);
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, topN);
}
