import { Minus, Plus, Trash2, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import { EXERCISE_SUGGESTIONS, MUSCLE_GROUPS } from '@/theme/workoutTemplates';
import type {
  MuscleGroup,
  WorkoutTemplate,
  WorkoutTemplateExercise,
} from '@/types/system';

interface WorkoutTemplateModalProps {
  visible: boolean;
  editingTemplate?: WorkoutTemplate | null;
  onClose: () => void;
  onSave: (template: Omit<WorkoutTemplate, 'id'> & { id?: string }) => void;
}

export function WorkoutTemplateModal({
  visible,
  editingTemplate = null,
  onClose,
  onSave,
}: WorkoutTemplateModalProps) {
  const { theme, workoutData } = useSystemStore();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();

  const [title, setTitle] = useState('');
  const [focus, setFocus] = useState('');
  const [stat, setStat] = useState<'STR' | 'VIT'>('STR');
  const [exercises, setExercises] = useState<WorkoutTemplateExercise[]>([]);

  const [newExName, setNewExName] = useState('');
  const [newExGroup, setNewExGroup] = useState<MuscleGroup>('Push');

  useEffect(() => {
    if (visible) {
      if (editingTemplate) {
        setTitle(editingTemplate.title);
        setFocus(editingTemplate.focus);
        setStat(editingTemplate.stat);
        setExercises(editingTemplate.exercises.map((e) => ({ ...e })));
      } else {
        setTitle('');
        setFocus('');
        setStat('STR');
        setExercises([]);
      }
      setNewExName('');
      setNewExGroup('Push');
    }
  }, [editingTemplate, visible]);

  const addExercise = (name: string, muscleGroup: MuscleGroup) => {
    const clean = name.trim();
    if (!clean) return;
    setExercises((prev) => [
      ...prev,
      {
        name: clean,
        muscleGroup,
        defaultSets: 3,
        defaultReps: 10,
        defaultWeight: 0,
      },
    ]);
    setNewExName('');
  };

  const updateExercise = (
    idx: number,
    patch: Partial<WorkoutTemplateExercise>,
  ) => {
    setExercises((prev) =>
      prev.map((ex, i) => (i === idx ? { ...ex, ...patch } : ex)),
    );
  };

  const removeExercise = (idx: number) => {
    setExercises((prev) => prev.filter((_, i) => i !== idx));
  };

  const canSave = title.trim().length > 0 && exercises.length > 0;

  const handleSave = () => {
    if (!canSave) return;
    onSave({
      id: editingTemplate?.id,
      title: title.trim(),
      focus: focus.trim() || `${exercises.length} exercises`,
      stat,
      estimatedMinutes: Math.max(15, exercises.length * 10),
      exercises,
    });
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View
        style={[
          styles.backdrop,
          { backgroundColor: theme.overlay, paddingBottom: keyboardHeight },
        ]}
      >
        <Pressable style={styles.dismiss} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.glassFillStrong,
              borderColor: theme.glassBorder,
              paddingBottom: keyboardHeight > 0 ? 14 : Math.max(22, insets.bottom + 14),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />

          <View style={styles.headerRow}>
            <Text style={[styles.sheetTitle, { color: theme.textPrimary }]}>
              {editingTemplate ? 'Edit session' : 'New saved session'}
            </Text>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.cardElevated }]}
            >
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            {/* Title & Focus */}
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Session name
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Push Day A, Full Body Home"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.bgElevated,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                },
              ]}
              maxLength={40}
            />

            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Focus note (optional)
            </Text>
            <TextInput
              value={focus}
              onChangeText={setFocus}
              placeholder="e.g., Heavy compounds + arms"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.bgElevated,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                },
              ]}
              maxLength={60}
            />

            {/* Primary Stat */}
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Focus area
            </Text>
            <View style={styles.statRow}>
              {(['STR', 'VIT'] as const).map((k) => {
                const active = stat === k;
                const color = k === 'STR' ? '#FB923C' : theme.emerald;
                const bg = k === 'STR' ? 'rgba(251,146,60,0.14)' : theme.emeraldSoft;
                return (
                  <Pressable
                    key={k}
                    onPress={() => setStat(k)}
                    style={[
                      styles.statChip,
                      {
                        backgroundColor: active ? bg : theme.bgElevated,
                        borderColor: active ? color : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statText,
                        { color: active ? color : theme.textMuted },
                      ]}
                    >
                      {k === 'STR' ? 'Strength' : 'Cardio & Core'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Selected Exercises */}
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Exercises ({exercises.length})
            </Text>
            {exercises.map((ex, idx) => (
              <View
                key={`${ex.name}-${idx}`}
                style={[
                  styles.exCard,
                  { backgroundColor: theme.bgElevated, borderColor: theme.border },
                ]}
              >
                <View style={styles.exTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.exName, { color: theme.textPrimary }]}>
                      {ex.name}
                    </Text>
                    <Text style={[styles.exGroup, { color: theme.textMuted }]}>
                      {ex.muscleGroup}
                    </Text>
                  </View>
                  <Pressable onPress={() => removeExercise(idx)} hitSlop={8}>
                    <Trash2 size={14} color={theme.textMuted} />
                  </Pressable>
                </View>

                <View style={styles.exControls}>
                  <View style={styles.ctrlGroup}>
                    <Text style={[styles.ctrlLbl, { color: theme.textMuted }]}>Sets</Text>
                    <View style={[styles.stepper, { backgroundColor: theme.card }]}>
                      <Pressable
                        onPress={() =>
                          updateExercise(idx, {
                            defaultSets: Math.max(1, ex.defaultSets - 1),
                          })
                        }
                        hitSlop={6}
                      >
                        <Minus size={12} color={theme.textSecondary} />
                      </Pressable>
                      <Text style={[styles.stepVal, { color: theme.textPrimary }]}>
                        {ex.defaultSets}
                      </Text>
                      <Pressable
                        onPress={() =>
                          updateExercise(idx, {
                            defaultSets: Math.min(10, ex.defaultSets + 1),
                          })
                        }
                        hitSlop={6}
                      >
                        <Plus size={12} color={theme.textSecondary} />
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.ctrlGroup}>
                    <Text style={[styles.ctrlLbl, { color: theme.textMuted }]}>Reps</Text>
                    <TextInput
                      style={[
                        styles.miniInput,
                        { backgroundColor: theme.card, color: theme.textPrimary },
                      ]}
                      keyboardType="number-pad"
                      value={String(ex.defaultReps)}
                      onChangeText={(t) =>
                        updateExercise(idx, {
                          defaultReps: Math.max(1, Number(t.replace(/[^0-9]/g, '')) || 1),
                        })
                      }
                    />
                  </View>

                  <View style={styles.ctrlGroup}>
                    <Text style={[styles.ctrlLbl, { color: theme.textMuted }]}>
                      {workoutData.weightUnit}
                    </Text>
                    <TextInput
                      style={[
                        styles.miniInput,
                        { backgroundColor: theme.card, color: theme.textPrimary },
                      ]}
                      keyboardType="decimal-pad"
                      value={ex.defaultWeight === 0 ? '' : String(ex.defaultWeight)}
                      placeholder="0"
                      placeholderTextColor={theme.textMuted}
                      onChangeText={(t) =>
                        updateExercise(idx, {
                          defaultWeight: Number(t.replace(/[^0-9.]/g, '')) || 0,
                        })
                      }
                    />
                  </View>
                </View>
              </View>
            ))}

            {/* Custom Exercise Adder */}
            <Text style={[styles.label, { color: theme.textSecondary, marginTop: 6 }]}>
              Add custom exercise
            </Text>
            <View style={styles.addRow}>
              <TextInput
                value={newExName}
                onChangeText={setNewExName}
                placeholder="Exercise name"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.addInput,
                  {
                    backgroundColor: theme.bgElevated,
                    borderColor: theme.border,
                    color: theme.textPrimary,
                  },
                ]}
                onSubmitEditing={() => addExercise(newExName, newExGroup)}
              />
              <Pressable
                onPress={() => addExercise(newExName, newExGroup)}
                style={[
                  styles.addBtn,
                  {
                    backgroundColor: newExName.trim()
                      ? theme.cyan
                      : theme.cardElevated,
                  },
                ]}
              >
                <Plus
                  size={18}
                  color={newExName.trim() ? theme.onPrimary : theme.textMuted}
                />
              </Pressable>
            </View>

            <View style={styles.groupChips}>
              {MUSCLE_GROUPS.map((g) => {
                const active = newExGroup === g;
                return (
                  <Pressable
                    key={g}
                    onPress={() => setNewExGroup(g)}
                    style={[
                      styles.groupChip,
                      {
                        backgroundColor: active
                          ? theme.cyanSoft
                          : theme.bgElevated,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.groupChipText,
                        { color: active ? theme.cyan : theme.textMuted },
                      ]}
                    >
                      {g}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Quick-Pick Suggestions */}
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Quick pick
            </Text>
            <View style={styles.groupChips}>
              {EXERCISE_SUGGESTIONS.map((s) => {
                const alreadyAdded = exercises.some(
                  (e) => e.name.toLowerCase() === s.name.toLowerCase(),
                );
                return (
                  <Pressable
                    key={s.name}
                    onPress={() => {
                      if (!alreadyAdded) addExercise(s.name, s.muscleGroup);
                    }}
                    style={[
                      styles.suggestChip,
                      {
                        backgroundColor: alreadyAdded
                          ? theme.emeraldSoft
                          : theme.bgElevated,
                        borderColor: alreadyAdded
                          ? theme.borderEmerald
                          : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.suggestText,
                        {
                          color: alreadyAdded
                            ? theme.emerald
                            : theme.textSecondary,
                        },
                      ]}
                    >
                      {alreadyAdded ? '✓ ' : '+ '}
                      {s.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <Pressable
            onPress={handleSave}
            disabled={!canSave}
            style={[
              styles.saveBtn,
              { backgroundColor: theme.cyan, opacity: canSave ? 1 : 0.38 },
            ]}
          >
            <Text style={[styles.saveText, { color: theme.onPrimary }]}>
              {editingTemplate ? 'Save changes' : 'Save session'}
            </Text>
          </Pressable>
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
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '90%',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: { fontSize: 19, fontFamily: FONTS.bold },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: { paddingBottom: 16 },
  label: {
    fontSize: 12,
    fontFamily: FONTS.semibold,
    marginBottom: 7,
  },
  input: {
    borderRadius: SYSTEM_RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14.5,
    fontFamily: FONTS.medium,
    marginBottom: 14,
  },
  statRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  statChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: SYSTEM_RADIUS.sm,
    borderWidth: 1,
  },
  statText: { fontSize: 12, fontFamily: FONTS.bold },
  exCard: {
    borderRadius: SYSTEM_RADIUS.md,
    borderWidth: 1,
    padding: 12,
    marginBottom: 8,
  },
  exTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  exName: { fontSize: 14, fontFamily: FONTS.semibold },
  exGroup: { fontSize: 11, fontFamily: FONTS.regular },
  exControls: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  ctrlGroup: { flex: 1, gap: 4 },
  ctrlLbl: { fontSize: 10.5, fontFamily: FONTS.medium },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  stepVal: { fontSize: 13, fontFamily: FONTS.bold },
  miniInput: {
    borderRadius: 9,
    paddingHorizontal: 8,
    paddingVertical: 7,
    fontSize: 13,
    fontFamily: FONTS.bold,
    textAlign: 'center',
  },
  addRow: { flexDirection: 'row', gap: 8, marginBottom: 9 },
  addInput: {
    flex: 1,
    borderRadius: SYSTEM_RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: FONTS.medium,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: SYSTEM_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  groupChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  groupChipText: { fontSize: 11, fontFamily: FONTS.bold },
  suggestChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: SYSTEM_RADIUS.pill,
    borderWidth: 1,
  },
  suggestText: { fontSize: 11.5, fontFamily: FONTS.semibold },
  saveBtn: {
    marginTop: 6,
    borderRadius: SYSTEM_RADIUS.pill,
    paddingVertical: 15,
    alignItems: 'center',
  },
  saveText: { fontSize: 14.5, fontFamily: FONTS.bold },
});
