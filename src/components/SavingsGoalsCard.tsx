import { Pencil, Plus, Target, Trash2, X } from 'lucide-react-native';
import React, { memo, useEffect, useState } from 'react';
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

import { useConfirm } from '@/components/ConfirmDialog';
import { sanitizeDecimalInput, useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { triggerHaptic } from '@/services/haptics';
import { useSystemStore } from '@/store/useSystemStore';
import { maskMoney } from '@/theme/financeHelpers';
import { SYSTEM_RADIUS, cardElevation } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { SavingsGoal } from '@/types/system';

interface SavingsGoalsCardProps {
  goals: SavingsGoal[];
  currencySymbol: string;
  hideAmounts?: boolean;
  onSaveGoal: (goal: {
    id?: string;
    title: string;
    targetAmount: number;
    savedAmount?: number;
  }) => void;
  onContribute: (goalId: string, delta: number) => void;
  onDeleteGoal: (goalId: string) => void;
}

export const SavingsGoalsCard = memo(function SavingsGoalsCard({
  goals,
  currencySymbol,
  hideAmounts = false,
  onSaveGoal,
  onContribute,
  onDeleteGoal,
}: SavingsGoalsCardProps) {
  const { theme } = useSystemStore();
  const { confirm } = useConfirm();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [saved, setSaved] = useState('');
  const [customGoalId, setCustomGoalId] = useState<string | null>(null);
  const [customAmount, setCustomAmount] = useState('');

  useEffect(() => {
    if (modalOpen) {
      if (editing) {
        setTitle(editing.title);
        setTarget(String(editing.targetAmount));
        setSaved(String(editing.savedAmount));
      } else {
        setTitle('');
        setTarget('');
        setSaved('0');
      }
    }
  }, [editing, modalOpen]);

  const parsedTarget = Number(target);
  const canSave = title.trim().length > 0 && Number.isFinite(parsedTarget) && parsedTarget > 0;

  const handleSave = () => {
    if (!canSave) return;
    const parsedSaved = Number(saved);
    onSaveGoal({
      id: editing?.id,
      title: title.trim(),
      targetAmount: Math.round(parsedTarget),
      savedAmount: Number.isFinite(parsedSaved) ? Math.max(0, Math.round(parsedSaved)) : 0,
    });
    setModalOpen(false);
    setEditing(null);
  };

  return (
    <View
      style={[
        styles.card,
        cardElevation(theme.mode),
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <Target size={15} color={theme.emerald} />
          <Text style={[styles.eyebrow, { color: theme.textSecondary }]}>
            SAVINGS GOALS
          </Text>
        </View>
        <Pressable
          onPress={() => {
            triggerHaptic('tick');
            setEditing(null);
            setModalOpen(true);
          }}
          style={[styles.addBtn, { backgroundColor: theme.emeraldSoft }]}
        >
          <Plus size={12.5} color={theme.emerald} strokeWidth={2.6} />
          <Text style={[styles.addBtnTxt, { color: theme.emerald }]}>New goal</Text>
        </Pressable>
      </View>

      {goals.length === 0 ? (
        <Text style={[styles.emptyTxt, { color: theme.textMuted }]}>
          Set a target like Emergency Fund or Travel to track steady progress.
        </Text>
      ) : (
        goals.map((g, idx) => {
          const pct = Math.min(100, Math.round((g.savedAmount / Math.max(1, g.targetAmount)) * 100));
          const done = g.savedAmount >= g.targetAmount;
          const barColor = done ? theme.emerald : theme.cyan;
          return (
            <View
              key={g.id}
              style={[
                styles.goalRow,
                idx > 0 && { borderTopWidth: 1, borderTopColor: theme.borderSubtle, paddingTop: 12 },
              ]}
            >
              <View style={styles.goalHead}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.goalTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                    {g.title}
                  </Text>
                  <Text style={[styles.goalMeta, { color: theme.textMuted }]}>
                    {maskMoney(g.savedAmount, currencySymbol, hideAmounts)} of{' '}
                    {maskMoney(g.targetAmount, currencySymbol, hideAmounts)} · {pct}%
                  </Text>
                </View>

                <View style={styles.iconRow}>
                  <Pressable
                    onPress={() => {
                      triggerHaptic('tick');
                      setEditing(g);
                      setModalOpen(true);
                    }}
                    hitSlop={6}
                    style={styles.iconBtn}
                  >
                    <Pencil size={13} color={theme.textMuted} />
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      confirm({
                        title: 'Delete goal?',
                        message: `Remove "${g.title}" from your savings goals?`,
                        confirmText: 'Delete',
                        tone: 'destructive',
                        onConfirm: () => onDeleteGoal(g.id),
                      })
                    }
                    hitSlop={6}
                    style={styles.iconBtn}
                  >
                    <Trash2 size={13} color={theme.textMuted} />
                  </Pressable>
                </View>
              </View>

              <View style={[styles.track, { backgroundColor: theme.bgElevated }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${Math.max(pct > 0 ? 4 : 0, pct)}%`,
                      backgroundColor: barColor,
                    },
                  ]}
                />
              </View>

              <View style={styles.contribRow}>
                {[500, 1000, 2500].map((inc) => (
                  <Pressable
                    key={inc}
                    onPress={() => onContribute(g.id, inc)}
                    style={[styles.contribChip, { backgroundColor: theme.cyanSoft }]}
                  >
                    <Text style={[styles.contribTxt, { color: theme.cyan }]}>
                      +{currencySymbol}{inc.toLocaleString()}
                    </Text>
                  </Pressable>
                ))}
                <Pressable
                  onPress={() => {
                    triggerHaptic('tick');
                    setCustomAmount('');
                    setCustomGoalId((cur) => (cur === g.id ? null : g.id));
                  }}
                  style={[
                    styles.contribChip,
                    { backgroundColor: customGoalId === g.id ? theme.emeraldSoft : theme.bgElevated },
                  ]}
                >
                  <Text
                    style={[
                      styles.contribTxt,
                      { color: customGoalId === g.id ? theme.emerald : theme.textSecondary },
                    ]}
                  >
                    Custom
                  </Text>
                </Pressable>
              </View>

              {customGoalId === g.id ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
                  <TextInput
                    value={customAmount}
                    onChangeText={(t) => setCustomAmount(sanitizeDecimalInput(t))}
                    placeholder="Amount"
                    placeholderTextColor={theme.textMuted}
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      {
                        flex: 1,
                        paddingVertical: 7,
                        fontSize: 13,
                        backgroundColor: theme.bgElevated,
                        borderColor: theme.border,
                        color: theme.textPrimary,
                      },
                    ]}
                  />
                  <Pressable
                    onPress={() => {
                      const val = Number(customAmount);
                      if (Number.isFinite(val) && val > 0) {
                        onContribute(g.id, val);
                        setCustomAmount('');
                        setCustomGoalId(null);
                      }
                    }}
                    style={[styles.contribChip, { backgroundColor: theme.emeraldSoft, paddingVertical: 9 }]}
                  >
                    <Text style={[styles.contribTxt, { color: theme.emerald }]}>+ Add</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      const val = Number(customAmount);
                      if (Number.isFinite(val) && val > 0) {
                        onContribute(g.id, -val);
                        setCustomAmount('');
                        setCustomGoalId(null);
                      }
                    }}
                    style={[styles.contribChip, { backgroundColor: theme.roseSoft, paddingVertical: 9 }]}
                  >
                    <Text style={[styles.contribTxt, { color: theme.rose }]}>− Take</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          );
        })
      )}

      {/* Add / Edit Goal Modal */}
      <Modal
        visible={modalOpen}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setModalOpen(false)}
      >
        <View
          style={[
            styles.backdrop,
            { backgroundColor: theme.overlay, paddingBottom: keyboardHeight },
          ]}
        >
          <Pressable style={{ flex: 1 }} onPress={() => setModalOpen(false)} />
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
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                  {editing ? 'Edit goal' : 'New savings goal'}
                </Text>
                <Pressable
                  onPress={() => setModalOpen(false)}
                  style={[styles.closeBtn, { backgroundColor: theme.bgElevated }]}
                >
                  <X size={17} color={theme.textSecondary} />
                </Pressable>
              </View>

              <Text style={[styles.fieldLbl, { color: theme.textSecondary }]}>Goal name</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g., Emergency Fund, Trip, Laptop"
                placeholderTextColor={theme.textMuted}
                maxLength={40}
                style={[
                  styles.input,
                  { backgroundColor: theme.bgElevated, borderColor: theme.border, color: theme.textPrimary },
                ]}
              />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.fieldLbl, { color: theme.textSecondary }]}>
                    Target ({currencySymbol})
                  </Text>
                  <TextInput
                    value={target}
                    onChangeText={(t) => setTarget(sanitizeDecimalInput(t))}
                    placeholder="50000"
                    placeholderTextColor={theme.textMuted}
                    keyboardType="decimal-pad"
                    style={[
                      styles.input,
                      { backgroundColor: theme.bgElevated, borderColor: theme.border, color: theme.textPrimary },
                    ]}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.fieldLbl, { color: theme.textSecondary }]}>
                    Saved so far
                  </Text>
                  <TextInput
                    value={saved}
                    onChangeText={(t) => setSaved(sanitizeDecimalInput(t))}
                    placeholder="0"
                    placeholderTextColor={theme.textMuted}
                    keyboardType="decimal-pad"
                    returnKeyType="done"
                    onSubmitEditing={handleSave}
                    style={[
                      styles.input,
                      { backgroundColor: theme.bgElevated, borderColor: theme.border, color: theme.textPrimary },
                    ]}
                  />
                </View>
              </View>

              <Pressable
                onPress={handleSave}
                disabled={!canSave}
                style={[styles.saveBtn, { backgroundColor: theme.cyan, opacity: canSave ? 1 : 0.4 }]}
              >
                <Text style={[styles.saveTxt, { color: theme.onPrimary }]}>
                  {editing ? 'Save goal' : 'Create goal'}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: SYSTEM_RADIUS.xl,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  titleWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  eyebrow: { fontSize: 10, fontFamily: FONTS.monoBold, letterSpacing: 1.05 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  addBtnTxt: { fontSize: 11, fontFamily: FONTS.semibold },
  emptyTxt: { fontSize: 12.5, fontFamily: FONTS.regular, lineHeight: 18 },
  goalRow: { marginBottom: 12 },
  goalHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 7 },
  goalTitle: { fontSize: 14, fontFamily: FONTS.semibold, marginBottom: 2 },
  goalMeta: { fontSize: 11, fontFamily: FONTS.mono },
  iconRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBtn: { padding: 5 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden', marginBottom: 8 },
  fill: { height: '100%', borderRadius: 3 },
  contribRow: { flexDirection: 'row', gap: 6 },
  contribChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: SYSTEM_RADIUS.pill },
  contribTxt: { fontSize: 10.5, fontFamily: FONTS.monoBold },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 10, maxHeight: '85%' },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  modalTitle: { fontSize: 18, fontFamily: FONTS.display },
  closeBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  fieldLbl: { fontSize: 11.5, fontFamily: FONTS.semibold, marginBottom: 6, marginTop: 8 },
  input: { borderRadius: SYSTEM_RADIUS.md, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 11, fontSize: 14.5, fontFamily: FONTS.medium },
  saveBtn: { marginTop: 16, borderRadius: SYSTEM_RADIUS.pill, paddingVertical: 13, alignItems: 'center' },
  saveTxt: { fontSize: 14, fontFamily: FONTS.bold },
});
