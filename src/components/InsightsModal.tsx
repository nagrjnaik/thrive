import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Brain,
  CheckCircle2,
  Dumbbell,
  Minus,
  Moon,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react-native';
import React, { memo, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Polyline, Rect } from 'react-native-svg';

import { useSystemStore } from '@/store/useSystemStore';
import { formatMoney } from '@/theme/financeHelpers';
import {
  computeInsightsReport,
  type InsightPeriod,
} from '@/theme/insightsHelpers';
import { STAT_META, SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';

interface InsightsModalProps {
  visible: boolean;
  onClose: () => void;
}

const MiniSparkline = memo(function MiniSparkline({
  data,
  color,
  width = 86,
  height = 28,
}: {
  data: number[];
  color: string;
  width?: number;
  height?: number;
}) {
  const maxVal = Math.max(...data, 1);
  const stepX = data.length > 1 ? width / (data.length - 1) : width;
  const pts = data.map((v, i) => {
    const x = i * stepX;
    const y = height - 4 - (v / maxVal) * (height - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const last = pts[pts.length - 1]?.split(',').map(Number) ?? [width, height / 2];

  return (
    <Svg width={width} height={height}>
      <Polyline
        points={pts.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={last[0]} cy={last[1]} r={3} fill={color} />
    </Svg>
  );
});

const DeltaBadge = memo(function DeltaBadge({
  value,
  suffix = '',
  positiveColor,
  negativeColor,
  neutralBg,
  neutralText,
}: {
  value: number;
  suffix?: string;
  positiveColor: string;
  negativeColor: string;
  neutralBg: string;
  neutralText: string;
}) {
  if (value === 0) {
    return (
      <View style={[styles.deltaPill, { backgroundColor: neutralBg }]}>
        <Minus size={10} color={neutralText} />
        <Text style={[styles.deltaTxt, { color: neutralText }]}>0{suffix}</Text>
      </View>
    );
  }
  const isUp = value > 0;
  const fg = isUp ? positiveColor : negativeColor;
  return (
    <View style={[styles.deltaPill, { backgroundColor: `${fg}1E` }]}>
      {isUp ? (
        <ArrowUpRight size={11} color={fg} strokeWidth={2.5} />
      ) : (
        <ArrowDownRight size={11} color={fg} strokeWidth={2.5} />
      )}
      <Text style={[styles.deltaTxt, { color: fg }]}>
        {isUp ? `+${value}` : `${value}`}
        {suffix}
      </Text>
    </View>
  );
});

export function InsightsModal({ visible, onClose }: InsightsModalProps) {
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

  const [period, setPeriod] = useState<InsightPeriod>('7d');

  const report = useMemo(
    () =>
      computeInsightsReport({
        period,
        todayKey,
        dailyLogs: state.dailyLogs,
        completedWorkouts,
        studySessions: studyData.sessions,
        sleepLogs: sleepData.logs,
        expenseEntries: expenseData.entries,
        healthDays: healthData.days,
        todos,
      }),
    [
      completedWorkouts,
      expenseData.entries,
      healthData.days,
      period,
      sleepData.logs,
      state.dailyLogs,
      studyData.sessions,
      todayKey,
      todos,
    ],
  );

  const maxBar = useMemo(
    () =>
      Math.max(
        1,
        ...report.dailySeries.map((b) => Math.max(b.current, b.previous)),
      ),
    [report.dailySeries],
  );

  const maxPillar = useMemo(
    () =>
      Math.max(1, ...report.pillars.map((p) => Math.max(p.current, p.previous))),
    [report.pillars],
  );

  const chartHeight = 104;
  const sym = expenseData.currencySymbol;

  const formatFocus = (mins: number) =>
    mins >= 60 ? `${(mins / 60).toFixed(1)}h` : `${mins}m`;

  const moneyDenom = Math.max(
    report.incomeTotal,
    report.outflowTotal + report.wealthTotal,
    1,
  );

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
              backgroundColor: theme.bg,
              borderColor: theme.border,
              paddingBottom: Math.max(24, insets.bottom + 14),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />

          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <BarChart3 size={20} color={theme.cyan} />
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                Insights
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.card }]}
              hitSlop={6}
            >
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          </View>

          {/* Period Switcher: 7D | 30D | Year */}
          <View
            style={[
              styles.segmentRow,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            {(
              [
                { key: '7d', label: '7 Days' },
                { key: '30d', label: '30 Days' },
                { key: 'year', label: 'This Year' },
              ] as const
            ).map((tab) => {
              const active = period === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setPeriod(tab.key)}
                  style={[
                    styles.segmentBtn,
                    active && { backgroundColor: theme.cyan },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentTxt,
                      { color: active ? '#FFFFFF' : theme.textSecondary },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
            {/* Hero Summary Banner */}
            <View
              style={[
                styles.heroCard,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.heroBorder,
                },
              ]}
            >
              <View style={styles.heroTop}>
                <Sparkles size={15} color={theme.cyan} />
                <Text style={[styles.heroHeadline, { color: theme.textPrimary }]}>
                  {report.headline}
                </Text>
              </View>
              <Text style={[styles.heroTip, { color: theme.textSecondary }]}>
                {report.tip}
              </Text>
            </View>

            {/* 1. Activity Comparison Bar Chart (Current vs Previous) */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <View style={styles.cardHeader}>
                <View>
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
                    Activity comparison
                  </Text>
                  <Text style={[styles.cardSub, { color: theme.textMuted }]}>
                    {report.periodLabel} {report.compareLabel}
                  </Text>
                </View>

                <View style={styles.legendWrap}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: theme.cyan }]} />
                    <Text style={[styles.legendTxt, { color: theme.textMuted }]}>Now</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: theme.borderStrong }]} />
                    <Text style={[styles.legendTxt, { color: theme.textMuted }]}>Prev</Text>
                  </View>
                </View>
              </View>

              <View style={styles.chartRow}>
                {report.dailySeries.map((bucket, idx) => {
                  const curH =
                    bucket.current > 0
                      ? Math.max(6, Math.round((bucket.current / maxBar) * chartHeight))
                      : 3;
                  const prevH =
                    bucket.previous > 0
                      ? Math.max(6, Math.round((bucket.previous / maxBar) * chartHeight))
                      : 3;
                  return (
                    <View key={`${bucket.label}-${idx}`} style={styles.bucketCol}>
                      <View style={[styles.barsTrack, { height: chartHeight }]}>
                        <Svg width={18} height={chartHeight}>
                          <Rect
                            x={1}
                            y={chartHeight - prevH}
                            width={6.5}
                            height={prevH}
                            rx={3}
                            fill={theme.borderStrong}
                            opacity={0.75}
                          />
                          <Rect
                            x={10}
                            y={chartHeight - curH}
                            width={6.5}
                            height={curH}
                            rx={3}
                            fill={theme.cyan}
                          />
                        </Svg>
                      </View>
                      <Text style={[styles.bucketLbl, { color: theme.textMuted }]}>
                        {bucket.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* 2. Life Balance Comparison (Body / Mind / Health / Habits / Money) */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
                Life areas compared
              </Text>
              <Text style={[styles.cardSub, { color: theme.textMuted, marginBottom: 14 }]}>
                Colored bar is {report.periodLabel.toLowerCase()} · gray is previous
              </Text>

              {report.pillars.map((p) => {
                const meta = STAT_META[p.key];
                const curPct = Math.round((p.current / maxPillar) * 100);
                const prevPct = Math.round((p.previous / maxPillar) * 100);

                return (
                  <View key={p.key} style={styles.pillarRow}>
                    <View style={styles.pillarHead}>
                      <Text style={[styles.pillarName, { color: theme.textPrimary }]}>
                        {p.label}
                      </Text>
                      <View style={styles.pillarRight}>
                        <Text style={[styles.pillarNums, { color: theme.textSecondary }]}>
                          {p.current}
                          <Text style={{ color: theme.textMuted }}> / {p.previous}</Text>
                        </Text>
                        <DeltaBadge
                          value={p.delta}
                          positiveColor={theme.emerald}
                          negativeColor={theme.rose}
                          neutralBg={theme.bgElevated}
                          neutralText={theme.textMuted}
                        />
                      </View>
                    </View>
                    <View style={[styles.dualTrack, { backgroundColor: theme.bgElevated }]}>
                      <View
                        style={[
                          styles.trackBar,
                          {
                            width: `${p.current > 0 ? Math.max(4, curPct) : 0}%`,
                            backgroundColor: meta.color,
                          },
                        ]}
                      />
                    </View>
                    <View style={[styles.dualTrackThin, { backgroundColor: theme.bgElevated }]}>
                      <View
                        style={[
                          styles.trackBar,
                          {
                            width: `${p.previous > 0 ? Math.max(4, prevPct) : 0}%`,
                            backgroundColor: theme.borderStrong,
                          },
                        ]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>

            {/* 3. Cross-Module 2x2 KPI Sparkline Grid */}
            <View style={styles.kpiGrid}>
              <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.kpiHead}>
                  <CheckCircle2 size={14} color={theme.emerald} />
                  <DeltaBadge
                    value={report.habitsDelta}
                    positiveColor={theme.emerald}
                    negativeColor={theme.rose}
                    neutralBg={theme.bgElevated}
                    neutralText={theme.textMuted}
                  />
                </View>
                <Text style={[styles.kpiVal, { color: theme.textPrimary }]}>
                  {report.habitsDone}
                </Text>
                <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>
                  Habits & tasks
                </Text>
                <View style={styles.sparkWrap}>
                  <MiniSparkline data={report.habitsSparkline} color={theme.emerald} />
                </View>
              </View>

              <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.kpiHead}>
                  <Brain size={14} color={theme.violet} />
                  <DeltaBadge
                    value={report.focusDelta}
                    suffix="m"
                    positiveColor={theme.emerald}
                    negativeColor={theme.rose}
                    neutralBg={theme.bgElevated}
                    neutralText={theme.textMuted}
                  />
                </View>
                <Text style={[styles.kpiVal, { color: theme.textPrimary }]}>
                  {formatFocus(report.focusMinutes)}
                </Text>
                <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>
                  Focus time
                </Text>
                <View style={styles.sparkWrap}>
                  <MiniSparkline data={report.focusSparkline} color={theme.violet} />
                </View>
              </View>

              <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.kpiHead}>
                  <Dumbbell size={14} color={theme.cyan} />
                  <DeltaBadge
                    value={report.workoutsDelta}
                    positiveColor={theme.emerald}
                    negativeColor={theme.rose}
                    neutralBg={theme.bgElevated}
                    neutralText={theme.textMuted}
                  />
                </View>
                <Text style={[styles.kpiVal, { color: theme.textPrimary }]}>
                  {report.workouts}
                </Text>
                <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>
                  Workouts · {report.avgSteps > 0 ? `${report.avgSteps.toLocaleString()} steps/d` : '0 steps'}
                </Text>
              </View>

              <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={styles.kpiHead}>
                  <Moon size={14} color={theme.amber} />
                  <DeltaBadge
                    value={report.sleepDelta}
                    suffix="h"
                    positiveColor={theme.emerald}
                    negativeColor={theme.rose}
                    neutralBg={theme.bgElevated}
                    neutralText={theme.textMuted}
                  />
                </View>
                <Text style={[styles.kpiVal, { color: theme.textPrimary }]}>
                  {report.sleepAvg > 0 ? `${report.sleepAvg}h` : '—'}
                </Text>
                <Text style={[styles.kpiLbl, { color: theme.textMuted }]}>
                  Avg sleep / night
                </Text>
              </View>
            </View>

            {/* 4. Money Snapshot */}
            <View
              style={[
                styles.card,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <View style={styles.cardHeader}>
                <View style={styles.titleRow}>
                  <Wallet size={15} color={theme.amber} />
                  <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
                    Money flow
                  </Text>
                </View>
                <Text style={[styles.savingsBadge, { color: theme.emerald }]}>
                  {report.savingsRatePct}% wealth rate
                </Text>
              </View>

              <View style={[styles.moneyTrack, { backgroundColor: theme.bgElevated }]}>
                {report.outflowTotal > 0 ? (
                  <View
                    style={{
                      width: `${Math.max(4, (report.outflowTotal / moneyDenom) * 100)}%`,
                      height: '100%',
                      backgroundColor: theme.rose,
                    }}
                  />
                ) : null}
                {report.wealthTotal > 0 ? (
                  <View
                    style={{
                      width: `${Math.max(4, (report.wealthTotal / moneyDenom) * 100)}%`,
                      height: '100%',
                      backgroundColor: theme.emerald,
                    }}
                  />
                ) : null}
              </View>

              <View style={styles.moneyRow}>
                <View>
                  <Text style={[styles.moneyLbl, { color: theme.textMuted }]}>Income</Text>
                  <Text style={[styles.moneyVal, { color: theme.textPrimary }]}>
                    {formatMoney(report.incomeTotal, sym)}
                  </Text>
                </View>
                <View>
                  <Text style={[styles.moneyLbl, { color: theme.textMuted }]}>Spends & bills</Text>
                  <Text style={[styles.moneyVal, { color: theme.rose }]}>
                    {formatMoney(report.outflowTotal, sym)}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.moneyLbl, { color: theme.textMuted }]}>Saved / inv.</Text>
                  <Text style={[styles.moneyVal, { color: theme.emerald }]}>
                    {formatMoney(report.wealthTotal, sym)}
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
    maxHeight: '92%',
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
    marginBottom: 12,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  title: { fontSize: 21, fontFamily: FONTS.extrabold, letterSpacing: -0.3 },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentRow: {
    flexDirection: 'row',
    borderRadius: SYSTEM_RADIUS.pill,
    borderWidth: 1,
    padding: 4,
    gap: 4,
    marginBottom: 14,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: SYSTEM_RADIUS.pill,
    alignItems: 'center',
  },
  segmentTxt: { fontSize: 12.5, fontFamily: FONTS.extrabold },
  scrollBody: { paddingBottom: 16, gap: 12 },
  heroCard: {
    borderRadius: SYSTEM_RADIUS.xl,
    borderWidth: 1,
    padding: 15,
    gap: 5,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  heroHeadline: { fontSize: 15.5, fontFamily: FONTS.extrabold, flex: 1 },
  heroTip: { fontSize: 12.5, fontFamily: FONTS.regular, lineHeight: 18 },
  card: {
    borderRadius: SYSTEM_RADIUS.xl,
    borderWidth: 1,
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  cardTitle: { fontSize: 15, fontFamily: FONTS.extrabold },
  cardSub: { fontSize: 11.5, fontFamily: FONTS.regular, marginTop: 1 },
  legendWrap: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendTxt: { fontSize: 10.5, fontFamily: FONTS.bold },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  bucketCol: { flex: 1, alignItems: 'center', gap: 5 },
  barsTrack: { justifyContent: 'flex-end', alignItems: 'center' },
  bucketLbl: { fontSize: 10, fontFamily: FONTS.bold },
  pillarRow: { marginBottom: 12 },
  pillarHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  pillarName: { fontSize: 13, fontFamily: FONTS.bold },
  pillarRight: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  pillarNums: { fontSize: 12, fontFamily: FONTS.bold },
  dualTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 3,
  },
  dualTrackThin: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  trackBar: { height: '100%', borderRadius: 4 },
  deltaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  deltaTxt: { fontSize: 10, fontFamily: FONTS.extrabold },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48.2%',
    flexGrow: 1,
    borderRadius: SYSTEM_RADIUS.xl,
    borderWidth: 1,
    padding: 14,
  },
  kpiHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  kpiVal: { fontSize: 22, fontFamily: FONTS.extrabold, letterSpacing: -0.4 },
  kpiLbl: { fontSize: 11.5, fontFamily: FONTS.medium, marginTop: 1 },
  sparkWrap: { marginTop: 8 },
  savingsBadge: { fontSize: 11.5, fontFamily: FONTS.extrabold },
  moneyTrack: {
    flexDirection: 'row',
    height: 9,
    borderRadius: 5,
    overflow: 'hidden',
    gap: 2,
    marginBottom: 12,
  },
  moneyRow: { flexDirection: 'row', justifyContent: 'space-between' },
  moneyLbl: { fontSize: 10.5, fontFamily: FONTS.medium, marginBottom: 2 },
  moneyVal: { fontSize: 13.5, fontFamily: FONTS.extrabold },
});
