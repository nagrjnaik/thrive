import {
  Activity,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Cloud,
  ExternalLink,
  Info,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  UserRound,
  Vibrate,
  Volume2,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useConfirm } from '@/components/ConfirmDialog';
import { GlassBackdrop, GlassCard, GlassSegmentedControl } from '@/components/glass/GlassPrimitives';
import { GoogleDriveSyncModal } from '@/components/GoogleDriveSyncModal';
import { ModuleArtwork } from '@/components/ModuleArtwork';
import { ProfileModal } from '@/components/ProfileModal';
import { ScreenErrorBoundary } from '@/components/ScreenErrorBoundary';
import { formatSyncTimestamp } from '@/services/googleDriveSync';
import { triggerHaptic } from '@/services/haptics';
import {
  estimateCaloriesFromSteps,
  getHealthSyncStatus,
  openHealthConnectSettingsScreen,
  syncHealthConnectToday,
} from '@/services/healthSync';
import { playSoundEffect } from '@/services/soundEffects';
import { useSystemStore } from '@/store/useSystemStore';
import { useResponsiveLayout } from '@/theme/responsive';
import {
  SYSTEM_RADIUS,
  THEME_ACCENTS,
  getAccentPreset,
} from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';

export default function SettingsScreen() {
  return (
    <ScreenErrorBoundary title="More">
      <SettingsScreenContent />
    </ScreenErrorBoundary>
  );
}

function SettingsScreenContent() {
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const {
    state,
    theme,
    settingsData,
    workoutData,
    studyData,
    sleepData,
    expenseData,
    healthData,
    ritualsData,
    setThemeMode,
    setThemeAccent,
    toggleOledBlack,
    setWeeklyQuotaDays,
    toggleHaptics,
    toggleSounds,
    toggleWeightUnit,
    cycleCurrencySymbol,
    setStudyDailyGoal,
    setSleepTargetHours,
    setWeeklyBudget,
    setWeekStartsOn,
    setDefaultRestSeconds,
    setStepGoal,
    updateHealthDay,
    logSleep,
    resetAllData,
  } = useSystemStore();

  const [profileVisible, setProfileVisible] = useState(false);
  const [driveSyncVisible, setDriveSyncVisible] = useState(false);
  const [colorMenuOpen, setColorMenuOpen] = useState(false);
  const [syncingHealth, setSyncingHealth] = useState(false);
  const { confirm, notify } = useConfirm();

  const healthStatus = (() => {
    try {
      return getHealthSyncStatus();
    } catch {
      return {
        platform: 'android',
        isExpoGo: true,
        canUseNativeHealthConnect: false,
        providerName: 'Android Health Connect',
        headline: 'Install the APK to enable sync',
        detail: 'Manual tracking active.',
      };
    }
  })();
  const activeAccent = getAccentPreset(settingsData.accentColor ?? 'blue');

  const switchTrackOff = theme.mode === 'light' ? '#DFE3EC' : '#2E344D';
  const switchTrackOn = theme.mode === 'light' ? 'rgba(78, 127, 184, 0.28)' : 'rgba(122, 163, 209, 0.30)';
  const switchThumbOff = theme.mode === 'light' ? '#FFFFFF' : '#7E869E';

  const handleOpenSource = async () => {
    try {
      await Linking.openURL('https://github.com/nagrjnaik/thrive');
    } catch {
      notify('Could not open link', 'Visit github.com/nagrjnaik/thrive in your browser.');
    }
  };

  const handleHealthConnectSync = async () => {
    if (syncingHealth) return;
    setSyncingHealth(true);
    try {
      const result = await syncHealthConnectToday();
      if (!result.ok) {
        if (result.reason === 'permission_denied') {
          confirm({
            title: 'Health Connect permission',
            message: result.message,
            confirmText: 'Open settings',
            cancelText: 'Close',
            onConfirm: () => {
              openHealthConnectSettingsScreen();
            },
          });
        } else {
          notify('Health Connect', result.message);
        }
        return;
      }

      const { snapshot, syncedFields } = result;
      const nowKey = new Date();
      const dateKey = `${nowKey.getFullYear()}-${String(nowKey.getMonth() + 1).padStart(2, '0')}-${String(nowKey.getDate()).padStart(2, '0')}`;
      const existing = healthData.days[dateKey];

      updateHealthDay(
        {
          steps: snapshot.steps > 0 ? snapshot.steps : existing?.steps ?? 0,
          activeCalories:
            snapshot.activeCalories > 0
              ? snapshot.activeCalories
              : estimateCaloriesFromSteps(snapshot.steps > 0 ? snapshot.steps : existing?.steps ?? 0),
          weightKg: snapshot.weightKg ?? existing?.weightKg,
          heartRateAvg: snapshot.heartRateAvg ?? existing?.heartRateAvg,
          source: 'health_connect',
        },
        dateKey,
      );

      if (snapshot.sleepHours && !sleepData.logs.some((l) => l.dateKey === dateKey)) {
        logSleep({
          durationHours: snapshot.sleepHours,
          quality: 4,
          note: 'Synced from Health Connect',
          dateKey,
        });
      }

      notify(
        'Health Connect synced',
        syncedFields.length > 0
          ? `Updated ${syncedFields.join(', ')}.`
          : 'Connected, but no records were found for today yet.',
      );
    } finally {
      setSyncingHealth(false);
    }
  };

  const handleConfirmReset = () => {
    confirm({
      title: 'Reset all data?',
      message:
        'This clears your habits, streaks, workouts, focus sessions, sleep logs, and spending records.',
      confirmText: 'Reset all',
      cancelText: 'Cancel',
      tone: 'destructive',
      onConfirm: () => {
        resetAllData();
      },
    });
  };

  return (
    <GlassBackdrop>
      <SafeAreaView style={styles.flex} edges={['top', 'left', 'right']}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: horizontalPadding,
              maxWidth: contentMaxWidth,
              width: '100%',
              alignSelf: 'center',
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={[styles.eyebrow, { color: theme.textMuted }]}>
                PREFERENCES
              </Text>
              <View style={styles.titleRow}>
                <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
                  More
                </Text>
                <View style={[styles.titleDot, { backgroundColor: theme.cyan }]} />
              </View>
            </View>
            <ModuleArtwork variant="more" />
          </View>

          {/* Profile Glass Card */}
          <Pressable
            onPress={() => {
              triggerHaptic('tick');
              setProfileVisible(true);
            }}
            style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.985 : 1 }] }]}
          >
            <GlassCard intensity="strong" style={{ marginBottom: 20 }} contentStyle={styles.heroCardInner}>
              <View style={[styles.avatarCircle, { backgroundColor: theme.cyanSoft }]}>
                <UserRound size={20} color={theme.cyan} strokeWidth={2.2} />
              </View>

              <View style={styles.heroCenter}>
                <Text style={[styles.heroName, { color: theme.textPrimary }]}>
                  {state.playerName}
                </Text>
                <Text style={[styles.heroMeta, { color: theme.textSecondary }]}>
                  {settingsData.weeklyQuotaDays ?? 5} days / week · {ritualsData?.urgesSurfed ?? 0} urges surfed
                </Text>
              </View>
              <ChevronRight size={17} color={theme.textMuted} />
            </GlassCard>
          </Pressable>

          {/* Appearance */}
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
            Appearance
          </Text>
          <GlassCard style={{ marginBottom: 20 }} contentStyle={styles.cardInner}>
            <GlassSegmentedControl
              value={settingsData.themeMode}
              onChange={setThemeMode}
              options={[
                { key: 'light', label: 'Light' },
                { key: 'dark', label: 'Dark' },
              ]}
            />

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            {/* Compact Single Theme Color Dropdown */}
            <Pressable
              onPress={() => setColorMenuOpen((open) => !open)}
              style={styles.settingRow}
              accessibilityRole="button"
              accessibilityLabel={`Theme color: ${activeAccent.label}`}
            >
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Theme color
              </Text>
              <View style={[styles.dropdownTrigger, { backgroundColor: theme.bgElevated }]}>
                <View style={[styles.smallDot, { backgroundColor: activeAccent.swatch }]} />
                <Text style={[styles.dropdownText, { color: theme.textPrimary }]}>
                  {activeAccent.label}
                </Text>
                {colorMenuOpen ? (
                  <ChevronUp size={15} color={theme.textMuted} />
                ) : (
                  <ChevronDown size={15} color={theme.textMuted} />
                )}
              </View>
            </Pressable>

            {colorMenuOpen ? (
              <View style={[styles.dropdownMenu, { backgroundColor: theme.bgElevated }]}>
                {THEME_ACCENTS.map((preset, idx) => {
                  const selected = activeAccent.key === preset.key;
                  return (
                    <Pressable
                      key={preset.key}
                      onPress={() => {
                        setThemeAccent(preset.key);
                        setColorMenuOpen(false);
                      }}
                      style={[
                        styles.dropdownItem,
                        idx < THEME_ACCENTS.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor: theme.borderSubtle,
                        },
                      ]}
                    >
                      <View style={styles.rowLeft}>
                        <View style={[styles.menuSwatch, { backgroundColor: preset.swatch }]} />
                        <Text
                          style={[
                            styles.dropdownItemText,
                            {
                              color: selected ? theme.textPrimary : theme.textSecondary,
                              fontFamily: selected ? FONTS.extrabold : FONTS.medium,
                            },
                          ]}
                        >
                          {preset.label}
                        </Text>
                      </View>
                      {selected ? (
                        <Check size={16} color={preset.swatch} strokeWidth={2.6} />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            {/* OLED True Black Dark Mode */}
            <View style={styles.switchRow}>
              <View style={styles.rowLeft}>
                <Moon size={16} color={theme.textSecondary} />
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                  OLED true black
                </Text>
              </View>
              <Switch
                value={Boolean(settingsData.oledBlack && settingsData.themeMode === 'dark')}
                onValueChange={toggleOledBlack}
                trackColor={{ false: switchTrackOff, true: switchTrackOn }}
                thumbColor={
                  settingsData.oledBlack && settingsData.themeMode === 'dark'
                    ? theme.cyan
                    : switchThumbOff
                }
              />
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            {/* Haptics */}
            <View style={styles.switchRow}>
              <View style={styles.rowLeft}>
                <Vibrate size={16} color={theme.textSecondary} />
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                  Haptic feedback
                </Text>
              </View>
              <Switch
                value={settingsData.hapticsEnabled}
                onValueChange={toggleHaptics}
                trackColor={{ false: switchTrackOff, true: switchTrackOn }}
                thumbColor={settingsData.hapticsEnabled ? theme.cyan : switchThumbOff}
              />
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            {/* Sound effects */}
            <View style={styles.switchRow}>
              <View style={styles.rowLeft}>
                <Volume2 size={16} color={theme.textSecondary} />
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                  Sound effects
                </Text>
              </View>
              <Switch
                value={settingsData.soundsEnabled}
                onValueChange={toggleSounds}
                trackColor={{ false: switchTrackOff, true: theme.emeraldSoft }}
                thumbColor={settingsData.soundsEnabled ? theme.emerald : switchThumbOff}
              />
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <Pressable
              onPress={() => {
                triggerHaptic('celebrate');
                playSoundEffect('complete');
              }}
              style={styles.settingRow}
            >
              <Text style={[styles.rowSub, { color: theme.cyan, marginTop: 0, fontFamily: FONTS.semibold }]}>
                Test sound & haptics
              </Text>
              <ChevronRight size={15} color={theme.cyan} />
            </Pressable>
          </GlassCard>

          {/* Goals & Units */}
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
            Daily goals & units
          </Text>
          <GlassCard style={{ marginBottom: 20 }} contentStyle={styles.cardInner}>
            <View style={styles.settingRow}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Daily steps
              </Text>
              <View style={[styles.stepper, { backgroundColor: theme.bgElevated }]}>
                <Pressable onPress={() => setStepGoal(healthData.stepGoal - 1000)} style={styles.stepBtn}>
                  <Minus size={13} color={theme.textSecondary} />
                </Pressable>
                <Text style={[styles.stepValue, { color: theme.textPrimary }]}>
                  {(healthData.stepGoal / 1000).toFixed(0)}k
                </Text>
                <Pressable onPress={() => setStepGoal(healthData.stepGoal + 1000)} style={styles.stepBtn}>
                  <Plus size={13} color={theme.textSecondary} />
                </Pressable>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <View style={styles.settingRow}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Weekly streak goal
              </Text>
              <View style={[styles.stepper, { backgroundColor: theme.bgElevated }]}>
                <Pressable
                  onPress={() => setWeeklyQuotaDays((settingsData.weeklyQuotaDays ?? 5) - 1)}
                  style={styles.stepBtn}
                >
                  <Minus size={13} color={theme.textSecondary} />
                </Pressable>
                <Text style={[styles.stepValue, { color: theme.textPrimary }]}>
                  {settingsData.weeklyQuotaDays ?? 5}d/wk
                </Text>
                <Pressable
                  onPress={() => setWeeklyQuotaDays((settingsData.weeklyQuotaDays ?? 5) + 1)}
                  style={styles.stepBtn}
                >
                  <Plus size={13} color={theme.textSecondary} />
                </Pressable>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <View style={styles.settingRow}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Focus goal
              </Text>
              <View style={[styles.stepper, { backgroundColor: theme.bgElevated }]}>
                <Pressable
                  onPress={() => setStudyDailyGoal(studyData.dailyGoalMinutes - 15)}
                  style={styles.stepBtn}
                >
                  <Minus size={13} color={theme.textSecondary} />
                </Pressable>
                <Text style={[styles.stepValue, { color: theme.textPrimary }]}>
                  {studyData.dailyGoalMinutes}m
                </Text>
                <Pressable
                  onPress={() => setStudyDailyGoal(studyData.dailyGoalMinutes + 15)}
                  style={styles.stepBtn}
                >
                  <Plus size={13} color={theme.textSecondary} />
                </Pressable>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <View style={styles.settingRow}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Sleep target
              </Text>
              <View style={[styles.stepper, { backgroundColor: theme.bgElevated }]}>
                <Pressable
                  onPress={() => setSleepTargetHours(sleepData.targetHours - 0.5)}
                  style={styles.stepBtn}
                >
                  <Minus size={13} color={theme.textSecondary} />
                </Pressable>
                <Text style={[styles.stepValue, { color: theme.textPrimary }]}>
                  {sleepData.targetHours}h
                </Text>
                <Pressable
                  onPress={() => setSleepTargetHours(sleepData.targetHours + 0.5)}
                  style={styles.stepBtn}
                >
                  <Plus size={13} color={theme.textSecondary} />
                </Pressable>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <View style={styles.settingRow}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Rest timer
              </Text>
              <View style={[styles.stepper, { backgroundColor: theme.bgElevated }]}>
                <Pressable
                  onPress={() => setDefaultRestSeconds((workoutData.defaultRestSeconds ?? 90) - 15)}
                  style={styles.stepBtn}
                >
                  <Minus size={13} color={theme.textSecondary} />
                </Pressable>
                <Text style={[styles.stepValue, { color: theme.textPrimary }]}>
                  {workoutData.defaultRestSeconds ?? 90}s
                </Text>
                <Pressable
                  onPress={() => setDefaultRestSeconds((workoutData.defaultRestSeconds ?? 90) + 15)}
                  style={styles.stepBtn}
                >
                  <Plus size={13} color={theme.textSecondary} />
                </Pressable>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <View style={styles.settingRow}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Weekly spend cap
              </Text>
              <View style={[styles.stepper, { backgroundColor: theme.bgElevated }]}>
                <Pressable
                  onPress={() => setWeeklyBudget(expenseData.weeklyBudget - 250)}
                  style={styles.stepBtn}
                >
                  <Minus size={13} color={theme.textSecondary} />
                </Pressable>
                <Text style={[styles.stepValue, { color: theme.textPrimary }]}>
                  {expenseData.currencySymbol}
                  {expenseData.weeklyBudget.toLocaleString()}
                </Text>
                <Pressable
                  onPress={() => setWeeklyBudget(expenseData.weeklyBudget + 250)}
                  style={styles.stepBtn}
                >
                  <Plus size={13} color={theme.textSecondary} />
                </Pressable>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <Pressable onPress={toggleWeightUnit} style={styles.settingRow}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Weight unit
              </Text>
              <View style={[styles.pillValue, { backgroundColor: theme.bgElevated }]}>
                <Text style={[styles.pillValueText, { color: theme.textPrimary }]}>
                  {workoutData.weightUnit.toUpperCase()}
                </Text>
              </View>
            </Pressable>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <Pressable onPress={cycleCurrencySymbol} style={styles.settingRow}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Currency
              </Text>
              <View style={[styles.pillValue, { backgroundColor: theme.bgElevated }]}>
                <Text style={[styles.pillValueText, { color: theme.textPrimary }]}>
                  {expenseData.currencySymbol}
                </Text>
              </View>
            </Pressable>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <Pressable
              onPress={() =>
                setWeekStartsOn(
                  expenseData.weekStartsOn === 'monday' ? 'sunday' : 'monday',
                )
              }
              style={styles.settingRow}
            >
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Week starts on
              </Text>
              <View style={[styles.pillValue, { backgroundColor: theme.bgElevated }]}>
                <Text style={[styles.pillValueText, { color: theme.textPrimary }]}>
                  {expenseData.weekStartsOn === 'monday' ? 'Monday' : 'Sunday'}
                </Text>
              </View>
            </Pressable>
          </GlassCard>

          {/* Sync & Data */}
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
            Sync & data
          </Text>
          <GlassCard style={{ marginBottom: 20 }} contentStyle={styles.cardInner}>
            <Pressable
              onPress={() => setDriveSyncVisible(true)}
              style={styles.actionRow}
            >
              <View style={styles.rowLeft}>
                <Cloud size={17} color={theme.cyan} />
                <View style={styles.flex}>
                  <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                    Google Drive Sync
                  </Text>
                  <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                    {settingsData.cloudSync?.lastSyncedAt
                      ? formatSyncTimestamp(settingsData.cloudSync.lastSyncedAt)
                      : 'Back up or restore data'}
                  </Text>
                </View>
              </View>
              <ChevronRight size={16} color={theme.textMuted} />
            </Pressable>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <Pressable
              onPress={handleHealthConnectSync}
              disabled={syncingHealth}
              style={styles.actionRow}
            >
              <View style={styles.rowLeft}>
                <Activity size={17} color={theme.emerald} />
                <View style={styles.flex}>
                  <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                    {healthStatus.providerName}
                  </Text>
                  <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                    {syncingHealth ? 'Syncing with Health Connect…' : healthStatus.headline}
                  </Text>
                </View>
              </View>
              {syncingHealth ? (
                <ActivityIndicator size="small" color={theme.emerald} />
              ) : (
                <ChevronRight size={16} color={theme.textMuted} />
              )}
            </Pressable>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <Pressable onPress={handleConfirmReset} style={styles.actionRow}>
              <View style={styles.rowLeft}>
                <RotateCcw size={17} color={theme.rose} />
                <Text style={[styles.rowTitle, { color: theme.rose }]}>
                  Reset all data
                </Text>
              </View>
              <ChevronRight size={16} color={theme.textMuted} />
            </Pressable>
          </GlassCard>

          {/* About */}
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
            About
          </Text>
          <GlassCard style={{ marginBottom: 20 }} contentStyle={styles.cardInner}>
            <View style={styles.aboutHeadRow}>
              <View style={[styles.aboutIcon, { backgroundColor: theme.cyanSoft }]}>
                <Info size={18} color={theme.cyan} strokeWidth={2.2} />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                  Thrive
                </Text>
                <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                  Version 1.0.0 · Offline-first
                </Text>
              </View>
            </View>

            <Text style={[styles.aboutDesc, { color: theme.textSecondary }]}>
              A calm personal tracker for daily habits, workouts, deep focus, sleep, and spending — built around a 5-day-per-week streak with 2 free rest days.
            </Text>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <View style={styles.settingRow}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Developed by
              </Text>
              <Text style={[styles.aboutMetaVal, { color: theme.textSecondary }]}>
                Nagraj Naik
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <View style={styles.settingRow}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Data storage
              </Text>
              <Text style={[styles.aboutMetaVal, { color: theme.textSecondary }]}>
                On-device only
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <View style={styles.settingRow}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                Weekly streak rule
              </Text>
              <Text style={[styles.aboutMetaVal, { color: theme.textSecondary }]}>
                {settingsData.weeklyQuotaDays ?? 5}d/wk · {Math.max(0, 7 - (settingsData.weeklyQuotaDays ?? 5))} free
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <View style={styles.settingRow}>
              <Text style={[styles.rowTitle, { color: theme.textPrimary }]}>
                License
              </Text>
              <Text style={[styles.aboutMetaVal, { color: theme.textSecondary }]}>
                MIT
              </Text>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.borderSubtle }]} />

            <Pressable onPress={handleOpenSource} style={styles.actionRow}>
              <Text style={[styles.rowTitle, { color: theme.cyan }]}>
                View source on GitHub
              </Text>
              <ExternalLink size={15} color={theme.cyan} />
            </Pressable>
          </GlassCard>

          <Text style={[styles.versionText, { color: theme.textMuted }]}>
            Thrive · Developed by Nagraj Naik
          </Text>
        </ScrollView>

        <ProfileModal
          visible={profileVisible}
          onClose={() => setProfileVisible(false)}
        />
        <GoogleDriveSyncModal
          visible={driveSyncVisible}
          onClose={() => setDriveSyncVisible(false)}
        />
      </SafeAreaView>
    </GlassBackdrop>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    paddingTop: 12,
    paddingBottom: 126,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  eyebrow: {
    fontSize: 9.5,
    fontFamily: FONTS.monoBold,
    letterSpacing: 1.3,
    marginBottom: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  titleDot: {
    width: 7.5,
    height: 7.5,
    borderRadius: 3.75,
  },
  screenTitle: {
    fontSize: 33,
    fontFamily: FONTS.display,
    letterSpacing: -1.3,
    lineHeight: 36,
  },
  screenSubtitle: {
    fontSize: 13.5,
    fontFamily: FONTS.regular,
    marginTop: 2,
  },
  heroCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  cardInner: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCenter: {
    flex: 1,
  },
  heroName: {
    fontSize: 16,
    fontFamily: FONTS.extrabold,
  },
  heroMeta: {
    fontSize: 12.5,
    fontFamily: FONTS.regular,
    marginTop: 2,
  },
  rankPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  rankPillText: {
    fontSize: 10.5,
    fontFamily: FONTS.extrabold,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: FONTS.extrabold,
    letterSpacing: 0.4,
    marginBottom: 8,
    paddingHorizontal: 6,
  },
  card: {
    borderRadius: SYSTEM_RADIUS.xl,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 22,
  },
  themeSegment: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: SYSTEM_RADIUS.pill,
    gap: 4,
  },
  themeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 9,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  themeOptionText: {
    fontSize: 13.5,
    fontFamily: FONTS.extrabold,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  smallDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  dropdownText: {
    fontSize: 13,
    fontFamily: FONTS.bold,
  },
  dropdownMenu: {
    marginTop: 10,
    borderRadius: SYSTEM_RADIUS.md,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  menuSwatch: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  dropdownItemText: {
    fontSize: 13.5,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 30,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 32,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 34,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },
  rowTitle: {
    fontSize: 14.5,
    fontFamily: FONTS.semibold,
  },
  rowSub: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    marginTop: 2,
  },
  pillValue: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  pillValueText: {
    fontSize: 12.5,
    fontFamily: FONTS.extrabold,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: SYSTEM_RADIUS.pill,
    paddingHorizontal: 5,
    paddingVertical: 4,
    gap: 6,
  },
  stepBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    fontSize: 13,
    fontFamily: FONTS.extrabold,
    minWidth: 40,
    textAlign: 'center',
  },
  aboutHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  aboutIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aboutDesc: {
    fontSize: 12.8,
    fontFamily: FONTS.regular,
    lineHeight: 19,
  },
  aboutMetaVal: {
    fontSize: 13,
    fontFamily: FONTS.medium,
  },
  versionText: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    textAlign: 'center',
    marginTop: 2,
  },
});
