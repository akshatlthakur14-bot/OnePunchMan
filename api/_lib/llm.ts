// Calls whichever LLM provider has a key configured. Returns null if none is set.
export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export async function generate(
  system: string,
  turns: ChatTurn[],
): Promise<string | null> {
  const model = process.env.LLM_MODEL;

  if (process.env.GEMINI_API_KEY) {
    const m = model || 'gemini-2.5-flash';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: turns.map((t) => ({
            role: t.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: t.content }],
          })),
          generationConfig: { temperature: 0.6, maxOutputTokens: 800 },
        }),
      },
    );
    if (!res.ok)
      throw new Error(`Gemini error ${res.status}: ${await res.text()}`);
    const j = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    return (
      j.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
    );
  }

  if (process.env.OPENAI_API_KEY) {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: model || 'gpt-4.1-mini',
        temperature: 0.6,
        max_tokens: 800,
        messages: [{ role: 'system', content: system }, ...turns],
      }),
    });
    if (!res.ok)
      throw new Error(`OpenAI error ${res.status}: ${await res.text()}`);
    const j = (await res.json()) as {
      choices: { message: { content: string } }[];
    };
    return j.choices[0]?.message.content ?? '';
  }

  if (process.env.ANTHROPIC_API_KEY) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: model || 'claude-haiku-5-5',
        max_tokens: 800,
        system,
        messages: turns,
      }),
    });
    if (!res.ok)
      throw new Error(`Anthropic error ${res.status}: ${await res.text()}`);
    const j = (await res.json()) as {
      content: { type: string; text?: string }[];
    };
    return j.content.map((c) => c.text ?? '').join('');
  }

  // Default: Pinecone Assistant (same Pinecone key, no extra LLM account needed).
  // The retrieved CONTEXT from our own index is passed in with the question.
  if (
    process.env.PINECONE_API_KEY &&
    process.env.PINECONE_ASSISTANT !== 'off'
  ) {
    const name = process.env.PINECONE_ASSISTANT || 'ask-saitama';
    const host =
      process.env.PINECONE_ASSISTANT_HOST ||
      'https://prod-1-data.ke.pinecone.io';
    const messages = turns.map((t, i) =>
      i === turns.length - 1
        ? { role: t.role, content: `${system}\n\nQUESTION: ${t.content}` }
        : t,
    );
    const res = await fetch(`${host}/assistant/chat/${name}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Api-Key': process.env.PINECONE_API_KEY,
        'X-Pinecone-API-Version': '2025-04',
      },
      body: JSON.stringify({ messages }),
    });
    if (!res.ok)
      throw new Error(
        `Pinecone Assistant error ${res.status}: ${await res.text()}`,
      );
    const j = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return (j.choices?.[0]?.message?.content ?? '')
      .replace(/\n*References:[\s\S]*$/, '')
      .replace(/\s?\[\d+\]/g, '')
      .trim();
  }

  return null;
}
