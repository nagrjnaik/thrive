import { Clock, Leaf, Pencil, Repeat, Zap } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSystemStore } from '@/store/useSystemStore';
import {
  computePreviousWeekRollover,
  computeWeeklyPace,
  countNoSpendDays,
  getMonthKey,
  getQuickDeductPresets,
  getWeekWindow,
  maskMoney,
} from '@/theme/financeHelpers';
import { SYSTEM_RADIUS, cardElevation } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { ExpenseEntry } from '@/types/system';

interface WeeklyBudgetCardProps {
  entries: ExpenseEntry[];
  weeklyBudget: number;
  rolloverEnabled?: boolean;
  hideAmounts?: boolean;
  currencySymbol: string;
  todayKey: string;
  weekStartsOn: 'monday' | 'sunday';
  onEditBudget: () => void;
  onToggleRollover?: () => void;
  onQuickDeduct: (amount: number) => void;
}

export const WeeklyBudgetCard = memo(function WeeklyBudgetCard({
  entries,
  weeklyBudget,
  rolloverEnabled = false,
  hideAmounts = false,
  currencySymbol,
  todayKey,
  weekStartsOn,
  onEditBudget,
  onToggleRollover,
  onQuickDeduct,
}: WeeklyBudgetCardProps) {
  const { theme } = useSystemStore();
  const fmt = (n: number) => maskMoney(n, currencySymbol, hideAmounts);
  const week = useMemo(() => getWeekWindow(todayKey, weekStartsOn), [todayKey, weekStartsOn]);

  const rolloverBonus = useMemo(
    () =>
      rolloverEnabled
        ? computePreviousWeekRollover(entries, weeklyBudget, todayKey, weekStartsOn)
        : 0,
    [entries, rolloverEnabled, todayKey, weekStartsOn, weeklyBudget],
  );
  const effectiveBudget = weeklyBudget + rolloverBonus;

  const noSpendDays = useMemo(
    () => countNoSpendDays(entries, getMonthKey(todayKey), todayKey),
    [entries, todayKey],
  );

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
    return { weekSpent: Math.round(total), dailyTotals: totals, maxDaySpend: Math.max(effectiveBudget / 4, ...totals, 1) };
  }, [effectiveBudget, entries, week.dateKeys]);

  const remaining = effectiveBudget - weekSpent;
  const pctLeft = effectiveBudget > 0 ? Math.round(Math.max(0, (remaining / effectiveBudget) * 100)) : 0;
  const barFillPct = effectiveBudget > 0 ? Math.min(100, Math.max(0, (remaining / effectiveBudget) * 100)) : 0;
  const pace = computeWeeklyPace(weekSpent, effectiveBudget, week.daysElapsedIncludingToday);
  const isOver = remaining < 0;
  const isLow = !isOver && (pctLeft <= 25 || pace.isBurningFast);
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
              {fmt(effectiveBudget)}
            </Text>
          </Pressable>
        </View>

        <View style={[styles.pctPill, { backgroundColor: `${statusColor}18` }]}>
          <Text style={[styles.pctText, { color: statusColor }]}>
            {isOver ? 'OVER CAP' : pace.isBurningFast ? 'FAST PACE' : `${pctLeft}% LEFT`}
          </Text>
        </View>
      </View>

      <Text style={[styles.remainingVal, { color: isOver ? theme.rose : theme.textPrimary }]}>
        {fmt(remaining)}
      </Text>
      <Text style={[styles.spentSub, { color: theme.textMuted }]}>
        {isOver ? 'over budget · ' : 'remaining · '}
        {fmt(weekSpent)} spent
        {rolloverBonus > 0 ? ` · incl. ${fmt(rolloverBonus)} rollover` : ''}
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
            {isOver ? 'Pause spends' : `${fmt(safePerDay)}/day`}
          </Text>
        </View>
      </View>

      {/* No-Spend Days & Rollover Pill Row */}
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: SYSTEM_RADIUS.pill, backgroundColor: theme.emeraldSoft }}>
          <Leaf size={11} color={theme.emerald} />
          <Text style={{ fontSize: 10, fontFamily: FONTS.monoBold, color: theme.emerald }}>
            {noSpendDays} NO-SPEND {noSpendDays === 1 ? 'DAY' : 'DAYS'}
          </Text>
        </View>
        {onToggleRollover ? (
          <Pressable
            onPress={onToggleRollover}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: SYSTEM_RADIUS.pill,
              backgroundColor: rolloverEnabled ? theme.cyanSoft : theme.bgElevated,
            }}
          >
            <Repeat size={10.5} color={rolloverEnabled ? theme.cyan : theme.textMuted} />
            <Text style={{ fontSize: 10, fontFamily: FONTS.monoBold, color: rolloverEnabled ? theme.cyan : theme.textMuted }}>
              ROLLOVER {rolloverEnabled ? 'ON' : 'OFF'}
            </Text>
          </Pressable>
        ) : null}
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
