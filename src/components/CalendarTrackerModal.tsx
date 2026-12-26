import {
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Footprints,
  Moon,
  Wallet,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS, formatDisplayDate, getLocalDateKey } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';

interface CalendarTrackerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectDate?: (dateKey: string) => void;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

interface CalendarCell {
  key: string | null;
  day: number | null;
  score: number;
}

export function CalendarTrackerModal({
  visible,
  onClose,
  onSelectDate,
}: CalendarTrackerModalProps) {
  const insets = useSafeAreaInsets();
  const {
    theme,
    state,
    todayKey,
    completedWorkouts,
    studyData,
    sleepData,
    expenseData,
    healthData,
    todos,
  } = useSystemStore();

  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState(todayKey);

  useEffect(() => {
    if (visible) {
      setSelectedDay(todayKey);
      setMonthOffset(0);
    }
  }, [todayKey, visible]);

  /**
   * Build explicit 7-column week rows (padded at start AND end) so every weekday
   * header aligns pixel-for-pixel with its column on ALL Android screen widths.
   */
  const { monthLabel, weeks } = useMemo(() => {
    const base = new Date();
    const first = new Date(base.getFullYear(), base.getMonth() + monthOffset, 1);
    const year = first.getFullYear();
    const month = first.getMonth();
    const startWeekday = first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const label = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const flat: CalendarCell[] = [];

    for (let i = 0; i < startWeekday; i++) {
      flat.push({ key: null, day: null, score: 0 });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const key = getLocalDateKey(new Date(year, month, d));
      const log = state.dailyLogs[key];
      let score = 0;
      if (log) score += log.completedCount + log.avoidedCount;
      if (completedWorkouts.some((w) => w.dateKey === key)) score += 2;
      if (studyData.sessions.some((s) => s.dateKey === key)) score += 1;
      if (sleepData.logs.some((s) => s.dateKey === key)) score += 1;
      if (expenseData.entries.some((e) => e.dateKey === key)) score += 1;
      if ((healthData.days[key]?.steps ?? 0) >= healthData.stepGoal) score += 1;
      if (todos.some((t) => t.completed && t.completedDateKey === key)) score += 1;

      flat.push({ key, day: d, score });
    }

    while (flat.length % 7 !== 0) {
      flat.push({ key: null, day: null, score: 0 });
    }

    const rows: CalendarCell[][] = [];
    for (let i = 0; i < flat.length; i += 7) {
      rows.push(flat.slice(i, i + 7));
    }

    return { monthLabel: label, weeks: rows };
  }, [
    completedWorkouts,
    expenseData.entries,
    healthData.days,
    healthData.stepGoal,
    monthOffset,
    sleepData.logs,
    state.dailyLogs,
    studyData.sessions,
    todos,
  ]);

  const summary = useMemo(() => {
    const qLog = state.dailyLogs[selectedDay];
    const wCount = completedWorkouts.filter((w) => w.dateKey === selectedDay).length;
    const focusMins = studyData.sessions
      .filter((s) => s.dateKey === selectedDay)
      .reduce((acc, s) => acc + s.durationMinutes, 0);
    const sleepLog = sleepData.logs.find((s) => s.dateKey === selectedDay);
    const spent = expenseData.entries
      .filter((e) => e.dateKey === selectedDay && e.kind === 'expense')
      .reduce((acc, e) => acc + e.amount, 0);
    const health = healthData.days[selectedDay];
    const todosDone = todos.filter(
      (t) => t.completed && t.completedDateKey === selectedDay,
    ).length;

    return {
      quests: qLog?.completedCount ?? 0,
      restraints: qLog?.avoidedCount ?? 0,
      workouts: wCount,
      focusMins,
      sleepHours: sleepLog?.durationHours ?? 0,
      spent: Math.round(spent),
      steps: health?.steps ?? 0,
      water: health?.waterGlasses ?? 0,
      todosDone,
    };
  }, [
    completedWorkouts,
    expenseData.entries,
    healthData.days,
    selectedDay,
    sleepData.logs,
    state.dailyLogs,
    studyData.sessions,
    todos,
  ]);

  // Theme-matched activity heatmap levels
  const heatColor = (score: number) => {
    if (score === 0) return theme.bgElevated;
    if (score <= 2) return theme.cyanSoft;
    if (score <= 4) {
      return `${theme.cyan}78`;
    }
    return theme.cyan;
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={[styles.backdrop, { backgroundColor: theme.overlay }]}>
        <Pressable style={styles.dismiss} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.glassFillStrong,
              borderColor: theme.border,
              elevation: 16,
              paddingBottom: Math.max(24, insets.bottom + 14),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />

          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              Activity calendar
            </Text>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.bgElevated }]}
              hitSlop={6}
            >
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Month Switcher */}
            <View style={styles.monthRow}>
              <Pressable
                onPress={() => setMonthOffset((m) => m - 1)}
                style={[styles.navBtn, { backgroundColor: theme.bgElevated }]}
                hitSlop={6}
              >
                <ChevronLeft size={18} color={theme.textPrimary} />
              </Pressable>

              <Text style={[styles.monthLabel, { color: theme.textPrimary }]}>
                {monthLabel}
              </Text>

              <Pressable
                onPress={() => setMonthOffset((m) => m + 1)}
                style={[styles.navBtn, { backgroundColor: theme.bgElevated }]}
                hitSlop={6}
              >
                <ChevronRight size={18} color={theme.textPrimary} />
              </Pressable>
            </View>

            {/* Weekday Header (shares exact flex:1 slot math with week rows) */}
            <View style={styles.weekRow}>
              {WEEKDAYS.map((w, i) => (
                <View key={i} style={styles.cellSlot}>
                  <Text style={[styles.weekText, { color: theme.textMuted }]}>
                    {w}
                  </Text>
                </View>
              ))}
            </View>

            {/* Pixel-Perfect 7-Column Heatmap Rows */}
            <View style={styles.calendarBody}>
              {weeks.map((week, rowIdx) => (
                <View key={`row-${rowIdx}`} style={styles.weekRow}>
                  {week.map((cell, colIdx) => {
                    if (!cell.key) {
                      return (
                        <View key={`empty-${rowIdx}-${colIdx}`} style={styles.cellSlot}>
                          <View style={styles.dayCircle} />
                        </View>
                      );
                    }

                    const isSelected = cell.key === selectedDay;
                    const isToday = cell.key === todayKey;
                    const isFull = cell.score >= 5;

                    return (
                      <View key={cell.key} style={styles.cellSlot}>
                        <Pressable
                          onPress={() => setSelectedDay(cell.key!)}
                          style={({ pressed }) => [
                            styles.dayCircle,
                            {
                              backgroundColor: heatColor(cell.score),
                              borderColor: isSelected
                                ? theme.textPrimary
                                : isToday
                                  ? theme.cyan
                                  : 'transparent',
                              borderWidth: isSelected ? 2 : isToday ? 1.6 : 0,
                              transform: [{ scale: pressed ? 0.9 : 1 }],
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayNum,
                              {
                                color: isFull
                                  ? '#FFFFFF'
                                  : theme.textPrimary,
                                fontFamily:
                                  isSelected || isToday || isFull
                                    ? FONTS.extrabold
                                    : FONTS.semibold,
                              },
                            ]}
                          >
                            {cell.day}
                          </Text>
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              ))}
            </View>

            {/* Compact Warmth Legend */}
            <View style={styles.legendRow}>
              <Text style={[styles.legendText, { color: theme.textMuted }]}>Less</Text>
              <View style={[styles.legendDot, { backgroundColor: theme.bgElevated }]} />
              <View style={[styles.legendDot, { backgroundColor: heatColor(1) }]} />
              <View style={[styles.legendDot, { backgroundColor: heatColor(3) }]} />
              <View style={[styles.legendDot, { backgroundColor: heatColor(5) }]} />
              <Text style={[styles.legendText, { color: theme.textMuted }]}>More</Text>
            </View>

            {/* Selected Day Summary */}
            <View style={[styles.summaryCard, { backgroundColor: theme.bgElevated }]}>
              <View style={styles.summaryHead}>
                <Text style={[styles.summaryDate, { color: theme.textPrimary }]}>
                  {formatDisplayDate(selectedDay)}
                </Text>
                {onSelectDate ? (
                  <Pressable
                    onPress={() => {
                      onSelectDate(selectedDay);
                      onClose();
                    }}
                    style={[styles.jumpBtn, { backgroundColor: theme.cyan }]}
                  >
                    <Text style={[styles.jumpText, { color: '#FFFFFF' }]}>
                      Open day
                    </Text>
                  </Pressable>
                ) : null}
              </View>

              <View style={styles.statsWrap}>
                <View style={[styles.statPill, { backgroundColor: theme.card }]}>
                  <CheckCircle2 size={13} color={theme.emerald} />
                  <Text style={[styles.statText, { color: theme.textPrimary }]}>
                    {summary.quests} habits · {summary.todosDone} tasks
                  </Text>
                </View>
                <View style={[styles.statPill, { backgroundColor: theme.card }]}>
                  <Dumbbell size={13} color={theme.cyan} />
                  <Text style={[styles.statText, { color: theme.textPrimary }]}>
                    {summary.workouts} workouts
                  </Text>
                </View>
                <View style={[styles.statPill, { backgroundColor: theme.card }]}>
                  <Brain size={13} color="#0061EF" />
                  <Text style={[styles.statText, { color: theme.textPrimary }]}>
                    {summary.focusMins}m focus
                  </Text>
                </View>
                <View style={[styles.statPill, { backgroundColor: theme.card }]}>
                  <Moon size={13} color={theme.violet} />
                  <Text style={[styles.statText, { color: theme.textPrimary }]}>
                    {summary.sleepHours > 0 ? `${summary.sleepHours}h sleep` : 'No sleep'}
                  </Text>
                </View>
                <View style={[styles.statPill, { backgroundColor: theme.card }]}>
                  <Wallet size={13} color={theme.amber} />
                  <Text style={[styles.statText, { color: theme.textPrimary }]}>
                    {expenseData.currencySymbol}
                    {summary.spent.toLocaleString()}
                  </Text>
                </View>
                <View style={[styles.statPill, { backgroundColor: theme.card }]}>
                  <Footprints size={13} color={theme.emerald} />
                  <Text style={[styles.statText, { color: theme.textPrimary }]}>
                    {summary.steps.toLocaleString()} steps
                  </Text>
                </View>
              </View>
            </View>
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
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
    maxHeight: '88%',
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
  title: { fontSize: 21, fontFamily: FONTS.extrabold, letterSpacing: -0.3 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: { fontSize: 16.5, fontFamily: FONTS.extrabold },
  weekRow: {
    flexDirection: 'row',
    width: '100%',
  },
  cellSlot: {
    flex: 1,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekText: {
    fontSize: 11.5,
    fontFamily: FONTS.extrabold,
    marginBottom: 4,
  },
  calendarBody: {
    marginBottom: 10,
  },
  dayCircle: {
    width: '100%',
    maxWidth: 44,
    aspectRatio: 1,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNum: { fontSize: 13 },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  legendText: { fontSize: 10.5, fontFamily: FONTS.medium },
  legendDot: { width: 10, height: 10, borderRadius: 4 },
  summaryCard: {
    borderRadius: SYSTEM_RADIUS.xl,
    padding: 15,
    marginBottom: 8,
  },
  summaryHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 11,
  },
  summaryDate: { fontSize: 15.5, fontFamily: FONTS.extrabold },
  jumpBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  jumpText: { fontSize: 12, fontFamily: FONTS.extrabold },
  statsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  statText: { fontSize: 12, fontFamily: FONTS.medium },
});
