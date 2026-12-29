import { AhoCorasick } from './aho-corasick';
import { CONCEPTS, LEXICON, LEXICON_FORMS, type Concept } from './lexicon';
import { normalize, SENTENCE_BREAK } from './normalize';

/** Most words allowed where a lexicon phrase has a gap. */
const MAX_GAP_WORDS = 3;
/** Words before or after a phrase that are searched for a negation. */
const NEGATION_REACH = 2;
const NEGATION_BEFORE = new Set(['no', 'not', 'isnt', 'without', 'never', 'nor', 'wasnt']);
const NEGATION_AFTER = new Set(['nahi', 'nahiye', 'नहीं', 'नाही', 'नाहीये']);

/** What a concept shows: a short name for it, and the stored guidance rule, if there is one. */
interface ConceptInfo {
  label: string;
  ruleId: string | null;
}

/** English names, used as "You mentioned: ...". */
export const CONCEPT_INFO: Readonly<Record<Concept, ConceptInfo>> = {
  'not-breathing': { label: 'not breathing', ruleId: 'not-breathing' },
  choking: { label: 'choking', ruleId: 'choking' },
  unconscious: { label: 'unconscious', ruleId: 'unconscious' },
  'severe-bleeding': { label: 'heavy bleeding', ruleId: 'bleeding' },
  anaphylaxis: { label: 'swollen throat or tongue', ruleId: null },
  'chest-pain': { label: 'chest pain', ruleId: null },
  stroke: { label: 'signs of a stroke', ruleId: null },
  seizure: { label: 'a seizure', ruleId: null },
  'breathing-difficulty': { label: 'trouble breathing', ruleId: null },
  snakebite: { label: 'a snakebite', ruleId: 'snakebite' },
  'head-injury': { label: 'a head injury', ruleId: 'head-injury' },
  bleeding: { label: 'bleeding', ruleId: 'bleeding' },
  burns: { label: 'a burn', ruleId: 'burns' },
  'heat-illness': { label: 'heatstroke', ruleId: 'heat-illness' },
  fracture: { label: 'a broken bone', ruleId: 'fracture' },
  flood: { label: 'a flood', ruleId: 'flood' },
  'blood-thinner': { label: 'a blood thinner', ruleId: null },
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
      negated.set(phrase.concept, (negated.get(phrase.concept) ?? true) && isNegated(span, words));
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
 * @param hits - output of findConcepts
 */
export function reflexTopics(hits: readonly ReflexHit[]): ReflexTopic[] {
  const topics = new Map<string, ReflexTopic>();
  for (const { concept, negated } of hits) {
    const { ruleId } = CONCEPT_INFO[concept];
    if (ruleId && !topics.has(ruleId)) topics.set(ruleId, { ruleId, concept, negated });
  }
  return [...topics.values()];
}
