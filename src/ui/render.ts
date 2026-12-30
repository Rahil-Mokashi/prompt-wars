import type { ActionCard, ActionPlan } from '../actions/build-actions';
import { MS_PER_SECOND } from '../config';
import type { VerifiedResult } from '../domain/types';
import type { UiText } from '../i18n';
import { fillCard, sourceLinks, statusLines, type CardHandlers } from './card';
import { el, inLang, present, safely } from './dom';
import { handoffCard } from './handoff';
import { stepViewer } from './steps';

/** Model and per-call latency shown under the result. */
export interface ResultMeta {
  model: string;
  extractMs: number;
  verifyMs: number;
}

/** How the advice was checked. Never claims a check that did not finish. */
function methodLabel(result: VerifiedResult, ui: UiText): string {
  if (!result.checkCompleted) return ui.safety.checkNotRun;
  return result.method === 'web' ? ui.safety.webVerified : ui.safety.guidanceChecked;
}

/** Severity and the reasons the rules raised it, kept to a few lines above the first step. */
function severityStrip({ extraction, flags }: VerifiedResult, ui: UiText): HTMLElement {
  const strip = safely(el('div', undefined, `severity severity-${extraction.severity}`), ui);
  strip.append(el('strong', ui.safety.severity[extraction.severity], 'badge'));
  for (const flag of flags) strip.append(el('p', ui.safety.flags[flag.id], 'flag'));
  return strip;
}

/** What the model understood, marked as the AI's reading and in the language it was written in. */
function situation({ extraction }: VerifiedResult, ui: UiText): HTMLElement {
  const translated = ui.safetyLang === 'en' ? undefined : extraction.localized;
  const lang = translated ? ui.safetyLang : 'en';
  const { situation_summary, missing_info } = translated ?? extraction;
  const section = el('section', undefined, 'situation');
  section.append(
    el('h2', ui.labels.situation),
    inLang(el('p', situation_summary), lang, ui),
    safely(el('p', ui.safety.summaryUnchecked, 'meta'), ui),
  );
  if (missing_info.length > 0) {
    const missing = el('p', `${ui.labels.stillUnknown}: `, 'meta');
    missing.append(inLang(el('span', missing_info.join('; ')), lang, ui));
    section.append(missing);
  }
  return section;
}

function checkedItem(card: ActionCard, ui: UiText): HTMLLIElement {
  const item = el('li');
  item.append(
    ...present([
      inLang(el('strong', card.title), card.textLang, ui),
      ...statusLines(card, ui),
      sourceLinks(card, ui),
    ]),
  );
  return item;
}

/** Lists each step with what it was compared with, and how long the two calls took. */
function checkedPanel(
  result: VerifiedResult,
  steps: ActionCard[],
  meta: ResultMeta,
  ui: UiText,
): HTMLElement {
  const panel = el('details', undefined, 'checked');
  const list = el('ul');
  const advice = steps.filter((card) => card.status !== undefined);
  list.append(...advice.map((card) => checkedItem(card, ui)));
  const seconds = (ms: number): string => (ms / MS_PER_SECOND).toFixed(1);
  const timing = ui.labels.timing(seconds(meta.extractMs), seconds(meta.verifyMs), meta.model);
  panel.append(el('summary', ui.labels.checkedTitle), list, el('p', timing, 'meta'));
  const method = safely(el('p', `${methodLabel(result, ui)}.`, 'method'), ui);
  const wrap = el('div', undefined, 'checked-wrap');
  wrap.append(method, panel);
  return wrap;
}

/**
 * Renders the result using DOM APIs and textContent only: the step to take first, then what was
 * checked, then what the model understood.
 * @param container - results section
 * @param result - verified result
 * @param plan - output of buildActionPlan
 * @param meta - model and per-call latency, shown to the user
 * @param handlers - copy and read-aloud callbacks
 * @param ui - current text pack
 */
export function renderResult(
  container: HTMLElement,
  result: VerifiedResult,
  plan: ActionPlan,
  meta: ResultMeta,
  handlers: CardHandlers,
  ui: UiText,
): void {
  const help = el('ul', undefined, 'help');
  help.append(
    ...plan.help.map((card) => fillCard(el('li', undefined, 'help-item'), card, handlers, ui)),
  );
  container.replaceChildren(
    severityStrip(result, ui),
    stepViewer(plan.steps, handlers, ui),
    checkedPanel(result, plan.steps, meta, ui),
    handoffCard(result.extraction, handlers, ui),
    el('h2', ui.labels.otherHelp),
    help,
    situation(result, ui),
  );
}
