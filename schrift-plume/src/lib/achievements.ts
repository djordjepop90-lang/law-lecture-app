import type { Achievement } from './types';

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-correct', label: 'First Blood', desc: 'Answer your first item correctly', check: (s) => s.today.correct + totalCorrect(s) > 0 && s.today.correct > 0 },
  { id: 'correct-10', label: 'Getting Warm', desc: '10 correct answers in one day', check: (s) => s.today.correct >= 10 },
  { id: 'correct-100', label: 'Century Club', desc: '100 correct answers in one day', check: (s) => s.today.correct >= 100 },
  { id: 'reps-25', label: 'Quarter Century', desc: '25 reps in one day', check: (s) => s.today.reps >= 25 },
  { id: 'combo-x4', label: 'On Fire x4', desc: 'Reach a x4 combo', check: (s) => s.today.bestCombo >= 4 },
  { id: 'blitz-15', label: 'Blitz Master', desc: 'Score 15+ in a 60s Blitz', check: (s) => Object.entries(s.highscores).some(([k, v]) => k.endsWith(':blitz') && v >= 15) },
  { id: 'survival-clean', label: 'Flawless', desc: 'Finish a Survival round with all 3 hearts', check: (s) => Object.entries(s.highscores).some(([k, v]) => k.endsWith(':survival') && v >= 15) },
  { id: 'sprint-done', label: 'Round Player', desc: 'Complete a 15-line Sprint', check: (s) => s.today.sprints >= 1 },
  { id: 'streak-3', label: 'Habit Forming', desc: '3-day streak', check: (s) => s.streakDays >= 3 },
  { id: 'mistakes-5', label: 'Learning from Mistakes', desc: 'Drill 5 mistakes in one day', check: (s) => s.today.mistakesDrilled >= 5 },
  { id: 'mywords-10', label: 'Word Collector', desc: 'Add 10 words to My Words', check: (s) => s.myWords.length >= 10 },
];

function totalCorrect(s: { srs: Record<string, { correct: number }> }): number {
  return Object.values(s.srs).reduce((a, e) => a + e.correct, 0);
}

export function checkAchievements(s: { achievements: string[]; xp: number }, all: Achievement[]): string[] {
  const newly: string[] = [];
  for (const a of all) {
    if (!s.achievements.includes(a.id) && a.check(s as never)) {
      s.achievements.push(a.id);
      s.xp += 25;
      newly.push(a.id);
    }
  }
  return newly;
}
