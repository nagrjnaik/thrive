import { Trash2 } from 'lucide-react-native';
import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useConfirm } from '@/components/ConfirmDialog';
import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS, formatDisplayDate } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { SleepLog } from '@/types/system';

const QUALITY_LABELS: Record<number, string> = { 1: 'Rough', 2: 'Low', 3: 'Okay', 4: 'Good', 5: 'Great' };

interface SleepHistoryCardProps {
  log: SleepLog;
  onDelete: (dateKey: string) => void;
}

export const SleepHistoryCard = memo(function SleepHistoryCard({ log, onDelete }: SleepHistoryCardProps) {
  const { theme } = useSystemStore();
  const { confirm } = useConfirm();

  const handleConfirmDelete = () => {
    confirm({
      title: 'Delete sleep log?',
      message: `Remove sleep log for ${formatDisplayDate(log.dateKey)}?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      tone: 'destructive',
      onConfirm: () => onDelete(log.dateKey),
    });
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={styles.topRow}>
        <View style={styles.titleWrap}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {log.durationHours.toFixed(1)}h · {QUALITY_LABELS[log.quality] ?? 'Okay'}
          </Text>
          <Text style={[styles.subText, { color: theme.textMuted }]}>{formatDisplayDate(log.dateKey)}</Text>
        </View>
        <Pressable onPress={handleConfirmDelete} hitSlop={8} style={styles.deleteBtn}>
          <Trash2 size={14} color={theme.textMuted} />
        </Pressable>
      </View>

      {log.note ? <Text style={[styles.noteText, { color: theme.textSecondary }]}>{log.note}</Text> : null}

      <View style={styles.badgeRow}>
        <View style={[styles.badge, { backgroundColor: theme.violetSoft }]}>
          <Text style={[styles.badgeText, { color: theme.violet }]}>
            Quality {log.quality}/5
          </Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { borderRadius: SYSTEM_RADIUS.lg, borderWidth: 1, padding: 15, marginBottom: 10 },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 },
  titleWrap: { flex: 1 },
  title: { fontSize: 15, fontFamily: FONTS.semibold, marginBottom: 2 },
  subText: { fontSize: 12, fontFamily: FONTS.regular },
  noteText: { fontSize: 12.5, fontFamily: FONTS.regular, marginBottom: 9 },
  deleteBtn: { padding: 5 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  badge: { paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: SYSTEM_RADIUS.pill },
  badgeText: { fontSize: 10, fontFamily: FONTS.extrabold },
});
