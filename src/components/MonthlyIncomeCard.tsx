import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  TrendingUp,
} from 'lucide-react-native';
import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSystemStore } from '@/store/useSystemStore';
import {
  formatMoney,
  formatMonthLabel,
  type MonthlyBreakdown,
} from '@/theme/financeHelpers';
import { SYSTEM_RADIUS, cardElevation } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';

interface MonthlyIncomeCardProps {
  monthKey: string;
  currencySymbol: string;
  breakdown: MonthlyBreakdown;
  onShiftMonth: (delta: number) => void;
  onEditIncome: () => void;
}

export const MonthlyIncomeCard = memo(function MonthlyIncomeCard({
  monthKey,
  currencySymbol,
  breakdown,
  onShiftMonth,
  onEditIncome,
}: MonthlyIncomeCardProps) {
  const { theme } = useSystemStore();
  const {
    income,
    hasExplicitIncome,
    spends,
    bills,
    investments,
    savings,
    remaining,
    savingsRatePct,
  } = breakdown;

  const denom = Math.max(income, spends + bills + investments + savings, 1);
  const pct = (val: number) => (val > 0 ? Math.max(3, (val / denom) * 100) : 0);
  const isNegative = remaining < 0;

  return (
    <View
      style={[
        styles.card,
        cardElevation(theme.mode),
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      {/* Month Switcher */}
      <View style={styles.monthRow}>
        <Pressable
          onPress={() => onShiftMonth(-1)}
          style={[styles.navBtn, { backgroundColor: theme.bgElevated }]}
          hitSlop={6}
        >
          <ChevronLeft size={16} color={theme.textPrimary} />
        </Pressable>

        <Text style={[styles.monthLabel, { color: theme.textPrimary }]}>
          {formatMonthLabel(monthKey).toUpperCase()}
        </Text>

        <Pressable
          onPress={() => onShiftMonth(1)}
          style={[styles.navBtn, { backgroundColor: theme.bgElevated }]}
          hitSlop={6}
        >
          <ChevronRight size={16} color={theme.textPrimary} />
        </Pressable>
      </View>

      {/* Income vs Remaining */}
      <View style={styles.heroRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.lblRow}>
            <Text style={[styles.eyebrow, { color: theme.textMuted }]}>
              INCOME
            </Text>
            <Pressable
              onPress={onEditIncome}
              style={[styles.editPill, { backgroundColor: theme.bgElevated }]}
              hitSlop={6}
            >
              <Pencil size={9.5} color={theme.cyan} />
              <Text style={[styles.editTxt, { color: theme.cyan }]}>
                {hasExplicitIncome ? 'EDIT' : 'SET'}
              </Text>
            </Pressable>
          </View>
          <Text style={[styles.incomeVal, { color: theme.textPrimary }]}>
            {formatMoney(income, currencySymbol)}
          </Text>
        </View>

        <View style={styles.rightCol}>
          <Text style={[styles.eyebrow, { color: theme.textMuted }]}>
            REMAINING
          </Text>
          <Text
            style={[
              styles.remainingVal,
              { color: isNegative ? theme.rose : theme.emerald },
            ]}
          >
            {formatMoney(remaining, currencySymbol)}
          </Text>
        </View>
      </View>

      {/* Razor Stacked Allocation Bar */}
      <View style={[styles.stackTrack, { backgroundColor: theme.bgElevated }]}>
        {pct(spends) > 0 ? <View style={{ width: `${pct(spends)}%`, height: '100%', backgroundColor: theme.rose }} /> : null}
        {pct(bills) > 0 ? <View style={{ width: `${pct(bills)}%`, height: '100%', backgroundColor: theme.amber }} /> : null}
        {pct(investments) > 0 ? <View style={{ width: `${pct(investments)}%`, height: '100%', backgroundColor: theme.cyan }} /> : null}
        {pct(savings) > 0 ? <View style={{ width: `${pct(savings)}%`, height: '100%', backgroundColor: theme.emerald }} /> : null}
      </View>

      {/* Hairline 2×2 Matrix */}
      <View style={[styles.matrix, { borderTopColor: theme.borderSubtle }]}>
        <View style={[styles.matrixCell, styles.cellRight, { borderColor: theme.borderSubtle }]}>
          <View style={styles.cellHead}>
            <View style={[styles.dot, { backgroundColor: theme.rose }]} />
            <Text style={[styles.cellLbl, { color: theme.textMuted }]}>Spends</Text>
          </View>
          <Text style={[styles.cellVal, { color: theme.textPrimary }]}>
            {formatMoney(spends, currencySymbol)}
          </Text>
        </View>

        <View style={styles.matrixCell}>
          <View style={styles.cellHead}>
            <View style={[styles.dot, { backgroundColor: theme.amber }]} />
            <Text style={[styles.cellLbl, { color: theme.textMuted }]}>Bills</Text>
          </View>
          <Text style={[styles.cellVal, { color: theme.textPrimary }]}>
            {formatMoney(bills, currencySymbol)}
          </Text>
        </View>
      </View>

      <View style={[styles.matrix, { borderTopColor: theme.borderSubtle }]}>
        <View style={[styles.matrixCell, styles.cellRight, { borderColor: theme.borderSubtle }]}>
          <View style={styles.cellHead}>
            <View style={[styles.dot, { backgroundColor: theme.cyan }]} />
            <Text style={[styles.cellLbl, { color: theme.textMuted }]}>Invested</Text>
          </View>
          <Text style={[styles.cellVal, { color: theme.textPrimary }]}>
            {formatMoney(investments, currencySymbol)}
          </Text>
        </View>

        <View style={styles.matrixCell}>
          <View style={styles.cellHead}>
            <View style={[styles.dot, { backgroundColor: theme.emerald }]} />
            <Text style={[styles.cellLbl, { color: theme.textMuted }]}>Saved</Text>
          </View>
          <Text style={[styles.cellVal, { color: theme.textPrimary }]}>
            {formatMoney(savings, currencySymbol)}
          </Text>
        </View>
      </View>

      {income > 0 ? (
        <View style={[styles.footerRow, { borderTopColor: theme.borderSubtle }]}>
          <View style={styles.rateWrap}>
            <TrendingUp size={13} color={theme.emerald} />
            <Text style={[styles.footerTxt, { color: theme.textSecondary }]}>
              Wealth rate{' '}
              <Text style={{ color: theme.emerald, fontFamily: FONTS.monoBold }}>
                {savingsRatePct}%
              </Text>
            </Text>
          </View>
          <Text style={[styles.footerTxt, { color: theme.textMuted, fontFamily: FONTS.mono }]}>
            {Math.min(999, breakdown.spentPct)}% ALLOCATED
          </Text>
        </View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: SYSTEM_RADIUS.xl,
    borderWidth: 1,
    paddingTop: 15,
    marginBottom: 14,
    overflow: 'hidden',
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  navBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
    fontSize: 10.5,
    fontFamily: FONTS.monoBold,
    letterSpacing: 1.2,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    gap: 10,
    marginBottom: 14,
  },
  lblRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 4 },
  eyebrow: { fontSize: 9.5, fontFamily: FONTS.monoBold, letterSpacing: 1.1 },
  editPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  editTxt: { fontSize: 8.8, fontFamily: FONTS.monoBold, letterSpacing: 0.6 },
  incomeVal: {
    fontSize: 28,
    fontFamily: FONTS.display,
    letterSpacing: -0.9,
    fontVariant: ['tabular-nums'],
  },
  rightCol: { alignItems: 'flex-end' },
  remainingVal: {
    fontSize: 21,
    fontFamily: FONTS.monoBold,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
    marginTop: 4,
  },
  stackTrack: {
    flexDirection: 'row',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    gap: 2,
    marginHorizontal: 18,
    marginBottom: 16,
  },
  matrix: {
    flexDirection: 'row',
    borderTopWidth: 1,
  },
  matrixCell: {
    flex: 1,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  cellRight: { borderRightWidth: 1 },
  cellHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  cellLbl: { fontSize: 11, fontFamily: FONTS.medium },
  cellVal: {
    fontSize: 15,
    fontFamily: FONTS.monoBold,
    fontVariant: ['tabular-nums'],
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  rateWrap: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  footerTxt: { fontSize: 10.5, fontFamily: FONTS.medium },
});
