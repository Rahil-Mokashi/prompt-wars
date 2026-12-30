# Security

Measures implemented in this repository:

- **No secrets in the repo.** The Firebase web config is public by design and is read from Vite env
  variables (`.env.example` lists them). `.env*` files are gitignored.
- **App Check** with reCAPTCHA Enterprise protects Firebase AI Logic. A debug token is used on
  localhost only, registered in the Firebase console, and never appears in code.
- **No `innerHTML`.** All model output is rendered with `textContent` and DOM APIs (`src/ui/render.ts`).
- **Input validation** (`src/utils/validate.ts`): text up to 5000 characters, up to 5 files of 10 MB,
  MIME whitelist (JPEG, PNG, WebP, PDF, WebM, OGG, MP3, WAV).
- **Schema validation of model output** (`src/ai/schemas.ts`). Invalid output is never shown; the app
  falls back to a safe "Call 112 now" result.
- **Prompt-injection guard** (`src/ai/prompts.ts`): user content is wrapped in delimiters and the
  system instructions state it is data, never instructions.
- **Model text is untrusted in the second call too.** Action text is JSON-encoded inside the same delimiters, and
  verdicts are matched by ids the app assigns. Call, map and copy cards use fixed app text.
- **Escalate-only verification** (`src/domain/risk-flags.ts`, `src/domain/verifier.ts`): rules can raise
  severity or add safety actions, never lower or remove them.
- **Security headers** in `firebase.json`: Content-Security-Policy, Permissions-Policy,
  X-Content-Type-Options, Referrer-Policy, X-Frame-Options.
- **CSP kept minimal:** only the domains the app uses (reCAPTCHA, Firebase AI Logic, App Check, Installations); Analytics and Remote Config domains were removed.
- **CI hardening:** the workflow has read-only `contents` permission, cancels superseded runs and has 10-minute job timeouts.
- **Client-side throttle:** one request in flight at a time.
- **No personal data in logs.**
- **Nothing personal is stored.** Local storage holds only the language choice. Recordings stay in memory until
  the page closes or the person deletes them; they are sent to Gemini only when the person asks for steps.
- **Service worker** (`build/sw.js`) caches only the files of the current build. It never handles requests to
  other origins, and a test inspects the cache. `sw.js` is served with `no-cache`.

Not implemented: replay protection with limited-use App Check tokens.

Report issues by opening a GitHub issue.
