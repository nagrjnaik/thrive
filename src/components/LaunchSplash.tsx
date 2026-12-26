import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { FONTS } from '@/theme/typography';

interface LaunchSplashProps {
  accentColor: string;
  onFinish: () => void;
}

/**
 * Luminous frosted launch reveal (~680ms, 100% native driver):
 * frosted glass orb pop + dual expanding shimmer rings + tight wordmark glide + smooth melt exit.
 */
export function LaunchSplash({ accentColor, onFinish }: LaunchSplashProps) {
  const logoScale = useRef(new Animated.Value(0.68)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const ring1Scale = useRef(new Animated.Value(0.65)).current;
  const ring1Opacity = useRef(new Animated.Value(0.55)).current;
  const ring2Scale = useRef(new Animated.Value(0.55)).current;
  const ring2Opacity = useRef(new Animated.Value(0.35)).current;
  const titleY = useRef(new Animated.Value(12)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const curtainOpacity = useRef(new Animated.Value(1)).current;
  const curtainScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const seq = Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          tension: 190,
          friction: 13,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(ring1Scale, {
          toValue: 2.35,
          duration: 480,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(ring1Opacity, {
          toValue: 0,
          duration: 480,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(ring2Scale, {
          toValue: 3.1,
          duration: 560,
          delay: 60,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(ring2Opacity, {
          toValue: 0,
          duration: 560,
          delay: 60,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(titleY, {
          toValue: 0,
          duration: 240,
          delay: 70,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 200,
          delay: 70,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(140),
      Animated.parallel([
        Animated.timing(curtainOpacity, {
          toValue: 0,
          duration: 230,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(curtainScale, {
          toValue: 1.04,
          duration: 230,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]);

    seq.start(() => onFinish());
    return () => seq.stop();
  }, [
    curtainOpacity,
    curtainScale,
    logoOpacity,
    logoScale,
    onFinish,
    ring1Opacity,
    ring1Scale,
    ring2Opacity,
    ring2Scale,
    titleOpacity,
    titleY,
  ]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.overlay,
        {
          backgroundColor: accentColor,
          opacity: curtainOpacity,
          transform: [{ scale: curtainScale }],
        },
      ]}
    >
      <LinearGradient
        colors={['rgba(255,255,255,0.24)', 'rgba(0,0,0,0.16)']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.center}>
        <Animated.View
          style={[
            styles.ring,
            { opacity: ring1Opacity, transform: [{ scale: ring1Scale }] },
          ]}
        />
        <Animated.View
          style={[
            styles.ring,
            { opacity: ring2Opacity, transform: [{ scale: ring2Scale }] },
          ]}
        />

        <Animated.View
          style={[
            styles.glassOrb,
            { opacity: logoOpacity, transform: [{ scale: logoScale }] },
          ]}
        >
          <Svg width={74} height={74} viewBox="0 0 88 88">
            <Circle cx="44" cy="44" r="34" fill="#FFFFFF" fillOpacity={0.96} />
            <Path
              d="M31 45 L40 54 L57.5 35"
              fill="none"
              stroke={accentColor}
              strokeWidth="6.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Circle cx="67" cy="21" r="6.8" fill="#FFD3B0" />
          </Svg>
        </Animated.View>

        <Animated.View style={{ opacity: titleOpacity, transform: [{ translateY: titleY }] }}>
          <Text style={styles.wordmark}>Thrive.</Text>
          <Text style={styles.tagline}>CALM MOMENTUM EVERY DAY</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.72)',
  },
  glassOrb: {
    width: 96,
    height: 96,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  wordmark: {
    marginTop: 22,
    fontSize: 36,
    fontFamily: FONTS.display,
    color: '#FFFFFF',
    letterSpacing: -1.2,
    textAlign: 'center',
  },
  tagline: {
    marginTop: 5,
    fontSize: 9.5,
    fontFamily: FONTS.mono,
    color: 'rgba(255, 255, 255, 0.80)',
    letterSpacing: 1.8,
    textAlign: 'center',
  },
});
