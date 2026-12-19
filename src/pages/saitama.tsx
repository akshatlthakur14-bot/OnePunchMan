import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, Loader2, SendHorizonal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface Msg {
  role: 'user' | 'assistant';
  content: string;
  matched?: string | null;
  related?: string[];
  error?: boolean;
}

const SUGGESTIONS = [
  "What is Saitama's training routine?",
  'How did Saitama beat Boros?',
  'Who is Garou?',
  'List the S-Class heroes',
  'Why is King famous?',
];

const GREETING: Msg = {
  role: 'assistant',
  content:
    "Yo. I'm Saitama — well, a bot that knows about me. Ask anything about One Punch Man: heroes, monsters, arcs, ranks. I'll keep it short. There's a supermarket sale later.",
};

export default function SaitamaPage() {
  const [messages, setMessages] = useState<Msg[]>([GREETING]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    const next: Msg[] = [...messages, { role: 'user', content: q }];
    setMessages(next);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: next
            .filter((m) => m !== GREETING && !m.error)
            .map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = (await res.json()) as {
        answer?: string;
        matched?: { question: string } | null;
        related?: string[];
        error?: string;
      };
      if (!res.ok || !data.answer) throw new Error(data.error || 'No answer');
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: data.answer!,
          matched: data.matched?.question ?? null,
          related: data.related ?? [],
        },
      ]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          error: true,
          content: `Something punched back: ${e instanceof Error ? e.message : 'unknown error'}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  return (
    <div className="bg-bg text-fg mx-auto flex min-h-dvh max-w-3xl flex-col px-4 py-6">
      <header className="mb-4 flex items-center gap-3">
        <Button asChild variant="ghost" size="icon-sm" aria-label="Back">
          <Link to="/">
            <ArrowLeft />
          </Link>
        </Button>
        <div
          aria-hidden
          className="flex size-11 items-center justify-center rounded-full bg-[#f5c518] text-2xl shadow-[0_0_0_3px_#c0392b]"
        >
          👊
        </div>
        <div className="min-w-0">
          <div className="eyebrow">One Punch Man · Q&amp;A RAG chatbot</div>
          <h1 className="text-xl font-semibold tracking-tight">Ask Saitama</h1>
        </div>
      </header>

      <Card className="flex flex-1 flex-col overflow-hidden p-0">
        <div
          className="flex-1 space-y-4 overflow-y-auto p-4"
          aria-live="polite"
        >
          {messages.map((m, i) => (
            <div
              key={i}
              className={cn(
                'flex',
                m.role === 'user' ? 'justify-end' : 'justify-start',
              )}
            >
              <div
                className={cn(
                  'max-w-[85%] rounded-lg px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap',
                  m.role === 'user'
                    ? 'bg-ember text-[oklch(0.15_0.02_45)]'
                    : m.error
                      ? 'bg-rose/15 text-rose'
                      : 'bg-surface-2 text-fg',
                )}
              >
                {m.content}
                {m.matched ? (
                  <div className="text-subtle mt-2 text-[11px]">
                    From Q&amp;A: “{m.matched}”
                  </div>
                ) : null}
                {m.related?.length && i === messages.length - 1 ? (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.related.map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => void send(q)}
                        disabled={loading}
                        className="border-border-strong text-muted hover:bg-surface-3 hover:text-fg rounded-full border px-2.5 py-1 text-[11px] transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ))}
          {loading ? (
            <div className="text-muted flex items-center gap-2 text-sm">
              <Loader2 className="size-4 animate-spin" /> Saitama is thinking
              (rare)…
            </div>
          ) : null}
          <div ref={endRef} />
        </div>

        {messages.length <= 1 ? (
          <div className="flex flex-wrap gap-2 px-4 pb-3">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void send(s)}
                className="border-border-strong text-muted hover:bg-surface-2 hover:text-fg rounded-full border px-3 py-1.5 text-xs transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        ) : null}

        <form
          onSubmit={onSubmit}
          className="border-border flex gap-2 border-t p-3"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about One Punch Man…"
            aria-label="Your question"
            maxLength={500}
            className="border-border-strong bg-surface text-fg placeholder:text-faint focus:border-ember/60 focus:ring-ember/30 h-10 w-full rounded-md border px-3 text-sm outline-none focus:ring-2"
          />
          <Button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send"
          >
            <SendHorizonal />
          </Button>
        </form>
      </Card>
    </div>
  );
}
