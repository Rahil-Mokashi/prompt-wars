# Sankat Setu

[![CI](https://github.com/Rahil-Mokashi/prompt-wars/actions/workflows/ci.yml/badge.svg)](https://github.com/Rahil-Mokashi/prompt-wars/actions/workflows/ci.yml)

An emergency bridge for India: messy input (text, voice, photos, PDFs) goes in, one clear first step at a
time comes out, with a plain account of what was and was not checked. **Live:** https://promptwars-rahil.web.app
(the live site shows an older version until this one is deployed)

## Problem alignment

Challenge: _build an original, functional AI-enabled application or agentic AI system that solves a
meaningful real-world problem through intelligent reasoning, automation, data-driven decisions and
reliable software engineering._

Sankat Setu is an AI pipeline that reasons and acts, not a chatbot. There is no chat interface.

| Step        | What happens                                                                                       | Code                                     |
| ----------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| **Input**   | Text, a voice recording, and up to 5 files; validated; images downscaled in the browser            | `src/utils/`, `src/ui/recorder.ts`       |
| **Reflex**  | Stored first steps for the words typed, at once, with no network and no AI                         | `src/domain/reflex/`                     |
| **Extract** | One Gemini call with a response schema; output validated; safe "Call 112" fallback on failure      | `src/ai/extract.ts`, `src/ai/schemas.ts` |
| **Verify**  | Deterministic escalate-only rules, then every piece of advice is compared with the stored guidance | `src/domain/`, `src/ai/verify.ts`        |
| **Act**     | One step at a time, Call 112 / 108, hospital search, a card to read out on the call, read aloud    | `src/actions/`, `src/ui/`                |

## Evaluation checklist

| Criterion         | Where                                                                                                     |
| ----------------- | --------------------------------------------------------------------------------------------------------- |
| Code quality      | Strict TypeScript, ESLint, Prettier, small pure functions: `src/domain/`, `src/actions/`                  |
| Security          | `firebase.json` (headers), `src/utils/validate.ts`, `src/ai/prompts.ts`, `SECURITY.md`                    |
| Efficiency        | One extraction call, linear-time phrase matcher, image downscale, text cache, mock code not in the bundle |
| Testing           | `tests/unit/` (Vitest), `tests/e2e/` (Playwright + axe, including offline production builds)              |
| Accessibility     | Landmarks, skip link, live region, `role="alert"`, 48px targets, axe in three languages, light and dark   |
| Problem alignment | Section above                                                                                             |
| Google technology | Table below                                                                                               |
| Performance       | `docs/lighthouse.md`, latency shown in the UI per call                                                    |

## Architecture

```mermaid
flowchart LR
  U[Text / voice / photo / PDF] --> V[validate.ts]
  U -->|typed text| X[Reflex<br/>Aho-Corasick matcher<br/>no network, no AI]
  X -->|stored first steps| UI
  V --> E[Extract<br/>Gemini + response schema]
  E --> S[schemas.ts<br/>validate or safe fallback]
  S --> R[Rules<br/>escalate only]
  X -->|raw-text danger words| R
  R --> G[Guidance check<br/>stored rules + Gemini]
  G --> A[build-actions.ts]
  A --> UI[One step at a time<br/>Call 112 always on screen]
```

## Google services used

| Service                                       | Where                            | Why                                                       |
| --------------------------------------------- | -------------------------------- | --------------------------------------------------------- |
| Firebase AI Logic (Gemini Developer API)      | `src/firebase.ts`, `src/ai/*.ts` | Calls Gemini from the browser without shipping an API key |
| Gemini models (`gemini-3.5-flash-lite` first) | `src/config.ts` (`MODEL_CHAIN`)  | Structured extraction and guidance check                  |
| Firebase App Check (reCAPTCHA Enterprise)     | `src/firebase.ts`                | Only genuine app traffic can call the AI backend          |
| Firebase Hosting                              | `firebase.json`                  | Serves the app with security headers                      |
| Google Search grounding                       | `src/ai/verify.ts`               | Tried at most once per session; blocked on the free tier  |
| Google Maps (link only)                       | `src/actions/links.ts`           | Opens a nearest-hospital search                           |

## How verification works

1. **Rules** (`src/domain/risk-flags.ts`, `src/domain/verifier.ts`) are plain TypeScript. They read the
   person's own words as well as the model's output, in English, Hindi, Marathi and romanised text. So
   "sir par chot, warfarin leta hai" becomes critical even if the model says low. They may only escalate: raise severity, add "Call 112", or mark an action as needing a human check. They never lower
   severity or remove a safety action.
2. **Guidance check** (`src/ai/verify.ts`): every action that gives advice (first aid and monitoring) is
   compared with 10 stored rules in `src/domain/guidance.ts`. The app gives each action its own id, and an
   action with no verdict, or two, is marked for human check. The main text on a card is the stored passage,
   with the AI wording below it.
3. **Grounding** is switched off (`GROUNDING_ENABLED = false` in `src/config.ts`) because Google Search
   grounding is blocked on the free tier. The code path and its tests are kept; when enabled it is tried once
   per session on the first model only, and a block (429/401/403) is remembered. The UI says "Web verified" only if grounding ran; otherwise
   "Checked against built-in guidance".

A card says "Key point matches [document, page]" only when its rule's key point was confirmed in that document. Today
that is burns, snakebite and CPR; the source note on the card says exactly which point was confirmed. The
other rules show "From our built-in guidance. Source page not confirmed yet". The comparison used page
summaries of the documents, so a person still has to re-open each page. Call, map and share cards use fixed
text written by the app and carry no badge.

## Reflex layer: first steps without AI

`src/domain/reflex/` looks for 17 topics while the person types. An Aho-Corasick automaton (a
trie with failure links) finds all phrases in one pass, in time linear in the text length, and a second step
joins split phrases ("saans ... nahi") and checks whole words, because JavaScript's `\b` does not work for
Devanagari. A match shows stored guidance under "You mentioned: ... If this is happening now:". It never says
"detected" and never diagnoses.

- A match may only show guidance or raise severity. "No chest pain" can still show a card and escalate: that is
  the safe direction, and it is on purpose.
- Chest compressions are the exception, because they can hurt someone who is breathing. "I can't breathe" or
  "not breathing properly" shows Call 112, not compressions, unless the person is also said to be unconscious.
- Not covered: poisoning, electric shock, drowning, fire, and animal or scorpion bites have no stored steps.
- The phrase table in `tests/unit/reflex.test.ts` is a regression set of invented sentences. It is not an
  accuracy measurement.

## Languages, and what is not reviewed

The page offers English, Hindi and Marathi. **A machine wrote the Hindi and Marathi, and nobody has reviewed
them.** So one setting, `VITE_SHOW_TRANSLATED_GUIDANCE` (off by default, read in `src/config.ts`), controls
every safety text: first-aid steps, warnings and call instructions.

| Setting       | Buttons and labels | First-aid and safety text                                                                      |
| ------------- | ------------------ | ---------------------------------------------------------------------------------------------- |
| off (default) | chosen language    | English, with a note saying why. Call 112 stays on screen                                      |
| on            | chosen language    | Hindi or Marathi. Each step says "Translation not yet reviewed", with the English one tap away |

The escalation rules are the same in both states, and are tested in each script.
`docs/translation-review.md` lists every string for a reviewer and explains how to switch the setting on.

## Works without a signal

A hand-written service worker (`build/sw.js`) stores the files of the current build. After one online visit the
page opens offline with Call 112, the ten stored topics and the Reflex layer; the AI check is not available.
Nothing a person types, records or attaches is cached. The only thing kept on the device by the app itself is
the language choice.

## Security, accessibility, efficiency, testing

- **Security:** see `SECURITY.md`. CSP and four other headers are set once each in `firebase.json`.
- **Accessibility:** the always-visible "Can't speak on a call?" section offers a prefilled "Text 112" link and an "Alert someone you trust" share button. Texting 112 is documented by [Kerala Police](https://wayanad.keralapolice.gov.in/page/erss); we have not confirmed it for every state, and the page says so. The Playwright tests run axe (WCAG 2.2 AA tags) and
  assert zero violations in all three languages, light and dark. They also check a keyboard-only run, no sideways scroll at 320 px
  or with double-size text, and that the first step is inside the first screen at 390 by 844. Read-aloud says so when the device
  has no Hindi or Marathi voice.
- **Efficiency:** one extraction call; one guidance check for all advice; images downscaled to 1600px
  JPEG 0.8; identical text input is cached; the mock code is not in the production bundle.
- **Testing:** 302 unit tests, 96.04% line coverage (95.27% statements, 88.96% branches) across `src/` except
  `main.ts`, `firebase.ts`, `utils/image.ts` and `ai/mock.ts`. 23 Playwright tests cover the page, a fake
  microphone, both translation settings, and production builds offline with the headers from `firebase.json`.
  The threshold is 80% lines, enforced in `vite.config.ts`. Gemini is mocked in all of them. No
  triage-accuracy evaluation has been run, so no accuracy figure is claimed.
- **CI:** `.github/workflows/ci.yml` runs on every push to `main` and on pull requests: lint, typecheck, unit tests with
  coverage and build in one job, and the Playwright + axe tests in a second job.
- **Code quality:** strict type-aware ESLint (`typescript-eslint` strict + stylistic), `complexity` at 10,
  `max-lines-per-function` at 50, no `any`, Prettier with LF line endings.

## Performance

Measured, not claimed:

- Bundle now: JS 177.59 kB (55.87 kB gzip), CSS 11.19 kB (3.32 kB gzip), service worker 2.35 kB. That is
  larger than before the redesign (JS 92.76 kB): it now holds three languages, the phrase list and more screens. The Firebase
  update alone added about 10 kB.
- **Older results, from October, before this redesign:** Lighthouse (mobile, live URL) Performance 94,
  Accessibility 100, Best Practices 100, SEO 100. Details in `docs/lighthouse.md`. It has not been run again.
- Also from before the redesign, one live run (text + PDF, gemini-3.5-flash-lite): extract 5.7 s, verify 2.1 s.
- Analyse latency: shown in the UI after every run (extract and verify time, and the model used). No
  median over repeated live runs has been recorded yet.

## Disclosure

- **Libraries:** firebase (app, app-check, ai), Vite, TypeScript, Vitest, jsdom, @vitest/coverage-v8,
  ESLint, typescript-eslint, Prettier, Playwright, @axe-core/playwright. Lighthouse was used once to
  measure.
- **Models and APIs:** Gemini models through Firebase AI Logic (Gemini Developer API); Google Search
  grounding attempt; Google Maps search links.
- **Services:** Firebase Hosting, Firebase App Check with reCAPTCHA Enterprise.
- **AI coding tools:** built with Claude Code.
- Original code throughout; guidance rules are in our own words and link to the document for
  each topic. The Hindi and Marathi text is machine-written.

## Project structure

```
src/
  main.ts              wires the page to the pipeline (DOM lookups, events, cache)
  config.ts            every constant, including the translation switch
  firebase.ts          Firebase app, App Check, AI Logic client
  ai/                  extract.ts, verify.ts, gemini.ts (model factory), model-fallback.ts,
                       prompts.ts, schemas.ts (schemas + validators), mock.ts (dev only)
  app/                 pipeline.ts, result-cache.ts, alert.ts, offline.ts
  domain/              pure rules: types, verifier, risk-flags, guidance, packs/
  domain/reflex/       normalize.ts, aho-corasick.ts, lexicon.ts, reflex.ts
  actions/             pure builders: steps and help cards, call card, ER summary, links
  i18n/                en.ts, hi.ts, mr.ts, guidance.ts (translations of the stored rules)
  ui/                  DOM code, textContent only: steps, cards, bridge, recorder, pacer, icons
  utils/               validate.ts, image.ts
build/                 service worker and the Vite plugin that fills in its file list
tests/unit/            Vitest, Gemini mocked
tests/e2e/             Playwright + axe
docs/                  translation-review.md, lighthouse.md
```

## Setup, test, deploy

```bash
npm install
cp .env.example .env.local        # fill in the public Firebase web config and reCAPTCHA site key
echo VITE_USE_MOCK=true > .env.development.local   # optional: canned responses, dev server only
npm run dev
```

| Script              | Purpose                                        |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | Vite dev server                                |
| `npm run lint`      | ESLint (type-aware, strict) and Prettier check |
| `npm run typecheck` | `tsc --noEmit`                                 |
| `npm test`          | Vitest with coverage (80% lines threshold)     |
| `npm run build`     | Typecheck and production build to `dist/`      |
| `npm run e2e`       | Playwright + axe, mock mode and offline builds |

`E2E_CHROME=/path/to/chrome` makes the browser tests use an installed Chrome, and `E2E_PORT` changes the port
(the next port is used too).

Deploy with `firebase deploy --only hosting`. On localhost, App Check uses a debug token printed in the
browser console; register it in the Firebase console. It is never committed.

## Limitations and disclaimer

- **This version has not been tried with live Gemini, App Check or a real phone.** Tests use a mock model. That
  includes voice recording, and answers to Hindi and Marathi input.
- Hindi and Marathi safety text is machine-written, unreviewed and off by default.
- Only three stored rules (burns, snakebite, CPR rate) have a point confirmed in a cited document, from page
  summaries. The other seven say "Source page not confirmed yet", and flood safety has no source on record.
- Recording needs WebM or Ogg support. Browsers without it, such as older Safari, do not show the button.
- The app is not connected to 112. Texting 112 may not work in every state.
- The disaster pack, QR handoff, analytics and Remote Config are not implemented.
- Google Search grounding is blocked on the free tier, so verification normally uses built-in guidance.
- Guidance covers 10 topics; other AI advice is marked "Needs human check".
- Sankat Setu gives first steps only. It does not diagnose, never advises stopping prescribed medicine, and
  is not a substitute for a doctor. In an emergency always call 112.
