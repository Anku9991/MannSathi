/**
 * Mixer + sleep timer behaviour, with a fake audio player and fake timers.
 */
type FakePlayer = {
  volume: number;
  loop: boolean;
  playing: boolean;
  removed: boolean;
  play: () => void;
  pause: () => void;
  remove: () => void;
  setActiveForLockScreen: jest.Mock;
  updateLockScreenMetadata: jest.Mock;
  clearLockScreenControls: jest.Mock;
};
const created: FakePlayer[] = [];
jest.mock('expo-audio', () => ({
  setAudioModeAsync: jest.fn(async () => undefined),
  createAudioPlayer: jest.fn(() => {
    const p: FakePlayer = {
      volume: 1,
      loop: false,
      playing: false,
      removed: false,
      play() {
        this.playing = true;
      },
      pause() {
        this.playing = false;
      },
      remove() {
        this.removed = true;
      },
      setActiveForLockScreen: jest.fn(),
      updateLockScreenMetadata: jest.fn(),
      clearLockScreenControls: jest.fn(),
    };
    created.push(p);
    return p;
  }),
}));
jest.mock('@/storage/db', () => ({ putRecord: jest.fn(async () => undefined), listRecords: jest.fn(async () => []) }));
jest.mock('@/storage/wipe', () => ({ registerReset: () => () => undefined }));
jest.mock('@/storage/secureJsonStorage', () => ({
  secureJsonStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined },
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => Math.random().toString(36) }));

import { useAmbient } from '@/audio/ambient';
import { putRecord } from '@/storage/db';

const flush = async (ms = 0) => {
  await jest.advanceTimersByTimeAsync(ms);
};

describe('ambient mixer', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    const stopping = useAmbient.getState().stop();
    await flush(3000);
    await stopping;
    useAmbient.setState({ channels: [], timerMinutes: 0, timerEndsAt: null, playing: false });
    created.length = 0;
  });
  afterEach(() => jest.useRealTimers());

  it('starts a sound with a fade-in, never at full volume', async () => {
    useAmbient.getState().toggleSound('rain');
    await flush(50);
    const p = created[0]!;
    expect(p.loop).toBe(true);
    expect(p.playing).toBe(true);
    expect(p.volume).toBeLessThan(0.2);
    await flush(3000);
    expect(p.volume).toBeCloseTo(0.8, 2);
  });

  it('mixes at most two sounds', async () => {
    const s = useAmbient.getState();
    expect(s.toggleSound('rain')).toBe('added');
    expect(s.toggleSound('ocean')).toBe('added');
    expect(s.toggleSound('forest')).toBe('full');
    expect(useAmbient.getState().channels.map((c) => c.id)).toEqual(['rain', 'ocean']);
  });

  it('removing a sound fades it out before releasing it', async () => {
    useAmbient.getState().toggleSound('rain');
    await flush(3000);
    useAmbient.getState().toggleSound('rain');
    await flush(300);
    expect(created[0]!.removed).toBe(false);
    expect(created[0]!.volume).toBeGreaterThan(0);
    await flush(2000);
    expect(created[0]!.removed).toBe(true);
  });

  it('sleep timer fades out and then stops', async () => {
    useAmbient.getState().toggleSound('noise');
    await flush(3000);
    useAmbient.getState().setTimer(15);
    await flush(14 * 60_000);
    expect(useAmbient.getState().playing).toBe(true);
    expect(created[0]!.volume).toBeCloseTo(0.8, 2);
    await flush(45_000); // inside the 30 s fade
    const mid = created[0]!.volume;
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(0.8);
    await flush(20_000);
    expect(useAmbient.getState().playing).toBe(false);
    expect(created[0]!.removed).toBe(true);
    // listening time is saved as calm minutes
    expect(putRecord).toHaveBeenCalledWith(
      'calm',
      expect.any(String),
      expect.any(Number),
      expect.objectContaining({ kind: 'sounds' }),
    );
  });

  it('pause fades out, then pauses', async () => {
    useAmbient.getState().toggleSound('piano');
    await flush(3000);
    const pause = useAmbient.getState().pause();
    await flush(200);
    expect(created[0]!.playing).toBe(true);
    await flush(2000);
    await pause;
    expect(created[0]!.playing).toBe(false);
  });
});
