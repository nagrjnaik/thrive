import { Minus, Moon, Plus, Sparkles, Target } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS, cardElevation, shiftDateKey } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { SleepLog } from '@/types/system';

interface SleepSummaryCardProps {
  logs: SleepLog[];
  targetHours: number;
  todayKey: string;
  onChangeTarget: (hours: number) => void;
}

const WEEKDAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const SleepSummaryCard = memo(function SleepSummaryCard({
  logs,
  targetHours,
  todayKey,
  onChangeTarget,
}: SleepSummaryCardProps) {
  const { theme } = useSystemStore();

  const { avgHours, avgQuality, hitTargetCount, bars } = useMemo(() => {
    const byKey = new Map(logs.map((l) => [l.dateKey, l]));
    const chartBars: Array<{ key: string; day: string; hours: number; hit: boolean }> = [];
    let sumH = 0;
    let sumQ = 0;
    let hits = 0;
    let count = 0;

    for (let i = 6; i >= 0; i--) {
      const k = shiftDateKey(todayKey, i);
      const [y, m, d] = k.split('-').map(Number);
      const day = WEEKDAY[new Date(y, m - 1, d).getDay()];
      const entry = byKey.get(k);
      const hrs = entry?.durationHours ?? 0;
      const hit = hrs >= targetHours;
      if (entry) {
        sumH += hrs;
        sumQ += entry.quality;
        if (hit) hits += 1;
        count += 1;
      }
      chartBars.push({ key: k, day, hours: hrs, hit });
    }

    return {
      avgHours: count > 0 ? sumH / count : 0,
      avgQuality: count > 0 ? sumQ / count : 0,
      hitTargetCount: hits,
      bars: chartBars,
    };
  }, [logs, targetHours, todayKey]);

  const maxH = Math.max(targetHours + 1, 10);

  return (
    <View
      style={[
        styles.card,
        cardElevation(theme.mode),
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.eyebrow, { color: theme.textMuted }]}>LAST 7 NIGHTS</Text>
        <View style={[styles.goalAdjust, { backgroundColor: theme.bgElevated }]}>
          <Pressable onPress={() => onChangeTarget(targetHours - 0.5)} hitSlop={8} style={[styles.goalBtn, { backgroundColor: theme.card }]}>
            <Minus size={11} color={theme.textSecondary} />
          </Pressable>
          <Text style={[styles.goalText, { color: theme.textSecondary }]}>{targetHours}H</Text>
          <Pressable onPress={() => onChangeTarget(targetHours + 0.5)} hitSlop={8} style={[styles.goalBtn, { backgroundColor: theme.card }]}>
            <Plus size={11} color={theme.textSecondary} />
          </Pressable>
        </View>
      </View>

      <View style={[styles.matrix, { borderTopColor: theme.borderSubtle, borderBottomColor: theme.borderSubtle }]}>
        <View style={[styles.cell, { borderRightWidth: 1, borderRightColor: theme.borderSubtle }]}>
          <Moon size={14} color={theme.violet} strokeWidth={2} />
          <Text style={[styles.metricValue, { color: theme.textPrimary }]}>
            {avgHours > 0 ? `${avgHours.toFixed(1)}h` : '—'}
          </Text>
          <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Average</Text>
        </View>

        <View style={[styles.cell, { borderRightWidth: 1, borderRightColor: theme.borderSubtle }]}>
          <Sparkles size={14} color={theme.cyan} strokeWidth={2} />
          <Text style={[styles.metricValue, { color: theme.textPrimary }]}>
            {avgQuality > 0 ? avgQuality.toFixed(1) : '—'}
          </Text>
          <Text style={[styles.metricLabel, { color: theme.textMuted }]}>Quality / 5</Text>
        </View>

        <View style={styles.cell}>
          <Target size={14} color={theme.emerald} strokeWidth={2} />
          <Text style={[styles.metricValue, { color: theme.textPrimary }]}>{hitTargetCount}/7</Text>
          <Text style={[styles.metricLabel, { color: theme.textMuted }]}>On target</Text>
        </View>
      </View>

      {/* Architectural 7-Night Chart */}
      <View style={styles.chartRow}>
        {bars.map((b) => {
          const pct = Math.min(100, Math.round((b.hours / maxH) * 100));
          return (
            <View key={b.key} style={styles.barCol}>
              <Text style={[styles.barHours, { color: theme.textMuted }]}>
                {b.hours > 0 ? b.hours.toFixed(0) : ''}
              </Text>
              <View style={[styles.barTrack, { backgroundColor: theme.bgElevated }]}>
                <View
                  style={[
                    styles.barFill,
                    {
                      height: `${b.hours > 0 ? Math.max(10, pct) : 0}%`,
                      backgroundColor: b.hit ? theme.emerald : theme.cyan,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.barDay, { color: theme.textMuted }]}>{b.day}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { borderRadius: SYSTEM_RADIUS.xl, borderWidth: 1, paddingTop: 15, overflow: 'hidden' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingBottom: 13 },
  eyebrow: { fontSize: 9.5, fontFamily: FONTS.monoBold, letterSpacing: 1.1 },
  goalAdjust: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: SYSTEM_RADIUS.pill, paddingHorizontal: 5, paddingVertical: 4 },
  goalBtn: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  goalText: { fontSize: 10.5, fontFamily: FONTS.monoBold, paddingHorizontal: 4 },
  matrix: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1 },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 14, gap: 3 },
  metricValue: { fontSize: 21, fontFamily: FONTS.display, letterSpacing: -0.6 },
  metricLabel: { fontSize: 11, fontFamily: FONTS.medium },
  chartRow: { flexDirection: 'row', paddingHorizontal: 18, paddingTop: 14, paddingBottom: 16, gap: 8 },
  barCol: { flex: 1, alignItems: 'center', gap: 5 },
  barHours: { fontSize: 9.5, fontFamily: FONTS.monoBold, height: 13 },
  barTrack: { width: 14, height: 64, borderRadius: 7, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', borderRadius: 7 },
  barDay: { fontSize: 9.5, fontFamily: FONTS.monoBold },
});
