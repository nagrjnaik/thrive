import { Tag, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { ExpenseCategory, ExpenseKind } from '@/types/system';

const KIND_TABS: Array<{ key: ExpenseKind; label: string }> = [
  { key: 'expense', label: 'Spend' },
  { key: 'bill', label: 'Bill' },
  { key: 'investment', label: 'Invest' },
  { key: 'savings', label: 'Save' },
  { key: 'income', label: 'Income' },
];

const CATEGORIES_BY_KIND: Record<ExpenseKind, ExpenseCategory[]> = {
  expense: ['Food', 'Transport', 'Shopping', 'Health', 'Entertainment', 'Other'],
  bill: ['Rent', 'Utilities', 'Subscription', 'Bills', 'Other'],
  investment: ['SIP / Mutual Fund', 'Stocks', 'Other'],
  savings: ['Emergency Fund', 'Goal Savings', 'Other'],
  income: ['Salary', 'Other'],
};

interface AddExpenseModalProps {
  visible: boolean;
  defaultKind?: ExpenseKind;
  currencySymbol: string;
  onClose: () => void;
  onSubmit: (input: {
    title: string;
    amount: number;
    kind: ExpenseKind;
    category: ExpenseCategory;
    tag?: string;
  }) => void;
}

export function AddExpenseModal({
  visible,
  defaultKind = 'expense',
  currencySymbol,
  onClose,
  onSubmit,
}: AddExpenseModalProps) {
  const { theme } = useSystemStore();
  const insets = useSafeAreaInsets();

  const [kind, setKind] = useState<ExpenseKind>(defaultKind);
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>(CATEGORIES_BY_KIND[defaultKind][0]);

  useEffect(() => {
    if (visible) {
      setKind(defaultKind);
      setTitle('');
      setTag('');
      setAmountText('');
      setCategory(CATEGORIES_BY_KIND[defaultKind][0]);
    }
  }, [defaultKind, visible]);

  const parsedAmount = Number(amountText.replace(/[^0-9.]/g, ''));
  const canSubmit = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const categories = CATEGORIES_BY_KIND[kind];

  const handleKindChange = (next: ExpenseKind) => {
    setKind(next);
    setCategory(CATEGORIES_BY_KIND[next][0]);
  };

  const handleSave = () => {
    if (!canSubmit) return;
    onSubmit({
      title: title.trim() || tag.trim() || category,
      amount: parsedAmount,
      kind,
      category,
      tag: tag.trim() || undefined,
    });
    onClose();
  };

  const xpPreview = kind === 'investment' || kind === 'savings' ? 15 : 10;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView
        style={[styles.backdrop, { backgroundColor: theme.overlay }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.dismissArea} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.glassFillStrong,
              borderColor: theme.glassBorder,
              paddingBottom: Math.max(22, insets.bottom + 14),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />

          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              New entry
            </Text>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.cardElevated }]}
              hitSlop={8}
            >
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* 5-Way Kind Selector */}
            <View style={[styles.segmentWrap, { backgroundColor: theme.bgElevated }]}>
              {KIND_TABS.map((t) => {
                const active = kind === t.key;
                const activeColor =
                  t.key === 'expense'
                    ? theme.rose
                    : t.key === 'bill'
                      ? theme.amber
                      : t.key === 'investment'
                        ? theme.cyan
                        : theme.emerald;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => handleKindChange(t.key)}
                    style={[
                      styles.segmentBtn,
                      active && { backgroundColor: `${activeColor}22` },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        { color: active ? activeColor : theme.textMuted },
                      ]}
                    >
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Amount ({currencySymbol})
            </Text>
            <TextInput
              value={amountText}
              onChangeText={(txt) => setAmountText(txt.replace(/[^0-9.]/g, ''))}
              placeholder="0"
              placeholderTextColor={theme.textMuted}
              keyboardType="decimal-pad"
              style={[
                styles.input,
                styles.amountInput,
                {
                  backgroundColor: theme.bgElevated,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                },
              ]}
            />

            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Name / label
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={
                kind === 'bill'
                  ? 'e.g., Fiber Internet, Electricity'
                  : kind === 'investment'
                    ? 'e.g., Nifty 50 SIP'
                    : kind === 'savings'
                      ? 'e.g., Emergency stash'
                      : kind === 'income'
                        ? 'e.g., Bonus, Freelance'
                        : 'e.g., Lunch, Coffee'
              }
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.bgElevated,
                  borderColor: theme.border,
                  color: theme.textPrimary,
                },
              ]}
              maxLength={50}
            />

            {/* Custom Tag Input (highlighted for Bills, available for all) */}
            <View style={styles.tagLabelRow}>
              <Tag size={12} color={theme.textSecondary} />
              <Text style={[styles.label, { color: theme.textSecondary, marginBottom: 0 }]}>
                {kind === 'bill' ? 'Bill tag (recommended)' : 'Short tag (optional)'}
              </Text>
            </View>
            <TextInput
              value={tag}
              onChangeText={setTag}
              placeholder={kind === 'bill' ? 'e.g., Wi-Fi, Rent, OTT' : 'e.g., Work, Home'}
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.bgElevated,
                  borderColor: kind === 'bill' ? theme.amber : theme.border,
                  color: theme.textPrimary,
                  marginTop: 6,
                },
              ]}
              maxLength={18}
            />

            <Text style={[styles.label, { color: theme.textSecondary }]}>Category</Text>
            <View style={styles.chipRow}>
              {categories.map((cat) => {
                const selected = cat === category;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setCategory(cat)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected ? theme.cyanSoft : theme.bgElevated,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: selected ? theme.cyan : theme.textMuted },
                      ]}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <Pressable
            onPress={handleSave}
            disabled={!canSubmit}
            style={[
              styles.submitBtn,
              { backgroundColor: theme.cyan, opacity: canSubmit ? 1 : 0.38 },
            ]}
          >
            <Text style={[styles.submitText, { color: theme.onPrimary }]}>
              Save entry
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  dismissArea: { flex: 1 },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: '90%',
  },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  title: { fontSize: 19, fontFamily: FONTS.bold },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  segmentWrap: {
    flexDirection: 'row',
    borderRadius: SYSTEM_RADIUS.md,
    padding: 3,
    gap: 3,
    marginBottom: 15,
  },
  segmentBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 10,
  },
  segmentText: { fontSize: 11.5, fontFamily: FONTS.bold },
  label: { fontSize: 12, fontFamily: FONTS.semibold, marginBottom: 6 },
  tagLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  input: {
    borderWidth: 1,
    borderRadius: SYSTEM_RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14.5,
    fontFamily: FONTS.medium,
    marginBottom: 13,
  },
  amountInput: { fontSize: 22, fontFamily: FONTS.extrabold },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 18 },
  chip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: SYSTEM_RADIUS.sm },
  chipText: { fontSize: 12, fontFamily: FONTS.semibold },
  submitBtn: {
    marginTop: 6,
    borderRadius: SYSTEM_RADIUS.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: { fontSize: 14.5, fontFamily: FONTS.bold },
});
