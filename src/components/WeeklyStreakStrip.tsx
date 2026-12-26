import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS, shiftDateKey } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { DailyLog } from '@/types/system';

interface WeeklyStreakStripProps {
  todayKey: string;
  selectedDateKey: string;
  dailyLogs: Record<string, DailyLog>;
  totalHabits: number;
  onSelectDate: (dateKey: string) => void;
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseLocalDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const WeeklyStreakStrip = memo(function WeeklyStreakStrip({
  todayKey,
  selectedDateKey,
  dailyLogs,
  totalHabits,
  onSelectDate,
}: WeeklyStreakStripProps) {
  const { theme } = useSystemStore();

  const days = useMemo(() => {
    const result = [];
    for (let i = 6; i >= 0; i--) {
      const key = shiftDateKey(todayKey, i);
      const date = parseLocalDate(key);
      const log = dailyLogs[key];
      const completed = log?.completedCount ?? 0;
      const avoided = log?.avoidedCount ?? 0;
      const slipped = log?.slippedCount ?? 0;
      const activeWins = completed + avoided;
      const isFullClear = totalHabits > 0 && completed >= totalHabits && slipped === 0;
      const isToday = key === todayKey;

      result.push({
        key,
        weekday: WEEKDAY_SHORT[date.getDay()][0],
        dayNum: date.getDate(),
        activeWins,
        slipped,
        isFullClear,
        isToday,
      });
    }
    return result;
  }, [dailyLogs, todayKey, totalHabits]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.label, { color: theme.textSecondary }]}>
          Last 7 days
        </Text>
        {selectedDateKey !== todayKey ? (
          <Pressable onPress={() => onSelectDate(todayKey)} hitSlop={8}>
            <Text style={[styles.jumpTodayText, { color: theme.cyan }]}>
              Today
            </Text>
          </Pressable>
        ) : (
          <Text style={[styles.hintText, { color: theme.textMuted }]}>
            Select a day
          </Text>
        )}
      </View>

      <View style={styles.row}>
        {days.map((day) => {
          const isSelected = day.key === selectedDateKey;
          const hasActivity = day.activeWins > 0;
          const onlySlipped = !hasActivity && day.slipped > 0;

          return (
            <Pressable
              key={day.key}
              onPress={() => onSelectDate(day.key)}
              style={({ pressed }) => [
                styles.dayCell,
                { backgroundColor: theme.bgElevated },
                day.isToday && !isSelected && { borderColor: theme.borderStrong },
                isSelected && {
                  backgroundColor: theme.cyan,
                  borderColor: theme.cyan,
                },
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text
                style={[
                  styles.weekdayText,
                  { color: isSelected ? theme.onPrimary : theme.textMuted },
                ]}
              >
                {day.weekday}
              </Text>

              <View
                style={[
                  styles.dotBase,
                  {
                    backgroundColor: day.isFullClear
                      ? theme.emerald
                      : hasActivity
                        ? isSelected
                          ? theme.onPrimary
                          : theme.cyan
                        : onlySlipped
                          ? theme.rose
                          : isSelected
                            ? 'rgba(255,255,255,0.28)'
                            : theme.borderStrong,
                  },
                ]}
              />

              <Text
                style={[
                  styles.dayNumText,
                  {
                    color: isSelected
                      ? theme.onPrimary
                      : day.isToday
                        ? theme.textPrimary
                        : theme.textSecondary,
                  },
                ]}
              >
                {day.dayNum}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
    borderRadius: SYSTEM_RADIUS.xl,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  label: {
    fontSize: 13,
    fontFamily: FONTS.extrabold,
  },
  hintText: {
    fontSize: 11,
    fontFamily: FONTS.medium,
  },
  jumpTodayText: {
    fontSize: 12,
    fontFamily: FONTS.extrabold,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 5,
  },
  dayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: SYSTEM_RADIUS.md,
    borderWidth: 1,
    borderColor: 'transparent',
    gap: 5,
  },
  weekdayText: {
    fontSize: 10.5,
    fontFamily: FONTS.bold,
  },
  dotBase: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  dayNumText: {
    fontSize: 12.5,
    fontFamily: FONTS.extrabold,
  },
});
