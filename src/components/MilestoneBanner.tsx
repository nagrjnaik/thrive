import { Sparkles } from 'lucide-react-native';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS, cardElevation } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';

/**
 * Floating iOS Dynamic Island–style glass toast banner.
 * Appears crisply above the tab dock without blocking interaction.
 */
export function FloatingGlassToast({
  label,
  tone = 'neutral',
  bottomOffset,
}: {
  label: string;
  tone?: 'positive' | 'negative' | 'neutral';
  bottomOffset: number;
}) {
  const { theme } = useSystemStore();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    anim.setValue(0);
    Animated.spring(anim, {
      toValue: 1,
      tension: 180,
      friction: 15,
      useNativeDriver: true,
    }).start();
    return () => {
      Animated.timing(anim, {
        toValue: 0,
        duration: 140,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start();
    };
  }, [anim, label]);

  const dotColor =
    tone === 'positive'
      ? theme.emerald
      : tone === 'negative'
        ? theme.rose
        : theme.cyan;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          bottom: bottomOffset,
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [12, 0],
              }),
            },
            {
              scale: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.94, 1],
              }),
            },
          ],
        },
      ]}
    >
      <View
        style={[
          styles.pill,
          cardElevation(theme.mode),
          {
            backgroundColor: theme.mode === 'light' ? 'rgba(16, 22, 34, 0.90)' : 'rgba(245, 247, 252, 0.94)',
            borderColor: theme.mode === 'light' ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.08)',
          },
        ]}
      >
        {tone === 'positive' ? (
          <Sparkles size={12} color={dotColor} />
        ) : (
          <View style={[styles.dot, { backgroundColor: dotColor }]} />
        )}
        <Text
          style={[
            styles.txt,
            { color: theme.mode === 'light' ? '#FFFFFF' : '#0B0E14' },
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 20,
    right: 84,
    alignItems: 'flex-start',
    zIndex: 50,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: SYSTEM_RADIUS.pill,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9.5,
  },
  dot: {
    width: 6.5,
    height: 6.5,
    borderRadius: 3.25,
  },
  txt: {
    fontSize: 12,
    fontFamily: FONTS.semibold,
    letterSpacing: -0.1,
  },
});
