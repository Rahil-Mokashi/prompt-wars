import type { ActionCard, CardKind } from '../actions/build-actions';
import type { Source, VerifyStatus } from '../domain/types';
import { uiText, type Lang, type UiText } from '../i18n';
import { button, el, inLang, present, safely } from './dom';
import { icon } from './icons';
import { pacerControl } from './pacer';

/** Callbacks the card buttons invoke. */
export interface CardHandlers {
  copy: (text: string) => void;
  speak: (text: string, lang: Lang) => void;
  share: (text: string) => void;
  print: () => void;
}

/** Short name of a source with its page, such as "MoHFW module, p. 16". */
function sourceLabel(source: Source): string {
  return source.page ? `${source.name}, ${source.page}` : source.name;
}

/** Links to the documents for a card, with the note on what was confirmed there. */
export function sourceLinks(card: ActionCard, ui: UiText): HTMLElement | null {
  if (card.sources.length === 0 && !card.sourceNote) return null;
  const wrap = el('p', card.sources.length > 0 ? `${ui.labels.sources}: ` : '', 'sources');
  card.sources.forEach((source, index) => {
    const link = inLang(el('a', sourceLabel(source)), 'en', ui);
    link.href = source.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    if (index > 0) wrap.append(', ');
    wrap.append(link);
  });
  if (card.sourceNote) {
    wrap.append(card.sources.length > 0 ? '. ' : '', inLang(el('span', card.sourceNote), 'en', ui));
  }
  return wrap;
}

/**
 * The status label of a card. Only a rule confirmed in an official document says "Key point matches",
 * and it names that document; there is no bare "Verified".
 * @param card - the action card
 * @param ui - current text pack
 */
export function statusLabel(card: ActionCard, ui: UiText): string | null {
  const { safety } = ui;
  const [source] = card.sources;
  switch (card.status) {
    case undefined:
      return null;
    case 'source_match':
      return source ? `✔ ${safety.matches} ${sourceLabel(source)}` : `• ${safety.guidanceOnly}`;
    case 'guidance_match':
      return `• ${safety.guidanceOnly}`;
    case 'unchecked':
      return `⚠ ${safety.unchecked}`;
    case 'needs_human_check':
      return `⚠ ${safety.needsCheck}`;
  }
}

/** Status line and reasons for a card. Cards written by the app show none. */
export function statusLines(card: ActionCard, ui: UiText): HTMLElement[] {
  const label = statusLabel(card, ui);
  if (!label) return [];
  return [
    safely(el('p', label, `status status-${card.status ?? ''}`), ui),
    ...card.reasons.map((reason) => safely(el('p', ui.safety.reasons[reason], 'meta'), ui)),
  ];
}

/** Model wordings, shown small and below the stored passage. A conflict is a visible warning. */
function wordingLines(card: ActionCard, ui: UiText): HTMLElement[] {
  return card.modelWordings.map(({ text, lang, conflicts }) => {
    const { aiConflict, aiWording } = ui.safety;
    const line = safely(
      el('p', `${conflicts ? aiConflict : aiWording}: `, conflicts ? 'conflict' : 'meta'),
      ui,
    );
    const words = el('span', text);
    words.lang = lang;
    line.append(words);
    return line;
  });
}

/** For translated text: a plain label that nobody reviewed it, and the English one tap away. */
function translationNote(card: ActionCard, ui: UiText): HTMLElement | null {
  if (!card.original) return null;
  const details = el('details', undefined, 'original');
  const summary = el('summary', ui.labels.englishOriginal);
  if (!card.reviewed) summary.prepend(el('strong', `${ui.labels.notReviewed}. `));
  const english = el('p', card.original);
  english.lang = 'en';
  details.append(summary, english);
  return details;
}

/**
 * Text read aloud for a card. Advice that nobody checked says so before anything else.
 * The warning is in the language of the card, because one voice reads both.
 * @param card - the action card
 */
export function spokenText(card: ActionCard): string {
  const { needsCheck, unchecked } = uiText(card.textLang, true).safety;
  const warnings: Partial<Record<VerifyStatus, string>> = {
    needs_human_check: `${needsCheck}. `,
    unchecked: `${unchecked}. `,
  };
  // A stored passage is ours; the warning on such a card is about the AI wording, which is not read.
  const warning = card.ruleId || !card.status ? '' : (warnings[card.status] ?? '');
  return `${warning}${card.title}. ${card.detail}`;
}

function linkButton(card: ActionCard, ui: UiText): HTMLAnchorElement | null {
  if (!card.href) return null;
  const isCall = card.kind === 'call';
  const label = isCall ? card.title : ui.labels.open;
  const link = el('a', label, `btn ${isCall ? 'btn-emergency' : 'btn-primary'}`);
  link.href = card.href;
  if (isCall) {
    safely(link, ui).prepend(icon('call'));
  } else {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', `${label}: ${card.title}`);
  }
  return link;
}

/** A labelled secondary button. The card title is part of its accessible name. */
function labelledButton(label: string, card: ActionCard, onClick: () => void): HTMLButtonElement {
  const node = button(label, 'btn btn-secondary', onClick);
  node.setAttribute('aria-label', `${label}: ${card.title}`);
  return node;
}

/** The row of tappable controls (call or open, copy, read aloud) for a card. */
function controlRow(card: ActionCard, handlers: CardHandlers, ui: UiText): HTMLElement | null {
  const { copyText } = card;
  const { labels } = ui;
  const controls = present([
    linkButton(card, ui),
    copyText ? labelledButton(labels.copy, card, () => handlers.copy(copyText)) : null,
    card.speakable
      ? labelledButton(labels.readAloud, card, () =>
          handlers.speak(spokenText(card), card.textLang),
        )
      : null,
  ]);
  if (controls.length === 0) return null;
  const row = el('div', undefined, 'card-actions');
  row.append(...controls);
  return row;
}

const iconName = (card: ActionCard): string => card.ruleId ?? (card.kind satisfies CardKind);

/** Card heading with its topic icon. */
function heading(card: ActionCard, ui: UiText): HTMLElement {
  const wrap = el('div', undefined, 'card-head');
  const title = inLang(el('h3', card.title), card.textLang, ui);
  title.tabIndex = -1;
  wrap.append(icon(iconName(card)), title);
  return wrap;
}

/**
 * Fills an element with one action card: what to do first, then how far to trust it.
 * @param host - list item or step panel
 * @param card - the action card
 * @param handlers - copy and read-aloud callbacks
 * @param ui - current text pack
 */
export function fillCard<T extends HTMLElement>(
  host: T,
  card: ActionCard,
  handlers: CardHandlers,
  ui: UiText,
): T {
  const { mentioned } = card;
  const { safety } = ui;
  host.append(
    ...present([
      mentioned
        ? safely(el('p', safety.mentioned(safety.concepts[mentioned]), 'mentioned'), ui)
        : null,
      heading(card, ui),
      inLang(el('p', card.detail, 'detail'), card.textLang, ui),
      translationNote(card, ui),
      controlRow(card, handlers, ui),
      card.ruleId === 'not-breathing' ? pacerControl(ui) : null,
      ...statusLines(card, ui),
      ...wordingLines(card, ui),
      sourceLinks(card, ui),
    ]),
  );
  return host;
}
