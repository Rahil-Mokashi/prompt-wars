import type { Concept } from '../domain/reflex/lexicon';
import type { ReasonId, RiskFlagId, Severity } from '../domain/types';

/** Languages the interface offers. */
export const LANGS = ['en', 'hi', 'mr'] as const;
export type Lang = (typeof LANGS)[number];

/**
 * Names and descriptions of controls. A clumsy translation here costs some comfort, not safety, so
 * these are always shown in the chosen language.
 */
export interface Labels {
  tagline: string;
  skipLink: string;
  language: string;
  inputLabel: string;
  filesLabel: string;
  analyse: string;
  sample: string;
  edit: string;
  silentTitle: string;
  textButton: string;
  trustButton: string;
  record: string;
  stopRecording: string;
  deleteRecording: string;
  recording: (seconds: number, limit: number) => string;
  recordingReady: string;
  recordingRemoved: string;
  micDenied: string;
  analysing: string;
  done: string;
  copied: string;
  alertCopied: string;
  copyFailed: string;
  copy: string;
  share: string;
  print: string;
  readAloud: string;
  noVoice: string;
  open: string;
  sources: string;
  situation: string;
  results: string;
  doNow: string;
  otherHelp: string;
  allSteps: string;
  oneStep: string;
  stepOf: (step: number, total: number) => string;
  next: string;
  back: string;
  stillUnknown: string;
  stageHeard: string;
  stageUnderstood: string;
  stageChecked: string;
  stageAct: string;
  stageDone: string;
  stageFailed: string;
  checkedTitle: string;
  timing: (extract: string, verify: string, model: string) => string;
  reflexTitle: string;
  reflexNote: string;
  reflexReady: string;
  topicsTitle: string;
  pacerStart: string;
  pacerStop: string;
  pacerSound: string;
  englishOriginal: string;
  notReviewed: string;
  guidanceInEnglish: string;
  errorEmpty: string;
  errorTooLong: (max: number) => string;
  errorTooMany: (max: number) => string;
  errorType: (name: string) => string;
  errorSize: (name: string, maxMb: number) => string;
}

/**
 * Text a person may act on in an emergency, or that says how far to trust a step. Machine-written
 * translations of these are shown only when the setting in `config.ts` allows it.
 */
export interface SafetyText {
  callNow: string;
  callDetail: string;
  callAmbulance: string;
  callAmbulanceDetail: string;
  hospitalTitle: string;
  hospitalDetail: string;
  copyTitle: string;
  copyDetail: string;
  silentText: string;
  smsDefault: string;
  disclaimer: string;
  busy: string;
  failed: string;
  safeFallback: string;
  reflexKept: string;
  offline: string;
  matches: string;
  guidanceOnly: string;
  unchecked: string;
  needsCheck: string;
  webVerified: string;
  guidanceChecked: string;
  checkNotRun: string;
  summaryUnchecked: string;
  aiWording: string;
  aiConflict: string;
  mentioned: (label: string) => string;
  reflexCall: (label: string) => string;
  pacerNote: string;
  /** Fixed template for the call card. Values come only from the extraction. */
  script: {
    title: string;
    where: string;
    what: string;
    who: string;
    medicines: string;
    allergies: string;
    unknown: string;
    age: (years: number) => string;
    note: string;
  };
  concepts: Readonly<Record<Concept, string>>;
  severity: Readonly<Record<Severity, string>>;
  reasons: Readonly<Record<ReasonId, string>>;
  flags: Readonly<Record<RiskFlagId, string>>;
}
