import { ShieldCheck, Waves, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import Svg, { Circle } from 'react-native-svg';

import { triggerHaptic } from '@/services/haptics';
import { playSoundEffect } from '@/services/soundEffects';
import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface UrgeSurfModalProps {
  visible: boolean;
  onClose: () => void;
  onComplete: () => void;
  urgesSurfed: number;
}

const TOTAL_SECONDS = 90;
const ORB_SIZE = 210;
const RING_R = 92;
const RING_C = 2 * Math.PI * RING_R;

/**
 * Evidence-based 90-second Urge Surfing timer (Marlatt Mindfulness Relapse Prevention).
 * Helps users ride cravings like a wave instead of acting on impulse.
 */
export function UrgeSurfModal({
  visible,
  onClose,
  onComplete,
  urgesSurfed,
}: UrgeSurfModalProps) {
  const { theme } = useSystemStore();
  const [secondsLeft, setSecondsLeft] = useState(TOTAL_SECONDS);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [phase, setPhase] = useState<'Inhale' | 'Hold' | 'Exhale'>('Inhale');

  const breathScale = useRef(new Animated.Value(0.68)).current;
  const ringProgress = useRef(new Animated.Value(0)).current;
  const endRef = useRef<number | null>(null);
  const prevPhaseRef = useRef<'Inhale' | 'Hold' | 'Exhale'>('Inhale');

  useEffect(() => {
    if (visible) {
      setSecondsLeft(TOTAL_SECONDS);
      setRunning(false);
      setFinished(false);
      setPhase('Inhale');
      prevPhaseRef.current = 'Inhale';
      breathScale.setValue(0.72);
      ringProgress.setValue(0);
    }
  }, [breathScale, ringProgress, visible]);

  useEffect(() => {
    if (!visible || !running) {
      endRef.current = null;
      return;
    }

    if (!endRef.current) {
      endRef.current = Date.now() + secondsLeft * 1000;
    }

    // Smooth breathing cycle: 4s inhale, 4s hold, 4s exhale (12s total)
    const tick = () => {
      const remaining = Math.max(
        0,
        Math.ceil(((endRef.current ?? Date.now()) - Date.now()) / 1000),
      );
      setSecondsLeft(remaining);

      const elapsed = TOTAL_SECONDS - remaining;
      Animated.timing(ringProgress, {
        toValue: Math.min(1, elapsed / TOTAL_SECONDS),
        duration: 280,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start();

      const cyclePos = elapsed % 12;
      const nextPhase: 'Inhale' | 'Hold' | 'Exhale' =
        cyclePos < 4 ? 'Inhale' : cyclePos < 8 ? 'Hold' : 'Exhale';

      if (nextPhase !== prevPhaseRef.current) {
        prevPhaseRef.current = nextPhase;
        setPhase(nextPhase);
        triggerHaptic(nextPhase === 'Inhale' ? 'light' : 'tick');

        Animated.timing(breathScale, {
          toValue: nextPhase === 'Exhale' ? 0.68 : 1.0,
          duration: nextPhase === 'Hold' ? 250 : 3800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }).start();
      }

      if (remaining <= 0) {
        endRef.current = null;
        setRunning(false);
        setFinished(true);
        playSoundEffect('timer');
        triggerHaptic('celebrate');
      }
    };

    Animated.timing(breathScale, {
      toValue: 1.0,
      duration: 3800,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    }).start();

    const interval = setInterval(tick, 300);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, visible]);

  const handleStart = () => {
    triggerHaptic('medium');
    playSoundEffect('tick');
    setFinished(false);
    setSecondsLeft(TOTAL_SECONDS);
    ringProgress.setValue(0);
    endRef.current = Date.now() + TOTAL_SECONDS * 1000;
    setRunning(true);
  };

  const handleClaimWin = () => {
    onComplete();
    onClose();
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${mins}:${String(secs).padStart(2, '0')}`;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, { backgroundColor: theme.overlay }]}>
        {Platform.OS === 'ios' ? (
          <BlurView
            intensity={35}
            tint={theme.glassBlurTint}
            style={StyleSheet.absoluteFill}
          />
        ) : null}

        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.glassFillStrong,
              borderColor: theme.border,
            },
          ]}
        >
          <View style={styles.headRow}>
            <View style={styles.headLeft}>
              <Waves size={18} color={theme.cyan} />
              <Text style={[styles.title, { color: theme.textPrimary }]}>
                Urge Surf
              </Text>
            </View>
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                onClose();
              }}
              style={[styles.closeBtn, { backgroundColor: theme.glassFillInset }]}
              hitSlop={8}
            >
              <X size={17} color={theme.textSecondary} />
            </Pressable>
          </View>

          <Text style={[styles.sub, { color: theme.textSecondary }]}>
            Cravings crest and fade in about 90 seconds. Breathe with the orb — you don’t have to obey an impulse.
          </Text>

          {/* Breathing Glass Orb */}
          <View style={styles.orbWrap}>
            <Svg width={ORB_SIZE} height={ORB_SIZE} style={StyleSheet.absoluteFill}>
              <Circle
                cx={ORB_SIZE / 2}
                cy={ORB_SIZE / 2}
                r={RING_R}
                stroke={theme.glassFillInset}
                strokeWidth={6}
                fill="none"
              />
              <AnimatedCircle
                cx={ORB_SIZE / 2}
                cy={ORB_SIZE / 2}
                r={RING_R}
                stroke={finished ? theme.emerald : theme.cyan}
                strokeWidth={6}
                strokeDasharray={RING_C}
                strokeDashoffset={ringProgress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [RING_C, 0],
                })}
                strokeLinecap="round"
                fill="none"
                rotation="-90"
                origin={`${ORB_SIZE / 2}, ${ORB_SIZE / 2}`}
              />
            </Svg>

            <Animated.View
              style={[
                styles.orbInner,
                {
                  backgroundColor: finished ? theme.emeraldSoft : theme.cyanSoft,
                  borderColor: finished ? theme.borderEmerald : theme.heroBorder,
                  transform: [{ scale: breathScale }],
                },
              ]}
            />

            <View style={styles.orbCenter} pointerEvents="none">
              <Text style={[styles.timerTxt, { color: theme.textPrimary }]}>
                {finished ? '0:00' : formatted}
              </Text>
              <Text
                style={[
                  styles.phaseTxt,
                  { color: finished ? theme.emerald : theme.cyan },
                ]}
              >
                {finished ? 'WAVE PASSED' : running ? phase.toUpperCase() : 'READY'}
              </Text>
            </View>
          </View>

          <Text style={[styles.countTxt, { color: theme.textMuted }]}>
            {urgesSurfed} {urgesSurfed === 1 ? 'urge' : 'urges'} surfed so far
          </Text>

          {finished ? (
            <Pressable
              onPress={handleClaimWin}
              style={[styles.primaryBtn, { backgroundColor: theme.emerald }]}
            >
              <ShieldCheck size={17} color="#FFFFFF" strokeWidth={2.4} />
              <Text style={styles.primaryBtnTxt}>I stayed in control</Text>
            </Pressable>
          ) : running ? (
            <Pressable
              onPress={() => {
                triggerHaptic('tick');
                setRunning(false);
                endRef.current = null;
              }}
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: theme.glassFillInset,
                  borderColor: theme.border,
                  borderWidth: 1,
                },
              ]}
            >
              <Text style={[styles.primaryBtnTxt, { color: theme.textPrimary }]}>
                Pause wave
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={handleStart}
              style={[styles.primaryBtn, { backgroundColor: theme.cyan }]}
            >
              <Waves size={16} color="#FFFFFF" />
              <Text style={styles.primaryBtnTxt}>
                {secondsLeft < TOTAL_SECONDS ? 'Resume 90s reset' : 'Start 90-second surf'}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 32,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
  },
  headRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 20, fontFamily: FONTS.display, letterSpacing: -0.4 },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sub: {
    width: '100%',
    fontSize: 13,
    fontFamily: FONTS.regular,
    lineHeight: 19,
    marginBottom: 18,
  },
  orbWrap: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
  },
  orbInner: {
    position: 'absolute',
    width: 146,
    height: 146,
    borderRadius: 73,
    borderWidth: 1.5,
  },
  orbCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerTxt: {
    fontSize: 38,
    fontFamily: FONTS.display,
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
  },
  phaseTxt: {
    fontSize: 10.5,
    fontFamily: FONTS.monoBold,
    letterSpacing: 1.5,
    marginTop: 2,
  },
  countTxt: {
    fontSize: 11.5,
    fontFamily: FONTS.mono,
    marginTop: 10,
    marginBottom: 18,
  },
  primaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: SYSTEM_RADIUS.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnTxt: {
    fontSize: 14.5,
    fontFamily: FONTS.semibold,
    color: '#FFFFFF',
  },
});
