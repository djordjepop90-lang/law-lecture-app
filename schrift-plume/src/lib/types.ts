export type Language = 'de' | 'fr';
export type InputMode = 'tap' | 'type';
export type ArenaMode = 'sprint' | 'blitz' | 'survival';
export type ItemFormat = 'gap' | 'error' | 'transform' | 'translate';
export type Screen = 'home' | 'arena' | 'mywords' | 'stats' | 'notebook';

export interface Exercise {
  id: string;
  kind: 'grammar' | 'vocab' | 'srs' | 'mywords';
  language: Language;
  format: ItemFormat;
  prompt: string;
  instruction: string;
  options: string[]; // exactly 4 for Quick Tap
  answer: string;
  accepted: string[];
  explanation: string; // short rule, in the TARGET language
  examples: string[]; // 4 related examples, in the TARGET language
  theme?: string;
  subtheme?: string;
  level?: string;
}

export interface SrsEntry {
  key: string;
  exercise: Exercise;
  box: number; // 1..6
  dueAt: number;
  reps: number;
  correct: number;
  wrong: number;
}

export interface Mistake {
  id: string;
  key: string;
  exercise: Exercise;
  yourAnswer: string;
  addedAt: number;
  mastered: boolean;
  rewrite: string;
}

export interface MyWord {
  id: string;
  language: Language;
  target: string;
  native: string;
  addedAt: number;
}

export interface Note {
  id: string;
  language: Language;
  text: string;
  createdAt: number;
}

export interface Quest {
  id: string;
  label: string;
  target: number;
  progress: number;
  done: boolean;
  date: string;
}

export interface TodayCounter {
  date: string;
  reps: number;
  correct: number;
  sprints: number;
  mistakesDrilled: number;
  bestCombo: number;
  myWordsAdded: number;
  notesAdded: number;
}

export interface AppState {
  language: Language;
  level: string;
  themePair: Record<Language, { grammar: string; vocab: string }>;
  customTopics: Record<Language, string[]>;
  srs: Record<string, SrsEntry>;
  mistakes: Mistake[];
  myWords: MyWord[];
  notebook: Note[];
  xp: number;
  streakDays: number;
  lastActiveDate: string;
  today: TodayCounter;
  quests: Quest[];
  achievements: string[];
  highscores: Record<string, number>; // `${language}:${mode}` -> pts
  genCache: Record<string, { at: number; data: unknown }>;
  recentThemes: Record<Language, string[]>;
  sound: boolean;
}

export interface GrammarSubtheme {
  id: string;
  label: string;
  level: string;
}

export interface Achievement {
  id: string;
  label: string;
  desc: string;
  check: (s: AppState) => boolean;
}

export const LANGUAGES: { id: Language; label: string }[] = [
  { id: 'de', label: 'German (Deutsch)' },
  { id: 'fr', label: 'French (Français)' },
];

export const LEVELS = ['All', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
