import React, { useState } from 'react';
import type { AppState, Language, Screen } from './lib/types';
import { LANGUAGES, LEVELS } from './lib/types';
import { loadState, saveState } from './lib/store';
import type { RoundSpec } from './lib/round';
import { Home } from './screens/Home';
import { Arena } from './screens/Arena';
import { MyWords } from './screens/MyWords';
import { Stats } from './screens/Stats';
import { Notebook } from './screens/Notebook';

const NAV: { id: Screen; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'arena', label: 'Rep Sprint' },
  { id: 'mywords', label: 'My Words' },
  { id: 'stats', label: 'Stats' },
  { id: 'notebook', label: 'Notebook' },
];

export default function App(): React.ReactElement {
  const [state, setState] = useState<AppState>(() => loadState());
  const [tab, setTab] = useState<Screen>('home');
  const [arenaSpec, setArenaSpec] = useState<RoundSpec | null>(null);

  const update = (fn: (s: AppState) => void) => {
    setState((prev) => {
      const next = JSON.parse(JSON.stringify(prev)) as AppState;
      fn(next);
      saveState(next);
      return next;
    });
  };

  const startArena = (spec: RoundSpec) => {
    setArenaSpec(spec);
    setTab('arena');
  };

  const screen: Screen = tab === 'arena' && !arenaSpec ? 'home' : tab;

  return (
    <div className="h-full flex flex-col">
      <header className="bg-white border-b border-zinc-200 px-4 py-2 flex items-center gap-3 flex-wrap sticky top-0 z-20">
        <h1 className="font-bold text-lg mr-1">Schrift &amp; Plume</h1>
        <nav className="flex rounded-lg border border-zinc-200 overflow-hidden text-sm">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => {
                if (n.id === 'arena' && !arenaSpec) {
                  setArenaSpec({ mode: 'sprint' });
                }
                setTab(n.id);
              }}
              className={`px-3 py-1.5 ${screen === n.id ? 'bg-blue-600 text-white' : 'bg-white hover:bg-zinc-50'}`}
            >
              {n.label}
            </button>
          ))}
        </nav>
        <div className="flex rounded-lg border border-zinc-200 overflow-hidden text-xs ml-auto">
          {LANGUAGES.map((l) => (
            <button
              key={l.id}
              onClick={() => update((s) => { s.language = l.id as Language; })}
              className={`px-2.5 py-1.5 ${state.language === l.id ? 'bg-zinc-800 text-white' : 'bg-white hover:bg-zinc-50'}`}
            >
              {l.label}
            </button>
          ))}
        </div>
        <select
          value={state.level}
          onChange={(e) => update((s) => { s.level = e.target.value; })}
          className="text-xs border border-zinc-200 rounded-lg px-2 py-1.5 bg-white"
          title="Level"
        >
          {LEVELS.map((l) => (
            <option key={l} value={l}>{l === 'All' ? 'All (A1–C2)' : l}</option>
          ))}
        </select>
      </header>

      <main className="flex-1 overflow-y-auto p-4">
        {screen === 'home' && <Home state={state} update={update} onStart={startArena} />}
        {screen === 'arena' && arenaSpec && (
          <Arena
            state={state}
            update={update}
            spec={arenaSpec}
            onExit={() => {
              setArenaSpec(null);
              setTab('home');
            }}
          />
        )}
        {screen === 'mywords' && <MyWords state={state} update={update} onStart={startArena} />}
        {screen === 'stats' && <Stats state={state} update={update} onStart={startArena} />}
        {screen === 'notebook' && <Notebook state={state} update={update} />}
      </main>
    </div>
  );
}
