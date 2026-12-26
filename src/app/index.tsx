import {
  BarChart3,
  CalendarDays,
  ChevronRight,
  Plus,
  Sparkles,
  UserRound,
  Waves,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddQuestModal } from '@/components/AddQuestModal';
import { CalendarTrackerModal } from '@/components/CalendarTrackerModal';
import { DailyRitualCard } from '@/components/DailyRitualCard';
import {
  GlassBackdrop,
  GlassCard,
  GlassSegmentedControl,
} from '@/components/glass/GlassPrimitives';
import { InsightsModal } from '@/components/InsightsModal';
import { FloatingGlassToast } from '@/components/MilestoneBanner';
import { ProfileModal } from '@/components/ProfileModal';
import { QuestCard } from '@/components/QuestCard';
import { SystemHeader } from '@/components/SystemHeader';
import { TodoSection } from '@/components/TodoSection';
import { UrgeSurfModal } from '@/components/UrgeSurfModal';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { triggerHaptic } from '@/services/haptics';
import { useSystemStore } from '@/store/useSystemStore';
import { getSmartNextHabit } from '@/theme/psychologyHelpers';
import { useResponsiveLayout } from '@/theme/responsive';
import { SYSTEM_RADIUS, cardElevation, formatDisplayDate } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { CreateQuestInput, Quest, QuestKind } from '@/types/system';

type ActiveSection = 'habit' | 'anti_habit' | 'todo';

export default function IndexScreen() {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const {
    state,
    theme,
    isHydrated,
    todayKey,
    habits,
    restraints,
    todos,
    ritualsData,
    lastFeedback,
    getQuestStatus,
    getQuestProgress,
    getQuestStreak,
    toggleHabitQuest,
    completeHabitQuest,
    incrementQuestCounter,
    setAntiHabitStatus,
    addQuest,
    updateQuest,
    deleteQuest,
    recordUrgeSurfed,
    logStudySession,
  } = useSystemStore();

  const [activeTab, setActiveTab] = useState<ActiveSection>('habit');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [modalVisible, setModalVisible] = useState(false);
  const [profileVisible, setProfileVisible] = useState(false);
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [insightsVisible, setInsightsVisible] = useState(false);
  const [urgeSurfVisible, setUrgeSurfVisible] = useState(false);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);

  useEffect(() => {
    setSelectedDateKey(todayKey);
  }, [todayKey]);

  const isViewingToday = selectedDateKey === todayKey;
  const displayedDate = useMemo(() => formatDisplayDate(selectedDateKey), [selectedDateKey]);

  const selectedDayLog = useMemo(
    () =>
      state.dailyLogs[selectedDateKey] ?? {
        dateKey: selectedDateKey,
        quests: {},
        xpEarned: 0,
        xpPenalty: 0,
        completedCount: 0,
        avoidedCount: 0,
        slippedCount: 0,
      },
    [selectedDateKey, state.dailyLogs],
  );

  const completedHabitsCount = useMemo(
    () => habits.filter((q) => getQuestStatus(q.id, selectedDateKey) === 'completed').length,
    [getQuestStatus, habits, selectedDateKey],
  );
  const avoidedRestraintsCount = useMemo(
    () => restraints.filter((q) => getQuestStatus(q.id, selectedDateKey) === 'avoided').length,
    [getQuestStatus, restraints, selectedDateKey],
  );
  const pendingTodosCount = useMemo(
    () => todos.filter((t) => !t.completed).length,
    [todos],
  );

  const nextBestHabit = useMemo(
    () => getSmartNextHabit(habits, selectedDayLog),
    [habits, selectedDayLog],
  );

  const handleOpenCreate = useCallback(() => {
    triggerHaptic('medium');
    setEditingQuest(null);
    setModalVisible(true);
  }, []);

  const handleOpenEdit = useCallback((quest: Quest) => {
    setEditingQuest(quest);
    setModalVisible(true);
  }, []);

  const handleToggleHabit = useCallback(
    (id: string) => toggleHabitQuest(id, selectedDateKey),
    [selectedDateKey, toggleHabitQuest],
  );

  const handleCompleteHabit = useCallback(
    (id: string) => completeHabitQuest(id, selectedDateKey),
    [completeHabitQuest, selectedDateKey],
  );

  const handleIncrementCounter = useCallback(
    (id: string, delta: number) => incrementQuestCounter(id, delta, selectedDateKey),
    [incrementQuestCounter, selectedDateKey],
  );

  const handleSetAntiHabit = useCallback(
    (id: string, target: 'avoided' | 'slipped') =>
      setAntiHabitStatus(id, target, selectedDateKey),
    [selectedDateKey, setAntiHabitStatus],
  );

  const handleSubmitModal = (input: CreateQuestInput, editingQuestId?: string) => {
    if (editingQuestId) updateQuest(editingQuestId, input);
    else addQuest(input);
  };

  if (!isHydrated) {
    return (
      <GlassBackdrop>
        <SafeAreaView style={styles.loadingScreen}>
          <ActivityIndicator size="large" color={theme.cyan} />
        </SafeAreaView>
      </GlassBackdrop>
    );
  }

  const modalDefaultKind: QuestKind = activeTab === 'anti_habit' ? 'anti_habit' : 'habit';
  const dockClearance = Math.max(108, insets.bottom + 100);

  return (
    <GlassBackdrop>
      <SafeAreaView style={styles.flex} edges={['top', 'left', 'right']}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: horizontalPadding,
              maxWidth: contentMaxWidth,
              width: '100%',
              alignSelf: 'center',
              paddingBottom:
                keyboardHeight > 0 ? keyboardHeight + 28 : dockClearance + 74,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* Large-Title Header */}
          <View style={styles.topHeader}>
            <View>
              <Text style={[styles.dateEyebrow, { color: theme.textSecondary }]}>
                {isViewingToday
                  ? displayedDate.toUpperCase()
                  : `PAST · ${displayedDate.toUpperCase()}`}
              </Text>
              <View style={styles.brandRow}>
                <Text style={[styles.brandTitle, { color: theme.textPrimary }]}>
                  Thrive
                </Text>
                <View style={[styles.brandDot, { backgroundColor: theme.cyan }]} />
              </View>
            </View>

            {/* Frosted Glass Action Pill Cluster */}
            <View
              style={[
                styles.iconCluster,
                cardElevation(theme.mode),
                {
                  backgroundColor: theme.glassFillStrong,
                  borderColor: theme.glassBorder,
                },
              ]}
            >
              <Pressable
                onPress={() => {
                  triggerHaptic('tick');
                  setInsightsVisible(true);
                }}
                style={({ pressed }) => [styles.clusterBtn, pressed && { opacity: 0.55 }]}
                accessibilityLabel="Open insights"
              >
                <BarChart3 size={17} color={theme.textPrimary} strokeWidth={2} />
              </Pressable>
              <View style={[styles.clusterDivider, { backgroundColor: theme.borderSubtle }]} />
              <Pressable
                onPress={() => {
                  triggerHaptic('tick');
                  setCalendarVisible(true);
                }}
                style={({ pressed }) => [
                  styles.clusterBtn,
                  !isViewingToday && { backgroundColor: theme.cyanSoft },
                  pressed && { opacity: 0.55 },
                ]}
                accessibilityLabel="Open calendar"
              >
                <CalendarDays
                  size={17}
                  color={isViewingToday ? theme.textPrimary : theme.cyan}
                  strokeWidth={2}
                />
              </Pressable>
              <View style={[styles.clusterDivider, { backgroundColor: theme.borderSubtle }]} />
              <Pressable
                onPress={() => {
                  triggerHaptic('tick');
                  setProfileVisible(true);
                }}
                style={({ pressed }) => [styles.clusterBtn, pressed && { opacity: 0.55 }]}
                accessibilityLabel="Open profile"
              >
                <UserRound size={17} color={theme.textPrimary} strokeWidth={2} />
              </Pressable>
            </View>
          </View>

          {/* Editorial Streak Crest Hero Card */}
          <SystemHeader
            todayLog={selectedDayLog}
            totalHabits={habits.length}
            totalRestraints={restraints.length}
            selectedDateKey={selectedDateKey}
          />

          {/* Behavioral Science Daily Ritual (Mood + #1 Intention) */}
          <DailyRitualCard
            dateKey={selectedDateKey}
            entry={ritualsData.days[selectedDateKey]}
          />

          {/* Quick Psychology Tools Row — 1 tap from Today (zero hunting) */}
          <View style={styles.quickToolsRow}>
            <Pressable
              onPress={() => {
                triggerHaptic('medium');
                setUrgeSurfVisible(true);
              }}
              style={({ pressed }) => [
                styles.quickToolPill,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Waves size={14} color={theme.violet} />
              <Text style={[styles.quickToolTxt, { color: theme.textPrimary }]}>
                90s Urge Surf
              </Text>
              {(ritualsData?.urgesSurfed ?? 0) > 0 ? (
                <Text style={[styles.quickToolBadge, { color: theme.violet }]}>
                  {ritualsData.urgesSurfed}
                </Text>
              ) : null}
            </Pressable>

            <Pressable
              onPress={() => {
                triggerHaptic('medium');
                logStudySession({
                  subject: '2-Min Quick Start',
                  category: 'Deep Work',
                  durationMinutes: 2,
                });
              }}
              style={({ pressed }) => [
                styles.quickToolPill,
                {
                  backgroundColor: theme.card,
                  borderColor: theme.border,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Sparkles size={14} color={theme.emerald} />
              <Text style={[styles.quickToolTxt, { color: theme.textPrimary }]}>
                2m Quick Win
              </Text>
            </Pressable>
          </View>

          {/* Smart "Next Up" Focus Prompt (Hick's Law — reduces decision fatigue) */}
          {nextBestHabit && activeTab === 'habit' && completedHabitsCount < habits.length ? (
            <Pressable
              onPress={() => handleToggleHabit(nextBestHabit.id)}
              style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.985 : 1 }] }]}
            >
              <GlassCard
                style={styles.nextUpCard}
                contentStyle={styles.nextUpInner}
                borderColor={theme.heroBorder}
              >
                <View style={[styles.nextUpIcon, { backgroundColor: theme.cyanSoft }]}>
                  <Sparkles size={13} color={theme.cyan} />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.nextUpEyebrow, { color: theme.cyan }]}>
                    NEXT SMALL WIN
                  </Text>
                  <Text style={[styles.nextUpTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                    {nextBestHabit.tinyVersion
                      ? `${nextBestHabit.title} · ${nextBestHabit.tinyVersion}`
                      : nextBestHabit.title}
                  </Text>
                </View>
                <Text style={[styles.tapTxt, { color: theme.cyan }]}>Tap</Text>
              </GlassCard>
            </Pressable>
          ) : null}

          {/* Sliding Segmented Control */}
          <GlassSegmentedControl
            value={activeTab}
            onChange={setActiveTab}
            style={styles.segmentWrap}
            options={[
              { key: 'habit', label: 'Habits', badge: `${completedHabitsCount}/${habits.length}` },
              { key: 'anti_habit', label: 'Avoid', badge: `${avoidedRestraintsCount}/${restraints.length}` },
              { key: 'todo', label: 'To-Do', badge: `${pendingTodosCount}` },
            ]}
          />

          {/* Evidence-Based Urge Surf Banner on Avoid Tab */}
          {activeTab === 'anti_habit' ? (
            <Pressable
              onPress={() => {
                triggerHaptic('medium');
                setUrgeSurfVisible(true);
              }}
              style={({ pressed }) => [{ transform: [{ scale: pressed ? 0.985 : 1 }] }]}
            >
              <GlassCard
                style={styles.urgeCard}
                contentStyle={styles.urgeInner}
                borderColor={theme.borderViolet}
              >
                <View style={[styles.urgeIcon, { backgroundColor: theme.violetSoft }]}>
                  <Waves size={17} color={theme.violet} />
                </View>
                <View style={styles.flex}>
                  <Text style={[styles.urgeTitle, { color: theme.textPrimary }]}>
                    Feeling tempted? Ride the 90s wave
                  </Text>
                  <Text style={[styles.urgeSub, { color: theme.textSecondary }]}>
                    Mindful urge surfing · {ritualsData.urgesSurfed} surfed so far
                  </Text>
                </View>
                <ChevronRight size={16} color={theme.violet} />
              </GlassCard>
            </Pressable>
          ) : null}

          {/* Content List */}
          {activeTab === 'todo' ? (
            <TodoSection selectedDateKey={selectedDateKey} />
          ) : (activeTab === 'habit' ? habits : restraints).length > 0 ? (
            (activeTab === 'habit' ? habits : restraints).map((quest) => (
              <QuestCard
                key={quest.id}
                quest={quest}
                status={getQuestStatus(quest.id, selectedDateKey)}
                progressCount={getQuestProgress(quest.id, selectedDateKey)}
                streak={getQuestStreak(quest.id, selectedDateKey)}
                onToggleHabit={handleToggleHabit}
                onCompleteHabit={handleCompleteHabit}
                onIncrementCounter={handleIncrementCounter}
                onSetAntiHabit={handleSetAntiHabit}
                onEdit={handleOpenEdit}
                onDelete={deleteQuest}
              />
            ))
          ) : (
            <GlassCard contentStyle={styles.emptyCard}>
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                {activeTab === 'habit' ? 'No daily habits yet' : 'Nothing to avoid yet'}
              </Text>
              <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                Tap + to add your first {activeTab === 'habit' ? 'habit' : 'item to avoid'}.
              </Text>
            </GlassCard>
          )}
        </ScrollView>

        {lastFeedback ? (
          <FloatingGlassToast
            label={lastFeedback.label}
            tone={lastFeedback.tone}
            bottomOffset={dockClearance + 12}
          />
        ) : null}

        {/* Translucent-Rimmed Floating Action Button */}
        {activeTab !== 'todo' && keyboardHeight === 0 ? (
          <Pressable
            onPress={handleOpenCreate}
            style={({ pressed }) => [
              styles.fab,
              {
                bottom: dockClearance - 2,
                backgroundColor: theme.cyan,
                shadowColor: theme.cyan,
                borderColor: 'rgba(255,255,255,0.42)',
                borderWidth: 1,
              },
              pressed && { opacity: 0.9, transform: [{ scale: 0.92 }] },
            ]}
            accessibilityLabel="Add new item"
          >
            <Plus size={24} color="#FFFFFF" strokeWidth={2.4} />
          </Pressable>
        ) : null}

        <AddQuestModal
          visible={modalVisible}
          defaultKind={modalDefaultKind}
          editingQuest={editingQuest}
          onClose={() => {
            setModalVisible(false);
            setEditingQuest(null);
          }}
          onSubmit={handleSubmitModal}
        />

        <UrgeSurfModal
          visible={urgeSurfVisible}
          urgesSurfed={ritualsData.urgesSurfed}
          onClose={() => setUrgeSurfVisible(false)}
          onComplete={recordUrgeSurfed}
        />

        <ProfileModal visible={profileVisible} onClose={() => setProfileVisible(false)} />
        <InsightsModal visible={insightsVisible} onClose={() => setInsightsVisible(false)} />
        <CalendarTrackerModal
          visible={calendarVisible}
          onClose={() => setCalendarVisible(false)}
          onSelectDate={setSelectedDateKey}
        />
      </SafeAreaView>
    </GlassBackdrop>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loadingScreen: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingTop: 12 },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  dateEyebrow: {
    fontSize: 10.5,
    fontFamily: FONTS.monoBold,
    letterSpacing: 1.1,
    marginBottom: 2,
  },
  brandRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  brandTitle: {
    fontSize: 34,
    fontFamily: FONTS.display,
    letterSpacing: -1.3,
    lineHeight: 37,
  },
  brandDot: { width: 7.5, height: 7.5, borderRadius: 3.75 },
  iconCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: SYSTEM_RADIUS.pill,
    borderWidth: 1,
    overflow: 'hidden',
    height: 40,
  },
  clusterBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clusterDivider: {
    width: 1,
    height: 18,
  },
  nextUpCard: {
    marginTop: 10,
    borderRadius: SYSTEM_RADIUS.lg,
  },
  quickToolsRow: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 10,
  },
  quickToolPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: SYSTEM_RADIUS.pill,
    borderWidth: 1,
  },
  quickToolTxt: {
    fontSize: 12.2,
    fontFamily: FONTS.semibold,
  },
  quickToolBadge: {
    fontSize: 10.5,
    fontFamily: FONTS.monoBold,
  },
  nextUpInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  nextUpIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextUpEyebrow: {
    fontSize: 8.5,
    fontFamily: FONTS.monoBold,
    letterSpacing: 1.1,
  },
  nextUpTitle: {
    fontSize: 13,
    fontFamily: FONTS.semibold,
    marginTop: 1,
  },
  tapTxt: {
    fontSize: 11.5,
    fontFamily: FONTS.semibold,
  },
  segmentWrap: {
    marginTop: 16,
    marginBottom: 13,
  },
  urgeCard: {
    marginBottom: 12,
    borderRadius: SYSTEM_RADIUS.lg,
  },
  urgeInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  urgeIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  urgeTitle: {
    fontSize: 13.5,
    fontFamily: FONTS.semibold,
  },
  urgeSub: {
    fontSize: 11.5,
    fontFamily: FONTS.regular,
    marginTop: 1,
  },
  emptyCard: {
    paddingVertical: 36,
    paddingHorizontal: 22,
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 15.5, fontFamily: FONTS.semibold, marginBottom: 4 },
  emptySubtitle: { fontSize: 13, fontFamily: FONTS.regular, textAlign: 'center' },
  fab: {
    position: 'absolute',
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.34,
    shadowRadius: 16,
  },
});
