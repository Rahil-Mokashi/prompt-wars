import {
  ALLOWED_MIME_TYPES,
  BYTES_PER_MB,
  MAX_FILE_BYTES,
  MAX_FILES,
  MAX_TEXT_CHARS,
} from '../config';
import type { Labels } from '../i18n/types';

export interface FileMeta {
  name: string;
  type: string;
  size: number;
}

export interface InputToValidate {
  text: string;
  files: FileMeta[];
}

export type ValidationResult = { ok: true } | { ok: false; error: string };

/**
 * Drops parameters such as ";codecs=opus", which browsers add to recordings.
 * @param type - MIME type, possibly with parameters
 */
export function baseMimeType(type: string): string {
  return (type.split(';')[0] ?? '').trim().toLowerCase();
}

/**
 * Validates user input before any model call.
 * @param input - the text and file metadata the user supplied
 * @param labels - messages in the chosen language
 * @returns ok, or a clear message saying what to fix
 */
export function validateInput(input: InputToValidate, labels: Labels): ValidationResult {
  const text = input.text.trim();
  if (text.length === 0 && input.files.length === 0) {
    return { ok: false, error: labels.errorEmpty };
  }
  if (text.length > MAX_TEXT_CHARS) {
    return { ok: false, error: labels.errorTooLong(MAX_TEXT_CHARS) };
  }
  if (input.files.length > MAX_FILES) {
    return { ok: false, error: labels.errorTooMany(MAX_FILES) };
  }
  for (const file of input.files) {
    if (!ALLOWED_MIME_TYPES.includes(baseMimeType(file.type))) {
      return {
        ok: false,
        error: labels.errorType(file.name),
      };
    }
    if (file.size > MAX_FILE_BYTES) {
      return {
        ok: false,
        error: labels.errorSize(file.name, MAX_FILE_BYTES / BYTES_PER_MB),
      };
    }
  }
  return { ok: true };
}
