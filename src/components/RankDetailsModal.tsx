import { LinearGradient } from 'expo-linear-gradient';
import { Check, Lock, Shield, X, Zap } from 'lucide-react-native';
import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CompanionAvatar } from '@/components/CompanionAvatar';
import { useSystemStore } from '@/store/useSystemStore';
import { RANKS, SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { RankTier } from '@/types/system';

const EVOLUTION_PERKS: Record<RankTier, string> = {
  BRONZE: 'Faceted crystal emblem unlocked',
  SILVER: 'Side chevrons & outer orbit arc',
  GOLD: 'Rotating dashed ring & markers',
  PLATINUM: 'Swept twin side wings',
  EMERALD: 'Counter-rotating hex orbital frame',
  DIAMOND: 'Lower wing accents & top crown',
  MASTER: 'Full crown & starlight sparks',
};

interface RankDetailsModalProps {
  visible: boolean;
  onClose: () => void;
}

export function RankDetailsModal({ visible, onClose }: RankDetailsModalProps) {
  const insets = useSafeAreaInsets();
  const { theme, state, levelProgress } = useSystemStore();

  const { level, rank, nextRank, levelsToNextRank, currentXp, xpForNextLevel, progress } =
    levelProgress;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={[styles.backdrop, { backgroundColor: theme.overlay }]}>
        <Pressable style={styles.dismiss} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.glassFillStrong,
              borderColor: theme.border,
              paddingBottom: Math.max(24, insets.bottom + 14),
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />

          <View style={styles.headerRow}>
            <View style={styles.headerTitleWrap}>
              <Shield size={18} color={rank.color} />
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                Rank & emblem
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.cardElevated }]}
              hitSlop={8}
            >
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Hero Preview Card */}
            <LinearGradient
              colors={theme.heroGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.heroCard, { borderColor: theme.borderStrong }]}
            >
              <CompanionAvatar
                tier={rank.tier}
                mood="streak"
                primaryColor={rank.gradient[0]}
                secondaryColor={rank.gradient[1]}
                size={104}
                active={visible}
              />

              <LinearGradient
                colors={rank.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.tierPill}
              >
                <Shield size={11} color="#FFFFFF" strokeWidth={2.4} />
                <Text style={styles.tierPillTxt}>{rank.tier}</Text>
              </LinearGradient>

              <Text style={[styles.rankTitle, { color: theme.textPrimary }]}>
                {rank.title}
              </Text>
              <Text style={[styles.rankMeta, { color: theme.textSecondary }]}>
                Level {level} · {state.totalXp.toLocaleString()} total XP
              </Text>

              <View style={[styles.xpTrack, { backgroundColor: theme.bgElevated }]}>
                <LinearGradient
                  colors={rank.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{
                    width: `${Math.max(4, Math.round(progress * 100))}%`,
                    height: '100%',
                    borderRadius: 4,
                  }}
                />
              </View>

              <View style={styles.xpRow}>
                <View style={styles.xpInline}>
                  <Zap size={12} color={theme.cyan} />
                  <Text style={[styles.xpText, { color: theme.textSecondary }]}>
                    {currentXp} / {xpForNextLevel} XP to Level {level + 1}
                  </Text>
                </View>
                {nextRank && levelsToNextRank !== null ? (
                  <Text style={[styles.nextText, { color: theme.cyan }]}>
                    {levelsToNextRank} lv to {nextRank.tier}
                  </Text>
                ) : (
                  <Text style={[styles.nextText, { color: theme.amber }]}>
                    Peak rank
                  </Text>
                )}
              </View>
            </LinearGradient>

            {/* Full Evolution Roadmap */}
            <Text style={[styles.roadmapHeading, { color: theme.textSecondary }]}>
              Evolution roadmap
            </Text>

            {RANKS.map((r) => {
              const isUnlocked = level >= r.minLevel;
              const isCurrent = r.tier === rank.tier;

              return (
                <View
                  key={r.tier}
                  style={[
                    styles.rankRow,
                    {
                      backgroundColor: isCurrent ? r.badgeBg : theme.bgElevated,
                      borderColor: isCurrent ? r.color : theme.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.rowIcon,
                      {
                        backgroundColor: isUnlocked
                          ? r.badgeBg
                          : theme.cardElevated,
                      },
                    ]}
                  >
                    {isUnlocked ? (
                      <Check size={14} color={r.color} strokeWidth={2.8} />
                    ) : (
                      <Lock size={13} color={theme.textMuted} />
                    )}
                  </View>

                  <View style={styles.rowBody}>
                    <View style={styles.rowTitleLine}>
                      <Text
                        style={[
                          styles.rowTier,
                          { color: isUnlocked ? r.color : theme.textMuted },
                        ]}
                      >
                        {r.tier}
                      </Text>
                      <Text
                        style={[
                          styles.rowName,
                          { color: isUnlocked ? theme.textPrimary : theme.textMuted },
                        ]}
                      >
                        {r.title}
                      </Text>
                    </View>
                    <Text style={[styles.rowPerk, { color: theme.textSecondary }]}>
                      {EVOLUTION_PERKS[r.tier]}
                    </Text>
                  </View>

                  <View style={styles.lvCol}>
                    <Text
                      style={[
                        styles.lvBadge,
                        { color: isCurrent ? r.color : theme.textMuted },
                      ]}
                    >
                      Lv {r.minLevel}+
                    </Text>
                    {isCurrent ? (
                      <Text style={[styles.currentLbl, { color: r.color }]}>
                        Now
                      </Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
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
    maxHeight: '90%',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 19, fontFamily: FONTS.bold },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: { paddingBottom: 12 },
  heroCard: {
    borderRadius: SYSTEM_RADIUS.xl,
    borderWidth: 1,
    padding: 18,
    alignItems: 'center',
    marginBottom: 18,
  },
  tierPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: SYSTEM_RADIUS.pill,
    marginTop: 8,
    marginBottom: 6,
  },
  tierPillTxt: {
    fontSize: 11,
    fontFamily: FONTS.extrabold,
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  rankTitle: { fontSize: 21, fontFamily: FONTS.extrabold },
  rankMeta: { fontSize: 12.5, fontFamily: FONTS.medium, marginTop: 2, marginBottom: 12 },
  xpTrack: { width: '100%', height: 7, borderRadius: 4, overflow: 'hidden', marginBottom: 8 },
  xpRow: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  xpInline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  xpText: { fontSize: 11.5, fontFamily: FONTS.medium },
  nextText: { fontSize: 11.5, fontFamily: FONTS.bold },
  roadmapHeading: { fontSize: 12.5, fontFamily: FONTS.semibold, marginBottom: 9, paddingHorizontal: 2 },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderRadius: SYSTEM_RADIUS.md,
    borderWidth: 1,
    padding: 12,
    marginBottom: 8,
  },
  rowIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: { flex: 1 },
  rowTitleLine: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  rowTier: { fontSize: 11.5, fontFamily: FONTS.extrabold },
  rowName: { fontSize: 13.5, fontFamily: FONTS.semibold },
  rowPerk: { fontSize: 11.5, fontFamily: FONTS.regular },
  lvCol: { alignItems: 'flex-end' },
  lvBadge: { fontSize: 11.5, fontFamily: FONTS.bold },
  currentLbl: { fontSize: 9.5, fontFamily: FONTS.extrabold, marginTop: 1 },
});
