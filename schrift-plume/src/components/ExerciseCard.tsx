import React from 'react';
import type { Exercise, InputMode } from '../lib/types';

interface Props {
  ex: Exercise;
  mode: InputMode;
  selected: string | null;
  typed: string;
  onType: (v: string) => void;
  onPick: (opt: string) => void;
  result: 'correct' | 'wrong' | null;
  showFeedback: boolean;
  index?: number;
  total?: number;
  compact?: boolean;
}

const KIND_LABEL: Record<string, string> = {
  grammar: 'Grammar',
  vocab: 'Vocab',
  srs: 'Review',
  mywords: 'My Words',
};

export function ExerciseCard(p: Props): React.ReactElement {
  const { ex } = p;
  const showFb = p.showFeedback && p.result !== null;
  return (
    <div
      className={`bg-white border rounded-xl p-4 sm:p-5 ${
        showFb ? (p.result === 'correct' ? 'border-emerald-400' : 'border-red-400') : 'border-zinc-200'
      }`}
    >
      <div className="flex items-center gap-2 text-xs text-zinc-500 mb-2 flex-wrap">
        {p.index != null && (
          <span className="font-semibold text-zinc-700">
            {p.index + 1}/{p.total}
          </span>
        )}
        <span className="bg-blue-100 text-blue-800 rounded px-1.5 py-0.5">{KIND_LABEL[ex.kind]}</span>
        {ex.subtheme && <span className="bg-zinc-100 rounded px-1.5 py-0.5">{ex.subtheme}</span>}
        {ex.theme && <span className="bg-zinc-100 rounded px-1.5 py-0.5">{ex.theme}</span>}
      </div>

      <p className="text-xs text-zinc-400 mb-1">{ex.instruction}</p>
      <p className="text-lg font-medium mb-4 whitespace-pre-wrap">{ex.prompt}</p>

      {p.mode === 'tap' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ex.options.map((opt, i) => {
            const isSel = p.selected === opt;
            let cls = 'border-zinc-200 hover:border-blue-400 hover:bg-blue-50';
            if (showFb && opt === ex.answer) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900';
            else if (showFb && isSel && p.result === 'wrong') cls = 'border-red-500 bg-red-50 text-red-900';
            else if (isSel) cls = 'border-blue-500 bg-blue-50';
            return (
              <button
                key={i}
                onClick={() => p.onPick(opt)}
                disabled={showFb}
                className={`flex items-center gap-2 text-left border rounded-lg px-3 py-2.5 text-sm transition-colors disabled:cursor-default ${cls}`}
              >
                <kbd className="text-[10px] font-semibold bg-zinc-800 text-white rounded px-1 py-0.5">{i + 1}</kbd>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <input
          value={p.typed}
          onChange={(e) => p.onType(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') p.onPick(p.typed);
          }}
          disabled={showFb}
          placeholder={ex.language === 'de' ? 'Antwort auf Deutsch…' : 'Ta réponse en français…'}
          autoFocus
          className="w-full border border-zinc-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 disabled:bg-zinc-50"
        />
      )}

      {showFb && (
        <div
          className={`mt-4 rounded-lg border p-3 text-sm ${
            p.result === 'correct' ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'
          }`}
        >
          <p className={`font-semibold mb-1 ${p.result === 'correct' ? 'text-emerald-800' : 'text-red-800'}`}>
            {p.result === 'correct'
              ? ex.language === 'de' ? '✓ Richtig!' : '✓ Correct !'
              : ex.language === 'de' ? `✗ Falsch — richtig: „${ex.answer}“` : `✗ Faux — correct : « ${ex.answer} »`}
          </p>
          {ex.explanation && (
            <div className="mb-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
                {ex.language === 'de' ? 'Erklärung' : 'Explication'}
              </p>
              <p className="text-zinc-800">{ex.explanation}</p>
            </div>
          )}
          {ex.examples.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 mb-1">
                {ex.language === 'de' ? 'Beispiele' : 'Exemples'}
              </p>
              <ul className="list-disc list-inside space-y-0.5 text-zinc-700">
                {ex.examples.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
