# Schrift & Plume

A lean German/French drill app rebuilt from the AI-Studio prototype. Five tabs only:
**Home · Rep Sprint · My Words · Stats · Notebook** (Daily Session and Free Practice removed).

## Run

```bash
npm run dev:server    # Express on :3001 (PORT env honored) — no API key needed
npm run dev           # Vite on :5173, proxies /api -> :3001
```

**No Gemini, no external AI API.** All content generation is answered by the *assistant in
this session*: when the app needs a fresh vocab theme or a grammar mix, the server enqueues a
request (visible live in the Home screen badge and in `data/assistant-queue.json`), the app
long-polls for the answer, and the assistant replies. If nobody answers within
`ASSISTANT_WAIT_MS` (default 90 s), the server returns `202` and the app falls back to the
built-in seed drills (`src/lib/seed.ts`), so it always works.

## What's inside

- **Home** — DE/FR tabs + level filter; the current **theme pair** (1 grammar subtheme + 1 vocab
  theme) with selectors, 🔀 Shuffle pair, "✨ New AI vocab theme", "🎲 Mix new AI round", and a
  custom grammar topic input ("+ Mix Topic"). Start buttons: **15-Line Sprint**, **60s Blitz**,
  **3-Hearts Survival** (with best scores). Counters: Reps Today, Current Streak, Saved Mistakes.
  Three daily quests with progress bars.
- **Rep Sprint (arena)** — Quick Tap mode (default): 4 options per line, click or keys **1–4** to
  select and jump to the next line; sticky toolbar switches to **Type** (Enter submits).
  - *Sprint*: 15 lines mixing due SRS reviews, AI-mixed grammar, vocab theme and My Words;
    all solutions/feedback hidden until **Check All Solutions**, then per-line feedback and an
    S/A/B/C grade + XP.
  - *Blitz*: 60 s countdown that **pauses on every answer** until Weiter (Enter/Space); combo
    multiplier up to x4; high score saved.
  - *Survival*: 3 hearts, no clock; wrong answer costs a heart; feedback stays on screen.
  - Every feedback panel shows the short **Erklärung/Explication in the target language** plus
    **4 related examples** in the target language. Wrong answers are saved to Saved Mistakes and
    reset their SRS box; correct answers advance the box (30 min → 6 h → 1 d → 3 d → 7 d → 21 d).
- **My Words** — add personal word pairs (mixed into every round), drill them alone.
- **Stats** — XP + rank (Newbie → Legend), streak, high scores, 11 achievements, sound toggle,
  and **Saved Mistakes**: To Master / All Past Mistakes tabs, search, language filter, rewrite box,
  mark-mastered, and one-click **Drill all mistakes**.
- **Notebook** — quick notes per language.

## Server API (assistant queue — no external AI)

- `POST /api/gen/vocab-theme` `{ language, level?, exclude? }` — enqueues a request and long-polls
  for the assistant's answer; resolves to `{ theme, items[] }` (fresh cohesive target-language vocab
  theme; explanations + 4 examples in the target language) or `202` on timeout (client uses seeds).
- `POST /api/gen/grammar-drills` `{ language, subtheme, level?, count? }` — same, resolves to
  `{ items[] }` with gap-fill / error-spotting / transformation drills strictly inside the chosen
  subtheme, explanations + 4 examples in the target language.
- `GET /api/assistant/pending` — requests waiting for the assistant (also mirrored to
  `data/assistant-queue.json`).
- `POST /api/assistant/respond` `{ id, payload }` — how the assistant answers a pending request.
- `GET /api/assistant/history` — recently answered/timed-out requests.
- `GET /api/health` → `{ ok, mode: 'assistant-queue', pending }`.

So in practice: press "✨ New AI vocab theme" or "🎲 Mix new AI round" in the app, tell the
assistant here to answer the queue, and your freshly generated drills appear in the app.

Generated content is cached client-side (12 h grammar / 24 h vocab) in localStorage; all progress
(SRS, mistakes, words, notes, XP, quests, achievements, high scores) persists in localStorage.

## Live link

This app is deployed to GitHub Pages from the `vibe/schrift-plume-1282ff` branch
(workflow: `.github/workflows/pages-schrift-plume.yml`), so it opens at:

**https://djordjepop90-lang.github.io/law-lecture-app/**

The static build runs fully in the browser (drills, Blitz/Survival, SRS, mistakes,
gamification) using the built-in seed content. The "assistant answers the queue"
buttons (`/api/gen/*`) need the Express server running (`npm run dev:server`); on pure
static hosting they return 404 and the app automatically falls back to seed content.
