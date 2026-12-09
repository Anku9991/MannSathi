import type { AudioPlayer } from 'expo-audio';

const active = new WeakMap<AudioPlayer, ReturnType<typeof setInterval>>();

/** Equal-power-ish fade of a player's volume. Any running fade on the same player is replaced. */
export function fadeTo(player: AudioPlayer, to: number, ms: number): Promise<void> {
  cancelFade(player);
  const from = player.volume;
  if (ms <= 0 || Math.abs(from - to) < 0.001) {
    player.volume = to;
    return Promise.resolve();
  }
  const start = Date.now();
  return new Promise((resolve) => {
    const id = setInterval(() => {
      const x = Math.min(1, (Date.now() - start) / ms);
      // smoothstep for a soft start and end
      const e = x * x * (3 - 2 * x);
      let finished = x >= 1;
      try {
        player.volume = from + (to - from) * e;
      } catch {
        finished = true; // player was released
      }
      if (finished) {
        cancelFade(player);
        resolve();
      }
    }, 40);
    active.set(player, id);
  });
}

export function cancelFade(player: AudioPlayer) {
  const id = active.get(player);
  if (id) clearInterval(id);
  active.delete(player);
}
