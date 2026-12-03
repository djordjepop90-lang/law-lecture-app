import type { AppState, Exercise, Language, Quest, TodayCounter } from './types';

const KEY = 'schrift-plume-v1';

export function todayStr(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

export function defaultToday(): TodayCounter {
  return {
    date: todayStr(),
    reps: 0,
    correct: 0,
    sprints: 0,
    mistakesDrilled: 0,
    bestCombo: 0,
    myWordsAdded: 0,
    notesAdded: 0,
  };
}

export function defaultState(): AppState {
  return {
    language: 'de',
    level: 'All',
    themePair: {
      de: { grammar: 'Artikel (der/die/das)', vocab: 'Im Café' },
      fr: { grammar: 'Passé composé', vocab: 'Au café' },
    },
    customTopics: { de: [], fr: [] },
    srs: {},
    mistakes: [],
    myWords: [],
    notebook: [],
    xp: 0,
    streakDays: 0,
    lastActiveDate: '',
    today: defaultToday(),
    quests: [],
    achievements: [],
    highscores: {},
    genCache: {},
    recentThemes: { de: [], fr: [] },
    sound: true,
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultState();
    const s = { ...defaultState(), ...(JSON.parse(raw) as Partial<AppState>) };
    s.today = ensureToday(s);
    s.quests = ensureQuests(s);
    return s;
  } catch {
    return defaultState();
  }
}

export function saveState(s: AppState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage full — ignore */
  }
}

export function exerciseKey(e: Exercise): string {
  return `${e.language}:${e.kind}:${e.prompt}`;
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

const QUEST_POOL: { id: string; label: string; target: number; field: keyof Omit<TodayCounter, 'date'> }[] = [
  { id: 'q-correct', label: 'Get 10 correct answers', target: 10, field: 'correct' },
  { id: 'q-reps', label: 'Do 25 reps', target: 25, field: 'reps' },
  { id: 'q-sprint', label: 'Finish 1 Sprint round', target: 1, field: 'sprints' },
  { id: 'q-mistakes', label: 'Drill 5 mistakes', target: 5, field: 'mistakesDrilled' },
  { id: 'q-combo', label: 'Reach a x3 combo', target: 3, field: 'bestCombo' },
  { id: 'q-words', label: 'Add 3 My Words', target: 3, field: 'myWordsAdded' },
];

export function ensureToday(s: AppState): TodayCounter {
  const t = todayStr();
  if (s.today.date === t) return s.today;
  return defaultToday();
}

export function ensureQuests(s: AppState): Quest[] {
  const t = todayStr();
  if (s.quests.length > 0 && s.quests[0].date === t) return s.quests;
  const dayIndex = Math.floor((Date.now() - new Date('2025-01-01').getTime()) / 86400000);
  const picks = [...QUEST_POOL.slice(dayIndex % QUEST_POOL.length), ...QUEST_POOL.slice(0, dayIndex % QUEST_POOL.length)].slice(0, 3);
  return picks.map((q) => ({ ...q, progress: 0, done: false, date: t }));
}

export function bumpToday(s: AppState, patch: Partial<Omit<TodayCounter, 'date'>>): void {
  s.today = ensureToday(s);
  const t = s.today as unknown as Record<string, number>;
  for (const [k, v] of Object.entries(patch)) {
    const key = k as keyof typeof patch;
    if (key === 'bestCombo') t.bestCombo = Math.max(t.bestCombo ?? 0, Number(v));
    else t[key] = (t[key] ?? 0) + Number(v);
  }
  for (const q of s.quests) {
    if (q.done) continue;
    const field = QUEST_POOL.find((p) => p.id === q.id)?.field;
    if (field) {
      q.progress = Math.min(q.target, s.today[field] as number);
      if (q.progress >= q.target) {
        q.done = true;
        s.xp += 50;
      }
    }
  }
}

export function touchStreak(s: AppState): void {
  const t = todayStr();
  if (s.lastActiveDate === t) return;
  const yesterday = todayStr(new Date(Date.now() - 86400000));
  s.streakDays = s.lastActiveDate === yesterday ? s.streakDays + 1 : 1;
  s.lastActiveDate = t;
}

export const RANKS: { label: string; xp: number }[] = [
  { label: 'Newbie', xp: 0 },
  { label: 'Learner', xp: 100 },
  { label: 'Apprentice', xp: 300 },
  { label: 'Student', xp: 600 },
  { label: 'Scholar', xp: 1200 },
  { label: 'Expert', xp: 2500 },
  { label: 'Master', xp: 5000 },
  { label: 'Legend', xp: 10000 },
];

export function rankOf(xp: number): { label: string; next: number | null; progress: number } {
  let current = RANKS[0];
  for (const r of RANKS) if (xp >= r.xp) current = r;
  const idx = RANKS.indexOf(current);
  const next = idx < RANKS.length - 1 ? RANKS[idx + 1] : null;
  const progress = next ? (xp - current.xp) / (next.xp - current.xp) : 1;
  return { label: current.label, next: next?.xp ?? null, progress };
}
