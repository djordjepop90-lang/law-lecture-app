import type { AppState, Exercise, Language } from './types';
import { seedGrammarExercises, seedVocabExercises } from './seed';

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

export async function getGrammarDrills(s: AppState, language: Language, subtheme: string, level: string): Promise<Exercise[]> {
  const key = `grammar:${language}:${subtheme}`;
  const cached = s.genCache[key];
  if (cached && Date.now() - cached.at < GRAMMAR_TTL) return cached.data as Exercise[];
  let items: Exercise[] = [];
  try {
    const res = await fetch('/api/gen/grammar-drills', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language, subtheme, level: level === 'All' ? 'B1' : level, count: 8 }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    items = normalizeGrammarItems(language, subtheme, level, data.items);
  } catch {
    items = [];
  }
  const seeds = seedGrammarExercises(subtheme, language);
  if (items.length < 4) items = [...items, ...seeds];
  s.genCache[key] = { at: Date.now(), data: items };
  return items;
}

export async function getVocabTheme(s: AppState, language: Language, theme: string): Promise<{ theme: string; items: Exercise[] }> {
  const key = `vocab:${language}:${theme}`;
  const cached = s.genCache[key];
  if (cached && Date.now() - cached.at < VOCAB_TTL) return cached.data as { theme: string; items: Exercise[] };
  let out = seedVocabExercises(language, theme);
  try {
    const res = await fetch('/api/gen/vocab-theme', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language, level: s.level === 'All' ? 'B1' : s.level, exclude: [theme] }),
    });
    if (res.ok) {
      const data = await res.json();
      const items = normalizeVocabItems(language, String(data.theme ?? theme), data.items);
      if (items.length >= 4) out = { theme: String(data.theme ?? theme), items };
    }
  } catch {
    /* offline — keep seed */
  }
  s.genCache[key] = { at: Date.now(), data: out };
  return out;
}

export async function genNewVocabTheme(s: AppState, language: Language, exclude: string[]): Promise<{ theme: string; items: Exercise[] }> {
  try {
    const res = await fetch('/api/gen/vocab-theme', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language, level: s.level === 'All' ? 'B1' : s.level, exclude }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const items = normalizeVocabItems(language, String(data.theme ?? 'New theme'), data.items);
    if (items.length >= 4) {
      const out = { theme: String(data.theme), items };
      s.genCache[`vocab:${language}:${out.theme}`] = { at: Date.now(), data: out };
      return out;
    }
  } catch {
    /* fall through to seed rotation */
  }
  const { SEED_VOCAB } = await import('./seed');
  const fresh = SEED_VOCAB[language].find((t) => !exclude.includes(t.theme)) ?? SEED_VOCAB[language][0];
  return seedVocabExercises(language, fresh.theme);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
