import { Download, Flame, RotateCcw, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useConfirm } from '@/components/ConfirmDialog';
import { StatRadarChart } from '@/components/StatRadarChart';
import { useSystemStore } from '@/store/useSystemStore';
import { computeWeeklyQuota, getActiveDateSet } from '@/theme/habitHelpers';
import { SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { PlayerStats } from '@/types/system';

interface ProfileModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ProfileModal({ visible, onClose }: ProfileModalProps) {
  const insets = useSafeAreaInsets();
  const {
    state,
    theme,
    todayKey,
    settingsData,
    expenseData,
    completedWorkouts,
    studyData,
    sleepData,
    todos,
    setPlayerName,
    resetAllData,
  } = useSystemStore();

  const [nameInput, setNameInput] = useState(state.playerName);
  const { confirm, notify } = useConfirm();

  useEffect(() => {
    if (visible) setNameInput(state.playerName);
  }, [state.playerName, visible]);

  const activeDates = useMemo(
    () =>
      getActiveDateSet({
        dailyLogs: state.dailyLogs,
        completedWorkouts,
        studySessions: studyData.sessions,
        sleepLogs: sleepData.logs,
        todos,
      }),
    [completedWorkouts, sleepData.logs, state.dailyLogs, studyData.sessions, todos],
  );

  const quota = useMemo(
    () =>
      computeWeeklyQuota({
        todayKey,
        activeDates,
        quotaDays: settingsData.weeklyQuotaDays ?? 5,
        weekStartsOn: expenseData.weekStartsOn,
      }),
    [activeDates, expenseData.weekStartsOn, settingsData.weeklyQuotaDays, todayKey],
  );

  // Real lifetime log counts per life area (Body, Mind, Health, Habits, Money)
  const lifeCounts = useMemo<PlayerStats>(() => {
    const counts: PlayerStats = { STR: 0, INT: 0, VIT: 0, DIS: 0, FIN: 0 };
    for (const log of Object.values(state.dailyLogs)) {
      for (const entry of Object.values(log.quests)) {
        if (entry.status === 'completed' || entry.status === 'avoided') {
          counts[entry.stat] = (counts[entry.stat] ?? 0) + 1;
        }
      }
    }
    for (const w of completedWorkouts) counts[w.stat] += 1;
    for (const s of studyData.sessions) counts[s.stat] += 1;
    counts.VIT += sleepData.logs.length;
    counts.FIN += expenseData.entries.length;
    for (const t of todos) {
      if (t.completed) counts[t.stat] += 1;
    }
    return counts;
  }, [
    completedWorkouts,
    expenseData.entries.length,
    sleepData.logs.length,
    state.dailyLogs,
    studyData.sessions,
    todos,
  ]);

  const lifetime = useMemo(() => {
    let habitsDone = 0;
    let stayedClean = 0;
    for (const log of Object.values(state.dailyLogs)) {
      habitsDone += log.completedCount;
      stayedClean += log.avoidedCount;
    }
    const totalFocusMins = studyData.sessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    return {
      habitsDone,
      stayedClean,
      workoutsDone: completedWorkouts.length,
      focusHours: totalFocusMins >= 60 ? `${(totalFocusMins / 60).toFixed(1)}h` : `${totalFocusMins}m`,
      nightsLogged: sleepData.logs.length,
      expensesLogged: expenseData.entries.length,
    };
  }, [
    completedWorkouts.length,
    expenseData.entries.length,
    sleepData.logs.length,
    state.dailyLogs,
    studyData.sessions,
  ]);

  const handleSaveName = () => {
    const trimmed = nameInput.trim();
    if (trimmed && trimmed !== state.playerName) setPlayerName(trimmed);
    else setNameInput(state.playerName);
  };

  const handleExportJson = async () => {
    try {
      await Share.share({
        title: 'Thrive Backup',
        message: JSON.stringify(state, null, 2),
      });
    } catch {
      notify('Export cancelled', 'Could not share backup data.');
    }
  };

  const handleConfirmReset = () => {
    confirm({
      title: 'Reset all data?',
      message:
        'This clears all your habits, streaks, workouts, focus sessions, sleep logs, and spending records.',
      confirmText: 'Reset all',
      cancelText: 'Cancel',
      tone: 'destructive',
      onConfirm: async () => {
        await resetAllData();
        onClose();
      },
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.backdrop, { backgroundColor: theme.overlay }]}>
        <Pressable style={styles.dismissArea} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.glassFillStrong,
              borderColor: theme.border,
              elevation: 16,
              paddingBottom: Math.max(24, insets.bottom + 16),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />

          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              Your overview
            </Text>
            <Pressable
              onPress={() => {
                handleSaveName();
                onClose();
              }}
              style={[styles.closeBtn, { backgroundColor: theme.bgElevated }]}
              hitSlop={8}
            >
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Profile Name & Weekly Streak Summary */}
            <View style={[styles.profileCard, { backgroundColor: theme.bgElevated }]}>
              <View style={styles.profileLeft}>
                <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>
                  Display name
                </Text>
                <TextInput
                  value={nameInput}
                  onChangeText={setNameInput}
                  onBlur={handleSaveName}
                  onSubmitEditing={handleSaveName}
                  placeholder="Your name"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.nameInput, { color: theme.textPrimary }]}
                  maxLength={24}
                  returnKeyType="done"
                />
                <Text style={[styles.subText, { color: theme.textSecondary }]}>
                  {quota.activeThisWeek} / {quota.quotaDays} days this week
                </Text>
              </View>

              <View style={[styles.streakPill, { backgroundColor: theme.cyanSoft }]}>
                <Flame size={16} color={theme.cyan} />
                <Text style={[styles.streakNum, { color: theme.cyan }]}>
                  {quota.weekStreak} wk
                </Text>
                <Text style={[styles.streakLbl, { color: theme.textSecondary }]}>
                  streak
                </Text>
              </View>
            </View>

            {/* Real-Life Balance Chart (Body / Mind / Health / Habits / Money) */}
            <View style={[styles.sectionCard, { backgroundColor: theme.bgElevated }]}>
              <Text style={[styles.sectionLabel, { color: theme.textSecondary }]}>
                Life balance (total logs)
              </Text>
              <StatRadarChart stats={lifeCounts} size={240} />
            </View>

            {/* Lifetime Progress Grid */}
            <Text style={[styles.gridTitle, { color: theme.textSecondary }]}>
              Progress so far
            </Text>
            <View style={styles.statsGrid}>
              {[
                { val: quota.totalActiveDays, lbl: 'Active days' },
                { val: lifetime.habitsDone, lbl: 'Habits done' },
                { val: lifetime.stayedClean, lbl: 'Stayed clean' },
                { val: lifetime.workoutsDone, lbl: 'Workouts' },
                { val: lifetime.focusHours, lbl: 'Deep work' },
                { val: lifetime.nightsLogged, lbl: 'Nights slept' },
              ].map((item) => (
                <View key={item.lbl} style={[styles.gridCell, { backgroundColor: theme.bgElevated }]}>
                  <Text style={[styles.gridVal, { color: theme.textPrimary }]}>{item.val}</Text>
                  <Text style={[styles.gridLbl, { color: theme.textMuted }]}>{item.lbl}</Text>
                </View>
              ))}
            </View>

            {/* Data Actions */}
            <Text style={[styles.gridTitle, { color: theme.textSecondary }]}>
              Data & backup
            </Text>
            <View style={styles.actionsRow}>
              <Pressable onPress={handleExportJson} style={[styles.exportBtn, { backgroundColor: theme.cyanSoft }]}>
                <Download size={15} color={theme.cyan} />
                <Text style={[styles.exportText, { color: theme.cyan }]}>Export JSON</Text>
              </Pressable>
              <Pressable onPress={handleConfirmReset} style={[styles.resetBtn, { backgroundColor: theme.roseSoft }]}>
                <RotateCcw size={15} color={theme.rose} />
                <Text style={[styles.resetText, { color: theme.rose }]}>Reset data</Text>
              </Pressable>
            </View>

            <Text style={[styles.footerHint, { color: theme.textMuted }]}>
              {lifetime.expensesLogged} finance entries saved locally on this device.
            </Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  dismissArea: { flex: 1 },
  sheet: {
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '90%',
  },
  handle: { width: 40, height: 4.5, borderRadius: 3, alignSelf: 'center', marginBottom: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  title: { fontSize: 21, fontFamily: FONTS.extrabold, letterSpacing: -0.3 },
  closeBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingBottom: 12 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: SYSTEM_RADIUS.xl,
    padding: 16,
    marginBottom: 14,
    gap: 12,
  },
  profileLeft: { flex: 1 },
  fieldLabel: { fontSize: 11, fontFamily: FONTS.medium, marginBottom: 2 },
  nameInput: { fontSize: 19, fontFamily: FONTS.extrabold, paddingVertical: 2 },
  subText: { fontSize: 12.5, fontFamily: FONTS.regular, marginTop: 2 },
  streakPill: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: SYSTEM_RADIUS.lg,
    gap: 1,
  },
  streakNum: { fontSize: 14, fontFamily: FONTS.extrabold },
  streakLbl: { fontSize: 10, fontFamily: FONTS.medium },
  sectionCard: {
    borderRadius: SYSTEM_RADIUS.xl,
    paddingTop: 14,
    paddingBottom: 8,
    paddingHorizontal: 12,
    marginBottom: 18,
  },
  sectionLabel: { fontSize: 12.5, fontFamily: FONTS.bold, paddingHorizontal: 4, marginBottom: 2 },
  gridTitle: { fontSize: 12.5, fontFamily: FONTS.bold, marginBottom: 9, paddingHorizontal: 2 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  gridCell: {
    width: '31.5%',
    flexGrow: 1,
    borderRadius: SYSTEM_RADIUS.md,
    paddingVertical: 13,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  gridVal: { fontSize: 16.5, fontFamily: FONTS.extrabold, marginBottom: 2 },
  gridLbl: { fontSize: 10.5, fontFamily: FONTS.medium },
  actionsRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: SYSTEM_RADIUS.pill,
    paddingVertical: 13,
  },
  exportText: { fontSize: 13, fontFamily: FONTS.extrabold },
  resetBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: SYSTEM_RADIUS.pill,
    paddingVertical: 13,
  },
  resetText: { fontSize: 13, fontFamily: FONTS.extrabold },
  footerHint: { fontSize: 11.5, fontFamily: FONTS.regular, textAlign: 'center' },
});
