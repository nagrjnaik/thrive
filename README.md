# Thrive

An offline-first personal habits, focus, workout, sleep, and finance tracker built with **Expo (SDK 58)**, **React Native (0.88)**, **Expo Router**, and **TypeScript**.

Designed around a calm, high-contrast frosted UI (Light & Dark modes with 5 accent presets), hardware haptic feedback, synthesized chime audio, and behavioral-science tools for long-term consistency.

---

## Features

- **Today (`src/app/index.tsx`)**
  - **Concentric 3-Ring Flow Gauge** tracking *Habits*, *Move & Focus*, and *Weekly Quota* (`0–100` daily flow score).
  - **Weekly Quota Streak** (default `5` active days/week, configurable `1–7` in **More**) plus a **Grace Shield Bank** (earning a shield on `6+` active days protects a near-miss week).
  - **Daily Check-In Ritual** (`Energized`, `Focused`, `Calm`, `Low` mood chips + `#1` priority intention + evening reflection).
  - **Habits, Avoid & To-Do** with sliding segmented controls, inline countdown timers, a **2-minute tiny-start** option, counters, optional trigger **cues**, and **90-second Urge Surf** breathing timer.
  - **Insights & Activity Calendar** with `7 Days` / `30 Days` / `This Year` period comparisons and a 7-column activity heatmap.
- **Train (`src/app/workout.tsx`)**
  - Custom saved workout session builder & editor (no hardcoded default templates).
  - Active set/rep/weight logger (`kg` / `lb`), set types (`W`/`N`/`F`/`D`), estimated `1RM`, personal records, and auto rest timer.
  - Daily steps & body weight strip with optional **Android Health Connect** sync.
- **Focus (`src/app/study.tsx`)**
  - Circular countdown focus timer (`15m`, `25m`, `45m`, `60m`), subject/category logging, daily goal tracker, and session history.
- **Sleep (`src/app/sleep.tsx`)**
  - 7-night visual chart vs target hours, duration stepper, quality rating (`1–5`), notes, and history.
- **Spend (`src/app/expenses.tsx`)**
  - Monthly income dashboard with 1st-of-month reminder banner.
  - Custom weekly spending allowance with remaining amount, `% left`, days to reset, and quick-deduct buttons.
  - Tagged recurring bills with 1-tap `Pay`, investments/savings tracking, currency toggle (`₹ / $ / € / £`), and **Yearly Spend Report**.
- **More (`src/app/settings.tsx`)**
  - Light/Dark mode, compact **Theme color** dropdown (`Azure`, `Mint`, `Indigo`, `Amber`, `Coral`), haptics & sound toggles with live test button.
  - Goal steppers, **Google Drive Sync** (`.json` export/import + optional native Google Sign-In), **Health Connect** sync, and reversible reset.

---

## Tech Stack

- [Expo](https://expo.dev) SDK 58 (`~58.1.5`) & Expo Router (`~58.1.2`)
- React Native `0.88.2` & React `19.3.0`
- TypeScript `~6.0.3` (strict mode)
- `AsyncStorage` (100% offline-first persistence)
- `react-native-svg`, `expo-linear-gradient`, `expo-blur`, `expo-haptics`, `expo-audio`, `lucide-react-native`
- Optional native integrations (APK / dev build): `react-native-health-connect`, `@react-native-google-signin/google-signin`

---

## Getting Started

### Prerequisites

- **Node.js** 20+ (22 recommended)
- **npm** 10+
- **Android device** with Expo Go (for quick JS testing) or an **Expo account** (for building a standalone Android APK via EAS)

### Install & Run (Expo Go)

```bash
git clone https://github.com/nagrjnaik/thrive.git
cd thrive
npm install
npx expo start
```

Scan the QR code with **Expo Go** on Android or press `a` for an Android emulator.

> **Note:** Native **Android Health Connect** and **1-tap Google Sign-In** are automatically disabled inside Expo Go without crashing. Build a standalone APK / development build to enable them.

---

## Building an Android APK (EAS Build)

This repo includes an [eas.json](./eas.json) configured with a `preview` profile that outputs an installable `.apk`.

1. Update the app identifier & EAS project ID in [app.json](./app.json) to your own:
   - `expo.android.package` (e.g. `com.yourname.thrive`)
   - Remove or replace `expo.extra.eas.projectId` (run `npx eas init` to generate yours)
2. Install/login to EAS CLI and start a cloud build:

```bash
npx eas-cli login
npx eas-cli build --platform android --profile preview
```

3. Download and install the generated `.apk` from the EAS build link.

### Optional: Enable Health Connect (Android)

1. Install **Health Connect** (built into Android 14+, or from Google Play on Android 9–13).
2. Enable **Google Fit → Settings → Sync Fit with Health Connect** (or connect your wearable app).
3. Open **Thrive → Train** (sync icon) or **More → Android Health Connect** and grant read permissions (`Steps`, `Active Calories`, `Sleep`, `Weight`, `Heart Rate`).

### Optional: Enable Direct Google Drive Sync (APK)

File-based `.json` backup/restore (**Save .json** / **Restore file**) works out of the box with zero setup.

To enable 1-tap automatic sync to Google Drive (`drive.file` scope only):

1. Create a project in **Google Cloud Console** and enable the **Google Drive API**.
2. Configure the **OAuth consent screen** (add your email as a test user while in Testing mode).
3. Create an **Android OAuth Client ID** using your `android.package` and your keystore's SHA-1 fingerprint (`npx eas-cli credentials -p android`).
4. Create a **Web OAuth Client ID** in the same project.
5. Open **Thrive → More → Google Drive Sync**, paste the **Web Client ID**, and tap **Sign in with Google**.

---

## Scripts & Verification

```bash
# Type check
npx tsc --noEmit

# Export Android bundle locally (sanity check)
npx expo export --platform android --output-dir .expo-check
```

### Unit Tests

Pure logic tests live in `tests/` (`core`, `habitQuota`, `insights`, `psychology`) and run with Node's built-in test runner (`node --test`) after compiling the pure helper modules with TypeScript.

---

## Project Structure

```text
src/
  app/            # Expo Router tab screens (Today, Train, Focus, Sleep, Spend, More)
  components/     # UI cards, modals, dialogs, charts, error boundary
    glass/        # Reusable frosted backdrop, card, ring & segmented primitives
  services/       # Audio chimes, hardware haptics, Health Connect, Google Drive sync/client
  store/          # React Context + debounced AsyncStorage persistence
  theme/          # Palettes, typography & pure helpers (finance, quota, insights, psychology)
  types/          # Domain TypeScript types
assets/
  images/         # Vector app icons & splash icon
  sounds/         # Locally synthesized 44.1kHz UI chime .wav files
tests/            # Node test suites for core engines
```

---

## Privacy & Security

- **Local-first by default:** All user data is stored on-device (`AsyncStorage`). There is no backend server, analytics SDK, or tracking.
- **No secrets committed:** No API keys, OAuth client secrets, or keystores are included in this repository.
- **Android backup disabled (`allowBackup: false`):** Prevents unencrypted automatic OS backup of local financial/health data; users control backups explicitly via Drive Sync or `.json` export.
- **Hardened backup import:** Imported `.json` backups are validated for schema/bounds and recursively stripped of prototype-pollution keys (`__proto__`, `constructor`, `prototype`).
- **Ephemeral manual tokens:** Manual OAuth tokens (under *Advanced*) are kept in memory only for the current session and never persisted to disk.
- **Minimal Drive scope:** Uses only `https://www.googleapis.com/auth/drive.file` (access only to the backup file Thrive creates).

---

## License

MIT — see [LICENSE](./LICENSE).
