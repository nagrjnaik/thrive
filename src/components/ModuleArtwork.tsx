import React, { memo, useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { useSystemStore } from '@/store/useSystemStore';

export type ModuleArtworkVariant = 'train' | 'focus' | 'sleep' | 'spend' | 'more';

/**
 * Compact 44x44 animated vector emblem tailored to each module header.
 * Runs exclusively on the native UI thread (`useNativeDriver: true`).
 */
export const ModuleArtwork = memo(function ModuleArtwork({
  variant,
}: {
  variant: ModuleArtworkVariant;
}) {
  const { theme } = useSystemStore();
  const spin = useRef(new Animated.Value(0)).current;
  const breath = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: variant === 'more' ? 16000 : 12000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    const breathLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, {
          toValue: 1,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breath, {
          toValue: 0,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    if (variant === 'focus' || variant === 'more') {
      spinLoop.start();
    }
    breathLoop.start();
    floatLoop.start();

    return () => {
      spinLoop.stop();
      breathLoop.stop();
      floatLoop.stop();
    };
  }, [breath, float, spin, variant]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const counterRotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-360deg'],
  });
  const pulseScale = breath.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.07],
  });
  const driftY = float.interpolate({
    inputRange: [0, 1],
    outputRange: [1.8, -1.8],
  });
  const twinkle = breath.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 1],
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
    <View
      style={[
        styles.shell,
        {
          backgroundColor: softBg,
          borderColor: `${accent}33`,
        },
      ]}
    >
      {variant === 'train' ? (
        <Animated.View
          style={{ transform: [{ translateY: driftY }, { scale: pulseScale }] }}
        >
          <Svg width={28} height={28} viewBox="0 0 28 28">
            <Rect x="7" y="12.6" width="14" height="2.8" rx="1.4" fill={accent} opacity="0.65" />
            <Rect x="4.5" y="8" width="3.5" height="12" rx="1.75" fill={accent} />
            <Rect x="20" y="8" width="3.5" height="12" rx="1.75" fill={accent} />
            <Rect x="1.8" y="10.2" width="2.2" height="7.6" rx="1.1" fill={accent} opacity="0.65" />
            <Rect x="24" y="10.2" width="2.2" height="7.6" rx="1.1" fill={accent} opacity="0.65" />
          </Svg>
        </Animated.View>
      ) : null}

      {variant === 'focus' ? (
        <View style={styles.center}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.center, { transform: [{ rotate }] }]}>
            <Svg width={36} height={36} viewBox="0 0 36 36">
              <Circle cx="18" cy="18" r="13" stroke={accent} strokeWidth="1.4" strokeDasharray="4 4" fill="none" opacity="0.7" />
              <Circle cx="18" cy="5" r="2.2" fill={accent} />
            </Svg>
          </Animated.View>
          <Animated.View style={{ transform: [{ scale: pulseScale }] }}>
            <Svg width={16} height={16} viewBox="0 0 16 16">
              <Circle cx="8" cy="8" r="5" fill={accent} opacity="0.88" />
              <Circle cx="6.2" cy="6.2" r="1.4" fill="#FFFFFF" opacity="0.7" />
            </Svg>
          </Animated.View>
        </View>
      ) : null}

      {variant === 'sleep' ? (
        <View style={styles.center}>
          <Animated.View style={{ transform: [{ translateY: driftY }] }}>
            <Svg width={28} height={28} viewBox="0 0 28 28">
              <Path
                d="M17.5 6.5a7.5 7.5 0 1 0 4.5 13.5 6.2 6.2 0 1 1-4.5-13.5z"
                fill={accent}
              />
            </Svg>
          </Animated.View>
          <Animated.View style={[styles.starTop, { opacity: twinkle }]}>
            <Svg width={8} height={8} viewBox="0 0 8 8">
              <Circle cx="4" cy="4" r="2.2" fill={accent} />
            </Svg>
          </Animated.View>
          <Animated.View style={[styles.starRight, { opacity: twinkle, transform: [{ scale: pulseScale }] }]}>
            <Svg width={6} height={6} viewBox="0 0 6 6">
              <Circle cx="3" cy="3" r="1.8" fill={accent} opacity="0.75" />
            </Svg>
          </Animated.View>
        </View>
      ) : null}

      {variant === 'spend' ? (
        <Animated.View style={{ transform: [{ translateY: driftY }] }}>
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
        </Animated.View>
      ) : null}

      {variant === 'more' ? (
        <View style={styles.center}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.center, { transform: [{ rotate }] }]}>
            <Svg width={30} height={30} viewBox="0 0 30 30">
              <Circle cx="15" cy="15" r="9.5" stroke={accent} strokeWidth="1.5" strokeDasharray="3 4.5" fill="none" />
              <Line x1="15" y1="2.5" x2="15" y2="5.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
              <Line x1="15" y1="24.5" x2="15" y2="27.5" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
              <Line x1="2.5" y1="15" x2="5.5" y2="15" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
              <Line x1="24.5" y1="15" x2="27.5" y2="15" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
            </Svg>
          </Animated.View>
          <Animated.View style={{ transform: [{ rotate: counterRotate }, { scale: pulseScale }] }}>
            <Svg width={12} height={12} viewBox="0 0 12 12">
              <Circle cx="6" cy="6" r="4" stroke={accent} strokeWidth="1.8" fill="none" />
            </Svg>
          </Animated.View>
        </View>
      ) : null}
    </View>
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
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starTop: {
    position: 'absolute',
    top: 4,
    right: 6,
  },
  starRight: {
    position: 'absolute',
    top: 12,
    right: 2,
  },
});
