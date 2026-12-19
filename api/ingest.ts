import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ensureIndex,
  upsertRecords,
  INDEX_NAME,
  NAMESPACE,
} from './_lib/pinecone.js';
import { parseQA } from './_lib/qa.js';

// Uploads the Q&A knowledge base (data/opm-qa.md) to Pinecone.
// Protected by INGEST_SECRET: POST /api/ingest with header "x-ingest-secret: <secret>".
export async function POST(request: Request) {
  const secret = process.env.INGEST_SECRET;
  if (!secret || request.headers.get('x-ingest-secret') !== secret) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
    });
  }
  try {
    const entries = parseQA(
      readFileSync(join(process.cwd(), 'data', 'opm-qa.md'), 'utf8'),
    );
    await ensureIndex();
    await upsertRecords(
      entries.map((e) => ({
        _id: e.id,
        chunk_text: `${e.questions}\n${e.answer}`,
        question: e.question,
        questions: e.questions,
        answer: e.answer,
        section: e.section,
      })),
    );
    return new Response(
      JSON.stringify({
        ok: true,
        index: INDEX_NAME,
        namespace: NAMESPACE,
        records: entries.length,
      }),
      { headers: { 'Content-Type': 'application/json' } },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : String(err),
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
}
