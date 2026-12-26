import {
  Check,
  ChevronDown,
  ChevronUp,
  Moon,
  Sparkles,
  Sun,
  Zap,
} from 'lucide-react-native';
import React, { memo, useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { GlassCard } from '@/components/glass/GlassPrimitives';
import { triggerHaptic } from '@/services/haptics';
import { useSystemStore } from '@/store/useSystemStore';
import { DEFAULT_RITUAL_TIME_EVENING_HOUR } from '@/theme/psychologyHelpers';
import { SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { DailyRitualEntry, MoodKey } from '@/types/system';

const MOODS: Array<{ key: MoodKey; label: string; colorKey: 'emerald' | 'cyan' | 'violet' | 'amber' }> = [
  { key: 'energized', label: 'Energized', colorKey: 'emerald' },
  { key: 'focused', label: 'Focused', colorKey: 'cyan' },
  { key: 'calm', label: 'Calm', colorKey: 'violet' },
  { key: 'tired', label: 'Low', colorKey: 'amber' },
];

export const DailyRitualCard = memo(function DailyRitualCard({
  dateKey,
  entry,
}: {
  dateKey: string;
  entry?: DailyRitualEntry;
}) {
  const { theme, saveDailyRitual } = useSystemStore();
  const isEvening = new Date().getHours() >= DEFAULT_RITUAL_TIME_EVENING_HOUR;
  const hasSaved = Boolean(entry?.mood || entry?.intention || entry?.eveningWin);

  const [expanded, setExpanded] = useState(false);
  const [intentionDraft, setIntentionDraft] = useState(entry?.intention ?? '');
  const [winDraft, setWinDraft] = useState(entry?.eveningWin ?? '');

  useEffect(() => {
    setIntentionDraft(entry?.intention ?? '');
    setWinDraft(entry?.eveningWin ?? '');
  }, [dateKey, entry?.eveningWin, entry?.intention]);

  const activeMoodLabel = MOODS.find((m) => m.key === entry?.mood)?.label;

  const handleSaveMood = (mood: MoodKey) => {
    triggerHaptic('tick');
    saveDailyRitual({ mood }, dateKey);
  };

  const handleSaveText = () => {
    saveDailyRitual(
      {
        intention: intentionDraft.trim() || undefined,
        eveningWin: winDraft.trim() || undefined,
      },
      dateKey,
    );
    setExpanded(false);
  };

  return (
    <GlassCard
      style={styles.card}
      contentStyle={styles.inner}
      borderColor={hasSaved ? theme.heroBorder : theme.border}
    >
      <Pressable
        onPress={() => {
          triggerHaptic('tick');
          setExpanded((e) => !e);
        }}
        style={styles.headRow}
      >
        <View style={[styles.iconWrap, { backgroundColor: isEvening ? theme.violetSoft : theme.amberSoft }]}>
          {isEvening ? (
            <Moon size={14} color={theme.violet} strokeWidth={2.2} />
          ) : (
            <Sun size={14} color={theme.amber} strokeWidth={2.2} />
          )}
        </View>

        <View style={styles.headTextCol}>
          <Text style={[styles.eyebrow, { color: theme.textMuted }]}>
            {isEvening ? 'EVENING REFLECTION' : 'MORNING CHECK-IN'}
          </Text>
          <Text style={[styles.headline, { color: theme.textPrimary }]} numberOfLines={1}>
            {hasSaved
              ? entry?.intention
                ? entry.intention
                : `Feeling ${activeMoodLabel?.toLowerCase() ?? 'checked in'}`
              : isEvening
                ? 'Log today’s win in 5 seconds'
                : 'Set your mood & #1 intention'}
          </Text>
        </View>

        {hasSaved ? (
          <View style={[styles.donePill, { backgroundColor: theme.emeraldSoft }]}>
            <Check size={11} color={theme.emerald} strokeWidth={3} />
          </View>
        ) : null}

        {expanded ? (
          <ChevronUp size={16} color={theme.textMuted} />
        ) : (
          <ChevronDown size={16} color={theme.textMuted} />
        )}
      </Pressable>

      {/* Always-accessible 1-tap mood bar */}
      <View style={styles.moodRow}>
        {MOODS.map((m) => {
          const active = entry?.mood === m.key;
          const color = theme[m.colorKey];
          return (
            <Pressable
              key={m.key}
              onPress={() => handleSaveMood(m.key)}
              style={({ pressed }) => [
                styles.moodChip,
                {
                  backgroundColor: active ? `${color}22` : theme.glassFillInset,
                  borderColor: active ? `${color}55` : 'transparent',
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                },
              ]}
            >
              {m.key === 'energized' ? (
                <Zap size={10.5} color={active ? color : theme.textMuted} />
              ) : m.key === 'focused' ? (
                <Sparkles size={10.5} color={active ? color : theme.textMuted} />
              ) : null}
              <Text
                style={[
                  styles.moodTxt,
                  {
                    color: active ? color : theme.textSecondary,
                    fontFamily: active ? FONTS.semibold : FONTS.medium,
                  },
                ]}
              >
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {expanded ? (
        <View style={styles.expandBody}>
          <Text style={[styles.fieldLbl, { color: theme.textSecondary }]}>
            Today’s #1 priority (implementation intention)
          </Text>
          <TextInput
            value={intentionDraft}
            onChangeText={setIntentionDraft}
            placeholder="If I do one thing today, it’s…"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: theme.glassFillInset,
                borderColor: theme.border,
                color: theme.textPrimary,
              },
            ]}
            maxLength={90}
          />

          <Text style={[styles.fieldLbl, { color: theme.textSecondary }]}>
            Small win / gratitude (optional)
          </Text>
          <TextInput
            value={winDraft}
            onChangeText={setWinDraft}
            placeholder="What moved forward today?"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: theme.glassFillInset,
                borderColor: theme.border,
                color: theme.textPrimary,
              },
            ]}
            maxLength={100}
          />

          <Pressable
            onPress={handleSaveText}
            style={({ pressed }) => [
              styles.saveBtn,
              { backgroundColor: theme.cyan, opacity: pressed ? 0.88 : 1 },
            ]}
          >
            <Text style={styles.saveTxt}>Save check-in</Text>
          </Pressable>
        </View>
      ) : null}
    </GlassCard>
  );
});

const styles = StyleSheet.create({
  card: {
    marginTop: 12,
  },
  inner: {
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headTextCol: { flex: 1 },
  eyebrow: {
    fontSize: 8.5,
    fontFamily: FONTS.monoBold,
    letterSpacing: 1.1,
    marginBottom: 1,
  },
  headline: {
    fontSize: 13.5,
    fontFamily: FONTS.semibold,
    letterSpacing: -0.15,
  },
  donePill: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 11,
  },
  moodChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 7,
    borderRadius: SYSTEM_RADIUS.pill,
    borderWidth: 1,
  },
  moodTxt: {
    fontSize: 11,
  },
  expandBody: {
    marginTop: 12,
    gap: 7,
  },
  fieldLbl: {
    fontSize: 11.5,
    fontFamily: FONTS.medium,
  },
  input: {
    borderRadius: SYSTEM_RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
    fontFamily: FONTS.regular,
    marginBottom: 3,
  },
  saveBtn: {
    marginTop: 4,
    height: 40,
    borderRadius: SYSTEM_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveTxt: {
    fontSize: 13,
    fontFamily: FONTS.semibold,
    color: '#FFFFFF',
  },
});
