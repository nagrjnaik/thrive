import type { PlayerState } from '@/types/system';

const BACKUP_FILE_NAME = 'thrive-backup.json';
const LEGACY_BACKUP_FILE_NAME = 'solo-tracker-backup.json';
const DRIVE_API_FILES = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_FILES = 'https://www.googleapis.com/upload/drive/v3/files';

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_ARRAY_ITEMS = 10_000;
const MAX_OBJECT_KEYS = 10_000;

export interface DriveFileMeta {
  id: string;
  name: string;
  modifiedTime?: string;
  size?: string;
}

export interface DriveSyncResult {
  fileId: string;
  modifiedTime: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Recursively clones plain JSON data while stripping prototype-pollution keys
 * (`__proto__`, `constructor`, `prototype`).
 */
function sanitizeJsonValue(value: unknown, depth = 0): unknown {
  if (depth > 16) return null;
  if (Array.isArray(value)) {
    return value.slice(0, MAX_ARRAY_ITEMS).map((item) => sanitizeJsonValue(item, depth + 1));
  }
  if (isPlainObject(value)) {
    const clean: Record<string, unknown> = Object.create(null);
    let count = 0;
    for (const [key, val] of Object.entries(value)) {
      if (DANGEROUS_KEYS.has(key)) continue;
      if (count >= MAX_OBJECT_KEYS) break;
      clean[key] = sanitizeJsonValue(val, depth + 1);
      count += 1;
    }
    return { ...clean };
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === 'string') {
    return value.length > 50_000 ? value.slice(0, 50_000) : value;
  }
  if (typeof value === 'boolean' || value === null) {
    return value;
  }
  return undefined;
}

/**
 * Validates and sanitizes an imported/downloaded JSON object as a Thrive backup.
 */
export function validateBackupState(raw: unknown): PlayerState | null {
  if (!isPlainObject(raw)) return null;

  if (
    raw.totalXp !== undefined &&
    (typeof raw.totalXp !== 'number' || !Number.isFinite(raw.totalXp) || raw.totalXp < 0)
  ) {
    return null;
  }
  if (!isPlainObject(raw.stats)) return null;
  if (!Array.isArray(raw.quests) || raw.quests.length > MAX_ARRAY_ITEMS) return null;
  if (!isPlainObject(raw.dailyLogs)) return null;
  if (Object.keys(raw.dailyLogs).length > MAX_OBJECT_KEYS) return null;

  if (raw.extensions !== undefined && !isPlainObject(raw.extensions)) {
    return null;
  }

  for (const k of ['STR', 'INT', 'VIT', 'DIS', 'FIN']) {
    const val = raw.stats[k];
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      return null;
    }
  }

  for (const quest of raw.quests) {
    if (!isPlainObject(quest)) return null;
    if (typeof quest.id !== 'string' || !quest.id.trim()) return null;
    if (typeof quest.title !== 'string' || !quest.title.trim()) return null;
  }

  const sanitized = sanitizeJsonValue(raw) as PlayerState;
  if (typeof sanitized.totalXp !== 'number') {
    sanitized.totalXp = 0;
  }
  if (sanitized.extensions?.expenses && isPlainObject(sanitized.extensions.expenses)) {
    const exp = sanitized.extensions.expenses as Record<string, unknown>;
    if (Array.isArray(exp.savingsGoals)) {
      exp.savingsGoals = exp.savingsGoals.filter(
        (g): g is Record<string, unknown> =>
          isPlainObject(g) &&
          typeof g.id === 'string' &&
          typeof g.title === 'string' &&
          g.title.trim().length > 0 &&
          typeof g.targetAmount === 'number' &&
          Number.isFinite(g.targetAmount) &&
          g.targetAmount > 0 &&
          typeof g.savedAmount === 'number' &&
          Number.isFinite(g.savedAmount) &&
          g.savedAmount >= 0,
      );
    }
  }
  return sanitized;
}

/**
 * Looks up the existing Thrive backup file on Google Drive (drive.file scope).
 */
export async function findDriveBackupFile(
  accessToken: string,
): Promise<DriveFileMeta | null> {
  const query = encodeURIComponent(
    `(name = '${BACKUP_FILE_NAME}' or name = '${LEGACY_BACKUP_FILE_NAME}') and trashed = false`,
  );
  const url = `${DRIVE_API_FILES}?q=${query}&spaces=drive&fields=files(id,name,modifiedTime,size)&pageSize=1`;

  const response = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    const errText = (await response.text().catch(() => '')).slice(0, 120);
    if (response.status === 401) {
      throw new Error('Google Drive session expired. Please reconnect and try again.');
    }
    throw new Error(`Drive lookup failed (${response.status}): ${errText || response.statusText}`);
  }

  const data = (await response.json()) as { files?: DriveFileMeta[] };
  return data.files && data.files.length > 0 ? data.files[0] : null;
}

/**
 * Uploads (creates or updates) thrive-backup.json directly to Google Drive API v3.
 */
export async function uploadBackupToGoogleDrive(
  accessToken: string,
  state: PlayerState,
): Promise<DriveSyncResult> {
  const existing = await findDriveBackupFile(accessToken);
  const jsonBody = JSON.stringify(state, null, 2);

  if (existing) {
    const patchUrl = `${DRIVE_UPLOAD_FILES}/${encodeURIComponent(existing.id)}?uploadType=media&fields=id,modifiedTime`;
    const patchRes = await fetch(patchUrl, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: jsonBody,
    });

    if (!patchRes.ok) {
      if (patchRes.status === 401) {
        throw new Error('Google Drive session expired. Please reconnect and try again.');
      }
      throw new Error(`Drive update failed (${patchRes.status}).`);
    }

    const updated = (await patchRes.json()) as { id: string; modifiedTime?: string };
    return {
      fileId: updated.id,
      modifiedTime: updated.modifiedTime ?? new Date().toISOString(),
    };
  }

  const boundary = 'thrive_backup_boundary_31415';
  const metadata = JSON.stringify({
    name: BACKUP_FILE_NAME,
    mimeType: 'application/json',
  });

  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${jsonBody}\r\n` +
    `--${boundary}--`;

  const createUrl = `${DRIVE_UPLOAD_FILES}?uploadType=multipart&fields=id,modifiedTime`;
  const createRes = await fetch(createUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  if (!createRes.ok) {
    if (createRes.status === 401) {
      throw new Error('Google Drive session expired. Please reconnect and try again.');
    }
    throw new Error(`Drive upload failed (${createRes.status}).`);
  }

  const created = (await createRes.json()) as { id: string; modifiedTime?: string };
  return {
    fileId: created.id,
    modifiedTime: created.modifiedTime ?? new Date().toISOString(),
  };
}

/**
 * Downloads and validates thrive-backup.json from Google Drive API v3.
 */
export async function downloadBackupFromGoogleDrive(
  accessToken: string,
): Promise<{ state: PlayerState; modifiedTime: string }> {
  const existing = await findDriveBackupFile(accessToken);
  if (!existing) {
    throw new Error(`No ${BACKUP_FILE_NAME} found in your Google Drive yet.`);
  }

  const url = `${DRIVE_API_FILES}/${encodeURIComponent(existing.id)}?alt=media`;
  const response = await fetch(url, {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Google Drive session expired. Please reconnect and try again.');
    }
    throw new Error(`Drive download failed (${response.status}).`);
  }

  const raw = await response.json();
  const valid = validateBackupState(raw);
  if (!valid) {
    throw new Error('The Drive backup file is invalid or corrupted.');
  }

  return {
    state: valid,
    modifiedTime: existing.modifiedTime ?? new Date().toISOString(),
  };
}

export function formatSyncTimestamp(iso?: string): string {
  if (!iso) return 'Not synced yet';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recently synced';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const GOOGLE_DRIVE_BACKUP_FILENAME = BACKUP_FILE_NAME;
export const GOOGLE_DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
