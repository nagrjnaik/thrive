# Thrive

An offline-first personal habits, focus, workout, sleep, and finance tracker built with **Expo (SDK 58)**, **React Native (0.88)**, **Expo Router**, and **TypeScript**.

Designed around a calm, solid-surface frosted UI (**Light** & **Dark** modes, **OLED true black** option, and 5 accent presets), a centered floating pill dock, hardware haptic feedback, synthesized chime audio, and **5-day-per-week streak system**.

---

## Download Android APK

Get the ready-to-install Android build directly from GitHub Releases (no build setup required):

- **[Download `thrive.apk` (Latest Release — v1.0.0, 109.5 MB)](https://github.com/nagrjnaik/thrive/releases/latest/download/thrive.apk)**
- [View all releases & release notes](https://github.com/nagrjnaik/thrive/releases)

**Install on Android:**
1. Tap the download link above on your phone.
2. Open the downloaded `thrive.apk` file and allow *Install unknown apps* if prompted.
3. Optional: install/update **Health Connect** and enable Google Fit sync to pull steps, sleep, and weight directly into Thrive.

---

## Features

- **Today (`src/app/index.tsx`)**
  - **Editorial Streak Crest** featuring an evolving 6-stage vector flame emblem (`Spark` → `Ember` → `Steady` → `Bright` → `Blaze` → `Beacon`), bold weekly streak count, saved **highest streak**, **Grace Shield** count, and an honest Mon–Sun weekly quota strip (`5` active days/week with `2` free rest days by default, configurable `1–7` in **More**). Missing a full week resets the current streak to `Spark` while keeping your highest record.
  - **Daily Check-In Ritual** (`Energized`, `Focused`, `Calm`, `Low` mood chips, `#1` priority intention, and evening reflection).
  - **Habits, Avoid & To-Do** with sliding segmented controls, inline countdown timers, a **2-minute quick win** starter, counters, optional trigger **cues**, and a **90-second Urge Surf** breathing timer.
  - **One-Off To-Dos** with `Today` / `Tomorrow` / `+7d` due-date chips, priority & life-area tags, `OVERDUE` indicator, tap-to-edit, and confirm-protected `Clear done`.
  - **Insights & Activity Calendar** with `7 Days` / `30 Days` / `This Year` comparisons and a 7-column activity heatmap.
- **Train (`src/app/workout.tsx`)**
  - Custom saved workout session builder & editor (zero hardcoded default templates).
  - Active set/rep/weight logger (`kg` / `lb`) with safe decimal entry, set types (`W`/`N`/`F`/`D`), estimated `1RM`, personal records, and a **wall-clock rest timer** (`−15s` / `+30s` / `Skip`) that stays accurate when locking the screen.
  - Daily steps & body weight card with quick `+500` / `+1,000` / `+2,500` step presets and optional **Android Health Connect** sync.
- **Focus (`src/app/study.tsx`)**
  - Circular countdown timer (`15m`, `25m`, `45m`, `60m`) with live subject/category editing (never resets mid-session), partial elapsed-minute logging when stopped early, daily goal tracker, and session history.
- **Sleep (`src/app/sleep.tsx`)**
  - 7-night visual chart vs your configured target hours, duration stepper, dynamic `TARGET MET` indicator, quality rating (`1–5`), notes, and history.
- **Spend (`src/app/expenses.tsx`)**
  - **Weekly-first** tab layout (`Weekly | Month | Bills | Wealth`).
  - **Weekly Allowance** with remaining amount, `% left`, `safe / day`, **Fast-Pace** warning, **No-Spend Days** counter, optional **weekly budget rollover** toggle, and quick-deduct buttons.
  - **Monthly Income** dashboard with 1st-of-month reminder banner, stacked allocation bar, and category filter chips.
  - **Entries & Payment Methods:** Tap any entry to edit, optional `UPI` / `Card` / `Cash` / `Bank` chips, and custom bill tags.
  - **Recurring Bills** with 1-tap `Pay` and 1-tap undo directly on paid bills, plus **Savings Goals** with quick `+500` / `+1,000` / `+2,500` and custom `+ Add` / `− Take` controls.
  - Currency toggle (`₹ / $ / € / £`) and **Yearly Spend Report**.
- **More (`src/app/settings.tsx`)**
  - **Light / Dark** mode, **OLED true black** toggle, compact **Theme color** dropdown (`Azure`, `Mint`, `Indigo`, `Amber`, `Coral`), haptics & sound toggles with live test button.
  - Goal steppers, **Google Drive Sync** (`.json` backup/restore + optional native Google Sign-In), **Health Connect** status/sync with diagnostics, reversible reset, and **About** section (**Developed by Nagraj Naik**).

---

## Tech Stack

- [Expo](https://expo.dev) SDK 58 (`~58.1.5`) & Expo Router (`~58.1.2`)
- React Native `0.88.2` & React `19.3.0`
- TypeScript `~6.0.3` (React Compiler enabled)
- `AsyncStorage` (100% offline-first persistence)
- Typography: `Space Grotesk`, `Inter`, and `JetBrains Mono`
- `react-native-svg`, `expo-linear-gradient`, `expo-blur`, `expo-haptics`, `expo-audio`, `lucide-react-native`
- Optional native integrations (APK / dev build): `react-native-health-connect@5.2.0`, `@react-native-google-signin/google-signin@17.0.0`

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

> **Note:** Native **Android Health Connect** and **1-tap Google Sign-In** are safely guarded inside Expo Go without crashing. Build a standalone APK / development build to enable them.

---

## Building an Android APK (EAS Build)

This repo includes an [eas.json](./eas.json) configured with a `preview` profile that outputs an installable `.apk` (with `softwareKeyboardLayoutMode: "resize"` and live keyboard-height handling across modals and tabs).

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

File-based `.json` backup/restore (**Save .json** / **Restore file** inside **Google Drive Sync**) works out of the box with zero setup.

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

# Lockfile integrity check (recommended before EAS builds)
npm ci --dry-run

# Export Android bundle locally (sanity check)
npx expo export --platform android --output-dir .expo-check
```

### Unit & Security Tests

Pure logic tests live in `tests/` (`core.test.mjs`, `habitQuota.test.mjs`, `insights.test.mjs`, `psychology.test.mjs`, `security.test.mjs` — `33` passing tests) and run with Node's built-in test runner (`node --test`) after compiling the pure helper modules with TypeScript.

---

## Project Structure

```text
src/
  app/            # Expo Router tab screens (Today, Train, Focus, Sleep, Spend, More)
  components/     # UI cards, modals, dialogs, charts, StreakEmblem, error boundary
    glass/        # Reusable frosted backdrop, card, segmented & celebration primitives
  hooks/          # useKeyboardHeight & sanitizeDecimalInput helpers
  services/       # Audio chimes, hardware haptics, Health Connect, Google Drive sync/client
  store/          # React Context + debounced AsyncStorage persistence
  theme/          # Palettes (Light/Dark/OLED), typography & pure domain helpers
  types/          # Domain TypeScript types
assets/
  images/         # Vector app icons & splash icon
  sounds/         # Locally synthesized 44.1kHz UI chime .wav files
tests/            # Node test suites for core engines & backup security
```

---

## Privacy & Security

- **Local-first by default:** All user data is stored on-device (`AsyncStorage`). There is no backend server, analytics SDK, or tracking.
- **No secrets committed:** No API keys, OAuth client secrets, or keystores are included in this repository.
- **Android backup disabled (`allowBackup: false`):** Prevents unencrypted automatic OS backup of local financial/health data; users control backups explicitly via Drive Sync or `.json` file backup.
- **Hardened backup import:** Imported `.json` backups are validated for schema/bounds (including `savingsGoals`), recursively stripped of prototype-pollution keys (`__proto__`, `constructor`, `prototype`), and stay tolerant of older backups.
- **Ephemeral manual tokens:** Manual OAuth tokens (under *Advanced*) are kept in memory only for the current session and never persisted to disk.
- **Minimal Drive scope:** Uses only `https://www.googleapis.com/auth/drive.file` (access only to the backup file Thrive creates).

---

## Author & License

Developed by **Nagraj Naik**.

MIT — see [LICENSE](./LICENSE).
