#!/usr/bin/env node
/**
 * MannSaathi audio generator.
 *
 * Every sound in the app is synthesised here from maths — no recordings, no samples,
 * no third-party audio. Output is original work dedicated to the public domain (CC0).
 *
 *   node scripts/generate-audio.mjs        → writes assets/audio/**.wav
 *
 * Ambient loops are rendered as *periodic* signals: random sources are generated for exactly
 * one loop length, and every filter/reverb is run over the loop twice ("circular" processing),
 * keeping the second pass. The result's last sample flows straight into its first, so the
 * loops repeat with no click or gap. WAV (PCM) is used because compressed formats add
 * encoder padding that causes a gap at the loop point.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 22050; // mono, 22.05 kHz: plenty for soft ambience, keeps the app small
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'audio');
const TAU = Math.PI * 2;

// ───────────────────────── helpers ─────────────────────────

/** Deterministic PRNG so every build produces identical files. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const zeros = (n) => new Float32Array(n);
const secs = (s) => Math.round(s * SR);

function whiteNoise(n, rand) {
  const out = zeros(n);
  for (let i = 0; i < n; i++) out[i] = rand() * 2 - 1;
  return out;
}

/** Run a stateful per-sample process twice over a loop, keep pass 2 → periodic output. */
function circular(input, makeProcessor) {
  const proc = makeProcessor();
  const out = zeros(input.length);
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < input.length; i++) out[i] = proc(input[i], i);
  return out;
}

const onePoleLP = (cutoffHz) => () => {
  let y = 0;
  const a = 1 - Math.exp((-TAU * cutoffHz) / SR);
  return (x) => (y += a * (x - y));
};
const onePoleHP = (cutoffHz) => () => {
  const lp = onePoleLP(cutoffHz)();
  return (x) => x - lp(x);
};
/** RBJ biquad band-pass (constant 0 dB peak gain). */
function bandPass(freq, q) {
  return () => {
    const w = (TAU * freq) / SR;
    const alpha = Math.sin(w) / (2 * q);
    const b0 = alpha,
      b2 = -alpha,
      a0 = 1 + alpha,
      a1 = -2 * Math.cos(w),
      a2 = 1 - alpha;
    let x1 = 0,
      x2 = 0,
      y1 = 0,
      y2 = 0;
    return (x) => {
      const y = (b0 * x + b2 * x2 - a1 * y1 - a2 * y2) / a0;
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      return y;
    };
  };
}
/** Leaky integrator: white → brown noise. */
const brown = () => () => {
  let y = 0;
  return (x) => (y = y * 0.997 + x * 0.03);
};
/** Paul Kellet's economy pink-noise filter. */
const pink = () => () => {
  let b0 = 0,
    b1 = 0,
    b2 = 0;
  return (x) => {
    b0 = 0.99765 * b0 + x * 0.099046;
    b1 = 0.963 * b1 + x * 0.2965164;
    b2 = 0.57 * b2 + x * 1.0526913;
    return (b0 + b1 + b2 + x * 0.1848) * 0.2;
  };
};

/** Small Schroeder reverb (4 combs + 2 all-passes). Works in circular mode too. */
function reverb(input, { mix = 0.25, size = 1, damp = 0.4 } = {}) {
  const combs = [1557, 1617, 1491, 1422].map((d) => Math.round((d * size * SR) / 44100));
  const aps = [225, 556].map((d) => Math.round((d * SR) / 44100));
  return circular(input, () => {
    const cb = combs.map((d) => ({ buf: zeros(d), i: 0, lp: 0 }));
    const ab = aps.map((d) => ({ buf: zeros(d), i: 0 }));
    return (x) => {
      let s = 0;
      for (const c of cb) {
        const y = c.buf[c.i];
        c.lp = y * (1 - damp) + c.lp * damp;
        c.buf[c.i] = x * 0.015 + c.lp * 0.84;
        c.i = (c.i + 1) % c.buf.length;
        s += y;
      }
      for (const a of ab) {
        const b = a.buf[a.i];
        const y = -s + b;
        a.buf[a.i] = s + b * 0.5;
        a.i = (a.i + 1) % a.buf.length;
        s = y;
      }
      return x * (1 - mix) + s * mix * 4;
    };
  });
}

const add = (target, src, gain = 1) => {
  for (let i = 0; i < target.length; i++) target[i] += src[i] * gain;
  return target;
};
const mulEnv = (sig, envFn) => {
  for (let i = 0; i < sig.length; i++) sig[i] *= envFn(i / SR, i);
  return sig;
};
/** Adds a short event at `start` (s), wrapping past the end back to the start (for loops). */
function placeWrapped(target, event, start) {
  const s0 = secs(start);
  for (let i = 0; i < event.length; i++) target[(s0 + i) % target.length] += event[i];
}

/** Normalise to a target RMS (dBFS), then soft-limit peaks. Keeps loops at matched loudness. */
function master(sig, rmsDb = -21, peakDb = -1.5) {
  let sum = 0;
  for (const v of sig) sum += v * v;
  const rms = Math.sqrt(sum / sig.length) || 1;
  const gain = 10 ** (rmsDb / 20) / rms;
  const ceil = 10 ** (peakDb / 20);
  const out = zeros(sig.length);
  for (let i = 0; i < sig.length; i++) out[i] = ceil * Math.tanh((sig[i] * gain) / ceil);
  return out;
}
/** For one-shot sounds: scale to a peak and add tiny fades so they never click. */
function oneShot(sig, peakDb = -6) {
  let peak = 0;
  for (const v of sig) peak = Math.max(peak, Math.abs(v));
  const g = 10 ** (peakDb / 20) / (peak || 1);
  const f = secs(0.01);
  return mulEnv(
    sig.map((v) => v * g),
    (t, i) => Math.min(1, i / f, (sig.length - 1 - i) / f),
  );
}

function writeWav(relPath, sig) {
  const data = Buffer.alloc(sig.length * 2);
  for (let i = 0; i < sig.length; i++)
    data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(sig[i] * 32767))), i * 2);
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVE', 8);
  h.write('fmt ', 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24);
  h.writeUInt32LE(SR * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  const file = join(OUT, relPath);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, Buffer.concat([h, data]));
  console.log(
    `  ${relPath.padEnd(28)} ${(sig.length / SR).toFixed(1).padStart(5)} s  ${((44 + data.length) / 1024).toFixed(0).padStart(5)} KB`,
  );
}

/** Slow, smooth, loop-periodic modulation: sum of sines whose periods divide the loop length. */
function lfo(loopSec, components) {
  return (t) =>
    components.reduce((s, [cycles, amp, phase = 0]) => s + amp * Math.sin((TAU * cycles * t) / loopSec + phase), 0);
}

// ───────────────────────── ambient loops ─────────────────────────

function rain() {
  const L = 30,
    n = secs(L),
    r = rng(11);
  const white = whiteNoise(n, r);
  // Body: pink noise, band-limited to a soft hiss
  let body = circular(white, pink());
  body = circular(body, onePoleHP(350));
  body = circular(body, onePoleLP(5200));
  const swell = lfo(L, [
    [1, 0.12],
    [3, 0.06, 1.3],
  ]);
  mulEnv(body, (t) => 0.85 + swell(t));
  // Low rumble of distant rain
  const rumble = circular(circular(whiteNoise(n, r), brown()), onePoleLP(220));
  // Droplets: tiny filtered noise ticks scattered across the loop
  const drops = zeros(n);
  const count = L * 55;
  for (let k = 0; k < count; k++) {
    const len = secs(0.004 + r() * 0.012);
    const ev = whiteNoise(len, r);
    const bp = bandPass(1800 + r() * 4200, 2.5)();
    const amp = 0.08 + r() ** 3 * 0.5;
    for (let i = 0; i < len; i++) ev[i] = bp(ev[i]) * amp * Math.exp((-i / len) * 5);
    placeWrapped(drops, ev, r() * L);
  }
  const mix = add(add(body, rumble, 0.6), reverb(drops, { mix: 0.3, size: 0.8 }), 0.9);
  return master(mix, -22);
}

function ocean() {
  const L = 24,
    n = secs(L),
    r = rng(22);
  const w = whiteNoise(n, r);
  const surf = circular(w, brown());
  // Three waves per loop with slightly different shapes. Envelope is periodic in L.
  const waves = [0, 7.6, 16.2];
  const waveEnv = (t) => {
    let e = 0.18;
    for (const start of waves) {
      for (const shift of [-L, 0, L]) {
        const x = t - start - shift;
        if (x > 0 && x < 9) e += x < 3.2 ? Math.sin((x / 3.2) * (Math.PI / 2)) ** 2 : Math.exp(-(x - 3.2) * 0.55);
      }
    }
    return e;
  };
  // Filter cutoff follows the wave so crests are brighter
  const shaped = zeros(n);
  {
    let y = 0;
    for (let pass = 0; pass < 2; pass++)
      for (let i = 0; i < n; i++) {
        const e = waveEnv(i / SR);
        const a = 1 - Math.exp((-TAU * (250 + e * 1100)) / SR);
        y += a * (surf[i] - y);
        shaped[i] = y * (0.35 + e);
      }
  }
  // Foam: high hiss on the crests
  const foam = circular(whiteNoise(n, r), onePoleHP(1800));
  mulEnv(foam, (t) => Math.max(0, waveEnv(t) - 0.5) ** 2 * 0.25);
  return master(reverb(add(shaped, foam), { mix: 0.18, size: 1.2 }), -21);
}

function birdCall(r) {
  // A short phrase of 2–5 chirps, each a quick pitch sweep with soft harmonics
  const chirps = 2 + Math.floor(r() * 4);
  const base = 2600 + r() * 1600;
  const dir = r() < 0.5 ? 1 : -1;
  const chirpLen = 0.06 + r() * 0.09;
  const gap = 0.04 + r() * 0.08;
  const total = chirps * (chirpLen + gap);
  const ev = zeros(secs(total));
  for (let c = 0; c < chirps; c++) {
    const start = secs(c * (chirpLen + gap));
    const len = secs(chirpLen);
    let phase = 0;
    for (let i = 0; i < len; i++) {
      const x = i / len;
      const f = base * (1 + dir * 0.35 * x) * (1 + 0.04 * Math.sin(TAU * 30 * (i / SR)));
      phase += (TAU * f) / SR;
      const env = Math.sin(Math.PI * x) ** 2;
      ev[start + i] += env * (Math.sin(phase) + 0.18 * Math.sin(2 * phase));
    }
  }
  return ev;
}

function forest() {
  const L = 32,
    n = secs(L),
    r = rng(33);
  // Wind through trees: brown noise, low-passed, with slow gusts
  const wind = circular(circular(whiteNoise(n, r), brown()), onePoleLP(480));
  const gust = lfo(L, [
    [1, 0.35],
    [2, 0.2, 0.7],
    [5, 0.08, 2.1],
  ]);
  mulEnv(wind, (t) => 0.6 + gust(t));
  // Leaves: pink noise in a mid band, following the gusts
  const leaves = circular(circular(whiteNoise(n, r), pink()), bandPass(2600, 0.8));
  mulEnv(leaves, (t) => Math.max(0, 0.2 + gust(t)) * 0.5);
  // Birds: sparse, distant, from two "species"
  const birds = zeros(n);
  let t = 0.8;
  while (t < L - 0.5) {
    const ev = birdCall(r);
    const amp = 0.05 + r() * 0.08;
    placeWrapped(
      birds,
      ev.map((v) => v * amp),
      t,
    );
    t += 1.6 + r() * 3.2;
  }
  const mix = add(add(wind, leaves), reverb(birds, { mix: 0.45, size: 1.3, damp: 0.5 }), 1);
  return master(mix, -23);
}

/** Additive "soft piano" voice: slightly inharmonic partials with frequency-dependent decay. */
function pianoNote(freq, dur, vel, r) {
  const n = secs(dur);
  const out = zeros(n);
  const B = 0.00035;
  for (let h = 1; h <= 9; h++) {
    const f = freq * h * Math.sqrt(1 + B * h * h);
    if (f > SR / 2.2) break;
    const amp = (1 / h ** 1.4) * (0.85 + r() * 0.3);
    const decay = 0.9 + h * 0.55 + freq / 900;
    const ph = r() * TAU;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      out[i] += amp * Math.sin(TAU * f * t + ph) * Math.exp(-t * decay);
    }
  }
  const atk = secs(0.006);
  for (let i = 0; i < n; i++) out[i] *= vel * Math.min(1, i / atk) * Math.min(1, (n - i) / secs(0.3));
  // soft felt "hammer" thump
  const lp = onePoleLP(900)();
  for (let i = 0; i < secs(0.02); i++) out[i] += lp(r() * 2 - 1) * 0.04 * vel * (1 - i / secs(0.02));
  return out;
}

function softPiano() {
  const L = 32,
    n = secs(L),
    r = rng(44);
  const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
  // Cmaj9 – Am7 – Fmaj7 – Gsus2, 8 s each, gently arpeggiated in the middle register
  const chords = [
    [48, 55, 64, 67, 71, 74],
    [45, 52, 60, 64, 67, 71],
    [41, 48, 57, 60, 64, 69],
    [43, 50, 57, 62, 67, 69],
  ];
  const melody = [76, 74, 72, 74, 72, 71, 69, 67];
  const sig = zeros(n);
  chords.forEach((ch, ci) => {
    const t0 = ci * 8;
    ch.forEach((m, k) => {
      placeWrapped(
        sig,
        pianoNote(hz(m), 7.5, (k === 0 ? 0.55 : 0.32) * (0.9 + r() * 0.2), r),
        t0 + k * 0.42 + r() * 0.03,
      );
    });
    placeWrapped(sig, pianoNote(hz(melody[ci * 2]), 5, 0.3, r), t0 + 3.6);
    placeWrapped(sig, pianoNote(hz(melody[ci * 2 + 1]), 4.5, 0.26, r), t0 + 5.6);
  });
  return master(reverb(circular(sig, onePoleLP(3500)), { mix: 0.38, size: 1.4, damp: 0.45 }), -21);
}

function whiteNoiseLoop() {
  // "White noise" for sleep, gently low-passed so it is soft rather than harsh
  const L = 20,
    n = secs(L),
    r = rng(55);
  const w = circular(whiteNoise(n, r), onePoleLP(6500));
  return master(w, -24);
}

// ───────────────────────── breathing tones ─────────────────────────

/** Soft pad whose pitch glides from f0 to f1 — rises for inhale, falls for exhale. */
function glideTone(f0, f1, dur) {
  const n = secs(dur);
  const out = zeros(n);
  let p1 = 0,
    p2 = 0,
    p3 = 0;
  for (let i = 0; i < n; i++) {
    const x = i / n;
    const ease = 0.5 - 0.5 * Math.cos(Math.PI * x);
    const f = f0 * (f1 / f0) ** ease;
    p1 += (TAU * f) / SR;
    p2 += (TAU * f * 2.001) / SR;
    p3 += (TAU * f * 1.5) / SR;
    const env = Math.min(1, i / SR / 0.7) * Math.min(1, (n - i) / SR / 0.9);
    out[i] = env * (Math.sin(p1) + 0.22 * Math.sin(p2) + 0.12 * Math.sin(p3));
  }
  return oneShot(reverb(out, { mix: 0.3, size: 1.1 }), -9);
}

function bell(freqs, spacing, dur, peak = -12) {
  const n = secs(dur + spacing * (freqs.length - 1));
  const out = zeros(n);
  freqs.forEach((f, k) => {
    const s0 = secs(k * spacing);
    for (let i = 0; s0 + i < n; i++) {
      const t = i / SR;
      out[s0 + i] +=
        (Math.sin(TAU * f * t) +
          0.3 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 6) +
          0.12 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t * 10)) *
        Math.exp(-t * 3.2) *
        Math.min(1, t / 0.004);
    }
  });
  return oneShot(reverb(out, { mix: 0.25 }), peak);
}

// ───────────────────────── write everything ─────────────────────────

console.log('Generating MannSaathi audio…');
writeWav('ambient/rain.wav', rain());
writeWav('ambient/ocean.wav', ocean());
writeWav('ambient/forest.wav', forest());
writeWav('ambient/soft-piano.wav', softPiano());
writeWav('ambient/white-noise.wav', whiteNoiseLoop());
writeWav('breath/inhale-4s.wav', glideTone(196, 262, 4));
writeWav('breath/exhale-4s.wav', glideTone(262, 196, 4));
writeWav('breath/exhale-8s.wav', glideTone(262, 175, 8));
writeWav('breath/hold.wav', bell([392], 0, 1.4, -16));
writeWav('ui/complete.wav', bell([659.3, 880], 0.14, 1.1, -14));
writeWav('ui/streak.wav', bell([523.3, 659.3, 784], 0.12, 1.2, -14));
console.log('Done.');
