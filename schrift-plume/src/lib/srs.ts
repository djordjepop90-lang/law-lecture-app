import type { AppState, Exercise } from './types';
import { exerciseKey } from './store';

const INTERVALS_MS = [
  30 * 60 * 1000, // box 1: 30 min
  6 * 3600 * 1000, // box 2: 6 h
  24 * 3600 * 1000, // box 3: 1 day
  3 * 24 * 3600 * 1000, // box 4: 3 days
  7 * 24 * 3600 * 1000, // box 5: 7 days
  21 * 24 * 3600 * 1000, // box 6: 21 days
];

export function dueEntries(s: AppState, language?: string, now = Date.now()): AppState['srs'][string][] {
  return Object.values(s.srs).filter(
    (e) => e.dueAt <= now && (!language || e.exercise.language === language),
  );
}

export function recordResult(s: AppState, ex: Exercise, correct: boolean, yourAnswer: string): void {
  const key = exerciseKey(ex);
  const prev = s.srs[key];
  if (correct) {
    const box = Math.min(6, (prev?.box ?? 1) + 1);
    s.srs[key] = {
      key,
      exercise: ex,
      box,
      dueAt: Date.now() + INTERVALS_MS[box - 1],
      reps: (prev?.reps ?? 0) + 1,
      correct: (prev?.correct ?? 0) + 1,
      wrong: prev?.wrong ?? 0,
    };
    const m = s.mistakes.find((m) => m.key === key && !m.mastered);
    if (m) m.mastered = true;
  } else {
    s.srs[key] = {
      key,
      exercise: ex,
      box: 1,
      dueAt: Date.now() + INTERVALS_MS[0],
      reps: (prev?.reps ?? 0) + 1,
      correct: prev?.correct ?? 0,
      wrong: (prev?.wrong ?? 0) + 1,
    };
    const existing = s.mistakes.find((m) => m.key === key);
    if (existing) {
      existing.mastered = false;
      existing.yourAnswer = yourAnswer;
      existing.addedAt = Date.now();
    } else {
      s.mistakes.unshift({
        id: Math.random().toString(36).slice(2),
        key,
        exercise: ex,
        yourAnswer,
        addedAt: Date.now(),
        mastered: false,
        rewrite: '',
      });
    }
  }
}
