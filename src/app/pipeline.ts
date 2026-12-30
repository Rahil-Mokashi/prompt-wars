import type { ExtractInput, ExtractOutput, InputFile } from '../ai/extract';
import type { Extraction, VerifiedResult } from '../domain/types';

/** The four stages shown on the page, in order. */
export const STAGES = ['heard', 'understood', 'checked', 'act'] as const;
export type Stage = (typeof STAGES)[number];
export type StageState = 'idle' | 'active' | 'done' | 'failed';

/** Everything the pipeline needs from the outside, so it can run without network or DOM. */
export interface PipelineDeps {
  extract: (input: ExtractInput) => Promise<ExtractOutput>;
  verify: (extraction: Extraction, rawText: string) => Promise<VerifiedResult>;
  prepareFile: (file: File) => Promise<InputFile>;
  /** Monotonic clock in milliseconds. */
  now: () => number;
  /** Told when a stage really starts, finishes or fails. */
  onStage?: (stage: Stage, state: StageState) => void;
}

/** Output of Extract and Verify with the time each call took. */
export interface PipelineOutput {
  extracted: ExtractOutput;
  result: VerifiedResult;
  extractMs: number;
  verifyMs: number;
}

/**
 * Whether a result may be reused for the same text. A result whose extraction fell back, or whose
 * guidance check did not finish, must be tried again instead of being repeated for the session.
 * @param output - pipeline output
 */
export function isCacheable(output: PipelineOutput): boolean {
  return !output.extracted.usedSafeFallback && output.result.checkCompleted;
}

/**
 * Runs Extract then Verify, timing each call. File preparation is not counted in the latency.
 * @param text - user text
 * @param files - validated files
 * @param deps - injected extract, verify, file preparation and clock
 * @param translateTo - language name for the display-only translation, if wanted
 * @returns the extraction, the verified result and per-call latency
 */
export async function runPipeline(
  text: string,
  files: File[],
  deps: PipelineDeps,
  translateTo?: string,
): Promise<PipelineOutput> {
  const report = deps.onStage ?? (() => undefined);
  report('heard', 'active');
  const prepared = await Promise.all(files.map((file) => deps.prepareFile(file)));
  report('heard', 'done');
  report('understood', 'active');
  const t0 = deps.now();
  const extracted = await deps.extract({ text, files: prepared, translateTo });
  const t1 = deps.now();
  report('understood', extracted.usedSafeFallback ? 'failed' : 'done');
  report('checked', 'active');
  const result = await deps.verify(extracted.extraction, text);
  const t2 = deps.now();
  report('checked', result.checkCompleted ? 'done' : 'failed');
  return { extracted, result, extractMs: t1 - t0, verifyMs: t2 - t1 };
}
