import { LinearGradient } from 'expo-linear-gradient';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Share2,
  Tag,
  TrendingUp,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useConfirm } from '@/components/ConfirmDialog';
import { useSystemStore } from '@/store/useSystemStore';
import {
  computeYearlyBreakdown,
  formatMoney,
} from '@/theme/financeHelpers';
import { SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';

interface YearlySpendReportModalProps {
  visible: boolean;
  initialYear: number;
  onClose: () => void;
}

export function YearlySpendReportModal({
  visible,
  initialYear,
  onClose,
}: YearlySpendReportModalProps) {
  const insets = useSafeAreaInsets();
  const { theme, expenseData } = useSystemStore();
  const { notify } = useConfirm();
  const [year, setYear] = useState(initialYear);
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number | null>(null);

  useEffect(() => {
    if (visible) {
      setYear(initialYear);
      setSelectedMonthIdx(null);
    }
  }, [initialYear, visible]);

  const report = useMemo(
    () =>
      computeYearlyBreakdown(
        expenseData.entries,
        year,
        expenseData.monthlyIncomeByMonth,
      ),
    [expenseData.entries, expenseData.monthlyIncomeByMonth, year],
  );

  const sym = expenseData.currencySymbol;
  const maxBarVal = useMemo(
    () => Math.max(...report.months.map((m) => m.totalOutflow), 1),
    [report.months],
  );

  const selectedMonth =
    selectedMonthIdx !== null ? report.months[selectedMonthIdx] : null;

  const handleShareReport = async () => {
    const lines = [
      `Thrive — ${year} Yearly Finance Report`,
      '----------------------------------------',
      `Total Income:      ${formatMoney(report.income, sym)}`,
      `Daily Spends:      ${formatMoney(report.spends, sym)}`,
      `Bills Paid:        ${formatMoney(report.bills, sym)}`,
      `Investments:       ${formatMoney(report.investments, sym)}`,
      `Savings:           ${formatMoney(report.savings, sym)}`,
      `Net Remaining:     ${formatMoney(report.remaining, sym)}`,
      `Wealth Rate:       ${report.wealthRatePct}%`,
      `Avg Monthly Spend: ${formatMoney(report.avgMonthlySpend, sym)}`,
      '',
      'Top Categories:',
      ...(report.topCategories.length > 0
        ? report.topCategories.map((c) => `  • ${c.category}: ${formatMoney(c.amount, sym)} (${c.pct}%)`)
        : ['  • No spend data']),
    ];

    try {
      await Share.share({
        title: `${year} Yearly Finance Report`,
        message: lines.join('\n'),
      });
    } catch {
      notify('Share cancelled', 'Could not export the yearly report.');
    }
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
              borderColor: theme.glassBorder,
              paddingBottom: Math.max(24, insets.bottom + 14),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />

          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerTitleWrap}>
              <BarChart3 size={18} color={theme.cyan} />
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                Yearly report
              </Text>
            </View>
            <View style={styles.headerRight}>
              <Pressable
                onPress={handleShareReport}
                style={[styles.shareBtn, { backgroundColor: theme.cyanSoft }]}
                hitSlop={6}
              >
                <Share2 size={14} color={theme.cyan} />
                <Text style={[styles.shareTxt, { color: theme.cyan }]}>Export</Text>
              </Pressable>
              <Pressable
                onPress={onClose}
                style={[styles.closeBtn, { backgroundColor: theme.cardElevated }]}
                hitSlop={8}
              >
                <X size={18} color={theme.textSecondary} />
              </Pressable>
            </View>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Year Switcher */}
            <View style={styles.yearRow}>
              <Pressable
                onPress={() => {
                  setYear((y) => y - 1);
                  setSelectedMonthIdx(null);
                }}
                style={[styles.navBtn, { backgroundColor: theme.bgElevated }]}
              >
                <ChevronLeft size={18} color={theme.textPrimary} />
              </Pressable>
              <Text style={[styles.yearLabel, { color: theme.textPrimary }]}>{year}</Text>
              <Pressable
                onPress={() => {
                  setYear((y) => y + 1);
                  setSelectedMonthIdx(null);
                }}
                style={[styles.navBtn, { backgroundColor: theme.bgElevated }]}
              >
                <ChevronRight size={18} color={theme.textPrimary} />
              </Pressable>
            </View>

            {/* Hero Annual KPIs */}
            <LinearGradient
              colors={theme.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.heroCard, { borderColor: theme.borderStrong }]}
            >
              <View style={styles.heroTop}>
                <View>
                  <Text style={[styles.heroLbl, { color: theme.textSecondary }]}>
                    Total {year} income
                  </Text>
                  <Text style={[styles.heroVal, { color: theme.textPrimary }]}>
                    {formatMoney(report.income, sym)}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.heroLbl, { color: theme.textSecondary }]}>
                    Net remaining
                  </Text>
                  <Text
                    style={[
                      styles.heroNet,
                      { color: report.remaining < 0 ? theme.rose : theme.emerald },
                    ]}
                  >
                    {formatMoney(report.remaining, sym)}
                  </Text>
                </View>
              </View>

              <View style={styles.kpiGrid}>
                <View style={[styles.kpiCell, { backgroundColor: theme.bgElevated }]}>
                  <Text style={[styles.kpiVal, { color: theme.rose }]}>
                    {formatMoney(report.spends + report.bills, sym)}
                  </Text>
                  <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>Spends & Bills</Text>
                </View>
                <View style={[styles.kpiCell, { backgroundColor: theme.bgElevated }]}>
                  <Text style={[styles.kpiVal, { color: theme.emerald }]}>
                    {formatMoney(report.investments + report.savings, sym)}
                  </Text>
                  <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>Invested & Saved</Text>
                </View>
                <View style={[styles.kpiCell, { backgroundColor: theme.bgElevated }]}>
                  <Text style={[styles.kpiVal, { color: theme.cyan }]}>
                    {formatMoney(report.avgMonthlySpend, sym)}
                  </Text>
                  <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>Avg / month</Text>
                </View>
                <View style={[styles.kpiCell, { backgroundColor: theme.bgElevated }]}>
                  <Text style={[styles.kpiVal, { color: theme.violet }]}>
                    {report.wealthRatePct}%
                  </Text>
                  <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>Wealth rate</Text>
                </View>
              </View>
            </LinearGradient>

            {/* 12-Month Stacked Bar Chart */}
            <View style={[styles.sectionCard, { backgroundColor: theme.bgElevated }]}>
              <View style={styles.chartHead}>
                <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
                  Monthly outflow (tap a bar)
                </Text>
                <View style={styles.legendRow}>
                  <View style={styles.legendItem}>
                    <View style={[styles.dot, { backgroundColor: theme.rose }]} />
                    <Text style={[styles.legendTxt, { color: theme.textMuted }]}>Spend</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.dot, { backgroundColor: theme.emerald }]} />
                    <Text style={[styles.legendTxt, { color: theme.textMuted }]}>Wealth</Text>
                  </View>
                </View>
              </View>

              <View style={styles.barsWrap}>
                {report.months.map((m, idx) => {
                  const spendPart = m.spends + m.bills;
                  const wealthPart = m.investments + m.savings;
                  const spendH = spendPart > 0 ? Math.max(4, Math.round((spendPart / maxBarVal) * 76)) : 0;
                  const wealthH = wealthPart > 0 ? Math.max(4, Math.round((wealthPart / maxBarVal) * 76)) : 0;
                  const selected = selectedMonthIdx === idx;

                  return (
                    <Pressable
                      key={m.monthKey}
                      onPress={() => setSelectedMonthIdx(selected ? null : idx)}
                      style={styles.barCol}
                    >
                      <View
                        style={[
                          styles.barTrack,
                          {
                            backgroundColor: selected ? theme.cyanSoft : theme.card,
                            borderColor: selected ? theme.cyan : 'transparent',
                            borderWidth: selected ? 1 : 0,
                          },
                        ]}
                      >
                        {wealthH > 0 ? (
                          <View
                            style={{
                              width: '100%',
                              height: wealthH,
                              backgroundColor: theme.emerald,
                            }}
                          />
                        ) : null}
                        {spendH > 0 ? (
                          <View
                            style={{
                              width: '100%',
                              height: spendH,
                              backgroundColor: theme.rose,
                            }}
                          />
                        ) : null}
                      </View>
                      <Text
                        style={[
                          styles.barMonth,
                          { color: selected ? theme.cyan : theme.textMuted },
                        ]}
                      >
                        {m.monthShort[0]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {selectedMonth ? (
                <View style={[styles.selectedCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                  <Text style={[styles.selTitle, { color: theme.textPrimary }]}>
                    {selectedMonth.monthShort} {year}
                  </Text>
                  <Text style={[styles.selMeta, { color: theme.textSecondary }]}>
                    Income {formatMoney(selectedMonth.income, sym)} · Spends {formatMoney(selectedMonth.spends, sym)} · Bills {formatMoney(selectedMonth.bills, sym)}
                  </Text>
                  <Text style={[styles.selMeta, { color: theme.emerald }]}>
                    Invested {formatMoney(selectedMonth.investments, sym)} · Saved {formatMoney(selectedMonth.savings, sym)}
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Highest & Lowest Spend Insights */}
            {report.highestSpendMonth ? (
              <View style={styles.insightsPair}>
                <View style={[styles.insightBox, { backgroundColor: theme.bgElevated }]}>
                  <Text style={[styles.insightKicker, { color: theme.rose }]}>
                    Highest spend
                  </Text>
                  <Text style={[styles.insightVal, { color: theme.textPrimary }]}>
                    {report.highestSpendMonth.monthShort}
                  </Text>
                  <Text style={[styles.insightAmt, { color: theme.textSecondary }]}>
                    {formatMoney(
                      report.highestSpendMonth.spends + report.highestSpendMonth.bills,
                      sym,
                    )}
                  </Text>
                </View>

                {report.lowestSpendMonth ? (
                  <View style={[styles.insightBox, { backgroundColor: theme.bgElevated }]}>
                    <Text style={[styles.insightKicker, { color: theme.emerald }]}>
                      Lowest spend
                    </Text>
                    <Text style={[styles.insightVal, { color: theme.textPrimary }]}>
                      {report.lowestSpendMonth.monthShort}
                    </Text>
                    <Text style={[styles.insightAmt, { color: theme.textSecondary }]}>
                      {formatMoney(
                        report.lowestSpendMonth.spends + report.lowestSpendMonth.bills,
                        sym,
                      )}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* Top Categories */}
            <View style={[styles.sectionCard, { backgroundColor: theme.bgElevated }]}>
              <View style={styles.catHeader}>
                <TrendingUp size={13} color={theme.amber} />
                <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
                  Top categories ({year})
                </Text>
              </View>

              {report.topCategories.length > 0 ? (
                report.topCategories.map((c) => (
                  <View key={c.category} style={styles.catRow}>
                    <View style={styles.catMeta}>
                      <Text style={[styles.catName, { color: theme.textPrimary }]}>
                        {c.category}
                      </Text>
                      <Text style={[styles.catAmt, { color: theme.textSecondary }]}>
                        {formatMoney(c.amount, sym)} · {c.pct}%
                      </Text>
                    </View>
                    <View style={[styles.catTrack, { backgroundColor: theme.card }]}>
                      <View
                        style={{
                          width: `${Math.max(5, c.pct)}%`,
                          height: '100%',
                          borderRadius: 3,
                          backgroundColor: theme.amber,
                        }}
                      />
                    </View>
                  </View>
                ))
              ) : (
                <Text style={[styles.emptyTxt, { color: theme.textMuted }]}>
                  No spend entries recorded in {year} yet.
                </Text>
              )}
            </View>

            {/* Bill Tags Breakdown */}
            {report.billTags.length > 0 ? (
              <View style={[styles.sectionCard, { backgroundColor: theme.bgElevated }]}>
                <View style={styles.catHeader}>
                  <Tag size={13} color={theme.amber} />
                  <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
                    Bills by tag ({year})
                  </Text>
                </View>
                <View style={styles.tagsWrap}>
                  {report.billTags.map((b) => (
                    <View
                      key={b.tag}
                      style={[styles.billTagPill, { backgroundColor: theme.card }]}
                    >
                      <Text style={[styles.billTagName, { color: theme.amber }]}>
                        {b.tag}
                      </Text>
                      <Text style={[styles.billTagAmt, { color: theme.textPrimary }]}>
                        {formatMoney(b.amount, sym)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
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
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
    maxHeight: '92%',
  },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  headerTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 19, fontFamily: FONTS.bold },
  shareBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 7, borderRadius: SYSTEM_RADIUS.pill },
  shareTxt: { fontSize: 12, fontFamily: FONTS.bold },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingBottom: 16 },
  yearRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  navBtn: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  yearLabel: { fontSize: 18, fontFamily: FONTS.extrabold },
  heroCard: { borderRadius: SYSTEM_RADIUS.xl, borderWidth: 1, padding: 16, marginBottom: 14 },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 },
  heroLbl: { fontSize: 11.5, fontFamily: FONTS.medium },
  heroVal: { fontSize: 24, fontFamily: FONTS.extrabold },
  heroNet: { fontSize: 18, fontFamily: FONTS.bold },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  kpiCell: { width: '48.6%', flexGrow: 1, borderRadius: SYSTEM_RADIUS.sm, paddingHorizontal: 11, paddingVertical: 9 },
  kpiVal: { fontSize: 15, fontFamily: FONTS.bold },
  kpiLbl: { fontSize: 10.5, fontFamily: FONTS.medium, marginTop: 1 },
  sectionCard: { borderRadius: SYSTEM_RADIUS.lg, padding: 14, marginBottom: 12 },
  chartHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle: { fontSize: 12, fontFamily: FONTS.semibold },
  legendRow: { flexDirection: 'row', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 7, height: 7, borderRadius: 3.5 },
  legendTxt: { fontSize: 10.5, fontFamily: FONTS.medium },
  barsWrap: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 3 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barTrack: { width: '100%', height: 82, borderRadius: 5, justifyContent: 'flex-end', overflow: 'hidden' },
  barMonth: { fontSize: 10, fontFamily: FONTS.bold },
  selectedCard: { marginTop: 11, borderRadius: SYSTEM_RADIUS.sm, borderWidth: 1, padding: 10, gap: 2 },
  selTitle: { fontSize: 13, fontFamily: FONTS.bold },
  selMeta: { fontSize: 11.5, fontFamily: FONTS.medium },
  insightsPair: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  insightBox: { flex: 1, borderRadius: SYSTEM_RADIUS.md, padding: 12 },
  insightKicker: { fontSize: 10.5, fontFamily: FONTS.bold, marginBottom: 2 },
  insightVal: { fontSize: 18, fontFamily: FONTS.extrabold },
  insightAmt: { fontSize: 12, fontFamily: FONTS.medium },
  catHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  catRow: { gap: 4, marginBottom: 9 },
  catMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  catName: { fontSize: 12.5, fontFamily: FONTS.semibold },
  catAmt: { fontSize: 11.5, fontFamily: FONTS.medium },
  catTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  emptyTxt: { fontSize: 12.5, fontFamily: FONTS.regular },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  billTagPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  billTagName: { fontSize: 11.5, fontFamily: FONTS.bold },
  billTagAmt: { fontSize: 11.5, fontFamily: FONTS.semibold },
});
