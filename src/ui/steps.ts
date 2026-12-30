import type { ActionCard } from '../actions/build-actions';
import type { UiText } from '../i18n';
import { fillCard, type CardHandlers } from './card';
import { button, el } from './dom';

/**
 * Shows the steps one at a time, with a switch to the full list. Moving between steps moves focus
 * to the new step's heading, so a screen reader reads it next.
 * @param steps - steps in order, never empty
 * @param handlers - copy and read-aloud callbacks
 * @param ui - current text pack
 */
export function stepViewer(
  steps: readonly ActionCard[],
  handlers: CardHandlers,
  ui: UiText,
): HTMLElement {
  const { labels } = ui;
  const stage = el('div', undefined, 'step-stage');
  const nav = el('div', undefined, 'step-nav');
  const progress = el('p', undefined, 'step-count');
  let index = 0;
  let showAll = false;

  const focusHeading = (): void => stage.querySelector<HTMLElement>('h3')?.focus();
  const go = (by: number): void => {
    index += by;
    render();
    focusHeading();
  };
  const back = button(labels.back, 'btn btn-secondary', () => go(-1));
  const next = button(labels.next, 'btn btn-primary', () => go(1));
  const toggle = button(labels.allSteps, 'btn btn-quiet', () => {
    showAll = !showAll;
    render();
    focusHeading();
  });

  function render(): void {
    const single = steps[index];
    if (showAll || !single) {
      const list = el('ol', undefined, 'cards');
      list.append(
        ...steps.map((card) => fillCard(el('li', undefined, 'card'), card, handlers, ui)),
      );
      stage.replaceChildren(list);
    } else {
      stage.replaceChildren(fillCard(el('div', undefined, 'card card-now'), single, handlers, ui));
    }
    progress.textContent = showAll ? '' : labels.stepOf(index + 1, steps.length);
    back.hidden = showAll || index === 0;
    next.hidden = showAll || index === steps.length - 1;
    toggle.textContent = showAll ? labels.oneStep : labels.allSteps;
  }

  render();
  const root = el('div', undefined, 'steps');
  const top = el('div', undefined, 'step-top');
  top.append(el('h2', labels.doNow), progress);
  nav.append(back, next, ...(steps.length > 1 ? [toggle] : []));
  root.append(top, stage, nav);
  return root;
}
