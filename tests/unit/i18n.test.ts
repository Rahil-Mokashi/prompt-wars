import { describe, expect, it } from 'vitest';
import { GUIDANCE } from '../../src/domain/guidance';
import { LANGS, rulePassage, SAMPLE_TEXT, toLang, uiText, type Lang } from '../../src/i18n';
import { GUIDANCE_TRANSLATIONS } from '../../src/i18n/guidance';

/** Every text in a pack as [path, text]. Functions are called with sample values. */
function flatten(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value === 'function') {
    const args = Array.from({ length: value.length }, (_, i) => `{${i + 1}}`);
    return [[path, (value as (...a: string[]) => string)(...args)]];
  }
  return Object.entries(value as object).flatMap(([key, child]) =>
    flatten(child, path ? `${path}.${key}` : key),
  );
}

const pack = (lang: Lang) => {
  const { labels, safety } = uiText(lang, true);
  return { labels, safety };
};
const TRANSLATED = ['hi', 'mr'] as const;

describe('text packs', () => {
  it.each(TRANSLATED)('%s has the same keys as English, none empty', (lang) => {
    const texts = flatten(pack(lang));
    expect(texts.map(([path]) => path)).toEqual(flatten(pack('en')).map(([path]) => path));
    for (const [path, text] of texts) expect(text.trim(), path).not.toBe('');
  });
  it.each(TRANSLATED)('%s keeps every number and placeholder of the English text', (lang) => {
    const english = new Map(flatten(pack('en')));
    const numbers = (text = '') => (text.match(/\{\d\}|\d+/g) ?? []).sort();
    for (const [path, text] of flatten(pack(lang))) {
      if (path === 'labels.guidanceInEnglish') continue;
      expect(numbers(text), path).toEqual(numbers(english.get(path)));
    }
  });
  it.each(TRANSLATED)('%s translates every guidance rule and keeps "112"', (lang) => {
    const { rules, reviewed } = GUIDANCE_TRANSLATIONS[lang];
    expect(reviewed).toBe(false);
    expect(Object.keys(rules).sort()).toEqual(GUIDANCE.map((rule) => rule.id).sort());
    for (const rule of GUIDANCE) {
      expect(rules[rule.id]?.rule.includes('112'), rule.id).toBe(rule.rule.includes('112'));
    }
  });
});

describe('the translation switch', () => {
  it('is off by default: labels follow the choice, safety text stays English', () => {
    for (const lang of LANGS) {
      const ui = uiText(lang);
      expect(ui.safetyLang).toBe('en');
      expect(ui.safety).toBe(uiText('en').safety);
      expect(ui.safety.callNow).toContain('112');
      for (const rule of GUIDANCE) {
        expect(rulePassage(rule, ui)).toEqual({
          topic: rule.topic,
          rule: rule.rule,
          lang: 'en',
          reviewed: true,
        });
      }
    }
    expect(uiText('hi').labels).not.toBe(uiText('en').labels);
  });
  it('when on, shows translations as unreviewed with the English original', () => {
    for (const lang of TRANSLATED) {
      const passage = rulePassage(GUIDANCE[0]!, uiText(lang, true));
      expect(passage.lang).toBe(lang);
      expect(passage.reviewed).toBe(false);
      expect(passage.original).toContain(GUIDANCE[0]!.rule);
    }
  });
});

describe('toLang', () => {
  it('falls back to English', () => {
    expect(toLang('mr')).toBe('mr');
    expect(toLang('fr')).toBe('en');
    expect(toLang(null)).toBe('en');
    for (const lang of LANGS) expect(SAMPLE_TEXT[lang].length).toBeGreaterThan(0);
  });
});

/** Builds docs/translation-review.md, so the review list can never fall behind the code. */
function reviewDocument(): string {
  const english = new Map(flatten(pack('en')));
  const cell = (text: string) => text.replaceAll('|', '\\|');
  const table = (group: 'safety' | 'labels') => {
    const rows = [...english].filter(([path]) => path.startsWith(`${group}.`));
    const hi = new Map(flatten(pack('hi')));
    const mr = new Map(flatten(pack('mr')));
    return rows
      .map(([path, text]) => {
        const cells = [`\`${path}\``, text, hi.get(path) ?? '', mr.get(path) ?? ''];
        return `| ${cells.map(cell).join(' | ')} |`;
      })
      .join('\n');
  };
  const rules = GUIDANCE.map((rule) => {
    const [hi, mr] = TRANSLATED.map((lang) => GUIDANCE_TRANSLATIONS[lang].rules[rule.id]);
    return [
      `### ${rule.id}`,
      `- **English:** ${rule.topic}. ${rule.rule}`,
      `- **Hindi:** ${hi?.topic}। ${hi?.rule}`,
      `- **Marathi:** ${mr?.topic}. ${mr?.rule}`,
    ].join('\n');
  });
  const head = '| Key | English | Hindi | Marathi |\n| --- | --- | --- | --- |';
  return `# Translation review

**Status: nobody has reviewed these translations.** A machine wrote all the Hindi and Marathi below.

While \`VITE_SHOW_TRANSLATED_GUIDANCE\` is not \`true\` (the default), parts 1 and 2 are never shown:
people who choose Hindi or Marathi get this text in English, and Call 112 stays on screen. Part 3
(buttons and labels) is always shown.

How to review, with a fluent reader who also knows first aid:

1. Read part 1 word by word against the English. Then part 2, then part 3.
2. Fix the text in \`src/i18n/guidance.ts\`, \`src/i18n/hi.ts\` and \`src/i18n/mr.ts\`.
3. Run \`npx vitest run -u\` to rebuild this file. Do not edit it by hand: a test compares it with the code.
4. Set \`reviewed: true\` for the finished language in \`src/i18n/guidance.ts\` (and update the test that
   expects \`false\`). That removes the "not yet reviewed" label.
5. Build with \`VITE_SHOW_TRANSLATED_GUIDANCE=true\`. The switch covers both languages, so finish both first.

With the switch on, Gemini also writes a Hindi or Marathi copy of its summary. Nobody can review that in
advance, so it is never given a match badge and the English original stays one tap away on each step.

\`{1}\` and \`{2}\` stand for a number, name or word filled in by the app.

## Part 1. First-aid guidance

${rules.join('\n\n')}

## Part 2. Safety text

${head}
${table('safety')}

## Part 3. Buttons and labels

${head}
${table('labels')}
`;
}

describe('docs/translation-review.md', () => {
  it('lists exactly the text that is in the code', async () => {
    await expect(reviewDocument()).toMatchFileSnapshot('../../docs/translation-review.md');
  });
});
