import React, { memo, useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Polygon, Stop } from 'react-native-svg';

import { triggerHaptic } from '@/services/haptics';
import { getStreakStage } from '@/theme/habitHelpers';

/**
 * Evolving vector flame emblem driven by the user's consecutive weekly streak:
 * Stage 0 (0 wk): calm muted spark (resets here when a streak is lost)
 * Stage 1 (1-2 wk): warm lit ember
 * Stage 2 (3-5 wk): steady dual-tone flame + sparks
 * Stage 3 (6-11 wk): blazing flame + soft halo ring
 * Stage 4 (12-23 wk): radiant layered flame + star accents
 * Stage 5 (24+ wk): luminous beacon flame + crown + dual aura
 *
 * Uses one-shot mount spring + interactive tap pulse (no background infinite loops).
 */
export const StreakEmblem = memo(function StreakEmblem({
  streakWeeks,
  size = 48,
}: {
  streakWeeks: number;
  size?: number;
}) {
  const info = getStreakStage(streakWeeks);
  const stage = info.stage;
  const enterAnim = useRef(new Animated.Value(0)).current;
  const tapAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    enterAnim.setValue(0);
    const anim = Animated.spring(enterAnim, {
      toValue: 1,
      stiffness: 220,
      damping: 14,
      useNativeDriver: true,
    });
    anim.start();
    return () => anim.stop();
  }, [enterAnim, stage]);

  const handleTap = () => {
    triggerHaptic(stage > 0 ? 'light' : 'tick');
    tapAnim.setValue(0.84);
    Animated.spring(tapAnim, {
      toValue: 1,
      stiffness: 300,
      damping: 11,
      useNativeDriver: true,
    }).start();
  };

  const scale = enterAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.72, 1],
  });

  const bgTint =
    stage === 0 ? 'rgba(148, 163, 184, 0.14)' : `${info.primaryColor}1A`;
  const gradId = `streakFlameGrad_${stage}`;

  return (
    <Pressable onPress={handleTap} hitSlop={6} accessibilityLabel={`Streak emblem: ${info.label}`}>
      <Animated.View
        style={[
          styles.badge,
          {
            width: size,
            height: size,
            borderRadius: Math.round(size * 0.34),
            backgroundColor: bgTint,
            borderColor: stage === 0 ? 'rgba(148, 163, 184, 0.28)' : `${info.primaryColor}40`,
            transform: [{ scale: tapAnim }],
          },
        ]}
      >
        <Animated.View style={{ opacity: enterAnim, transform: [{ scale }] }}>
          <Svg width={size * 0.78} height={size * 0.78} viewBox="0 0 64 64">
            <Defs>
              <SvgGradient id={gradId} x1="0.5" y1="0" x2="0.5" y2="1">
                <Stop offset="0%" stopColor={info.secondaryColor} />
                <Stop offset="100%" stopColor={info.primaryColor} />
              </SvgGradient>
            </Defs>

            {/* Aura rings for higher streaks */}
            {stage >= 3 ? (
              <Circle
                cx="32"
                cy="34"
                r="24"
                fill="none"
                stroke={info.primaryColor}
                strokeWidth="1.8"
                strokeDasharray="6 5"
                opacity="0.55"
              />
            ) : null}
            {stage >= 5 ? (
              <Circle
                cx="32"
                cy="34"
                r="28.5"
                fill="none"
                stroke={info.secondaryColor}
                strokeWidth="1.4"
                opacity="0.65"
              />
            ) : null}

            {/* Stage 0: calm reset spark */}
            {stage === 0 ? (
              <>
                <Path
                  d="M32 14 C36 24 44 29 44 39 C44 46.2 38.6 52 32 52 C25.4 52 20 46.2 20 39 C20 33 23.5 28 27 24 C27.2 27.5 29.5 29 31 28 C30 23 30.8 18 32 14 Z"
                  fill="none"
                  stroke="#94A3B8"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                <Circle cx="32" cy="40" r="4" fill="#94A3B8" opacity="0.5" />
              </>
            ) : (
              <>
                {/* Soft base glow */}
                {stage >= 2 ? (
                  <Circle cx="32" cy="36" r="18" fill={info.secondaryColor} opacity="0.22" />
                ) : null}

                {/* Outer flame silhouette */}
                <Path
                  d={
                    stage >= 4
                      ? 'M32 7 C36 18 47 25 47 38 C47 47.4 40.3 54 32 54 C23.7 54 17 47.4 17 38 C17 30 21.5 24 25.5 19.5 C25.5 24 27.8 26 29.8 25 C28.5 19 30 12.5 32 7 Z'
                      : 'M32 11 C36 21 45 27 45 39 C45 47 39.2 53 32 53 C24.8 53 19 47 19 39 C19 31.8 23 26 26.8 22 C26.8 26 29 27.5 30.5 26.5 C29.5 21 30.5 15.5 32 11 Z'
                  }
                  fill={`url(#${gradId})`}
                />

                {/* Inner hot core */}
                <Path
                  d="M32 29 C34.5 34 39 36.8 39 42.2 C39 46.5 35.8 49.5 32 49.5 C28.2 49.5 25 46.5 25 42.2 C25 38.2 27.5 35 29.5 33 C29.5 35.2 31 36 31.8 35.5 C31.4 33 31.6 31 32 29 Z"
                  fill="#FFFBEB"
                  opacity={stage >= 2 ? 0.92 : 0.72}
                />

                {/* Floating sparks (Stage 2+) */}
                {stage >= 2 ? (
                  <>
                    <Circle cx="15" cy="21" r="2.2" fill={info.secondaryColor} />
                    <Circle cx="49" cy="19" r="1.9" fill={info.primaryColor} />
                  </>
                ) : null}

                {/* Side diamond glints (Stage 4+) */}
                {stage >= 4 ? (
                  <>
                    <Polygon points="12,35 14.5,31.5 17,35 14.5,38.5" fill={info.secondaryColor} opacity="0.9" />
                    <Polygon points="47,36 49.5,32.5 52,36 49.5,39.5" fill={info.primaryColor} opacity="0.85" />
                  </>
                ) : null}

                {/* Subtle beacon crown (Stage 5) */}
                {stage >= 5 ? (
                  <Polygon
                    points="23,13 27,6 32,10.5 37,6 41,13"
                    fill="#FACC15"
                  />
                ) : null}
              </>
            )}
          </Svg>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
