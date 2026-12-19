import {
  ensureIndex,
  upsertRecords,
  INDEX_NAME,
  NAMESPACE,
} from './_lib/pinecone.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

interface KnowledgeChunk {
  id: string;
  title: string;
  category: string;
  text: string;
}

const KNOWLEDGE = JSON.parse(
  readFileSync(join(process.cwd(), 'data', 'opm-knowledge.json'), 'utf8'),
) as KnowledgeChunk[];

// Creates the Pinecone index (if needed) and uploads the One Punch Man knowledge base.
// Protected by INGEST_SECRET: call POST /api/ingest with header "x-ingest-secret: <secret>".
export async function POST(request: Request) {
  const secret = process.env.INGEST_SECRET;
  if (!secret || request.headers.get('x-ingest-secret') !== secret) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
    });
  }
  try {
    await ensureIndex();
    await upsertRecords(
      KNOWLEDGE.map((k) => ({
        _id: k.id,
        chunk_text: `${k.title}. ${k.text}`,
        title: k.title,
        category: k.category,
      })),
    );
    return new Response(
      JSON.stringify({
        ok: true,
        index: INDEX_NAME,
        namespace: NAMESPACE,
        records: KNOWLEDGE.length,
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
