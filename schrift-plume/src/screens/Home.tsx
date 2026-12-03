import React, { useState } from 'react';
import type { AppState, ArenaMode } from '../lib/types';
import { GRAMMAR_SUBTHEMES, SEED_VOCAB } from '../lib/seed';
import { genNewVocabTheme } from '../lib/gen';
import { dueEntries } from '../lib/srs';
import type { RoundSpec } from '../lib/round';

interface Props {
  state: AppState;
  update: (fn: (s: AppState) => void) => void;
  onStart: (spec: RoundSpec) => void;
}

export function Home({ state, update, onStart }: Props): React.ReactElement {
  const lang = state.language;
  const pair = state.themePair[lang];
  const [customTopic, setCustomTopic] = useState('');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<number | null>(null);

  React.useEffect(() => {
    let alive = true;
    const poll = async () => {
      try {
        const r = await fetch('/api/assistant/pending');
        if (!r.ok) return;
        const d = await r.json();
        if (alive) setPending(d.pending.length);
      } catch {
        /* server offline */
      }
    };
    void poll();
    const t = setInterval(poll, 4000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);
  const levelFiltered = state.level === 'All' ? GRAMMAR_SUBTHEMES[lang] : GRAMMAR_SUBTHEMES[lang].filter((s) => s.level === state.level);
  const subs = levelFiltered.length ? levelFiltered : GRAMMAR_SUBTHEMES[lang];
  const allSubs = [...subs, ...state.customTopics[lang].map((t) => ({ id: `custom-${t}`, label: t, level: state.level }))];
  const vocabThemes = SEED_VOCAB[lang].map((t) => t.theme);
  const due = dueEntries(state, lang).length;
  const mistakes = state.mistakes.filter((m) => !m.mastered && m.exercise.language === lang).length;
  const best = (m: ArenaMode) => state.highscores[`${lang}:${m}`] ?? 0;

  const shufflePair = () => {
    update((s) => {
      const g = GRAMMAR_SUBTHEMES[lang][Math.floor(Math.random() * GRAMMAR_SUBTHEMES[lang].length)];
      const v = vocabThemes[Math.floor(Math.random() * vocabThemes.length)];
      s.themePair[lang] = { grammar: g.label, vocab: v };
    });
  };

  const newAiVocab = async () => {
    setBusy(true);
    try {
      const exclude = [pair.vocab, ...(state.recentThemes[lang] ?? [])];
      const r = await genNewVocabTheme(lang, state.level, exclude);
      update((s) => {
        s.genCache[`vocab:${lang}:${r.theme}`] = { at: Date.now(), data: r };
        s.themePair[lang].vocab = r.theme;
        s.recentThemes[lang] = [r.theme, ...(s.recentThemes[lang] ?? [])].slice(0, 12);
      });
    } finally {
      setBusy(false);
    }
  };

  const newAiGrammarMix = () => {
    update((s) => {
      for (const key of Object.keys(s.genCache)) {
        if (key.startsWith(`grammar:${lang}:${pair.grammar}:`)) delete s.genCache[key];
      }
    });
    onStart({ mode: 'sprint' });
  };

  const addCustomTopic = () => {
    const t = customTopic.trim();
    if (!t) return;
    update((s) => {
      if (!s.customTopics[lang].includes(t)) s.customTopics[lang].push(t);
      s.themePair[lang].grammar = t;
    });
    setCustomTopic('');
  };

  return (
    <div className="max-w-3xl mx-auto w-full space-y-4">
      <div className="bg-white border border-zinc-200 rounded-xl p-5">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <h2 className="font-bold text-lg">{lang === 'de' ? 'German' : 'French'} AI Arena</h2>
          <span
            className={`text-[11px] rounded-full px-2 py-0.5 border ${
              pending ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-zinc-50 border-zinc-200 text-zinc-500'
            }`}
            title="Live queue of generation requests waiting for the assistant. Answer them in the assistant session: GET /api/assistant/pending then POST /api/assistant/respond { id, payload }"
          >
            {pending === null ? '🤖 assistant: offline' : pending > 0 ? `🤖 assistant: ${pending} request${pending > 1 ? 's' : ''} waiting — ask the assistant to answer` : '🤖 assistant: ready'}
          </span>
        </div>
        <p className="text-xs text-zinc-500 mb-4">
          The assistant (you, in this session) invents and mixes fresh grammar + vocabulary themes every round,
          periodically repeats past themes, and shows a short explanation in the target language plus 4 examples
          after every answer. No external AI API is used.
        </p>

        <div className="mb-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 mb-1">Ready in arena</p>
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="bg-blue-50 border border-blue-200 text-blue-900 rounded-lg px-2.5 py-1">📖 {pair.grammar}</span>
            <span className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-lg px-2.5 py-1">🗂 {pair.vocab}</span>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 mb-3">
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Grammar focus</span>
            <select
              value={pair.grammar}
              onChange={(e) => update((s) => { s.themePair[lang].grammar = e.target.value; })}
              className="mt-1 w-full text-sm border border-zinc-300 rounded-lg px-2 py-2 bg-white"
            >
              <option value="AI Auto-Mix (Surprise me)">AI Auto-Mix (Surprise me)</option>
              {allSubs.map((s) => (
                <option key={s.id} value={s.label}>{s.label}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Vocabulary / queue</span>
            <select
              value={pair.vocab}
              onChange={(e) => update((s) => { s.themePair[lang].vocab = e.target.value; })}
              className="mt-1 w-full text-sm border border-zinc-300 rounded-lg px-2 py-2 bg-white"
            >
              {vocabThemes.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
              {Object.keys(state.genCache)
                .filter((k) => k.startsWith(`vocab:${lang}:`))
                .map((k) => k.split(':')[2])
                .filter((t) => !vocabThemes.includes(t))
                .map((t) => (
                  <option key={t} value={t}>{t} (AI)</option>
                ))}
            </select>
          </label>
        </div>

        <div className="flex gap-2 mb-4">
          <input
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addCustomTopic()}
            placeholder={lang === 'de' ? 'Eigenes Grammatik-Thema (z. B. Konjunktiv II)…' : 'Ton propre sujet de grammaire (ex. Subjonctif passé)…'}
            className="flex-1 text-sm border border-zinc-300 rounded-lg px-2 py-2"
          />
          <button onClick={addCustomTopic} className="text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50">
            + Mix Topic
          </button>
          <button onClick={shufflePair} className="text-sm px-3 py-2 rounded-lg border border-zinc-300 bg-white hover:bg-zinc-50">
            🔀 Shuffle pair
          </button>
          <button
            onClick={() => void newAiVocab()}
            disabled={busy}
            className="text-sm px-3 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50"
          >
            ✨ New AI vocab theme
          </button>
          <button onClick={newAiGrammarMix} className="text-sm px-3 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700">
            🎲 Mix new AI round
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => onStart({ mode: 'sprint' })}
            className="col-span-3 sm:col-span-1 px-3 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
          >
            ▶ Start 15-Line Sprint
          </button>
          <button
            onClick={() => onStart({ mode: 'blitz' })}
            className="px-3 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
          >
            ⚡ 60s Blitz (Best: {best('blitz')})
          </button>
          <button
            onClick={() => onStart({ mode: 'survival' })}
            className="px-3 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
          >
            ❤️ 3-Hearts (Best: {best('survival')})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          [`Reps Today (${lang === 'de' ? 'German' : 'French'})`, state.today.reps],
          ['Current Streak', `${state.streakDays} 🔥`],
          [`Saved Mistakes (${lang === 'de' ? 'German' : 'French'})`, mistakes],
        ].map(([label, value]) => (
          <div key={label as string} className="bg-white border border-zinc-200 rounded-xl p-3">
            <div className="text-xl font-bold">{value}</div>
            <div className="text-[11px] text-zinc-500">{label}</div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl p-4">
        <h3 className="font-semibold text-sm mb-2">Daily quests</h3>
        {state.quests.length === 0 && <p className="text-xs text-zinc-400">No quests today.</p>}
        <div className="space-y-2">
          {state.quests.map((q) => (
            <div key={q.id}>
              <div className="flex justify-between text-xs mb-1">
                <span className={q.done ? 'text-emerald-600' : 'text-zinc-700'}>{q.done ? '✓ ' : ''}{q.label}</span>
                <span className="text-zinc-400">{Math.min(q.progress, q.target)}/{q.target}</span>
              </div>
              <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                <div className={`h-full ${q.done ? 'bg-emerald-500' : 'bg-blue-500'}`} style={{ width: `${(Math.min(q.progress, q.target) / q.target) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-zinc-400 mt-3">Due SRS reviews for this language: {due} — they are mixed into every round automatically.</p>
      </div>
    </div>
  );
}
