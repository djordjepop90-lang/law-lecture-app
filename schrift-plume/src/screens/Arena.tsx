import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { AppState, ArenaMode, Exercise, InputMode } from '../lib/types';
import { buildRound, type RoundSpec } from '../lib/round';
import { isCorrect, gradeRound } from '../lib/grade';
import { recordResult, dueEntries } from '../lib/srs';
import { bumpToday, touchStreak, exerciseKey } from '../lib/store';
import { checkAchievements } from '../lib/achievements';
import { ACHIEVEMENTS } from '../lib/achievements';
import { playClick, playCorrect, playWrong } from '../lib/audio';
import { ExerciseCard } from '../components/ExerciseCard';

interface Props {
  state: AppState;
  update: (fn: (s: AppState) => void) => void;
  spec: RoundSpec;
  onExit: () => void;
}

type Phase = 'loading' | 'idle' | 'playing' | 'feedback' | 'review' | 'done';

const MODE_TITLE: Record<ArenaMode, string> = {
  sprint: '15-Line Sprint',
  blitz: '60-Second Blitz',
  survival: '3-Hearts Survival',
};

export function Arena({ state, update, spec, onExit }: Props): React.ReactElement {
  const [phase, setPhase] = useState<Phase>('loading');
  const [lines, setLines] = useState<Exercise[]>([]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<(string | null)[]>([]);
  const [results, setResults] = useState<(boolean | null)[]>([]);
  const [inputMode, setInputMode] = useState<InputMode>('tap');
  const [typed, setTyped] = useState('');
  const [checked, setChecked] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);
  const [paused, setPaused] = useState(false);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [xpEarned, setXpEarned] = useState(0);
  const [grade, setGrade] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newAch, setNewAch] = useState<string[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;
  const finalizedRef = useRef(false);

  const lang = state.language;
  const hsKey = `${lang}:${spec.mode}`;
  const best = state.highscores[hsKey] ?? 0;

  const load = useCallback(async () => {
    setPhase('loading');
    setError(null);
    try {
      const round = await buildRound(stateRef.current, lang, spec);
      if (round.length === 0) throw new Error('No exercises available for this mix yet.');
      setLines(round);
      setAnswers(new Array(round.length).fill(null));
      setResults(new Array(round.length).fill(null));
      setIdx(0);
      setTyped('');
      setChecked(false);
      setCombo(0);
      setScore(0);
      setHearts(3);
      setXpEarned(0);
      setGrade(null);
      setNewAch([]);
      setTimeLeft(60);
      setPaused(false);
      finalizedRef.current = false;
      setPhase('idle');
    } catch (e) {
      setError((e as Error).message);
      setPhase('idle');
    }
  }, [lang, spec.mode, spec.mistakesOnly, spec.myWordsOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  // blitz timer
  useEffect(() => {
    if (spec.mode !== 'blitz' || phase !== 'playing' || paused) return;
    const t = setInterval(() => setTimeLeft((v) => Math.max(0, v - 0.1)), 100);
    return () => clearInterval(t);
  }, [phase, paused, spec.mode]);

  const finalizeArcade = useCallback(() => {
    if (finalizedRef.current) return;
    finalizedRef.current = true;
    update((s) => {
      touchStreak(s);
      bumpToday(s, {});
      if (spec.mode === 'blitz' || spec.mode === 'survival') {
        const key = `${s.language}:${spec.mode}`;
        s.highscores[key] = Math.max(s.highscores[key] ?? 0, score);
      }
      const newly = checkAchievements(s, ACHIEVEMENTS);
      if (newly.length) setNewAch(newly);
    });
  }, [update, spec.mode, score]);

  useEffect(() => {
    if (spec.mode === 'blitz' && timeLeft <= 0 && phase === 'playing') {
      setPhase('done');
      finalizeArcade();
    }
  }, [timeLeft, phase, spec.mode, finalizeArcade]);

  const answer = useCallback(
    (raw: string) => {
      if (phase !== 'playing' || !raw.trim()) return;
      const ex = lines[idx];
      const ok = isCorrect(ex, raw);
      if (stateRef.current.sound) (ok ? playCorrect : playWrong)();
      if (spec.mode === 'sprint') {
        setAnswers((a) => {
          const n = [...a];
          n[idx] = raw;
          return n;
        });
        setTyped('');
        if (idx + 1 >= lines.length) {
          setPhase('review');
        } else {
          setIdx(idx + 1);
        }
        update((s) => {
          touchStreak(s);
          bumpToday(s, { reps: 1 });
        });
        return;
      }
      // arcade: immediate feedback, timer pauses
      setResults((r) => {
        const n = [...r];
        n[idx] = ok;
        return n;
      });
      setAnswers((a) => {
        const n = [...a];
        n[idx] = raw;
        return n;
      });
      let gained = 0;
      if (ok) {
        const c = combo + 1;
        setCombo(c);
        const mult = Math.min(4, c);
        gained = 10 * mult;
        setScore((v) => v + 1);
        setXpEarned((v) => v + gained);
      } else {
        setCombo(0);
        if (spec.mode === 'survival') setHearts((h) => h - 1);
      }
      setTyped('');
      update((s) => {
        touchStreak(s);
        bumpToday(s, { reps: 1, correct: ok ? 1 : 0, bestCombo: ok ? combo + 1 : 0, mistakesDrilled: spec.mistakesOnly ? 1 : 0 });
        s.xp += gained;
        recordResult(s, ex, ok, raw);
      });
      setPaused(true);
      setPhase('feedback');
    },
    [phase, idx, lines, combo, spec.mode, spec.mistakesOnly, update],
  );

  const continueArcade = useCallback(() => {
    if (phase !== 'feedback') return;
    if (stateRef.current.sound) playClick();
    const dead = spec.mode === 'survival' && hearts <= 0;
    const deckDone = idx + 1 >= lines.length;
    if (dead || deckDone) {
      setPhase('done');
      finalizeArcade();
      return;
    }
    setIdx(idx + 1);
    setPaused(false);
    setPhase('playing');
  }, [phase, spec.mode, hearts, idx, lines.length, finalizeArcade]);

  const checkAll = useCallback(() => {
    const res = lines.map((ex, i) => isCorrect(ex, answers[i] ?? ''));
    setResults(res);
    setChecked(true);
    const correct = res.filter(Boolean).length;
    const g = gradeRound(correct, lines.length);
    setGrade(g.grade);
    update((s) => {
      touchStreak(s);
      bumpToday(s, { correct, sprints: 1, mistakesDrilled: spec.mistakesOnly ? lines.length : 0 });
      s.xp += g.xp;
      lines.forEach((ex, i) => recordResult(s, ex, res[i] === true, answers[i] ?? ''));
      const newly = checkAchievements(s, ACHIEVEMENTS);
      if (newly.length) setNewAch(newly);
      setXpEarned(g.xp);
    });
    setPhase('done');
  }, [lines, answers, spec.mistakesOnly, update]);

  // keyboard controls
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === 'playing' && inputMode === 'tap' && ['1', '2', '3', '4'].includes(e.key)) {
        const i = Number(e.key) - 1;
        const opt = lines[idx]?.options[i];
        if (opt) {
          e.preventDefault();
          answer(opt);
        }
      } else if (phase === 'playing' && inputMode === 'type' && e.key === 'Enter') {
        e.preventDefault();
        answer(typed);
      } else if (phase === 'feedback' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        continueArcade();
      } else if (phase === 'idle' && e.key === 'Enter') {
        e.preventDefault();
        setPhase('playing');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, inputMode, lines, idx, typed, answer, continueArcade]);

  const langName = lang === 'de' ? 'German' : 'French';
  const pair = state.themePair[lang];
  const dueCount = dueEntries(state, lang).length;

  return (
    <div className="max-w-3xl mx-auto w-full space-y-4">
      <div className="bg-blue-900 text-white rounded-xl p-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-bold text-lg">
            {langName} {MODE_TITLE[spec.mode]}
            {spec.mistakesOnly && ' — Mistakes'}
            {spec.myWordsOnly && ' — My Words'}
          </h2>
          <div className="flex items-center gap-3 text-sm">
            {spec.mode === 'blitz' && (
              <span className={`font-mono text-lg ${timeLeft <= 10 && phase === 'playing' ? 'text-red-300 animate-pulse' : ''}`}>
                {Math.ceil(timeLeft)}s{paused && phase === 'feedback' ? ' (paused)' : ''}
              </span>
            )}
            {spec.mode === 'survival' && (
              <span className="text-lg">{'❤️'.repeat(Math.max(0, hearts))}{'🖤'.repeat(Math.max(0, 3 - hearts))}</span>
            )}
            {(spec.mode === 'blitz' || spec.mode === 'survival') && (
              <span className="bg-blue-800 rounded px-2 py-0.5">Score {score}</span>
            )}
            {combo > 1 && <span className="bg-amber-400 text-amber-950 font-bold rounded px-2 py-0.5">x{Math.min(4, combo)} combo</span>}
            <span className="text-blue-200 text-xs">Best: {best} pts</span>
          </div>
        </div>
        <p className="text-blue-200 text-xs mt-1">
          Grammar: {pair.grammar} · Vocab: {pair.vocab} · Due reviews: {dueCount}
          {spec.mode === 'blitz' && ' · The clock pauses after every answer so you can read the Erklärung and 4 examples.'}
          {spec.mode === 'survival' && ' · No clock — keep going with 3 hearts.'}
          {spec.mode === 'sprint' && ' · Answers stay hidden until you press Check All Solutions.'}
        </p>
      </div>

      <div className="sticky top-0 z-10 bg-zinc-100/90 backdrop-blur py-1 flex items-center gap-2 flex-wrap">
        <div className="flex rounded-lg border border-zinc-300 overflow-hidden text-sm bg-white">
          <button
            onClick={() => setInputMode('tap')}
            className={`px-3 py-1.5 ${inputMode === 'tap' ? 'bg-blue-600 text-white' : 'hover:bg-zinc-50'}`}
          >
            Quick Tap
          </button>
          <button
            onClick={() => setInputMode('type')}
            className={`px-3 py-1.5 ${inputMode === 'type' ? 'bg-blue-600 text-white' : 'hover:bg-zinc-50'}`}
          >
            Type
          </button>
        </div>
        <span className="text-xs text-zinc-500">Keys 1–4 to answer{inputMode === 'type' ? ' · Enter to submit' : ''}</span>
        <button onClick={onExit} className="ml-auto text-xs px-2 py-1.5 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50">
          ✕ Leave arena
        </button>
      </div>

      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">{error}</div>}

      {phase === 'loading' && <div className="bg-white border border-zinc-200 rounded-xl p-6 text-sm text-zinc-500">Mixing your round…</div>}

      {phase === 'idle' && (
        <div className="bg-white border border-zinc-200 rounded-xl p-6 text-center space-y-3">
          <p className="text-sm text-zinc-600">
            {lines.length} lines ready. {spec.mode === 'sprint' ? 'Answer all, then Check All Solutions.' : 'Press Start (or Enter) — feedback with explanation + 4 examples appears after every answer.'}
          </p>
          <button
            onClick={() => setPhase('playing')}
            className="px-5 py-2.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700"
          >
            Start {MODE_TITLE[spec.mode]} (Enter)
          </button>
        </div>
      )}

      {phase === 'playing' && lines[idx] && (
        <ExerciseCard
          key={lines[idx].id + idx}
          ex={lines[idx]}
          mode={inputMode}
          selected={null}
          typed={typed}
          onType={setTyped}
          onPick={answer}
          result={null}
          showFeedback={false}
          index={idx}
          total={lines.length}
        />
      )}

      {phase === 'feedback' && lines[idx] && (
        <div className="space-y-3">
          <ExerciseCard
            key={lines[idx].id + idx}
            ex={lines[idx]}
            mode={inputMode}
            selected={answers[idx]}
            typed={typed}
            onType={setTyped}
            onPick={() => undefined}
            result={results[idx] === true ? 'correct' : 'wrong'}
            showFeedback
            index={idx}
            total={lines.length}
          />
          <button
            onClick={continueArcade}
            autoFocus
            className="w-full px-5 py-3 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700"
          >
            Weiter (Enter / Space)
          </button>
        </div>
      )}

      {(phase === 'review' || phase === 'done') && spec.mode === 'sprint' && (
        <div className="space-y-3">
          {phase === 'review' && !checked && (
            <div className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center gap-3 flex-wrap">
              <span className="text-sm text-zinc-600">All {lines.length} lines answered. Solutions are still hidden.</span>
              <button onClick={checkAll} className="ml-auto px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
                Check All Solutions
              </button>
            </div>
          )}
          {lines.map((ex, i) => (
            <ExerciseCard
              key={ex.id + i}
              ex={ex}
              mode="tap"
              selected={answers[i]}
              typed={answers[i] ?? ''}
              onType={() => undefined}
              onPick={() => undefined}
              result={checked ? (results[i] === true ? 'correct' : 'wrong') : null}
              showFeedback={checked}
              index={i}
              total={lines.length}
              compact
            />
          ))}
          {phase === 'done' && (
            <div className="bg-white border border-zinc-200 rounded-xl p-5 text-center space-y-3">
              <div className="text-5xl font-black">{grade}</div>
              <p className="text-sm text-zinc-600">
                {results.filter(Boolean).length}/{lines.length} correct · +{xpEarned} XP
                {newAch.length > 0 && ` · 🏆 ${newAch.map((a) => ACHIEVEMENTS.find((x) => x.id === a)?.label).join(', ')}`}
              </p>
              <div className="flex gap-2 justify-center flex-wrap">
                <button onClick={() => void load()} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700">
                  Another Round
                </button>
                <button onClick={onExit} className="px-4 py-2 rounded-lg border border-zinc-300 bg-white text-sm hover:bg-zinc-50">
                  Home
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {phase === 'done' && spec.mode !== 'sprint' && (
        <div className="bg-white border border-zinc-200 rounded-xl p-5 text-center space-y-3">
          <div className="text-4xl font-black">{score} pts</div>
          <p className="text-sm text-zinc-600">
            Best: {Math.max(best, score)} pts · Max combo x{Math.min(4, Math.max(combo, 0))}
            {spec.mode === 'survival' && ` · Hearts left: ${Math.max(0, hearts)}`} · +{xpEarned} XP
            {newAch.length > 0 && ` · 🏆 ${newAch.map((a) => ACHIEVEMENTS.find((x) => x.id === a)?.label).join(', ')}`}
          </p>
          <div className="flex gap-2 justify-center flex-wrap">
            <button onClick={() => void load()} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700">
              Another Round
            </button>
            <button onClick={onExit} className="px-4 py-2 rounded-lg border border-zinc-300 bg-white text-sm hover:bg-zinc-50">
              Home
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
