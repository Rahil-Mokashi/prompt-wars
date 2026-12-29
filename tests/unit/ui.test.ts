import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildActionCards } from '../../src/actions/build-actions';
import { applyVerdicts, runRules } from '../../src/domain/verifier';
import { findRule } from '../../src/domain/guidance';
import { findConcepts, reflexTopics } from '../../src/domain/reflex/reflex';
import { announce, focusResults } from '../../src/ui/a11y';
import { STRINGS } from '../../src/ui/i18n';
import { clearBusy, renderResult, renderSkeleton } from '../../src/ui/render';
import { renderReflex } from '../../src/ui/reflex-panel';
import type { VerifiedResult } from '../../src/domain/types';
import { makeExtraction } from './fixtures';

const meta = { model: 'test-model', extractMs: 1500, verifyMs: 250 };

function resultFor(overrides = {}, method: 'web' | 'guidance' = 'guidance'): VerifiedResult {
  return { ...runRules(makeExtraction(overrides)), method, reflex: [], checkCompleted: true };
}

function render(result: VerifiedResult) {
  const container = document.createElement('section');
  const handlers = { copy: vi.fn(), speak: vi.fn() };
  renderResult(container, result, buildActionCards(result), meta, handlers);
  return { container, handlers };
}

describe('renderResult', () => {
  it('renders severity, summary, cards and latency', () => {
    const { container } = render(resultFor({ severity: 'high' }));
    expect(container.querySelector('.badge')?.textContent).toBe('HIGH severity');
    expect(container.textContent).toContain('A man cut his hand.');
    expect(container.querySelectorAll('.card').length).toBeGreaterThan(1);
    expect(container.textContent).toContain('Extract 1.5 s, verify 0.3 s, model test-model');
  });

  it('says "Web verified" only for the web method', () => {
    expect(render(resultFor({}, 'web')).container.textContent).toContain(STRINGS.webVerified);
    const guidance = render(resultFor({}, 'guidance')).container.textContent;
    expect(guidance).toContain(STRINGS.guidanceChecked);
    expect(guidance).not.toContain(STRINGS.webVerified);
  });

  it('does not claim a guidance check that did not run', () => {
    const { container } = render({ ...resultFor(), checkCompleted: false });
    expect(container.textContent).toContain(STRINGS.checkNotRun);
    expect(container.textContent).not.toContain(STRINGS.guidanceChecked);
  });

  it('shows the stored passage first and the conflicting AI wording as a warning', () => {
    const rules = runRules(
      makeExtraction({
        actions: [
          { priority: 1, type: 'first_aid', title: 'Tie it', instruction: 'Tie a tourniquet.' },
        ],
      }),
    );
    const actions = applyVerdicts(rules.actions, [
      { id: 'a1', verdict: 'not_supported', ruleId: 'snakebite' },
    ]);
    const { container } = render({
      ...rules,
      actions,
      method: 'guidance',
      reflex: [],
      checkCompleted: true,
    });
    const card = [...container.querySelectorAll('.card')].find((c) =>
      c.textContent.includes('Tie a tourniquet.'),
    );
    expect(card?.querySelector('h3')?.textContent).toBe('Snakebite');
    expect(card?.textContent).toContain(`${STRINGS.aiConflict}: Tie it. Tie a tourniquet.`);
    expect(card?.textContent).not.toContain('✔');
  });

  it('names the document and page in the match badge', () => {
    const rules = runRules(makeExtraction());
    const actions = applyVerdicts(rules.actions, [
      { id: 'a1', verdict: 'supported', ruleId: 'burns' },
    ]);
    const { container } = render({
      ...rules,
      actions,
      method: 'guidance',
      reflex: [],
      checkCompleted: true,
    });
    expect(container.textContent).toContain(
      '✔ Matches MoHFW Emergency Care Module for ASHA, p. 16',
    );
  });

  it('says so first when reading unchecked advice aloud', () => {
    const { container, handlers } = render(resultFor());
    container.querySelector<HTMLButtonElement>('button[aria-label="Read aloud: Press"]')?.click();
    expect(handlers.speak).toHaveBeenCalledWith(
      expect.stringMatching(/^Needs human check\. Press/),
    );
  });

  it('renders model text as text, never as HTML', () => {
    const payload = '<img src=x onerror="window.pwned=1"><script>window.pwned=1</script>';
    const { container } = render(resultFor({ situation_summary: payload }));
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).toContain(payload);
  });

  it('labels call links, marks status with text and shows risk flags', () => {
    const { container } = render(resultFor({ key_facts: ['Severe chest pain'], confidence: 0.2 }));
    const call = container.querySelector<HTMLAnchorElement>('a[href="tel:112"]');
    expect(call?.getAttribute('aria-label')).toBe('Call: Call 112 now');
    expect(container.textContent).toContain(STRINGS.needsCheck);
    expect(container.textContent).toContain('can be life-threatening');
  });

  it('lists missing information and source links safely', () => {
    const result = resultFor({ missing_info: ['Time of the fall'] });
    result.actions[0] = {
      ...result.actions[0]!,
      status: 'guidance_match',
      sources: [
        { name: 'WHO', url: 'https://www.who.int' },
        { name: 'NDMA', url: 'https://ndma.gov.in' },
      ],
    };
    const { container } = render(result);
    expect(container.textContent).toContain('Still unknown: Time of the fall');
    const link = container.querySelector<HTMLAnchorElement>('.sources a');
    expect(link?.rel).toBe('noopener noreferrer');
    expect(container.querySelectorAll('.sources a')).toHaveLength(2);
  });

  it('wires the copy and read-aloud buttons to the handlers', () => {
    const { container, handlers } = render(resultFor());
    const copy = container.querySelector<HTMLButtonElement>('button[aria-label^="Copy"]');
    copy?.click();
    expect(handlers.copy).toHaveBeenCalledWith(expect.stringContaining('EMERGENCY HANDOFF'));
    const speak = container.querySelector<HTMLButtonElement>('button[aria-label^="Read aloud"]');
    speak?.click();
    expect(handlers.speak).toHaveBeenCalled();
  });
});

describe('renderReflex', () => {
  const panel = (text: string) => {
    const container = document.createElement('section');
    const shown = renderReflex(container, text, { copy: vi.fn(), speak: vi.fn() });
    return { container, shown };
  };
  it('shows stored guidance, worded as what the person mentioned', () => {
    const { container, shown } = panel('saans nahi le raha');
    expect(shown).toBe(true);
    expect(container.textContent).toContain(
      'You mentioned: not breathing. If this is happening now:',
    );
    expect(container.textContent).toContain(findRule('not-breathing')?.rule);
    expect(container.textContent).not.toMatch(/detected|diagnos/i);
  });
  it('points to 112 when there is no stored passage for a red flag', () => {
    const { container } = panel('chest pain');
    expect(container.textContent).toContain('chest pain. If this is happening now, call 112.');
    expect(container.querySelector('.card')).toBeNull();
  });
  it('stays empty and hidden when nothing matches or only a medicine is named', () => {
    for (const text of ['hello there', '', 'takes warfarin']) {
      const { container, shown } = panel(text);
      expect(shown).toBe(false);
      expect(container.hidden).toBe(true);
      expect(container.childElementCount).toBe(0);
    }
  });
});

describe('stored guidance in the result', () => {
  it('adds what the AI missed and puts it before the AI steps', () => {
    const result = {
      ...resultFor(),
      reflex: reflexTopics(findConcepts('saans nahi le raha, not unconscious')),
    };
    const titles = buildActionCards(result).map((card) => card.title);
    const at = (title: string) => titles.indexOf(title);
    expect(at('Not breathing, no response')).toBeGreaterThan(0);
    expect(at('Not breathing, no response')).toBeLessThan(at('Press'));
    expect(at('Unconscious but breathing')).toBeGreaterThan(at('Press'));
  });
});

describe('skeleton and busy state', () => {
  it('shows a skeleton and sets aria-busy, then clears it', () => {
    const container = document.createElement('section');
    renderSkeleton(container);
    expect(container.querySelectorAll('.skeleton').length).toBeGreaterThan(0);
    expect(container.getAttribute('aria-busy')).toBe('true');
    clearBusy(container);
    expect(container.hasAttribute('aria-busy')).toBe(false);
  });
});

describe('a11y helpers', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('announces by clearing then setting the live region', () => {
    const region = document.createElement('div');
    announce(region, 'Done');
    expect(region.textContent).toBe('');
    vi.runAllTimers();
    expect(region.textContent).toBe('Done');
  });

  it('moves focus to the results container', () => {
    const element = document.createElement('section');
    element.tabIndex = -1;
    document.body.append(element);
    focusResults(element);
    expect(document.activeElement).toBe(element);
    element.remove();
  });
});
