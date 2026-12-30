import { reflexCard, ruleCard } from '../actions/build-actions';
import { GUIDANCE } from '../domain/guidance';
import { CONCEPT_RULES, findConcepts, reflexTopics } from '../domain/reflex/reflex';
import type { UiText } from '../i18n';
import { fillCard, type CardHandlers } from './card';
import { el, inLang, safely } from './dom';
import { icon } from './icons';

/**
 * Shows stored guidance for what the text mentions, without network or AI. Empties the panel when
 * nothing matches.
 * @param container - reflex section
 * @param text - what the person typed so far
 * @param handlers - copy and read-aloud callbacks
 * @param ui - current text pack
 * @returns true when there is something to show
 */
export function renderReflex(
  container: HTMLElement,
  text: string,
  handlers: CardHandlers,
  ui: UiText,
): boolean {
  const hits = findConcepts(text);
  const cards = reflexTopics(hits)
    .map((topic) => reflexCard(topic, ui))
    .filter((card) => card !== null);
  // A blood thinner alone is not an emergency; the rules use it together with a head injury.
  const callOnly = hits.filter(
    ({ concept }) => CONCEPT_RULES[concept] === null && concept !== 'blood-thinner',
  );
  const found = cards.length + callOnly.length > 0;
  container.hidden = !found;
  if (!found) {
    container.replaceChildren();
    return false;
  }
  const { safety, labels } = ui;
  const warnings = callOnly.map(({ concept }) =>
    safely(el('p', safety.reflexCall(safety.concepts[concept]), 'reflex-call'), ui),
  );
  const list = el('ol', undefined, 'cards');
  list.append(...cards.map((card) => fillCard(el('li', undefined, 'card'), card, handlers, ui)));
  container.replaceChildren(
    el('h2', labels.reflexTitle),
    el('p', labels.reflexNote, 'meta'),
    ...warnings,
    ...(cards.length > 0 ? [list] : []),
  );
  return true;
}

/**
 * Lists every stored topic, closed by default, so guidance can be opened with no typing, no
 * network and no AI.
 * @param container - topics section
 * @param handlers - copy and read-aloud callbacks
 * @param ui - current text pack
 */
export function renderTopics(container: HTMLElement, handlers: CardHandlers, ui: UiText): void {
  const items = GUIDANCE.map((rule) => {
    const card = ruleCard(rule, ui);
    const topic = el('details', undefined, 'topic');
    const summary = el('summary');
    summary.append(icon(rule.id), inLang(el('span', card.title), card.textLang, ui));
    topic.append(summary, fillCard(el('div', undefined, 'topic-body'), card, handlers, ui));
    return topic;
  });
  container.replaceChildren(el('h2', ui.labels.topicsTitle), ...items);
}
