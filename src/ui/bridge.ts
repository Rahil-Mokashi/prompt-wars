import { STAGES, type Stage, type StageState } from '../app/pipeline';
import type { Labels, UiText } from '../i18n';
import { el } from './dom';

const STAGE_LABEL: Readonly<Record<Stage, keyof Labels & `stage${string}`>> = {
  heard: 'stageHeard',
  understood: 'stageUnderstood',
  checked: 'stageChecked',
  act: 'stageAct',
};

/**
 * The bridge from "Heard" to "Act". Each arch fills only when that pipeline stage reports that it
 * finished, so the picture never runs ahead of the work.
 */
export class Bridge {
  private readonly states = new Map<Stage, StageState>();

  /**
   * @param container - ordered list element
   * @param ui - current text pack
   */
  constructor(
    private readonly container: HTMLElement,
    private ui: UiText,
  ) {
    this.reset();
  }

  /** Puts every stage back to idle. */
  reset(): void {
    for (const stage of STAGES) this.states.set(stage, 'idle');
    this.render();
  }

  /** Records what a stage just did. */
  set(stage: Stage, state: StageState): void {
    this.states.set(stage, state);
    this.render();
  }

  /** Marks the stage that was running as failed. */
  failActive(): void {
    for (const [stage, state] of this.states) if (state === 'active') this.set(stage, 'failed');
  }

  /** Switches language. */
  setText(ui: UiText): void {
    this.ui = ui;
    this.render();
  }

  private stateText(state: StageState): string {
    const { stageDone, stageFailed } = this.ui.labels;
    if (state === 'done') return stageDone;
    return state === 'failed' ? stageFailed : '';
  }

  private render(): void {
    const items = STAGES.map((stage) => {
      const state = this.states.get(stage) ?? 'idle';
      const item = el('li', undefined, 'pier');
      item.dataset.state = state;
      if (state === 'active') item.setAttribute('aria-current', 'step');
      const note = this.stateText(state);
      const mark = el('span', { done: '✓', failed: '!', active: '', idle: '' }[state], 'pier-mark');
      mark.setAttribute('aria-hidden', 'true');
      item.append(mark, el('span', this.ui.labels[STAGE_LABEL[stage]], 'pier-name'));
      if (note) item.append(el('span', `: ${note}`, 'visually-hidden'));
      return item;
    });
    this.container.replaceChildren(...items);
  }
}
