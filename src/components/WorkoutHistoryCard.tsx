import { BookmarkPlus, Trash2 } from 'lucide-react-native';
import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useConfirm } from '@/components/ConfirmDialog';
import { useSystemStore } from '@/store/useSystemStore';
import { LIFE_PILLARS } from '@/theme/habitHelpers';
import { STAT_META, SYSTEM_RADIUS, formatDisplayDate } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import { computeSessionVolume, countCompletedSets } from '@/theme/workoutTemplates';
import type { WeightUnit, WorkoutSession } from '@/types/system';

interface WorkoutHistoryCardProps {
  session: WorkoutSession;
  weightUnit: WeightUnit;
  onSaveAsTemplate?: (session: WorkoutSession) => void;
  onDelete: (sessionId: string) => void;
}

export const WorkoutHistoryCard = memo(function WorkoutHistoryCard({
  session,
  weightUnit,
  onSaveAsTemplate,
  onDelete,
}: WorkoutHistoryCardProps) {
  const { theme } = useSystemStore();
  const { confirm } = useConfirm();
  const completedSets = countCompletedSets(session);
  const volume = computeSessionVolume(session);
  const statMeta = STAT_META[session.stat];

  const handleConfirmDelete = () => {
    confirm({
      title: 'Delete workout?',
      message: `Remove "${session.title}" from your history?`,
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
          <Text style={[styles.title, { color: theme.textPrimary }]}>{session.title}</Text>
          <Text style={[styles.dateText, { color: theme.textMuted }]}>
            {formatDisplayDate(session.dateKey)}
          </Text>
        </View>
        <View style={styles.actions}>
          {onSaveAsTemplate && session.exercises.length > 0 ? (
            <Pressable
              onPress={() => onSaveAsTemplate(session)}
              hitSlop={8}
              style={styles.iconBtn}
              accessibilityLabel="Save as template"
            >
              <BookmarkPlus size={15} color={theme.cyan} />
            </Pressable>
          ) : null}
          <Pressable onPress={handleConfirmDelete} hitSlop={8} style={styles.iconBtn}>
            <Trash2 size={14} color={theme.textMuted} />
          </Pressable>
        </View>
      </View>

      <View style={styles.badgesRow}>
        <View style={[styles.badge, { backgroundColor: statMeta.bg }]}>
          <Text style={[styles.badgeText, { color: statMeta.color }]}>
            {LIFE_PILLARS[session.stat].shortLabel}
          </Text>
        </View>
        <Text style={[styles.metaText, { color: theme.textSecondary }]}>
          {completedSets} {completedSets === 1 ? 'set' : 'sets'}
        </Text>
        {volume > 0 ? (
          <Text style={[styles.metaText, { color: theme.textSecondary }]}>
            · {volume.toLocaleString()} {weightUnit} lifted
          </Text>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { borderRadius: SYSTEM_RADIUS.lg, borderWidth: 1, padding: 15, marginBottom: 10 },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 },
  titleWrap: { flex: 1 },
  title: { fontSize: 15, fontFamily: FONTS.semibold, marginBottom: 2 },
  dateText: { fontSize: 12, fontFamily: FONTS.regular },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  iconBtn: { padding: 5 },
  badgesRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 },
  badge: { paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: SYSTEM_RADIUS.pill },
  badgeText: { fontSize: 10, fontFamily: FONTS.extrabold },
  metaText: { fontSize: 12, fontFamily: FONTS.semibold },
});
