import { CPR_RATE, MS_PER_MINUTE } from '../config';
import type { UiText } from '../i18n';
import { button, el, safely } from './dom';

/** Time between two beats, in milliseconds. */
export const BEAT_MS = MS_PER_MINUTE / CPR_RATE;

/** Clock and timer, injectable for tests. */
export interface PacerDeps {
  now: () => number;
  setTimer: (callback: () => void, delayMs: number) => number;
  clearTimer: (id: number) => void;
}

const browserDeps: PacerDeps = {
  now: () => performance.now(),
  setTimer: (callback, delayMs) => window.setTimeout(callback, delayMs),
  clearTimer: (id) => {
    window.clearTimeout(id);
  },
};

/** Calls back on a steady beat. Each beat is timed from the start, so delays do not add up. */
export class Pacer {
  private timer: number | null = null;

  /**
   * @param onBeat - called with the beat number, from 1
   * @param deps - clock and timer
   */
  constructor(
    private readonly onBeat: (count: number) => void,
    private readonly deps: PacerDeps = browserDeps,
  ) {}

  /** True while beating. */
  get running(): boolean {
    return this.timer !== null;
  }

  /** Starts from beat 1. Does nothing when already running. */
  start(): void {
    if (this.running) return;
    const startedAt = this.deps.now();
    let count = 0;
    const beat = (): void => {
      count += 1;
      const delay = startedAt + count * BEAT_MS - this.deps.now();
      this.timer = this.deps.setTimer(beat, Math.max(0, delay));
      this.onBeat(count);
    };
    beat();
  }

  /** Stops beating. */
  stop(): void {
    if (this.timer !== null) this.deps.clearTimer(this.timer);
    this.timer = null;
  }
}

const BEEP_HZ = 880;
const BEEP_SECONDS = 0.06;
const BEEP_VOLUME = 0.3;

function beep(context: AudioContext): void {
  const tone = context.createOscillator();
  const volume = context.createGain();
  tone.frequency.value = BEEP_HZ;
  volume.gain.value = BEEP_VOLUME;
  tone.connect(volume).connect(context.destination);
  tone.start();
  tone.stop(context.currentTime + BEEP_SECONDS);
}

/**
 * The push rhythm for the not-breathing passage. It starts only when tapped, and it stops by
 * itself when it leaves the page.
 * @param ui - current text pack
 */
export function pacerControl(ui: UiText): HTMLElement {
  const wrap = el('div', undefined, 'pacer');
  const pulse = el('span', undefined, 'pacer-pulse');
  const count = el('span', '0', 'pacer-count');
  pulse.setAttribute('aria-hidden', 'true');
  pulse.append(count);

  const sound = el('input');
  sound.type = 'checkbox';
  const soundLabel = el('label', undefined, 'pacer-sound');
  soundLabel.append(sound, ` ${ui.labels.pacerSound}`);
  let audio: AudioContext | null = null;

  const pacer = new Pacer((beat) => {
    if (!wrap.isConnected) {
      pacer.stop();
      return;
    }
    count.textContent = String(beat);
    pulse.classList.toggle('beat-a', beat % 2 === 1);
    pulse.classList.toggle('beat-b', beat % 2 === 0);
    if (sound.checked && typeof AudioContext !== 'undefined') {
      audio ??= new AudioContext();
      beep(audio);
    }
  });
  const toggle = button(ui.labels.pacerStart, 'btn btn-primary', () => {
    if (pacer.running) pacer.stop();
    else pacer.start();
    toggle.textContent = pacer.running ? ui.labels.pacerStop : ui.labels.pacerStart;
  });
  wrap.append(pulse, toggle, soundLabel, safely(el('p', ui.safety.pacerNote, 'meta'), ui));
  return wrap;
}
