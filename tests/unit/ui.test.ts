import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildActionPlan } from '../../src/actions/build-actions';
import { CPR_RATE_RANGE, MS_PER_MINUTE } from '../../src/config';
import { findRule, GUIDANCE } from '../../src/domain/guidance';
import type { VerifiedResult } from '../../src/domain/types';
import { applyVerdicts, runRules } from '../../src/domain/verifier';
import { uiText, type UiText } from '../../src/i18n';
import { announce, focusResults } from '../../src/ui/a11y';
import { Bridge } from '../../src/ui/bridge';
import { BEAT_MS, Pacer, pacerControl } from '../../src/ui/pacer';
import { renderReflex, renderTopics } from '../../src/ui/reflex-panel';
import { renderResult } from '../../src/ui/render';
import { applyStaticText } from '../../src/ui/static-text';
import { makeExtraction } from './fixtures';

const EN = uiText('en', false);
const { labels, safety } = EN;
const meta = { model: 'test-model', extractMs: 1500, verifyMs: 250 };

function resultFor(overrides = {}, method: 'web' | 'guidance' = 'guidance'): VerifiedResult {
  return { ...runRules(makeExtraction(overrides)), method, reflex: [], checkCompleted: true };
}

const buttonNamed = (root: HTMLElement, text: string) =>
  [...root.querySelectorAll('button')].find((b) => b.textContent === text);

function render(
  result: VerifiedResult,
  { ui = EN, all = true }: { ui?: UiText; all?: boolean } = {},
) {
  const container = document.createElement('section');
  const handlers = { copy: vi.fn(), speak: vi.fn(), share: vi.fn(), print: vi.fn() };
  renderResult(container, result, buildActionPlan(result, ui), meta, handlers, ui);
  if (all) buttonNamed(container, ui.labels.allSteps)?.click();
  return { container, handlers };
}

/** A result with one step and one verdict for it. */
function checked(
  step: { title: string; instruction: string },
  verdict: 'supported' | 'not_supported',
  ruleId: string,
): VerifiedResult {
  const rules = runRules(
    makeExtraction({ actions: [{ priority: 1, type: 'first_aid', ...step }] }),
  );
  const actions = applyVerdicts(rules.actions, [{ id: 'a1', verdict, ruleId }]);
  return { ...rules, actions, method: 'guidance', reflex: [], checkCompleted: true };
}

describe('renderResult', () => {
  it('renders severity, summary, steps and latency', () => {
    const { container } = render(resultFor({ severity: 'high' }));
    expect(container.querySelector('.badge')?.textContent).toBe('High severity');
    expect(container.textContent).toContain('A man cut his hand.');
    expect(container.querySelectorAll('.card').length).toBeGreaterThan(1);
    expect(container.textContent).toContain(labels.timing('1.5', '0.3', 'test-model'));
  });

  it('says how the steps were checked, and never claims a check that did not run', () => {
    expect(render(resultFor({}, 'web')).container.textContent).toContain(safety.webVerified);
    const guidance = render(resultFor()).container.textContent;
    expect(guidance).toContain(safety.guidanceChecked);
    expect(guidance).not.toContain(safety.webVerified);
    const failed = render({ ...resultFor(), checkCompleted: false }).container.textContent;
    expect(failed).toContain(safety.checkNotRun);
    expect(failed).not.toContain(safety.guidanceChecked);
  });

  it('shows the stored passage first and the conflicting AI wording as a warning', () => {
    const step = { title: 'Tie it', instruction: 'Tie a tourniquet.' };
    const { container } = render(checked(step, 'not_supported', 'snakebite'));
    const card = container.querySelector('.card');
    expect(card?.querySelector('h3')?.textContent).toBe('Snakebite');
    expect(card?.querySelector('.detail')?.textContent).toBe(findRule('snakebite')?.rule);
    const warning = card?.querySelector('.conflict')?.textContent;
    expect(warning).toBe(`${safety.aiConflict}: Tie it. Tie a tourniquet.`);
    expect(card?.textContent).not.toContain('✔');
  });

  it('names the document and page in the match badge', () => {
    const step = { title: 'Cool', instruction: 'Cool it.' };
    const { container } = render(checked(step, 'supported', 'burns'));
    expect(container.textContent).toContain(
      '✔ Key point matches MoHFW Emergency Care Module for ASHA, p. 16',
    );
    const link = container.querySelector<HTMLAnchorElement>('.sources a');
    expect(link?.rel).toBe('noopener noreferrer');
    expect(link?.href).toMatch(/\.pdf#page=16$/);
  });

  it('says so first when reading unchecked advice aloud', () => {
    const { container, handlers } = render(resultFor());
    container.querySelector<HTMLButtonElement>('button[aria-label="Read aloud: Press"]')?.click();
    expect(handlers.speak).toHaveBeenCalledWith(
      'Not checked. Press. Press a clean cloth on it.',
      'en',
    );
  });

  it('renders model text as text, never as HTML', () => {
    const payload = '<img src=x onerror="window.pwned=1"><script>window.pwned=1</script>';
    const { container } = render(resultFor({ situation_summary: payload }));
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent).toContain(payload);
  });

  it('shows call links, status in words, risk flags and missing information', () => {
    const { container } = render(
      resultFor({ key_facts: ['Severe chest pain'], confidence: 0.2, missing_info: ['Time'] }),
    );
    expect(container.querySelector('a[href="tel:112"]')?.textContent).toBe('Call 112 now');
    expect(container.textContent).toContain(safety.needsCheck);
    expect(container.textContent).toContain('can be life-threatening');
    expect(container.textContent).toContain('Still unknown: Time');
  });

  it('copies the hospital summary', () => {
    const { container, handlers } = render(resultFor());
    container.querySelector<HTMLButtonElement>('button[aria-label^="Copy"]')?.click();
    expect(handlers.copy).toHaveBeenCalledWith(expect.stringContaining('EMERGENCY HANDOFF'));
  });
});

describe('call card', () => {
  it('shares and prints only when tapped', () => {
    const { container, handlers } = render(resultFor({ location_hint: 'Dadar' }));
    expect(container.querySelector('.handoff')?.textContent).toContain('Dadar');
    expect(handlers.share).not.toHaveBeenCalled();
    buttonNamed(container, labels.share)?.click();
    expect(handlers.share).toHaveBeenCalledWith(expect.stringContaining('Where: Dadar'));
    buttonNamed(container, labels.print)?.click();
    expect(handlers.print).toHaveBeenCalledOnce();
  });
});

describe('one step at a time', () => {
  it('moves with Next and Back, and moves focus to the new heading', () => {
    const { container } = render(resultFor({ severity: 'high' }), { all: false });
    document.body.append(container);
    const title = () => container.querySelector('.card-now h3')?.textContent;
    expect(title()).toBe('Call 112 now');
    expect(container.querySelector('.step-count')?.textContent).toBe('Step 1 of 2');
    expect(buttonNamed(container, labels.back)?.hidden).toBe(true);
    buttonNamed(container, labels.next)?.click();
    expect(title()).toBe('Press');
    expect(document.activeElement?.textContent).toBe('Press');
    expect(buttonNamed(container, labels.next)?.hidden).toBe(true);
    buttonNamed(container, labels.back)?.click();
    expect(title()).toBe('Call 112 now');
    buttonNamed(container, labels.allSteps)?.click();
    expect(container.querySelectorAll('.steps .card')).toHaveLength(2);
    container.remove();
  });
});

describe('languages', () => {
  const burn = checked({ title: 'Cool', instruction: 'Cool it.' }, 'supported', 'burns');
  const localized: VerifiedResult = {
    ...burn,
    extraction: {
      ...burn.extraction,
      localized: { situation_summary: 'हाथ जल गया।', missing_info: [] },
    },
  };

  it.each(['hi', 'mr'] as const)(
    '%s, setting off: labels change, guidance stays English',
    (lang) => {
      const ui = uiText(lang, false);
      const { container } = render(localized, { ui });
      expect(container.textContent).toContain(ui.labels.situation);
      const detail = container.querySelector<HTMLElement>('.card .detail');
      expect(detail?.textContent).toBe(findRule('burns')?.rule);
      expect(detail?.lang).toBe('en');
      expect(container.textContent).not.toContain('हाथ जल गया।');
      expect(container.querySelector('.original')).toBeNull();
    },
  );

  it.each(['hi', 'mr'] as const)(
    '%s, setting on: marks it unreviewed, English one tap away',
    (lang) => {
      const ui = uiText(lang, true);
      const { container } = render(localized, { ui });
      const card = container.querySelector('.card');
      expect(card?.querySelector('.detail')?.textContent).not.toBe(findRule('burns')?.rule);
      expect(card?.querySelector('.original summary')?.textContent).toContain(
        ui.labels.notReviewed,
      );
      expect(card?.querySelector('.original p')?.textContent).toContain(findRule('burns')?.rule);
      expect(container.textContent).toContain('हाथ जल गया।');
    },
  );

  it('marks English safety text as English inside a Hindi page', () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<a data-safety="callNow"></a><p data-label="tagline"></p><section data-label-aria="results"></section>';
    applyStaticText(root, uiText('hi', false));
    const call = root.querySelector<HTMLElement>('a');
    expect(call?.textContent).toBe('Call 112 now');
    expect(call?.lang).toBe('en');
    expect(root.querySelector('p')?.textContent).toBe(uiText('hi').labels.tagline);
    expect(root.querySelector('section')?.getAttribute('aria-label')).toBe('नतीजे');
    applyStaticText(root, uiText('hi', true));
    expect(call?.textContent).toContain('112');
    expect(call?.hasAttribute('lang')).toBe(false);
  });
});

describe('renderReflex', () => {
  const panel = (text: string, ui = EN) => {
    const container = document.createElement('section');
    const shown = renderReflex(
      container,
      text,
      { copy: vi.fn(), speak: vi.fn(), share: vi.fn(), print: vi.fn() },
      ui,
    );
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
  it('understands Hindi with translations off, and answers in English with 112', () => {
    const { container } = panel('सीने में दर्द, सांस नहीं ले रहा', uiText('hi', false));
    expect(container.textContent).toContain('chest pain. If this is happening now, call 112.');
    expect(container.textContent).toContain(findRule('not-breathing')?.rule);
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
  it('lists every stored topic', () => {
    const container = document.createElement('section');
    renderTopics(container, { copy: vi.fn(), speak: vi.fn(), share: vi.fn(), print: vi.fn() }, EN);
    expect(container.querySelectorAll('details.topic')).toHaveLength(GUIDANCE.length);
    expect(container.textContent).not.toContain('You mentioned');
  });
});

describe('Bridge', () => {
  it('shows only what was reported, in words as well as colour', () => {
    const list = document.createElement('ol');
    const bridge = new Bridge(list, EN);
    const states = () => [...list.children].map((li) => (li as HTMLElement).dataset.state);
    expect(states()).toEqual(['idle', 'idle', 'idle', 'idle']);
    bridge.set('heard', 'done');
    bridge.set('understood', 'active');
    expect(states()).toEqual(['done', 'active', 'idle', 'idle']);
    expect(list.textContent).toContain('Heard: done');
    bridge.failActive();
    expect(states()).toEqual(['done', 'failed', 'idle', 'idle']);
    expect(list.textContent).toContain('Understood: did not finish');
    bridge.setText(uiText('mr', false));
    expect(list.textContent).toContain('ऐकले');
    bridge.reset();
    expect(states()).toEqual(['idle', 'idle', 'idle', 'idle']);
  });
});

describe('Pacer', () => {
  it('beats inside the sourced 100 to 120 range', () => {
    expect(MS_PER_MINUTE / BEAT_MS).toBeGreaterThanOrEqual(CPR_RATE_RANGE.min);
    expect(MS_PER_MINUTE / BEAT_MS).toBeLessThanOrEqual(CPR_RATE_RANGE.max);
  });
  it('does not drift when timers fire late', () => {
    let clock = 0;
    let pending: (() => void) | null = null;
    let due = 0;
    const beats: number[] = [];
    const pacer = new Pacer((count) => beats.push(count), {
      now: () => clock,
      setTimer: (callback, delay) => {
        pending = callback;
        due = clock + delay;
        return 1;
      },
      clearTimer: () => (pending = null),
    });
    pacer.start();
    pacer.start();
    for (let i = 0; i < 110; i += 1) {
      clock = due + 20;
      pending!();
    }
    expect(beats).toHaveLength(111);
    expect(clock).toBeCloseTo(MS_PER_MINUTE + 20, 0);
    pacer.stop();
    expect(pacer.running).toBe(false);
    expect(pending).toBeNull();
  });
  it('starts only on tap, toggles, and stops when it leaves the page', () => {
    vi.useFakeTimers();
    const control = pacerControl(EN);
    document.body.append(control);
    const count = () => control.querySelector('.pacer-count')?.textContent;
    vi.advanceTimersByTime(3000);
    expect(count()).toBe('0');
    const toggle = control.querySelector('button')!;
    toggle.click();
    vi.advanceTimersByTime(BEAT_MS * 2 + 1);
    expect(count()).toBe('3');
    expect(toggle.textContent).toBe(labels.pacerStop);
    toggle.click();
    vi.advanceTimersByTime(3000);
    expect(count()).toBe('3');
    toggle.click();
    control.remove();
    vi.advanceTimersByTime(3000);
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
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
