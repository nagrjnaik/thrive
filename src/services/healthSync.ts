import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform, TurboModuleRegistry } from 'react-native';

import { getLocalDateKey } from '@/theme/systemTheme';

export interface HealthSyncStatus {
  platform: string;
  isExpoGo: boolean;
  canUseNativeHealthConnect: boolean;
  providerName: string;
  headline: string;
  detail: string;
}

export interface SyncedMetricsSnapshot {
  steps: number;
  activeCalories: number;
  weightKg?: number;
  sleepHours?: number;
  heartRateAvg?: number;
  source: 'health_connect' | 'manual';
}

export type HealthSyncResult =
  | {
      ok: true;
      snapshot: SyncedMetricsSnapshot;
      syncedFields: string[];
    }
  | {
      ok: false;
      reason: 'unsupported' | 'expo_go' | 'unavailable' | 'update_required' | 'permission_denied' | 'error';
      message: string;
    };

type HealthConnectModule = typeof import('react-native-health-connect');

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

interface HealthConnectLoadResult {
  mod: HealthConnectModule | null;
  detail?: string;
}

function loadHealthConnectWithReason(): HealthConnectLoadResult {
  if (Platform.OS !== 'android' || isRunningInExpoGo()) {
    return { mod: null };
  }
  try {
    // `.get()` safely returns null instead of throwing a TurboModule invariant error.
    if (TurboModuleRegistry.get('HealthConnect') == null) {
      return {
        mod: null,
        detail: 'TurboModule "HealthConnect" is not registered in this APK.',
      };
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-health-connect') as HealthConnectModule;
    if (mod && typeof mod.initialize === 'function' && typeof mod.getSdkStatus === 'function') {
      return { mod };
    }
    return {
      mod: null,
      detail: 'react-native-health-connect loaded without expected API methods.',
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    return {
      mod: null,
      detail: `Health Connect load error: ${reason.slice(0, 140)}`,
    };
  }
}

function loadHealthConnect(): HealthConnectModule | null {
  return loadHealthConnectWithReason().mod;
}

const REQUIRED_READ_PERMISSIONS = [
  { accessType: 'read', recordType: 'Steps' },
  { accessType: 'read', recordType: 'ActiveCaloriesBurned' },
  { accessType: 'read', recordType: 'SleepSession' },
  { accessType: 'read', recordType: 'Weight' },
  { accessType: 'read', recordType: 'HeartRate' },
] as const;

/**
 * Google Fit's legacy REST API & SDK were deprecated in favor of Android Health Connect.
 * Google Fit syncs steps, workouts, sleep, and weight into Health Connect on-device.
 * Native Health Connect requires a standalone EAS APK / Dev Client (not Expo Go).
 */
export function getHealthSyncStatus(): HealthSyncStatus {
  const isExpoGo = isRunningInExpoGo();

  if (Platform.OS === 'android') {
    if (isExpoGo) {
      return {
        platform: 'android',
        isExpoGo: true,
        canUseNativeHealthConnect: false,
        providerName: 'Health Connect (Google Fit bridge)',
        headline: 'Install the APK to enable sync',
        detail:
          'Android Health Connect cannot run inside Expo Go. Install the Thrive Android APK and ensure Google Fit writes to Health Connect in Settings.',
      };
    }

    const loaded = loadHealthConnectWithReason();
    if (!loaded.mod) {
      return {
        platform: 'android',
        isExpoGo: false,
        canUseNativeHealthConnect: false,
        providerName: 'Android Health Connect',
        headline: 'Rebuild required for Health Connect',
        detail: loaded.detail
          ? `${loaded.detail} Install the latest Thrive APK (v5+).`
          : 'This build does not contain the Health Connect native module yet. Install the latest Thrive APK (v5+) to sync directly.',
      };
    }

    return {
      platform: 'android',
      isExpoGo: false,
      canUseNativeHealthConnect: true,
      providerName: 'Android Health Connect',
      headline: 'Tap to sync steps, sleep & weight',
      detail:
        'Reads Steps, Active Calories, Sleep, Heart Rate & Weight shared by Google Fit or your watch via Health Connect.',
    };
  }

  return {
    platform: Platform.OS,
    isExpoGo,
    canUseNativeHealthConnect: false,
    providerName: Platform.OS === 'ios' ? 'Apple Health' : 'Manual Sync',
    headline: 'Manual tracking active',
    detail:
      'Log Steps, Active Calories, and Body Weight directly inside Thrive while on this platform.',
  };
}

export function estimateCaloriesFromSteps(steps: number): number {
  return Math.max(0, Math.round(steps * 0.04));
}

function getLocalDayBounds(dateKey: string): {
  startIso: string;
  endIso: string;
  sleepStartIso: string;
  weightStartIso: string;
} {
  const [y, m, d] = dateKey.split('-').map((n) => Number(n));
  const start = new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
  const endOfDay = new Date(y, (m || 1) - 1, d || 1, 23, 59, 59, 999);
  const now = new Date();
  const end = dateKey === getLocalDateKey(now) && now < endOfDay ? now : endOfDay;
  // Look back to 18:00 the previous evening to capture overnight sleep ending today.
  const sleepStart = new Date(y, (m || 1) - 1, (d || 1) - 1, 18, 0, 0, 0);
  // Look back 30 days for the latest body weight measurement.
  const weightStart = new Date(y, (m || 1) - 1, (d || 1) - 30, 0, 0, 0, 0);

  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
    sleepStartIso: sleepStart.toISOString(),
    weightStartIso: weightStart.toISOString(),
  };
}

export function openHealthConnectSettingsScreen(): boolean {
  const hc = loadHealthConnect();
  if (!hc || typeof hc.openHealthConnectSettings !== 'function') {
    return false;
  }
  try {
    hc.openHealthConnectSettings();
    return true;
  } catch {
    return false;
  }
}

export async function syncHealthConnectToday(
  dateKey: string = getLocalDateKey(),
): Promise<HealthSyncResult> {
  if (Platform.OS !== 'android') {
    return {
      ok: false,
      reason: 'unsupported',
      message: 'Health Connect is only available on Android devices.',
    };
  }

  if (isRunningInExpoGo()) {
    return {
      ok: false,
      reason: 'expo_go',
      message:
        'Expo Go does not include Health Connect. Install the Thrive Android APK (build v3+) on your phone to sync automatically.',
    };
  }

  const loaded = loadHealthConnectWithReason();
  const hc = loaded.mod;
  if (!hc) {
    return {
      ok: false,
      reason: 'unavailable',
      message: loaded.detail
        ? `${loaded.detail} Install the updated Thrive APK (v5+).`
        : 'The Health Connect native module is missing from this build. Please install the updated Thrive APK (v5+).',
    };
  }

  try {
    const status = await hc.getSdkStatus();
    if (status === hc.SdkAvailabilityStatus.SDK_UNAVAILABLE) {
      return {
        ok: false,
        reason: 'unavailable',
        message:
          'Health Connect is not installed or supported on this device. Install "Health Connect" from the Play Store and try again.',
      };
    }
    if (status === hc.SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) {
      return {
        ok: false,
        reason: 'update_required',
        message:
          'Please update Health Connect in the Google Play Store, then tap Sync again.',
      };
    }

    const initialized = await hc.initialize();
    if (!initialized) {
      return {
        ok: false,
        reason: 'unavailable',
        message: 'Could not initialize Health Connect. Open Health Connect settings and retry.',
      };
    }

    let granted: Array<{ accessType: string; recordType: string }> = await hc
      .getGrantedPermissions()
      .catch(() => []);
    const grantedTypes = new Set(
      granted
        .filter((p) => p.accessType === 'read')
        .map((p) => p.recordType),
    );
    const missing = REQUIRED_READ_PERMISSIONS.filter(
      (p) => !grantedTypes.has(p.recordType),
    );

    if (missing.length > 0) {
      granted = await hc.requestPermission([...REQUIRED_READ_PERMISSIONS]);
    }

    const finalGranted = new Set(
      granted
        .filter((p) => p.accessType === 'read')
        .map((p) => p.recordType),
    );

    if (finalGranted.size === 0) {
      return {
        ok: false,
        reason: 'permission_denied',
        message:
          'No Health Connect permissions were granted. Allow read access for Thrive (and confirm Google Fit syncs to Health Connect).',
      };
    }

    const { startIso, endIso, sleepStartIso, weightStartIso } = getLocalDayBounds(dateKey);
    const dayRange = {
      operator: 'between' as const,
      startTime: startIso,
      endTime: endIso,
    };

    let steps = 0;
    let activeCalories = 0;
    let heartRateAvg: number | undefined;
    let weightKg: number | undefined;
    let sleepHours: number | undefined;
    const syncedFields: string[] = [];

    if (finalGranted.has('Steps')) {
      try {
        const res = await hc.aggregateRecord({
          recordType: 'Steps',
          timeRangeFilter: dayRange,
        });
        if (typeof res.COUNT_TOTAL === 'number' && Number.isFinite(res.COUNT_TOTAL)) {
          steps = Math.max(0, Math.round(res.COUNT_TOTAL));
          syncedFields.push('steps');
        }
      } catch {
        // Fallback to raw step records if aggregation fails
        try {
          const raw = await hc.readRecords('Steps', { timeRangeFilter: dayRange });
          steps = raw.records.reduce((acc, r) => acc + (r.count || 0), 0);
          syncedFields.push('steps');
        } catch {
          // ignore single metric failure
        }
      }
    }

    if (finalGranted.has('ActiveCaloriesBurned')) {
      try {
        const res = await hc.aggregateRecord({
          recordType: 'ActiveCaloriesBurned',
          timeRangeFilter: dayRange,
        });
        const kcal = res.ACTIVE_CALORIES_TOTAL?.inKilocalories;
        if (typeof kcal === 'number' && Number.isFinite(kcal)) {
          activeCalories = Math.max(0, Math.round(kcal));
          syncedFields.push('calories');
        }
      } catch {
        // fallback below
      }
    }

    if (activeCalories === 0 && steps > 0) {
      activeCalories = estimateCaloriesFromSteps(steps);
    }

    if (finalGranted.has('HeartRate')) {
      try {
        const res = await hc.aggregateRecord({
          recordType: 'HeartRate',
          timeRangeFilter: dayRange,
        });
        if (typeof res.BPM_AVG === 'number' && res.BPM_AVG > 0) {
          heartRateAvg = Math.round(res.BPM_AVG);
          syncedFields.push('heart rate');
        }
      } catch {
        // ignore
      }
    }

    if (finalGranted.has('Weight')) {
      try {
        const raw = await hc.readRecords('Weight', {
          timeRangeFilter: {
            operator: 'between',
            startTime: weightStartIso,
            endTime: endIso,
          },
          ascendingOrder: false,
          pageSize: 1,
        });
        const latest = raw.records[0];
        const kg = latest?.weight?.inKilograms;
        if (typeof kg === 'number' && Number.isFinite(kg) && kg > 0) {
          weightKg = Math.round(kg * 10) / 10;
          syncedFields.push('weight');
        }
      } catch {
        // ignore
      }
    }

    if (finalGranted.has('SleepSession')) {
      try {
        const raw = await hc.readRecords('SleepSession', {
          timeRangeFilter: {
            operator: 'between',
            startTime: sleepStartIso,
            endTime: endIso,
          },
        });
        if (raw.records.length > 0) {
          const totalMs = raw.records.reduce((acc, session) => {
            const s = new Date(session.startTime).getTime();
            const e = new Date(session.endTime).getTime();
            if (Number.isFinite(s) && Number.isFinite(e) && e > s) {
              return acc + (e - s);
            }
            return acc;
          }, 0);
          const hours = Math.round((totalMs / (1000 * 60 * 60)) * 10) / 10;
          if (hours >= 0.5 && hours <= 18) {
            sleepHours = hours;
            syncedFields.push('sleep');
          }
        }
      } catch {
        // ignore
      }
    }

    return {
      ok: true,
      snapshot: {
        steps,
        activeCalories,
        weightKg,
        sleepHours,
        heartRateAvg,
        source: 'health_connect',
      },
      syncedFields,
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Unexpected Health Connect error.';
    return {
      ok: false,
      reason: 'error',
      message: msg,
    };
  }
}

export const HEALTH_CONNECT_SETUP_SNIPPET = `npm install react-native-health-connect`;
