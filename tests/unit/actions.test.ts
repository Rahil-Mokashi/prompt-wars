import { describe, expect, it } from 'vitest';
import { buildActionPlan } from '../../src/actions/build-actions';
import { buildCallScripts, scriptText } from '../../src/actions/call-script';
import { buildErSummary } from '../../src/actions/er-summary';
import { findConcepts, reflexTopics } from '../../src/domain/reflex/reflex';
import { hospitalMapsLink, telLink } from '../../src/actions/links';
import { uiText } from '../../src/i18n';
import type { Extraction } from '../../src/domain/types';
import { applyVerdicts, runRules } from '../../src/domain/verifier';
import { makeExtraction } from './fixtures';

function resultFor(overrides: Partial<Extraction> = {}) {
  const rules = runRules(makeExtraction(overrides));
  return { ...rules, method: 'guidance' as const, reflex: [], checkCompleted: true };
}

describe('links', () => {
  it('builds tel links and strips unsafe characters', () => {
    expect(telLink('112')).toBe('tel:112');
    expect(telLink('+91 98 76<script>')).toBe('tel:+919876');
  });
  it('builds a Maps link with and without a location', () => {
    expect(hospitalMapsLink(null)).toContain('hospital%20near%20me');
    expect(hospitalMapsLink(' Dadar ')).toContain('hospital%20near%20Dadar');
  });
});

describe('buildErSummary', () => {
  it('includes patient details and omits empty sections', () => {
    const text = buildErSummary(
      makeExtraction({
        patient: { age: 72, allergies: [], medications: ['Warfarin'], conditions: [] },
        location_hint: 'Dadar',
      }),
    );
    expect(text).toContain('Age: 72');
    expect(text).toContain('Medications: Warfarin');
    expect(text).toContain('Location: Dadar');
    expect(text).not.toContain('Allergies');
  });
  it('handles a null patient', () => {
    expect(buildErSummary(makeExtraction({ patient: null }))).toContain('Severity: LOW');
  });
});

const ui = uiText('en', false);
const planFor = (overrides: Partial<Extraction> = {}) => buildActionPlan(resultFor(overrides), ui);
const hrefs = (cards: { href?: string }[]) => cards.map((card) => card.href);

describe('buildActionPlan', () => {
  it('makes Call 112 the first step for high and critical severity', () => {
    for (const severity of ['high', 'critical'] as const) {
      const { steps, help } = planFor({ severity });
      expect(steps[0]?.href).toBe('tel:112');
      expect(hrefs(help)).toContain('tel:108');
      expect(help.some((card) => card.href?.includes('google.com/maps'))).toBe(true);
    }
  });
  it('starts with the advice for low severity, and with Call 112 when there is no advice', () => {
    expect(planFor().steps[0]?.title).toBe('Press');
    expect(hrefs(planFor().help)).not.toContain('tel:108');
    expect(planFor({ actions: [] }).steps[0]?.href).toBe('tel:112');
  });
  it('offers a hospital search when the model suggested going to one', () => {
    const go = { priority: 1, type: 'navigate' as const, title: 'Go', instruction: 'Hospital.' };
    const { help } = planFor({ actions: [go] });
    expect(help.find((card) => card.kind === 'link')?.href).toContain('google.com/maps');
  });
  it('always offers the summary for the hospital', () => {
    const copy = planFor().help.find((card) => card.kind === 'copy');
    expect(copy?.copyText).toContain('EMERGENCY HANDOFF');
  });
  it('writes the Call 112 text itself, never from the model', () => {
    const call = { priority: 1, type: 'call' as const, title: 'X', instruction: 'Call 999.' };
    const [card] = planFor({ actions: [call] }).steps;
    expect(card?.detail).toBe('National emergency number. Say where you are and what happened.');
    expect(card?.status).toBeUndefined();
  });
  it('merges steps covered by one rule and keeps every wording and warning', () => {
    const step = (title: string) => ({
      priority: 1,
      type: 'first_aid' as const,
      title,
      instruction: '.',
    });
    const rules = runRules(makeExtraction({ actions: [step('One'), step('Two')] }));
    const actions = applyVerdicts(rules.actions, [
      { id: 'a1', verdict: 'supported', ruleId: 'burns' },
      { id: 'a2', verdict: 'not_supported', ruleId: 'burns' },
    ]);
    const { steps } = buildActionPlan(
      { ...rules, actions, method: 'guidance', reflex: [], checkCompleted: true },
      ui,
    );
    expect(steps).toHaveLength(1);
    expect(steps[0]?.status).toBe('needs_human_check');
    expect(steps[0]?.modelWordings.map((w) => w.conflicts)).toEqual([false, true]);
  });
  it('adds what the AI missed: stated dangers before the AI steps, ruled-out ones after', () => {
    const reflex = reflexTopics(findConcepts('saans nahi le raha, not unconscious'));
    const { steps } = buildActionPlan({ ...resultFor(), reflex }, ui);
    expect(steps.map((card) => card.title)).toEqual([
      'Not breathing, no response',
      'Press',
      'Unconscious but breathing',
    ]);
  });
});

describe('buildCallScripts', () => {
  const full = makeExtraction({
    situation_summary: 'He fell.',
    location_hint: 'Dadar',
    patient: {
      age: 72,
      allergies: ['Penicillin'],
      medications: ['Warfarin', 'Metformin'],
      conditions: ['Diabetes'],
    },
    localized: { situation_summary: 'वे गिर गए।', missing_info: [] },
  });
  const values = (extraction: Extraction) =>
    buildCallScripts(extraction, ui)[0]?.lines.map((line) => line.value);

  it('copies every field of a full extraction', () => {
    expect(values(full)).toEqual([
      'Dadar',
      'He fell.',
      'age 72, Diabetes',
      'Warfarin, Metformin',
      'Penicillin',
    ]);
    expect(scriptText(buildCallScripts(full, ui)[0]!)).toBe(
      'Say this on the call\nWhere: Dadar\nWhat happened: He fell.\nWho: age 72, Diabetes\n' +
        'Medicines: Warfarin, Metformin\nAllergies: Penicillin',
    );
  });
  it('says "not known" for anything missing, and invents nothing', () => {
    const partial = { age: 5, allergies: [], medications: [], conditions: [] };
    expect(values(makeExtraction({ patient: partial, location_hint: ' ' }))).toEqual([
      'not known',
      'A man cut his hand.',
      'age 5',
      'not known',
      'not known',
    ]);
    const empty = { patient: null, location_hint: null, situation_summary: '' };
    expect(values(makeExtraction(empty))).toEqual(Array(5).fill('not known'));
  });
  it('adds the second language only when translations are on, and always keeps English', () => {
    expect(buildCallScripts(full, uiText('hi', false)).map((s) => s.lang)).toEqual(['en']);
    const [hindi, english] = buildCallScripts(full, uiText('hi', true));
    expect(hindi?.lang).toBe('hi');
    expect(hindi?.lines[1]?.value).toBe('वे गिर गए।');
    expect(hindi?.lines[3]?.value).toBe('Warfarin, Metformin');
    expect(english?.lines[1]?.value).toBe('He fell.');
  });
});
