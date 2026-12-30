import { AMBULANCE_NUMBER, EMERGENCY_NUMBER } from '../config';
import { findRule, type GuidanceRule } from '../domain/guidance';
import type { Concept } from '../domain/reflex/lexicon';
import type { ReflexTopic } from '../domain/reflex/reflex';
import { rulePassage, type Lang, type UiText } from '../i18n';
import type {
  Action,
  ReasonId,
  Severity,
  Source,
  VerifiedAction,
  VerifiedResult,
  VerifyStatus,
} from '../domain/types';
import { needsGuidanceCheck } from '../domain/verifier';
import { buildErSummary } from './er-summary';
import { hospitalMapsLink, telLink } from './links';

/** How a card behaves: phone call, external link, copy-to-clipboard or information only. */
export type CardKind = 'call' | 'link' | 'copy' | 'info';

/** What the model wrote, kept apart from the stored guidance passage it was compared with. */
export interface ModelWording {
  text: string;
  lang: Lang;
  /** True when the check said this wording disagrees with the guidance. */
  conflicts: boolean;
}

/** A tappable card shown to the user. */
export interface ActionCard {
  kind: CardKind;
  title: string;
  detail: string;
  /** Language `title` and `detail` are really written in. */
  textLang: Lang;
  /** English original, when the text is a translation. */
  original?: string | undefined;
  /** False for a stored translation nobody has reviewed. */
  reviewed: boolean;
  /** Set only on cards that give advice. Cards written by the app carry no status. */
  status?: VerifyStatus;
  reasons: ReasonId[];
  sources: Source[];
  /** What was confirmed in the source, for cards showing a stored passage. */
  sourceNote?: string;
  /** Stored guidance rule whose passage is the main text. */
  ruleId?: string;
  /** What the person mentioned, when their own words led to this card instead of the AI. */
  mentioned?: Concept;
  /** Model wordings, always secondary to the stored passage. */
  modelWordings: ModelWording[];
  href?: string;
  copyText?: string;
  /** True when the card text is worth reading aloud. */
  speakable: boolean;
}

type FixedCard = Pick<ActionCard, 'kind' | 'title' | 'detail' | 'speakable'> &
  Partial<Pick<ActionCard, 'href' | 'copyText'>>;

/** A card whose text is written by the app: no model text, no status badge. */
function fixedCard(card: FixedCard, ui: UiText): ActionCard {
  return {
    reasons: [],
    sources: [],
    modelWordings: [],
    textLang: ui.safetyLang,
    reviewed: true,
    ...card,
  };
}

/** Most cautious first: a merged card keeps the most cautious status of its parts. */
const CAUTION: readonly VerifyStatus[] = [
  'needs_human_check',
  'unchecked',
  'guidance_match',
  'source_match',
];

function moreCautious(a: VerifyStatus, b: VerifyStatus): VerifyStatus {
  return CAUTION.indexOf(a) <= CAUTION.indexOf(b) ? a : b;
}

/** The parts of a card that come from a stored rule. */
function passageParts(rule: GuidanceRule, ui: UiText) {
  const passage = rulePassage(rule, ui);
  return {
    kind: 'info' as const,
    title: passage.topic,
    detail: passage.rule,
    textLang: passage.lang,
    original: passage.original,
    reviewed: passage.reviewed,
    sourceNote: rule.sourceNote,
    ruleId: rule.id,
    speakable: true,
  };
}

/** The model's own words for an action, translated only while translations are switched on. */
function modelText(action: VerifiedAction, ui: UiText): { text: Action; lang: Lang } {
  const { localized } = action;
  return localized && ui.safetyLang !== 'en'
    ? { text: { ...action, ...localized }, lang: ui.safetyLang }
    : { text: action, lang: 'en' };
}

/**
 * Card for one piece of advice. When a stored rule covers it, the stored passage is the main text
 * and the model's wording is secondary; otherwise the model's wording is shown with its warning.
 */
function adviceCard(action: VerifiedAction, ui: UiText): ActionCard {
  const rule = findRule(action.ruleId);
  const { status, reasons, sources } = action;
  const { text, lang } = modelText(action, ui);
  if (!rule) {
    return {
      kind: 'info',
      title: text.title,
      detail: text.instruction,
      textLang: lang,
      original: lang === 'en' ? undefined : `${action.title}. ${action.instruction}`,
      reviewed: lang === 'en',
      status,
      reasons,
      sources,
      modelWordings: [],
      speakable: true,
    };
  }
  const wording = {
    text: `${text.title}. ${text.instruction}`,
    lang,
    conflicts: action.verdict === 'not_supported',
  };
  return { ...passageParts(rule, ui), status, reasons, sources, modelWordings: [wording] };
}

/** Joins cards that show the same stored passage, keeping every model wording and reason. */
function mergeByRule(cards: ActionCard[]): ActionCard[] {
  const merged: ActionCard[] = [];
  for (const card of cards) {
    const twin = card.ruleId ? merged.find((other) => other.ruleId === card.ruleId) : undefined;
    if (!twin) {
      merged.push(card);
      continue;
    }
    twin.modelWordings.push(...card.modelWordings);
    twin.reasons = [...new Set([...twin.reasons, ...card.reasons])];
    if (twin.status && card.status) twin.status = moreCautious(twin.status, card.status);
  }
  return merged;
}

/**
 * Card that shows one stored rule, with no AI involved.
 * @param rule - stored guidance rule
 * @param ui - current text pack
 */
export function ruleCard(rule: GuidanceRule, ui: UiText): ActionCard {
  return {
    ...passageParts(rule, ui),
    status: rule.sourceStatus === 'confirmed' ? 'source_match' : 'guidance_match',
    reasons: [],
    sources: rule.sources.slice(),
    modelWordings: [],
  };
}

/**
 * Card for stored guidance found from the person's own words.
 * @param topic - topic from the reflex layer
 * @param ui - current text pack
 */
export function reflexCard(topic: ReflexTopic, ui: UiText): ActionCard | null {
  const rule = findRule(topic.ruleId);
  return rule ? { ...ruleCard(rule, ui), mentioned: topic.concept } : null;
}

/**
 * Orders the advice: stored guidance for what the person said is happening comes first, then the
 * AI's other steps, then topics the person mentioned only to rule out.
 */
function adviceCards({ actions, reflex }: VerifiedResult, ui: UiText): ActionCard[] {
  const fromText = (negated: boolean): ActionCard[] =>
    reflex
      .filter((topic) => topic.negated === negated)
      .map((topic) => reflexCard(topic, ui))
      .filter((card) => card !== null);
  const fromModel = actions.filter(needsGuidanceCheck).map((action) => adviceCard(action, ui));
  return mergeByRule([...fromText(false), ...fromModel, ...fromText(true)]);
}

/** Cards that help around the first steps: ambulance number, hospital search and summary. */
function helpCards({ extraction, actions }: VerifiedResult, ui: UiText): ActionCard[] {
  const { safety } = ui;
  const cards: ActionCard[] = [];
  const urgent = isUrgent(extraction.severity);
  if (urgent) {
    const [title, detail] = [safety.callAmbulance, safety.callAmbulanceDetail];
    const href = telLink(AMBULANCE_NUMBER);
    cards.push(fixedCard({ kind: 'call', title, detail, href, speakable: false }, ui));
  }
  if (urgent || actions.some((action) => action.type === 'navigate')) {
    const [title, detail] = [safety.hospitalTitle, safety.hospitalDetail];
    const href = hospitalMapsLink(extraction.location_hint);
    cards.push(fixedCard({ kind: 'link', title, detail, href, speakable: false }, ui));
  }
  const [title, detail] = [safety.copyTitle, safety.copyDetail];
  const copyText = buildErSummary(extraction);
  cards.push(fixedCard({ kind: 'copy', title, detail, copyText, speakable: false }, ui));
  return cards;
}

const isUrgent = (severity: Severity): boolean => severity === 'critical' || severity === 'high';

/** What the page shows: steps to follow in order, and help to use at any time. */
export interface ActionPlan {
  steps: ActionCard[];
  help: ActionCard[];
}

/**
 * Turns verified output into what the UI renders. Calling 112 is the first step whenever the
 * severity is high or critical, or when there is no other step; the page also keeps a Call 112
 * button on screen at all times. Call, map and copy cards always use fixed app text.
 * @param result - output of the Verify step
 * @param ui - current text pack
 */
export function buildActionPlan(result: VerifiedResult, ui: UiText): ActionPlan {
  const steps = adviceCards(result, ui);
  if (isUrgent(result.extraction.severity) || steps.length === 0) {
    const { callNow: title, callDetail: detail } = ui.safety;
    const href = telLink(EMERGENCY_NUMBER);
    steps.unshift(fixedCard({ kind: 'call', title, detail, href, speakable: true }, ui));
  }
  return { steps, help: helpCards(result, ui) };
}
