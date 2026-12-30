import { SPEECH_LANGS, SPEECH_START_DELAY_MS } from '../config';
import type { Lang } from '../i18n/types';

/** Browser speech APIs, injectable so the logic can be tested without a real engine. */
export interface SpeechDeps {
  synth: Pick<SpeechSynthesis, 'speak' | 'cancel' | 'speaking' | 'pending' | 'getVoices'>;
  createUtterance: (text: string) => SpeechSynthesisUtterance;
  schedule: (callback: () => void, delayMs: number) => void;
}

/**
 * Picks an installed voice for the language, if any.
 * @param voices - voices reported by the browser
 * @param lang - BCP 47 language tag
 */
export function pickVoice(
  voices: SpeechSynthesisVoice[],
  lang: string,
): SpeechSynthesisVoice | undefined {
  // Android reports "hi_IN" where the standard form is "hi-IN".
  const tag = (voice: SpeechSynthesisVoice): string => voice.lang.replace('_', '-');
  const base = lang.split('-')[0] ?? lang;
  return (
    voices.find((voice) => tag(voice) === lang) ??
    voices.find((voice) => tag(voice).split('-')[0] === base)
  );
}

/**
 * Builds the default dependencies from the window, or null when speech is unsupported.
 */
export function browserSpeechDeps(): SpeechDeps | null {
  if (!('speechSynthesis' in window)) return null;
  return {
    synth: window.speechSynthesis,
    createUtterance: (text) => new SpeechSynthesisUtterance(text),
    schedule: (callback, delayMs) => {
      window.setTimeout(callback, delayMs);
    },
  };
}

/**
 * Reads text aloud. Cancels only if something is already speaking, then starts after a short
 * delay because Chrome drops a speak() issued right after cancel(). Hindi and Marathi are never
 * read with a voice for another language: the caller is told instead.
 * @param text - text to read
 * @param lang - language the text is written in
 * @param onNoVoice - called when speech or a voice for the language is missing
 * @param deps - speech APIs; defaults to the browser's
 */
export function speak(
  text: string,
  lang: Lang,
  onNoVoice: () => void,
  deps: SpeechDeps | null = browserSpeechDeps(),
): void {
  if (!deps) {
    onNoVoice();
    return;
  }
  if (deps.synth.speaking || deps.synth.pending) deps.synth.cancel();
  deps.schedule(() => {
    const voice = pickVoice(deps.synth.getVoices(), SPEECH_LANGS[lang]);
    // Chrome may report no voices until they load; its default voice can still read English.
    if (!voice && lang !== 'en') {
      onNoVoice();
      return;
    }
    const utterance = deps.createUtterance(text);
    utterance.lang = SPEECH_LANGS[lang];
    if (voice) utterance.voice = voice;
    deps.synth.speak(utterance);
  }, SPEECH_START_DELAY_MS);
}
