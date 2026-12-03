import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Schrift & Plume — generation server WITHOUT any external AI API.
 *
 * Every content request from the app is enqueued here and addressed to the
 * ASSISTANT (this session). The app long-polls the original request; the
 * assistant lists pending work at GET /api/assistant/pending and answers with
 * POST /api/assistant/respond { id, payload }. If nobody answers within
 * ASSISTANT_WAIT_MS, the endpoint returns 202 and the client falls back to
 * the built-in seed drills.
 */

const app = express();
app.use(cors());
app.use(express.json({ limit: '256kb' }));

const PORT = Number(process.env.PORT ?? 3001);
const WAIT_MS = Number(process.env.ASSISTANT_WAIT_MS ?? 90_000);
const DATA_DIR = path.join(process.cwd(), 'data');
const QUEUE_FILE = path.join(DATA_DIR, 'assistant-queue.json');
fs.mkdirSync(DATA_DIR, { recursive: true });

type Lang = 'de' | 'fr';
const LANG_NAME: Record<Lang, string> = { de: 'German', fr: 'French' };
const isLang = (v: unknown): v is Lang => v === 'de' || v === 'fr';

interface GenRequest {
  id: string;
  type: 'vocab-theme' | 'grammar-drills';
  params: Record<string, unknown>;
  instructions: string;
  createdAt: number;
  status: 'pending' | 'answered' | 'timeout';
  payload?: unknown;
}

const requests = new Map<string, GenRequest>();
const waiters = new Map<string, ((r: GenRequest) => void)[]>();

function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function persist(): void {
  const recent = [...requests.values()]
    .filter((r) => r.status === 'pending' || r.createdAt > Date.now() - 3_600_000)
    .slice(-100);
  try {
    fs.writeFileSync(QUEUE_FILE, JSON.stringify(recent, null, 2));
  } catch {
    /* ignore */
  }
}

function enqueue(type: GenRequest['type'], params: Record<string, unknown>, instructions: string): GenRequest {
  const req: GenRequest = { id: uid(), type, params, instructions, createdAt: Date.now(), status: 'pending' };
  requests.set(req.id, req);
  persist();
  console.log(`[queue] + ${type} ${req.id} :: ${JSON.stringify(params)}`);
  return req;
}

function waitForAnswer(req: GenRequest): Promise<GenRequest> {
  return new Promise((resolve) => {
    const list = waiters.get(req.id) ?? [];
    list.push(resolve);
    waiters.set(req.id, list);
    setTimeout(() => {
      if (req.status === 'pending') {
        req.status = 'timeout';
        persist();
        console.log(`[queue] timeout ${req.id}`);
        resolve(req);
      }
    }, WAIT_MS);
  });
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, mode: 'assistant-queue', pending: [...requests.values()].filter((r) => r.status === 'pending').length });
});

// ---- assistant console -----------------------------------------------------

app.get('/api/assistant/pending', (_req, res) => {
  res.json({
    pending: [...requests.values()].filter((r) => r.status === 'pending'),
    hint: 'Answer with POST /api/assistant/respond { "id": "<id>", "payload": <json> }',
    queueFile: QUEUE_FILE,
  });
});

app.get('/api/assistant/history', (_req, res) => {
  res.json({ history: [...requests.values()].filter((r) => r.status !== 'pending').slice(-20) });
});

app.post('/api/assistant/respond', (req, res) => {
  const { id, payload } = req.body ?? {};
  const r = requests.get(String(id));
  if (!r) {
    res.status(404).json({ error: `unknown request id "${id}"`, pendingIds: [...requests.values()].filter((x) => x.status === 'pending').map((x) => x.id) });
    return;
  }
  if (r.status !== 'pending') {
    res.status(409).json({ error: `request ${id} already ${r.status}` });
    return;
  }
  r.status = 'answered';
  r.payload = payload;
  persist();
  for (const w of waiters.get(id) ?? []) w(r);
  waiters.delete(id);
  console.log(`[queue] answered ${id} by assistant`);
  res.json({ ok: true, id });
});

// ---- generation endpoints used by the app (long-poll the assistant) -------

app.post('/api/gen/vocab-theme', async (req, res) => {
  const { language, level = 'B1', exclude = [] } = req.body ?? {};
  if (!isLang(language)) {
    res.status(400).json({ error: 'language must be "de" or "fr"' });
    return;
  }
  const instructions = `You are a ${LANG_NAME[language]} teacher. Invent ONE fresh, cohesive ${LANG_NAME[language]} vocabulary theme at CEFR level ${level} (a concrete real-life topic).
Do NOT use any of these existing themes: ${JSON.stringify(exclude)}.
Return STRICT JSON only, no markdown:
{
  "theme": "theme name in ${LANG_NAME[language]}",
  "items": [
    {
      "prompt": "English word or short phrase to translate",
      "answer": "the ${LANG_NAME[language]} word/phrase (German nouns WITH article: der/die/das)",
      "explanation": "one short usage note about this word, written IN ${LANG_NAME[language]}",
      "examples": ["4 short example sentences using this word, ALL written IN ${LANG_NAME[language]}"]
    }
  ]
}
Generate exactly 8 items. Explanations and examples must be strictly in ${LANG_NAME[language]}, never English.`;
  const r = enqueue('vocab-theme', { language, level, exclude }, instructions);
  const done = await waitForAnswer(r);
  if (done.status === 'answered') {
    res.json(done.payload);
  } else {
    res.status(202).json({ fallback: true, error: 'assistant did not answer in time — client will use seed content', id: r.id });
  }
});

app.post('/api/gen/grammar-drills', async (req, res) => {
  const { language, subtheme, level = 'B1', count = 6 } = req.body ?? {};
  if (!isLang(language) || typeof subtheme !== 'string' || !subtheme.trim()) {
    res.status(400).json({ error: 'language ("de"|"fr") and subtheme are required' });
    return;
  }
  const n = Math.min(12, Math.max(3, Number(count) || 6));
  const instructions = `You are a ${LANG_NAME[language]} teacher. Create ${n} ${LANG_NAME[language]} grammar drill items about the subtheme "${subtheme}" at CEFR level ${level}.
Rotate formats: "gap" (a ${LANG_NAME[language]} sentence with ___ where the answer goes, 4 plausible options), "error" (a ${LANG_NAME[language]} sentence containing exactly one mistake, 4 corrected variants as options, the correct one as answer), "transform" (an instruction + base sentence, 4 transformed variants as options).
Every drill, explanation and example must be written IN ${LANG_NAME[language]} — never English.
Return STRICT JSON only, no markdown:
{
  "items": [
    {
      "format": "gap" | "error" | "transform",
      "prompt": "the ${LANG_NAME[language]} sentence to complete/correct/transform (use ___ for gaps)",
      "instruction": "short instruction IN ${LANG_NAME[language]} (e.g. 'Wähle die richtige Form.')",
      "options": ["exactly 4 distinct options in ${LANG_NAME[language]}"],
      "answer": "the correct option, exactly as written in options",
      "accepted": ["additional acceptable answers, if any"],
      "explanation": "SHORT rule explanation IN ${LANG_NAME[language]} (1-2 sentences)",
      "examples": ["4 related example sentences about the same rule, ALL IN ${LANG_NAME[language]}"]
    }
  ]
}`;
  const r = enqueue('grammar-drills', { language, subtheme, level, count: n }, instructions);
  const done = await waitForAnswer(r);
  if (done.status === 'answered') {
    res.json(done.payload);
  } else {
    res.status(202).json({ fallback: true, error: 'assistant did not answer in time — client will use seed content', id: r.id });
  }
});

app.listen(PORT, () => {
  console.log(`Schrift & Plume assistant-queue server on http://localhost:${PORT}`);
  console.log(`Pending work: GET /api/assistant/pending  (also mirrored to ${QUEUE_FILE})`);
});
