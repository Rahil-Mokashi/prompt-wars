import { reflexCard } from '../actions/build-actions';
import { CONCEPT_INFO, findConcepts, reflexTopics } from '../domain/reflex/reflex';
import { STRINGS } from './i18n';
import { el, renderCard, type CardHandlers } from './render';

/**
 * Shows stored guidance for what the text mentions, without network or AI. Empties the panel when
 * nothing matches.
 * @param container - reflex section
 * @param text - what the person typed so far
 * @param handlers - copy and read-aloud callbacks
 * @returns true when there is something to show
 */
export function renderReflex(
  container: HTMLElement,
  text: string,
  handlers: CardHandlers,
): boolean {
  const hits = findConcepts(text);
  const cards = reflexTopics(hits)
    .map(reflexCard)
    .filter((card) => card !== null);
  // A blood thinner alone is not an emergency; the rules use it together with a head injury.
  const callOnly = hits.filter(
    ({ concept }) => CONCEPT_INFO[concept].ruleId === null && concept !== 'blood-thinner',
  );
  const found = cards.length + callOnly.length > 0;
  container.hidden = !found;
  if (!found) {
    container.replaceChildren();
    return false;
  }
  const warnings = callOnly.map(({ concept }) =>
    el('p', STRINGS.reflexCall(CONCEPT_INFO[concept].label), 'reflex-call'),
  );
  const list = el('ol', undefined, 'cards');
  list.append(...cards.map((card) => renderCard(card, handlers)));
  container.replaceChildren(
    el('h2', STRINGS.reflexTitle),
    el('p', STRINGS.reflexNote, 'meta'),
    ...warnings,
    ...(cards.length > 0 ? [list] : []),
  );
  return true;
}
