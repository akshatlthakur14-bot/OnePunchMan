// Parses the Q&A knowledge base (data/opm-qa.md) into records.
// Format: "## Section", then "### Q: question | alternate phrasing" followed by an
// "A: answer" paragraph.
export interface QAEntry {
  id: string;
  section: string;
  /** Main question (the first phrasing). */
  question: string;
  /** All phrasings of the question, joined with " | " (used for matching). */
  questions: string;
  answer: string;
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
}

export function parseQA(md: string): QAEntry[] {
  const out: QAEntry[] = [];
  let section = 'General';
  let q: string | null = null;
  let a: string[] = [];
  const flush = () => {
    if (q && a.length) {
      const answer = a
        .join(' ')
        .replace(/^A:\s*/, '')
        .trim();
      const phrasings = q
        .split('|')
        .map((x) => x.trim())
        .filter(Boolean);
      const question = phrasings[0] ?? q;
      out.push({
        id: slug(question),
        section,
        question,
        questions: phrasings.join(' | '),
        answer,
      });
    }
    q = null;
    a = [];
  };
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith('### Q:')) {
      flush();
      q = line.slice(6).trim();
    } else if (line.startsWith('## ')) {
      flush();
      section = line.slice(3).trim();
    } else if (q && line) {
      a.push(line);
    }
  }
  flush();
  return out;
}
