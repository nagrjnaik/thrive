import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import React, { memo, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { triggerHaptic, type HapticKind } from '@/services/haptics';
import { playSoundEffect } from '@/services/soundEffects';
import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS, cardElevation } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/**
 * Ambient luminous background canvas with soft diffused light orbs.
 * Uses ultra-fast SVG RadialGradients (zero flicker, zero banding, smooth 60fps on Android).
 */
export const GlassBackdrop = memo(function GlassBackdrop({
  children,
}: {
  children: React.ReactNode;
}) {
  const { theme } = useSystemStore();

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <LinearGradient
        colors={theme.pageGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <Svg
        style={StyleSheet.absoluteFill}
        viewBox="0 0 400 840"
        preserveAspectRatio="xMidYMid slice"
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id="orbA" cx="14%" cy="8%" r="55%">
            <Stop offset="0%" stopColor={theme.glassOrbA} stopOpacity="1" />
            <Stop offset="100%" stopColor={theme.glassOrbA} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="orbB" cx="92%" cy="22%" r="48%">
            <Stop offset="0%" stopColor={theme.glassOrbB} stopOpacity="1" />
            <Stop offset="100%" stopColor={theme.glassOrbB} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="orbC" cx="50%" cy="92%" r="52%">
            <Stop offset="0%" stopColor={theme.glassOrbC} stopOpacity="1" />
            <Stop offset="100%" stopColor={theme.glassOrbC} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="400" height="840" fill="url(#orbA)" />
        <Rect x="0" y="0" width="400" height="840" fill="url(#orbB)" />
        <Rect x="0" y="0" width="400" height="840" fill="url(#orbC)" />
      </Svg>
      {children}
    </View>
  );
});

/**
 * Multi-layered frosted card surface:
 * frosted translucent fill + subtle top specular bevel + crisp hairline + floating elevation.
 */
interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  borderColor?: string;
  intensity?: 'regular' | 'strong' | 'tinted';
  tintColors?: [string, string];
  useBlur?: boolean;
}

export const GlassCard = memo(function GlassCard({
  children,
  style,
  contentStyle,
  borderColor,
  intensity = 'regular',
  tintColors,
  useBlur = false,
}: GlassCardProps) {
  const { theme } = useSystemStore();

  const gradientColors: [string, string] =
    tintColors ??
    (intensity === 'strong'
      ? [theme.glassFillStrong, theme.glassFill]
      : theme.cardGradient);

  return (
    <View
      style={[
        styles.glassCardOuter,
        cardElevation(theme.mode),
        {
          borderColor: borderColor ?? theme.border,
          backgroundColor:
            intensity === 'strong' ? theme.glassFillStrong : theme.glassFill,
        },
        style,
      ]}
    >
      {useBlur && Platform.OS === 'ios' ? (
        <BlurView
          intensity={intensity === 'strong' ? 55 : 38}
          tint={theme.glassBlurTint}
          style={StyleSheet.absoluteFill}
        />
      ) : null}

      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Top specular light rim catching bevelled glass edge */}
      <LinearGradient
        colors={[theme.glassSpecular, theme.glassSpecularFade]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.specularRim}
        pointerEvents="none"
      />

      <View style={contentStyle}>{children}</View>
    </View>
  );
});

/**
 * Circular toolbar icon button with tactile spring + haptic tick.
 */
export const GlassIconButton = memo(function GlassIconButton({
  onPress,
  children,
  active = false,
  accessibilityLabel,
  size = 40,
}: {
  onPress: () => void;
  children: React.ReactNode;
  active?: boolean;
  accessibilityLabel?: string;
  size?: number;
}) {
  const { theme } = useSystemStore();
  return (
    <Pressable
      onPress={() => {
        triggerHaptic('tick');
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.iconBtn,
        cardElevation(theme.mode),
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: active ? theme.cyanSoft : theme.glassFillStrong,
          borderColor: active ? theme.heroBorder : theme.border,
          transform: [{ scale: pressed ? 0.92 : 1 }],
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      {children}
    </Pressable>
  );
});

/**
 * Sliding-thumb segmented control.
 */
export interface SegmentOption<K extends string> {
  key: K;
  label: string;
  badge?: string;
}

export function GlassSegmentedControl<K extends string>({
  options,
  value,
  onChange,
  style,
}: {
  options: readonly SegmentOption<K>[];
  value: K;
  onChange: (key: K) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme } = useSystemStore();
  const [innerWidth, setInnerWidth] = useState(0);
  const activeIdx = Math.max(
    0,
    options.findIndex((o) => o.key === value),
  );
  const slideAnim = useRef(new Animated.Value(activeIdx)).current;
  const stretchAnim = useRef(new Animated.Value(0)).current;
  const runningAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const prevIdxRef = useRef(activeIdx);

  useEffect(() => {
    const moved = prevIdxRef.current !== activeIdx;
    prevIdxRef.current = activeIdx;
    runningAnimRef.current?.stop();

    if (!moved) {
      slideAnim.setValue(activeIdx);
      stretchAnim.setValue(0);
      return;
    }

    stretchAnim.setValue(0);
    const anim = Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: activeIdx,
        stiffness: 320,
        damping: 26,
        mass: 0.75,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(stretchAnim, {
          toValue: 1,
          duration: 80,
          useNativeDriver: true,
        }),
        Animated.spring(stretchAnim, {
          toValue: 0,
          tension: 240,
          friction: 15,
          useNativeDriver: true,
        }),
      ]),
    ]);
    runningAnimRef.current = anim;
    anim.start();

    return () => {
      anim.stop();
    };
  }, [activeIdx, slideAnim, stretchAnim]);

  const innerPadding = 4;
  const segmentWidth =
    innerWidth > 0 ? innerWidth / Math.max(1, options.length) : 0;

  const onInnerLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (Math.abs(w - innerWidth) > 0.5) setInnerWidth(w);
  };

  const safeSegmentWidth = segmentWidth > 0 ? segmentWidth : 1;
  const translateX = slideAnim.interpolate({
    inputRange:
      options.length > 1 ? options.map((_, idx) => idx) : [0, 1],
    outputRange:
      options.length > 1
        ? options.map((_, idx) => idx * safeSegmentWidth)
        : [0, 0],
  });
  const thumbScaleX = stretchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.09],
  });
  const thumbScaleY = stretchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.92],
  });

  return (
    <View
      style={[
        styles.segTray,
        {
          backgroundColor: theme.glassFillInset,
          borderColor: theme.border,
          padding: innerPadding,
        },
        style,
      ]}
    >
      <View style={styles.segInnerRow} onLayout={onInnerLayout}>
        {segmentWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.segThumb,
              cardElevation(theme.mode),
              {
                width: segmentWidth,
                backgroundColor: theme.glassFillStrong,
                borderColor: theme.glassBorder,
                transform: [
                  { translateX },
                  { scaleX: thumbScaleX },
                  { scaleY: thumbScaleY },
                ],
              },
            ]}
          />
        ) : null}

        {options.map((opt) => {
          const isActive = opt.key === value;
          return (
            <Pressable
              key={opt.key}
              onPress={() => {
                if (!isActive) {
                  triggerHaptic('tick');
                  onChange(opt.key);
                }
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              style={styles.segOption}
            >
              <Text
                style={[
                  styles.segLabel,
                  {
                    color: isActive ? theme.textPrimary : theme.textSecondary,
                    fontFamily: isActive ? FONTS.semibold : FONTS.medium,
                  },
                ]}
                numberOfLines={1}
              >
                {opt.label}
              </Text>
              {opt.badge !== undefined ? (
                <Text
                  style={[
                    styles.segBadge,
                    { color: isActive ? theme.cyan : theme.textMuted },
                  ]}
                >
                  {opt.badge}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/**
 * Tactile iOS pill button with press spring and semantic haptic.
 */
export const GlassPillButton = memo(function GlassPillButton({
  label,
  onPress,
  icon,
  variant = 'primary',
  haptic = 'light',
  disabled = false,
  style,
}: {
  label: string;
  onPress: () => void;
  icon?: React.ReactNode;
  variant?: 'primary' | 'glass' | 'success' | 'danger';
  haptic?: HapticKind;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { theme } = useSystemStore();
  const bg =
    variant === 'primary'
      ? theme.cyan
      : variant === 'success'
        ? theme.emerald
        : variant === 'danger'
          ? theme.rose
          : theme.glassFillStrong;
  const fg = variant === 'glass' ? theme.textPrimary : '#FFFFFF';
  const border = variant === 'glass' ? theme.border : 'transparent';

  return (
    <Pressable
      onPress={() => {
        if (disabled) return;
        triggerHaptic(haptic);
        onPress();
      }}
      disabled={disabled}
      style={({ pressed }) => [
        styles.pillBtn,
        {
          backgroundColor: bg,
          borderColor: border,
          borderWidth: variant === 'glass' ? 1 : 0,
          opacity: disabled ? 0.42 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        },
        style,
      ]}
    >
      {icon}
      <Text style={[styles.pillBtnTxt, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
});

/**
 * Concentric 3-ring progress gauge.
 * Outer = Habits & Avoid · Middle = Move & Focus · Inner = Weekly Quota.
 */
export const ActivityRings = memo(function ActivityRings({
  habitsProgress,
  moveFocusProgress,
  weeklyProgress,
  momentumScore,
  habitsColor,
  moveColor,
  weeklyColor,
  size = 112,
}: {
  habitsProgress: number;
  moveFocusProgress: number;
  weeklyProgress: number;
  momentumScore: number;
  habitsColor: string;
  moveColor: string;
  weeklyColor: string;
  size?: number;
}) {
  const { theme } = useSystemStore();
  const outerAnim = useRef(new Animated.Value(habitsProgress)).current;
  const midAnim = useRef(new Animated.Value(moveFocusProgress)).current;
  const innerAnim = useRef(new Animated.Value(weeklyProgress)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(outerAnim, {
        toValue: Math.min(1, Math.max(0, habitsProgress)),
        tension: 60,
        friction: 12,
        useNativeDriver: false,
      }),
      Animated.spring(midAnim, {
        toValue: Math.min(1, Math.max(0, moveFocusProgress)),
        tension: 56,
        friction: 12,
        useNativeDriver: false,
      }),
      Animated.spring(innerAnim, {
        toValue: Math.min(1, Math.max(0, weeklyProgress)),
        tension: 52,
        friction: 12,
        useNativeDriver: false,
      }),
    ]).start();
  }, [habitsProgress, innerAnim, midAnim, moveFocusProgress, outerAnim, weeklyProgress]);

  const cx = size / 2;
  const cy = size / 2;
  const stroke = 7.5;
  const gap = 3;

  const rOuter = cx - stroke / 2 - 2;
  const rMid = rOuter - stroke - gap;
  const rInner = rMid - stroke - gap;

  const cOuter = 2 * Math.PI * rOuter;
  const cMid = 2 * Math.PI * rMid;
  const cInner = 2 * Math.PI * rInner;

  const trackOpacity = theme.mode === 'light' ? 0.14 : 0.2;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        {/* Tracks */}
        <Circle cx={cx} cy={cy} r={rOuter} stroke={habitsColor} strokeOpacity={trackOpacity} strokeWidth={stroke} fill="none" />
        <Circle cx={cx} cy={cy} r={rMid} stroke={moveColor} strokeOpacity={trackOpacity} strokeWidth={stroke} fill="none" />
        <Circle cx={cx} cy={cy} r={rInner} stroke={weeklyColor} strokeOpacity={trackOpacity} strokeWidth={stroke} fill="none" />

        {/* Animated Fill Arcs */}
        <AnimatedCircle
          cx={cx}
          cy={cy}
          r={rOuter}
          stroke={habitsColor}
          strokeWidth={stroke}
          strokeDasharray={cOuter}
          strokeDashoffset={outerAnim.interpolate({ inputRange: [0, 1], outputRange: [cOuter, 0] })}
          strokeLinecap="round"
          fill="none"
          rotation="-90"
          origin={`${cx}, ${cy}`}
        />
        <AnimatedCircle
          cx={cx}
          cy={cy}
          r={rMid}
          stroke={moveColor}
          strokeWidth={stroke}
          strokeDasharray={cMid}
          strokeDashoffset={midAnim.interpolate({ inputRange: [0, 1], outputRange: [cMid, 0] })}
          strokeLinecap="round"
          fill="none"
          rotation="-90"
          origin={`${cx}, ${cy}`}
        />
        <AnimatedCircle
          cx={cx}
          cy={cy}
          r={rInner}
          stroke={weeklyColor}
          strokeWidth={stroke}
          strokeDasharray={cInner}
          strokeDashoffset={innerAnim.interpolate({ inputRange: [0, 1], outputRange: [cInner, 0] })}
          strokeLinecap="round"
          fill="none"
          rotation="-90"
          origin={`${cx}, ${cy}`}
        />
      </Svg>

      <View style={styles.ringCenter} pointerEvents="none">
        <Text style={[styles.ringScore, { color: theme.textPrimary }]}>
          {momentumScore}
        </Text>
        <Text style={[styles.ringCaption, { color: theme.textMuted }]}>FLOW</Text>
      </View>
    </View>
  );
});

/**
 * Lightweight micro-celebration burst around a checkbox (BJ Fogg: Emotions create habits).
 */
export const CelebrationBurst = memo(function CelebrationBurst({
  triggerKey,
  color,
  size = 44,
}: {
  triggerKey: number;
  color: string;
  size?: number;
}) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (triggerKey <= 0) return;
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 460,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [anim, triggerKey]);

  if (triggerKey <= 0) return null;

  const dots = [0, 45, 90, 135, 180, 225, 270, 315];

  return (
    <View
      pointerEvents="none"
      style={[
        styles.burstContainer,
        {
          width: size,
          height: size,
          left: (26 - size) / 2,
          top: (26 - size) / 2,
        },
      ]}
    >
      {dots.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const maxDist = size * 0.56;
        return (
          <Animated.View
            key={deg}
            style={[
              styles.burstDot,
              {
                backgroundColor: color,
                opacity: anim.interpolate({
                  inputRange: [0, 0.25, 1],
                  outputRange: [0, 1, 0],
                }),
                transform: [
                  {
                    translateX: anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, Math.cos(rad) * maxDist],
                    }),
                  },
                  {
                    translateY: anim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, Math.sin(rad) * maxDist],
                    }),
                  },
                  {
                    scale: anim.interpolate({
                      inputRange: [0, 0.3, 1],
                      outputRange: [0.4, 1.15, 0.25],
                    }),
                  },
                ],
              },
            ]}
          />
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  glassCardOuter: {
    borderRadius: SYSTEM_RADIUS.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  specularRim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 22,
  },
  iconBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  segTray: {
    borderRadius: SYSTEM_RADIUS.pill,
    borderWidth: 1,
    position: 'relative',
  },
  segInnerRow: {
    flexDirection: 'row',
    position: 'relative',
    width: '100%',
  },
  segThumb: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: SYSTEM_RADIUS.pill,
    borderWidth: 1,
  },
  segOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9.5,
    zIndex: 1,
  },
  segLabel: {
    fontSize: 13,
  },
  segBadge: {
    fontSize: 10,
    fontFamily: FONTS.monoBold,
  },
  pillBtn: {
    height: 44,
    borderRadius: SYSTEM_RADIUS.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 18,
  },
  pillBtnTxt: {
    fontSize: 13.5,
    fontFamily: FONTS.semibold,
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringScore: {
    fontSize: 22,
    fontFamily: FONTS.display,
    letterSpacing: -0.7,
    lineHeight: 24,
  },
  ringCaption: {
    fontSize: 7.5,
    fontFamily: FONTS.monoBold,
    letterSpacing: 1.3,
    marginTop: 1,
  },
  burstContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  burstDot: {
    position: 'absolute',
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
  },
});
