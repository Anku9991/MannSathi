# Audio credits and licences

**Every sound in MannSaathi is generated in code** by [`scripts/generate-audio.mjs`](../../scripts/generate-audio.mjs).
No recordings, samples, sound libraries or third-party audio are used.

- **Author:** MannSaathi project (original synthesis code)
- **Licence:** [CC0 1.0 Universal (public domain dedication)](https://creativecommons.org/publicdomain/zero/1.0/)
- **Regenerate:** `npm run generate:audio` (the output is deterministic: same code, same files)
- **Format:** 16-bit PCM WAV, mono, 22.05 kHz. Ambient loops use WAV rather than MP3/AAC because
  compressed formats add encoder padding, which makes a gap at the loop point.

| File | Length | Source | How it's made | Licence |
|---|---|---|---|---|
| `ambient/rain.wav` | 30 s loop | Generated | Band-limited pink noise, low brown-noise rumble, ~1,650 tiny filtered noise "droplets", light reverb | CC0 |
| `ambient/ocean.wav` | 24 s loop | Generated | Brown noise through a filter that opens with each of 3 waves, high "foam" hiss on the crests | CC0 |
| `ambient/forest.wav` | 32 s loop | Generated | Low-passed wind with slow gusts, mid-band leaf rustle, sparse synthesised bird chirps with reverb | CC0 |
| `ambient/soft-piano.wav` | 32 s loop | Generated | Additive piano-like voices (inharmonic partials, felt-hammer thump), Cmaj9, Am7, Fmaj7, Gsus2 progression, reverb | CC0 |
| `ambient/white-noise.wav` | 20 s loop | Generated | White noise, gently low-passed at 6.5 kHz so it's soft rather than harsh | CC0 |
| `breath/inhale-4s.wav` | 4 s | Generated | Soft pad gliding up G3 to C4 | CC0 |
| `breath/exhale-4s.wav` | 4 s | Generated | Soft pad gliding down C4 to G3 | CC0 |
| `breath/exhale-8s.wav` | 8 s | Generated | Soft pad gliding down C4 to F3 (for 4-7-8 breathing) | CC0 |
| `breath/hold.wav` | 1.4 s | Generated | Single quiet bell tone (G4) marking a breath hold | CC0 |
| `ui/complete.wav` | 1.2 s | Generated | Two soft bell notes (E5, A5), check-in completed | CC0 |
| `ui/streak.wav` | 1.4 s | Generated | Three soft bell notes (C5, E5, G5), streak milestone | CC0 |

**Voice guidance** ("Breathe in… breathe out…") is not an audio file. It is spoken by the phone's own
text-to-speech engine (`expo-speech`) in English (en-IN) or Hindi (hi-IN), so no voice recordings are shipped.

## Replacing with recordings

To swap in field recordings later, use only CC0 or properly licensed audio
(for example the CC0 filter on freesound.org). Keep the same file names, make each file loop seamlessly,
and add a row above with the original URL, author and licence.
