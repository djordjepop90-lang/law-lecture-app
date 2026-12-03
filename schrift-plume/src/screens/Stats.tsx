import React, { useState } from 'react';
import type { AppState, Language } from '../lib/types';
import { rankOf } from '../lib/store';
import { ACHIEVEMENTS } from '../lib/achievements';
import type { RoundSpec } from '../lib/round';

interface Props {
  state: AppState;
  update: (fn: (s: AppState) => void) => void;
  onStart: (spec: RoundSpec) => void;
}

type MistakeTab = 'master' | 'all';

export function Stats({ state, update, onStart }: Props): React.ReactElement {
  const [tab, setTab] = useState<MistakeTab>('master');
  const [query, setQuery] = useState('');
  const [langFilter, setLangFilter] = useState<Language | 'all'>('all');
  const rank = rankOf(state.xp);
  const totalReps = Object.values(state.srs).reduce((a, e) => a + e.reps, 0);
  const unmastered = state.mistakes.filter((m) => !m.mastered);

  const visible = state.mistakes.filter((m) => {
    if (tab === 'master' && m.mastered) return false;
    if (langFilter !== 'all' && m.exercise.language !== langFilter) return false;
    if (query) {
      const q = query.toLowerCase();
      return (
        m.exercise.prompt.toLowerCase().includes(q) ||
        m.exercise.answer.toLowerCase().includes(q) ||
        m.exercise.explanation.toLowerCase().includes(q) ||
        m.yourAnswer.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="max-w-3xl mx-auto w-full space-y-4">
      <div className="bg-white border border-zinc-200 rounded-xl p-5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="font-bold text-lg">Stats</h2>
          <label className="flex items-center gap-2 text-xs text-zinc-600">
            <input
              type="checkbox"
              checked={state.sound}
              onChange={(e) => update((s) => { s.sound = e.target.checked; })}
              className="accent-blue-600"
            />
            Sound effects
          </label>
        </div>
        <div className="mt-3">
          <div className="flex justify-between text-sm mb-1">
            <span className="font-semibold">{rank.label}</span>
            <span className="text-zinc-500">
              {state.xp} XP{rank.next != null ? ` · next rank at ${rank.next}` : ' · max rank'}
            </span>
          </div>
          <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
            <div className="h-full bg-blue-600" style={{ width: `${rank.progress * 100}%` }} />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center mt-4">
          {[
            ['Streak', `${state.streakDays} 🔥`],
            ['Total reps', totalReps],
            ['Mistakes saved', state.mistakes.length],
          ].map(([l, v]) => (
            <div key={l as string} className="bg-zinc-50 border border-zinc-100 rounded-lg p-2">
              <div className="font-bold">{v}</div>
              <div className="text-[11px] text-zinc-500">{l}</div>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 mb-1">High scores</h3>
          <div className="flex gap-2 flex-wrap text-xs">
            {(['de', 'fr'] as Language[]).flatMap((l) =>
              (['blitz', 'survival'] as const).map((m) => (
                <span key={`${l}:${m}`} className="bg-blue-50 border border-blue-200 text-blue-900 rounded-lg px-2 py-1">
                  {l === 'de' ? 'DE' : 'FR'} {m === 'blitz' ? '⚡Blitz' : '❤️Survival'}: {state.highscores[`${l}:${m}`] ?? 0}
                </span>
              )),
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl p-5">
        <h3 className="font-semibold text-sm mb-2">Achievements ({state.achievements.length}/{ACHIEVEMENTS.length})</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {ACHIEVEMENTS.map((a) => {
            const unlocked = state.achievements.includes(a.id);
            return (
              <div
                key={a.id}
                className={`rounded-lg border p-2 text-xs ${unlocked ? 'bg-amber-50 border-amber-300' : 'bg-zinc-50 border-zinc-200 opacity-60'}`}
              >
                <div className="font-semibold">{unlocked ? '🏆' : '🔒'} {a.label}</div>
                <div className="text-zinc-500">{a.desc}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl p-5">
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <h3 className="font-semibold text-sm">Saved Mistakes</h3>
          <div className="flex rounded-lg border border-zinc-300 overflow-hidden text-xs bg-white ml-auto">
            <button
              onClick={() => setTab('master')}
              className={`px-2.5 py-1 ${tab === 'master' ? 'bg-blue-600 text-white' : 'hover:bg-zinc-50'}`}
            >
              To Master ({unmastered.length})
            </button>
            <button
              onClick={() => setTab('all')}
              className={`px-2.5 py-1 ${tab === 'all' ? 'bg-blue-600 text-white' : 'hover:bg-zinc-50'}`}
            >
              All Past Mistakes ({state.mistakes.length})
            </button>
          </div>
        </div>
        <p className="text-xs text-zinc-500 mb-2">Every wrong answer stays saved here with its target-language explanation and 4 examples.</p>
        <div className="flex gap-2 mb-3 flex-wrap">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search mistakes…"
            className="flex-1 min-w-[140px] text-xs border border-zinc-300 rounded-lg px-2 py-1.5"
          />
          {(['all', 'de', 'fr'] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLangFilter(l)}
              className={`text-xs px-2 py-1.5 rounded-lg border ${langFilter === l ? 'bg-blue-600 text-white border-blue-600' : 'border-zinc-300 bg-white hover:bg-zinc-50'}`}
            >
              {l === 'all' ? 'All' : l === 'de' ? 'German' : 'French'}
            </button>
          ))}
          <button
            onClick={() => onStart({ mode: 'sprint', mistakesOnly: true })}
            disabled={unmastered.length === 0}
            className="text-xs px-2.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-40"
          >
            🎯 Drill all mistakes
          </button>
        </div>

        {visible.length === 0 && (
          <p className="text-sm text-zinc-400">No active unmastered mistakes right now. Any wrong answer in the Arena appears here automatically.</p>
        )}
        <div className="space-y-3">
          {visible.map((m) => (
            <div key={m.id} className="border border-zinc-200 rounded-lg p-3 text-sm bg-zinc-50">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="bg-zinc-200 rounded px-1.5 py-0.5 text-[10px] uppercase">{m.exercise.language === 'de' ? 'DE' : 'FR'}</span>
                <span className="font-medium">{m.exercise.prompt}</span>
                {m.mastered && <span className="text-[10px] bg-emerald-100 text-emerald-800 rounded px-1.5 py-0.5">mastered ✓</span>}
                <button
                  onClick={() => update((s) => { s.mistakes = s.mistakes.filter((x) => x.id !== m.id); })}
                  className="ml-auto text-zinc-400 hover:text-red-600 text-xs"
                >
                  ✕
                </button>
              </div>
              <p className="text-xs mt-1">
                Your answer: <span className="text-red-700">{m.yourAnswer || '—'}</span> · Correct:{' '}
                <span className="text-emerald-700 font-medium">{m.exercise.answer}</span>
              </p>
              {m.exercise.explanation && <p className="text-xs text-zinc-600 mt-1"><b>{m.exercise.language === 'de' ? 'Erklärung' : 'Explication'}:</b> {m.exercise.explanation}</p>}
              {m.exercise.examples.length > 0 && (
                <ul className="list-disc list-inside text-xs text-zinc-600 mt-1 space-y-0.5">
                  {m.exercise.examples.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              )}
              <div className="flex gap-2 mt-2 flex-wrap">
                <input
                  value={m.rewrite}
                  onChange={(e) => update((s) => { const x = s.mistakes.find((y) => y.id === m.id); if (x) x.rewrite = e.target.value; })}
                  placeholder={m.exercise.language === 'de' ? 'Schreibe den Satz selbst richtig…' : 'Écris la phrase correctement…'}
                  className="flex-1 min-w-[160px] text-xs border border-zinc-300 rounded-lg px-2 py-1.5 bg-white"
                />
                <button
                  onClick={() => update((s) => { const x = s.mistakes.find((y) => y.id === m.id); if (x) x.mastered = !x.mastered; })}
                  className="text-xs px-2.5 py-1.5 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50"
                >
                  {m.mastered ? 'Undo mastered' : 'Mark mastered ✓'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
