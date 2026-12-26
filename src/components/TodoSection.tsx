import { Check, Flag, Plus, Trash2 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { GlassCard } from '@/components/glass/GlassPrimitives';
import { triggerHaptic } from '@/services/haptics';
import { useSystemStore } from '@/store/useSystemStore';
import { LIFE_PILLARS } from '@/theme/habitHelpers';
import { STAT_KEYS, STAT_META, SYSTEM_RADIUS, formatDisplayDate } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { StatKey, TodoItem, TodoPriority } from '@/types/system';

const PRIORITIES: Array<{ key: TodoPriority; label: string }> = [
  { key: 'high', label: 'High' },
  { key: 'medium', label: 'Med' },
  { key: 'low', label: 'Low' },
];

export function TodoSection({ selectedDateKey }: { selectedDateKey: string }) {
  const { theme, todos, addTodo, toggleTodo, deleteTodo } = useSystemStore();
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TodoPriority>('medium');
  const [stat, setStat] = useState<StatKey>('DIS');
  const [showCompleted, setShowCompleted] = useState(false);

  const priorityColor = (p: TodoPriority) =>
    p === 'high' ? theme.rose : p === 'medium' ? theme.amber : theme.cyan;

  const { pending, completed } = useMemo(() => {
    const rank = { high: 0, medium: 1, low: 2 };
    const active = todos
      .filter((t) => !t.completed)
      .sort((a, b) => rank[a.priority] - rank[b.priority]);
    const done = todos.filter((t) => t.completed);
    return { pending: active, completed: done };
  }, [todos]);

  const handleAdd = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    addTodo({
      title: trimmed,
      priority,
      dueDate: selectedDateKey,
      stat,
    });
    setTitle('');
  };

  const renderItem = (item: TodoItem) => {
    const pColor = priorityColor(item.priority);
    const statMeta = STAT_META[item.stat];

    return (
      <Pressable
        key={item.id}
        onPress={() => toggleTodo(item.id, selectedDateKey)}
        style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.985 : 1 }] }]}
      >
        <GlassCard
          style={styles.itemCard}
          contentStyle={styles.itemInner}
          borderColor={item.completed ? theme.borderEmerald : theme.border}
        >
          <View
            style={[
              styles.checkbox,
              {
                borderColor: item.completed ? theme.emerald : pColor,
                backgroundColor: item.completed ? theme.emerald : theme.glassFillInset,
              },
            ]}
          >
            {item.completed ? <Check size={13} color="#FFFFFF" strokeWidth={3} /> : null}
          </View>

          <View style={styles.itemBody}>
            <Text
              style={[
                styles.itemTitle,
                {
                  color: item.completed ? theme.textMuted : theme.textPrimary,
                  textDecorationLine: item.completed ? 'line-through' : 'none',
                },
              ]}
              numberOfLines={2}
            >
              {item.title}
            </Text>

            <View style={styles.metaRow}>
              <View style={[styles.badge, { backgroundColor: `${pColor}1E` }]}>
                <Flag size={9} color={pColor} />
                <Text style={[styles.badgeText, { color: pColor }]}>
                  {item.priority.toUpperCase()}
                </Text>
              </View>
              <View style={[styles.badge, { backgroundColor: statMeta.bg }]}>
                <Text style={[styles.badgeText, { color: statMeta.color }]}>
                  {LIFE_PILLARS[item.stat].shortLabel}
                </Text>
              </View>
              {item.dueDate ? (
                <Text style={[styles.dueText, { color: theme.textMuted }]}>
                  {formatDisplayDate(item.dueDate)}
                </Text>
              ) : null}
            </View>
          </View>

          <Pressable
            onPress={() => {
              triggerHaptic('warning');
              deleteTodo(item.id);
            }}
            hitSlop={8}
            style={styles.delBtn}
          >
            <Trash2 size={14} color={theme.textMuted} />
          </Pressable>
        </GlassCard>
      </Pressable>
    );
  };

  return (
    <View>
      <GlassCard
        intensity="strong"
        style={styles.composer}
        contentStyle={styles.composerInner}
        borderColor={theme.heroBorder}
      >
        <View style={styles.inputRow}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Add a one-off task…"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { color: theme.textPrimary }]}
            maxLength={80}
            returnKeyType="done"
            onSubmitEditing={handleAdd}
          />
          <Pressable
            onPress={handleAdd}
            disabled={!title.trim()}
            style={({ pressed }) => [
              styles.addBtn,
              {
                backgroundColor: title.trim() ? theme.cyan : theme.glassFillInset,
                transform: [{ scale: pressed ? 0.92 : 1 }],
              },
            ]}
          >
            <Plus
              size={18}
              color={title.trim() ? '#FFFFFF' : theme.textMuted}
              strokeWidth={2.6}
            />
          </Pressable>
        </View>

        <View style={styles.controlsRow}>
          <View style={styles.chipGroup}>
            {PRIORITIES.map((p) => {
              const active = priority === p.key;
              const color = priorityColor(p.key);
              return (
                <Pressable
                  key={p.key}
                  onPress={() => {
                    triggerHaptic('tick');
                    setPriority(p.key);
                  }}
                  style={[
                    styles.miniChip,
                    { backgroundColor: active ? `${color}22` : theme.glassFillInset },
                  ]}
                >
                  <Text style={[styles.miniChipText, { color: active ? color : theme.textMuted }]}>
                    {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.chipGroup}>
            {STAT_KEYS.map((k) => {
              const active = stat === k;
              const m = STAT_META[k];
              return (
                <Pressable
                  key={k}
                  onPress={() => {
                    triggerHaptic('tick');
                    setStat(k);
                  }}
                  style={[
                    styles.miniChip,
                    { backgroundColor: active ? m.bg : theme.glassFillInset },
                  ]}
                >
                  <Text style={[styles.miniChipText, { color: active ? m.color : theme.textMuted }]}>
                    {LIFE_PILLARS[k].shortLabel}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </GlassCard>

      {pending.length > 0 ? (
        pending.map(renderItem)
      ) : (
        <GlassCard contentStyle={styles.emptyCard}>
          <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
            All caught up
          </Text>
          <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
            Add a priority task above to stay focused today.
          </Text>
        </GlassCard>
      )}

      {completed.length > 0 ? (
        <View style={styles.completedWrap}>
          <Pressable
            onPress={() => {
              triggerHaptic('tick');
              setShowCompleted((s) => !s);
            }}
            style={styles.completedHeader}
          >
            <Text style={[styles.completedLabel, { color: theme.textMuted }]}>
              {showCompleted ? 'Hide' : 'Show'} completed ({completed.length})
            </Text>
          </Pressable>
          {showCompleted ? completed.map(renderItem) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  composer: {
    marginBottom: 12,
    borderRadius: SYSTEM_RADIUS.lg,
  },
  composerInner: {
    padding: 13,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    fontFamily: FONTS.medium,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 6,
  },
  chipGroup: {
    flexDirection: 'row',
    gap: 4,
  },
  miniChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  miniChipText: {
    fontSize: 10.5,
    fontFamily: FONTS.semibold,
  },
  itemCard: {
    marginBottom: 10,
    borderRadius: SYSTEM_RADIUS.lg,
  },
  itemInner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
  },
  checkbox: {
    width: 23,
    height: 23,
    borderRadius: 8,
    borderWidth: 1.7,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  itemBody: { flex: 1 },
  itemTitle: {
    fontSize: 14.5,
    fontFamily: FONTS.semibold,
    marginBottom: 5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 7,
  },
  badgeText: {
    fontSize: 9.5,
    fontFamily: FONTS.bold,
  },
  dueText: {
    fontSize: 10.5,
    fontFamily: FONTS.medium,
  },
  delBtn: { padding: 5 },
  emptyCard: {
    paddingVertical: 26,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 14.5,
    fontFamily: FONTS.semibold,
    marginBottom: 3,
  },
  emptySub: {
    fontSize: 12.5,
    fontFamily: FONTS.regular,
  },
  completedWrap: { marginTop: 6 },
  completedHeader: { paddingVertical: 8, paddingHorizontal: 4 },
  completedLabel: { fontSize: 12, fontFamily: FONTS.semibold },
});
