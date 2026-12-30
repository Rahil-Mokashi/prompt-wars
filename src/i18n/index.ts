import { SHOW_TRANSLATED_GUIDANCE } from '../config';
import type { GuidanceRule } from '../domain/guidance';
import * as en from './en';
import { GUIDANCE_TRANSLATIONS } from './guidance';
import * as hi from './hi';
import * as mr from './mr';
import { LANGS, type Labels, type Lang, type SafetyText } from './types';

export { LANGS, type Labels, type Lang, type SafetyText } from './types';

const PACKS: Readonly<Record<Lang, { labels: Labels; safety: SafetyText }>> = { en, hi, mr };

/** All text for one language choice. */
export interface UiText {
  /** Language the person chose. */
  lang: Lang;
  /** Language the safety text is really in: English until translations are switched on. */
  safetyLang: Lang;
  labels: Labels;
  safety: SafetyText;
}

/**
 * Picks the text for a language. Labels follow the choice; safety text does too only when
 * translated guidance is switched on, and otherwise stays in English.
 * @param lang - chosen language
 * @param showTranslated - the setting; a parameter only so that tests can cover both states
 */
export function uiText(lang: Lang, showTranslated: boolean = SHOW_TRANSLATED_GUIDANCE): UiText {
  const safetyLang = showTranslated ? lang : 'en';
  return { lang, safetyLang, labels: PACKS[lang].labels, safety: PACKS[safetyLang].safety };
}

/** A stored rule as it is shown, with the English original when it is a translation. */
export interface RulePassage {
  topic: string;
  rule: string;
  lang: Lang;
  /** English text to offer beside a translation. */
  original?: string;
  /** False for a translation nobody has reviewed. */
  reviewed: boolean;
}

/**
 * The passage to show for a rule. Falls back to English when a translation is missing or off.
 * @param rule - stored guidance rule
 * @param ui - current text pack
 */
export function rulePassage(rule: GuidanceRule, ui: UiText): RulePassage {
  if (ui.safetyLang !== 'en') {
    const pack = GUIDANCE_TRANSLATIONS[ui.safetyLang];
    const text = pack.rules[rule.id];
    if (text) {
      const original = `${rule.topic}. ${rule.rule}`;
      return { ...text, lang: ui.safetyLang, original, reviewed: pack.reviewed };
    }
  }
  return { topic: rule.topic, rule: rule.rule, lang: 'en', reviewed: true };
}

/**
 * Reads a stored or typed language code.
 * @param value - any string
 * @returns the language, or English when the value is unknown
 */
export function toLang(value: string | null): Lang {
  return LANGS.find((lang) => lang === value) ?? 'en';
}

/** Text filled in by the sample button. Fictional. */
export const SAMPLE_TEXT: Readonly<Record<Lang, string>> = {
  en: 'My father, 72, slipped on the stairs and hit his head on the stone step. He is awake but dizzy and there is a small cut on his forehead that is bleeding. He takes warfarin every day for his heart. We are near Dadar station in Mumbai.',
  hi: 'मेरे पिताजी, 72 साल, सीढ़ियों पर फिसल गए और सिर में चोट लगी। वे होश में हैं पर चक्कर आ रहा है, और माथे के छोटे घाव से खून निकल रहा है। वे दिल के लिए रोज़ वारफेरिन लेते हैं। हम मुंबई में दादर स्टेशन के पास हैं।',
  mr: 'माझे वडील, वय 72, जिन्यावर घसरले आणि डोक्याला मार लागला. ते जागे आहेत पण चक्कर येत आहे, आणि कपाळावरच्या छोट्या जखमेतून रक्त येत आहे. ते हृदयासाठी रोज वॉरफेरिन घेतात. आम्ही मुंबईत दादर स्टेशनजवळ आहोत.',
};
