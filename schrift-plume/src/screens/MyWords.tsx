import React, { useState } from 'react';
import type { AppState } from '../lib/types';
import { uid } from '../lib/store';
import type { RoundSpec } from '../lib/round';

interface Props {
  state: AppState;
  update: (fn: (s: AppState) => void) => void;
  onStart: (spec: RoundSpec) => void;
}

export function MyWords({ state, update, onStart }: Props): React.ReactElement {
  const lang = state.language;
  const [native, setNative] = useState('');
  const [target, setTarget] = useState('');
  const words = state.myWords.filter((w) => w.language === lang);

  const add = () => {
    if (!native.trim() || !target.trim()) return;
    update((s) => {
      s.myWords.unshift({ id: uid(), language: lang, target: target.trim(), native: native.trim(), addedAt: Date.now() });
      s.today = { ...s.today };
      // quest counter
      const q = s.quests.find((q) => q.id === 'q-words');
      if (q && !q.done) {
        q.progress = Math.min(q.target, s.today.myWordsAdded + 1);
        s.today.myWordsAdded += 1;
        if (q.progress >= q.target) {
          q.done = true;
          s.xp += 50;
        }
      }
    });
    setNative('');
    setTarget('');
  };

  return (
    <div className="max-w-3xl mx-auto w-full space-y-4">
      <div className="bg-white border border-zinc-200 rounded-xl p-5">
        <h2 className="font-bold text-lg mb-1">My Words — {lang === 'de' ? 'German' : 'French'}</h2>
        <p className="text-xs text-zinc-500 mb-3">Your personal words are mixed into every Sprint round automatically.</p>
        <div className="flex gap-2 flex-wrap">
          <input
            value={native}
            onChange={(e) => setNative(e.target.value)}
            placeholder="English / native"
            className="flex-1 min-w-[140px] text-sm border border-zinc-300 rounded-lg px-2 py-2"
          />
          <input
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && add()}
            placeholder={lang === 'de' ? 'Deutsches Wort' : 'Mot français'}
            className="flex-1 min-w-[140px] text-sm border border-zinc-300 rounded-lg px-2 py-2"
          />
          <button onClick={add} className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700">
            + Add
          </button>
          <button
            onClick={() => onStart({ mode: 'sprint', myWordsOnly: true, count: Math.max(5, words.length) })}
            disabled={words.length === 0}
            className="px-3 py-2 rounded-lg border border-zinc-300 bg-white text-sm hover:bg-zinc-50 disabled:opacity-40"
          >
            🎯 Drill My Words ({words.length})
          </button>
        </div>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl p-4">
        {words.length === 0 && <p className="text-sm text-zinc-400">No words yet — add your first one above.</p>}
        <ul className="divide-y divide-zinc-100">
          {words.map((w) => (
            <li key={w.id} className="flex items-center gap-2 py-2 text-sm">
              <span className="font-medium">{w.target}</span>
              <span className="text-zinc-400">=</span>
              <span className="text-zinc-600">{w.native}</span>
              <button
                onClick={() => update((s) => { s.myWords = s.myWords.filter((x) => x.id !== w.id); })}
                className="ml-auto text-zinc-400 hover:text-red-600 text-xs"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
