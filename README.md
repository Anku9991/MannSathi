# MannSaathi

A calm, private daily mood check-in companion for Android and iPhone (React Native + Expo SDK 58, TypeScript),
in English and Hindi.

> MannSaathi is a wellbeing companion, not a medical diagnosis tool.
> In a crisis call **Tele-MANAS 14416** (free, 24x7) or **112** (emergency).

**Status:** All phases complete: Phases 1–5, the web app, and Phase 6 (an optional AI companion through a small server).

## Features

- One-minute check-in: mood (5 faces), sleep, stress 1–5, optional note or voice note.
- Supportive result, with a prominent counsellor card when mood is low or stress is 4+.
- Safety check: words about self-harm or suicide in a note open a support screen with Tele-MANAS 14416 and 112.
- Breathing (4-4, box, 4-7-8) with rising and falling tones, voice cues and haptics.
- Sleep sounds: two-sound mixer, volume sliders, sleep timer, keeps playing with the screen locked.
- Insights: 7- and 30-day mood, sleep, calm minutes, gentle patterns, and an alert after 3+ low-mood days.
- Companion band: demo data, Health Connect and Apple Health; stress shown only as calm, moderate or high.
- Reminders, light and dark mode, large text, screen readers, export and "Delete all my data".
- Also runs as an installable, offline web app that anyone can open from a link.
- Optional AI companion chat (Phase 6): off until you turn it on, runs through a small server that holds the AI key,
  chats aren't saved, and self-harm messages never leave the phone (helplines appear instead).

## Run it on your phone (Expo Go)

1. Install **Node.js 20+** on your computer and the **Expo Go** app on your phone (Play Store / App Store).
   Expo Go must support SDK 58 (the current store version does).
2. In this folder:
   ```bash
   npm install
   npx expo start
   ```
3. Scan the QR code: on Android with Expo Go, on iPhone with the Camera app.
   Phone and computer must be on the same Wi-Fi. If they can't see each other, use `npx expo start --tunnel`.

Everything works in Expo Go except Health Connect / Apple Health (they need a development build; demo band data
works everywhere). Expo Go may also limit how long sounds play in the background.

## Build an Android APK (EAS)

An APK can be installed directly on any Android phone, with no Play Store.

1. Create a free Expo account at expo.dev, then log in:
   ```bash
   npx eas-cli@latest login
   ```
2. Link the project (first time only; this adds an `extra.eas.projectId` to `app.json`):
   ```bash
   npx eas-cli@latest init
   ```
3. Build the APK in the cloud (no Android Studio needed):
   ```bash
   npx eas-cli@latest build --platform android --profile preview
   ```
4. When it finishes, open the link EAS prints on your phone (or scan its QR code) and install the APK.
   Android will ask you to allow installs from your browser the first time.

Profiles in [`eas.json`](eas.json):

| Profile | Output | Use it for |
|---|---|---|
| `preview` | APK, internal distribution | Testing on real phones, sharing with counsellors and testers |
| `production` | Android App Bundle (AAB) / iOS archive | Play Store and App Store (`npx eas-cli@latest submit`) |
| `development` | Development client APK | Health Connect / HealthKit work (run `npx expo install expo-dev-client` first) |

**Build locally instead** (needs Android Studio and a JDK):
```bash
npx expo run:android --variant release
```
The APK is written to `android/app/build/outputs/apk/release/`. The `android/` folder is generated
(Continuous Native Generation); don't edit it by hand — change `app.json` and rerun `npx expo prebuild --clean`.

**iPhone:** `npx eas-cli@latest build --platform ios --profile preview` needs an Apple Developer account and registered
test devices (`npx eas-cli@latest device:create`). TestFlight via the `production` profile is easier for testers.

Before a public release: replace the bundle id `org.mannsaathi.app` in `app.json` with one you own, and have a counsellor
review `src/content/messages.ts` (see below).

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Start the dev server |
| `npm test` | Unit tests (Jest) |
| `npm run typecheck` | TypeScript check |
| `npm run format` | Prettier |
| `npm run generate:audio` | Rebuild the generated CC0 audio |
| `npm run build:web` | Build the installable web app into `dist/` |

## Tests

`npm test` runs the unit tests (Jest). They cover:

- mood logic (result tone, counsellor suggestion, streaks) and the 3-day low-mood alert
- the safety check (English, Hindi, Hinglish, spelling variations)
- insights and patterns, the HRV stress estimate and the demo band
- encryption round-trips, export contents, "Delete all my data" (including partial failures) and the reminder plan
- copy rules (no diagnosis words, both languages filled), English/Hindi key parity, and colour contrast
- the AI companion: what is sent and never sent, crisis messages kept on the phone, request checks, rate limits,
  error handling and retry

`npm run typecheck` checks the TypeScript (`cd server && npm run typecheck` for the companion server).

## Project layout

```
src/app/         screens (expo-router: file = route)
src/components/  UI kit: AppText, Button, Card, Segmented, MoodFace, icons…
src/theme/       design tokens (colours, spacing, type, motion) + ThemeProvider
src/i18n/        en.json, hi.json
src/storage/     AES-GCM encryption, key in OS keystore, SQLite history, "delete all"
src/store/       Zustand stores
src/logic/       pure logic: mood, safety, breathing, insights, stress (all unit-tested)
src/health/      HealthDataProvider + demo, Health Connect and HealthKit adapters
src/dev/         __DEV__-only sample data for testing Insights
src/companion/   AI companion: what the app sends (protocol), server address, client, check-in summary
server/          the companion server (Node), the only place the AI key lives
__tests__/       unit tests
```

## Privacy design

- No account, no analytics, no network calls. The app works fully offline and holds no API keys. The one exception is
  the optional AI companion, and only after you turn it on (see "AI companion" below).
- A random 256-bit key is created on first use and stored only in the iOS Keychain / Android Keystore
  (`expo-secure-store`, this-device-only, excluded from backups; Android `allowBackup` is off).
- History rows and voice notes are encrypted with AES-256-GCM before they touch the disk.
- Band readings are read-only and kept in memory; they are never written to disk.
- **Export my data** (Settings → Your data) creates a readable JSON file of check-ins, notes, calm minutes and settings
  and opens the phone's share sheet, so you choose where it goes. The file is **not** encrypted (the app says so), voice
  notes are not included, and the temporary copy is deleted straight after sharing.
- **Delete all my data** (Settings → Your data) lists exactly what will go, needs an "I understand" tick, then removes the
  database (rows are wiped and vacuumed, then the files are deleted), voice notes, exports, temporary recordings,
  reminders, settings and the encryption key, and clears everything in memory. Every step runs even if one fails, and the
  result is **checked on disk** afterwards: you only see "deleted" when nothing is left. See `src/storage/wipe.ts`.

## Reminders

- One gentle daily reminder at a time you choose, scheduled on the phone (no server, no push token). The lock-screen
  text is neutral: "A minute for you".
- It skips days you've already checked in. The app keeps a rolling two-week plan and refreshes it when it opens, after a
  check-in and when you change the language, so if the app isn't opened for a while, reminders stop rather than nag.
- Tapping a reminder opens the check-in. If notifications are turned off in the phone's settings, Settings says so and
  offers a button to open them.

## Accessibility

- Every touch target is at least 44 × 44 pt; text and controls meet WCAG AA 4.5:1 contrast in light and dark mode
  (checked by `__tests__/contrast.test.ts`).
- Every control has a screen-reader label and role; radios, checkboxes and switches announce their state; screen titles
  and card headings are marked as headings; decorative graphics are hidden from screen readers.
- Charts always have a text alternative: a spoken summary, and a list view for the mood chart.
- Text follows the phone's text size (up to 200%); rows of tiles stack vertically at large sizes.
- Animations follow the phone's "reduce motion" setting; haptics and sounds can be turned off.
- Checked with axe-core on every screen of the web preview (only a web-only landmark note remains on the tab bar).

## Web app (open from a link)

MannSaathi also runs as an installable web app (PWA): anyone can open it from a link on a phone or computer, add it
to the home screen, and use it offline.

**Build and publish**

```bash
npm run build:web
```

This writes `dist/` (the app, icons, manifest and an offline service worker). Then publish `dist/` to any HTTPS
static host, for example:

- **EAS Hosting:** `npx eas-cli@latest deploy --prod` (gives a link like `https://mannsaathi.expo.app`)
- **Netlify Drop:** drag the `dist` folder onto app.netlify.com/drop (`dist/_redirects` is already included)

It must be served over **HTTPS** (or `localhost`): browsers only allow the encryption and offline features on secure pages.

**What works on the web**

- Check-in, results, safety screen, breathing (tones and voice), sleep sounds, Insights, Help, band demo data, English
  and Hindi, light and dark mode, export, and "Delete all my data".
- Data is saved in the browser's IndexedDB, **encrypted** with AES-256-GCM. The key is a non-extractable WebCrypto key:
  page scripts can use it but its bytes can never be read or copied out. Settings are encrypted the same way; nothing
  goes into plain `localStorage`. The app asks the browser to keep its storage so it isn't cleared when space runs low.
- Works offline after the first visit: the app shell, fonts and images are cached at install, and all sounds are
  fetched in the background.
- "Add to Home Screen" (Android Chrome: *Install app*; iPhone Safari: *Share → Add to Home Screen*) opens it full-screen
  like a normal app.

**What only the Android / iPhone app can do**

- Daily reminders (a web page can't send notifications while closed without a push server, which this app avoids).
- Voice notes, haptics, Health Connect / Apple Health, and lock-screen sound controls.

**Limits to know:** browser storage is tied to that browser on that device. Anyone using the same browser profile can
open the app, and clearing the browser's site data deletes it (export first). It can't offer the phone keystore's
hardware protection.

`npx expo start --web` runs the same web app in development mode (without the offline service worker).

## For counsellor review

- `src/content/messages.ts`: every supportive, result and safety message, in English and Hindi side by side.
- `src/logic/safety.ts`: the self-harm and suicide words and phrases (English, Hindi, Hinglish) that open the support screen.
- `src/logic/insights.ts`: the 3-day low-mood alert and the rules behind each pattern (minimum data, minimum difference).
- `src/logic/mood.ts`: which message and suggestions go with which answers. Low mood (1–2) or stress 4+ shows "Talk to a counsellor".
- `src/content/companionPrompt.ts`: the guidance the AI companion is given (tone, limits, safety). The companion's fixed
  lines (intro, crisis card, "can't reply") are in `messages.ts` → `companionMessages`.

## Audio

- Every sound is synthesised by `scripts/generate-audio.mjs` (CC0). The source and licence of each file are listed in
  [`assets/audio/CREDITS.md`](assets/audio/CREDITS.md). Run `npm run generate:audio` to rebuild them.
- Ambient loops are 20–32 s PCM WAV files rendered as exact loops, so they repeat with no click. They always
  fade in and out (2.5 s in, 1.5 s out, 30 s at the end of the sleep timer).
- Sleep sounds keep playing with the screen locked (iOS background audio mode, Android lock-screen media session).
  Expo Go's own settings decide how long background audio lasts there; the behaviour is reliable in an installed build.
- UI chimes are off by default, follow the phone's silent mode, and are skipped while sleep sounds are playing.
- Voice guidance uses the phone's text-to-speech (en-IN and hi-IN). If no Hindi voice is installed, the phone
  falls back to its default voice. Install one under Settings → Text-to-speech.

## Insights

- 7- and 30-day views: mood line (gaps on days without a check-in; tap a day for details, or switch to the list view),
  average mood, check-in count, calm minutes, sleep answers and the band's average sleep.
- **Low-mood alert:** 3 or more days in a row with mood 1–2 (counting back from today or yesterday) shows a supportive
  card with "Talk to someone" and a Tele-MANAS button, on Insights and Home.
- **Patterns** need at least 5 check-in days in the last 30, at least 3 days on each side of a comparison, and a clear
  difference. They describe the person's own data only and are written as hints.
- Development builds have *Settings → Developer → Add 30 days of sample check-ins* (and *Add 3 low-mood days*) to try
  all of this right away. These buttons do not exist in release builds.

## Companion band

All band data goes through `HealthDataProvider` (`src/health/types.ts`): heart rate, resting heart rate, HRV and sleep.
Readings are read-only, kept in memory and never written to disk.

| Source | Where | Notes |
|---|---|---|
| Demo data | everywhere, default | Deterministic sample data. Always labelled **Demo data**. |
| Health Connect | Android | `react-native-health-connect`. Reads HeartRate, RestingHeartRate, HeartRateVariabilityRmssd, SleepSession. |
| Apple Health | iPhone | `@kingstinct/react-native-healthkit`. Reads heart rate, resting heart rate, HRV (SDNN), sleep analysis. |

**Stress** is shown only as calm / moderate / high. It compares the average HRV of the last 6 hours with the person's
own baseline (median of daily averages over the previous 14 days, at least 4 days needed): 90% or more of usual → calm,
75–90% → moderate, below 75% → high. RMSSD and SDNN are never mixed. It is labelled as a wellbeing hint, not a medical reading.

The real adapters need native code, so they don't work in Expo Go. In Expo Go and on the web they report
"not available" and the app keeps using demo data. To turn them on in a development build:

```bash
npx expo install react-native-health-connect expo-health-connect expo-build-properties
npx expo install @kingstinct/react-native-healthkit react-native-nitro-modules
```

Then add the config plugins to `app.json` (`expo-health-connect`, with Android `minSdkVersion` 26 through
`expo-build-properties`, and `@kingstinct/react-native-healthkit` with a `NSHealthShareUsageDescription`), and build with
`npx expo run:android` / `npx expo run:ios` or `eas build --profile development`. Then open *Settings → Companion band*
and pick Health Connect or Apple Health. Check each library's README for the exact plugin options for your SDK version.

## AI companion (Phase 6, optional)

A gentle chat to "talk it through". It is **off by default**, and it is hidden completely unless the app was built with
a companion server address.

### How it protects people

- **Opt-in.** The first visit explains, in plain words, that it is an AI (not a counsellor or doctor), exactly what is
  sent, that nothing is saved, and what happens with self-harm messages. Nothing is sent until "Turn on and start".
- **No key in the app.** The app only knows the server's address. The AI provider's key lives on the server
  (`ANTHROPIC_API_KEY`).
- **Only what you type is sent:** the recent messages of this chat and the app language. Never your name, notes, voice
  notes, band data or any id. An optional **Share my check-in summary** (off by default) adds a few numbers from the last
  7 days: average mood, stress, typical sleep, today's mood and stress.
- **Nothing is kept.** The chat lives in memory: it clears when the app closes, on **Clear chat**, when the companion is
  turned off and on "Delete all my data". The server stores nothing and logs only status codes and timings.
- **Crisis first.** Each message goes through the same on-device check as journal notes (English, Hindi, Hinglish).
  If it mentions self-harm or suicide it is **not sent**: a card with Tele-MANAS 14416, 112 and "More ways to get help"
  appears instead. The server checks again and never passes such a message to the AI. The AI's guidance also tells it
  to put safety first and give 14416 and 112.
- **Calm failures.** Offline, busy, too many messages: a short message and "Try again". If the AI can't answer, a fixed,
  reviewed reply points to Tele-MANAS.

### Try it without an AI key (preview mode)

Preview mode gives canned replies, so you can see the whole flow for free:

```bash
cd server
npm install
npm run demo
```

Then, in another terminal at the project root, start the app with the server's address:

```bash
EXPO_PUBLIC_COMPANION_URL=http://localhost:8787 npx expo start --web
```

(On Windows PowerShell: `$env:EXPO_PUBLIC_COMPANION_URL="http://localhost:8787"; npx expo start --web`.) For Expo Go on a
phone, use your computer's Wi-Fi address instead of `localhost`, e.g. `http://192.168.1.5:8787`. Plain `http` is only
accepted in development builds; release builds need `https`.

### Run it for real

1. Get an API key from the Claude Console (console.anthropic.com → API keys). Keep it secret: it goes only on the server.
2. Deploy `server/` to any Node 22.18+ host, or as a container: `docker build -f server/Dockerfile .` (built from the
   repository root, because the server reuses the app's safety check and prompt). On Render or Railway: create a web
   service from the repository with the Dockerfile path `server/Dockerfile`.
3. Set the server's variables (see `server/.env.example`):
   - `ANTHROPIC_API_KEY`: required.
   - `ALLOWED_ORIGINS`: your web app's address, e.g. `https://mannsaathi.expo.app` (blocks other websites).
   - Optional: `COMPANION_MODEL` (default `claude-opus-5-5`), `COMPANION_EFFORT` (default `low`, quick replies),
     `RATE_PER_CLIENT` / `RATE_WINDOW_MINUTES` (default 30 messages per 15 minutes), `DAILY_LIMIT` (default 2000 a day,
     a cost ceiling), `TRUST_PROXY=1` behind a load balancer.
4. Build the app with the address: put `EXPO_PUBLIC_COMPANION_URL=https://your-server` in `.env.local` (see
   `.env.example`), then build the APK (`eas build …`) or the web app (`npm run build:web`). For EAS builds you can
   instead add it under `env` in the profile in `eas.json`.

Notes:

- The model is asked to reply briefly, warmly, in the person's language (English, Hindi or Hinglish), never to diagnose
  or advise on medicines, and to suggest the app's own tools (breathing, sounds) when they fit. If the model declines a
  request for safety reasons, the server lets the API retry on a fallback model; if that also declines, the app shows
  the fixed reply.
- The server checks every request (size, shape, number of messages) and drops unknown fields.
- `GET /health` returns `{ "ok": true }` for uptime checks.
- Costs depend on use; `DAILY_LIMIT` caps the number of AI calls per day.
