import { searchQA, type QAHit } from './_lib/pinecone.js';

// Answers come ONLY from the Q&A knowledge base (data/opm-qa.md) stored in Pinecone.
// No external LLM: the best-matching Q&A entry's answer is returned as written.

// Re-ranker score (0-1) needed to treat a Q&A entry as a match.
const MIN_SCORE = Number(process.env.QA_MIN_SCORE || 0.1);

interface Turn {
  role: 'user' | 'assistant';
  content: string;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { messages?: Turn[] };
    const userTurns = (body.messages ?? [])
      .filter((m) => m.role === 'user' && typeof m.content === 'string')
      .map((m) => m.content.trim().slice(0, 500))
      .filter(Boolean);
    const question = userTurns.at(-1);
    if (!question) return json({ error: 'Send a user message.' }, 400);

    let hits: QAHit[] = await searchQA(question);
    // Short follow-ups ("who trained him?") — retry with the previous question for context.
    if ((hits[0]?.score ?? 0) < MIN_SCORE && userTurns.length > 1) {
      const withContext = await searchQA(`${userTurns.at(-2)} ${question}`);
      if ((withContext[0]?.score ?? 0) > (hits[0]?.score ?? 0))
        hits = withContext;
    }

    const best = hits[0];
    const related = hits
      .filter((h) => h !== best || (best?.score ?? 0) < MIN_SCORE)
      .slice(0, 3)
      .map((h) => h.question);

    if (!best || best.score < MIN_SCORE) {
      return json({
        answer:
          "That one isn't in my One Punch Man Q&A yet. Try one of these instead:",
        matched: null,
        related,
      });
    }
    return json({
      answer: best.answer,
      matched: {
        question: best.question,
        section: best.section,
        score: best.score,
      },
      related,
    });
  } catch (err) {
    console.error(err);
    return json(
      { error: err instanceof Error ? err.message : 'Something went wrong' },
      500,
    );
  }
}
