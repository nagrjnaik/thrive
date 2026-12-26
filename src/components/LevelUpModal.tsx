import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text } from 'react-native';

import { CompanionAvatar } from '@/components/CompanionAvatar';
import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { LevelUpEvent } from '@/types/system';

interface LevelUpModalProps {
  event: LevelUpEvent | null;
  onDismiss: () => void;
}

export function LevelUpModal({ event, onDismiss }: LevelUpModalProps) {
  const { theme } = useSystemStore();
  const scaleAnim = useRef(new Animated.Value(0.88)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (event) {
      scaleAnim.setValue(0.88);
      opacityAnim.setValue(0);
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, tension: 75, friction: 8, useNativeDriver: true }),
        Animated.timing(opacityAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  }, [event, opacityAnim, scaleAnim]);

  if (!event) return null;

  return (
    <Modal visible={!!event} transparent animationType="fade" onRequestClose={onDismiss} statusBarTranslucent>
      <Pressable style={[styles.backdrop, { backgroundColor: theme.overlay }]} onPress={onDismiss}>
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: theme.card,
              borderColor: theme.borderStrong,
              opacity: opacityAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <CompanionAvatar
            tier={event.rank.tier}
            mood="energized"
            primaryColor={event.rank.gradient[0]}
            secondaryColor={event.rank.gradient[1]}
            size={92}
          />

          <Text style={[styles.kicker, { color: theme.cyan }]}>
            {event.rankedUp ? 'New tier unlocked' : 'Level up'}
          </Text>
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            {event.rankedUp ? event.rank.title : `Level ${event.newLevel}`}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {event.rankedUp
              ? `Welcome to ${event.rank.tier} (${event.rank.title}) at Level ${event.newLevel}.`
              : 'Steady consistency adds up. Keep it going.'}
          </Text>

          <Pressable onPress={onDismiss} style={[styles.ctaBtn, { backgroundColor: theme.cyan }]}>
            <Text style={[styles.ctaText, { color: theme.onPrimary }]}>Continue</Text>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  card: {
    width: '100%',
    maxWidth: 332,
    borderRadius: 28,
    borderWidth: 1,
    paddingHorizontal: 26,
    paddingVertical: 26,
    alignItems: 'center',
  },
  kicker: { fontSize: 12.5, fontFamily: FONTS.bold, marginTop: 8, marginBottom: 4 },
  title: { fontSize: 27, fontFamily: FONTS.extrabold, marginBottom: 8 },
  subtitle: { fontSize: 13.5, fontFamily: FONTS.regular, lineHeight: 20, textAlign: 'center', marginBottom: 22 },
  ctaBtn: { width: '100%', borderRadius: SYSTEM_RADIUS.pill, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  ctaText: { fontSize: 14, fontFamily: FONTS.bold },
});
