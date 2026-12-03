import React, { useState } from 'react';
import type { AppState } from '../lib/types';
import { uid } from '../lib/store';

interface Props {
  state: AppState;
  update: (fn: (s: AppState) => void) => void;
}

export function Notebook({ state, update }: Props): React.ReactElement {
  const lang = state.language;
  const [text, setText] = useState('');
  const notes = state.notebook.filter((n) => n.language === lang);

  const add = () => {
    if (!text.trim()) return;
    update((s) => {
      s.notebook.unshift({ id: uid(), language: lang, text: text.trim(), createdAt: Date.now() });
      s.today.notesAdded += 1;
    });
    setText('');
  };

  return (
    <div className="max-w-3xl mx-auto w-full space-y-4">
      <div className="bg-white border border-zinc-200 rounded-xl p-5">
        <h2 className="font-bold text-lg mb-1">Notebook — {lang === 'de' ? 'German' : 'French'}</h2>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) add();
          }}
          placeholder={lang === 'de' ? 'Sätze, die du dir merken willst… (Ctrl+Enter)' : 'Des phrases à retenir… (Ctrl+Entrée)'}
          className="w-full min-h-[90px] text-sm border border-zinc-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300"
        />
        <button onClick={add} className="mt-2 px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700">
          + Save note
        </button>
      </div>
      <div className="bg-white border border-zinc-200 rounded-xl p-4">
        {notes.length === 0 && <p className="text-sm text-zinc-400">Nothing here yet.</p>}
        <ul className="space-y-2">
          {notes.map((n) => (
            <li key={n.id} className="flex items-start gap-2 bg-zinc-50 border border-zinc-100 rounded-lg p-3 text-sm">
              <span className="flex-1 whitespace-pre-wrap">{n.text}</span>
              <button
                onClick={() => update((s) => { s.notebook = s.notebook.filter((x) => x.id !== n.id); })}
                className="text-zinc-400 hover:text-red-600 text-xs"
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
