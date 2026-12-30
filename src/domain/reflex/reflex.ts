import { AhoCorasick } from './aho-corasick';
import { CONCEPTS, LEXICON, LEXICON_FORMS, type Concept } from './lexicon';
import { normalize, SENTENCE_BREAK } from './normalize';

/** Most words allowed where a lexicon phrase has a gap. */
const MAX_GAP_WORDS = 3;
/** Words before or after a phrase that are searched for a negation. */
const NEGATION_REACH = 2;
/** Words after "not breathing" that are searched for "properly" and the like. */
const PARTIAL_REACH = 2;
const NEGATION_BEFORE = new Set(['no', 'not', 'isnt', 'without', 'never', 'nor', 'wasnt']);
const NEGATION_AFTER = new Set(['nahi', 'nahiye', 'नहीं', 'नाही', 'नाहीये']);

const wordSet = (list: string): ReadonlySet<string> => new Set(normalize(list).split(' '));
/**
 * Words that show the "not" and the breathing are about different things: "not awake but
 * breathing", "saans hai par hosh nahi". Chest compressions must not be offered from those.
 */
const SEPARATE = wordSet(
  'but and bleeding awake conscious par lekin magar pan hosh shudh shudhi पर लेकिन मगर पण होश शुद्ध शुद्धी',
);
/** "Neither ... nor" words, which keep both halves together: "not awake or breathing". */
const TOGETHER = wordSet('or aur ani और आणि');
/** Words that turn "not breathing" into "cannot breathe well", said of someone still breathing. */
const PARTIAL = wordSet(
  'properly normally well easily fully right thik pa gheta ghyayla nit barobar ठीक पा घेता घ्यायला नीट',
);
/** The speaker talks about their own breathing, so they are breathing. */
const SELF = wordSet('mujhe mujhko meri mala majha maza मुझे मुझको मेरी मला माझा');

/** Stored guidance rule for each concept, or null when there is none and the advice is to call. */
export const CONCEPT_RULES: Readonly<Record<Concept, string | null>> = {
  'not-breathing': 'not-breathing',
  choking: 'choking',
  unconscious: 'unconscious',
  'severe-bleeding': 'bleeding',
  anaphylaxis: null,
  'chest-pain': null,
  stroke: null,
  seizure: null,
  'breathing-difficulty': null,
  snakebite: 'snakebite',
  'head-injury': 'head-injury',
  bleeding: 'bleeding',
  burns: 'burns',
  'heat-illness': 'heat-illness',
  fracture: 'fracture',
  flood: 'flood',
  'blood-thinner': null,
};

/** A concept found in the text. */
export interface ReflexHit {
  concept: Concept;
  /**
   * True when every mention has a "no" or "not" beside it. The hit still shows and still
   * escalates, because guessing wrong that way is the safe direction; it only sorts lower.
   */
  negated: boolean;
}

interface Part {
  text: string;
  /** True when the word may continue, as with Marathi suffixes. */
  open: boolean;
}

interface Phrase {
  concept: Concept;
  parts: Part[];
}

/** Word positions covered by one matched phrase part. */
interface Span {
  first: number;
  last: number;
}

function compile(concept: Concept, source: string): Phrase {
  const parts = source.split('..').map((raw) => ({
    text: normalize(raw.replace('*', '')),
    open: raw.trim().endsWith('*'),
  }));
  return { concept, parts };
}

const PHRASES: readonly Phrase[] = CONCEPTS.flatMap((concept) =>
  LEXICON_FORMS.flatMap((form) => LEXICON[concept][form].map((text) => compile(concept, text))),
);
const MATCHER = new AhoCorasick(PHRASES.flatMap(({ parts }) => parts.map((part) => part.text)));

const partKey = (part: Part): string => `${part.text}${part.open ? '*' : ''}`;

/**
 * Finds where each phrase part occurs as whole words. The automaton reports raw substring
 * matches; the word check happens here because JavaScript's `\b` does not know Devanagari.
 */
function findSpans(text: string): Map<string, Span[]> {
  const wordAt: number[] = [];
  let word = 0;
  for (const unit of text.split('')) {
    wordAt.push(word);
    if (unit === ' ') word += 1;
  }
  const spans = new Map<string, Span[]>();
  const add = (key: string, span: Span): void => {
    spans.set(key, [...(spans.get(key) ?? []), span]);
  };
  for (const { pattern, start, end } of MATCHER.search(text)) {
    if (start > 0 && text[start - 1] !== ' ') continue;
    const span = { first: wordAt[start] ?? 0, last: wordAt[end - 1] ?? 0 };
    add(`${pattern}*`, span);
    if (end === text.length || text[end] === ' ') add(pattern, span);
  }
  return spans;
}

/** Joins the parts of a phrase in order, within the gap limit and inside one sentence. */
function findPhrase(phrase: Phrase, spans: Map<string, Span[]>, words: string[]): Span[] {
  const [head, ...rest] = phrase.parts;
  if (!head) return [];
  let chains = spans.get(partKey(head)) ?? [];
  for (const part of rest) {
    const options = spans.get(partKey(part)) ?? [];
    chains = chains.flatMap((chain) =>
      options
        .filter(({ first }) => {
          const gap = first - chain.last - 1;
          return (
            gap >= 0 &&
            gap <= MAX_GAP_WORDS &&
            !words.slice(chain.last, first).includes(SENTENCE_BREAK)
          );
        })
        .map(({ last }) => ({ first: chain.first, last })),
    );
  }
  return chains;
}

function isNegated({ first, last }: Span, words: string[]): boolean {
  const before = words.slice(Math.max(0, first - NEGATION_REACH), first);
  const after = words.slice(last + 1, last + 1 + NEGATION_REACH);
  return (
    before.some((word) => NEGATION_BEFORE.has(word)) ||
    after.some((word) => NEGATION_AFTER.has(word))
  );
}

/**
 * Decides what a "not breathing" phrase really says. The stored rule for it is chest compressions,
 * which can hurt someone who is breathing, so this one concept is read more strictly.
 * @returns the concept to report, or null when the phrase joined two unrelated statements
 */
function readBreathing({ first, last }: Span, text: string[]): Concept | null {
  const inside = text.slice(first + 1, last);
  if (inside.some((word) => SEPARATE.has(word)) && !inside.some((word) => TOGETHER.has(word))) {
    return null;
  }
  const near = [...inside, ...text.slice(last, last + 1 + PARTIAL_REACH)];
  const onAndOff = text[last] === text[last + 1] || text[last] === text[last - 1];
  const partial = onAndOff || near.some((word) => PARTIAL.has(word));
  return partial || SELF.has(text[first - 1] ?? '') ? 'breathing-difficulty' : 'not-breathing';
}

/**
 * Finds emergency concepts in text written in English, Hindi, Marathi or Latin letters. Uses no
 * network and no AI. It reports what was mentioned; it does not judge whether it is true.
 * @param text - raw text
 * @returns one hit per concept, most urgent first, negated mentions last
 */
export function findConcepts(text: string): ReflexHit[] {
  const normal = normalize(text);
  if (normal === '') return [];
  const words = normal.split(' ');
  const spans = findSpans(normal);
  const negated = new Map<Concept, boolean>();
  for (const phrase of PHRASES) {
    for (const span of findPhrase(phrase, spans, words)) {
      const concept =
        phrase.concept === 'not-breathing' ? readBreathing(span, words) : phrase.concept;
      if (!concept) continue;
      negated.set(concept, (negated.get(concept) ?? true) && isNegated(span, words));
    }
  }
  const hits = CONCEPTS.filter((concept) => negated.has(concept)).map((concept) => ({
    concept,
    negated: negated.get(concept) ?? false,
  }));
  return [...hits.filter((hit) => !hit.negated), ...hits.filter((hit) => hit.negated)];
}

/** A stored guidance rule to show, and what the person mentioned that led to it. */
export interface ReflexTopic {
  ruleId: string;
  concept: Concept;
  negated: boolean;
}

/**
 * The stored guidance rules to show for a text, each once, most urgent first.
 *
 * Two pairs need care. Someone unconscious who gasps or cannot breathe properly needs the
 * not-breathing rule, not the recovery position. Someone choking who is not unconscious needs the
 * choking rule before chest compressions.
 * @param hits - output of findConcepts
 */
export function reflexTopics(hits: readonly ReflexHit[]): ReflexTopic[] {
  const says = (concept: Concept): boolean =>
    hits.some((hit) => hit.concept === concept && !hit.negated);
  const topics = new Map<string, ReflexTopic>();
  const put = (ruleId: string, concept: Concept): void => {
    topics.set(ruleId, { ruleId, concept, negated: false });
  };
  if (says('unconscious')) {
    if (says('not-breathing')) put('not-breathing', 'not-breathing');
    else if (says('breathing-difficulty')) put('not-breathing', 'breathing-difficulty');
  } else if (says('choking')) put('choking', 'choking');
  for (const { concept, negated } of hits) {
    const ruleId = CONCEPT_RULES[concept];
    if (ruleId && !topics.has(ruleId)) topics.set(ruleId, { ruleId, concept, negated });
  }
  return [...topics.values()];
}
