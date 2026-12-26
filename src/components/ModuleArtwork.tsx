import React, { memo, useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { triggerHaptic } from '@/services/haptics';
import { useSystemStore } from '@/store/useSystemStore';

export type ModuleArtworkVariant = 'train' | 'focus' | 'sleep' | 'spend' | 'more';

/**
 * Compact 44x44 animated vector emblem tailored to each module header.
 * Uses a lightweight mount spring + interactive tap pulse (zero background infinite loops
 * so tab switching and Expo Go stay silky smooth at all times).
 */
export const ModuleArtwork = memo(function ModuleArtwork({
  variant,
}: {
  variant: ModuleArtworkVariant;
}) {
  const { theme } = useSystemStore();
  const enterAnim = useRef(new Animated.Value(0)).current;
  const tapAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    enterAnim.setValue(0);
    const anim = Animated.spring(enterAnim, {
      toValue: 1,
      tension: 120,
      friction: 11,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [enterAnim, variant]);

  const handleTap = () => {
    triggerHaptic('tick');
    tapAnim.setValue(0.86);
    Animated.spring(tapAnim, {
      toValue: 1,
      tension: 240,
      friction: 9,
      useNativeDriver: true,
    }).start();
  };

  const enterScale = enterAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.76, 1],
  });
  const enterRotate = enterAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['-14deg', '0deg'],
  });

  const accent =
    variant === 'train'
      ? theme.emerald
      : variant === 'focus'
        ? theme.cyan
        : variant === 'sleep'
          ? theme.violet
          : variant === 'spend'
            ? theme.amber
            : theme.cyan;

  const softBg =
    variant === 'train'
      ? theme.emeraldSoft
      : variant === 'focus'
        ? theme.cyanSoft
        : variant === 'sleep'
          ? theme.violetSoft
          : variant === 'spend'
            ? theme.amberSoft
            : theme.cyanSoft;

  return (
    <Pressable onPress={handleTap} hitSlop={6} accessibilityLabel={`${variant} badge`}>
      <Animated.View
        style={[
          styles.shell,
          {
            backgroundColor: softBg,
            borderColor: `${accent}33`,
            transform: [{ scale: tapAnim }],
          },
        ]}
      >
        <Animated.View
          style={{
            opacity: enterAnim,
            transform: [{ scale: enterScale }, { rotate: enterRotate }],
          }}
        >
          {variant === 'train' ? (
            <Svg width={28} height={28} viewBox="0 0 28 28">
              <Rect x="7" y="12.6" width="14" height="2.8" rx="1.4" fill={accent} opacity="0.65" />
              <Rect x="4.5" y="8" width="3.5" height="12" rx="1.75" fill={accent} />
              <Rect x="20" y="8" width="3.5" height="12" rx="1.75" fill={accent} />
              <Rect x="1.8" y="10.2" width="2.2" height="7.6" rx="1.1" fill={accent} opacity="0.65" />
              <Rect x="24" y="10.2" width="2.2" height="7.6" rx="1.1" fill={accent} opacity="0.65" />
            </Svg>
          ) : null}

          {variant === 'focus' ? (
            <Svg width={32} height={32} viewBox="0 0 36 36">
              <Circle
                cx="18"
                cy="18"
                r="12.5"
                stroke={accent}
                strokeWidth="1.6"
                strokeDasharray="4 4"
                fill="none"
                opacity="0.72"
              />
              <Circle cx="18" cy="5.5" r="2.3" fill={accent} />
              <Circle cx="18" cy="18" r="5" fill={accent} opacity="0.9" />
              <Circle cx="16.2" cy="16.2" r="1.4" fill="#FFFFFF" opacity="0.7" />
            </Svg>
          ) : null}

          {variant === 'sleep' ? (
            <View style={styles.center}>
              <Svg width={28} height={28} viewBox="0 0 28 28">
                <Path
                  d="M17.5 6.5a7.5 7.5 0 1 0 4.5 13.5 6.2 6.2 0 1 1-4.5-13.5z"
                  fill={accent}
                />
                <Circle cx="21.5" cy="7.5" r="1.6" fill={accent} opacity="0.85" />
                <Circle cx="24" cy="12" r="1.2" fill={accent} opacity="0.6" />
              </Svg>
            </View>
          ) : null}

          {variant === 'spend' ? (
            <Svg width={28} height={28} viewBox="0 0 28 28">
              <Rect x="4.5" y="15.5" width="4.5" height="8" rx="2.2" fill={accent} opacity="0.45" />
              <Rect x="11.7" y="11" width="4.5" height="12.5" rx="2.2" fill={accent} opacity="0.72" />
              <Rect x="19" y="6.5" width="4.5" height="17" rx="2.2" fill={accent} />
              <Path
                d="M5 12.5 L12.5 8.5 L20 5"
                stroke={accent}
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
              />
              <Circle cx="21.2" cy="4.8" r="2" fill={accent} />
            </Svg>
          ) : null}

          {variant === 'more' ? (
            <Svg width={30} height={30} viewBox="0 0 30 30">
              <Circle
                cx="15"
                cy="15"
                r="9.5"
                stroke={accent}
                strokeWidth="1.5"
                strokeDasharray="3 4.5"
                fill="none"
              />
              <Line x1="15" y1="2.5" x2="15" y2="5.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
              <Line x1="15" y1="24.5" x2="15" y2="27.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
              <Line x1="2.5" y1="15" x2="5.5" y2="15" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
              <Line x1="24.5" y1="15" x2="27.5" y2="15" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
              <Circle cx="15" cy="15" r="4" stroke={accent} strokeWidth="1.8" fill="none" />
            </Svg>
          ) : null}
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  shell: {
    width: 44,
    height: 44,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  center: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
