import { RECORDING_MAX_SECONDS } from '../config';
import type { UiText } from '../i18n';
import { browserRecorderDeps, pickRecordingType, VoiceRecorder } from './recorder';

/** Page elements the recorder uses. */
export interface RecorderElements {
  wrap: HTMLElement;
  button: HTMLButtonElement;
  status: HTMLElement;
  playback: HTMLElement;
  audio: HTMLAudioElement;
  remove: HTMLButtonElement;
}

/** The record button, its timer, playback and delete. Stays hidden when recording is impossible. */
export class RecorderControl {
  private readonly recorder: VoiceRecorder | null;
  private recording: File | null = null;

  /**
   * @param elements - page elements
   * @param getText - returns the current text pack
   * @param notify - announces a message to screen readers
   */
  constructor(
    private readonly elements: RecorderElements,
    private readonly getText: () => UiText,
    private readonly notify: (message: string) => void,
  ) {
    const deps = browserRecorderDeps();
    const mimeType = pickRecordingType(deps);
    this.recorder =
      deps && mimeType
        ? new VoiceRecorder(deps, mimeType, {
            onTick: (seconds) => this.showSeconds(seconds),
            onReady: (file) => this.setRecording(file, this.getText().labels.recordingReady),
            onError: () => this.fail(),
          })
        : null;
    elements.wrap.hidden = this.recorder === null;
    elements.button.addEventListener('click', () => {
      if (this.recorder?.active) this.recorder.stop();
      else void this.recorder?.start();
    });
    elements.remove.addEventListener('click', () => {
      this.setRecording(null, this.getText().labels.recordingRemoved);
      elements.button.focus();
    });
    this.refresh();
  }

  /** The finished recording, if there is one. */
  get file(): File | null {
    return this.recording;
  }

  /** True while the microphone is on. */
  get active(): boolean {
    return this.recorder?.active ?? false;
  }

  /** Updates the button text for the current language and state. */
  refresh(): void {
    const { labels } = this.getText();
    this.elements.button.textContent = this.active ? labels.stopRecording : labels.record;
    this.elements.button.classList.toggle('is-recording', this.active);
  }

  private showSeconds(seconds: number): void {
    this.elements.status.textContent = this.getText().labels.recording(
      seconds,
      RECORDING_MAX_SECONDS,
    );
    if (seconds === 0) this.refresh();
  }

  private setRecording(file: File | null, message: string): void {
    const { audio, playback, status } = this.elements;
    if (audio.src) URL.revokeObjectURL(audio.src);
    this.recording = file;
    if (file) audio.src = URL.createObjectURL(file);
    else audio.removeAttribute('src');
    playback.hidden = file === null;
    status.textContent = message;
    this.notify(message);
    this.refresh();
  }

  private fail(): void {
    const message = this.getText().labels.micDenied;
    this.elements.status.textContent = message;
    this.notify(message);
    this.refresh();
  }
}
