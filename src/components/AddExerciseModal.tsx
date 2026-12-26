import { X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS } from '@/theme/systemTheme';
import { MUSCLE_GROUPS } from '@/theme/workoutTemplates';
import type { MuscleGroup } from '@/types/system';

interface AddExerciseModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (name: string, muscleGroup: MuscleGroup) => void;
}

export function AddExerciseModal({ visible, onClose, onSubmit }: AddExerciseModalProps) {
  const { theme } = useSystemStore();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>('Push');

  useEffect(() => {
    if (visible) {
      setName('');
      setMuscleGroup('Push');
    }
  }, [visible]);

  const canSubmit = name.trim().length > 0;

  const handleAdd = () => {
    if (!canSubmit) return;
    onSubmit(name.trim(), muscleGroup);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.backdrop, { backgroundColor: theme.overlay, paddingBottom: keyboardHeight }]}>
        <Pressable style={styles.dismissArea} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.glassFillStrong,
              borderColor: theme.glassBorder,
              paddingBottom: keyboardHeight > 0 ? 16 : Math.max(22, insets.bottom + 14),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.textPrimary }]}>Add exercise</Text>
            <Pressable onPress={onClose} style={[styles.closeBtn, { backgroundColor: theme.cardElevated }]} hitSlop={8}>
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          </View>

          <Text style={[styles.label, { color: theme.textSecondary }]}>Exercise name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g., Bulgarian Split Squat"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.bgElevated, borderColor: theme.border, color: theme.textPrimary }]}
            maxLength={50}
            returnKeyType="done"
            onSubmitEditing={handleAdd}
          />

          <Text style={[styles.label, { color: theme.textSecondary }]}>Muscle group</Text>
          <View style={styles.chipRow}>
            {MUSCLE_GROUPS.map((group) => {
              const selected = group === muscleGroup;
              return (
                <Pressable
                  key={group}
                  onPress={() => setMuscleGroup(group)}
                  style={[styles.chip, { backgroundColor: selected ? theme.cyanSoft : theme.bgElevated }]}
                >
                  <Text style={[styles.chipText, { color: selected ? theme.cyan : theme.textSecondary }]}>{group}</Text>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={handleAdd}
            disabled={!canSubmit}
            style={[styles.submitBtn, { backgroundColor: theme.cyan, opacity: canSubmit ? 1 : 0.38 }]}
          >
            <Text style={[styles.submitText, { color: theme.onPrimary }]}>Add to workout</Text>
          </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  dismissArea: { flex: 1 },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, paddingHorizontal: 22, paddingTop: 10 },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  title: { fontSize: 20, fontWeight: '700' },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 12, fontWeight: '500', marginBottom: 7 },
  input: { borderWidth: 1, borderRadius: SYSTEM_RADIUS.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, marginBottom: 16 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: SYSTEM_RADIUS.sm },
  chipText: { fontSize: 13, fontWeight: '600' },
  submitBtn: { borderRadius: SYSTEM_RADIUS.pill, paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
  submitText: { fontSize: 14.5, fontWeight: '700' },
});
