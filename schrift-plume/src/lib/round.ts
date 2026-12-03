import type { AppState, ArenaMode, Exercise, Language, MyWord } from './types';
import { dueEntries } from './srs';
import { getGrammarDrills, getVocabTheme, shuffle } from './gen';
import { GRAMMAR_SUBTHEMES } from './seed';

export function myWordToExercise(w: MyWord): Exercise {
  return {
    id: `mw-${w.id}`,
    kind: 'mywords',
    language: w.language,
    format: 'translate',
    prompt: w.native,
    instruction: w.language === 'de' ? 'Übersetze ins Deutsche.' : 'Traduis en français.',
    options: [],
    answer: w.target,
    accepted: [w.target],
    explanation: w.language === 'de' ? `„${w.target}“ = ${w.native}` : `« ${w.target} » = ${w.native}`,
    examples: [],
  };
}

export function ensureOptions(ex: Exercise, distractorPool: string[]): Exercise {
  if (ex.options.length >= 4 && ex.options.includes(ex.answer)) return ex;
  const pool = [...new Set([...ex.options, ...distractorPool])].filter((o) => o && o !== ex.answer);
  const distractors = shuffle(pool).slice(0, 3);
  while (distractors.length < 3) distractors.push(ex.answer);
  return { ...ex, options: shuffle([ex.answer, ...distractors]) };
}

export interface RoundSpec {
  mode: ArenaMode;
  mistakesOnly?: boolean;
  myWordsOnly?: boolean;
  count?: number;
}

export async function buildRound(s: AppState, language: Language, spec: RoundSpec): Promise<Exercise[]> {
  const pair = s.themePair[language];
  const level = s.level;
  const grammarFocus =
    pair.grammar === 'AI Auto-Mix (Surprise me)'
      ? GRAMMAR_SUBTHEMES[language][Math.floor(Math.random() * GRAMMAR_SUBTHEMES[language].length)].label
      : pair.grammar;
  const [grammar, vocab, due, myWords] = await Promise.all([
    getGrammarDrills(s, language, grammarFocus, level),
    getVocabTheme(s, language, pair.vocab, level),
    Promise.resolve(dueEntries(s, language).map((e) => ({ ...e.exercise, kind: 'srs' as const }))),
    Promise.resolve(s.myWords.filter((w) => w.language === language).map(myWordToExercise)),
  ]);
  const mistakes = s.mistakes
    .filter((m) => !m.mastered && m.exercise.language === language)
    .map((m) => ({ ...m.exercise, kind: 'srs' as const }));

  const distractorPool = shuffle([...vocab.items.map((v) => v.answer), ...grammar.map((g) => g.answer), ...myWords.map((m) => m.answer)]);
  const withOpts = (e: Exercise) => ensureOptions(e, distractorPool);

  if (spec.mistakesOnly) {
    const pool = mistakes.length ? mistakes : due.length ? due : grammar;
    return shuffle(pool).slice(0, spec.count ?? 15).map(withOpts);
  }
  if (spec.myWordsOnly) {
    const pool = myWords.length ? myWords : grammar;
    return shuffle(pool).slice(0, spec.count ?? 15).map(withOpts);
  }

  if (spec.mode === 'sprint') {
    const count = spec.count ?? 15;
    const g = shuffle(grammar).slice(0, 6);
    const v = shuffle(vocab.items).slice(0, 5);
    const d = shuffle(due).slice(0, 3);
    const m = shuffle(myWords).slice(0, Math.max(0, count - g.length - v.length - d.length));
    const picked = [...g, ...v, ...d, ...m];
    const used = new Set(picked.map((e) => e.id));
    const filler = shuffle([...grammar, ...vocab.items, ...due, ...myWords]);
    let fi = 0;
    while (picked.length < count && fi < 1000) {
      const e = filler[fi % filler.length];
      fi++;
      if (fi <= filler.length && used.has(e.id)) continue; // first pass: only fresh items
      picked.push(e);
    }
    return shuffle(picked).slice(0, count).map(withOpts);
  }

  // blitz / survival: a long shuffled deck (pools repeated) consumed line by line
  const deck: Exercise[] = [];
  const push = (pool: Exercise[], times: number) => {
    for (let i = 0; i < times; i++) deck.push(...shuffle(pool));
  };
  push(grammar.length ? grammar : vocab.items, 4);
  push(vocab.items, 3);
  push(due.length ? due : [], 2);
  push(myWords.length ? myWords : [], 1);
  if (deck.length === 0) deck.push(...grammar, ...vocab.items);
  return shuffle(deck).map(withOpts);
}
