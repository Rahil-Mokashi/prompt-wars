/** Token that marks the end of a sentence, so a phrase is never joined across two sentences. */
export const SENTENCE_BREAK = '|';

/** Common spellings of "not" that people type, mapped to one form. */
const ALIASES: Readonly<Record<string, string>> = {
  nahin: 'nahi',
  nhi: 'nahi',
  nai: 'nahi',
  nay: 'nahi',
  नही: 'नहीं',
  नहि: 'नहीं',
};

const NUKTA = /\u093c/g;
const CHANDRABINDU = /\u0901/g;
const ZERO_WIDTH = /[\u200b-\u200d\u2060\ufeff]/g;
const APOSTROPHES = /['’`]/g;
const SENTENCE_ENDS = /[.!?;\n\r\u0964\u0965]+/g;
/** Vowel signs are marks (`\p{M}`), so they must count as part of a Devanagari word. */
const NOT_WORD = /[^\p{L}\p{M}\p{N}|]+/gu;
/** "khoon" and "khun", "seene" and "sine": two ways to write the same long vowel. */
const LONG_O = /o{2,}/g;
const LONG_E = /e{2,}/g;
const REPEATED_LATIN = /([a-z])\1+/g;

/**
 * Brings text to one spelling before matching: lower case, no zero-width characters, no nukta,
 * chandrabindu as anusvara, one spelling for long Latin vowels and repeated letters ("saaans" and "saans" both become "sans"), and
 * words separated by one space. The same function is applied to the lexicon, so both sides agree.
 * @param text - raw text in any script
 * @returns normalised words separated by single spaces
 */
export function normalize(text: string): string {
  const spelled = text
    .toLowerCase()
    .normalize('NFD')
    .replace(NUKTA, '')
    .replace(CHANDRABINDU, '\u0902')
    .normalize('NFC')
    .replace(ZERO_WIDTH, '')
    .replace(APOSTROPHES, '')
    .replaceAll(SENTENCE_BREAK, ' ')
    .replace(SENTENCE_ENDS, ` ${SENTENCE_BREAK} `)
    .replace(NOT_WORD, ' ')
    .replace(LONG_O, 'u')
    .replace(LONG_E, 'i')
    .replace(REPEATED_LATIN, '$1')
    .trim();
  return spelled
    .split(/\s+/)
    .map((word) => ALIASES[word] ?? word)
    .join(' ');
}
