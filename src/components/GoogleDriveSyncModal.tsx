import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudDownload,
  CloudUpload,
  FileJson,
  FolderOpen,
  KeyRound,
  LogIn,
  Share2,
  Unlink,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useConfirm } from '@/components/ConfirmDialog';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import {
  exportBackupFileToShareSheet,
  getFreshDriveAccessToken,
  isExpoGoRuntime,
  isNativeGoogleSignInAvailable,
  pickAndParseBackupFile,
  signInForGoogleDrive,
  signOutGoogleDrive,
} from '@/services/googleDriveClient';
import {
  GOOGLE_DRIVE_BACKUP_FILENAME,
  GOOGLE_DRIVE_SCOPE,
  downloadBackupFromGoogleDrive,
  formatSyncTimestamp,
  uploadBackupToGoogleDrive,
  validateBackupState,
} from '@/services/googleDriveSync';
import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';

const DRIVE_TOKEN_KEY = '@solo_tracker:gdrive_access_token_v1';
const DRIVE_CLIENT_ID_KEY = '@solo_tracker:gdrive_web_client_id_v1';

interface GoogleDriveSyncModalProps {
  visible: boolean;
  onClose: () => void;
}

export function GoogleDriveSyncModal({
  visible,
  onClose,
}: GoogleDriveSyncModalProps) {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const {
    state,
    theme,
    settingsData,
    setCloudSyncMeta,
    importBackupState,
  } = useSystemStore();
  const { confirm, notify } = useConfirm();

  const [accessToken, setAccessToken] = useState('');
  const [tokenDraft, setTokenDraft] = useState('');
  const [clientIdDraft, setClientIdDraft] = useState('');
  const [restoreJson, setRestoreJson] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showPasteRestore, setShowPasteRestore] = useState(false);
  const [busy, setBusy] = useState<
    null | 'signin' | 'upload' | 'download' | 'export' | 'pick'
  >(null);

  const nativeSignInAvailable = isNativeGoogleSignInAvailable();
  const isExpoGo = isExpoGoRuntime();
  const cloudMeta = settingsData.cloudSync;
  const connectedEmail = cloudMeta?.connectedEmail;
  const savedClientId = (cloudMeta?.clientId ?? '').trim();

  useEffect(() => {
    if (!visible) return;
    // Security hardening: purge any legacy plaintext manual token from AsyncStorage.
    AsyncStorage.removeItem(DRIVE_TOKEN_KEY).catch(() => {});
    AsyncStorage.getItem(DRIVE_CLIENT_ID_KEY)
      .then((localClientId) => {
        setClientIdDraft(savedClientId || localClientId || '');
      })
      .catch(() => {});
  }, [visible, savedClientId]);

  const isConnected = Boolean(connectedEmail || accessToken.trim());

  const resolveDriveToken = async (): Promise<string | null> => {
    if (connectedEmail && (clientIdDraft.trim() || savedClientId) && nativeSignInAvailable) {
      const fresh = await getFreshDriveAccessToken(clientIdDraft.trim() || savedClientId);
      if (fresh.ok) {
        setAccessToken(fresh.accessToken);
        return fresh.accessToken;
      }
    }
    if (accessToken.trim()) {
      return accessToken.trim();
    }
    return null;
  };

  const handleExportFile = async () => {
    setBusy('export');
    try {
      await exportBackupFileToShareSheet(state);
    } catch {
      notify('Export cancelled', 'Could not share the backup file.');
    } finally {
      setBusy(null);
    }
  };

  const handlePickRestoreFile = async () => {
    setBusy('pick');
    try {
      const res = await pickAndParseBackupFile();
      if (!res.ok) {
        if (!res.canceled) {
          notify('Restore failed', res.message);
        }
        return;
      }
      confirm({
        title: 'Restore this backup?',
        message: `Loaded ${res.fileName} with ${res.state.quests.length} habits & restraints. Replace local data with it?`,
        confirmText: 'Restore',
        cancelText: 'Cancel',
        tone: 'warning',
        onConfirm: async () => {
          await importBackupState(res.state);
          onClose();
        },
      });
    } finally {
      setBusy(null);
    }
  };

  const handleGoogleSignIn = async () => {
    const trimmed = clientIdDraft.trim();
    if (!trimmed) {
      notify(
        'Client ID needed',
        'Paste your Google Cloud Web Client ID (ending in .apps.googleusercontent.com) to enable 1-tap Google Drive sign-in.',
      );
      return;
    }

    setBusy('signin');
    try {
      const res = await signInForGoogleDrive(trimmed);
      if (!res.ok) {
        if (!res.canceled) {
          notify('Sign-in failed', res.message);
        }
        return;
      }

      await AsyncStorage.setItem(DRIVE_CLIENT_ID_KEY, trimmed);
      setAccessToken(res.accessToken);
      setTokenDraft('');
      setCloudSyncMeta({
        provider: 'google_drive',
        lastSyncedAt: cloudMeta?.lastSyncedAt,
        lastFileId: cloudMeta?.lastFileId,
        clientId: trimmed,
        connectedEmail: res.email,
      });
      notify(
        'Google Drive connected',
        res.email
          ? `Signed in as ${res.email}. You can now back up and restore with one tap.`
          : 'Signed in. You can now back up and restore with one tap.',
      );
    } finally {
      setBusy(null);
    }
  };

  const handleSaveManualToken = async () => {
    const trimmed = tokenDraft.trim();
    if (!trimmed) {
      notify('Token needed', `Paste a valid OAuth access token with ${GOOGLE_DRIVE_SCOPE} scope.`);
      return;
    }
    // Keep manual tokens strictly in memory for this session (never persisted in plaintext storage).
    setAccessToken(trimmed);
    setTokenDraft('');
    setCloudSyncMeta({
      provider: 'google_drive',
      lastSyncedAt: cloudMeta?.lastSyncedAt,
      lastFileId: cloudMeta?.lastFileId,
      clientId: clientIdDraft.trim() || savedClientId || undefined,
      connectedEmail: cloudMeta?.connectedEmail,
    });
    notify('Connected for this session', 'Your manual token is kept in memory only and never saved to disk.');
  };

  const handleDisconnect = () => {
    confirm({
      title: 'Disconnect Google Drive?',
      message:
        'This signs out and removes the saved token from this device. Your local data and Drive backups stay untouched.',
      confirmText: 'Disconnect',
      cancelText: 'Cancel',
      tone: 'warning',
      onConfirm: async () => {
        await signOutGoogleDrive();
        await AsyncStorage.removeItem(DRIVE_TOKEN_KEY);
        setAccessToken('');
        setTokenDraft('');
        setCloudSyncMeta(
          savedClientId || clientIdDraft.trim()
            ? {
                provider: 'google_drive',
                clientId: savedClientId || clientIdDraft.trim(),
              }
            : undefined,
        );
      },
    });
  };

  const handleUploadDrive = async () => {
    setBusy('upload');
    try {
      const token = await resolveDriveToken();
      if (!token) {
        notify('Connect first', 'Sign in with Google or use "Save .json" above.');
        return;
      }
      const result = await uploadBackupToGoogleDrive(token, state);
      setCloudSyncMeta({
        provider: 'google_drive',
        lastSyncedAt: result.modifiedTime,
        lastFileId: result.fileId,
        clientId: clientIdDraft.trim() || savedClientId || undefined,
        connectedEmail,
      });
      notify(
        'Backup synced',
        `Saved ${GOOGLE_DRIVE_BACKUP_FILENAME} to your Google Drive.`,
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Upload failed.';
      notify('Sync failed', msg);
    } finally {
      setBusy(null);
    }
  };

  const handleDownloadDrive = async () => {
    confirm({
      title: 'Restore from Google Drive?',
      message:
        'This replaces your current local habits, streaks, workouts, sleep, and spend logs with the backup from Drive.',
      confirmText: 'Restore',
      cancelText: 'Cancel',
      tone: 'warning',
      onConfirm: async () => {
        setBusy('download');
        try {
          const token = await resolveDriveToken();
          if (!token) {
            notify('Connect first', 'Sign in with Google to restore directly from Drive.');
            return;
          }
          const result = await downloadBackupFromGoogleDrive(token);
          await importBackupState(result.state);
          setCloudSyncMeta({
            provider: 'google_drive',
            lastSyncedAt: result.modifiedTime,
            clientId: clientIdDraft.trim() || savedClientId || undefined,
            connectedEmail,
          });
          onClose();
        } catch (error) {
          const msg = error instanceof Error ? error.message : 'Download failed.';
          notify('Restore failed', msg);
        } finally {
          setBusy(null);
        }
      },
    });
  };

  const handleRestoreFromPastedJson = () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(restoreJson);
    } catch {
      notify('Invalid JSON', 'Please paste the complete JSON backup content without extra text.');
      return;
    }
    const valid = validateBackupState(parsed);
    if (!valid) {
      notify('Invalid backup', 'This JSON does not look like a Thrive backup file.');
      return;
    }
    confirm({
      title: 'Restore this backup?',
      message: `Found backup with ${valid.quests.length} habits & restraints. Replace local data with it?`,
      confirmText: 'Restore',
      cancelText: 'Cancel',
      tone: 'warning',
      onConfirm: async () => {
        await importBackupState(valid);
        setRestoreJson('');
        setShowPasteRestore(false);
        onClose();
      },
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={[styles.backdrop, { backgroundColor: theme.overlay, paddingBottom: keyboardHeight }]}>
        <Pressable style={styles.dismiss} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.glassFillStrong,
              borderColor: theme.border,
              elevation: 16,
              paddingBottom: keyboardHeight > 0 ? 14 : Math.max(24, insets.bottom + 16),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />

          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <Cloud size={20} color={theme.cyan} />
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                Google Drive Sync
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.bgElevated }]}
              hitSlop={6}
            >
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Status Card */}
            <View
              style={[
                styles.statusCard,
                {
                  backgroundColor: isConnected ? theme.emeraldSoft : theme.cyanSoft,
                  borderColor: isConnected ? theme.borderEmerald : theme.heroBorder,
                },
              ]}
            >
              <View style={styles.statusTop}>
                {isConnected ? (
                  <CheckCircle2 size={16} color={theme.emerald} />
                ) : (
                  <Cloud size={16} color={theme.cyan} />
                )}
                <Text
                  style={[
                    styles.statusTitle,
                    { color: isConnected ? theme.emerald : theme.cyan },
                  ]}
                >
                  {connectedEmail
                    ? `Connected · ${connectedEmail}`
                    : isConnected
                      ? 'Drive token connected'
                      : 'Backup ready · zero setup'}
                </Text>
              </View>
              <Text style={[styles.statusMeta, { color: theme.textSecondary }]}>
                Last synced: {formatSyncTimestamp(cloudMeta?.lastSyncedAt)}
              </Text>
            </View>

            {/* Primary Zero-Config Backup File (works in Expo Go & APK right now) */}
            <Text style={[styles.sectionLbl, { color: theme.textSecondary }]}>
              Backup file (works everywhere)
            </Text>
            <View style={[styles.box, { backgroundColor: theme.bgElevated }]}>
              <Text style={[styles.boxDesc, { color: theme.textSecondary }]}>
                Saves a real <Text style={{ fontFamily: FONTS.bold, color: theme.textPrimary }}>{GOOGLE_DRIVE_BACKUP_FILENAME}</Text> file you can upload straight into Google Drive or Files, and pick back in one tap to restore.
              </Text>
              <View style={styles.rowBtns}>
                <Pressable
                  onPress={handleExportFile}
                  disabled={busy !== null}
                  style={[styles.pillBtn, { backgroundColor: theme.cyan }]}
                >
                  {busy === 'export' ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Share2 size={14} color="#FFFFFF" />
                      <Text style={[styles.pillBtnTxt, { color: '#FFFFFF' }]}>
                        Save .json
                      </Text>
                    </>
                  )}
                </Pressable>
                <Pressable
                  onPress={handlePickRestoreFile}
                  disabled={busy !== null}
                  style={[
                    styles.pillBtn,
                    { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 },
                  ]}
                >
                  {busy === 'pick' ? (
                    <ActivityIndicator size="small" color={theme.textPrimary} />
                  ) : (
                    <>
                      <FolderOpen size={14} color={theme.textPrimary} />
                      <Text style={[styles.pillBtnTxt, { color: theme.textPrimary }]}>
                        Restore file
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>

            {/* 1-Tap Google Drive API v3 Sync */}
            <Text style={[styles.sectionLbl, { color: theme.textSecondary }]}>
              Direct Google Drive sync (APK)
            </Text>
            <View style={[styles.box, { backgroundColor: theme.bgElevated }]}>
              {isConnected ? (
                <>
                  <View style={styles.rowBtns}>
                    <Pressable
                      onPress={handleUploadDrive}
                      disabled={busy !== null}
                      style={[styles.pillBtn, { backgroundColor: theme.cyan }]}
                    >
                      {busy === 'upload' ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          <CloudUpload size={15} color="#FFFFFF" />
                          <Text style={[styles.pillBtnTxt, { color: '#FFFFFF' }]}>
                            Back up now
                          </Text>
                        </>
                      )}
                    </Pressable>
                    <Pressable
                      onPress={handleDownloadDrive}
                      disabled={busy !== null}
                      style={[
                        styles.pillBtn,
                        { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 },
                      ]}
                    >
                      {busy === 'download' ? (
                        <ActivityIndicator size="small" color={theme.textPrimary} />
                      ) : (
                        <>
                          <CloudDownload size={15} color={theme.textPrimary} />
                          <Text style={[styles.pillBtnTxt, { color: theme.textPrimary }]}>
                            Restore
                          </Text>
                        </>
                      )}
                    </Pressable>
                  </View>

                  <Pressable onPress={handleDisconnect} style={styles.unlinkBtn}>
                    <Unlink size={13} color={theme.rose} />
                    <Text style={[styles.unlinkTxt, { color: theme.rose }]}>
                      Disconnect Google account
                    </Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Text style={[styles.boxDesc, { color: theme.textSecondary }]}>
                    {isExpoGo
                      ? 'Native Google Sign-In requires the standalone Thrive Android APK (v3+). Paste your Google Cloud Web Client ID here once you install it.'
                      : 'Sign in once with your Google Cloud Web Client ID (Android OAuth client for package com.solotracker.app + APK SHA-1) to sync automatically.'}
                  </Text>

                  <TextInput
                    value={clientIdDraft}
                    onChangeText={setClientIdDraft}
                    placeholder="123456-abc.apps.googleusercontent.com"
                    placeholderTextColor={theme.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    style={[
                      styles.singleInput,
                      {
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                        color: theme.textPrimary,
                      },
                    ]}
                  />

                  <Pressable
                    onPress={handleGoogleSignIn}
                    disabled={busy !== null}
                    style={[
                      styles.fullBtn,
                      styles.signInBtn,
                      {
                        backgroundColor: theme.cyan,
                        opacity: busy !== null ? 0.7 : 1,
                      },
                    ]}
                  >
                    {busy === 'signin' ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <LogIn size={15} color="#FFFFFF" />
                        <Text style={[styles.pillBtnTxt, { color: '#FFFFFF' }]}>
                          Sign in with Google
                        </Text>
                      </>
                    )}
                  </Pressable>
                </>
              )}
            </View>

            {/* Collapsible Advanced Options */}
            <Pressable
              onPress={() => setShowAdvanced((s) => !s)}
              style={styles.advancedToggle}
            >
              <Text style={[styles.advancedTxt, { color: theme.textMuted }]}>
                Advanced (manual token & paste JSON)
              </Text>
              {showAdvanced ? (
                <ChevronUp size={15} color={theme.textMuted} />
              ) : (
                <ChevronDown size={15} color={theme.textMuted} />
              )}
            </Pressable>

            {showAdvanced ? (
              <View style={[styles.box, { backgroundColor: theme.bgElevated }]}>
                <View style={styles.tokenRow}>
                  <KeyRound size={15} color={theme.textMuted} />
                  <TextInput
                    value={tokenDraft}
                    onChangeText={setTokenDraft}
                    placeholder="Temporary OAuth Bearer token (ya29.a0...)"
                    placeholderTextColor={theme.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                    secureTextEntry
                    style={[styles.tokenInput, { color: theme.textPrimary }]}
                  />
                </View>
                <View style={styles.rowBtns}>
                  <Pressable
                    onPress={handleSaveManualToken}
                    style={[styles.pillBtn, { backgroundColor: theme.cyan }]}
                  >
                    <Text style={[styles.pillBtnTxt, { color: '#FFFFFF' }]}>
                      Save token
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setShowPasteRestore((s) => !s)}
                    style={[
                      styles.pillBtn,
                      { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 },
                    ]}
                  >
                    <FileJson size={14} color={theme.textPrimary} />
                    <Text style={[styles.pillBtnTxt, { color: theme.textPrimary }]}>
                      Paste JSON
                    </Text>
                  </Pressable>
                </View>

                {showPasteRestore ? (
                  <View style={styles.pasteWrap}>
                    <TextInput
                      value={restoreJson}
                      onChangeText={setRestoreJson}
                      placeholder={`Paste ${GOOGLE_DRIVE_BACKUP_FILENAME} contents here...`}
                      placeholderTextColor={theme.textMuted}
                      multiline
                      numberOfLines={4}
                      style={[
                        styles.textArea,
                        {
                          backgroundColor: theme.card,
                          borderColor: theme.border,
                          color: theme.textPrimary,
                        },
                      ]}
                    />
                    <Pressable
                      onPress={handleRestoreFromPastedJson}
                      style={[styles.fullBtn, { backgroundColor: theme.emerald }]}
                    >
                      <Text style={[styles.pillBtnTxt, { color: '#FFFFFF' }]}>
                        Validate & restore backup
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  dismiss: { flex: 1 },
  sheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
    maxHeight: '88%',
    overflow: 'hidden',
  },
  handle: {
    width: 40,
    height: 4.5,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 20, fontFamily: FONTS.extrabold, letterSpacing: -0.3 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusCard: {
    borderRadius: SYSTEM_RADIUS.lg,
    borderWidth: 1,
    padding: 14,
    marginBottom: 16,
    gap: 4,
  },
  statusTop: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  statusTitle: { fontSize: 13.5, fontFamily: FONTS.extrabold, flex: 1 },
  statusMeta: { fontSize: 12, fontFamily: FONTS.regular },
  sectionLbl: {
    fontSize: 12.5,
    fontFamily: FONTS.extrabold,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  box: {
    borderRadius: SYSTEM_RADIUS.xl,
    padding: 14,
    marginBottom: 14,
    gap: 10,
  },
  boxDesc: {
    fontSize: 12.5,
    fontFamily: FONTS.regular,
    lineHeight: 18.5,
  },
  rowBtns: { flexDirection: 'row', gap: 8 },
  pillBtn: {
    flex: 1,
    height: 44,
    borderRadius: SYSTEM_RADIUS.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  pillBtnTxt: { fontSize: 13, fontFamily: FONTS.extrabold },
  fullBtn: {
    height: 44,
    borderRadius: SYSTEM_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInBtn: {
    flexDirection: 'row',
    gap: 7,
  },
  singleInput: {
    borderRadius: SYSTEM_RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 12.5,
    fontFamily: FONTS.regular,
  },
  advancedToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 4,
    marginBottom: 6,
  },
  advancedTxt: {
    fontSize: 12,
    fontFamily: FONTS.bold,
  },
  pasteWrap: { gap: 8, marginTop: 2 },
  textArea: {
    borderRadius: SYSTEM_RADIUS.md,
    borderWidth: 1,
    padding: 11,
    minHeight: 92,
    textAlignVertical: 'top',
    fontSize: 12,
    fontFamily: FONTS.regular,
  },
  tokenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: SYSTEM_RADIUS.md,
    backgroundColor: 'rgba(128, 128, 128, 0.10)',
  },
  tokenInput: {
    flex: 1,
    fontSize: 13,
    fontFamily: FONTS.regular,
  },
  unlinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 6,
  },
  unlinkTxt: { fontSize: 12, fontFamily: FONTS.extrabold },
});
