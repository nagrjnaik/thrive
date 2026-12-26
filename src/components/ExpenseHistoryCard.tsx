import { Tag, Trash2 } from 'lucide-react-native';
import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useConfirm } from '@/components/ConfirmDialog';
import { useSystemStore } from '@/store/useSystemStore';
import { maskMoney } from '@/theme/financeHelpers';
import { SYSTEM_RADIUS, formatDisplayDate } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { ExpenseEntry, ExpenseKind } from '@/types/system';

interface ExpenseHistoryCardProps {
  entry: ExpenseEntry;
  currencySymbol: string;
  hideAmounts?: boolean;
  onEdit?: (entry: ExpenseEntry) => void;
  onDelete: (entryId: string) => void;
}

const KIND_LABELS: Record<ExpenseKind, string> = {
  expense: 'Spend',
  bill: 'Bill',
  investment: 'Invest',
  savings: 'Save',
  income: 'Income',
};

export const ExpenseHistoryCard = memo(function ExpenseHistoryCard({
  entry,
  currencySymbol,
  hideAmounts = false,
  onEdit,
  onDelete,
}: ExpenseHistoryCardProps) {
  const { theme } = useSystemStore();
  const { confirm } = useConfirm();

  const colorMap: Record<ExpenseKind, { fg: string; bg: string }> = {
    expense: { fg: theme.rose, bg: theme.roseSoft },
    bill: { fg: theme.amber, bg: theme.amberSoft },
    investment: { fg: theme.cyan, bg: theme.cyanSoft },
    savings: { fg: theme.emerald, bg: theme.emeraldSoft },
    income: { fg: theme.emerald, bg: theme.emeraldSoft },
  };

  const c = colorMap[entry.kind] ?? colorMap.expense;
  const isPositive = entry.kind === 'income';

  const handleConfirmDelete = () => {
    confirm({
      title: 'Delete entry?',
      message: `Remove "${entry.title}" (${currencySymbol}${entry.amount})?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      tone: 'destructive',
      onConfirm: () => onDelete(entry.id),
    });
  };

  return (
    <Pressable
      onPress={onEdit ? () => onEdit(entry) : undefined}
      disabled={!onEdit}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={styles.leftCol}>
        <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={1}>
          {entry.title}
        </Text>
        <View style={styles.metaRow}>
          <View style={[styles.badge, { backgroundColor: c.bg }]}>
            <Text style={[styles.badgeText, { color: c.fg }]}>
              {KIND_LABELS[entry.kind]}
            </Text>
          </View>
          {entry.paymentMethod ? (
            <View style={[styles.tagPill, { backgroundColor: theme.bgElevated }]}>
              <Text style={[styles.tagText, { color: theme.textSecondary }]}>
                {entry.paymentMethod}
              </Text>
            </View>
          ) : null}
          {entry.tag ? (
            <View style={[styles.tagPill, { backgroundColor: theme.bgElevated }]}>
              <Tag size={9} color={theme.textSecondary} />
              <Text style={[styles.tagText, { color: theme.textSecondary }]}>
                {entry.tag}
              </Text>
            </View>
          ) : null}
          <Text style={[styles.dateText, { color: theme.textMuted }]}>
            {formatDisplayDate(entry.dateKey)}
          </Text>
        </View>
      </View>

      <View style={styles.rightCol}>
        <Text style={[styles.amountText, { color: isPositive ? theme.emerald : c.fg }]}>
          {hideAmounts
            ? `${currencySymbol}••••`
            : `${isPositive ? '+' : '-'}${maskMoney(entry.amount, currencySymbol, false)}`}
        </Text>
        <Pressable onPress={handleConfirmDelete} hitSlop={8} style={styles.deleteBtn}>
          <Trash2 size={14} color={theme.textMuted} />
        </Pressable>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: SYSTEM_RADIUS.lg,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 9,
    gap: 10,
  },
  leftCol: { flex: 1 },
  title: { fontSize: 14.5, fontFamily: FONTS.semibold, marginBottom: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  badge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontFamily: FONTS.bold },
  tagPill: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  tagText: { fontSize: 10, fontFamily: FONTS.semibold },
  dateText: { fontSize: 11, fontFamily: FONTS.regular },
  rightCol: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  amountText: { fontSize: 14.5, fontFamily: FONTS.bold },
  xpText: { fontSize: 9.5, fontFamily: FONTS.semibold },
  deleteBtn: { padding: 5 },
});
