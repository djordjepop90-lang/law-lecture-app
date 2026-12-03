import type { AppState, Exercise, Language } from './types';
import { seedGrammarExercises, seedVocabExercises, SEED_VOCAB } from './seed';
import { localGrammarDrills, localVocabTheme } from './localgen';

const GRAMMAR_TTL = 12 * 3600 * 1000;
const VOCAB_TTL = 24 * 3600 * 1000;

function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function fillOptions(answer: string, options: unknown, distractors: string[]): string[] {
  const raw = Array.isArray(options) ? options.map(String) : [];
  const set = [answer, ...raw.filter((o) => o && o !== answer), ...distractors.filter((d) => d && d !== answer)];
  const unique = [...new Set(set)];
  while (unique.length < 4) unique.push(answer);
  return unique.slice(0, 4);
}

function fillExamples(examples: unknown, fallback: string[]): string[] {
  const raw = Array.isArray(examples) ? examples.map(String).filter(Boolean) : [];
  const out = [...raw];
  while (out.length < 4) out.push(fallback[out.length % Math.max(1, fallback.length)] || fallback[0]);
  return out.slice(0, 4);
}

export function normalizeGrammarItems(language: Language, subtheme: string, level: string, items: unknown): Exercise[] {
  if (!Array.isArray(items)) return [];
  const allAnswers = items.map((it) => String((it as { answer?: unknown })?.answer ?? '')).filter(Boolean);
  return items
    .map((it, i): Exercise | null => {
      const r = it as Record<string, unknown>;
      const answer = String(r.answer ?? '');
      if (!answer || !r.prompt) return null;
      const format = ['gap', 'error', 'transform'].includes(String(r.format)) ? (r.format as Exercise['format']) : 'gap';
      return {
        id: `ai-g-${uid()}-${i}`,
        kind: 'grammar',
        language,
        format,
        prompt: String(r.prompt),
        instruction: String(r.instruction ?? (language === 'de' ? 'Wähle die richtige Form.' : 'Choisis la bonne forme.')),
        options: fillOptions(answer, r.options, allAnswers),
        answer,
        accepted: [answer, ...(Array.isArray(r.accepted) ? r.accepted.map(String) : [])],
        explanation: String(r.explanation ?? ''),
        examples: fillExamples(r.examples, [String(r.prompt)]),
        subtheme,
        level,
      };
    })
    .filter((e): e is Exercise => e !== null);
}

export function normalizeVocabItems(language: Language, theme: string, items: unknown): Exercise[] {
  if (!Array.isArray(items)) return [];
  const allAnswers = items.map((it) => String((it as { answer?: unknown })?.answer ?? '')).filter(Boolean);
  return items
    .map((it, i): Exercise | null => {
      const r = it as Record<string, unknown>;
      const answer = String(r.answer ?? '');
      if (!answer || !r.prompt) return null;
      return {
        id: `ai-v-${uid()}-${i}`,
        kind: 'vocab',
        language,
        format: 'translate',
        prompt: String(r.prompt),
        instruction: language === 'de' ? 'Übersetze ins Deutsche.' : 'Traduis en français.',
        options: fillOptions(answer, [], allAnswers),
        answer,
        accepted: [answer],
        explanation: String(r.explanation ?? ''),
        examples: fillExamples(r.examples, [`${answer}`]),
        theme,
      };
    })
    .filter((e): e is Exercise => e !== null);
}

// Try the assistant-queue server; return parsed JSON or null when unavailable
// (static hosting 404, offline, 202 timeout, 429...).
async function tryServer(path: string, body: unknown): Promise<Record<string, unknown> | null> {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, unknown>;
    if (data?.fallback) return null;
    return data;
  } catch {
    return null;
  }
}

export async function getGrammarDrills(s: AppState, language: Language, subtheme: string, level: string): Promise<Exercise[]> {
  const key = `grammar:${language}:${subtheme}:${level}`;
  const cached = s.genCache[key];
  if (cached && Date.now() - cached.at < GRAMMAR_TTL) return cached.data as Exercise[];
  const lvl = level === 'All' ? 'B1' : level;
  let items: Exercise[] = [];
  const data = await tryServer('/api/gen/grammar-drills', { language, subtheme, level: lvl, count: 8 });
  if (data) items = normalizeGrammarItems(language, subtheme, level, data.items);
  if (items.length < 4) {
    // local procedural generator — always fresh, level-adaptive (works on static hosting)
    const local = localGrammarDrills(language, subtheme, level, 10);
    const seeds = seedGrammarExercises(subtheme, language);
    const seen = new Set<string>();
    items = [...items, ...local, ...seeds].filter((e) => {
      if (seen.has(e.prompt)) return false;
      seen.add(e.prompt);
      return true;
    });
  }
  s.genCache[key] = { at: Date.now(), data: items };
  return items;
}

export async function getVocabTheme(s: AppState, language: Language, theme: string, level: string): Promise<{ theme: string; items: Exercise[] }> {
  const key = `vocab:${language}:${theme}`;
  const cached = s.genCache[key];
  if (cached && Date.now() - cached.at < VOCAB_TTL) return cached.data as { theme: string; items: Exercise[] };
  // built-in seed theme selected from the dropdown
  if (SEED_VOCAB[language].some((t) => t.theme === theme)) {
    const out = seedVocabExercises(language, theme);
    s.genCache[key] = { at: Date.now(), data: out };
    return out;
  }
  // otherwise: assistant queue first, local generator as fallback
  const lvl = level === 'All' ? 'B1' : level;
  const data = await tryServer('/api/gen/vocab-theme', { language, level: lvl, exclude: [theme] });
  let out: { theme: string; items: Exercise[] } | null = null;
  if (data) {
    const items = normalizeVocabItems(language, String(data.theme ?? theme), data.items);
    if (items.length >= 4) out = { theme: String(data.theme), items };
  }
  if (!out) out = localVocabTheme(language, level, [theme]);
  s.genCache[`vocab:${language}:${out.theme}`] = { at: Date.now(), data: out };
  return out;
}

export async function genNewVocabTheme(language: Language, level: string, exclude: string[]): Promise<{ theme: string; items: Exercise[] }> {
  const lvl = level === 'All' ? 'B1' : level;
  const data = await tryServer('/api/gen/vocab-theme', { language, level: lvl, exclude });
  if (data) {
    const items = normalizeVocabItems(language, String(data.theme ?? 'New theme'), data.items);
    if (items.length >= 4) return { theme: String(data.theme), items };
  }
  return localVocabTheme(language, level, exclude);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
