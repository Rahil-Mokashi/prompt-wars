/** Model chain, in fallback order (all confirmed IDs). */
export const MODEL_CHAIN: readonly string[] = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-3.6-flash',
  'gemini-3-flash-preview',
];

/** Longest text input accepted, in characters. */
export const MAX_TEXT_CHARS = 5000;
/** Most files accepted per request. */
export const MAX_FILES = 5;
/** Largest single file accepted, in bytes. */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
/** MIME whitelist for uploads. */
export const ALLOWED_MIME_TYPES: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'audio/webm',
  'audio/ogg',
  'audio/mpeg',
  'audio/wav',
];

/** Longest image side after browser-side downscaling, in pixels. */
export const IMAGE_MAX_DIMENSION = 1600;
/** JPEG quality used when downscaling images. */
export const IMAGE_JPEG_QUALITY = 0.8;

/** Wait before retrying a model after a 500 or 503. */
export const RETRY_DELAY_MS = 1500;
/** Per-request timeout for Gemini calls. */
export const REQUEST_TIMEOUT_MS = 45_000;
/** Most results kept in the in-memory text cache. */
export const CACHE_MAX_ENTRIES = 20;

/** Below this model confidence, first-aid actions are marked for human check. */
export const LOW_CONFIDENCE_THRESHOLD = 0.5;

/** India national emergency number. */
export const EMERGENCY_NUMBER = '112';
/** India ambulance number. */
export const AMBULANCE_NUMBER = '108';

/** Google Maps search URL prefix for the nearest-hospital link. */
export const MAPS_SEARCH_URL = 'https://www.google.com/maps/search/?api=1&query=';

/** Longest prefilled SMS body, in characters. */
export const SMS_MAX_CHARS = 300;

/** Simulated model latency in dev mock mode. */
export const MOCK_LATENCY_MS = 700;
/**
 * THE TRANSLATION SWITCH. Off by default.
 *
 * The Hindi and Marathi first-aid guidance was written by a machine. While this is off, people who
 * choose those languages see translated buttons and labels, but every safety text (first-aid
 * steps, warnings, call instructions) stays in English, and Gemini is not asked for translations.
 *
 * Turn it on by building with VITE_SHOW_TRANSLATED_GUIDANCE=true, only after a fluent reader has
 * gone through docs/translation-review.md. Escalation rules work the same in both states.
 */
export const SHOW_TRANSLATED_GUIDANCE = import.meta.env.VITE_SHOW_TRANSLATED_GUIDANCE === 'true';
/** Local storage key that remembers the chosen language. Nothing else is stored. */
export const LANG_STORAGE_KEY = 'sankat-setu-lang';

/** Longest voice recording, in seconds. */
export const RECORDING_MAX_SECONDS = 90;
/**
 * Recording formats, best first. Only formats already accepted for upload: the installed Firebase
 * AI documentation does not list audio/mp4, so browsers that record nothing else get no button.
 */
export const RECORDING_MIME_TYPES: readonly string[] = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
];

/** Chest compression rate range in the MoHFW ASHA module, p. 43. */
export const CPR_RATE_RANGE = { min: 100, max: 120 } as const;
/** Beats a minute for the push rhythm, in the middle of the sourced range. */
export const CPR_RATE = 110;
/** Milliseconds in one minute. */
export const MS_PER_MINUTE = 60_000;

/** Pause in typing before stored guidance is looked up. */
export const REFLEX_DELAY_MS = 200;
/** Delay that lets screen readers re-announce an identical live-region message. */
export const ANNOUNCE_DELAY_MS = 50;
/** Bytes in one megabyte, for size messages. */
export const BYTES_PER_MB = 1024 * 1024;
/** Milliseconds in one second, for latency display. */
export const MS_PER_SECOND = 1000;
/** Priority of the Call 112 action the rules add; sorts before model actions. */
export const CALL_ACTION_PRIORITY = 0;

/** Language tags for read-aloud. */
export const SPEECH_LANGS = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN' } as const;
/** Delay between cancelling speech and starting a new utterance; Chrome drops an immediate speak(). */
export const SPEECH_START_DELAY_MS = 50;

/**
 * Whether to try Google Search grounding before the guidance check. Off because grounding is
 * blocked on the free tier (HTTP 429); the code path and its tests are kept.
 */
export const GROUNDING_ENABLED = false as boolean;
