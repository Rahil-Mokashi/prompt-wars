import { AMBULANCE_NUMBER, EMERGENCY_NUMBER } from '../config';
import { findRule } from '../domain/guidance';
import { CONCEPT_INFO, type ReflexTopic } from '../domain/reflex/reflex';
import type { Source, VerifiedAction, VerifiedResult, VerifyStatus } from '../domain/types';
import { needsGuidanceCheck } from '../domain/verifier';
import { buildErSummary } from './er-summary';
import { hospitalMapsLink, telLink } from './links';

/** How a card behaves: phone call, external link, copy-to-clipboard or information only. */
export type CardKind = 'call' | 'link' | 'copy' | 'info';

/** What the model wrote, kept apart from the stored guidance passage it was compared with. */
export interface ModelWording {
  text: string;
  /** True when the check said this wording disagrees with the guidance. */
  conflicts: boolean;
}

/** A tappable card shown to the user. */
export interface ActionCard {
  kind: CardKind;
  title: string;
  detail: string;
  /** Set only on cards that give advice. Cards written by the app carry no status. */
  status?: VerifyStatus;
  reasons: string[];
  sources: Source[];
  /** What was confirmed in the source, for cards showing a stored passage. */
  sourceNote?: string;
  /** Stored guidance rule whose passage is the main text. */
  ruleId?: string;
  /** What the person mentioned, when their own words led to this card instead of the AI. */
  mentioned?: string;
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
function fixedCard(card: FixedCard): ActionCard {
  return { reasons: [], sources: [], modelWordings: [], ...card };
}

function callCard(number: string, title: string, detail: string): ActionCard {
  return fixedCard({ kind: 'call', title, detail, href: telLink(number), speakable: true });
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

/**
 * Card for one piece of advice. When a stored rule covers it, the stored passage is the main text
 * and the model's wording is secondary; otherwise the model's wording is shown with its warning.
 */
function adviceCard(action: VerifiedAction): ActionCard {
  const rule = findRule(action.ruleId);
  const { status, reasons, sources } = action;
  const base = { kind: 'info' as const, status, reasons, sources, speakable: true };
  if (!rule) {
    return { ...base, title: action.title, detail: action.instruction, modelWordings: [] };
  }
  return {
    ...base,
    title: rule.topic,
    detail: rule.rule,
    sourceNote: rule.sourceNote,
    ruleId: rule.id,
    modelWordings: [
      {
        text: `${action.title}. ${action.instruction}`,
        conflicts: action.verdict === 'not_supported',
      },
    ],
  };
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
 * Card for stored guidance found from the person's own words, without AI.
 * @param topic - topic from the reflex layer
 */
export function reflexCard(topic: ReflexTopic): ActionCard | null {
  const rule = findRule(topic.ruleId);
  if (!rule) return null;
  return {
    kind: 'info',
    title: rule.topic,
    detail: rule.rule,
    status: rule.sourceStatus === 'confirmed' ? 'source_match' : 'guidance_match',
    reasons: [],
    sources: rule.sources.slice(),
    sourceNote: rule.sourceNote,
    ruleId: rule.id,
    mentioned: CONCEPT_INFO[topic.concept].label,
    modelWordings: [],
    speakable: true,
  };
}

/**
 * Orders the advice: stored guidance for what the person said is happening comes first, then the
 * AI's other steps, then topics the person mentioned only to rule out.
 */
function adviceCards({ actions, reflex }: VerifiedResult): ActionCard[] {
  const fromText = (negated: boolean): ActionCard[] =>
    reflex
      .filter((topic) => topic.negated === negated)
      .map(reflexCard)
      .filter((card) => card !== null);
  const fromModel = actions.filter(needsGuidanceCheck).map(adviceCard);
  return mergeByRule([...fromText(false), ...fromModel, ...fromText(true)]);
}

/**
 * Turns verified output into the tappable cards the UI renders. Call 112 is always first, and
 * call, map and share cards always use fixed app text.
 * @param result - output of the Verify step
 * @returns ordered action cards
 */
export function buildActionCards(result: VerifiedResult): ActionCard[] {
  const { extraction, actions } = result;
  const cards: ActionCard[] = [
    callCard(
      EMERGENCY_NUMBER,
      `Call ${EMERGENCY_NUMBER} now`,
      'National emergency number. Say where you are and what happened.',
    ),
  ];
  if (extraction.severity === 'critical' || extraction.severity === 'high') {
    cards.push(
      callCard(AMBULANCE_NUMBER, `Call ${AMBULANCE_NUMBER} (ambulance)`, 'Ask for an ambulance.'),
    );
  }
  cards.push(...adviceCards(result));
  if (actions.some((action) => action.type === 'navigate')) {
    cards.push(
      fixedCard({
        kind: 'link',
        title: 'Find a hospital near you',
        detail: 'Opens a map search. Check that the hospital is open and takes emergencies.',
        href: hospitalMapsLink(extraction.location_hint),
        speakable: true,
      }),
    );
  }
  cards.push(
    fixedCard({
      kind: 'copy',
      title: 'Copy summary for the hospital',
      detail: 'Copies a short handoff you can paste or show to emergency staff.',
      copyText: buildErSummary(extraction),
      speakable: false,
    }),
  );
  return cards;
}
