import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildActionPlan } from '../../src/actions/build-actions';
import { renderResult } from '../../src/ui/render';
import { uiText } from '../../src/i18n';
import type { Action } from '../../src/domain/types';
import { makeExtraction } from './fixtures';

/**
 * End-to-end trust tests: model JSON in, rendered cards out. They only look at what a person
 * would see, so they describe the promise ("a tick means checked") and not the implementation.
 */
let answer = '';
const generateContent = vi.fn(() => Promise.resolve({ response: { text: () => answer } }));
vi.mock('firebase/ai', () => ({ getGenerativeModel: () => ({ generateContent }) }));
vi.mock('../../src/firebase', () => ({ getAiClient: () => ({}) }));

const { verify } = await import('../../src/ai/verify');

const TICK = '✔';

async function renderCards(actions: Action[], verdicts: object[]): Promise<HTMLElement[]> {
  answer = JSON.stringify({ verdicts });
  const result = await verify(makeExtraction({ severity: 'high', actions }));
  const container = document.createElement('section');
  const handlers = { copy: vi.fn(), speak: vi.fn(), share: vi.fn(), print: vi.fn() };
  const meta = { model: 'test', extractMs: 1, verifyMs: 1 };
  const ui = uiText('en', false);
  renderResult(container, result, buildActionPlan(result, ui), meta, handlers, ui);
  // One step is shown at a time; open the full list so that every step is looked at.
  [...container.querySelectorAll('button')]
    .find((b) => b.textContent === ui.labels.allSteps)
    ?.click();
  return [...container.querySelectorAll<HTMLElement>('.card, .help-item')];
}

const cardWith = (cards: HTMLElement[], text: string): HTMLElement | undefined =>
  cards.find((card) => card.textContent.includes(text));

afterEach(() => generateContent.mockClear());

describe('a match badge is only shown for what was checked', () => {
  it('does not let two actions with the same priority share one verdict', async () => {
    const cards = await renderCards(
      [
        { priority: 1, type: 'first_aid', title: 'Cool it', instruction: 'Use running water.' },
        { priority: 1, type: 'first_aid', title: 'Butter', instruction: 'Rub butter on the burn.' },
      ],
      [{ id: 'a1', priority: 1, verdict: 'supported', ruleId: 'burns' }],
    );
    const unchecked = cardWith(cards, 'Rub butter on the burn.');
    expect(unchecked).toBeDefined();
    expect(unchecked?.textContent).not.toContain(TICK);
  });

  it('never gives an unchecked monitor action a match badge', async () => {
    const cards = await renderCards(
      [{ priority: 1, type: 'monitor', title: 'Medicine', instruction: 'Double his next dose.' }],
      [],
    );
    const monitor = cardWith(cards, 'Double his next dose.');
    expect(monitor).toBeDefined();
    expect(monitor?.textContent).not.toContain(TICK);
  });

  it('writes the Call 112, map and share cards itself, never with model text or a badge', async () => {
    const cards = await renderCards(
      [
        { priority: 1, type: 'call', title: 'MODEL-CALL', instruction: 'MODEL-CALL-TEXT' },
        { priority: 2, type: 'navigate', title: 'MODEL-NAV', instruction: 'MODEL-NAV-TEXT' },
        { priority: 3, type: 'share', title: 'MODEL-SHARE', instruction: 'MODEL-SHARE-TEXT' },
      ],
      [],
    );
    const shown = cards.map((card) => card.textContent).join(' ');
    expect(shown).toContain('Call 112');
    expect(shown).not.toContain('MODEL-');
    expect(shown).not.toContain(TICK);
  });
});
