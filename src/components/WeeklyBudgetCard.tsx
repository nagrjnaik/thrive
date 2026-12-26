import { Clock, Pencil, Zap } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSystemStore } from '@/store/useSystemStore';
import {
  formatMoney,
  getQuickDeductPresets,
  getWeekWindow,
} from '@/theme/financeHelpers';
import { SYSTEM_RADIUS, cardElevation } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { ExpenseEntry } from '@/types/system';

interface WeeklyBudgetCardProps {
  entries: ExpenseEntry[];
  weeklyBudget: number;
  currencySymbol: string;
  todayKey: string;
  weekStartsOn: 'monday' | 'sunday';
  onEditBudget: () => void;
  onQuickDeduct: (amount: number) => void;
}

export const WeeklyBudgetCard = memo(function WeeklyBudgetCard({
  entries,
  weeklyBudget,
  currencySymbol,
  todayKey,
  weekStartsOn,
  onEditBudget,
  onQuickDeduct,
}: WeeklyBudgetCardProps) {
  const { theme } = useSystemStore();
  const week = useMemo(() => getWeekWindow(todayKey, weekStartsOn), [todayKey, weekStartsOn]);

  const { weekSpent, dailyTotals, maxDaySpend } = useMemo(() => {
    const map: Record<string, number> = {};
    let total = 0;
    const valid = new Set(week.dateKeys);
    for (const e of entries) {
      if (e.kind === 'expense' && valid.has(e.dateKey)) {
        map[e.dateKey] = (map[e.dateKey] ?? 0) + e.amount;
        total += e.amount;
      }
    }
    const totals = week.dateKeys.map((k) => Math.round(map[k] ?? 0));
    return { weekSpent: Math.round(total), dailyTotals: totals, maxDaySpend: Math.max(weeklyBudget / 4, ...totals, 1) };
  }, [entries, week.dateKeys, weeklyBudget]);

  const remaining = weeklyBudget - weekSpent;
  const pctLeft = weeklyBudget > 0 ? Math.round(Math.max(0, (remaining / weeklyBudget) * 100)) : 0;
  const barFillPct = weeklyBudget > 0 ? Math.min(100, Math.max(0, (remaining / weeklyBudget) * 100)) : 0;
  const isOver = remaining < 0;
  const isLow = !isOver && pctLeft <= 25;
  const safePerDay = remaining > 0 ? Math.floor(remaining / Math.max(1, week.daysLeftToReset)) : 0;
  const statusColor = isOver ? theme.rose : isLow ? theme.amber : theme.emerald;
  const quickPresets = useMemo(() => getQuickDeductPresets(weeklyBudget), [weeklyBudget]);

  return (
    <View
      style={[
        styles.card,
        cardElevation(theme.mode),
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <Text style={[styles.eyebrow, { color: theme.textMuted }]}>
            WEEKLY ALLOWANCE
          </Text>
          <Pressable
            onPress={onEditBudget}
            style={[styles.editBtn, { backgroundColor: theme.bgElevated }]}
            hitSlop={6}
          >
            <Pencil size={9.5} color={theme.cyan} />
            <Text style={[styles.editText, { color: theme.cyan }]}>
              {formatMoney(weeklyBudget, currencySymbol)}
            </Text>
          </Pressable>
        </View>

        <View style={[styles.pctPill, { backgroundColor: `${statusColor}18` }]}>
          <Text style={[styles.pctText, { color: statusColor }]}>
            {isOver ? 'OVER CAP' : `${pctLeft}% LEFT`}
          </Text>
        </View>
      </View>

      <Text style={[styles.remainingVal, { color: isOver ? theme.rose : theme.textPrimary }]}>
        {formatMoney(remaining, currencySymbol)}
      </Text>
      <Text style={[styles.spentSub, { color: theme.textMuted }]}>
        {isOver ? 'over budget · ' : 'remaining · '}
        {formatMoney(weekSpent, currencySymbol)} spent
      </Text>

      <View style={[styles.track, { backgroundColor: theme.bgElevated }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${isOver ? 100 : Math.max(pctLeft > 0 ? 4 : 0, barFillPct)}%`,
              backgroundColor: statusColor,
            },
          ]}
        />
      </View>

      <View style={[styles.insightsRow, { backgroundColor: theme.bgElevated }]}>
        <View style={styles.insightItem}>
          <Clock size={12} color={theme.textSecondary} />
          <Text style={[styles.insightText, { color: theme.textPrimary }]}>
            {week.resetLabel}
          </Text>
        </View>
        <View style={[styles.vDivider, { backgroundColor: theme.borderStrong }]} />
        <View style={styles.insightItem}>
          <Zap size={12} color={theme.cyan} />
          <Text style={[styles.insightText, { color: theme.textPrimary }]}>
            {isOver ? 'Pause spends' : `${formatMoney(safePerDay, currencySymbol)}/day`}
          </Text>
        </View>
      </View>

      <View style={styles.daysRow}>
        {week.dateKeys.map((k, idx) => {
          const val = dailyTotals[idx];
          const isToday = k === todayKey;
          const hPct = val > 0 ? Math.min(100, Math.max(18, (val / maxDaySpend) * 100)) : 0;
          return (
            <View key={k} style={styles.dayCol}>
              <View style={[styles.dayBarTrack, { backgroundColor: theme.bgElevated }]}>
                <View
                  style={[
                    styles.dayBarFill,
                    {
                      height: `${hPct}%`,
                      backgroundColor: isToday ? theme.cyan : theme.rose,
                      opacity: val > 0 ? 0.9 : 0,
                    },
                  ]}
                />
              </View>
              <Text
                style={[
                  styles.dayLbl,
                  { color: isToday ? theme.textPrimary : theme.textMuted },
                  isToday && { fontFamily: FONTS.monoBold },
                ]}
              >
                {week.dayLabels[idx]}
              </Text>
            </View>
          );
        })}
      </View>

      <View style={styles.quickRow}>
        <Text style={[styles.quickLbl, { color: theme.textMuted }]}>DEDUCT</Text>
        <View style={styles.quickChips}>
          {quickPresets.map((amt) => (
            <Pressable
              key={amt}
              onPress={() => onQuickDeduct(amt)}
              style={({ pressed }) => [
                styles.quickChip,
                { backgroundColor: theme.roseSoft },
                pressed && { opacity: 0.72 },
              ]}
            >
              <Text style={[styles.quickChipText, { color: theme.rose }]}>
                −{currencySymbol}{amt}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: SYSTEM_RADIUS.xl,
    borderWidth: 1,
    padding: 18,
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  titleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eyebrow: { fontSize: 9.5, fontFamily: FONTS.monoBold, letterSpacing: 1.1 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  editText: { fontSize: 10, fontFamily: FONTS.monoBold },
  pctPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: SYSTEM_RADIUS.pill },
  pctText: { fontSize: 9.5, fontFamily: FONTS.monoBold, letterSpacing: 0.5 },
  remainingVal: {
    fontSize: 32,
    fontFamily: FONTS.display,
    letterSpacing: -1.1,
    fontVariant: ['tabular-nums'],
  },
  spentSub: { fontSize: 12, fontFamily: FONTS.regular, marginTop: 1, marginBottom: 12 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden', marginBottom: 12 },
  fill: { height: '100%', borderRadius: 3 },
  insightsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: SYSTEM_RADIUS.md,
    paddingVertical: 9,
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  insightItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  vDivider: { width: 1, height: 14 },
  insightText: { fontSize: 11, fontFamily: FONTS.monoBold },
  daysRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 14 },
  dayCol: { flex: 1, alignItems: 'center', gap: 5 },
  dayBarTrack: { width: 14, height: 36, borderRadius: 7, justifyContent: 'flex-end', overflow: 'hidden' },
  dayBarFill: { width: '100%', borderRadius: 7 },
  dayLbl: { fontSize: 9.5, fontFamily: FONTS.mono },
  quickRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  quickLbl: { fontSize: 9.5, fontFamily: FONTS.monoBold, letterSpacing: 1 },
  quickChips: { flexDirection: 'row', gap: 6 },
  quickChip: { paddingHorizontal: 10, paddingVertical: 6.5, borderRadius: SYSTEM_RADIUS.pill },
  quickChipText: { fontSize: 11, fontFamily: FONTS.monoBold },
});
