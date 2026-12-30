import { describe, expect, it } from 'vitest';
import { AhoCorasick, type PatternMatch } from '../../src/domain/reflex/aho-corasick';
import {
  CONCEPTS,
  LEXICON,
  LEXICON_FORMS,
  type Concept,
  type LexiconForm,
} from '../../src/domain/reflex/lexicon';
import { normalize } from '../../src/domain/reflex/normalize';
import { CONCEPT_RULES, findConcepts, reflexTopics } from '../../src/domain/reflex/reflex';
import { findRule, GUIDANCE } from '../../src/domain/guidance';
import { runRules } from '../../src/domain/verifier';
import { makeExtraction } from './fixtures';

const key = (m: PatternMatch): string => `${m.start}-${m.end}:${m.pattern}`;

function naive(patterns: string[], text: string): string[] {
  const found: string[] = [];
  for (const pattern of new Set(patterns)) {
    for (let at = text.indexOf(pattern); at !== -1; at = text.indexOf(pattern, at + 1)) {
      found.push(key({ pattern, start: at, end: at + pattern.length }));
    }
  }
  return found.sort();
}

const search = (patterns: string[], text: string): string[] =>
  new AhoCorasick(patterns).search(text).map(key).sort();

/** Small seeded generator (mulberry32), so a failing case can be repeated. */
function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('AhoCorasick', () => {
  it('finds overlapping and nested patterns', () => {
    const patterns = ['he', 'she', 'his', 'hers'];
    expect(search(patterns, 'ushers')).toEqual(naive(patterns, 'ushers'));
    expect(search(patterns, 'ushers')).toHaveLength(3);
    expect(search(['aa', 'a', 'aaa'], 'aaaa')).toHaveLength(4 + 3 + 2);
  });
  it('finds Devanagari patterns, including one inside another', () => {
    const patterns = ['सांस', 'सां', 'नहीं'];
    const text = 'उसकी सांस नहीं चल रही';
    expect(search(patterns, text)).toEqual(naive(patterns, text));
    expect(search(patterns, text)).toHaveLength(3);
  });
  it('ignores empty patterns and handles empty text', () => {
    expect(search(['', 'a'], 'a')).toEqual(['0-1:a']);
    expect(search(['a'], '')).toEqual([]);
    expect(search([], 'abc')).toEqual([]);
  });
  it('agrees with a naive matcher on generated strings', () => {
    const next = random(112);
    const alphabet = ['a', 'b', 'स', 'ा', ' '];
    const word = (max: number): string =>
      Array.from({ length: 1 + Math.floor(next() * max) }, () => {
        return alphabet[Math.floor(next() * alphabet.length)] ?? 'a';
      }).join('');
    for (let round = 0; round < 300; round += 1) {
      const patterns = Array.from({ length: 1 + Math.floor(next() * 8) }, () => word(4));
      const text = word(60);
      expect(search(patterns, text)).toEqual(naive(patterns, text));
    }
  });
});

describe('normalize', () => {
  it('makes spelling variants equal', () => {
    expect(normalize('साँस')).toBe(normalize('सांस'));
    expect(normalize('ज़्यादा')).toBe(normalize('ज्यादा'));
    expect(normalize('\u0958')).toBe(normalize('क'));
    expect(normalize('श्\u200dवास')).toBe(normalize('श्वास'));
    expect(normalize('SAAANS  Nahin')).toBe('sans nahi');
    expect(normalize("can't")).toBe('cant');
  });
  it('keeps vowel signs inside words and marks sentence ends', () => {
    expect(normalize('सिर में चोट।')).toBe('सिर में चोट |');
    expect(normalize('  ')).toBe('');
  });
});

/**
 * Regression set written by hand with fictional sentences. It guards against breaking phrases that
 * work today. It is NOT an accuracy measurement and must not be quoted as one.
 */
const PHRASES: Record<LexiconForm, [string, Concept][]> = {
  en: [
    ["He's not breathing", 'not-breathing'],
    ['my sister cannot breathe', 'breathing-difficulty'],
    ['She is choking on a peanut', 'choking'],
    ['Grandfather is unconscious', 'unconscious'],
    ["the cut won't stop bleeding", 'severe-bleeding'],
    ['her throat is swelling fast', 'anaphylaxis'],
    ['bad chest pain since morning', 'chest-pain'],
    ['He is having a seizure', 'seizure'],
    ['a snake has bitten my brother', 'snakebite'],
    ['fell from bike and hit her head', 'head-injury'],
    ['hot oil burnt my hand', 'burns'],
    ['Feels like sunstroke after the match', 'heat-illness'],
    ['I think it is a broken leg', 'fracture'],
    ['flood water is entering the house', 'flood'],
  ],
  hi: [
    ['पापा की साँस नहीं चल रही', 'not-breathing'],
    ['वह सांस नही ले रहा', 'not-breathing'],
    ['बच्चे के गले में सिक्का अटक गया', 'choking'],
    ['माँ बेहोश हो गई हैं', 'unconscious'],
    ['बहुत ज़्यादा खून बह रहा है', 'severe-bleeding'],
    ['सीने में तेज दर्द है', 'chest-pain'],
    ['उसे मिर्गी का दौरा पड़ा है', 'seizure'],
    ['सांप ने काट लिया', 'snakebite'],
    ['सिर में चोट लगी है', 'head-injury'],
    ['गर्म पानी से हाथ जल गया', 'burns'],
    ['दादाजी को लू लग गई', 'heat-illness'],
    ['पैर की हड्डी टूट गई', 'fracture'],
    ['गाँव में बाढ़ आ गई है', 'flood'],
  ],
  mr: [
    ['बाबांचा श्वास चालत नाही', 'not-breathing'],
    ['ती श्वास घेत नाहीये', 'not-breathing'],
    ['मुलाच्या घशात नाणे अडकले', 'choking'],
    ['आई बेशुद्ध पडली आहे', 'unconscious'],
    ['खूप रक्त येत आहे', 'severe-bleeding'],
    ['छातीत खूप दुखत आहे', 'chest-pain'],
    ['त्याला फिट आली आहे', 'seizure'],
    ['सापाने चावले आहे', 'snakebite'],
    ['डोक्याला मार लागला', 'head-injury'],
    ['गरम तेलाने हात भाजला', 'burns'],
    ['त्यांना उष्माघात झाला', 'heat-illness'],
    ['पायाचे हाड मोडले', 'fracture'],
    ['गावात पुराचे पाणी शिरले', 'flood'],
  ],
  roman: [
    ['saans nahi le raha', 'not-breathing'],
    ['papa ki sans band ho gayi', 'not-breathing'],
    ['shwas ghet nahi', 'not-breathing'],
    ['gale mein kuch atak gaya', 'choking'],
    ['mummy behosh ho gayi hai', 'unconscious'],
    ['bahut khoon beh raha hai', 'severe-bleeding'],
    ['seene mein dard ho raha hai', 'chest-pain'],
    ['usko daura pad raha hai', 'seizure'],
    ['saap ne kaat liya', 'snakebite'],
    ['sir par chot lagi', 'head-injury'],
    ['dokyala maar lagla', 'head-injury'],
    ['haath jal gaya chai se', 'burns'],
    ['dadaji ko loo lag gayi', 'heat-illness'],
    ['haddi toot gayi lagta hai', 'fracture'],
    ['baadh ka paani ghar mein', 'flood'],
  ],
};

const EVERYDAY = [
  'What time does the library open tomorrow?',
  'Please share the class notes before Friday.',
  'The train to Nagpur is late again.',
  'I feel happy with my exam result.',
  'He had a modern phone and a strong bag.',
  'आज मौसम अच्छा है',
  'कल दुकान बंद रहेगी',
  'पानी गरम करो और चाय बनाओ',
  'आज शाळेला सुट्टी आहे',
  'मला पुस्तक वाचायला आवडते',
  'उद्या पाऊस येईल का',
  'kal office band hai kya',
  'mera phone kahan hai',
  'udya college la yetos ka',
];

const conceptsIn = (text: string): Concept[] => findConcepts(text).map((hit) => hit.concept);

describe('findConcepts regression set', () => {
  it('has at least 10 phrases for each language form', () => {
    for (const form of LEXICON_FORMS) expect(PHRASES[form].length).toBeGreaterThanOrEqual(10);
  });
  for (const form of LEXICON_FORMS) {
    it.each(PHRASES[form])(`${form}: "%s" mentions %s`, (text, concept) => {
      expect(conceptsIn(text)).toContain(concept);
    });
  }
  it.each(EVERYDAY)('finds nothing in "%s"', (text) => {
    expect(conceptsIn(text)).toEqual([]);
  });
});

describe('findConcepts', () => {
  it('does not join words across two sentences', () => {
    expect(conceptsIn('Unka sir bada hai. Chot nahi lagi')).toEqual([]);
  });
  it('matches whole words only', () => {
    expect(conceptsIn('Burnley won the match')).toEqual([]);
  });
  it('still reports a negated mention, sorted after the others', () => {
    const hits = findConcepts('She is not unconscious but there is bleeding');
    expect(hits.map((h) => [h.concept, h.negated])).toEqual([
      ['bleeding', false],
      ['unconscious', true],
    ]);
    expect(findConcepts('वह बेहोश नहीं है')[0]).toEqual({ concept: 'unconscious', negated: true });
  });
  it('treats "not breathing" as a mention, not as a negation', () => {
    expect(findConcepts('he is not breathing')[0]?.negated).toBe(false);
    expect(findConcepts('saans nahi le raha')[0]?.negated).toBe(false);
  });
  it('puts the most urgent concept first', () => {
    expect(conceptsIn('haath jal gaya aur saans nahi le raha')[0]).toBe('not-breathing');
  });
  it('has entries in every language form, and only known guidance ids', () => {
    for (const concept of CONCEPTS) {
      for (const form of LEXICON_FORMS) {
        expect(LEXICON[concept][form].length, `${concept}/${form}`).toBeGreaterThan(0);
      }
      const ruleId = CONCEPT_RULES[concept];
      if (ruleId) expect(findRule(ruleId)).toBeDefined();
    }
    const covered = new Set(CONCEPTS.map((concept) => CONCEPT_RULES[concept]));
    for (const rule of GUIDANCE) expect(covered.has(rule.id), rule.id).toBe(true);
  });
  it('lists each guidance rule once', () => {
    const topics = reflexTopics(findConcepts('Severe bleeding, still bleeding, chest pain'));
    expect(topics.map((topic) => topic.ruleId)).toEqual(['bleeding']);
  });
});

describe('chest compressions are not offered for someone who is breathing', () => {
  const rules = (text: string): string[] =>
    reflexTopics(findConcepts(text)).map((topic) => topic.ruleId);

  it.each([
    "I can't breathe, my asthma is bad",
    'she is not breathing properly',
    'he is not awake but breathing',
    'he is not bleeding and is breathing',
    'saans hai par hosh nahi',
    'mujhe saans nahi aa rahi',
    'saans nahi le pa raha',
    'saans ruk ruk ke aa rahi hai',
    'सांस नहीं ले पा रहा',
    'मुझे सांस नहीं आ रही',
    'मला श्वास घेता येत नाही',
    'श्वास आहे पण शुद्ध नाही',
  ])('"%s"', (text) => {
    expect(rules(text)).not.toContain('not-breathing');
    // Still a red flag, or an unconscious person: either way 112 is the first step.
    const low = makeExtraction({ severity: 'low', situation_summary: '', key_facts: [] });
    if (text !== 'he is not bleeding and is breathing')
      expect(runRules(low, text).extraction.severity).toBe('high');
  });

  it.each([
    'he is not breathing',
    'he does not seem to be breathing',
    'not awake or breathing',
    'unconscious and gasping',
    'he is unconscious and cannot breathe',
    'choked, now unconscious and not breathing',
    'saans aur nabz nahi chal rahi',
    'पिताजी बेहोश हैं और सांस नहीं चल रही',
    'बाबांचा श्वास चालत नाही',
  ])('they come first for "%s"', (text) => {
    expect(rules(text)[0]).toBe('not-breathing');
  });

  it.each(['choking on a grape and cannot breathe', 'saans nahi le raha, gale me kuch atak gaya'])(
    'choking comes first for "%s"',
    (text) => {
      expect(rules(text)[0]).toBe('choking');
    },
  );
});

describe('escalation from the person’s own words', () => {
  const low = makeExtraction({ severity: 'low', situation_summary: 'A fall.', key_facts: [] });

  it.each([
    ['English', 'He hit his head and he takes warfarin'],
    ['romanised Hindi', 'sir par chot, warfarin leta hai'],
    ['Hindi', 'सिर पर चोट लगी है, वारफेरिन लेते हैं'],
    ['Hindi, no drug name', 'सिर में चोट लगी, खून पतला करने की दवा लेते हैं'],
    ['Marathi', 'डोक्याला मार लागला, रक्त पातळ होण्याची गोळी घेतात'],
    ['romanised Marathi', 'dokyala maar lagla, rakt patal honyachi goli ghetat'],
  ])('%s: head injury with a blood thinner makes a low result critical', (_name, raw) => {
    const { extraction, flags, actions } = runRules(low, raw);
    expect(extraction.severity).toBe('critical');
    expect(flags.map((flag) => flag.id)).toContain('blood-thinner-head-injury');
    expect(actions.some((action) => action.type === 'call')).toBe(true);
  });

  it.each([
    ['English', 'he is not breathing'],
    ['Hindi', 'सांस नहीं ले रहा'],
    ['Marathi', 'श्वास घेत नाही'],
    ['romanised', 'saans nahi le raha'],
  ])('%s: a red flag raises a low result to high', (_name, raw) => {
    expect(runRules(low, raw).extraction.severity).toBe('high');
  });

  it.each([
    ['English', 'her throat is swelling'],
    ['Hindi', 'गला सूज गया है'],
    ['Marathi', 'घसा सुजला आहे'],
    ['romanised', 'gala sooj gaya hai'],
  ])('%s: a swollen throat raises a low result to critical', (_name, raw) => {
    expect(runRules(low, raw).extraction.severity).toBe('critical');
  });

  it('still fires when the model wrongly answers in Hindi or Marathi', () => {
    const hindi = makeExtraction({
      situation_summary: 'आदमी के सिर में चोट लगी है।',
      patient: { age: 70, allergies: [], medications: ['वारफेरिन'], conditions: [] },
    });
    const marathi = makeExtraction({ key_facts: ['डोक्याला मार लागला', 'वॉर्फरिन घेतात'] });
    expect(runRules(hindi).extraction.severity).toBe('critical');
    expect(runRules(marathi).extraction.severity).toBe('critical');
  });

  it('never lowers severity and leaves harmless text alone', () => {
    const critical = makeExtraction({ severity: 'critical' });
    expect(runRules(critical, 'all is well').extraction.severity).toBe('critical');
    expect(runRules(low, 'mera phone kahan hai').extraction.severity).toBe('low');
  });
});
