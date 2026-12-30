import type { Extraction, Patient } from '../domain/types';
import { uiText, type Lang, type UiText } from '../i18n';

/** One labelled line, such as "Where: Dadar". */
export interface ScriptLine {
  label: string;
  value: string;
}

/** What to say on the call, in one language. */
export interface CallScript {
  lang: Lang;
  title: string;
  lines: ScriptLine[];
}

const joined = (items: (string | null)[]): string =>
  items.filter((item): item is string => item !== null && item.trim() !== '').join(', ');

const NOBODY: Patient = { age: null, allergies: [], medications: [], conditions: [] };

/** The model's summary, translated when that was asked for and came back complete. */
function summaryIn(extraction: Extraction, lang: Lang): string {
  const { localized, situation_summary } = extraction;
  return lang !== 'en' && localized ? localized.situation_summary : situation_summary;
}

/**
 * Fills the fixed template from the extracted fields. Every value is copied from the extraction,
 * and whatever is missing says "not known", so nothing is ever made up for the operator.
 */
function script(extraction: Extraction, lang: Lang): CallScript {
  const text = uiText(lang, true).safety.script;
  const { age, allergies, medications, conditions } = extraction.patient ?? NOBODY;
  const values = {
    where: extraction.location_hint ?? '',
    what: summaryIn(extraction, lang),
    who: joined([age === null ? null : text.age(age), ...conditions]),
    medicines: joined(medications),
    allergies: joined(allergies),
  };
  const keys = ['where', 'what', 'who', 'medicines', 'allergies'] as const;
  return {
    lang,
    title: text.title,
    lines: keys.map((key) => ({ label: text[key], value: values[key].trim() || text.unknown })),
  };
}

/**
 * The call card: English for the operator or doctor, and the person's own language beside it when
 * translated safety text is switched on.
 * @param extraction - the (escalated) extraction
 * @param ui - current text pack
 * @returns one or two scripts, the person's language first
 */
export function buildCallScripts(extraction: Extraction, ui: UiText): CallScript[] {
  const english = script(extraction, 'en');
  return ui.safetyLang === 'en' ? [english] : [script(extraction, ui.safetyLang), english];
}

/**
 * Plain text of a script, for sharing.
 * @param callScript - one script
 */
export function scriptText({ title, lines }: CallScript): string {
  return [title, ...lines.map(({ label, value }) => `${label}: ${value}`)].join('\n');
}
