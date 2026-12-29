import type { Concept } from './reflex/lexicon';
import { findConcepts } from './reflex/reflex';
import { SEVERITIES, type Extraction, type RiskFlag, type Severity } from './types';

interface FlagRule {
  id: string;
  reason: string;
  floor: Severity;
  matches: (evidence: Evidence) => boolean;
}

/** Everything the rules may look at. `mentions` works in every script; the regexes read English. */
interface Evidence {
  text: string;
  meds: string;
  mentions: ReadonlySet<Concept>;
}

const mentionsAny = (mentions: ReadonlySet<Concept>, concepts: readonly Concept[]): boolean =>
  concepts.some((concept) => mentions.has(concept));

const RED_FLAG_CONCEPTS: readonly Concept[] = [
  'not-breathing',
  'choking',
  'unconscious',
  'severe-bleeding',
  'chest-pain',
  'stroke',
  'seizure',
  'breathing-difficulty',
  'snakebite',
];

const BLOOD_THINNERS =
  /warfarin|acitrom|apixaban|rivaroxaban|dabigatran|clopidogrel|heparin|blood thinner|anticoagulant/;
const HEAD_INJURY =
  /head injury|hit (his|her|their|the) head|head trauma|fell on (his|her|their) head|head strike|concussion/;
const RED_FLAG_SYMPTOMS =
  /chest pain|not breathing|cannot breathe|can't breathe|difficulty breathing|unconscious|unresponsive|seizure|severe bleeding|heavy bleeding|stroke|face droop|slurred speech/;
const ANAPHYLAXIS = /anaphyla|throat swelling|swollen throat|swollen tongue|allergic reaction/;

const RULES: readonly FlagRule[] = [
  {
    id: 'blood-thinner-head-injury',
    reason: 'Head injury while taking a blood thinner can cause bleeding inside the head.',
    floor: 'critical',
    matches: ({ text, meds, mentions }) =>
      (HEAD_INJURY.test(text) || mentions.has('head-injury')) &&
      (BLOOD_THINNERS.test(`${text} ${meds}`) || mentions.has('blood-thinner')),
  },
  {
    id: 'red-flag-symptom',
    reason: 'The described symptoms can be life-threatening and need emergency care.',
    floor: 'high',
    matches: ({ text, mentions }) =>
      RED_FLAG_SYMPTOMS.test(text) || mentionsAny(mentions, RED_FLAG_CONCEPTS),
  },
  {
    id: 'possible-anaphylaxis',
    reason: 'Swelling of the throat or tongue after an allergic trigger can block breathing.',
    floor: 'critical',
    matches: ({ text, mentions }) =>
      mentions.has('anaphylaxis') || (ANAPHYLAXIS.test(text) && /throat|tongue|breath/.test(text)),
  },
];

/**
 * Compares severities.
 * @returns the more severe of the two
 */
export function maxSeverity(a: Severity, b: Severity): Severity {
  return SEVERITIES.indexOf(a) <= SEVERITIES.indexOf(b) ? a : b;
}

/**
 * Reviewed escalation rules. They can only raise severity, never lower it. They read the person's
 * own words as well as the model's output, in any supported script, so they still fire when the
 * model drops a danger word or answers in another language.
 * @param extraction - the model's structured extraction
 * @param rawText - what the person typed; empty for photo or voice input
 * @returns the (possibly raised) severity and the flags that fired
 */
export function applyRiskFlags(
  extraction: Extraction,
  rawText = '',
): { severity: Severity; flags: RiskFlag[] } {
  const statements = [rawText, extraction.situation_summary, ...extraction.key_facts];
  const medications = extraction.patient?.medications ?? [];
  // Joined with full stops, so no phrase is matched across two separate statements.
  const mentioned = findConcepts([...statements, ...medications].join('. '));
  const evidence: Evidence = {
    text: statements.join(' ').toLowerCase(),
    meds: medications.join(' ').toLowerCase(),
    mentions: new Set(mentioned.map((hit) => hit.concept)),
  };
  let severity = extraction.severity;
  const flags: RiskFlag[] = [];
  for (const rule of RULES) {
    if (rule.matches(evidence)) {
      flags.push({ id: rule.id, reason: rule.reason });
      severity = maxSeverity(severity, rule.floor);
    }
  }
  return { severity, flags };
}
