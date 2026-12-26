import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform, Share, TurboModuleRegistry } from 'react-native';

import {
  GOOGLE_DRIVE_BACKUP_FILENAME,
  GOOGLE_DRIVE_SCOPE,
  validateBackupState,
} from '@/services/googleDriveSync';
import type { PlayerState } from '@/types/system';

type GoogleSignInModule = typeof import('@react-native-google-signin/google-signin');

function isRunningInExpoGo(): boolean {
  try {
    return (
      Constants?.executionEnvironment === ExecutionEnvironment?.StoreClient ||
      Constants?.appOwnership === 'expo'
    );
  } catch {
    return true;
  }
}

function hasNativeGoogleSignInModule(): boolean {
  if (Platform.OS === 'web' || isRunningInExpoGo()) return false;
  try {
    // `.get()` safely returns null instead of throwing a TurboModule invariant error.
    return TurboModuleRegistry.get('RNGoogleSignin') != null;
  } catch {
    return false;
  }
}

function loadGoogleSignIn(): GoogleSignInModule | null {
  if (!hasNativeGoogleSignInModule()) {
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-google-signin/google-signin') as GoogleSignInModule;
    if (mod && mod.GoogleSignin && typeof mod.GoogleSignin.signIn === 'function') {
      return mod;
    }
    return null;
  } catch {
    return null;
  }
}

export function isNativeGoogleSignInAvailable(): boolean {
  return hasNativeGoogleSignInModule();
}

export function isExpoGoRuntime(): boolean {
  return isRunningInExpoGo();
}

export type GoogleSignInDriveResult =
  | {
      ok: true;
      accessToken: string;
      email?: string;
    }
  | {
      ok: false;
      canceled?: boolean;
      message: string;
    };

function formatGoogleSignInError(error: unknown): GoogleSignInDriveResult {
  const errObj = error as { code?: string | number; message?: string } | null;
  const code = String(errObj?.code ?? '');
  const msg = errObj?.message ?? 'Google Sign-In failed.';

  if (code === 'SIGN_IN_CANCELLED' || code === '12501') {
    return { ok: false, canceled: true, message: 'Sign-in cancelled.' };
  }
  if (code === 'DEVELOPER_ERROR' || code === '10' || msg.includes('DEVELOPER_ERROR')) {
    return {
      ok: false,
      message:
        'Google OAuth configuration mismatch (DEVELOPER_ERROR). Verify your Android OAuth Client ID uses package "com.solotracker.app" with this APK\'s SHA-1 fingerprint, and that you pasted the Web Client ID below.',
    };
  }
  if (code === 'PLAY_SERVICES_NOT_AVAILABLE') {
    return {
      ok: false,
      message: 'Google Play Services is unavailable or needs an update on this device.',
    };
  }
  return { ok: false, message: msg };
}

export async function signInForGoogleDrive(
  webClientId: string,
): Promise<GoogleSignInDriveResult> {
  const trimmedClientId = webClientId.trim();
  if (!trimmedClientId) {
    return {
      ok: false,
      message: 'Enter your Google Cloud Web Client ID first (ends with .apps.googleusercontent.com).',
    };
  }

  const gsi = loadGoogleSignIn();
  if (!gsi) {
    return {
      ok: false,
      message: isRunningInExpoGo()
        ? 'Native Google Sign-In cannot run in Expo Go. Use "Save .json" / "Restore file" here, or install the Thrive Android APK.'
        : 'Google Sign-In native module is not available in this build. Install the latest Thrive APK (v4+).',
    };
  }

  try {
    const { GoogleSignin } = gsi;
    GoogleSignin.configure({
      webClientId: trimmedClientId,
      scopes: [GOOGLE_DRIVE_SCOPE],
      offlineAccess: false,
    });

    if (Platform.OS === 'android') {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    }

    const res = await GoogleSignin.signIn();
    if (res.type === 'cancelled') {
      return { ok: false, canceled: true, message: 'Sign-in cancelled.' };
    }

    const grantedScopes = res.data?.scopes ?? [];
    if (!grantedScopes.includes(GOOGLE_DRIVE_SCOPE)) {
      const scopeRes = await GoogleSignin.addScopes({
        scopes: [GOOGLE_DRIVE_SCOPE],
      });
      if (!scopeRes || scopeRes.type === 'cancelled') {
        return {
          ok: false,
          canceled: true,
          message: 'Google Drive permission is required to save and restore backups.',
        };
      }
    }

    const tokens = await GoogleSignin.getTokens();
    if (!tokens?.accessToken) {
      return {
        ok: false,
        message: 'Signed in, but could not obtain a Google Drive access token.',
      };
    }

    return {
      ok: true,
      accessToken: tokens.accessToken,
      email: res.data?.user?.email,
    };
  } catch (error) {
    return formatGoogleSignInError(error);
  }
}

export async function getFreshDriveAccessToken(
  webClientId: string,
): Promise<GoogleSignInDriveResult> {
  const trimmedClientId = webClientId.trim();
  const gsi = loadGoogleSignIn();
  if (!gsi || !trimmedClientId) {
    return {
      ok: false,
      message: 'Please sign in with Google again.',
    };
  }

  try {
    const { GoogleSignin } = gsi;
    GoogleSignin.configure({
      webClientId: trimmedClientId,
      scopes: [GOOGLE_DRIVE_SCOPE],
      offlineAccess: false,
    });

    let email: string | undefined = GoogleSignin.getCurrentUser()?.user?.email;
    if (!GoogleSignin.hasPreviousSignIn()) {
      const silent = await GoogleSignin.signInSilently();
      if (silent.type !== 'success') {
        return { ok: false, message: 'Please sign in with Google to continue.' };
      }
      email = silent.data?.user?.email;
    }

    const tokens = await GoogleSignin.getTokens();
    if (!tokens?.accessToken) {
      return { ok: false, message: 'Session expired. Please sign in with Google again.' };
    }

    return {
      ok: true,
      accessToken: tokens.accessToken,
      email,
    };
  } catch (error) {
    return formatGoogleSignInError(error);
  }
}

export async function signOutGoogleDrive(): Promise<void> {
  const gsi = loadGoogleSignIn();
  if (!gsi) return;
  try {
    await gsi.GoogleSignin.signOut();
  } catch {
    // ignore sign-out errors
  }
}

/**
 * Exports a real thrive-backup.json file using lazy-loaded expo-file-system + expo-sharing
 * so the module never fails to load on older native runtimes or Expo Go.
 */
export async function exportBackupFileToShareSheet(state: PlayerState): Promise<void> {
  const json = JSON.stringify(state, null, 2);

  if (Platform.OS !== 'web') {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Sharing = require('expo-sharing') as typeof import('expo-sharing');
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const FileSystem = require('expo-file-system') as typeof import('expo-file-system');
      const canShareFile = await Sharing.isAvailableAsync().catch(() => false);
      if (canShareFile && FileSystem.File && FileSystem.Paths) {
        const file = new FileSystem.File(FileSystem.Paths.cache, GOOGLE_DRIVE_BACKUP_FILENAME);
        file.create({ overwrite: true, intermediates: true });
        file.write(json);
        await Sharing.shareAsync(file.uri, {
          mimeType: 'application/json',
          dialogTitle: 'Save Thrive backup',
          UTI: 'public.json',
        });
        return;
      }
    } catch {
      // Fall back cleanly to standard text Share sheet below.
    }
  }

  await Share.share({
    title: GOOGLE_DRIVE_BACKUP_FILENAME,
    message: json,
  });
}

export type PickBackupResult =
  | {
      ok: true;
      state: PlayerState;
      fileName: string;
    }
  | {
      ok: false;
      canceled?: boolean;
      message: string;
    };

/**
 * Opens the system file picker (Google Drive, Files, Downloads) to restore a backup .json file.
 * Lazy-loads expo-document-picker & expo-file-system so Settings always mounts safely.
 */
export async function pickAndParseBackupFile(): Promise<PickBackupResult> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const DocumentPicker = require('expo-document-picker') as typeof import('expo-document-picker');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const FileSystem = require('expo-file-system') as typeof import('expo-file-system');

    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/json', 'text/plain', '*/*'],
      copyToCacheDirectory: true,
      multiple: false,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return { ok: false, canceled: true, message: 'No file selected.' };
    }

    const asset = result.assets[0];
    const pickedFile = new FileSystem.File(asset.uri);
    const content = await pickedFile.text();

    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      return {
        ok: false,
        message: 'The selected file is not valid JSON. Choose your thrive-backup.json file.',
      };
    }

    const valid = validateBackupState(parsed);
    if (!valid) {
      return {
        ok: false,
        message: 'This JSON file does not look like a Thrive backup.',
      };
    }

    return {
      ok: true,
      state: valid,
      fileName: asset.name || GOOGLE_DRIVE_BACKUP_FILENAME,
    };
  } catch (error) {
    const msg =
      error instanceof Error
        ? error.message
        : 'File picker is unavailable on this runtime. Use Advanced → Paste JSON instead.';
    return { ok: false, message: msg };
  }
}
