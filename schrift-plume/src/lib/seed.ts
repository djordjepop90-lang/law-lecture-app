import type { Exercise, GrammarSubtheme, Language } from './types';

let n = 0;
function ex(partial: Omit<Exercise, 'id' | 'options' | 'accepted'> & { options: string[] }): Exercise {
  const { options, ...rest } = partial;
  const opts = [...new Set([rest.answer, ...options])].slice(0, 4);
  while (opts.length < 4) opts.push(rest.answer + (opts.length > 0 ? ' …' : ''));
  return { id: `seed-${++n}`, accepted: [rest.answer], ...rest, options: opts };
}

export const GRAMMAR_SUBTHEMES: Record<Language, GrammarSubtheme[]> = {
  de: [
    { id: 'de-artikel', label: 'Artikel (der/die/das)', level: 'A1' },
    { id: 'de-praesens', label: 'Präsens: Verbkonjugation', level: 'A1' },
    { id: 'de-trennbar', label: 'Trennbare Verben', level: 'A2' },
    { id: 'de-perfekt', label: 'Perfekt mit haben/sein', level: 'A2' },
    { id: 'de-kasus-praep', label: 'Kasus & Präpositionen', level: 'B1' },
    { id: 'de-konjunktiv2', label: 'Konjunktiv II', level: 'B2' },
  ],
  fr: [
    { id: 'fr-articles', label: 'Articles (le/la/les)', level: 'A1' },
    { id: 'fr-er', label: 'Présent des verbes en -er', level: 'A1' },
    { id: 'fr-etre-avoir', label: 'Être & avoir', level: 'A1' },
    { id: 'fr-passe', label: 'Passé composé', level: 'A2' },
    { id: 'fr-adjectifs', label: 'Adjectifs (place & accord)', level: 'A2' },
    { id: 'fr-subjonctif', label: 'Subjonctif présent', level: 'B2' },
  ],
};

export const SEED_GRAMMAR: Record<string, Exercise[]> = {
  'de-artikel': [
    ex({
      kind: 'grammar', language: 'de', format: 'gap', subtheme: 'Artikel (der/die/das)', level: 'A1',
      prompt: 'Ich kaufe ___ Buch.', instruction: 'Wähle den richtigen Artikel.',
      answer: 'ein', options: ['eine', 'einen', 'einem'],
      explanation: '„Buch“ ist sächlich (das Buch), also Nominativ/Akkusativ „ein“.',
      examples: ['Ich lese ein Buch.', 'Das ist ein neues Buch.', 'Er hat ein Buch gekauft.', 'Ein Buch liegt auf dem Tisch.'],
    }),
    ex({
      kind: 'grammar', language: 'de', format: 'gap', subtheme: 'Artikel (der/die/das)', level: 'A1',
      prompt: '___ Sonne scheint heute.', instruction: 'Wähle den richtigen Artikel.',
      answer: 'Die', options: ['Der', 'Das', 'Den'],
      explanation: '„Sonne“ ist feminin (die Sonne), also „die“.',
      examples: ['Die Sonne ist warm.', 'Die Sonne geht im Osten auf.', 'Im Sommer scheint die Sonne oft.', 'Die Sonne blendet.'],
    }),
    ex({
      kind: 'grammar', language: 'de', format: 'error', subtheme: 'Artikel (der/die/das)', level: 'A1',
      prompt: 'Ich sehe der Mann.', instruction: 'Finde und korrigiere den Fehler.',
      answer: 'Ich sehe den Mann.', options: ['Ich sehe die Mann.', 'Ich sehe das Mann.', 'Ich sehe dem Mann.'],
      explanation: 'Nach „sehen“ (Akkusativ) steht der maskuline Artikel „den“.',
      examples: ['Ich sehe den Hund.', 'Sie sieht den Film.', 'Wir besuchen den Park.', 'Er liest den Brief.'],
    }),
  ],
  'de-praesens': [
    ex({
      kind: 'grammar', language: 'de', format: 'gap', subtheme: 'Präsens: Verbkonjugation', level: 'A1',
      prompt: 'Er ___ (kommen) aus Berlin.', instruction: 'Wähle die richtige Form.',
      answer: 'kommt', options: ['kommen', 'kommst', 'komme'],
      explanation: '„kommen“: ich komme, du kommst, er/sie/es kommt.',
      examples: ['Ich komme später.', 'Du kommst aus Frankreich.', 'Sie kommt morgen.', 'Wir kommen zusammen.'],
    }),
    ex({
      kind: 'grammar', language: 'de', format: 'gap', subtheme: 'Präsens: Verbkonjugation', level: 'A1',
      prompt: 'Wir ___ (sein) müde.', instruction: 'Wähle die richtige Form.',
      answer: 'sind', options: ['ist', 'seid', 'bin'],
      explanation: '„sein“ ist unregelmäßig: ich bin, du bist, er ist, wir sind.',
      examples: ['Ich bin müde.', 'Du bist nett.', 'Er ist krank.', 'Ihr seid schnell.'],
    }),
    ex({
      kind: 'grammar', language: 'de', format: 'error', subtheme: 'Präsens: Verbkonjugation', level: 'A1',
      prompt: 'Sie gehen ins Kino.', instruction: 'Finde und korrigiere den Fehler.',
      answer: 'Sie geht ins Kino.', options: ['Sie gehen ins Kino gut.', 'Sie gehe ins Kino.', 'Sie gehst ins Kino.'],
      explanation: '„gehen“: er/sie/es geht (mit Umlaut-Wechsel nicht, aber „geht“).',
      examples: ['Er geht zur Arbeit.', 'Sie geht einkaufen.', 'Es geht mir gut.', 'Wir gehen spazieren.'],
    }),
  ],
  'de-trennbar': [
    ex({
      kind: 'grammar', language: 'de', format: 'gap', subtheme: 'Trennbare Verben', level: 'A2',
      prompt: 'Ich ___ morgen ___ (anrufen).', instruction: 'Wähle die richtige Form.',
      answer: 'rufe an', options: ['anrufe', 'rufe ... an', 'anrufe ... an'],
      explanation: 'Trennbare Verben: im Hauptsatz steht das Verb an Position 2, die Vorsilbe am Ende.',
      examples: ['Er ruft seine Mutter an.', 'Wir fahren um 8 Uhr ab.', 'Sie steht um 7 Uhr auf.', 'Der Zug kommt um 9 Uhr an.'],
    }),
    ex({
      kind: 'grammar', language: 'de', format: 'error', subtheme: 'Trennbare Verben', level: 'A2',
      prompt: 'Er aufsteht um sieben Uhr.', instruction: 'Finde und korrigiere den Fehler.',
      answer: 'Er steht um sieben Uhr auf.', options: ['Er steht auf um sieben Uhr auf.', 'Er aufsteht um sieben Uhr.', 'Er steht um sieben Uhr aufsteht.'],
      explanation: '„aufstehen“ trennt sich: „Er steht … auf“.',
      examples: ['Ich stehe früh auf.', 'Du stehst spät auf.', 'Wir stehen immer früh auf.', 'Sie steht nie spät auf.'],
    }),
  ],
  'de-perfekt': [
    ex({
      kind: 'grammar', language: 'de', format: 'gap', subtheme: 'Perfekt mit haben/sein', level: 'A2',
      prompt: 'Ich ___ gestern ein Buch ___ (lesen).', instruction: 'Wähle die richtige Form.',
      answer: 'habe gelesen', options: ['bin gelesen', 'habe lest', 'hat gelesen'],
      explanation: '„lesen“ bildet das Perfekt mit „haben“ + Partizip II „gelesen“.',
      examples: ['Ich habe einen Brief geschrieben.', 'Er hat Pizza gegessen.', 'Wir haben den Film gesehen.', 'Sie hat gut geschlafen.'],
    }),
    ex({
      kind: 'grammar', language: 'de', format: 'gap', subtheme: 'Perfekt mit haben/sein', level: 'A2',
      prompt: 'Wir ___ nach Hause ___ (gehen).', instruction: 'Wähle die richtige Form.',
      answer: 'sind gegangen', options: ['haben gegangen', 'sind geganden', 'haben geganden'],
      explanation: 'Bewegungsverben wie „gehen“ bilden das Perfekt mit „sein“.',
      examples: ['Ich bin nach Hause gefahren.', 'Er ist müde geworden.', 'Sie ist angekommen.', 'Wir sind spazieren gegangen.'],
    }),
  ],
  'de-kasus-praep': [
    ex({
      kind: 'grammar', language: 'de', format: 'gap', subtheme: 'Kasus & Präpositionen', level: 'B1',
      prompt: 'Ich fahre ___ dem Bus.', instruction: 'Wähle die richtige Präposition + Artikel.',
      answer: 'mit dem', options: ['mit der', 'mit des', 'durch dem'],
      explanation: '„mit“ verlangt Dativ: mit dem (maskulin/sächlich), mit der (feminin).',
      examples: ['Ich fahre mit dem Auto.', 'Sie fährt mit der Bahn.', 'Er kommt mit dem Zug.', 'Wir fahren mit der Fähre.'],
    }),
    ex({
      kind: 'grammar', language: 'de', format: 'gap', subtheme: 'Kasus & Präpositionen', level: 'B1',
      prompt: 'Der Schlüssel liegt ___ dem Tisch.', instruction: 'Wähle die richtige Form.',
      answer: 'auf dem', options: ['auf den', 'auf der', 'auf das'],
      explanation: '„auf“ mit Dativ (Wo?): auf dem Tisch. Akkusativ (Wohin?) wäre „auf den Tisch“.',
      examples: ['Das Buch liegt auf dem Stuhl.', 'Die Katze sitzt auf der Mauer.', 'Leg den Stift auf den Tisch.', 'Die Lampe steht auf dem Schrank.'],
    }),
    ex({
      kind: 'grammar', language: 'de', format: 'error', subtheme: 'Kasus & Präpositionen', level: 'B1',
      prompt: 'Ich warte auf den Bus seit eine Stunde.', instruction: 'Finde und korrigiere den Fehler.',
      answer: 'Ich warte seit einer Stunde auf den Bus.', options: ['Ich warte auf den Bus seit eine Stunde lang.', 'Ich warte seit einer Stunde auf dem Bus.', 'Seit einer Stunde ich warte auf den Bus.'],
      explanation: '„seit“ verlangt Dativ: „seit einer Stunde“. Zeitangabe steht gern vor „auf den Bus“.',
      examples: ['Seit einem Jahr lerne ich Deutsch.', 'Seit einer Woche regnet es.', 'Ich wohne seit 2020 hier.', 'Seit gestern bin ich krank.'],
    }),
  ],
  'de-konjunktiv2': [
    ex({
      kind: 'grammar', language: 'de', format: 'gap', subtheme: 'Konjunktiv II', level: 'B2',
      prompt: '___ ich Zeit, ___ ich reisen (Konjunktiv II).', instruction: 'Wähle die richtige Form.',
      answer: 'Hätte ... würde', options: ['Habe ... würde', 'Hätte ... hätte', 'Hätte ... würde'.replace('würde', 'wäre')],
      explanation: '„hätte … würde + Infinitiv“ ist die moderne Konjunktiv-II-Form für irreale Bedingungen.',
      examples: ['Hätte ich Geld, würde ich ein Haus kaufen.', 'Wäre ich reich, würde ich reisen.', 'Hätte er Zeit, würde er kommen.', 'Würde es regnen, gingen wir nicht raus.'],
    }),
    ex({
      kind: 'grammar', language: 'de', format: 'error', subtheme: 'Konjunktiv II', level: 'B2',
      prompt: 'Wenn ich das wüsste, sage ich es dir.', instruction: 'Finde und korrigiere den Fehler.',
      answer: 'Wenn ich das wüsste, sagte ich es dir.', options: ['Wenn ich das wusste, sage ich es dir.', 'Wenn ich das wüsste, sage ich es dir jetzt.', 'Wüsste ich das, sagte ich es dir.'],
      explanation: 'Im Nebensatz mit „wenn“ steht das Verb am Ende im Konjunktiv II: „sagte ich es dir“.',
      examples: ['Wüsste ich die Antwort, würde ich sie dir geben.', 'Käme er früher, könnten wir essen.', 'Hätte sie mehr Zeit, besuchte sie uns.', 'Wäre das Wetter schön, gingen wir spazieren.'],
    }),
  ],
  'fr-articles': [
    ex({
      kind: 'grammar', language: 'fr', format: 'gap', subtheme: 'Articles (le/la/les)', level: 'A1',
      prompt: 'J’achète ___ livre.', instruction: 'Choisis le bon article.',
      answer: 'un', options: ['une', 'les', 'des'],
      explanation: '« livre » est masculin singulier : l’article indéfini est « un ».',
      examples: ['J’ai un chien.', 'Elle a une voiture.', 'Il y a un café ici.', 'Je mange une pomme.'],
    }),
    ex({
      kind: 'grammar', language: 'fr', format: 'gap', subtheme: 'Articles (le/la/les)', level: 'A1',
      prompt: '___ école est grande.', instruction: 'Choisis le bon article.',
      answer: 'L’', options: ['Le', 'La', 'Les'],
      explanation: '« école » est féminin et commence par une voyelle : « l’école ».',
      examples: ['L’hôtel est cher.', 'L’ami de Paul.', 'L’eau est froide.', 'L’idée est bonne.'],
    }),
    ex({
      kind: 'grammar', language: 'fr', format: 'error', subtheme: 'Articles (le/la/les)', level: 'A1',
      prompt: 'Je vois le femme.', instruction: 'Trouve et corrige l’erreur.',
      answer: 'Je vois la femme.', options: ['Je vois les femme.', 'Je vois une femme.', 'Je vois le femmes.'],
      explanation: '« femme » est féminin : l’article défini est « la ».',
      examples: ['La maison est grande.', 'Je connais la ville.', 'Il aime la musique.', 'Elle porte la robe rouge.'],
    }),
  ],
  'fr-er': [
    ex({
      kind: 'grammar', language: 'fr', format: 'gap', subtheme: 'Présent des verbes en -er', level: 'A1',
      prompt: 'Nous ___ (parler) français.', instruction: 'Choisis la bonne forme.',
      answer: 'parlons', options: ['parlez', 'parle', 'parlent'],
      explanation: 'Verbes en -er : nous parl-ons, vous parl-ez, ils parl-ent.',
      examples: ['Je parle anglais.', 'Tu parles trop vite.', 'Il parle avec Marie.', 'Elles parlent espagnol.'],
    }),
    ex({
      kind: 'grammar', language: 'fr', format: 'gap', subtheme: 'Présent des verbes en -er', level: 'A1',
      prompt: 'Tu ___ (aimer) le chocolat.', instruction: 'Choisis la bonne forme.',
      answer: 'aimes', options: ['aime', 'aimons', 'aiment'],
      explanation: 'Avec « tu », le verbe en -er se termine par -es : tu aim-es.',
      examples: ['Tu manges une pomme.', 'Tu travailles beaucoup.', 'Tu écoutes la radio.', 'Tu habites à Paris.'],
    }),
  ],
  'fr-etre-avoir': [
    ex({
      kind: 'grammar', language: 'fr', format: 'gap', subtheme: 'Être & avoir', level: 'A1',
      prompt: 'Nous ___ (être) fatigués.', instruction: 'Choisis la bonne forme.',
      answer: 'sommes', options: ['avons', 'êtes', 'sont'],
      explanation: '« être » : je suis, tu es, il est, nous sommes, vous êtes, ils sont.',
      examples: ['Je suis étudiant.', 'Tu es gentil.', 'Il est malade.', 'Ils sont en retard.'],
    }),
    ex({
      kind: 'grammar', language: 'fr', format: 'gap', subtheme: 'Être & avoir', level: 'A1',
      prompt: 'Elle ___ (avoir) deux frères.', instruction: 'Choisis la bonne forme.',
      answer: 'a', options: ['as', 'avons', 'ont'],
      explanation: '« avoir » : j’ai, tu as, il/elle a, nous avons, vous avez, ils ont.',
      examples: ['J’ai faim.', 'Tu as raison.', 'Nous avons un chien.', 'Ils ont une maison.'],
    }),
  ],
  'fr-passe': [
    ex({
      kind: 'grammar', language: 'fr', format: 'gap', subtheme: 'Passé composé', level: 'A2',
      prompt: 'J’___ (manger) une pizza hier soir.', instruction: 'Choisis la bonne forme.',
      answer: 'ai mangé', options: ['suis mangé', 'ai mange', 'as mangé'],
      explanation: 'Le passé composé avec « avoir » : j’ai + participe passé (mangé).',
      examples: ['J’ai vu ce film.', 'Tu as fini tes devoirs.', 'Il a perdu ses clés.', 'Nous avons acheté du pain.'],
    }),
    ex({
      kind: 'grammar', language: 'fr', format: 'gap', subtheme: 'Passé composé', level: 'A2',
      prompt: 'Elle ___ (aller) à Paris l’année dernière.', instruction: 'Choisis la bonne forme.',
      answer: 'est allée', options: ['a allé', 'est allé', 'a allée'],
      explanation: '« aller » forme son passé composé avec « être » et accorde le participe : allée.',
      examples: ['Je suis arrivé tard.', 'Nous sommes partis tôt.', 'Ils sont venus nous voir.', 'Elle est devenue médecin.'],
    }),
  ],
  'fr-adjectifs': [
    ex({
      kind: 'grammar', language: 'fr', format: 'gap', subtheme: 'Adjectifs (place & accord)', level: 'A2',
      prompt: 'C’est une ___ (bon) idée.', instruction: 'Choisis la bonne forme.',
      answer: 'bonne', options: ['bon', 'bons', 'bonnes'],
      explanation: '« idée » est féminin singulier : l’adjectif s’accorde, « bonne ».',
      examples: ['C’est un bon film.', 'Elle a de bonnes nouvelles.', 'Il fait beau temps.', 'Ce sont des amis gentils.'],
    }),
    ex({
      kind: 'grammar', language: 'fr', format: 'error', subtheme: 'Adjectifs (place & accord)', level: 'A2',
      prompt: 'Elle a acheté une voiture nouveau.', instruction: 'Trouve et corrige l’erreur.',
      answer: 'Elle a acheté une voiture neuve.', options: ['Elle a acheté une nouvelle voiture.', 'Elle a acheté des voiture nouveau.', 'Elle a acheté une voitures nouveau.'],
      explanation: 'L’adjectif se place après le nom et s’accorde : « une voiture neuve ».',
      examples: ['un nouveau livre', 'une vieille maison', 'des amis sympas', 'un grand appartement'],
    }),
  ],
  'fr-subjonctif': [
    ex({
      kind: 'grammar', language: 'fr', format: 'gap', subtheme: 'Subjonctif présent', level: 'B2',
      prompt: 'Il faut que tu ___ (finir) à l’heure.', instruction: 'Choisis la bonne forme.',
      answer: 'finisses', options: ['finis', 'finisse', 'finissions'],
      explanation: 'Après « il faut que », on utilise le subjonctif : que tu finiss-es.',
      examples: ['Il faut que je parte.', 'Il faut qu’elle vienne.', 'Il faut que nous fassions attention.', 'Il faut que vous répondiez.'],
    }),
    ex({
      kind: 'grammar', language: 'fr', format: 'error', subtheme: 'Subjonctif présent', level: 'B2',
      prompt: 'Je veux que tu es là.', instruction: 'Trouve et corrige l’erreur.',
      answer: 'Je veux que tu sois là.', options: ['Je veux que tu es là demain.', 'Je veux que tu soit là.', 'Je veux que tu seras là.'],
      explanation: 'Après « je veux que », le subjonctif de « être » est « sois » : que tu sois.',
      examples: ['Je veux qu’il soit heureux.', 'Elle veut que nous ayons raison.', 'Nous voulons que tu réussisses.', 'Ils veulent que je vienne.'],
    }),
  ],
};

type SeedVocabItem = Omit<Exercise, 'id' | 'kind' | 'language' | 'format' | 'options' | 'accepted' | 'instruction'>;
export const SEED_VOCAB: Record<Language, { theme: string; items: SeedVocabItem[] }[]> = {
  de: [
    {
      theme: 'Im Café',
      items: [
        { prompt: 'the coffee', answer: 'der Kaffee', explanation: '„der Kaffee“ — maskulin. Man bestellt: „Einen Kaffee, bitte!“', examples: ['Ich trinke jeden Morgen einen Kaffee.', 'Der Kaffee ist heiß.', 'Noch einen Kaffee, bitte!', 'Der Kaffee kostet 3 Euro.'] },
        { prompt: 'the bill / check', answer: 'die Rechnung', explanation: '„die Rechnung“ — feminin. Im Restaurant sagt man: „Die Rechnung, bitte!“', examples: ['Können wir die Rechnung haben?', 'Die Rechnung, bitte!', 'Ich zahle die Rechnung.', 'Die Rechnung kommt sofort.'] },
        { prompt: 'delicious', answer: 'lecker', explanation: '„lecker“ = delicious. „Das schmeckt lecker!“', examples: ['Der Kuchen ist lecker.', 'Das Essen war sehr lecker.', 'Lecker! Das ist mein Lieblingsessen.', 'Die Suppe schmeckt lecker.'] },
        { prompt: 'to order (food)', answer: 'bestellen', explanation: '„bestellen“ — ich bestelle, du bestellst, er bestellt.', examples: ['Ich bestelle eine Pizza.', 'Was bestellen Sie?', 'Er hat das Buch bestellt.', 'Wir bestellen gleich.'] },
        { prompt: 'the tip', answer: 'das Trinkgeld', explanation: '„das Trinkgeld“ — sächlich. „Stimmt so!“ = keep the change.', examples: ['Ich gebe 2 Euro Trinkgeld.', 'Das Trinkgeld ist inklusive.', 'Kann ich das Trinkgeld bar zahlen?', 'Er gibt immer Trinkgeld.'] },
        { prompt: 'to pay', answer: 'bezahlen', explanation: '„bezahlen“ — „Ich möchte zahlen, bitte!“', examples: ['Kann ich mit Karte bezahlen?', 'Er bezahlt die Rechnung.', 'Wir bezahlen getrennt.', 'Ich habe schon bezahlt.'] },
      ],
    },
    {
      theme: 'Familie',
      items: [
        { prompt: 'the mother', answer: 'die Mutter', explanation: '„die Mutter“ — feminin, Plural: die Mütter.', examples: ['Meine Mutter kocht gut.', 'Die Mutter meines Freundes ist nett.', 'Ich rufe meine Mutter an.', 'Die Mütter treffen sich am Sonntag.'] },
        { prompt: 'the brother', answer: 'der Bruder', explanation: '„der Bruder“ — maskulin, Plural: die Brüder.', examples: ['Mein Bruder wohnt in Berlin.', 'Der Bruder von Anna ist Arzt.', 'Ich habe zwei Brüder.', 'Die Brüder spielen Fußball.'] },
        { prompt: 'the grandparents', answer: 'die Großeltern', explanation: '„die Großeltern“ — immer Plural.', examples: ['Meine Großeltern leben auf dem Land.', 'Wir besuchen die Großeltern am Wochenende.', 'Die Großeltern sind 80 Jahre alt.', 'Ich habe bei den Großeltern übernachtet.'] },
        { prompt: 'the uncle', answer: 'der Onkel', explanation: '„der Onkel“ — maskulin.', examples: ['Mein Onkel wohnt in München.', 'Der Onkel kommt zu Besuch.', 'Ich habe drei Onkel.', 'Der Onkel backt gern.'] },
        { prompt: 'single / unmarried', answer: 'ledig', explanation: '„ledig“ = single. „verheiratet“ = verheiratet.', examples: ['Sie ist ledig.', 'Bist du ledig oder verheiratet?', 'Er ist nicht mehr ledig.', 'Die ledige Frau wohnt nebenan.'] },
        { prompt: 'to marry', answer: 'heiraten', explanation: '„heiraten“ — ich heirate, er heiratet.', examples: ['Sie wollen nächstes Jahr heiraten.', 'Er hat seine Freundin geheiratet.', 'Wir heiraten im Sommer.', 'Hast du schon geheiratet?'] },
      ],
    },
    {
      theme: 'Reisen & Bahnhof',
      items: [
        { prompt: 'the train station', answer: 'der Bahnhof', explanation: '„der Bahnhof“ — maskulin. „ zum Bahnhof“ = to the station.', examples: ['Ich fahre zum Bahnhof.', 'Der Bahnhof ist groß.', 'Wo ist der Bahnhof?', 'Der Zug fährt vom Bahnhof ab.'] },
        { prompt: 'the ticket', answer: 'die Fahrkarte', explanation: '„die Fahrkarte“ — feminin.', examples: ['Ich kaufe eine Fahrkarte.', 'Haben Sie Ihre Fahrkarte?', 'Die Fahrkarte kostet 10 Euro.', 'Eine Fahrkarte nach Hamburg, bitte.'] },
        { prompt: 'the platform', answer: 'der Bahnsteig', explanation: '„der Bahnsteig“ — maskulin. „Gleis 3“ = platform 3.', examples: ['Der Zug fährt von Bahnsteig 5 ab.', 'Warten Sie auf dem Bahnsteig.', 'Mein Bahnsteig ist 3.', 'Der Bahnsteig ist voll.'] },
        { prompt: 'one way (ticket)', answer: 'die Hinfahrt', explanation: '„die Hinfahrt“ — die Hin- und Rückfahrt = round trip.', examples: ['Ich möchte eine Hinfahrt nach Köln.', 'Nur Hin, nicht zurück.', 'Die Hinfahrt dauert 2 Stunden.', 'Hinfahrt oder Rückfahrt?'] },
        { prompt: 'delayed / late', answer: 'verspätet', explanation: '„verspätet“ = delayed. „Der Zug hat Verspätung.“', examples: ['Der Zug ist verspätet.', 'Ich komme verspätet an.', 'Alles ist verspätet heute.', 'Die Verspätung beträgt 20 Minuten.'] },
        { prompt: 'to depart', answer: 'abfahren', explanation: '„abfahren“ ist trennbar: „Der Zug fährt um 9 Uhr ab.“', examples: ['Der Bus fährt in 5 Minuten ab.', 'Wann fährt der Zug ab?', 'Wir fahren morgen früh ab.', 'Der Zug ist pünktlich abgefahren.'] },
      ],
    },
  ],
  fr: [
    {
      theme: 'Au café',
      items: [
        { prompt: 'the coffee', answer: 'le café', explanation: '« le café » — masculin. On commande : « Un café, s’il vous plaît ! »', examples: ['Je bois un café le matin.', 'Le café est très chaud.', 'Encore un café, s’il vous plaît !', 'Le café coûte 2 euros.'] },
        { prompt: 'the bill / check', answer: 'l’addition', explanation: '« l’addition » — féminin. Au restaurant : « L’addition, s’il vous plaît ! »', examples: ['L’addition, s’il vous plaît !', 'Je paie l’addition.', 'L’addition est chère.', 'Puis-je avoir l’addition ?'] },
        { prompt: 'delicious', answer: 'délicieux', explanation: '« délicieux » (m.) / « délicieuse » (f.) = délicieux.', examples: ['Ce gâteau est délicieux.', 'Le repas était délicieux.', 'Délicieux ! C’est mon plat préféré.', 'La soupe est délicieuse.'] },
        { prompt: 'to order (food)', answer: 'commander', explanation: '« commander » — je commande, tu commandes, il commande.', examples: ['Je commande une pizza.', 'Qu’est-ce que vous commandez ?', 'Il a commandé un livre.', 'Nous allons commander.'] },
        { prompt: 'the tip', answer: 'le pourboire', explanation: '« le pourboire » — masculin. « Gardez la monnaie ! » = gardez la monnaie.', examples: ['Je laisse 2 euros de pourboire.', 'Le pourboire est inclus.', 'Puis-je payer le pourboire en liquide ?', 'Il laisse toujours un pourboire.'] },
        { prompt: 'to pay', answer: 'payer', explanation: '« payer » — « Je voudrais payer, s’il vous plaît ! »', examples: ['Puis-je payer par carte ?', 'Il paie l’addition.', 'On paie séparément.', 'J’ai déjà payé.'] },
      ],
    },
    {
      theme: 'La famille',
      items: [
        { prompt: 'the mother', answer: 'la mère', explanation: '« la mère » — féminin. Pluriel : les mères.', examples: ['Ma mère cuisine bien.', 'La mère de mon ami est gentille.', 'J’appelle ma mère.', 'Les mères se retrouvent le dimanche.'] },
        { prompt: 'the brother', answer: 'le frère', explanation: '« le frère » — masculin. Pluriel : les frères.', examples: ['Mon frère habite à Paris.', 'Le frère d’Anna est médecin.', 'J’ai deux frères.', 'Les frères jouent au foot.'] },
        { prompt: 'the grandparents', answer: 'les grands-parents', explanation: '« les grands-parents » — toujours au pluriel.', examples: ['Mes grands-parents vivent à la campagne.', 'Nous rendons visite aux grands-parents le week-end.', 'Les grands-parents ont 80 ans.', 'J’ai dormi chez les grands-parents.'] },
        { prompt: 'the uncle', answer: 'l’oncle', explanation: '« l’oncle » — masculin.', examples: ['Mon oncle habite à Lyon.', 'L’oncle vient nous voir.', 'J’ai trois oncles.', 'L’oncle adore cuisiner.'] },
        { prompt: 'single / unmarried', answer: 'célibataire', explanation: '« célibataire » = célibataire. « marié » = marié.', examples: ['Elle est célibataire.', 'Tu es célibataire ou marié ?', 'Il n’est plus célibataire.', 'La femme célibataire habite à côté.'] },
        { prompt: 'to marry', answer: 'se marier', explanation: '« se marier » — je me marie, il se marie.', examples: ['Ils vont se marier l’année prochaine.', 'Il s’est marié avec sa copine.', 'Nous nous marions en été.', 'Tu t’es déjà marié ?'] },
      ],
    },
    {
      theme: 'Voyages & gare',
      items: [
        { prompt: 'the train station', answer: 'la gare', explanation: '« la gare » — féminin. « à la gare » = à la gare.', examples: ['Je vais à la gare.', 'La gare est grande.', 'Où est la gare ?', 'Le train part de la gare.'] },
        { prompt: 'the ticket', answer: 'le billet', explanation: '« le billet » — masculin. (La « carte » = die Karte/Abo.)', examples: ['J’achète un billet.', 'Avez-vous votre billet ?', 'Le billet coûte 10 euros.', 'Un billet pour Paris, s’il vous plaît.'] },
        { prompt: 'the platform', answer: 'le quai', explanation: '« le quai » — masculin. « Voie 3 » = Gleis 3.', examples: ['Le train part du quai 5.', 'Attendez sur le quai.', 'Mon quai est le 3.', 'Le quai est plein de monde.'] },
        { prompt: 'one way (ticket)', answer: 'l’aller simple', explanation: '« l’aller simple » — l’aller-retour = Hin- und Rückfahrt.', examples: ['Je voudrais un aller simple pour Lyon.', 'Aller simple, pas de retour.', 'L’aller simple dure 2 heures.', 'Aller simple ou retour ?'] },
        { prompt: 'delayed / late', answer: 'en retard', explanation: '« en retard » = en retard. « Le train a du retard. »', examples: ['Le train est en retard.', 'J’arrive en retard.', 'Tout est en retard aujourd’hui.', 'Le retard est de 20 minutes.'] },
        { prompt: 'to depart', answer: 'partir', explanation: '« partir » — « Le train part à 9 heures. »', examples: ['Le bus part dans 5 minutes.', 'Quand est-ce que le train part ?', 'Nous partons demain matin.', 'Le train est parti à l’heure.'] },
      ],
    },
  ],
};

export function seedGrammarExercises(subthemeLabel: string, language: Language): Exercise[] {
  const sub = GRAMMAR_SUBTHEMES[language].find((s) => s.label === subthemeLabel);
  if (!sub) return [];
  return (SEED_GRAMMAR[sub.id] ?? []).filter((e) => e.language === language);
}

export function seedVocabExercises(language: Language, theme: string): { theme: string; items: Exercise[] } {
  const found = SEED_VOCAB[language].find((t) => t.theme === theme) ?? SEED_VOCAB[language][0];
  return {
    theme: found.theme,
    items: found.items.map((it) => ({
      id: `seed-v-${++n}`,
      kind: 'vocab' as const,
      language,
      format: 'translate' as const,
      prompt: it.prompt,
      instruction: language === 'de' ? 'Übersetze ins Deutsche.' : 'Traduis en français.',
      options: [],
      answer: it.answer,
      accepted: [it.answer],
      explanation: it.explanation,
      examples: it.examples,
      theme: found.theme,
    })),
  };
}
