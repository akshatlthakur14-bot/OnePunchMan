import { search } from './_lib/pinecone.js';
import { generate, type ChatTurn } from './_lib/llm.js';

const SYSTEM = `You are "Ask Saitama", a One Punch Man expert chatbot.
Answer questions about One Punch Man (characters, powers, hero ranks, arcs, anime and manga) using the CONTEXT passages retrieved from the knowledge base.
Rules:
- Base factual claims on the CONTEXT. If the context does not cover it, say you are not sure rather than inventing details.
- Keep answers short and punchy (2-6 sentences) unless the user asks for more. Light Saitama-style deadpan humour is welcome.
- If the question is unrelated to One Punch Man, politely steer back to One Punch Man.`;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { messages?: ChatTurn[] };
    const turns = (body.messages ?? [])
      .filter(
        (m) =>
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string',
      )
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
    const last = turns.at(-1);
    if (!last || last.role !== 'user')
      return json({ error: 'Send a user message.' }, 400);

    // Use the last couple of user turns as the retrieval query so follow-ups keep context.
    const query = turns
      .filter((t) => t.role === 'user')
      .slice(-2)
      .map((t) => t.content)
      .join('\n');
    const hits = await search(query, 5);
    const context = hits
      .map((h, i) => `[${i + 1}] ${h.title}: ${h.text}`)
      .join('\n\n');
    const sources = hits.map((h) => ({
      id: h.id,
      title: h.title,
      score: h.score,
    }));

    const answer = await generate(`${SYSTEM}\n\nCONTEXT:\n${context}`, turns);
    if (answer === null) {
      // No LLM key configured: fall back to the best retrieved passage.
      const top = hits[0];
      return json({
        answer: top
          ? `${top.text}\n\n(Answering straight from the knowledge base — add an LLM key for conversational answers.)`
          : "I couldn't find anything on that in my One Punch Man notes.",
        sources,
      });
    }
    return json({ answer, sources });
  } catch (err) {
    console.error(err);
    return json(
      { error: err instanceof Error ? err.message : 'Something went wrong' },
      500,
    );
  }
}
