import type { Exercise, Language } from './types';
import {
  ADJS_FR,
  NOUNS,
  PREPS_DE,
  SUBJ_FR,
  VERBS_DE,
  VERBS_FR,
  VOCAB_DOMAINS,
  levelIdx,
  levelOk,
} from './banks';

let n = 0;
const uid = () => `loc-${Date.now().toString(36)}-${++n}-${Math.floor(Math.random() * 1e6).toString(36)}`;

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function sample<T>(arr: T[], count: number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, count);
}

function byLevel<T extends { level: string }>(arr: T[], level: string): T[] {
  const filtered = arr.filter((e) => levelOk(e.level, level));
  return filtered.length ? filtered : arr;
}

function opts4(answer: string, pool: string[]): string[] {
  const others = [...new Set(pool.filter((p) => p && p !== answer))];
  const d = sample(others, 3);
  while (d.length < 3) d.push(answer);
  return sample([answer, ...d], 4);
}

function fillExamples(examples: string[], fallback: string): string[] {
  const out = [...examples];
  let i = 0;
  while (out.length < 4) out.push(fallback + (i++ > 0 ? ` (${i + 1})` : ''));
  return out.slice(0, 4);
}

// ---------------------------------------------------------------- vocab ----

export function localVocabTheme(language: Language, level: string, exclude: string[] = []): { theme: string; items: Exercise[] } {
  let pool = VOCAB_DOMAINS[language].filter((d) => !d.names.some((nm) => exclude.includes(nm)));
  if (!pool.length) pool = VOCAB_DOMAINS[language];
  // level adaptation: only domains that contain words at/below the chosen level,
  // preferring domains that also have words near that level
  if (level && level !== 'All') {
    const li = levelIdx(level);
    const eligible = pool.filter((d) => d.words.some((w) => levelIdx(w.level) <= li));
    const preferred = eligible.filter((d) => d.words.some((w) => levelIdx(w.level) >= Math.max(0, li - 1)));
    if (preferred.length) pool = preferred;
    else if (eligible.length) pool = eligible;
  }
  const domain = pick(pool);
  const theme = pick(domain.names);
  const words = byLevel(domain.words, level);
  const chosen = sample(words, Math.min(8, words.length));
  const allAnswers = domain.words.map((w) => w.target);
  const instruction = language === 'de' ? 'Übersetze ins Deutsche.' : 'Traduis en français.';
  const items: Exercise[] = chosen.map((w) => ({
    id: uid(),
    kind: 'vocab',
    language,
    format: 'translate',
    prompt: w.en,
    instruction,
    options: opts4(w.target, allAnswers),
    answer: w.target,
    accepted: [w.target],
    explanation:
      language === 'de'
        ? `„${w.target}“ gehört zum Thema „${theme}“. Merke dir die Bedeutung im Kontext.`
        : `« ${w.target} » appartient au thème « ${theme} ». retiens le sens dans ce contexte.`,
    examples: fillExamples(
      language === 'de'
        ? [`„${w.target}“ ist ein wichtiges Wort zum Thema „${theme}“.`, `Kennst du „${w.target}“?`, `Ich lerne gerade „${w.target}“.`, `„${w.target}“ kommt oft im Alltag vor.`]
        : [`« ${w.target} » fait partie du thème « ${theme} ».`, `Connais-tu « ${w.target} » ?`, `J’apprends « ${w.target} » en ce moment.`, `« ${w.target} » revient souvent au quotidien.`],
      w.target,
    ),
    theme,
    level: w.level,
  }));
  return { theme, items };
}

// -------------------------------------------------------------- grammar ----

const DE_PRON = ['ich', 'du', 'er', 'wir', 'ihr', 'sie'];
const FR_PRON = ['je', 'tu', 'il', 'nous', 'vous', 'ils'];

function grammarEx(o: {
  language: Language;
  format: Exercise['format'];
  prompt: string;
  instruction: string;
  answer: string;
  options: string[];
  explanation: string;
  examples: string[];
  subtheme: string;
  level: string;
}): Exercise {
  return {
    id: uid(),
    kind: 'grammar',
    format: o.format,
    language: o.language,
    prompt: o.prompt,
    instruction: o.instruction,
    options: opts4(o.answer, o.options),
    answer: o.answer,
    accepted: [o.answer],
    explanation: o.explanation,
    examples: fillExamples(o.examples, o.prompt),
    subtheme: o.subtheme,
    level: o.level,
  };
}

export function localGrammarDrills(language: Language, subtheme: string, level: string, count: number): Exercise[] {
  const out: Exercise[] = [];
  const push = (e: Exercise) => out.push(e);
  const seen = new Set<string>();
  const add = (e: Exercise) => {
    if (!seen.has(e.prompt)) {
      seen.add(e.prompt);
      push(e);
    }
  };

  if (language === 'de') {
    const nouns = byLevel(NOUNS.de, level);
    const verbs = byLevel(VERBS_DE, level);
    const subId = subtheme.toLowerCase();
    if (subId.includes('artikel')) {
      for (let i = 0; i < count; i++) {
        const noun = pick(nouns);
        const casus = pick(['Nominativ', 'Akkusativ'] as const);
        const art = casus === 'Akkusativ' && noun.art === 'der' ? 'den' : noun.art;
        const prompt = casus === 'Akkusativ' ? `Ich sehe ___ ${noun.word}.` : `___ ${noun.word} steht auf dem Tisch.`;
        add(
          grammarEx({
            language, format: 'gap', prompt, instruction: 'Wähle den richtigen Artikel.',
            answer: casus === 'Akkusativ' ? art : noun.art,
            options: ['der', 'die', 'das', 'den', 'dem', 'des'],
            explanation: `„${noun.word}“ ist ${noun.art === 'der' ? 'maskulin' : noun.art === 'die' ? 'feminin' : 'sächlich'} (${noun.art} ${noun.word}); im ${casus} heißt es „${casus === 'Akkusativ' ? art : noun.art}“.`,
            examples: [`${noun.art === 'die' ? 'Die' : noun.art === 'das' ? 'Das' : 'Der'} ${noun.word} ist neu.`, `Ich kaufe ${casus === 'Akkusativ' && noun.art === 'der' ? 'den' : noun.art} ${noun.word}.`, `Wo ist ${noun.art === 'die' ? 'die' : noun.art === 'das' ? 'das' : 'der'} ${noun.word}?`, `Auf dem Tisch liegt ${noun.art} ${noun.word}.`],
            subtheme, level: noun.level,
          }),
        );
      }
    } else if (subId.includes('präsens') || subId.includes('konjugation')) {
      for (let i = 0; i < count; i++) {
        const v = pick(verbs);
        const pi = Math.floor(Math.random() * 6);
        add(
          grammarEx({
            language, format: 'gap', prompt: `${DE_PRON[pi].replace('ich', 'Ich')} ___ (${v.inf}).`, instruction: 'Wähle die richtige Form.',
            answer: v.forms[pi], options: v.forms,
            explanation: `„${v.inf}“ konjugiert man: ${v.forms.join(', ')} (ich, du, er, wir, ihr, sie).`,
            examples: [`Ich ${v.forms[0]} gern.`, `Du ${v.forms[1]} oft.`, `Er ${v.forms[2]} heute.`, `Wir ${v.forms[3]} zusammen.`],
            subtheme, level: v.level,
          }),
        );
      }
    } else if (subId.includes('trennbar')) {
      const seps = verbs.filter((v) => v.sep);
      for (let i = 0; i < count; i++) {
        const v = pick(seps.length ? seps : verbs);
        const pi = Math.floor(Math.random() * 6);
        const base = v.forms[pi];
        const main = v.sep ? base.replace(` ${v.sep}`, '') : base;
        add(
          grammarEx({
            language, format: 'gap', prompt: `${DE_PRON[pi].replace('ich', 'Ich')} ___ morgen ___ (${v.inf}).`, instruction: 'Wähle die richtige Form.',
            answer: `${main} ${v.sep ?? ''}`.trim(), options: [v.forms[pi], main, v.sep ? `${v.sep}${main}` : main, `${main} ${v.sep ?? ''}`.trim()],
            explanation: v.sep
              ? `„${v.inf}“ ist trennbar: Im Hauptsatz steht das Verb an Position 2 („${main}“), die Vorsilbe „${v.sep}“ am Satzende.`
              : `„${v.inf}“ wird nicht getrennt: „${v.forms[pi]}“.`,
            examples: [`Ich ${v.sep ? `${v.forms[0].replace(` ${v.sep}`, '')} ${v.sep}` : v.forms[0]} jeden Tag.`, `Wann ${v.sep ? `${v.forms[2].replace(` ${v.sep}`, '')} er ${v.sep}` : `ist er ${v.inf}`}?`, `Wir ${v.sep ? v.forms[3].replace(` ${v.sep}`, '') + ' ' + v.sep : v.forms[3]}.`, `Sie ${v.sep ? v.forms[5].replace(` ${v.sep}`, '') + ' ' + v.sep : v.forms[5]}.`],
            subtheme, level: v.level,
          }),
        );
      }
    } else if (subId.includes('perfekt')) {
      const withPart = verbs.filter((v) => v.part);
      for (let i = 0; i < count; i++) {
        const v = pick(withPart);
        const aux = v.aux === 'sein' ? 'bin' : 'habe';
        add(
          grammarEx({
            language, format: 'gap', prompt: `Ich ___ gestern ___ (${v.inf}).`, instruction: 'Wähle die richtige Form.',
            answer: `${aux} ${v.part}`, options: [`${aux} ${v.part}`, `${v.aux === 'sein' ? 'habe' : 'bin'} ${v.part}`, `${aux} ${v.inf}`, `hat ${v.part}`],
            explanation: `„${v.inf}“ bildet das Perfekt mit „${v.aux}“ + Partizip II „${v.part}“: ich ${aux} … ${v.part}.`,
            examples: [`Ich ${aux} das Buch ${v.part}.`, `Er ${v.aux === 'sein' ? 'ist' : 'hat'} gestern ${v.part}.`, `Wir ${v.aux === 'sein' ? 'sind' : 'haben'} … ${v.part}.`, `Hast du das schon ${v.part}?`],
            subtheme, level: v.level,
          }),
        );
      }
    } else if (subId.includes('kasus') || subId.includes('präposition')) {
      const preps = byLevel(PREPS_DE, level);
      for (let i = 0; i < count; i++) {
        const p = pick(preps);
        add(
          grammarEx({
            language, format: 'gap', prompt: p.frame, instruction: 'Wähle die richtige Präposition + Form.',
            answer: p.answer, options: PREPS_DE.map((x) => x.answer),
            explanation: `„${p.prep}“ verlangt den ${p.kasus}: „${p.prep}“ + ${p.kasus === 'Dativ' ? 'Dativ' : 'Akkusativ'}. Hier: „${p.answer}“.`,
            examples: p.ex,
            subtheme, level: p.level,
          }),
        );
      }
    } else if (subId.includes('konjunktiv')) {
      const templates = [
        { prompt: '___ ich Zeit, ___ ich reisen.', answer: 'Hätte … würde', opts: ['Hätte … würde', 'Habe … würde', 'Hätte … hätte', 'Wäre … würde'], ex: '„Hätte … würde + Infinitiv“ drückt irreale Bedingungen aus.', examples: ['Hätte ich Geld, würde ich reisen.', 'Wäre ich reich, würde ich ein Haus kaufen.', 'Hätte er Zeit, würde er kommen.', 'Würde es regnen, blieben wir zu Hause.'] },
        { prompt: 'Wenn ich das ___ (wissen), sagte ich es dir.', answer: 'wüsste', opts: ['wüsste', 'weiß', 'wissen', 'wusste'], ex: 'Im Nebensatz mit „wenn“ steht das Verb am Ende im Konjunktiv II.', examples: ['Wüsste ich die Antwort, gäbe ich sie dir.', 'Käme er früher, könnten wir essen.', 'Wüsstest du es, würdest du es sagen?', 'Hättest du gefragt, hätte ich geantwortet.'] },
        { prompt: '___ ich doch nur mehr verdient!', answer: 'Hätte', opts: ['Hätte', 'Habe', 'War', 'Bin'], ex: '„Hätte …“ am Satzanfang = irrealer Wunsch in der Vergangenheit.', examples: ['Hätte ich doch studiert!', 'Hättest du doch angerufen!', 'Hätte sie nur zugehört!', 'Hätten wir nur gewonnen!'] },
      ];
      for (let i = 0; i < count; i++) {
        const t = pick(templates);
        add(grammarEx({ language, format: 'gap', prompt: t.prompt, instruction: 'Wähle die richtige Form.', answer: t.answer, options: t.opts, explanation: t.ex, examples: t.examples, subtheme, level: 'B2' }));
      }
    } else {
      // generic/custom topic: article + verb mix
      for (let i = 0; i < count; i++) {
        if (i % 2 === 0) {
          const noun = pick(nouns);
          add(grammarEx({ language, format: 'gap', prompt: `Ich kaufe ___ ${noun.word}.`, instruction: 'Wähle den richtigen Artikel.', answer: noun.art === 'der' ? 'einen' : noun.art === 'die' ? 'eine' : 'ein', options: ['ein', 'eine', 'einen', 'eines'], explanation: `„${noun.word}“ ist ${noun.art} ${noun.word} — der unbestimmte Artikel im Akkusativ.`, examples: [`Ich kaufe ${noun.art === 'der' ? 'einen' : noun.art === 'die' ? 'eine' : 'ein'} ${noun.word}.`, `Wo ist ${noun.art} ${noun.word}?`, `${noun.art === 'die' ? 'Die' : noun.art === 'das' ? 'Das' : 'Der'} ${noun.word} ist teuer.`, `Gibt es hier ${noun.art} ${noun.word}?`], subtheme, level: noun.level }));
        } else {
          const v = pick(verbs);
          const pi = Math.floor(Math.random() * 6);
          add(grammarEx({ language, format: 'gap', prompt: `${DE_PRON[pi].replace('ich', 'Ich')} ___ (${v.inf}).`, instruction: 'Wähle die richtige Form.', answer: v.forms[pi], options: v.forms, explanation: `„${v.inf}“: ${v.forms.join(', ')}.`, examples: [`Ich ${v.forms[0]}.`, `Du ${v.forms[1]}.`, `Er ${v.forms[2]}.`, `Wir ${v.forms[3]}.`], subtheme, level: v.level }));
        }
      }
    }
  } else {
    // french
    const nouns = byLevel(NOUNS.fr, level);
    const verbs = byLevel(VERBS_FR, level);
    const subId = subtheme.toLowerCase();
    if (subId.includes('article')) {
      for (let i = 0; i < count; i++) {
        const noun = pick(nouns);
        const isDef = Math.random() < 0.5;
        const prompt = isDef ? `___ ${noun.word} est sur la table.` : `J’achète ___ ${noun.word}.`;
        const answer = isDef ? `${noun.art}${noun.art === 'l’' ? '' : ''}${noun.word.startsWith('eau') ? '' : ''}${noun.art === 'l’' ? '' : ''}${noun.word}` : noun.art === 'le' || noun.art === 'l’' ? 'un' : noun.art === 'les' ? 'des' : 'une';
        const defAnswer = noun.art === 'l’' ? `L’${noun.word}` : `${noun.art === 'le' ? 'Le' : noun.art === 'les' ? 'Les' : 'La'} ${noun.word}`;
        add(grammarEx({
          language, format: 'gap', prompt, instruction: 'Choisis le bon article.',
          answer: isDef ? defAnswer : answer,
          options: [`Le ${noun.word}`, `La ${noun.word}`, `L’${noun.word}`, `Les ${noun.word}`, 'un', 'une', 'des'],
          explanation: `« ${noun.word} » est ${noun.art === 'le' || noun.art === 'l’' ? 'masculin' : noun.art === 'les' ? 'pluriel' : 'féminin'} : article ${noun.art === 'les' ? 'les' : noun.art} ${noun.word}.`,
          examples: [`J’aime ${noun.art === 'l’' ? `l’${noun.word}` : `${noun.art} ${noun.word}`}.`, `Où est ${noun.art === 'l’' ? `l’${noun.word}` : `${noun.art} ${noun.word}`} ?`, `Voilà ${noun.art === 'l’' ? `l’${noun.word}` : `${noun.art} ${noun.word}`}.`, `Il y a ${noun.art === 'l’' ? `un/une` : `${noun.art} ${noun.word}`} ici.`],
          subtheme, level: noun.level,
        }));
      }
    } else if (subId.includes('subjonctif')) {
      const triggers = [
        { t: 'Il faut que', pronIdx: [1, 5] },
        { t: 'Je veux que', pronIdx: [2, 1] },
        { t: 'Bien que', pronIdx: [2, 0] },
        { t: 'Je doute que', pronIdx: [2, 1] },
        { t: 'Il est important que', pronIdx: [3] },
        { t: 'Avant que', pronIdx: [1] },
      ];
      const subjs = byLevel(SUBJ_FR, level);
      for (let i = 0; i < count; i++) {
        const v = pick(subjs);
        const tr = pick(triggers);
        const pi = pick(tr.pronIdx);
        const raw = FR_PRON[pi];
        const pron = tr.t.endsWith('que') && (raw === 'il' || raw === 'elle') ? `qu’${raw}` : raw;
        add(grammarEx({
          language, format: 'gap', prompt: `${tr.t} ${pron} ___ (${v.inf}).`, instruction: 'Choisis la bonne forme du subjonctif.',
          answer: v.subj[pi], options: [...v.subj, ...VERBS_FR.find((x) => x.inf === v.inf)?.forms ?? []],
          explanation: `Après « ${tr.t} », on emploie le subjonctif. « ${v.inf} » au subjonctif : ${v.subj.join(', ')}.`,
          examples: [`Il faut que je ${v.subj[0]}.`, `Il faut que tu ${v.subj[1]}.`, `Il faut qu’il ${v.subj[2]}.`, `Il faut que nous ${v.subj[3]}.`],
          subtheme, level: v.level,
        }));
      }
    } else if (subId.includes('-er') || subId.includes('présent')) {
      for (let i = 0; i < count; i++) {
        const v = pick(verbs.filter((x) => x.inf.length > 0));
        const pi = Math.floor(Math.random() * 6);
        const pron = FR_PRON[pi];
        add(grammarEx({
          language, format: 'gap', prompt: `${pron === 'je' ? 'J’' : pron.charAt(0).toUpperCase() + pron.slice(1)} ___ (${v.inf}) tous les jours.`, instruction: 'Choisis la bonne forme.',
          answer: v.forms[pi], options: v.forms,
          explanation: `« ${v.inf} » au présent : ${v.forms.join(', ')} (je, tu, il, nous, vous, ils).`,
          examples: [`Je ${v.forms[0]}.`, `Tu ${v.forms[1]}.`, `Il ${v.forms[2]}.`, `Nous ${v.forms[3]}.`],
          subtheme, level: v.level,
        }));
      }
    } else if (subId.includes('être') || subId.includes('avoir')) {
      for (let i = 0; i < count; i++) {
        const useEtre = Math.random() < 0.5;
        const v = useEtre ? VERBS_FR.find((x) => x.inf === 'être')! : VERBS_FR.find((x) => x.inf === 'avoir')!;
        const pi = Math.floor(Math.random() * 6);
        const pron = FR_PRON[pi];
        const subj = ['nous sommes fatigués', 'elle a deux frères', 'je suis étudiant', 'ils ont une maison', 'tu as raison', 'vous êtes en retard'][Math.floor(Math.random() * 6)];
        add(grammarEx({
          language, format: 'gap', prompt: `${pron === 'je' ? 'J’' : pron.charAt(0).toUpperCase() + pron.slice(1)} ___ (${v.inf}) : ${subj}.`, instruction: 'Choisis la bonne forme.',
          answer: v.forms[pi], options: v.forms,
          explanation: `« ${v.inf} » est irrégulier : ${v.forms.join(', ')}.`,
          examples: [`Je ${v.forms[0]}.`, `Tu ${v.forms[1]}.`, `Il/elle ${v.forms[2]}.`, `Nous ${v.forms[3]}.`],
          subtheme, level: 'A1',
        }));
      }
    } else if (subId.includes('passé')) {
      const withPart = verbs.filter((v) => v.part);
      for (let i = 0; i < count; i++) {
        const v = pick(withPart);
        const aux = v.aux === 'être' ? "suis" : "j’ai";
        const part = v.aux === 'être' && v.part.endsWith('é') ? `${v.part}e` : v.part;
        add(grammarEx({
          language, format: 'gap', prompt: `J’___ (${v.inf}) une pizza hier soir.`, instruction: 'Choisis la bonne forme.',
          answer: `${aux} ${v.part}`, options: [`${aux} ${v.part}`, `${v.aux === 'être' ? "j’ai" : 'je suis'} ${v.part}`, `j’ai ${v.inf}`, `j’${v.part}`],
          explanation: `Le passé composé : auxiliaire « ${v.aux === 'être' ? 'être' : 'avoir'} » + participe passé « ${v.part} »${v.aux === 'être' ? ' (avec accord si féminin)' : ''}.`,
          examples: [`J’ai ${v.part}.`, `Il a ${v.part}.`, `Nous avons ${v.part}.`, `Elle ${v.aux === 'être' ? 'est' : 'a'} ${part}.`],
          subtheme, level: v.level,
        }));
      }
    } else if (subId.includes('adjectif')) {
      const adjs = byLevel(ADJS_FR, level);
      for (let i = 0; i < count; i++) {
        const a = pick(adjs);
        const fem = Math.random() < 0.5;
        const noun = pick(nouns.filter((x) => (x.art === 'la' || x.art === 'l’') === fem));
        const answer = fem ? a.f : a.m;
        add(grammarEx({
          language, format: 'gap', prompt: `C’est ${fem ? 'une' : 'un'} ___ ${noun.word}.`, instruction: 'Choisis la bonne forme de l’adjectif.',
          answer, options: [a.m, a.f, a.mp, `${a.m}e`],
          explanation: `L’adjectif s’accorde en genre et en nombre avec « ${noun.word} » (${fem ? 'féminin' : 'masculin'} singulier) : « ${answer} ».`,
          examples: [`C’est un ${a.m} ${noun.art === 'le' || noun.art === 'l’' ? noun.word : noun.word}.`, `C’est une ${a.f} ${noun.word}.`, `Ce sont des ${a.mp} ${noun.word}s.`, `Elle est ${a.f}.`],
          subtheme, level: a.level,
        }));
      }
    } else {
      for (let i = 0; i < count; i++) {
        const v = pick(verbs);
        const pi = Math.floor(Math.random() * 6);
        const pron = FR_PRON[pi];
        add(grammarEx({
          language, format: 'gap', prompt: `${pron === 'je' ? 'J’' : pron.charAt(0).toUpperCase() + pron.slice(1)} ___ (${v.inf}).`, instruction: 'Choisis la bonne forme.',
          answer: v.forms[pi], options: v.forms,
          explanation: `« ${v.inf} » au présent : ${v.forms.join(', ')}.`,
          examples: [`Je ${v.forms[0]}.`, `Tu ${v.forms[1]}.`, `Il ${v.forms[2]}.`, `Nous ${v.forms[3]}.`],
          subtheme, level: v.level,
        }));
      }
    }
  }
  return out.slice(0, Math.max(count, Math.min(out.length, count)));
}
