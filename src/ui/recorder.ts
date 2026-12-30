import { RECORDING_MAX_SECONDS, RECORDING_MIME_TYPES, MS_PER_SECOND } from '../config';
import { baseMimeType } from '../utils/validate';

/** Browser recording APIs, injectable for tests. */
export interface RecorderDeps {
  getStream: () => Promise<MediaStream>;
  createRecorder: (stream: MediaStream, mimeType: string) => MediaRecorder;
  isSupported: (mimeType: string) => boolean;
}

/** What the recorder tells the page. */
export interface RecorderEvents {
  onTick: (seconds: number) => void;
  onReady: (file: File) => void;
  /** The microphone was refused, is missing, or stopped working. */
  onError: () => void;
}

/** Builds the default dependencies, or null when the browser cannot record. */
export function browserRecorderDeps(): RecorderDeps | null {
  // The DOM types say these always exist; older browsers and insecure pages disagree.
  const devices = navigator.mediaDevices as MediaDevices | undefined;
  if (typeof MediaRecorder === 'undefined' || !devices) return null;
  return {
    getStream: () => devices.getUserMedia({ audio: true }),
    createRecorder: (stream, mimeType) => new MediaRecorder(stream, { mimeType }),
    isSupported: (mimeType) => MediaRecorder.isTypeSupported(mimeType),
  };
}

/**
 * Picks the first recording format the browser supports and the app accepts.
 * @param deps - recording APIs, or null when there are none
 * @returns the MIME type, or null when recording should not be offered
 */
export function pickRecordingType(deps: RecorderDeps | null): string | null {
  return RECORDING_MIME_TYPES.find((type) => deps?.isSupported(type)) ?? null;
}

/** Records one voice note at a time, with a time limit. The audio stays in memory. */
export class VoiceRecorder {
  private recorder: MediaRecorder | null = null;
  private starting = false;
  private timer = 0;

  /**
   * @param deps - recording APIs
   * @param mimeType - format from pickRecordingType
   * @param events - callbacks for the page
   */
  constructor(
    private readonly deps: RecorderDeps,
    private readonly mimeType: string,
    private readonly events: RecorderEvents,
  ) {}

  /** True while the microphone is on. */
  get active(): boolean {
    return this.recorder !== null;
  }

  /** Asks for the microphone and starts recording. Does nothing if already started. */
  async start(): Promise<void> {
    if (this.starting || this.active) return;
    this.starting = true;
    let stream: MediaStream | undefined;
    try {
      stream = await this.deps.getStream();
      this.begin(stream);
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      this.recorder = null;
      this.events.onError();
    } finally {
      this.starting = false;
    }
  }

  /** Stops recording; the finished file arrives through onReady. */
  stop(): void {
    this.recorder?.stop();
  }

  private begin(stream: MediaStream): void {
    const recorder = this.deps.createRecorder(stream, this.mimeType);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onstop = () => {
      window.clearInterval(this.timer);
      stream.getTracks().forEach((track) => track.stop());
      this.recorder = null;
      this.finish(chunks);
    };
    recorder.start();
    this.recorder = recorder;
    this.countSeconds();
  }

  private finish(chunks: Blob[]): void {
    if (chunks.length === 0) {
      this.events.onError();
      return;
    }
    const type = baseMimeType(this.mimeType);
    const extension = type.split('/')[1] ?? 'webm';
    this.events.onReady(new File(chunks, `recording.${extension}`, { type }));
  }

  private countSeconds(): void {
    let seconds = 0;
    this.events.onTick(seconds);
    this.timer = window.setInterval(() => {
      seconds += 1;
      this.events.onTick(seconds);
      if (seconds >= RECORDING_MAX_SECONDS) this.stop();
    }, MS_PER_SECOND);
  }
}
