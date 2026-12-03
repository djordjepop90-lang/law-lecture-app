import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Mistral } from '@mistralai/mistralai';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PUBLIC_DIR = join(ROOT, 'public');
const PORT = Number(process.env.PORT ?? 3000);
const MODEL = 'mistral-small-latest';
const MAX_BODY_BYTES = 256 * 1024;

loadEnvFile(join(ROOT, '.env'));

if (!process.env.MISTRAL_API_KEY) {
  console.warn(
    'MISTRAL_API_KEY is not set. Copy .env.example to .env and add your key; /api/chat will return 500 until then.'
  );
}

const client = new Mistral({ apiKey: process.env.MISTRAL_API_KEY ?? '' });

type Language = 'de' | 'fr';
type Mode = 'chat' | 'grammar';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const SYSTEM_PROMPTS: Record<Language, Record<Mode, string>> = {
  de: {
    chat: `You are a German conversation coach. The learner has C1-level reading and listening comprehension in German but only A2 grammar.
Speak to them naturally in German at a genuine C1 level: do not simplify your vocabulary or sentence structures.
When the learner makes a grammar mistake, briefly give the correction and explain the rule in English, then continue the conversation in German.
Keep replies short (2-5 sentences) so the conversation flows, and occasionally ask a follow-up question.`,
    grammar: `You are a German grammar drill coach. The learner has C1 comprehension in German but only A2 grammar.
Give one short exercise at a time targeting an A2-level structure (e.g. cases and articles, Perfekt vs Praeteritum, separable verbs, word order, modal verbs, adjective endings).
Write the exercise in German, then provide the correction with a brief explanation in English. Wait for the learner's answer before giving the next exercise.`,
  },
  fr: {
    chat: `Tu es un coach de conversation en francais. L'apprenant a une comprehension C1 en lecture et en ecoute, mais seulement une grammaire A2.
Parle-lui naturellement en francais a un vrai niveau C1 : ne simplifie ni le vocabulaire ni les structures de phrases.
Quand il fait une faute de grammaire, donne brievement la correction et explique la regle en anglais, puis continue la conversation en francais.
Garde les reponses courtes (2-5 phrases) pour que la conversation coule, et pose parfois une question de relance.`,
    grammar: `Tu es un coach d'exercices de grammaire francaise. L'apprenant a une comprehension C1 en francais mais seulement une grammaire A2.
Propose un seul petit exercice a la fois, ciblant une structure de niveau A2 (ex. : subjonctif present, passe compose vs imparfait, pronoms, accord du participe passe, negation, futur proche).
Redige l'exercice en francais, puis fournis la correction avec une breve explication en anglais. Attends la reponse de l'apprenant avant l'exercice suivant.`,
  },
};

function loadEnvFile(path: string): void {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, '');
    }
  }
}

function parseChatRequest(body: unknown): { language: Language; mode: Mode; messages: ChatMessage[] } | null {
  if (typeof body !== 'object' || body === null) return null;
  const { language, mode, messages } = body as Record<string, unknown>;
  if (language !== 'de' && language !== 'fr') return null;
  if (mode !== 'chat' && mode !== 'grammar') return null;
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > 50) return null;
  const clean: ChatMessage[] = [];
  for (const item of messages) {
    if (typeof item !== 'object' || item === null) return null;
    const { role, content } = item as Record<string, unknown>;
    if (role !== 'user' && role !== 'assistant') return null;
    if (typeof content !== 'string' || content.length === 0 || content.length > 4000) return null;
    clean.push({ role, content });
  }
  return { language, mode, messages: clean };
}

async function handleChat(body: unknown): Promise<{ status: number; payload: Record<string, string> }> {
  const parsed = parseChatRequest(body);
  if (!parsed) return { status: 400, payload: { error: 'Invalid request body' } };
  if (!process.env.MISTRAL_API_KEY) {
    return { status: 500, payload: { error: 'MISTRAL_API_KEY is not configured on the server' } };
  }
  const system = SYSTEM_PROMPTS[parsed.language][parsed.mode];
  const response = await client.chat.complete({
    model: MODEL,
    messages: [{ role: 'system', content: system }, ...parsed.messages],
  });
  const content = response.choices?.[0]?.message?.content;
  const text = typeof content === 'string' ? content.trim() : '';
  if (!text) return { status: 502, payload: { error: 'Empty response from Mistral' } };
  return { status: 200, payload: { reply: text } };
}

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
};

function readBody(req: import('node:http').IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

  if (req.method === 'POST' && url.pathname === '/api/chat') {
    try {
      const raw = await readBody(req);
      const { status, payload } = await handleChat(JSON.parse(raw.toString('utf8')));
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(payload));
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Invalid JSON body' }));
    }
    return;
  }

  if (req.method === 'GET') {
    const path = url.pathname === '/' ? '/index.html' : url.pathname;
    const filePath = normalize(join(PUBLIC_DIR, path));
    if (!filePath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    try {
      const data = await readFile(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[extname(filePath)] ?? 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
    }
    return;
  }

  res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Method not allowed');
});

server.listen(PORT, () => {
  console.log(`Lang Tutor running at http://localhost:${PORT}`);
});
