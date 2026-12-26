import React from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { FocusTimerCard } from '@/components/FocusTimerCard';
import { GlassBackdrop, GlassCard } from '@/components/glass/GlassPrimitives';
import { FloatingGlassToast } from '@/components/MilestoneBanner';
import { ModuleArtwork } from '@/components/ModuleArtwork';
import { StudyHistoryCard } from '@/components/StudyHistoryCard';
import { StudySummaryCard } from '@/components/StudySummaryCard';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { useSystemStore } from '@/store/useSystemStore';
import { useResponsiveLayout } from '@/theme/responsive';
import { FONTS } from '@/theme/typography';

export default function StudyScreen() {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const { horizontalPadding, contentMaxWidth } = useResponsiveLayout();
  const {
    theme,
    isHydrated,
    todayKey,
    studyData,
    todayStudyMinutes,
    lastFeedback,
    logStudySession,
    deleteStudySession,
    setStudyDailyGoal,
  } = useSystemStore();

  if (!isHydrated) {
    return (
      <GlassBackdrop>
        <SafeAreaView style={styles.loadingScreen}>
          <ActivityIndicator size="large" color={theme.cyan} />
        </SafeAreaView>
      </GlassBackdrop>
    );
  }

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
                DEEP WORK
              </Text>
              <View style={styles.titleRow}>
                <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
                  Focus
                </Text>
                <View style={[styles.titleDot, { backgroundColor: theme.cyan }]} />
              </View>
            </View>
            <ModuleArtwork variant="focus" />
          </View>

          <StudySummaryCard
            todayMinutes={todayStudyMinutes}
            dailyGoalMinutes={studyData.dailyGoalMinutes}
            sessions={studyData.sessions}
            todayKey={todayKey}
            onChangeGoal={setStudyDailyGoal}
          />

          <FocusTimerCard onLogSession={logStudySession} />

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
              Recent sessions
            </Text>
            {studyData.sessions.length > 0 ? (
              studyData.sessions.slice(0, 12).map((session) => (
                <StudyHistoryCard
                  key={session.id}
                  session={session}
                  onDelete={deleteStudySession}
                />
              ))
            ) : (
              <GlassCard contentStyle={styles.emptyCard}>
                <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                  No focus sessions yet
                </Text>
                <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                  Start the timer or quick-log a finished session to track focus time.
                </Text>
              </GlassCard>
            )}
          </View>
        </ScrollView>

        {lastFeedback ? (
          <FloatingGlassToast
            label={lastFeedback.label}
            tone={lastFeedback.tone}
            bottomOffset={dockClearance + 10}
          />
        ) : null}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  eyebrow: { fontSize: 9.5, fontFamily: FONTS.monoBold, letterSpacing: 1.3, marginBottom: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  screenTitle: { fontSize: 34, fontFamily: FONTS.display, letterSpacing: -1.3, lineHeight: 37 },
  titleDot: { width: 7.5, height: 7.5, borderRadius: 3.75 },
  section: { marginTop: 22 },
  sectionTitle: { fontSize: 13, fontFamily: FONTS.semibold, marginBottom: 10, paddingHorizontal: 2 },
  emptyCard: {
    paddingVertical: 26,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 15, fontFamily: FONTS.semibold, marginBottom: 4 },
  emptySub: { fontSize: 13, fontFamily: FONTS.regular, lineHeight: 18, textAlign: 'center' },
});
