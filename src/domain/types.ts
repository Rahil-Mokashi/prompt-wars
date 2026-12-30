import type { ReflexTopic } from './reflex/reflex';

/** Severity levels, most severe first. */
export const SEVERITIES = ['critical', 'high', 'medium', 'low'] as const;
export type Severity = (typeof SEVERITIES)[number];

/** Kinds of action the model may propose. */
export const ACTION_TYPES = ['call', 'navigate', 'first_aid', 'share', 'monitor'] as const;
export type ActionType = (typeof ACTION_TYPES)[number];

/** Domain packs. Only `medical` is registered today. */
export const PACK_IDS = ['medical', 'disaster'] as const;
export type PackId = (typeof PACK_IDS)[number];

/** Patient details the model found in the input. */
export interface Patient {
  age: number | null;
  allergies: string[];
  medications: string[];
  conditions: string[];
}

/** One step the user can take, as proposed by the model. */
export interface Action {
  priority: number;
  type: ActionType;
  title: string;
  instruction: string;
  /** Model translation for display. The rules and the guidance check read only the English. */
  localized?: { title: string; instruction: string };
}

/** The contract every module uses: the structured output of the Extract step. */
export interface Extraction {
  pack: PackId;
  situation_summary: string;
  severity: Severity;
  confidence: number;
  key_facts: string[];
  patient: Patient | null;
  location_hint: string | null;
  missing_info: string[];
  actions: Action[];
  /** Model translation for display only. Absent when it was not asked for or was malformed. */
  localized?: { situation_summary: string; missing_info: string[] };
}

/**
 * What Verify established about an action.
 * - `unchecked`: nobody has compared it with anything yet (the starting state).
 * - `source_match`: agrees with a stored rule whose key point was confirmed in an official document.
 * - `guidance_match`: agrees with a stored rule whose source page is not confirmed yet.
 * - `needs_human_check`: contradicts the guidance, is not covered, or could not be checked.
 */
export type VerifyStatus = 'unchecked' | 'source_match' | 'guidance_match' | 'needs_human_check';

/** An official document backing an action, or a page found by web grounding. */
export interface Source {
  name: string;
  url: string;
  /** Page label, such as "p. 16", when it is known. */
  page?: string;
}

/** Why an action needs a human check. The wording lives in `src/i18n`. */
export type ReasonId =
  'low-confidence' | 'not-checked' | 'not-supported' | 'not-covered' | 'rule-not-found';

/** An action plus the result of the Verify step. */
export interface VerifiedAction extends Action {
  /** Assigned by the app after parsing, so verdicts never depend on model-supplied numbers. */
  id: string;
  status: VerifyStatus;
  /** The stored guidance rule this action was compared with, if there is one. */
  ruleId: string | null;
  /** The guidance check's verdict, or null when there was no usable one. */
  verdict: GuidanceVerdictKind | null;
  reasons: ReasonId[];
  sources: Source[];
}

export type RiskFlagId = 'blood-thinner-head-injury' | 'red-flag-symptom' | 'possible-anaphylaxis';

/** A reviewed rule that fired and escalated the result. */
export interface RiskFlag {
  id: RiskFlagId;
}

/** Possible guidance-check verdicts. */
export const VERDICT_KINDS = ['supported', 'not_supported', 'not_covered'] as const;
export type GuidanceVerdictKind = (typeof VERDICT_KINDS)[number];

/** The guidance check's verdict for one action. */
export interface GuidanceVerdict {
  /** Id the app gave the action. */
  id: string;
  verdict: GuidanceVerdictKind;
  ruleId: string | null;
}

/** How the Verify step checked the actions: never claims web verification that did not happen. */
export type VerificationMethod = 'web' | 'guidance';

/** Output of Verify: escalated extraction, checked actions and how they were checked. */
export interface VerifiedResult {
  extraction: Extraction;
  actions: VerifiedAction[];
  flags: RiskFlag[];
  method: VerificationMethod;
  /** Stored guidance for what the person's own words mentioned. No AI is involved. */
  reflex: ReflexTopic[];
  /** False when the guidance check was needed but did not run or returned nothing usable. */
  checkCompleted: boolean;
}
