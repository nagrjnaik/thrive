import { Minus, Plus } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS, shiftDateKey } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { ExpenseEntry } from '@/types/system';

interface ExpenseSummaryCardProps {
  todaySpent: number;
  dailyBudget: number;
  currencySymbol: string;
  entries: ExpenseEntry[];
  todayKey: string;
  onChangeBudget: (amount: number) => void;
  onCycleCurrency: () => void;
}

export function ExpenseSummaryCard({
  todaySpent,
  dailyBudget,
  currencySymbol,
  entries,
  todayKey,
  onChangeBudget,
  onCycleCurrency,
}: ExpenseSummaryCardProps) {
  const { theme } = useSystemStore();
  const clamped = Math.min(1, dailyBudget > 0 ? todaySpent / dailyBudget : 0);
  const isOver = todaySpent > dailyBudget;

  const { weekSpent, weekIncome, topCategories } = useMemo(() => {
    const keys = new Set<string>();
    for (let i = 0; i < 7; i++) keys.add(shiftDateKey(todayKey, i));
    let spent = 0;
    let income = 0;
    const byCat: Record<string, number> = {};

    for (const e of entries) {
      if (keys.has(e.dateKey)) {
        if (e.kind === 'expense') {
          spent += e.amount;
          byCat[e.category] = (byCat[e.category] ?? 0) + e.amount;
        } else {
          income += e.amount;
        }
      }
    }

    const sortedCats = Object.entries(byCat)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([cat, amount]) => ({ cat, amount: Math.round(amount) }));

    return { weekSpent: Math.round(spent), weekIncome: Math.round(income), topCategories: sortedCats };
  }, [entries, todayKey]);

  const budgetStep = dailyBudget >= 500 ? 100 : 25;

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={styles.headerRow}>
        <View style={styles.leftHead}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>Today’s spend</Text>
          <Pressable onPress={onCycleCurrency} style={[styles.currencyPill, { backgroundColor: theme.amberSoft }]} hitSlop={6}>
            <Text style={[styles.currencyText, { color: theme.amber }]}>{currencySymbol}</Text>
          </Pressable>
        </View>

        <View style={[styles.budgetAdjust, { backgroundColor: theme.cardElevated }]}>
          <Pressable onPress={() => onChangeBudget(dailyBudget - budgetStep)} hitSlop={8} style={[styles.adjustBtn, { backgroundColor: theme.bgElevated }]}>
            <Minus size={12} color={theme.textSecondary} />
          </Pressable>
          <Text style={[styles.budgetText, { color: theme.textSecondary }]}>
            Cap {currencySymbol}{dailyBudget.toLocaleString()}
          </Text>
          <Pressable onPress={() => onChangeBudget(dailyBudget + budgetStep)} hitSlop={8} style={[styles.adjustBtn, { backgroundColor: theme.bgElevated }]}>
            <Plus size={12} color={theme.textSecondary} />
          </Pressable>
        </View>
      </View>

      <View style={styles.heroRow}>
        <Text style={[styles.heroValue, { color: isOver ? theme.rose : theme.textPrimary }]}>
          {currencySymbol}{todaySpent.toLocaleString()}
        </Text>
        <Text style={[styles.statusText, { color: isOver ? theme.rose : theme.emerald }]}>
          {isOver
            ? `${currencySymbol}${Math.round(todaySpent - dailyBudget).toLocaleString()} over`
            : `${currencySymbol}${Math.round(dailyBudget - todaySpent).toLocaleString()} left`}
        </Text>
      </View>

      <View style={[styles.track, { backgroundColor: theme.bgElevated }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${Math.max(clamped > 0 ? 4 : 0, Math.round(clamped * 100))}%`,
              backgroundColor: isOver ? theme.rose : theme.amber,
            },
          ]}
        />
      </View>

      <View style={styles.footerRow}>
        <Text style={[styles.footerText, { color: theme.textMuted }]}>
          7d spent:{' '}
          <Text style={{ color: theme.textSecondary, fontFamily: FONTS.semibold }}>
            {currencySymbol}{weekSpent.toLocaleString()}
          </Text>
        </Text>
        <Text style={[styles.footerText, { color: theme.textMuted }]}>
          7d income:{' '}
          <Text style={{ color: theme.emerald, fontFamily: FONTS.semibold }}>
            {currencySymbol}{weekIncome.toLocaleString()}
          </Text>
        </Text>
      </View>

      {/* Top Spending Categories Breakdown */}
      {topCategories.length > 0 && weekSpent > 0 ? (
        <View style={[styles.catBox, { backgroundColor: theme.bgElevated }]}>
          <Text style={[styles.catTitle, { color: theme.textSecondary }]}>7-day breakdown</Text>
          {topCategories.map((c) => {
            const pct = Math.min(100, Math.round((c.amount / weekSpent) * 100));
            return (
              <View key={c.cat} style={styles.catLine}>
                <View style={styles.catMeta}>
                  <Text style={[styles.catName, { color: theme.textPrimary }]}>{c.cat}</Text>
                  <Text style={[styles.catAmt, { color: theme.textSecondary }]}>
                    {currencySymbol}{c.amount.toLocaleString()} · {pct}%
                  </Text>
                </View>
                <View style={[styles.catTrack, { backgroundColor: theme.card }]}>
                  <View style={[styles.catFill, { width: `${Math.max(6, pct)}%`, backgroundColor: theme.amber }]} />
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: SYSTEM_RADIUS.xl, borderWidth: 1, padding: 18 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  leftHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontSize: 13, fontFamily: FONTS.semibold },
  currencyPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: SYSTEM_RADIUS.pill },
  currencyText: { fontSize: 11.5, fontFamily: FONTS.bold },
  budgetAdjust: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: SYSTEM_RADIUS.pill, paddingHorizontal: 5, paddingVertical: 4 },
  adjustBtn: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  budgetText: { fontSize: 11, fontFamily: FONTS.semibold, paddingHorizontal: 3 },
  heroRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 },
  heroValue: { fontSize: 30, fontFamily: FONTS.bold, letterSpacing: -0.5 },
  statusText: { fontSize: 12.5, fontFamily: FONTS.bold },
  track: { height: 7, borderRadius: SYSTEM_RADIUS.pill, overflow: 'hidden', marginBottom: 12 },
  fill: { height: '100%', borderRadius: SYSTEM_RADIUS.pill },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between' },
  footerText: { fontSize: 12, fontFamily: FONTS.regular },
  catBox: { marginTop: 14, borderRadius: SYSTEM_RADIUS.md, padding: 12, gap: 9 },
  catTitle: { fontSize: 11.5, fontFamily: FONTS.semibold, marginBottom: 2 },
  catLine: { gap: 4 },
  catMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  catName: { fontSize: 12, fontFamily: FONTS.semibold },
  catAmt: { fontSize: 11.5, fontFamily: FONTS.medium },
  catTrack: { height: 5, borderRadius: 3, overflow: 'hidden' },
  catFill: { height: '100%', borderRadius: 3 },
});
