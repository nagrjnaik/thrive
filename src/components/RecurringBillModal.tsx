import { X } from 'lucide-react-native';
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

import { sanitizeDecimalInput, useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { RecurringBillTemplate } from '@/types/system';

interface RecurringBillModalProps {
  visible: boolean;
  currencySymbol: string;
  editingBill?: RecurringBillTemplate | null;
  onClose: () => void;
  onSave: (bill: Omit<RecurringBillTemplate, 'id'> & { id?: string }) => void;
}

export function RecurringBillModal({
  visible,
  currencySymbol,
  editingBill = null,
  onClose,
  onSave,
}: RecurringBillModalProps) {
  const { theme } = useSystemStore();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [tag, setTag] = useState('');
  const [dueDay, setDueDay] = useState('5');

  useEffect(() => {
    if (visible) {
      if (editingBill) {
        setName(editingBill.name);
        setAmount(String(editingBill.amount));
        setTag(editingBill.tag);
        setDueDay(String(editingBill.dueDay));
      } else {
        setName('');
        setAmount('');
        setTag('');
        setDueDay('1');
      }
    }
  }, [editingBill, visible]);

  const parsedAmount = Number(amount.replace(/[^0-9.]/g, ''));
  const parsedDay = Math.max(1, Math.min(31, Math.round(Number(dueDay.replace(/[^0-9]/g, '')) || 1)));
  const canSave = name.trim().length > 0 && Number.isFinite(parsedAmount) && parsedAmount > 0;

  const handleSave = () => {
    if (!canSave) return;
    onSave({
      id: editingBill?.id,
      name: name.trim(),
      amount: parsedAmount,
      tag: tag.trim() || 'Bill',
      dueDay: parsedDay,
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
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

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              {editingBill ? 'Edit recurring bill' : 'New recurring bill'}
            </Text>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.cardElevated }]}
            >
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          </View>

          <Text style={[styles.label, { color: theme.textSecondary }]}>Bill name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g., Home Rent, Fiber Wi-Fi, Electricity"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.bgElevated, borderColor: theme.border, color: theme.textPrimary }]}
            maxLength={40}
          />

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                Amount ({currencySymbol})
              </Text>
              <TextInput
                value={amount}
                onChangeText={(t) => setAmount(sanitizeDecimalInput(t))}
                placeholder="1000"
                placeholderTextColor={theme.textMuted}
                keyboardType="decimal-pad"
                style={[styles.input, { backgroundColor: theme.bgElevated, borderColor: theme.border, color: theme.textPrimary }]}
              />
            </View>
            <View style={{ width: 96 }}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>Due day</Text>
              <TextInput
                value={dueDay}
                onChangeText={(t) => setDueDay(t.replace(/[^0-9]/g, ''))}
                placeholder="5"
                placeholderTextColor={theme.textMuted}
                keyboardType="number-pad"
                maxLength={2}
                style={[styles.input, { backgroundColor: theme.bgElevated, borderColor: theme.border, color: theme.textPrimary }]}
              />
            </View>
          </View>

          <Text style={[styles.label, { color: theme.textSecondary }]}>Short tag</Text>
          <TextInput
            value={tag}
            onChangeText={setTag}
            placeholder="e.g., Wi-Fi, Rent, OTT, Gym"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.bgElevated, borderColor: theme.amber, color: theme.textPrimary }]}
            maxLength={16}
          />

          <Pressable
            onPress={handleSave}
            disabled={!canSave}
            style={[styles.saveBtn, { backgroundColor: theme.cyan, opacity: canSave ? 1 : 0.38 }]}
          >
            <Text style={[styles.saveText, { color: theme.onPrimary }]}>
              {editingBill ? 'Save changes' : 'Save bill'}
            </Text>
          </Pressable>
          </ScrollView>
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
  },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  title: { fontSize: 19, fontFamily: FONTS.bold },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 12, fontFamily: FONTS.semibold, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: SYSTEM_RADIUS.md,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14.5,
    fontFamily: FONTS.medium,
    marginBottom: 14,
  },
  twoCol: { flexDirection: 'row', gap: 10 },
  saveBtn: {
    marginTop: 4,
    borderRadius: SYSTEM_RADIUS.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveText: { fontSize: 14.5, fontFamily: FONTS.bold },
});
