import { Minus, Plus } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS, cardElevation, shiftDateKey } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { StudySession } from '@/types/system';

interface StudySummaryCardProps {
  todayMinutes: number;
  dailyGoalMinutes: number;
  sessions: StudySession[];
  todayKey: string;
  onChangeGoal: (minutes: number) => void;
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export const StudySummaryCard = memo(function StudySummaryCard({
  todayMinutes,
  dailyGoalMinutes,
  sessions,
  todayKey,
  onChangeGoal,
}: StudySummaryCardProps) {
  const { theme } = useSystemStore();
  const progress = Math.min(1, dailyGoalMinutes > 0 ? todayMinutes / dailyGoalMinutes : 0);

  const { weekMinutes, weekCount } = useMemo(() => {
    const keys = new Set<string>();
    for (let i = 0; i < 7; i++) keys.add(shiftDateKey(todayKey, i));
    let total = 0;
    let count = 0;
    for (const s of sessions) {
      if (keys.has(s.dateKey)) {
        total += s.durationMinutes;
        count += 1;
      }
    }
    return { weekMinutes: total, weekCount: count };
  }, [sessions, todayKey]);

  return (
    <View
      style={[
        styles.card,
        cardElevation(theme.mode),
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.eyebrow, { color: theme.textMuted }]}>TODAY’S FOCUS</Text>
        <View style={[styles.goalAdjust, { backgroundColor: theme.bgElevated }]}>
          <Pressable
            onPress={() => onChangeGoal(dailyGoalMinutes - 15)}
            hitSlop={8}
            style={[styles.goalBtn, { backgroundColor: theme.card }]}
          >
            <Minus size={11} color={theme.textSecondary} />
          </Pressable>
          <Text style={[styles.goalText, { color: theme.textSecondary }]}>
            {formatDuration(dailyGoalMinutes)}
          </Text>
          <Pressable
            onPress={() => onChangeGoal(dailyGoalMinutes + 15)}
            hitSlop={8}
            style={[styles.goalBtn, { backgroundColor: theme.card }]}
          >
            <Plus size={11} color={theme.textSecondary} />
          </Pressable>
        </View>
      </View>

      <View style={styles.heroRow}>
        <Text style={[styles.heroValue, { color: theme.textPrimary }]}>
          {formatDuration(todayMinutes)}
        </Text>
        <Text style={[styles.percentText, { color: progress >= 1 ? theme.emerald : theme.cyan }]}>
          {Math.round(progress * 100)}%
        </Text>
      </View>

      <View style={[styles.track, { backgroundColor: theme.bgElevated }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${Math.max(progress > 0 ? 4 : 0, Math.round(progress * 100))}%`,
              backgroundColor: progress >= 1 ? theme.emerald : theme.cyan,
            },
          ]}
        />
      </View>

      <View style={styles.footerRow}>
        <Text style={[styles.footerText, { color: theme.textMuted }]}>
          7D TOTAL{' '}
          <Text style={{ color: theme.textPrimary, fontFamily: FONTS.monoBold }}>
            {formatDuration(weekMinutes).toUpperCase()}
          </Text>
        </Text>
        <Text style={[styles.footerText, { color: theme.textMuted }]}>
          <Text style={{ color: theme.textPrimary, fontFamily: FONTS.monoBold }}>
            {weekCount}
          </Text>{' '}
          {weekCount === 1 ? 'SESSION' : 'SESSIONS'}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { borderRadius: SYSTEM_RADIUS.xl, borderWidth: 1, padding: 18 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  eyebrow: { fontSize: 9.5, fontFamily: FONTS.monoBold, letterSpacing: 1.1 },
  goalAdjust: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: SYSTEM_RADIUS.pill, paddingHorizontal: 5, paddingVertical: 4 },
  goalBtn: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  goalText: { fontSize: 10.5, fontFamily: FONTS.monoBold, paddingHorizontal: 4 },
  heroRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 },
  heroValue: { fontSize: 34, fontFamily: FONTS.display, letterSpacing: -1 },
  percentText: { fontSize: 14, fontFamily: FONTS.monoBold },
  track: { height: 6, borderRadius: 3, overflow: 'hidden', marginBottom: 13 },
  fill: { height: '100%', borderRadius: 3 },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between' },
  footerText: { fontSize: 10, fontFamily: FONTS.mono, letterSpacing: 0.5 },
});
