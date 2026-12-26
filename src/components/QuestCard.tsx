import {
  Check,
  Flame,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShieldOff,
  Timer,
  Trash2,
  Zap,
} from 'lucide-react-native';
import React, { memo, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { useConfirm } from '@/components/ConfirmDialog';
import { CelebrationBurst, GlassCard } from '@/components/glass/GlassPrimitives';
import { triggerHaptic } from '@/services/haptics';
import { playSoundEffect } from '@/services/soundEffects';
import { useSystemStore } from '@/store/useSystemStore';
import { LIFE_PILLARS } from '@/theme/habitHelpers';
import { STAT_META, SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { Quest, QuestStatus } from '@/types/system';

interface QuestCardProps {
  quest: Quest;
  status: QuestStatus;
  streak: number;
  progressCount?: number;
  onToggleHabit?: (questId: string) => void;
  onCompleteHabit?: (questId: string) => void;
  onIncrementCounter?: (questId: string, delta: number) => void;
  onSetAntiHabit?: (questId: string, target: 'avoided' | 'slipped') => void;
  onEdit: (quest: Quest) => void;
  onDelete: (questId: string) => void;
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const QuestCard = memo(function QuestCard({
  quest,
  status,
  streak,
  progressCount = 0,
  onToggleHabit,
  onCompleteHabit,
  onIncrementCounter,
  onSetAntiHabit,
  onEdit,
  onDelete,
}: QuestCardProps) {
  const { theme } = useSystemStore();
  const { confirm } = useConfirm();
  const statMeta = STAT_META[quest.stat];
  const checkPop = useRef(new Animated.Value(1)).current;
  const prevStatus = useRef<QuestStatus>(status);
  const [burstKey, setBurstKey] = useState(0);

  const isTimer = quest.kind === 'habit' && quest.trackingMode === 'timer';
  const isCounter = quest.kind === 'habit' && quest.trackingMode === 'counter';
  const fullSeconds = Math.max(60, Math.round((quest.targetMinutes ?? 30) * 60));

  const [activeTotalSeconds, setActiveTotalSeconds] = useState<number>(fullSeconds);
  const [secondsLeft, setSecondsLeft] = useState<number>(fullSeconds);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const endTimeRef = useRef<number | null>(null);
  const finishedRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isRunning) {
      setActiveTotalSeconds(fullSeconds);
      setSecondsLeft(fullSeconds);
    }
  }, [fullSeconds, isRunning]);

  useEffect(() => {
    if (status === 'completed' && isRunning) {
      setIsRunning(false);
      endTimeRef.current = null;
    }
  }, [isRunning, status]);

  useEffect(() => {
    if (!isTimer || !isRunning) {
      endTimeRef.current = null;
      return;
    }
    finishedRef.current = false;
    if (!endTimeRef.current) endTimeRef.current = Date.now() + secondsLeft * 1000;

    const interval = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil(((endTimeRef.current ?? Date.now()) - Date.now()) / 1000),
      );
      setSecondsLeft(remaining);
      if (remaining <= 0 && !finishedRef.current) {
        finishedRef.current = true;
        clearInterval(interval);
        setIsRunning(false);
        endTimeRef.current = null;
        setActiveTotalSeconds(fullSeconds);
        setSecondsLeft(fullSeconds);
        onCompleteHabit?.(quest.id);
      }
    }, 500);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullSeconds, isRunning, isTimer, onCompleteHabit, quest.id]);

  useEffect(() => {
    if (prevStatus.current !== status && (status === 'completed' || status === 'avoided')) {
      setBurstKey((k) => k + 1);
      checkPop.setValue(0.66);
      Animated.spring(checkPop, {
        toValue: 1,
        friction: 5,
        tension: 210,
        useNativeDriver: true,
      }).start();
    }
    prevStatus.current = status;
  }, [checkPop, status]);

  const handleConfirmDelete = () => {
    triggerHaptic('warning');
    confirm({
      title: 'Delete item?',
      message: `Remove "${quest.title}" from your ${
        quest.kind === 'habit' ? 'daily habits' : 'restraints'
      }? Past logs stay saved.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      tone: 'destructive',
      onConfirm: () => onDelete(quest.id),
    });
  };

  const handleTwoMinuteStart = () => {
    triggerHaptic('medium');
    playSoundEffect('tick');
    setActiveTotalSeconds(120);
    setSecondsLeft(120);
    endTimeRef.current = Date.now() + 120 * 1000;
    setIsRunning(true);
  };

  if (quest.kind === 'habit') {
    const isDone = status === 'completed';
    const targetCount = Math.max(1, quest.targetCount ?? 1);
    const timerElapsedPct =
      activeTotalSeconds > 0
        ? Math.min(100, Math.max(0, Math.round((1 - secondsLeft / activeTotalSeconds) * 100)))
        : 0;
    const counterPct = Math.min(100, Math.round((progressCount / targetCount) * 100));

    return (
      <GlassCard
        style={styles.card}
        contentStyle={styles.cardRow}
        borderColor={
          isRunning
            ? theme.cyan
            : isDone
              ? theme.borderEmerald
              : theme.border
        }
      >
        <View
          style={[
            styles.accentBar,
            { backgroundColor: isDone ? theme.emerald : statMeta.color },
          ]}
        />

        <View style={styles.cardInner}>
          <View style={styles.habitRow}>
            <Pressable
              onPress={() => {
                if (isRunning) {
                  setIsRunning(false);
                  endTimeRef.current = null;
                  setSecondsLeft(fullSeconds);
                }
                onToggleHabit?.(quest.id);
              }}
              hitSlop={10}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isDone }}
              style={styles.checkWrap}
            >
              <CelebrationBurst triggerKey={burstKey} color={theme.emerald} size={48} />
              <Animated.View
                style={[
                  styles.checkBox,
                  {
                    borderColor: isDone ? theme.emerald : theme.borderStrong,
                    backgroundColor: isDone ? theme.emerald : theme.glassFillInset,
                    transform: [{ scale: checkPop }],
                  },
                ]}
              >
                {isDone ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
              </Animated.View>
            </Pressable>

            <Pressable
              style={styles.contentCol}
              onPress={() => {
                if (!isTimer && !isCounter) onToggleHabit?.(quest.id);
              }}
            >
              <Text
                style={[
                  styles.title,
                  { color: isDone ? theme.textMuted : theme.textPrimary },
                  isDone && styles.titleDone,
                ]}
                numberOfLines={1}
              >
                {quest.title}
              </Text>

              {quest.cue && !isDone ? (
                <Text style={[styles.cueText, { color: theme.cyan }]} numberOfLines={1}>
                  Cue · {quest.cue}
                </Text>
              ) : quest.description ? (
                <Text style={[styles.description, { color: theme.textSecondary }]} numberOfLines={1}>
                  {quest.description}
                </Text>
              ) : null}

              <View style={styles.metaRow}>
                <Text style={[styles.pillarTag, { color: statMeta.color }]}>
                  {LIFE_PILLARS[quest.stat].label.toUpperCase()}
                </Text>
                {quest.tinyVersion && !isDone ? (
                  <Text style={[styles.tinyTag, { color: theme.textMuted }]} numberOfLines={1}>
                    · Tiny: {quest.tinyVersion}
                  </Text>
                ) : isTimer && !isDone ? (
                  <Text style={[styles.metaDotText, { color: theme.textMuted }]}>
                    · {quest.targetMinutes ?? 30}M
                  </Text>
                ) : null}
                {streak > 0 ? (
                  <View style={styles.streakInline}>
                    <Flame size={10} color={theme.amber} />
                    <Text style={[styles.streakTxt, { color: theme.amber }]}>
                      {streak}D
                    </Text>
                  </View>
                ) : null}
              </View>
            </Pressable>

            <View style={styles.iconActions}>
              <Pressable
                onPress={() => {
                  triggerHaptic('tick');
                  onEdit(quest);
                }}
                hitSlop={8}
                style={styles.iconBtn}
              >
                <Pencil size={13} color={theme.textMuted} />
              </Pressable>
              <Pressable onPress={handleConfirmDelete} hitSlop={8} style={styles.iconBtn}>
                <Trash2 size={13} color={theme.textMuted} />
              </Pressable>
            </View>
          </View>

          {/* Precision Inline Timer + BJ Fogg 2-Min Starter */}
          {isTimer && !isDone ? (
            <View style={styles.inlineWrap}>
              <View style={[styles.timerTray, { backgroundColor: theme.glassFillInset }]}>
                <View style={styles.timerLeft}>
                  <Timer size={14} color={isRunning ? theme.cyan : theme.textMuted} />
                  <Text
                    style={[
                      styles.timerDigits,
                      { color: isRunning ? theme.cyan : theme.textPrimary },
                    ]}
                  >
                    {formatCountdown(secondsLeft)}
                  </Text>
                </View>

                <View style={styles.timerControls}>
                  {!isRunning && secondsLeft === fullSeconds && fullSeconds > 120 ? (
                    <Pressable
                      onPress={handleTwoMinuteStart}
                      style={[styles.twoMinBtn, { backgroundColor: theme.amberSoft }]}
                      hitSlop={4}
                    >
                      <Zap size={10.5} color={theme.amber} />
                      <Text style={[styles.twoMinTxt, { color: theme.amber }]}>2m</Text>
                    </Pressable>
                  ) : null}

                  {secondsLeft < activeTotalSeconds || activeTotalSeconds !== fullSeconds ? (
                    <Pressable
                      onPress={() => {
                        triggerHaptic('tick');
                        setIsRunning(false);
                        endTimeRef.current = null;
                        setActiveTotalSeconds(fullSeconds);
                        setSecondsLeft(fullSeconds);
                      }}
                      style={[styles.resetBtn, { backgroundColor: theme.glassFillStrong }]}
                      hitSlop={6}
                    >
                      <RotateCcw size={13} color={theme.textSecondary} />
                    </Pressable>
                  ) : null}

                  <Pressable
                    onPress={() => {
                      triggerHaptic(isRunning ? 'toggleOff' : 'medium');
                      playSoundEffect('tick');
                      if (isRunning) {
                        endTimeRef.current = null;
                        setIsRunning(false);
                      } else {
                        endTimeRef.current = Date.now() + secondsLeft * 1000;
                        setIsRunning(true);
                      }
                    }}
                    style={[
                      styles.timerBtn,
                      { backgroundColor: isRunning ? theme.textPrimary : theme.cyan },
                    ]}
                  >
                    {isRunning ? (
                      <Pause size={12} color={theme.bg} strokeWidth={2.5} />
                    ) : (
                      <Play size={11} color="#FFFFFF" fill="#FFFFFF" />
                    )}
                    <Text style={[styles.timerBtnTxt, { color: isRunning ? theme.bg : '#FFFFFF' }]}>
                      {isRunning ? 'Pause' : secondsLeft < activeTotalSeconds ? 'Resume' : 'Start'}
                    </Text>
                  </Pressable>
                </View>
              </View>

              {secondsLeft < activeTotalSeconds ? (
                <View style={[styles.progressTrack, { backgroundColor: theme.glassFillInset }]}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${timerElapsedPct}%`, backgroundColor: theme.cyan },
                    ]}
                  />
                </View>
              ) : null}
            </View>
          ) : null}

          {/* Precision Inline Counter */}
          {isCounter ? (
            <View style={styles.inlineWrap}>
              <View style={[styles.timerTray, { backgroundColor: theme.glassFillInset }]}>
                <Text style={[styles.counterDigits, { color: theme.textPrimary }]}>
                  {progressCount}
                  <Text style={{ color: theme.textMuted }}> / {targetCount}</Text>
                  {quest.unitLabel ? (
                    <Text style={[styles.unitInline, { color: theme.textSecondary }]}>
                      {' '}{quest.unitLabel}
                    </Text>
                  ) : null}
                </Text>

                <View style={styles.timerControls}>
                  <Pressable
                    onPress={() => onIncrementCounter?.(quest.id, -1)}
                    style={[styles.countBtn, { backgroundColor: theme.glassFillStrong }]}
                    hitSlop={6}
                  >
                    <Minus size={14} color={theme.textSecondary} />
                  </Pressable>
                  <Pressable
                    onPress={() => onIncrementCounter?.(quest.id, 1)}
                    style={[
                      styles.countBtn,
                      { backgroundColor: isDone ? theme.emerald : theme.cyan },
                    ]}
                    hitSlop={6}
                  >
                    <Plus size={14} color="#FFFFFF" strokeWidth={2.6} />
                  </Pressable>
                </View>
              </View>

              <View style={[styles.progressTrack, { backgroundColor: theme.glassFillInset }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${counterPct}%`,
                      backgroundColor: isDone ? theme.emerald : theme.cyan,
                    },
                  ]}
                />
              </View>
            </View>
          ) : null}
        </View>
      </GlassCard>
    );
  }

  // Restraint (Avoid) Glass Card
  const isAvoided = status === 'avoided';
  const isSlipped = status === 'slipped';

  return (
    <GlassCard
      style={styles.card}
      contentStyle={styles.cardRow}
      borderColor={
        isAvoided
          ? theme.borderEmerald
          : isSlipped
            ? theme.borderRose
            : theme.border
      }
    >
      <View
        style={[
          styles.accentBar,
          {
            backgroundColor: isAvoided
              ? theme.emerald
              : isSlipped
                ? theme.rose
                : statMeta.color,
          },
        ]}
      />

      <View style={styles.cardInner}>
        <View style={styles.antiHeaderRow}>
          <View style={styles.contentCol}>
            <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={1}>
              {quest.title}
            </Text>
            {quest.cue ? (
              <Text style={[styles.cueText, { color: theme.violet }]} numberOfLines={1}>
                Trigger · {quest.cue}
              </Text>
            ) : quest.description ? (
              <Text style={[styles.description, { color: theme.textSecondary }]} numberOfLines={1}>
                {quest.description}
              </Text>
            ) : null}

            <View style={styles.metaRow}>
              <Text style={[styles.pillarTag, { color: statMeta.color }]}>
                {LIFE_PILLARS[quest.stat].label.toUpperCase()}
              </Text>
              {streak > 0 ? (
                <View style={styles.streakInline}>
                  <Flame size={10} color={theme.amber} />
                  <Text style={[styles.streakTxt, { color: theme.amber }]}>
                    {streak}D CLEAN
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          <View style={styles.iconActions}>
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                onEdit(quest);
              }}
              hitSlop={8}
              style={styles.iconBtn}
            >
              <Pencil size={13} color={theme.textMuted} />
            </Pressable>
            <Pressable onPress={handleConfirmDelete} hitSlop={8} style={styles.iconBtn}>
              <Trash2 size={13} color={theme.textMuted} />
            </Pressable>
          </View>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            onPress={() => onSetAntiHabit?.(quest.id, 'avoided')}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: isAvoided ? theme.emerald : theme.glassFillInset,
                transform: [{ scale: pressed ? 0.96 : 1 }],
              },
            ]}
          >
            <ShieldCheck size={14} color={isAvoided ? '#FFFFFF' : theme.emerald} strokeWidth={2.2} />
            <Text style={[styles.actionBtnText, { color: isAvoided ? '#FFFFFF' : theme.textSecondary }]}>
              Stayed clean
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onSetAntiHabit?.(quest.id, 'slipped')}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: isSlipped ? theme.rose : theme.glassFillInset,
                transform: [{ scale: pressed ? 0.96 : 1 }],
              },
            ]}
          >
            <ShieldOff size={14} color={isSlipped ? '#FFFFFF' : theme.rose} strokeWidth={2.2} />
            <Text style={[styles.actionBtnText, { color: isSlipped ? '#FFFFFF' : theme.textSecondary }]}>
              Slipped
            </Text>
          </Pressable>
        </View>
      </View>
    </GlassCard>
  );
});

const styles = StyleSheet.create({
  card: {
    marginBottom: 10,
    borderRadius: SYSTEM_RADIUS.lg,
  },
  cardRow: {
    flexDirection: 'row',
  },
  accentBar: {
    width: 3.5,
  },
  cardInner: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  antiHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 11,
  },
  checkWrap: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBox: {
    width: 25,
    height: 25,
    borderRadius: 9,
    borderWidth: 1.7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentCol: { flex: 1 },
  title: {
    fontSize: 14.5,
    fontFamily: FONTS.semibold,
    letterSpacing: -0.15,
    marginBottom: 2,
  },
  titleDone: { textDecorationLine: 'line-through' },
  cueText: {
    fontSize: 11.5,
    fontFamily: FONTS.medium,
    marginBottom: 4,
  },
  description: {
    fontSize: 12,
    fontFamily: FONTS.regular,
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  pillarTag: {
    fontSize: 9.2,
    fontFamily: FONTS.monoBold,
    letterSpacing: 0.7,
  },
  tinyTag: {
    fontSize: 10,
    fontFamily: FONTS.medium,
    flexShrink: 1,
  },
  metaDotText: {
    fontSize: 9.5,
    fontFamily: FONTS.mono,
    letterSpacing: 0.4,
  },
  streakInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  streakTxt: {
    fontSize: 9.2,
    fontFamily: FONTS.monoBold,
    letterSpacing: 0.4,
  },
  iconActions: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { padding: 6 },
  inlineWrap: { marginTop: 11, gap: 6 },
  timerTray: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: SYSTEM_RADIUS.sm,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  timerLeft: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  timerDigits: {
    fontSize: 18,
    fontFamily: FONTS.monoBold,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.4,
  },
  timerControls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  twoMinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8.5,
    height: 30,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  twoMinTxt: { fontSize: 11, fontFamily: FONTS.monoBold },
  resetBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    height: 30,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  timerBtnTxt: { fontSize: 12, fontFamily: FONTS.semibold },
  counterDigits: {
    fontSize: 16,
    fontFamily: FONTS.monoBold,
    fontVariant: ['tabular-nums'],
  },
  unitInline: { fontSize: 12, fontFamily: FONTS.medium },
  countBtn: {
    width: 32,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: { height: 3.5, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },
  actionRow: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  actionBtnText: { fontSize: 12.5, fontFamily: FONTS.semibold },
});
