import type { Source } from './types';

/**
 * Whether the key point of a rule was confirmed in the cited document.
 * `pending` rules are still shown, but can never produce a "Key point matches ..." badge.
 */
export type SourceStatus = 'confirmed' | 'pending';

export interface GuidanceRule {
  id: string;
  topic: string;
  /** First-aid or safety rule, written in our own words. */
  rule: string;
  /** Documents to read for this topic. Empty when none is on record. */
  sources: readonly Source[];
  sourceStatus: SourceStatus;
  /** What exactly was, or was not, confirmed. Shown to the user next to the source. */
  sourceNote: string;
}

const ASHA_MODULE_URL =
  'https://npcbvi.mohfw.gov.in/Douments/Training_Manuals/Expanded_services_HWC_non_Eye/Emergency_Care/Emergency_Care_Module_for_ASHA.pdf';

/**
 * A page of the MoHFW Emergency Care Module for ASHA workers.
 * @param first - page to open
 * @param label - page label shown to the user
 */
function ashaModule(first: number, label: string): Source {
  return {
    name: 'MoHFW Emergency Care Module for ASHA',
    url: `${ASHA_MODULE_URL}#page=${first}`,
    page: label,
  };
}

const MOHFW_SNAKEBITE: Source = {
  name: 'MoHFW Standard Treatment Guidelines for Management of Snake Bite',
  url: 'https://ncdc.mohfw.gov.in/uploads/pdf/Standard-Treatment-Guidelines-for-Management-of-Snake-Bite.pdf',
};
const WHO_SNAKEBITE: Source = {
  name: 'WHO snakebite treatment page',
  url: 'https://www.who.int/teams/control-of-neglected-tropical-diseases/snakebite-envenoming/treatment',
};

const PENDING_NOTE =
  'Our wording has not been compared with this page yet, so no match is claimed.';

/**
 * Curated safety guidance in our own words. Each rule records the document it was compared with
 * and what was confirmed there. The comparison was made on 2026-12-30 from page summaries of the
 * documents, so a person should re-open each page before calling a rule fully reviewed.
 */
export const GUIDANCE: readonly GuidanceRule[] = [
  {
    id: 'bleeding',
    topic: 'Severe bleeding',
    rule: 'Press firmly on the wound with a clean cloth and keep pressing. Do not remove a soaked cloth; add another on top. Raise the injured limb if possible.',
    sources: [ashaModule(14, 'p. 14')],
    sourceStatus: 'pending',
    sourceNote: PENDING_NOTE,
  },
  {
    id: 'burns',
    topic: 'Burns and scalds',
    rule: 'Cool the burn under cool running water for at least 10 minutes. Do not use ice, butter or toothpaste. Remove rings and tight items near the burn before swelling starts.',
    sources: [ashaModule(16, 'p. 16')],
    sourceStatus: 'confirmed',
    sourceNote:
      'Confirmed there: cool the burn for at least 10 minutes. The other points are our own wording.',
  },
  {
    id: 'choking',
    topic: 'Choking',
    rule: 'If the person can cough, let them cough. If they cannot breathe, give up to five firm back blows between the shoulder blades, then up to five abdominal thrusts, and call 112.',
    sources: [ashaModule(37, 'p. 37-38')],
    sourceStatus: 'pending',
    sourceNote: PENDING_NOTE,
  },
  {
    id: 'unconscious',
    topic: 'Unconscious but breathing',
    rule: 'Lay the person on their side with the head tilted back so the airway stays open. Do not give food or drink. Stay with them and call 112.',
    sources: [ashaModule(10, 'p. 10')],
    sourceStatus: 'pending',
    sourceNote: PENDING_NOTE,
  },
  {
    id: 'not-breathing',
    topic: 'Not breathing, no response',
    rule: 'Call 112 at once. Push hard and fast in the centre of the chest, about twice per second, and keep going until help arrives or the person recovers.',
    sources: [ashaModule(43, 'p. 43')],
    sourceStatus: 'confirmed',
    sourceNote:
      'Confirmed there: 100 to 120 chest compressions a minute. The other points are our own wording.',
  },
  {
    id: 'head-injury',
    topic: 'Head injury',
    rule: 'Keep the person still and calm. Do not give food or drink. Get medical care urgently, and call 112 if there is vomiting, drowsiness, confusion, a seizure, or if they take blood thinners.',
    sources: [ashaModule(12, 'p. 12-13')],
    sourceStatus: 'pending',
    sourceNote: PENDING_NOTE,
  },
  {
    id: 'fracture',
    topic: 'Suspected fracture',
    rule: 'Keep the injured part still and supported in the position found. Do not try to straighten it. Cover any open wound with a clean cloth and get the person to a hospital.',
    sources: [ashaModule(12, 'p. 12-13')],
    sourceStatus: 'pending',
    sourceNote: PENDING_NOTE,
  },
  {
    id: 'snakebite',
    topic: 'Snakebite',
    rule: 'Keep the person calm and still. Splint the bitten limb and keep it still. Do not cut or suck the wound, and do not tie a tourniquet. Reach a hospital quickly; anti-venom is given only there.',
    sources: [MOHFW_SNAKEBITE, WHO_SNAKEBITE, ashaModule(20, 'p. 20-21')],
    sourceStatus: 'confirmed',
    sourceNote:
      'Confirmed in the MoHFW guideline and on the WHO page: splint the limb and keep still. The other points are our own wording.',
  },
  {
    id: 'heat-illness',
    topic: 'Heatstroke',
    rule: 'Move the person to shade, remove extra clothing and cool the body with water and fanning. Give small sips of water only if fully awake. Call 112 if confused or not sweating.',
    sources: [ashaModule(28, 'p. 28-29')],
    sourceStatus: 'pending',
    sourceNote: PENDING_NOTE,
  },
  {
    id: 'flood',
    topic: 'Flood safety',
    rule: 'Move to higher ground early. Do not walk or drive through floodwater. Switch off electricity at the mains if it is safe, and follow local authority evacuation advice.',
    sources: [],
    sourceStatus: 'pending',
    sourceNote: 'No source page is on record for this topic yet, so no match is claimed.',
  },
];

/**
 * Finds a guidance rule by id.
 * @param id - rule id returned by the guidance check
 * @returns the rule, or undefined when the id is unknown
 */
export function findRule(id: string | null): GuidanceRule | undefined {
  return GUIDANCE.find((rule) => rule.id === id);
}
