import { Trash2 } from 'lucide-react-native';
import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useConfirm } from '@/components/ConfirmDialog';
import { useSystemStore } from '@/store/useSystemStore';
import { LIFE_PILLARS } from '@/theme/habitHelpers';
import { STAT_META, SYSTEM_RADIUS, formatDisplayDate } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { StudySession } from '@/types/system';

interface StudyHistoryCardProps {
  session: StudySession;
  onDelete: (sessionId: string) => void;
}

export const StudyHistoryCard = memo(function StudyHistoryCard({ session, onDelete }: StudyHistoryCardProps) {
  const { theme } = useSystemStore();
  const { confirm } = useConfirm();
  const statMeta = STAT_META[session.stat];

  const handleConfirmDelete = () => {
    confirm({
      title: 'Delete session?',
      message: `Remove "${session.subject}" (${session.durationMinutes}m) from your history?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      tone: 'destructive',
      onConfirm: () => onDelete(session.id),
    });
  };

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={styles.topRow}>
        <View style={styles.titleWrap}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>{session.subject}</Text>
          <Text style={[styles.subText, { color: theme.textMuted }]}>
            {session.category} · {formatDisplayDate(session.dateKey)}
          </Text>
        </View>
        <Pressable onPress={handleConfirmDelete} hitSlop={8} style={styles.deleteBtn}>
          <Trash2 size={14} color={theme.textMuted} />
        </Pressable>
      </View>

      <View style={styles.badgeRow}>
        <View style={[styles.badge, { backgroundColor: statMeta.bg }]}>
          <Text style={[styles.badgeText, { color: statMeta.color }]}>
            {LIFE_PILLARS[session.stat].shortLabel}
          </Text>
        </View>
        <Text style={[styles.durationText, { color: theme.textSecondary }]}>
          {session.durationMinutes} min
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { borderRadius: SYSTEM_RADIUS.lg, borderWidth: 1, padding: 15, marginBottom: 10 },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 },
  titleWrap: { flex: 1 },
  title: { fontSize: 15, fontFamily: FONTS.semibold, marginBottom: 2 },
  subText: { fontSize: 12, fontFamily: FONTS.regular },
  deleteBtn: { padding: 5 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  badge: { paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: SYSTEM_RADIUS.pill },
  badgeText: { fontSize: 10, fontFamily: FONTS.extrabold },
  durationText: { fontSize: 12, fontFamily: FONTS.semibold },
});
