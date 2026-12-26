import { Check, Minus, Plus, Timer, Trash2, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useConfirm } from '@/components/ConfirmDialog';
import { sanitizeDecimalInput } from '@/hooks/useKeyboardHeight';
import { triggerHaptic } from '@/services/haptics';
import { playSoundEffect } from '@/services/soundEffects';
import { useSystemStore } from '@/store/useSystemStore';
import { LIFE_PILLARS } from '@/theme/habitHelpers';
import { STAT_META, SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import { countCompletedSets, normalizeExerciseKey } from '@/theme/workoutTemplates';
import type { PersonalRecord, SetType, WeightUnit, WorkoutSession, WorkoutSet } from '@/types/system';

interface ActiveWorkoutCardProps {
  session: WorkoutSession;
  personalRecords: Record<string, PersonalRecord>;
  weightUnit: WeightUnit;
  onAddExercise: () => void;
  onRemoveExercise: (exerciseId: string) => void;
  onAddSet: (exerciseId: string) => void;
  onUpdateSet: (
    exerciseId: string,
    setId: string,
    patch: Partial<Pick<WorkoutSet, 'weight' | 'reps' | 'setType' | 'rpe'>>,
  ) => void;
  onToggleSet: (exerciseId: string, setId: string) => void;
  onFinish: () => void;
  onDiscard: () => void;
}

function estimate1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight);
  return Math.round(weight * (1 + reps / 30));
}

export function ActiveWorkoutCard({
  session,
  personalRecords,
  weightUnit,
  onAddExercise,
  onRemoveExercise,
  onAddSet,
  onUpdateSet,
  onToggleSet,
  onFinish,
  onDiscard,
}: ActiveWorkoutCardProps) {
  const { theme, workoutData, cycleSetType } = useSystemStore();
  const { confirm } = useConfirm();
  const [weightDrafts, setWeightDrafts] = useState<Record<string, string>>({});
  const completedSets = countCompletedSets(session);
  const statMeta = STAT_META[session.stat];

  // Auto Rest Timer — wall-clock end timestamp keeps countdown accurate across app background/lock
  const defaultRest = workoutData.defaultRestSeconds ?? 90;
  const [restSecondsLeft, setRestSecondsLeft] = useState<number>(0);
  const restEndRef = useRef<number | null>(null);
  const prevRestRef = useRef<number>(0);

  useEffect(() => {
    if (prevRestRef.current > 0 && restSecondsLeft === 0 && restEndRef.current !== null) {
      restEndRef.current = null;
      triggerHaptic('celebrate');
      playSoundEffect('timer');
    }
    prevRestRef.current = restSecondsLeft;
  }, [restSecondsLeft]);

  const restActive = restSecondsLeft > 0;
  useEffect(() => {
    if (!restActive) return;
    if (!restEndRef.current) {
      restEndRef.current = Date.now() + restSecondsLeft * 1000;
    }
    const t = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil(((restEndRef.current ?? Date.now()) - Date.now()) / 1000),
      );
      setRestSecondsLeft(remaining);
    }, 350);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restActive]);

  const adjustRest = (deltaSec: number) => {
    const baseEnd = restEndRef.current ?? Date.now() + restSecondsLeft * 1000;
    const now = Date.now();
    const nextEnd = Math.min(now + 600 * 1000, Math.max(now, baseEnd + deltaSec * 1000));
    restEndRef.current = nextEnd > now ? nextEnd : null;
    const nextLeft = Math.max(0, Math.ceil((nextEnd - now) / 1000));
    if (nextLeft === 0) prevRestRef.current = 0;
    setRestSecondsLeft(nextLeft);
  };

  const setTypeStyle = (t: SetType) => {
    switch (t) {
      case 'W':
        return { label: 'W', color: theme.amber, bg: theme.amberSoft };
      case 'F':
        return { label: 'F', color: theme.rose, bg: theme.roseSoft };
      case 'D':
        return { label: 'D', color: theme.violet, bg: theme.violetSoft };
      case 'N':
      default:
        return { label: 'N', color: theme.textSecondary, bg: theme.bgElevated };
    }
  };

  const handleToggleWithRest = (exerciseId: string, setId: string, currentlyCompleted: boolean) => {
    onToggleSet(exerciseId, setId);
    if (!currentlyCompleted) {
      restEndRef.current = Date.now() + defaultRest * 1000;
      setRestSecondsLeft(defaultRest);
    }
  };

  const handleDiscard = () => {
    confirm({
      title: 'Discard workout?',
      message:
        'Any logged sets in this session will be discarded without saving them to history.',
      confirmText: 'Discard',
      cancelText: 'Keep editing',
      tone: 'destructive',
      onConfirm: onDiscard,
    });
  };

  const restDisplay = `${Math.floor(restSecondsLeft / 60)}:${String(restSecondsLeft % 60).padStart(2, '0')}`;

  return (
    <View style={styles.container}>
      {/* Auto Rest Timer Floating Banner */}
      {restSecondsLeft > 0 ? (
        <View
          style={[
            styles.restBanner,
            { backgroundColor: theme.cardElevated, borderColor: theme.borderStrong },
          ]}
        >
          <View style={styles.restLeft}>
            <Timer size={16} color={theme.cyan} />
            <View>
              <Text style={[styles.restLabel, { color: theme.textMuted }]}>Rest timer</Text>
              <Text style={[styles.restTime, { color: theme.textPrimary }]}>{restDisplay}</Text>
            </View>
          </View>
          <View style={styles.restActions}>
            <Pressable
              onPress={() => adjustRest(-15)}
              style={[styles.restBtn, { backgroundColor: theme.bgElevated }]}
            >
              <Minus size={12} color={theme.textSecondary} />
              <Text style={[styles.restBtnTxt, { color: theme.textSecondary }]}>15s</Text>
            </Pressable>
            <Pressable
              onPress={() => adjustRest(30)}
              style={[styles.restBtn, { backgroundColor: theme.bgElevated }]}
            >
              <Plus size={12} color={theme.textSecondary} />
              <Text style={[styles.restBtnTxt, { color: theme.textSecondary }]}>30s</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                restEndRef.current = null;
                prevRestRef.current = 0;
                setRestSecondsLeft(0);
              }}
              style={[styles.skipBtn, { backgroundColor: theme.cyanSoft }]}
            >
              <Text style={[styles.skipTxt, { color: theme.cyan }]}>Skip</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <View style={styles.sessionHeader}>
        <View style={styles.headerLeft}>
          <Text style={[styles.activeBadge, { color: theme.emerald }]}>In progress</Text>
          <Text style={[styles.sessionTitle, { color: theme.textPrimary }]}>{session.title}</Text>
        </View>
        <View style={styles.headerRight}>
          <View style={[styles.statPill, { backgroundColor: statMeta.bg }]}>
            <Text style={[styles.statPillText, { color: statMeta.color }]}>
              {LIFE_PILLARS[session.stat].shortLabel}
            </Text>
          </View>
          <Pressable
            onPress={handleDiscard}
            style={[styles.discardBtn, { backgroundColor: theme.card }]}
            hitSlop={8}
          >
            <X size={16} color={theme.textMuted} />
          </Pressable>
        </View>
      </View>

      {session.exercises.map((exercise) => {
        const pr = personalRecords[normalizeExerciseKey(exercise.name)];
        const bestEst1Rm = exercise.sets.reduce(
          (best, s) => Math.max(best, estimate1RM(s.weight, s.reps)),
          0,
        );

        return (
          <View
            key={exercise.id}
            style={[styles.exerciseCard, { backgroundColor: theme.card, borderColor: theme.border }]}
          >
            <View style={styles.exerciseHeader}>
              <View style={styles.exerciseTitleWrap}>
                <Text style={[styles.exerciseName, { color: theme.textPrimary }]}>{exercise.name}</Text>
                <View style={styles.exerciseMetaRow}>
                  <Text style={[styles.muscleLabel, { color: theme.textMuted }]}>{exercise.muscleGroup}</Text>
                  {pr ? (
                    <Text style={[styles.prText, { color: theme.emerald }]}>
                      PR {pr.weight}×{pr.reps}
                    </Text>
                  ) : null}
                  {bestEst1Rm > 0 ? (
                    <Text style={[styles.e1rmText, { color: theme.cyan }]}>
                      e1RM ~{bestEst1Rm}{weightUnit}
                    </Text>
                  ) : null}
                </View>
              </View>
              <Pressable onPress={() => onRemoveExercise(exercise.id)} hitSlop={8} style={styles.removeExBtn}>
                <Trash2 size={14} color={theme.textMuted} />
              </Pressable>
            </View>

            <View style={styles.setHeaderRow}>
              <Text style={[styles.colLabel, styles.colType, { color: theme.textMuted }]}>Type</Text>
              <Text style={[styles.colLabel, styles.colInput, { color: theme.textMuted }]}>{weightUnit}</Text>
              <Text style={[styles.colLabel, styles.colInput, { color: theme.textMuted }]}>Reps</Text>
              <View style={styles.colCheck} />
            </View>

            {exercise.sets.map((set, index) => {
              const tMeta = setTypeStyle(set.setType ?? 'N');
              return (
                <View
                  key={set.id}
                  style={[styles.setRow, set.completed && { backgroundColor: theme.emeraldSoft }]}
                >
                  <Pressable
                    onPress={() => cycleSetType(exercise.id, set.id)}
                    style={[styles.typeBadge, styles.colType, { backgroundColor: tMeta.bg }]}
                  >
                    <Text style={[styles.typeText, { color: tMeta.color }]}>
                      {tMeta.label === 'N' ? index + 1 : tMeta.label}
                    </Text>
                  </Pressable>

                  <TextInput
                    style={[
                      styles.numInput,
                      styles.colInput,
                      { backgroundColor: theme.bgElevated, borderColor: theme.border, color: theme.textPrimary },
                    ]}
                    keyboardType="decimal-pad"
                    value={
                      weightDrafts[set.id] !== undefined
                        ? weightDrafts[set.id]
                        : set.weight === 0
                          ? ''
                          : String(set.weight)
                    }
                    placeholder="0"
                    placeholderTextColor={theme.textMuted}
                    onChangeText={(txt) => {
                      const clean = sanitizeDecimalInput(txt);
                      setWeightDrafts((prev) => ({ ...prev, [set.id]: clean }));
                      const parsed = Number(clean);
                      onUpdateSet(exercise.id, set.id, {
                        weight: clean === '' || clean === '.' ? 0 : Number.isFinite(parsed) ? parsed : 0,
                      });
                    }}
                    onBlur={() => {
                      setWeightDrafts((prev) => {
                        if (!(set.id in prev)) return prev;
                        const next = { ...prev };
                        delete next[set.id];
                        return next;
                      });
                    }}
                  />
                  <TextInput
                    style={[
                      styles.numInput,
                      styles.colInput,
                      { backgroundColor: theme.bgElevated, borderColor: theme.border, color: theme.textPrimary },
                    ]}
                    keyboardType="number-pad"
                    value={set.reps === 0 ? '' : String(set.reps)}
                    placeholder="0"
                    placeholderTextColor={theme.textMuted}
                    onChangeText={(txt) => {
                      const parsed = Number(txt.replace(/[^0-9]/g, ''));
                      onUpdateSet(exercise.id, set.id, { reps: Number.isFinite(parsed) ? parsed : 0 });
                    }}
                  />
                  <Pressable
                    onPress={() => handleToggleWithRest(exercise.id, set.id, set.completed)}
                    style={[
                      styles.checkBtn,
                      {
                        backgroundColor: set.completed ? theme.emerald : theme.cardElevated,
                        borderColor: set.completed ? theme.emerald : theme.borderStrong,
                      },
                    ]}
                  >
                    {set.completed ? <Check size={14} color={theme.onPrimary} strokeWidth={2.8} /> : null}
                  </Pressable>
                </View>
              );
            })}

            <Text style={[styles.typeLegend, { color: theme.textMuted }]}>
              Tap set number to cycle: Normal · W Warmup · F Failure · D Drop
            </Text>

            <Pressable
              onPress={() => onAddSet(exercise.id)}
              style={[styles.addSetBtn, { backgroundColor: theme.bgElevated }]}
            >
              <Plus size={13} color={theme.cyan} />
              <Text style={[styles.addSetText, { color: theme.cyan }]}>Add set</Text>
            </Pressable>
          </View>
        );
      })}

      <Pressable
        onPress={onAddExercise}
        style={[styles.addExerciseBtn, { backgroundColor: theme.card, borderColor: theme.borderStrong }]}
      >
        <Plus size={15} color={theme.textSecondary} />
        <Text style={[styles.addExerciseText, { color: theme.textSecondary }]}>Add exercise</Text>
      </Pressable>

      <Pressable
        onPress={onFinish}
        style={[styles.finishBtn, { backgroundColor: completedSets > 0 ? theme.cyan : theme.cardElevated }]}
      >
        <Text style={[styles.finishBtnText, { color: completedSets > 0 ? theme.onPrimary : theme.textMuted }]}>
          {completedSets > 0 ? 'Finish workout' : 'Complete a set to finish'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 16 },
  restBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: SYSTEM_RADIUS.lg,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
  },
  restLeft: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  restLabel: { fontSize: 10.5, fontFamily: FONTS.medium },
  restTime: { fontSize: 18, fontFamily: FONTS.bold, fontVariant: ['tabular-nums'] },
  restActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  restBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8 },
  restBtnTxt: { fontSize: 11, fontFamily: FONTS.bold },
  skipBtn: { paddingHorizontal: 11, paddingVertical: 6, borderRadius: 8 },
  skipTxt: { fontSize: 11.5, fontFamily: FONTS.bold },
  sessionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  headerLeft: { flex: 1 },
  activeBadge: { fontSize: 11.5, fontFamily: FONTS.bold, marginBottom: 2 },
  sessionTitle: { fontSize: 20, fontFamily: FONTS.bold },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statPill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: SYSTEM_RADIUS.pill },
  statPillText: { fontSize: 11, fontFamily: FONTS.bold },
  discardBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  exerciseCard: { borderRadius: SYSTEM_RADIUS.lg, borderWidth: 1, padding: 15, marginBottom: 11 },
  exerciseHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 11 },
  exerciseTitleWrap: { flex: 1 },
  exerciseName: { fontSize: 15, fontFamily: FONTS.semibold },
  exerciseMetaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 2 },
  muscleLabel: { fontSize: 12, fontFamily: FONTS.regular },
  prText: { fontSize: 11.5, fontFamily: FONTS.semibold },
  e1rmText: { fontSize: 11.5, fontFamily: FONTS.semibold },
  removeExBtn: { padding: 5 },
  setHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6, paddingHorizontal: 4 },
  colLabel: { fontSize: 11, fontFamily: FONTS.medium },
  colType: { width: 36, textAlign: 'center' },
  colInput: { flex: 1, textAlign: 'center' },
  colCheck: { width: 34 },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5, paddingHorizontal: 4, borderRadius: SYSTEM_RADIUS.sm, marginBottom: 4 },
  typeBadge: { height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  typeText: { fontSize: 12.5, fontFamily: FONTS.bold },
  numInput: { borderRadius: 10, borderWidth: 1, paddingVertical: 8, paddingHorizontal: 8, fontSize: 14, fontFamily: FONTS.semibold },
  checkBtn: { width: 34, height: 34, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  typeLegend: { fontSize: 10, fontFamily: FONTS.regular, marginTop: 4, textAlign: 'center' },
  addSetBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 9, marginTop: 8, borderRadius: SYSTEM_RADIUS.sm },
  addSetText: { fontSize: 12.5, fontFamily: FONTS.semibold },
  addExerciseBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 13, borderRadius: SYSTEM_RADIUS.lg, borderWidth: 1, marginBottom: 12 },
  addExerciseText: { fontSize: 13.5, fontFamily: FONTS.semibold },
  finishBtn: { borderRadius: SYSTEM_RADIUS.pill, paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
  finishBtnText: { fontSize: 14.5, fontFamily: FONTS.bold },
});
