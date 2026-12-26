import {
  Check,
  ChevronDown,
  ChevronUp,
  Flame,
  Shield,
} from 'lucide-react-native';
import React, { memo, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  ActivityRings,
  GlassCard,
} from '@/components/glass/GlassPrimitives';
import { triggerHaptic } from '@/services/haptics';
import { useSystemStore } from '@/store/useSystemStore';
import {
  LIFE_PILLARS,
  computeWeeklyPillarCounts,
  computeWeeklyQuota,
  getActiveDateSet,
} from '@/theme/habitHelpers';
import {
  computeDailyMomentum,
  computeGraceBank,
  getIdentityEcho,
} from '@/theme/psychologyHelpers';
import { STAT_KEYS, STAT_META, SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { DailyLog } from '@/types/system';

interface SystemHeaderProps {
  todayLog: DailyLog;
  totalHabits: number;
  totalRestraints: number;
  selectedDateKey: string;
}

/**
 * Hero Progress Dashboard:
 * Concentric 3-ring Flow Gauge (Habits · Move/Focus · Weekly Quota),
 * Grace Shield bank, Identity Echo, weekly rhythm pills & hairline 5-area strip.
 */
export const SystemHeader = memo(function SystemHeader({
  todayLog,
  totalHabits,
  totalRestraints,
  selectedDateKey,
}: SystemHeaderProps) {
  const {
    theme,
    state,
    todayKey,
    settingsData,
    expenseData,
    completedWorkouts,
    studyData,
    todayStudyMinutes,
    sleepData,
    healthData,
    ritualsData,
    todos,
  } = useSystemStore();

  const [showBreakdown, setShowBreakdown] = useState(false);

  const quotaDays = settingsData.weeklyQuotaDays ?? 5;
  const weekStartsOn = expenseData.weekStartsOn;

  const activeDates = useMemo(
    () =>
      getActiveDateSet({
        dailyLogs: state.dailyLogs,
        completedWorkouts,
        studySessions: studyData.sessions,
        sleepLogs: sleepData.logs,
        todos,
      }),
    [completedWorkouts, sleepData.logs, state.dailyLogs, studyData.sessions, todos],
  );

  const quota = useMemo(
    () =>
      computeWeeklyQuota({
        todayKey,
        activeDates,
        quotaDays,
        weekStartsOn,
      }),
    [activeDates, quotaDays, todayKey, weekStartsOn],
  );

  const grace = useMemo(
    () =>
      computeGraceBank({
        todayKey,
        activeDates,
        quotaDays,
        weekStartsOn,
        maxShields: ritualsData.graceShieldsCap ?? 3,
      }),
    [activeDates, quotaDays, ritualsData.graceShieldsCap, todayKey, weekStartsOn],
  );

  const weekDateKeys = useMemo(
    () => quota.days.map((d) => d.dateKey),
    [quota.days],
  );

  const expenseCountThisWeek = useMemo(() => {
    const valid = new Set(weekDateKeys);
    let count = 0;
    for (const e of expenseData.entries) {
      if (valid.has(e.dateKey)) count += 1;
    }
    return count;
  }, [expenseData.entries, weekDateKeys]);

  const pillarCounts = useMemo(
    () =>
      computeWeeklyPillarCounts({
        weekDateKeys,
        dailyLogs: state.dailyLogs,
        completedWorkouts,
        studySessions: studyData.sessions,
        sleepLogs: sleepData.logs,
        expenseCountThisWeek,
        todos,
      }),
    [
      completedWorkouts,
      expenseCountThisWeek,
      sleepData.logs,
      state.dailyLogs,
      studyData.sessions,
      todos,
      weekDateKeys,
    ],
  );

  const hasWorkoutToday = useMemo(
    () => completedWorkouts.some((w) => w.dateKey === selectedDateKey),
    [completedWorkouts, selectedDateKey],
  );
  const hasSleepToday = useMemo(
    () => sleepData.logs.some((l) => l.dateKey === selectedDateKey),
    [selectedDateKey, sleepData.logs],
  );
  const stepsToday = healthData.days[selectedDateKey]?.steps ?? 0;
  const ritualToday = ritualsData.days[selectedDateKey];

  const momentum = useMemo(
    () =>
      computeDailyMomentum({
        completedHabits: todayLog.completedCount,
        totalHabits,
        avoidedRestraints: todayLog.avoidedCount,
        totalRestraints,
        slippedRestraints: todayLog.slippedCount,
        hasWorkoutToday,
        stepsToday,
        stepGoal: healthData.stepGoal,
        studyMinutesToday: todayStudyMinutes,
        studyGoalMinutes: studyData.dailyGoalMinutes,
        hasSleepToday,
        ritual: ritualToday,
      }),
    [
      hasSleepToday,
      hasWorkoutToday,
      healthData.stepGoal,
      ritualToday,
      stepsToday,
      studyData.dailyGoalMinutes,
      todayLog.avoidedCount,
      todayLog.completedCount,
      todayLog.slippedCount,
      todayStudyMinutes,
      totalHabits,
      totalRestraints,
    ],
  );

  const identityEcho = useMemo(
    () =>
      getIdentityEcho({
        activeThisWeek: quota.activeThisWeek,
        quotaDays: quota.quotaDays,
        weekStreak: Math.max(quota.weekStreak, grace.protectedStreakWeeks),
        urgesSurfed: ritualsData.urgesSurfed,
        dateKey: selectedDateKey,
      }),
    [
      grace.protectedStreakWeeks,
      quota.activeThisWeek,
      quota.quotaDays,
      quota.weekStreak,
      ritualsData.urgesSurfed,
      selectedDateKey,
    ],
  );

  const weeklyProgress = Math.min(1, quota.activeThisWeek / Math.max(1, quota.quotaDays));
  const ringAccent = quota.quotaMet ? theme.emerald : theme.cyan;
  const currentYear = selectedDateKey.slice(0, 4);
  const displayWeekStreak = Math.max(quota.weekStreak, grace.protectedStreakWeeks);

  return (
    <GlassCard
      intensity="strong"
      tintColors={theme.heroGradient}
      borderColor={theme.heroBorder}
      contentStyle={styles.inner}
    >
      {/* Split Hero: Concentric Glass Activity Rings + Momentum Readout */}
      <View style={styles.heroRow}>
        <ActivityRings
          habitsProgress={momentum.habitsRatio}
          moveFocusProgress={momentum.moveFocusRatio}
          weeklyProgress={weeklyProgress}
          momentumScore={momentum.score}
          habitsColor={theme.cyan}
          moveColor={theme.emerald}
          weeklyColor={theme.amber}
          size={108}
        />

        <View style={styles.heroRight}>
          <Text style={[styles.eyebrow, { color: theme.textMuted }]}>
            DAILY FLOW
          </Text>
          <Text style={[styles.headline, { color: theme.textPrimary }]}>
            {momentum.label}.
          </Text>
          <Text
            style={[styles.subline, { color: theme.textSecondary }]}
            numberOfLines={2}
          >
            {momentum.sublabel}
          </Text>

          {/* Compact Legend & Streak Pills */}
          <View style={styles.pillRow}>
            <View
              style={[
                styles.metaPill,
                { backgroundColor: quota.quotaMet ? theme.emeraldSoft : theme.amberSoft },
              ]}
            >
              <Flame
                size={10.5}
                color={quota.quotaMet ? theme.emerald : theme.amber}
                strokeWidth={2.5}
              />
              <Text
                style={[
                  styles.metaPillTxt,
                  { color: quota.quotaMet ? theme.emerald : theme.amber },
                ]}
              >
                {displayWeekStreak}W
              </Text>
            </View>

            <View style={[styles.metaPill, { backgroundColor: theme.cyanSoft }]}>
              <Text style={[styles.metaPillTxt, { color: theme.cyan }]}>
                {quota.activeThisWeek}/{quota.quotaDays} DAYS
              </Text>
            </View>

            {grace.shieldsAvailable > 0 ? (
              <View style={[styles.metaPill, { backgroundColor: theme.violetSoft }]}>
                <Shield size={10} color={theme.violet} strokeWidth={2.4} />
                <Text style={[styles.metaPillTxt, { color: theme.violet }]}>
                  {grace.shieldsAvailable}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      {/* Ring Color Key (tiny, crisp, zero clutter) */}
      <View style={styles.ringLegend}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.cyan }]} />
          <Text style={[styles.legendTxt, { color: theme.textMuted }]}>
            Habits {Math.round(momentum.habitsRatio * 100)}%
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.emerald }]} />
          <Text style={[styles.legendTxt, { color: theme.textMuted }]}>
            Move & Focus {Math.round(momentum.moveFocusRatio * 100)}%
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.amber }]} />
          <Text style={[styles.legendTxt, { color: theme.textMuted }]}>
            Week {quota.activeThisWeek}/{quota.quotaDays}
          </Text>
        </View>
      </View>

      {/* Compact Weekly Quota Strip (Mon–Sun) */}
      <View style={styles.weekRow}>
        {quota.days.map((d) => (
          <View key={d.dateKey} style={styles.dayCol}>
            <View
              style={[
                styles.dayBox,
                {
                  backgroundColor: d.isActive ? ringAccent : theme.glassFillInset,
                  borderColor: d.isToday
                    ? d.isActive
                      ? ringAccent
                      : theme.cyan
                    : theme.borderSubtle,
                  borderWidth: d.isToday ? 1.5 : 1,
                },
              ]}
            >
              {d.isActive ? (
                <Check size={12.5} color="#FFFFFF" strokeWidth={3} />
              ) : (
                <View
                  style={[
                    styles.emptyDot,
                    {
                      backgroundColor: d.isToday
                        ? theme.cyan
                        : theme.borderStrong,
                    },
                  ]}
                />
              )}
            </View>
            <Text
              style={[
                styles.dayLabel,
                {
                  color: d.isToday ? theme.textPrimary : theme.textMuted,
                  fontFamily: d.isToday ? FONTS.monoBold : FONTS.mono,
                },
              ]}
            >
              {d.label}
            </Text>
          </View>
        ))}
      </View>

      {/* Frosted 5-Area Strip */}
      <View
        style={[
          styles.matrix,
          { borderTopColor: theme.borderSubtle, borderBottomColor: theme.borderSubtle },
        ]}
      >
        {STAT_KEYS.map((key, idx) => {
          const meta = STAT_META[key];
          const pillar = LIFE_PILLARS[key];
          const count = pillarCounts[key];
          return (
            <View
              key={key}
              style={[
                styles.matrixCell,
                idx < STAT_KEYS.length - 1 && {
                  borderRightWidth: 1,
                  borderRightColor: theme.borderSubtle,
                },
              ]}
            >
              <View style={styles.pillarHead}>
                <View
                  style={[
                    styles.pillarDot,
                    { backgroundColor: count > 0 ? meta.color : theme.borderStrong },
                  ]}
                />
                <Text
                  style={[
                    styles.pillarLbl,
                    { color: count > 0 ? theme.textSecondary : theme.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {pillar.shortLabel}
                </Text>
              </View>
              <Text style={[styles.pillarVal, { color: theme.textPrimary }]}>
                {String(count).padStart(2, '0')}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Identity Echo & Expandable Details */}
      <Pressable
        onPress={() => {
          triggerHaptic('tick');
          setShowBreakdown((s) => !s);
        }}
        style={styles.echoRow}
      >
        <Text
          style={[styles.echoTxt, { color: theme.textSecondary }]}
          numberOfLines={showBreakdown ? 3 : 1}
        >
          {identityEcho}
        </Text>
        {showBreakdown ? (
          <ChevronUp size={14} color={theme.textMuted} />
        ) : (
          <ChevronDown size={14} color={theme.textMuted} />
        )}
      </Pressable>

      {showBreakdown ? (
        <Text style={[styles.detailTxt, { color: theme.textMuted }]}>
          {quota.yearActiveDays} active days in {currentYear} · {quota.daysLeftInYear} days left ·{' '}
          {grace.shieldsAvailable}/{grace.maxShields} grace shields earned (6+ active days/wk earns 1)
          {grace.savedLastWeek ? ' · Shield protected last week.' : ''}
        </Text>
      ) : null}
    </GlassCard>
  );
});

const styles = StyleSheet.create({
  inner: {
    paddingTop: 18,
    paddingHorizontal: 17,
    paddingBottom: 12,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    marginBottom: 12,
  },
  heroRight: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 9,
    fontFamily: FONTS.monoBold,
    letterSpacing: 1.25,
    marginBottom: 2,
  },
  headline: {
    fontSize: 22,
    fontFamily: FONTS.display,
    letterSpacing: -0.65,
    lineHeight: 25,
    marginBottom: 3,
  },
  subline: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    lineHeight: 16.5,
    marginBottom: 9,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    paddingHorizontal: 8.5,
    paddingVertical: 4,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  metaPillTxt: {
    fontSize: 9.5,
    fontFamily: FONTS.monoBold,
    letterSpacing: 0.4,
  },
  ringLegend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginBottom: 13,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendTxt: {
    fontSize: 10,
    fontFamily: FONTS.medium,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 14,
  },
  dayCol: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  dayBox: {
    width: '100%',
    maxWidth: 38,
    height: 29,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  dayLabel: {
    fontSize: 9.5,
    letterSpacing: 0.3,
  },
  matrix: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    marginHorizontal: -17,
    paddingVertical: 10,
  },
  matrixCell: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  pillarHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pillarDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  pillarLbl: {
    fontSize: 9.5,
    fontFamily: FONTS.medium,
  },
  pillarVal: {
    fontSize: 13.5,
    fontFamily: FONTS.monoBold,
    fontVariant: ['tabular-nums'],
  },
  echoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    gap: 8,
  },
  echoTxt: {
    fontSize: 11.8,
    fontFamily: FONTS.medium,
    flex: 1,
    lineHeight: 16.5,
  },
  detailTxt: {
    fontSize: 11,
    fontFamily: FONTS.regular,
    lineHeight: 16,
    marginTop: 5,
  },
});
