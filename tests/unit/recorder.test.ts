import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RECORDING_MAX_SECONDS } from '../../src/config';
import { uiText } from '../../src/i18n';
import { RecorderControl } from '../../src/ui/recorder-control';
import {
  browserRecorderDeps,
  pickRecordingType,
  VoiceRecorder,
  type RecorderDeps,
} from '../../src/ui/recorder';

class FakeRecorder {
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  data = new Blob(['sound']);
  start = vi.fn();
  stop(): void {
    this.ondataavailable?.({ data: this.data });
    this.onstop?.();
  }
}

function setup(overrides: Partial<RecorderDeps> = {}) {
  const fake = new FakeRecorder();
  const track = { stop: vi.fn() };
  const stream = { getTracks: () => [track] } as unknown as MediaStream;
  const events = { onTick: vi.fn(), onReady: vi.fn<(file: File) => void>(), onError: vi.fn() };
  const deps: RecorderDeps = {
    getStream: () => Promise.resolve(stream),
    createRecorder: () => fake as unknown as MediaRecorder,
    isSupported: () => true,
    ...overrides,
  };
  return {
    fake,
    track,
    events,
    recorder: new VoiceRecorder(deps, 'audio/webm;codecs=opus', events),
  };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('pickRecordingType', () => {
  const only = (type: string): RecorderDeps => ({
    ...({} as RecorderDeps),
    isSupported: (t) => t === type,
  });
  it('picks a supported format that the app accepts, or none', () => {
    expect(pickRecordingType(only('audio/webm'))).toBe('audio/webm');
    expect(pickRecordingType(only('audio/mp4'))).toBeNull();
    expect(pickRecordingType(null)).toBeNull();
  });
  it('finds no recorder in a browser without one', () => {
    expect(browserRecorderDeps()).toBeNull();
  });
});

describe('VoiceRecorder', () => {
  it('delivers a file with a plain MIME type and releases the microphone', async () => {
    const { recorder, events, track } = setup();
    await recorder.start();
    expect(recorder.active).toBe(true);
    recorder.stop();
    const file = events.onReady.mock.calls[0]?.[0];
    expect(file?.type).toBe('audio/webm');
    expect(file?.name).toBe('recording.webm');
    expect(track.stop).toHaveBeenCalled();
    expect(recorder.active).toBe(false);
  });
  it('stops by itself at the time limit', async () => {
    const { recorder, events } = setup();
    await recorder.start();
    vi.advanceTimersByTime(RECORDING_MAX_SECONDS * 1000 + 5000);
    expect(events.onReady).toHaveBeenCalledOnce();
    expect(events.onTick).toHaveBeenLastCalledWith(RECORDING_MAX_SECONDS);
  });
  it('reports a refused microphone', async () => {
    const { recorder, events } = setup({ getStream: () => Promise.reject(new Error('denied')) });
    await recorder.start();
    expect(events.onError).toHaveBeenCalledOnce();
    expect(recorder.active).toBe(false);
  });
  it('releases the microphone when recording cannot start', async () => {
    const { recorder, events, track } = setup({
      createRecorder: () => {
        throw new Error('no encoder');
      },
    });
    await recorder.start();
    expect(events.onError).toHaveBeenCalledOnce();
    expect(track.stop).toHaveBeenCalled();
  });
  it('treats an empty recording as an error', async () => {
    const { recorder, events, fake } = setup();
    fake.data = new Blob([]);
    await recorder.start();
    recorder.stop();
    expect(events.onError).toHaveBeenCalledOnce();
    expect(events.onReady).not.toHaveBeenCalled();
  });
});

describe('RecorderControl', () => {
  it('stays hidden when the browser cannot record', () => {
    const elements = {
      wrap: document.createElement('div'),
      button: document.createElement('button'),
      status: document.createElement('p'),
      playback: document.createElement('div'),
      audio: document.createElement('audio'),
      remove: document.createElement('button'),
    };
    const control = new RecorderControl(elements, () => uiText('en'), vi.fn());
    expect(elements.wrap.hidden).toBe(true);
    expect(control.file).toBeNull();
    expect(control.active).toBe(false);
  });
});
