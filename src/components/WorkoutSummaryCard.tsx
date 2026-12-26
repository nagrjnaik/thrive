import { Award, CheckCircle2, Dumbbell } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS, cardElevation, shiftDateKey } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import { computeSessionVolume, countCompletedSets } from '@/theme/workoutTemplates';
import type { WeightUnit, WorkoutSession } from '@/types/system';

interface WorkoutSummaryCardProps {
  sessions: WorkoutSession[];
  personalRecordCount: number;
  weightUnit: WeightUnit;
  todayKey: string;
  onToggleUnit: () => void;
}

export const WorkoutSummaryCard = memo(function WorkoutSummaryCard({
  sessions,
  personalRecordCount,
  weightUnit,
  todayKey,
  onToggleUnit,
}: WorkoutSummaryCardProps) {
  const { theme } = useSystemStore();

  const { weekSessions, weekSets, weekLifted } = useMemo(() => {
    const validKeys = new Set<string>();
    for (let i = 0; i < 7; i++) validKeys.add(shiftDateKey(todayKey, i));
    let count = 0;
    let sets = 0;
    let lifted = 0;
    for (const s of sessions) {
      if (validKeys.has(s.dateKey)) {
        count += 1;
        sets += countCompletedSets(s);
        lifted += computeSessionVolume(s);
      }
    }
    return { weekSessions: count, weekSets: sets, weekLifted: lifted };
  }, [sessions, todayKey]);

  const liftedHint =
    weekLifted >= 1000
      ? `${(weekLifted / 1000).toFixed(1)}k ${weightUnit} lifted`
      : weekLifted > 0
        ? `${weekLifted} ${weightUnit} lifted`
        : null;

  return (
    <View
      style={[
        styles.card,
        cardElevation(theme.mode),
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.eyebrow, { color: theme.textMuted }]}>
          LAST 7 DAYS{liftedHint ? ` · ${liftedHint.toUpperCase()}` : ''}
        </Text>
        <Pressable
          onPress={onToggleUnit}
          style={[styles.unitPill, { backgroundColor: theme.bgElevated }]}
          hitSlop={6}
        >
          <Text style={[styles.unitText, { color: weightUnit === 'kg' ? theme.cyan : theme.textMuted }]}>
            KG
          </Text>
          <Text style={[styles.unitSlash, { color: theme.textMuted }]}>/</Text>
          <Text style={[styles.unitText, { color: weightUnit === 'lb' ? theme.cyan : theme.textMuted }]}>
            LB
          </Text>
        </Pressable>
      </View>

      <View style={[styles.matrix, { borderTopColor: theme.borderSubtle }]}>
        <View style={[styles.cell, { borderRightWidth: 1, borderRightColor: theme.borderSubtle }]}>
          <Dumbbell size={15} color={theme.cyan} strokeWidth={2} />
          <Text style={[styles.metricValue, { color: theme.textPrimary }]}>{weekSessions}</Text>
          <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Sessions</Text>
        </View>

        <View style={[styles.cell, { borderRightWidth: 1, borderRightColor: theme.borderSubtle }]}>
          <CheckCircle2 size={15} color={theme.amber} strokeWidth={2} />
          <Text style={[styles.metricValue, { color: theme.textPrimary }]}>{weekSets}</Text>
          <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Sets done</Text>
        </View>

        <View style={styles.cell}>
          <Award size={15} color={theme.emerald} strokeWidth={2} />
          <Text style={[styles.metricValue, { color: theme.textPrimary }]}>{personalRecordCount}</Text>
          <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Best lifts</Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: SYSTEM_RADIUS.xl,
    borderWidth: 1,
    paddingTop: 15,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 13,
  },
  eyebrow: { fontSize: 9.5, fontFamily: FONTS.monoBold, letterSpacing: 1.1 },
  unitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  unitText: { fontSize: 10, fontFamily: FONTS.monoBold, letterSpacing: 0.5 },
  unitSlash: { fontSize: 10, fontFamily: FONTS.mono },
  matrix: { flexDirection: 'row', borderTopWidth: 1 },
  cell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 15,
    gap: 4,
  },
  metricValue: { fontSize: 22, fontFamily: FONTS.display, letterSpacing: -0.6 },
  metricLabel: { fontSize: 11, fontFamily: FONTS.medium },
});
