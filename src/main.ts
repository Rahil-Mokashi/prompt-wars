import './style.css';
import { buildActionPlan } from './actions/build-actions';
import { buildSmsMessage, smsLink } from './actions/links';
import { extract } from './ai/extract';
import { AllModelsFailedError } from './ai/model-fallback';
import { verify } from './ai/verify';
import { registerServiceWorker } from './app/offline';
import { alertSomeone, copyToClipboard } from './app/alert';
import { isCacheable, runPipeline, STAGES, type PipelineDeps } from './app/pipeline';
import { ResultCache } from './app/result-cache';
import { CACHE_MAX_ENTRIES, EMERGENCY_NUMBER, LANG_STORAGE_KEY, REFLEX_DELAY_MS } from './config';
import type { VerifiedResult } from './domain/types';
import { SAMPLE_TEXT, toLang, uiText, type Lang } from './i18n';
import { announce, focusResults } from './ui/a11y';
import { Bridge } from './ui/bridge';
import type { CardHandlers } from './ui/card';
import { RecorderControl } from './ui/recorder-control';
import { renderReflex, renderTopics } from './ui/reflex-panel';
import { renderResult, type ResultMeta } from './ui/render';
import { speak } from './ui/speech';
import { applyStaticText } from './ui/static-text';
import { prepareFile } from './utils/image';
import { validateInput } from './utils/validate';

/**
 * Finds a required element and checks its type, so later code needs no casts.
 * @param id - element id
 * @param type - expected element constructor
 * @throws Error when the element is missing or of another type
 */
function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const node = document.getElementById(id);
  if (!(node instanceof type)) throw new Error(`Missing element #${id}`);
  return node;
}

const form = byId('input-form', HTMLFormElement);
const textInput = byId('text-input', HTMLTextAreaElement);
const fileInput = byId('file-input', HTMLInputElement);
const analyseBtn = byId('analyse-btn', HTMLButtonElement);
const sampleBtn = byId('sample-btn', HTMLButtonElement);
const editBtn = byId('edit-btn', HTMLButtonElement);
const editExcerpt = byId('edit-excerpt', HTMLElement);
const statusRegion = byId('status', HTMLElement);
const errorRegion = byId('error', HTMLElement);
const results = byId('results', HTMLElement);
const reflex = byId('reflex', HTMLElement);
const topics = byId('topics', HTMLElement);
const offlineNote = byId('offline-note', HTMLElement);
const langNote = byId('lang-note', HTMLElement);
const smsAnchor = byId('sms-link', HTMLAnchorElement);
const trustBtn = byId('trust-btn', HTMLButtonElement);
const trustStatus = byId('trust-status', HTMLElement);

/** English names Gemini understands, for the optional display-only translation. */
const LANGUAGE_NAMES: Readonly<Record<Lang, string>> = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
};

interface Analysis {
  result: VerifiedResult;
  meta: ResultMeta;
}

/** Reads the remembered language. Private browsing may refuse storage, which is fine. */
function storedLang(): string | null {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY);
  } catch {
    return null;
  }
}

let ui = uiText(toLang(storedLang()));
let current: Analysis | null = null;
let busy = false;
const cache = new ResultCache<Analysis>(CACHE_MAX_ENTRIES);
const bridge = new Bridge(byId('bridge', HTMLOListElement), ui);
const recorder = new RecorderControl(
  {
    wrap: byId('recorder', HTMLElement),
    button: byId('record-btn', HTMLButtonElement),
    status: byId('record-status', HTMLElement),
    playback: byId('playback', HTMLElement),
    audio: byId('record-audio', HTMLAudioElement),
    remove: byId('record-delete', HTMLButtonElement),
  },
  () => ui,
  (message) => announce(statusRegion, message),
);
const pipelineDeps: PipelineDeps = {
  extract,
  verify,
  prepareFile,
  now: () => performance.now(),
  onStage: (stage, state) => bridge.set(stage, state),
};

const handlers: CardHandlers = {
  copy: (text) => {
    void copyToClipboard(navigator, text).then((ok) => {
      announce(statusRegion, ok ? ui.labels.copied : ui.labels.copyFailed);
    });
  },
  share: (text) => {
    void alertSomeone(text, navigator).then((outcome) => {
      if (outcome === 'copied') announce(statusRegion, ui.labels.copied);
      if (outcome === 'failed') showError(ui.labels.copyFailed);
    });
  },
  print: () => window.print(),
  speak: (text, lang) => speak(text, lang, () => showError(ui.labels.noVoice)),
};

function showError(message: string): void {
  errorRegion.textContent = message;
}

/** The short message for "Text 112" and "Alert someone you trust". */
function alertMessage(): string {
  return current ? buildSmsMessage(current.result.extraction) : ui.safety.smsDefault;
}

/** Enables or disables the controls while a request is in flight. */
function setBusy(value: boolean): void {
  busy = value;
  analyseBtn.disabled = value;
  sampleBtn.disabled = value;
  results.toggleAttribute('aria-busy', value);
}

/** Swaps the form for a one-line summary, so the first step is near the top of the screen. */
function collapseForm(collapsed: boolean): void {
  form.hidden = collapsed;
  editBtn.hidden = !collapsed;
  editExcerpt.textContent = textInput.value.trim();
}

/** Shows stored guidance for the current text. Announces it only when it first appears. */
function updateReflex(): void {
  const wasHidden = reflex.hidden;
  const found = renderReflex(reflex, textInput.value, handlers, ui);
  if (found && wasHidden) announce(statusRegion, ui.labels.reflexReady);
}

function renderCurrent(): void {
  smsAnchor.href = smsLink(EMERGENCY_NUMBER, alertMessage());
  if (!current) return;
  const { result, meta } = current;
  renderResult(results, result, buildActionPlan(result, ui), meta, handlers, ui);
}

/** Renders a finished analysis and moves focus to it. */
function show(analysis: Analysis): void {
  current = analysis;
  // The steps already include this guidance.
  reflex.replaceChildren();
  reflex.hidden = true;
  renderCurrent();
  collapseForm(true);
  bridge.set('act', 'done');
  announce(statusRegion, ui.labels.done);
  window.scrollTo(0, 0);
  focusResults(results);
}

/** Runs the pipeline on fresh input, caches text-only results and renders them. */
async function analyseFresh(text: string, files: File[], cacheKey: string | null): Promise<void> {
  const translateTo = ui.safetyLang === 'en' ? undefined : LANGUAGE_NAMES[ui.safetyLang];
  const output = await runPipeline(text, files, pipelineDeps, translateTo);
  const { extracted, result, extractMs, verifyMs } = output;
  if (import.meta.env.DEV) {
    console.info(
      `[latency] extract ${Math.round(extractMs)} ms, verify ${Math.round(verifyMs)} ms`,
    );
  }
  const analysis = { result, meta: { model: extracted.model, extractMs, verifyMs } };
  if (cacheKey && isCacheable(output)) cache.set(cacheKey, analysis);
  show(analysis);
  if (extracted.usedSafeFallback) showError(ui.safety.safeFallback);
}

/** Reports a failed run. The stored guidance for what the person typed stays on screen. */
function showFailure(caught: unknown): void {
  const message = caught instanceof AllModelsFailedError ? ui.safety.busy : ui.safety.failed;
  showError(reflex.hidden ? message : `${message} ${ui.safety.reflexKept}`);
  bridge.failActive();
}

/** With no network the AI is not tried; stored guidance for the text, or the topic list, remains. */
function showOffline(): void {
  showError(reflex.hidden ? ui.safety.offline : `${ui.safety.offline} ${ui.safety.reflexKept}`);
}

function showCached(analysis: Analysis): void {
  for (const stage of STAGES) bridge.set(stage, 'done');
  show(analysis);
}

/** Checks the form contents and shows a message when something has to be fixed. */
function readInput(): { text: string; files: File[] } | null {
  const files = [...Array.from(fileInput.files ?? []), ...(recorder.file ? [recorder.file] : [])];
  const text = textInput.value;
  const meta = files.map(({ name, type, size }) => ({ name, type, size }));
  const check = validateInput({ text, files: meta }, ui.labels);
  showError(check.ok ? '' : check.error);
  return check.ok ? { text, files } : null;
}

/** Runs Input -> Extract -> Verify -> Act for the current form contents. */
async function analyse(): Promise<void> {
  if (busy) return;
  if (recorder.active) {
    showError(`${ui.labels.stopRecording}.`);
    return;
  }
  const input = readInput();
  if (!input) return;
  const cacheKey = input.files.length === 0 ? `${ui.lang}\n${input.text.trim()}` : null;
  const cached = cacheKey ? cache.get(cacheKey) : undefined;
  if (cached) {
    showCached(cached);
    return;
  }
  current = null;
  results.replaceChildren();
  bridge.reset();
  updateReflex();
  if (!navigator.onLine) {
    showOffline();
    return;
  }
  setBusy(true);
  announce(statusRegion, ui.labels.analysing);
  try {
    await analyseFresh(input.text, input.files, cacheKey);
  } catch (caught) {
    showFailure(caught);
  } finally {
    setBusy(false);
  }
}

/** Puts the page into a language: fixed text, stored guidance and the current result. */
function applyLanguage(lang: Lang): void {
  ui = uiText(lang);
  document.documentElement.lang = lang;
  applyStaticText(document, ui);
  langNote.hidden = ui.safetyLang === lang;
  langNote.textContent = ui.labels.guidanceInEnglish;
  for (const radio of document.querySelectorAll<HTMLInputElement>('input[name="lang"]')) {
    radio.checked = radio.value === lang;
  }
  showError('');
  trustStatus.textContent = '';
  bridge.setText(ui);
  recorder.refresh();
  renderTopics(topics, handlers, ui);
  if (!reflex.hidden) updateReflex();
  renderCurrent();
}

document.querySelector('.lang-switch')?.addEventListener('change', (event) => {
  if (!(event.target instanceof HTMLInputElement)) return;
  const lang = toLang(event.target.value);
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // The choice still applies to this visit.
  }
  applyLanguage(lang);
});

trustBtn.addEventListener('click', () => {
  void alertSomeone(alertMessage(), navigator).then((outcome) => {
    if (outcome === 'copied') trustStatus.textContent = ui.labels.alertCopied;
    if (outcome === 'failed') trustStatus.textContent = ui.labels.copyFailed;
  });
});

let reflexTimer = 0;
textInput.addEventListener('input', () => {
  window.clearTimeout(reflexTimer);
  reflexTimer = window.setTimeout(updateReflex, REFLEX_DELAY_MS);
});

editBtn.addEventListener('click', () => {
  collapseForm(false);
  textInput.focus();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  void analyse();
});

sampleBtn.addEventListener('click', () => {
  textInput.value = SAMPLE_TEXT[ui.lang];
  void analyse();
});

const showConnection = (): void => {
  offlineNote.hidden = navigator.onLine;
};
window.addEventListener('online', showConnection);
window.addEventListener('offline', showConnection);

applyLanguage(ui.lang);
showConnection();
registerServiceWorker(import.meta.env.PROD);
