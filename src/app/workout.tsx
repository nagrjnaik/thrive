import { Pencil, Play, Plus, Trash2 } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Rect } from 'react-native-svg';

import { ActiveWorkoutCard } from '@/components/ActiveWorkoutCard';
import { AddExerciseModal } from '@/components/AddExerciseModal';
import { useConfirm } from '@/components/ConfirmDialog';
import { DailyMetricsStrip } from '@/components/DailyMetricsStrip';
import { GlassBackdrop, GlassCard } from '@/components/glass/GlassPrimitives';
import { FloatingGlassToast } from '@/components/MilestoneBanner';
import { ModuleArtwork } from '@/components/ModuleArtwork';
import { WorkoutHistoryCard } from '@/components/WorkoutHistoryCard';
import { WorkoutSummaryCard } from '@/components/WorkoutSummaryCard';
import { WorkoutTemplateModal } from '@/components/WorkoutTemplateModal';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { triggerHaptic } from '@/services/haptics';
import { useSystemStore } from '@/store/useSystemStore';
import { LIFE_PILLARS } from '@/theme/habitHelpers';
import { useResponsiveLayout } from '@/theme/responsive';
import { STAT_META, SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { WorkoutTemplate } from '@/types/system';

export default function WorkoutScreen() {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const {
    theme,
    isHydrated,
    todayKey,
    workoutData,
    activeWorkout,
    completedWorkouts,
    lastFeedback,
    toggleWeightUnit,
    startWorkout,
    addExerciseToActiveWorkout,
    removeExerciseFromActiveWorkout,
    addSetToExercise,
    updateSetInExercise,
    toggleSetCompleted,
    finishActiveWorkout,
    discardActiveWorkout,
    deleteWorkoutSession,
    saveWorkoutTemplate,
    deleteWorkoutTemplate,
    saveSessionAsTemplate,
  } = useSystemStore();

  const [addExerciseVisible, setAddExerciseVisible] = useState(false);
  const [templateModalVisible, setTemplateModalVisible] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<WorkoutTemplate | null>(null);
  const { confirm } = useConfirm();

  if (!isHydrated) {
    return (
      <GlassBackdrop>
        <SafeAreaView style={styles.loadingScreen}>
          <ActivityIndicator size="large" color={theme.cyan} />
        </SafeAreaView>
      </GlassBackdrop>
    );
  }

  const prCount = Object.keys(workoutData.personalRecords).length;
  const savedTemplates = workoutData.savedTemplates ?? [];
  const dockClearance = Math.max(108, insets.bottom + 100);

  const handleConfirmDeleteTemplate = (tpl: WorkoutTemplate) => {
    triggerHaptic('warning');
    confirm({
      title: 'Delete saved session?',
      message: `Remove "${tpl.title}" from your saved sessions?`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      tone: 'destructive',
      onConfirm: () => deleteWorkoutTemplate(tpl.id),
    });
  };

  const openNewTemplate = () => {
    triggerHaptic('medium');
    setEditingTemplate(null);
    setTemplateModalVisible(true);
  };

  const openEditTemplate = (tpl: WorkoutTemplate) => {
    triggerHaptic('tick');
    setEditingTemplate(tpl);
    setTemplateModalVisible(true);
  };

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
                keyboardHeight > 0 ? keyboardHeight + 32 : dockClearance + 32,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.topHeader}>
            <View>
              <Text style={[styles.eyebrow, { color: theme.textMuted }]}>
                MOVEMENT
              </Text>
              <View style={styles.titleRow}>
                <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
                  Train
                </Text>
                <View style={[styles.titleDot, { backgroundColor: theme.cyan }]} />
              </View>
            </View>
            <ModuleArtwork variant="train" />
          </View>

          <WorkoutSummaryCard
            sessions={completedWorkouts}
            personalRecordCount={prCount}
            weightUnit={workoutData.weightUnit}
            todayKey={todayKey}
            onToggleUnit={toggleWeightUnit}
          />

          {/* Daily Steps & Body Weight + native Health Connect sync */}
          <DailyMetricsStrip dateKey={todayKey} />

          {activeWorkout ? (
            <ActiveWorkoutCard
              session={activeWorkout}
              personalRecords={workoutData.personalRecords}
              weightUnit={workoutData.weightUnit}
              onAddExercise={() => setAddExerciseVisible(true)}
              onRemoveExercise={removeExerciseFromActiveWorkout}
              onAddSet={addSetToExercise}
              onUpdateSet={updateSetInExercise}
              onToggleSet={toggleSetCompleted}
              onFinish={finishActiveWorkout}
              onDiscard={discardActiveWorkout}
            />
          ) : (
            <View style={styles.section}>
              <View style={styles.sectionHeadRow}>
                <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
                  My saved sessions
                </Text>
                <Pressable
                  onPress={openNewTemplate}
                  style={({ pressed }) => [
                    styles.newTplBtn,
                    { backgroundColor: theme.cyan, transform: [{ scale: pressed ? 0.94 : 1 }] },
                  ]}
                >
                  <Plus size={13} color="#FFFFFF" strokeWidth={2.6} />
                  <Text style={styles.newTplText}>Create</Text>
                </Pressable>
              </View>

              {savedTemplates.length > 0 ? (
                savedTemplates.map((tpl) => {
                  const statMeta = STAT_META[tpl.stat];
                  return (
                    <GlassCard
                      key={tpl.id}
                      style={styles.templateCard}
                      contentStyle={styles.templateInner}
                    >
                      <Pressable
                        onPress={() => startWorkout(tpl, todayKey)}
                        style={styles.templateMain}
                      >
                        <View style={styles.templateTopRow}>
                          <Text
                            style={[styles.templateTitle, { color: theme.textPrimary }]}
                            numberOfLines={1}
                          >
                            {tpl.title}
                          </Text>
                          <View style={[styles.statPill, { backgroundColor: statMeta.bg }]}>
                            <Text style={[styles.statPillText, { color: statMeta.color }]}>
                              {LIFE_PILLARS[tpl.stat].shortLabel}
                            </Text>
                          </View>
                        </View>
                        <Text
                          style={[styles.templateFocus, { color: theme.textSecondary }]}
                          numberOfLines={1}
                        >
                          {tpl.focus}
                        </Text>
                        <Text style={[styles.templateMeta, { color: theme.textMuted }]}>
                          {tpl.exercises.length} exercises · ~{tpl.estimatedMinutes} min
                        </Text>
                      </Pressable>

                      <View style={styles.tplActions}>
                        <Pressable
                          onPress={() => startWorkout(tpl, todayKey)}
                          style={[styles.playBtn, { backgroundColor: theme.cyanSoft }]}
                          accessibilityLabel={`Start ${tpl.title}`}
                        >
                          <Play size={14} color={theme.cyan} fill={theme.cyan} />
                        </Pressable>
                        <Pressable
                          onPress={() => openEditTemplate(tpl)}
                          hitSlop={6}
                          style={styles.iconBtn}
                          accessibilityLabel={`Edit ${tpl.title}`}
                        >
                          <Pencil size={14} color={theme.textMuted} />
                        </Pressable>
                        <Pressable
                          onPress={() => handleConfirmDeleteTemplate(tpl)}
                          hitSlop={6}
                          style={styles.iconBtn}
                          accessibilityLabel={`Delete ${tpl.title}`}
                        >
                          <Trash2 size={14} color={theme.textMuted} />
                        </Pressable>
                      </View>
                    </GlassCard>
                  );
                })
              ) : (
                <GlassCard contentStyle={styles.emptyCard}>
                  <Svg width={76} height={42} viewBox="0 0 76 42" style={{ marginBottom: 10 }}>
                    <Rect x="20" y="18" width="36" height="6" rx="3" fill={theme.cyan} opacity="0.55" />
                    <Rect x="12" y="9" width="8" height="24" rx="4" fill={theme.cyan} />
                    <Rect x="56" y="9" width="8" height="24" rx="4" fill={theme.violet} />
                    <Rect x="5" y="13" width="6" height="16" rx="3" fill={theme.cyan} opacity="0.6" />
                    <Rect x="65" y="13" width="6" height="16" rx="3" fill={theme.violet} opacity="0.6" />
                    <Circle cx="38" cy="21" r="2.2" fill="#FFFFFF" opacity="0.85" />
                  </Svg>
                  <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                    Build your own routine
                  </Text>
                  <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                    Default routines are removed. Create & save custom sessions you can launch or edit anytime.
                  </Text>
                  <Pressable
                    onPress={openNewTemplate}
                    style={[styles.emptyCta, { backgroundColor: theme.cyan }]}
                  >
                    <Plus size={15} color="#FFFFFF" strokeWidth={2.6} />
                    <Text style={styles.emptyCtaText}>Create first session</Text>
                  </Pressable>
                </GlassCard>
              )}
            </View>
          )}

          {completedWorkouts.length > 0 ? (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.textSecondary, marginBottom: 10 }]}>
                Recent history
              </Text>
              {completedWorkouts.slice(0, 10).map((session) => (
                <WorkoutHistoryCard
                  key={session.id}
                  session={session}
                  weightUnit={workoutData.weightUnit}
                  onSaveAsTemplate={saveSessionAsTemplate}
                  onDelete={deleteWorkoutSession}
                />
              ))}
            </View>
          ) : null}
        </ScrollView>

        {lastFeedback ? (
          <FloatingGlassToast
            label={lastFeedback.label}
            tone={lastFeedback.tone}
            bottomOffset={dockClearance + 10}
          />
        ) : null}

        <AddExerciseModal
          visible={addExerciseVisible}
          onClose={() => setAddExerciseVisible(false)}
          onSubmit={addExerciseToActiveWorkout}
        />

        <WorkoutTemplateModal
          visible={templateModalVisible}
          editingTemplate={editingTemplate}
          onClose={() => {
            setTemplateModalVisible(false);
            setEditingTemplate(null);
          }}
          onSave={saveWorkoutTemplate}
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
  eyebrow: { fontSize: 9.5, fontFamily: FONTS.monoBold, letterSpacing: 1.3, marginBottom: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  screenTitle: { fontSize: 34, fontFamily: FONTS.display, letterSpacing: -1.3, lineHeight: 37 },
  titleDot: { width: 7.5, height: 7.5, borderRadius: 3.75 },
  section: { marginTop: 20 },
  sectionHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: { fontSize: 13, fontFamily: FONTS.semibold },
  newTplBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  newTplText: { fontSize: 12, fontFamily: FONTS.semibold, color: '#FFFFFF' },
  templateCard: {
    marginBottom: 10,
    borderRadius: SYSTEM_RADIUS.lg,
  },
  templateInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    gap: 10,
  },
  templateMain: { flex: 1 },
  templateTopRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 3 },
  templateTitle: { fontSize: 15, fontFamily: FONTS.semibold, flexShrink: 1 },
  statPill: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 7 },
  statPillText: { fontSize: 10, fontFamily: FONTS.bold },
  templateFocus: { fontSize: 12.5, fontFamily: FONTS.regular, marginBottom: 3 },
  templateMeta: { fontSize: 11.5, fontFamily: FONTS.medium },
  tplActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  playBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  iconBtn: { padding: 5 },
  emptyCard: {
    paddingVertical: 28,
    paddingHorizontal: 22,
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 16, fontFamily: FONTS.bold, marginBottom: 5 },
  emptySub: {
    fontSize: 12.5,
    fontFamily: FONTS.regular,
    lineHeight: 18.5,
    textAlign: 'center',
    marginBottom: 16,
  },
  emptyCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  emptyCtaText: { fontSize: 13.5, fontFamily: FONTS.semibold, color: '#FFFFFF' },
});
