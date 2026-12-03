import type { Exercise } from './types';

export function normalizeAnswer(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[.,!?:;"'«»“”‘’()\[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isCorrect(ex: Exercise, answer: string): boolean {
  const n = normalizeAnswer(answer);
  if (!n) return false;
  return n === normalizeAnswer(ex.answer) || ex.accepted.some((a) => normalizeAnswer(a) === n);
}

export function gradeRound(correct: number, total: number): { grade: string; xp: number } {
  const acc = total === 0 ? 0 : correct / total;
  if (acc >= 0.95) return { grade: 'S', xp: 100 };
  if (acc >= 0.85) return { grade: 'A', xp: 60 };
  if (acc >= 0.7) return { grade: 'B', xp: 30 };
  return { grade: 'C', xp: 10 };
}
