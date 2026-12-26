import {
  Check,
  ChevronDown,
  ChevronUp,
  Shield,
  Trophy,
} from 'lucide-react-native';
import React, { memo, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '@/components/glass/GlassPrimitives';
import { StreakEmblem } from '@/components/StreakEmblem';
import { triggerHaptic } from '@/services/haptics';
import { useSystemStore } from '@/store/useSystemStore';
import {
  computeWeeklyQuota,
  formatCompactStreak,
  getActiveDateSet,
} from '@/theme/habitHelpers';
import {
  computeGraceBank,
  getIdentityEcho,
} from '@/theme/psychologyHelpers';
import { SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { DailyLog } from '@/types/system';

interface SystemHeaderProps {
  todayLog: DailyLog;
  totalHabits: number;
  totalRestraints: number;
  selectedDateKey: string;
}

/**
 * Editorial Streak Crest Hero Card:
 * Evolving StreakEmblem centerpiece + clear weekly streak count + highest-streak record
 * + honest Mon-Sun 5-day-per-week strip (2 free rest days).
 */
export const SystemHeader = memo(function SystemHeader({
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
    sleepData,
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

  const displayWeekStreak = Math.max(quota.weekStreak, grace.protectedStreakWeeks);
  const highestStreak = Math.max(
    quota.bestStreakWeeks,
    displayWeekStreak,
    ritualsData.highestStreakWeeks ?? 0,
  );
  const stripAccent = quota.quotaMet ? theme.emerald : theme.cyan;
  const currentYear = selectedDateKey.slice(0, 4);

  const identityEcho = useMemo(
    () =>
      getIdentityEcho({
        activeThisWeek: quota.activeThisWeek,
        quotaDays: quota.quotaDays,
        weekStreak: displayWeekStreak,
        urgesSurfed: ritualsData.urgesSurfed,
        dateKey: selectedDateKey,
      }),
    [
      displayWeekStreak,
      quota.activeThisWeek,
      quota.quotaDays,
      ritualsData.urgesSurfed,
      selectedDateKey,
    ],
  );

  const weeksToNextStage =
    quota.stage.nextStageWeeks !== null
      ? Math.max(0, quota.stage.nextStageWeeks - displayWeekStreak)
      : null;

  return (
    <GlassCard
      intensity="strong"
      tintColors={theme.heroGradient}
      borderColor={theme.heroBorder}
      contentStyle={styles.inner}
    >
      {/* Hero Streak Crest Row (clean emblem + big unambiguous readout) */}
      <View style={styles.heroRow}>
        <StreakEmblem streakWeeks={displayWeekStreak} size={74} />

        <View style={styles.heroRight}>
          <Text style={[styles.eyebrow, { color: theme.textSecondary }]}>
            {quota.stage.label.toUpperCase()} · STREAK
          </Text>

          <View style={styles.countLine}>
            <Text style={[styles.bigCount, { color: theme.textPrimary }]}>
              {formatCompactStreak(displayWeekStreak)}
            </Text>
            <Text style={[styles.countUnit, { color: theme.textSecondary }]}>
              {displayWeekStreak === 1 ? 'week' : 'weeks'}
            </Text>
          </View>

          <View style={styles.pillRow}>
            <View style={[styles.metaPill, { backgroundColor: theme.amberSoft }]}>
              <Trophy size={10.5} color={theme.amber} strokeWidth={2.4} />
              <Text style={[styles.metaPillTxt, { color: theme.amber }]}>
                BEST {formatCompactStreak(highestStreak)}W
              </Text>
            </View>

            {quota.freeDaysPerWeek > 0 ? (
              <View style={[styles.metaPill, { backgroundColor: theme.cyanSoft }]}>
                <Text style={[styles.metaPillTxt, { color: theme.cyan }]}>
                  {quota.freeDaysPerWeek} FREE / WK
                </Text>
              </View>
            ) : null}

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

      {/* Honest Weekly Strip Header */}
      <View style={styles.stripHead}>
        <Text style={[styles.stripLabel, { color: theme.textSecondary }]}>
          This week
        </Text>
        <Text
          style={[
            styles.stripCount,
            { color: quota.quotaMet ? theme.emerald : theme.textPrimary },
          ]}
        >
          {quota.activeThisWeek} / {quota.quotaDays} days
        </Text>
      </View>

      {/* Mon–Sun Weekly Quota Strip */}
      <View style={styles.weekRow}>
        {quota.days.map((d) => (
          <View key={d.dateKey} style={styles.dayCol}>
            <View
              style={[
                styles.dayBox,
                {
                  backgroundColor: d.isActive ? stripAccent : theme.glassFillInset,
                  borderColor: d.isToday
                    ? d.isActive
                      ? stripAccent
                      : theme.cyan
                    : theme.borderSubtle,
                  borderWidth: d.isToday ? 1.6 : 1,
                },
              ]}
            >
              {d.isActive ? (
                <Check size={13} color="#FFFFFF" strokeWidth={3} />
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

      {/* Expandable Identity & Streak Rule Note */}
      <Pressable
        onPress={() => {
          triggerHaptic('tick');
          setShowBreakdown((s) => !s);
        }}
        style={[styles.echoRow, { borderTopColor: theme.borderSubtle, borderTopWidth: 1 }]}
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
          {quota.statusMessage} {quota.yearActiveDays} active days in {currentYear}.
          {weeksToNextStage !== null && weeksToNextStage > 0
            ? ` ${weeksToNextStage} more ${weeksToNextStage === 1 ? 'week' : 'weeks'} to evolve your flame.`
            : ' Top streak emblem unlocked.'}{' '}
          Miss a full week and the streak resets to Spark while your highest streak stays saved.
        </Text>
      ) : null}
    </GlassCard>
  );
});

const styles = StyleSheet.create({
  inner: {
    paddingTop: 18,
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 18,
  },
  heroRight: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 9.5,
    fontFamily: FONTS.monoBold,
    letterSpacing: 1.25,
    marginBottom: 1,
  },
  countLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 7,
    marginBottom: 9,
  },
  bigCount: {
    fontSize: 40,
    fontFamily: FONTS.display,
    letterSpacing: -1.4,
    lineHeight: 44,
    fontVariant: ['tabular-nums'],
  },
  countUnit: {
    fontSize: 15,
    fontFamily: FONTS.medium,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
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
    fontSize: 9.2,
    fontFamily: FONTS.monoBold,
    letterSpacing: 0.4,
  },
  stripHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  stripLabel: {
    fontSize: 12,
    fontFamily: FONTS.semibold,
  },
  stripCount: {
    fontSize: 11.5,
    fontFamily: FONTS.monoBold,
    fontVariant: ['tabular-nums'],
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
    maxWidth: 40,
    height: 31,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
  },
  dayLabel: {
    fontSize: 9.5,
    letterSpacing: 0.3,
  },
  echoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 11,
    gap: 8,
  },
  echoTxt: {
    fontSize: 12,
    fontFamily: FONTS.medium,
    flex: 1,
    lineHeight: 16.5,
  },
  detailTxt: {
    fontSize: 11.2,
    fontFamily: FONTS.regular,
    lineHeight: 16.5,
    marginTop: 5,
  },
});
