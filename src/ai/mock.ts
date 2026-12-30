import type { Extraction, GuidanceVerdict } from '../domain/types';

/** Dev-only canned extraction that looks like a real model answer. */
export const MOCK_EXTRACTION: Extraction = {
  pack: 'medical',
  situation_summary:
    'An elderly man fell and hit his head on a stone step. He is awake but dizzy and has a small cut on his forehead.',
  severity: 'medium',
  confidence: 0.86,
  key_facts: [
    'Fell and hit his head on a stone step',
    'Awake but dizzy, small bleeding cut on forehead',
    'Takes warfarin (blood thinner) for a heart condition',
  ],
  patient: {
    age: 72,
    allergies: [],
    medications: ['Warfarin'],
    conditions: ['Atrial fibrillation'],
  },
  location_hint: 'Dadar, Mumbai',
  missing_info: ['Time of the fall', 'Whether he vomited or lost consciousness'],
  actions: [
    {
      priority: 1,
      type: 'first_aid',
      title: 'Keep him still',
      instruction: 'Let him sit or lie down and stay calm. Do not give food or drink.',
    },
    {
      priority: 2,
      type: 'first_aid',
      title: 'Press on the cut',
      instruction: 'Press a clean cloth firmly on the cut and keep pressing.',
    },
    {
      priority: 3,
      type: 'navigate',
      title: 'Go to the nearest hospital',
      instruction: 'Head injuries on blood thinners need a doctor today.',
    },
    {
      priority: 4,
      type: 'share',
      title: 'Show the hospital his medicines',
      instruction: 'Share the summary so staff know he takes warfarin.',
    },
  ],
};

/** Dev-only canned guidance verdicts matching MOCK_EXTRACTION. */
export const MOCK_VERDICTS: GuidanceVerdict[] = [
  { id: 'a1', verdict: 'supported', ruleId: 'head-injury' },
  { id: 'a2', verdict: 'supported', ruleId: 'bleeding' },
];

/** Put this in the text in mock mode to see what a failed model call looks like. */
const FAIL_MARKER = '[mock-fail]';

/**
 * Dev-only stand-in for the Extract call.
 * @param text - user text; the fail marker makes the call throw
 * @param translateTo - when set, a clearly fake translation is added so its display can be seen
 */
export function mockExtraction(text: string, translateTo?: string): Extraction {
  if (text.includes(FAIL_MARKER)) throw new Error('Mock failure requested.');
  if (!translateTo) return MOCK_EXTRACTION;
  const fake = (value: string): string => `(${translateTo}) ${value}`;
  return {
    ...MOCK_EXTRACTION,
    localized: {
      situation_summary: fake(MOCK_EXTRACTION.situation_summary),
      missing_info: MOCK_EXTRACTION.missing_info.map(fake),
    },
    actions: MOCK_EXTRACTION.actions.map((action) => ({
      ...action,
      localized: { title: fake(action.title), instruction: fake(action.instruction) },
    })),
  };
}
