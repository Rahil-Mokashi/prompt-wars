import { buildCallScripts, scriptText } from '../actions/call-script';
import type { Extraction } from '../domain/types';
import type { UiText } from '../i18n';
import type { CardHandlers } from './card';
import { button, el, safely } from './dom';

/**
 * Large-type card to read from during the call, or to show to a doctor. It is printed or shared
 * only when the person taps; nothing is stored or sent by itself.
 * @param extraction - the (escalated) extraction
 * @param handlers - share and print callbacks
 * @param ui - current text pack
 */
export function handoffCard(
  extraction: Extraction,
  handlers: CardHandlers,
  ui: UiText,
): HTMLElement {
  const scripts = buildCallScripts(extraction, ui);
  const section = el('section', undefined, 'handoff');
  const columns = scripts.map((script) => {
    const column = el('div', undefined, 'script');
    if (script.lang !== ui.lang) column.lang = script.lang;
    const list = el('dl');
    for (const { label, value } of script.lines) list.append(el('dt', label), el('dd', value));
    column.append(el('h2', script.title), list);
    return column;
  });
  const grid = el('div', undefined, 'scripts');
  grid.append(...columns);
  const text = `${scripts.map(scriptText).join('\n\n')}\n\n${ui.safety.script.note}`;
  const row = el('div', undefined, 'card-actions');
  row.append(
    button(ui.labels.share, 'btn btn-secondary', () => handlers.share(text)),
    button(ui.labels.print, 'btn btn-secondary', () => handlers.print()),
  );
  section.append(grid, safely(el('p', ui.safety.script.note, 'meta'), ui), row);
  return section;
}
