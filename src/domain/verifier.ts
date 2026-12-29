import {
  AMBULANCE_NUMBER,
  CALL_ACTION_PRIORITY,
  EMERGENCY_NUMBER,
  LOW_CONFIDENCE_THRESHOLD,
} from '../config';
import { findRule, type GuidanceRule } from './guidance';
import { applyRiskFlags } from './risk-flags';
import type {
  Action,
  ActionType,
  Extraction,
  GuidanceVerdict,
  RiskFlag,
  Severity,
  Source,
  VerifiedAction,
} from './types';

export interface RuleCheck {
  extraction: Extraction;
  actions: VerifiedAction[];
  flags: RiskFlag[];
}

/** Reason shown when the guidance check gave no usable verdict for an action. */
const NOT_CHECKED = 'This could not be checked automatically.';

/** Action types that carry advice, so their text must be compared with the guidance. */
const ADVICE_TYPES: readonly ActionType[] = ['first_aid', 'monitor'];

/**
 * Whether an action gives advice that has to be checked. The other types (call, navigate, share)
 * are shown with fixed app text, so nothing the model wrote reaches the user.
 * @param action - any action
 */
export function needsGuidanceCheck(action: Action): boolean {
  return ADVICE_TYPES.includes(action.type);
}

function needsCall(severity: Severity): boolean {
  return severity === 'critical' || severity === 'high';
}

function callAction(): Action {
  return {
    priority: CALL_ACTION_PRIORITY,
    type: 'call',
    title: `Call ${EMERGENCY_NUMBER} now`,
    instruction: `Call ${EMERGENCY_NUMBER} (or ${AMBULANCE_NUMBER} for an ambulance) and say where you are.`,
  };
}

/**
 * Deterministic layer of Verify. Rules only escalate: they raise severity, add a
 * call action and mark actions for human check. They never remove a safety action.
 * @param extraction - validated model extraction
 * @param rawText - what the person typed, read by the escalation rules
 * @returns the extraction with escalated severity, plus per-action status and reasons
 */
export function runRules(extraction: Extraction, rawText = ''): RuleCheck {
  const { severity, flags } = applyRiskFlags(extraction, rawText);
  const escalated: Extraction = { ...extraction, severity };

  const actions: Action[] = [...extraction.actions];
  if (needsCall(severity) && !actions.some((a) => a.type === 'call')) {
    actions.push(callAction());
  }

  const lowConfidence = extraction.confidence < LOW_CONFIDENCE_THRESHOLD;
  const verified = actions
    .sort((a, b) => a.priority - b.priority)
    .map<VerifiedAction>((action, index) => {
      const reasons: string[] = [];
      if (lowConfidence && needsGuidanceCheck(action)) {
        reasons.push('The AI was not confident about this situation.');
      }
      return {
        ...action,
        id: `a${index + 1}`,
        ruleId: null,
        verdict: null,
        status: reasons.length > 0 ? 'needs_human_check' : 'unchecked',
        reasons,
        sources: [],
      };
    });

  return { extraction: escalated, actions: verified, flags };
}

function flagForCheck(action: VerifiedAction, reason: string, rule?: GuidanceRule): VerifiedAction {
  return {
    ...action,
    status: 'needs_human_check',
    ruleId: rule?.id ?? null,
    sources: rule?.sources.slice() ?? [],
    reasons: [...action.reasons, reason],
  };
}

function markSupported(
  action: VerifiedAction,
  rule: GuidanceRule,
  extraSources: Source[],
): VerifiedAction {
  const matched = rule.sourceStatus === 'confirmed' ? 'source_match' : 'guidance_match';
  return {
    ...action,
    // A check already asked for (such as low confidence) is never cancelled by a match.
    status: action.status === 'needs_human_check' ? action.status : matched,
    ruleId: rule.id,
    sources: [...rule.sources, ...extraSources],
  };
}

function applyVerdict(
  action: VerifiedAction,
  { verdict, ruleId }: GuidanceVerdict,
  extraSources: Source[],
): VerifiedAction {
  const rule = findRule(ruleId);
  const checked = { ...action, verdict };
  if (verdict === 'not_supported') {
    return flagForCheck(checked, 'The AI suggestion does not match our safety guidance.', rule);
  }
  if (verdict === 'not_covered') {
    return flagForCheck(checked, 'Our built-in guidance does not cover this. Ask a professional.');
  }
  if (!rule) return flagForCheck(checked, 'The matching guidance rule was not found.');
  return markSupported(checked, rule, extraSources);
}

/**
 * Applies guidance-check verdicts to the actions that give advice. Verdicts are matched by the
 * id the app assigned; an action with no verdict, or with more than one, is marked for human
 * check. A verdict never removes an action.
 * @param actions - actions after the rule layer
 * @param verdicts - verdicts from the guidance check, or null when the check could not run
 * @param extraSources - sources found by web grounding, attached to supported actions
 * @returns actions with final status, matched rule, reasons and sources
 */
export function applyVerdicts(
  actions: VerifiedAction[],
  verdicts: GuidanceVerdict[] | null,
  extraSources: Source[] = [],
): VerifiedAction[] {
  return actions.map((action) => {
    if (!needsGuidanceCheck(action)) return action;
    const own = (verdicts ?? []).filter((verdict) => verdict.id === action.id);
    const [verdict] = own;
    if (!verdict || own.length > 1) return flagForCheck(action, NOT_CHECKED);
    return applyVerdict(action, verdict, extraSources);
  });
}
