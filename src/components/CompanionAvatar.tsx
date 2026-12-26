import React, { memo, useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient as SvgGradient,
  Path,
  Polygon,
  Stop,
} from 'react-native-svg';

import type { RankTier } from '@/types/system';

interface CompanionAvatarProps {
  tier: RankTier;
  mood: 'calm' | 'energized' | 'streak' | 'recovery';
  primaryColor: string;
  secondaryColor: string;
  signalColor?: string;
  size?: number;
  active?: boolean;
}

const RANK_ORDER: RankTier[] = [
  'BRONZE',
  'SILVER',
  'GOLD',
  'PLATINUM',
  'EMERALD',
  'DIAMOND',
  'MASTER',
];

/**
 * Friendly Sun Orb Mascot:
 * Warm smiling breathing companion whose aura, rays, leaves & crown evolve by rank tier!
 */
export const CompanionAvatar = memo(function CompanionAvatar({
  tier,
  mood,
  primaryColor,
  secondaryColor,
  signalColor,
  size = 68,
  active = true,
}: CompanionAvatarProps) {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const breathAnim = useRef(new Animated.Value(0.96)).current;
  const haloAnim = useRef(new Animated.Value(0)).current;

  const tierIndex = Math.max(0, RANK_ORDER.indexOf(tier));

  useEffect(() => {
    if (!active) return;
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -3.5,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const breathLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathAnim, {
          toValue: 1.04,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(breathAnim, {
          toValue: 0.96,
          duration: 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );

    const haloLoop = Animated.loop(
      Animated.timing(haloAnim, {
        toValue: 1,
        duration: 18000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    floatLoop.start();
    breathLoop.start();
    haloLoop.start();

    return () => {
      floatLoop.stop();
      breathLoop.stop();
      haloLoop.stop();
    };
  }, [active, breathAnim, floatAnim, haloAnim]);

  const haloSpin = haloAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const bodyTop =
    mood === 'energized'
      ? '#4CD4A8'
      : mood === 'recovery'
        ? '#FFC94A'
        : signalColor || '#6AAEFF';
  const bodyBottom =
    mood === 'energized'
      ? '#009E73'
      : mood === 'recovery'
        ? '#F47D31'
        : primaryColor || '#2271EA';

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {/* Soft warm halo ring rotating gently (GOLD+) */}
      {tierIndex >= 2 ? (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.center,
            { transform: [{ rotate: haloSpin }] },
          ]}
        >
          <Svg width={size} height={size} viewBox="0 0 80 80">
            <Circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke={secondaryColor || '#FFCE00'}
              strokeWidth={tierIndex >= 5 ? '2.2' : '1.6'}
              strokeDasharray={tierIndex >= 3 ? '7 6' : '3 8'}
              opacity={0.7}
            />
            {tierIndex >= 3 ? (
              <>
                <Circle cx="40" cy="6" r="2.6" fill="#FFCE00" />
                <Circle cx="40" cy="74" r="2.2" fill={primaryColor} />
              </>
            ) : null}
          </Svg>
        </Animated.View>
      ) : null}

      <Animated.View
        style={[
          styles.center,
          { transform: [{ translateY: floatAnim }, { scale: breathAnim }] },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 80 80">
          <Defs>
            <SvgGradient id="sunOrbGrad" x1="0.2" y1="0" x2="0.8" y2="1">
              <Stop offset="0%" stopColor={bodyTop} />
              <Stop offset="100%" stopColor={bodyBottom} />
            </SvgGradient>
          </Defs>

          {/* Soft glow cushion behind mascot */}
          <Circle cx="40" cy="42" r="27" fill={bodyTop} opacity="0.22" />

          {/* Botanical leaf sprout (EMERALD+) */}
          {tierIndex >= 4 ? (
            <>
              <Path
                d="M40 16 C35 8 27 8 25 14 C30 18 36 18 40 16 Z"
                fill="#00A87E"
              />
              <Path
                d="M40 16 C45 8 53 8 55 14 C50 18 44 18 40 16 Z"
                fill="#28C79B"
              />
            </>
          ) : null}

          {/* Floating mini crown (DIAMOND / MASTER) */}
          {tierIndex >= 5 ? (
            <Polygon
              points={
                tierIndex >= 6
                  ? '26,18 30,8 35,14 40,4 45,14 50,8 54,18'
                  : '29,18 34,9 40,15 46,9 51,18'
              }
              fill="#FFCE00"
            />
          ) : null}

          {/* Main soft rounded orb body */}
          <Circle cx="40" cy="42" r="22" fill="url(#sunOrbGrad)" />

          {/* Gentle top highlight */}
          <Ellipse cx="34" cy="30" rx="8" ry="4.5" fill="#FFFFFF" opacity="0.25" />

          {/* Soft rosy cheeks */}
          <Circle cx="28" cy="46" r="3.4" fill="#FFFFFF" opacity="0.26" />
          <Circle cx="52" cy="46" r="3.4" fill="#FFFFFF" opacity="0.26" />

          {/* Expressive eyes & smile based on mood */}
          {mood === 'calm' ? (
            <>
              {/* Serene closed zen eyes */}
              <Path
                d="M29 40 Q32.5 36.5 36 40"
                fill="none"
                stroke="#2D2C2B"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <Path
                d="M44 40 Q47.5 36.5 51 40"
                fill="none"
                stroke="#2D2C2B"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              {/* Soft warm smile */}
              <Path
                d="M32 47.5 Q40 54.5 48 47.5"
                fill="none"
                stroke="#2D2C2B"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </>
          ) : mood === 'energized' ? (
            <>
              {/* Joyful happy eyes */}
              <Path
                d="M28.5 41 Q32.5 35.5 36.5 41"
                fill="none"
                stroke="#2D2C2B"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <Path
                d="M43.5 41 Q47.5 35.5 51.5 41"
                fill="none"
                stroke="#2D2C2B"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              {/* Big beaming smile */}
              <Path
                d="M30 46 Q40 57 50 46 Z"
                fill="#2D2C2B"
              />
              <Path
                d="M34 50 Q40 54.5 46 50"
                fill="#FFFFFF"
                opacity="0.85"
              />
            </>
          ) : mood === 'streak' ? (
            <>
              {/* Bright friendly dot eye + playful wink */}
              <Circle cx="32.5" cy="39.5" r="2.7" fill="#2D2C2B" />
              <Path
                d="M44 40 Q47.5 36 51 40"
                fill="none"
                stroke="#2D2C2B"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <Path
                d="M32 47 Q40 55 48 47"
                fill="none"
                stroke="#2D2C2B"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              {/* Gentle encouraging dots & soft smile */}
              <Circle cx="32.5" cy="40" r="2.4" fill="#2D2C2B" />
              <Circle cx="47.5" cy="40" r="2.4" fill="#2D2C2B" />
              <Path
                d="M34 48.5 Q40 52.5 46 48.5"
                fill="none"
                stroke="#2D2C2B"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
            </>
          )}

          {/* Cute floating sparkle dots (SILVER+) */}
          {tierIndex >= 1 ? (
            <>
              <Circle cx="16" cy="24" r="2.2" fill="#FFCE00" opacity="0.85" />
              <Circle cx="65" cy="26" r="1.8" fill={primaryColor} opacity="0.7" />
            </>
          ) : null}
          {tierIndex >= 6 ? (
            <>
              <Circle cx="14" cy="54" r="2" fill="#FFCE00" />
              <Circle cx="66" cy="52" r="2" fill="#28C79B" />
            </>
          ) : null}
        </Svg>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
