import { Check, Pause, Play, RotateCcw } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { triggerHaptic } from '@/services/haptics';
import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS, cardElevation } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { StudyCategory } from '@/types/system';

const PRESET_MINUTES = [15, 25, 45, 60];
const CATEGORIES: StudyCategory[] = ['Deep Work', 'Reading', 'Coding', 'Exam Prep', 'Skill'];

const RING_SIZE = 196;
const STROKE = 8;
const RADIUS = (RING_SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface FocusTimerCardProps {
  onLogSession: (input: { subject: string; category: StudyCategory; durationMinutes: number }) => void;
}

export function FocusTimerCard({ onLogSession }: FocusTimerCardProps) {
  const { theme } = useSystemStore();
  const [durationMinutes, setDurationMinutes] = useState<number>(25);
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [subject, setSubject] = useState<string>('');
  const [category, setCategory] = useState<StudyCategory>('Deep Work');
  const endTimeRef = useRef<number | null>(null);
  const completedRef = useRef<boolean>(false);
  const subjectRef = useRef<string>(subject);
  const categoryRef = useRef<StudyCategory>(category);
  const onLogSessionRef = useRef(onLogSession);

  useEffect(() => {
    subjectRef.current = subject;
    categoryRef.current = category;
    onLogSessionRef.current = onLogSession;
  }, [category, onLogSession, subject]);

  useEffect(() => {
    if (!isRunning) {
      endTimeRef.current = null;
      return;
    }
    completedRef.current = false;
    if (!endTimeRef.current) endTimeRef.current = Date.now() + secondsLeft * 1000;

    const timer = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.ceil(((endTimeRef.current ?? Date.now()) - Date.now()) / 1000),
      );
      setSecondsLeft(remaining);
      if (remaining <= 0 && !completedRef.current) {
        completedRef.current = true;
        clearInterval(timer);
        setIsRunning(false);
        endTimeRef.current = null;
        const cat = categoryRef.current;
        onLogSessionRef.current({
          subject: subjectRef.current.trim() || cat,
          category: cat,
          durationMinutes,
        });
        setSubject('');
        setSecondsLeft(durationMinutes * 60);
      }
    }, 500);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationMinutes, isRunning]);

  const totalSeconds = durationMinutes * 60;
  const elapsedFraction = totalSeconds > 0 ? Math.min(1, Math.max(0, 1 - secondsLeft / totalSeconds)) : 0;
  const dashOffset = CIRCUMFERENCE * (1 - elapsedFraction);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const displayTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <View
      style={[
        styles.card,
        cardElevation(theme.mode),
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      {/* Duration Tray */}
      <View style={[styles.presetTray, { backgroundColor: theme.bgElevated }]}>
        {PRESET_MINUTES.map((m) => {
          const active = durationMinutes === m;
          return (
            <Pressable
              key={m}
              onPress={() => {
                triggerHaptic('tick');
                setIsRunning(false);
                endTimeRef.current = null;
                setDurationMinutes(m);
                setSecondsLeft(m * 60);
              }}
              style={[
                styles.presetChip,
                active && [cardElevation(theme.mode), { backgroundColor: theme.card }],
              ]}
            >
              <Text
                style={[
                  styles.presetText,
                  { color: active ? theme.textPrimary : theme.textMuted },
                ]}
              >
                {m}M
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Precision Chronometer Ring */}
      <View style={styles.ringWrap}>
        <Svg width={RING_SIZE} height={RING_SIZE}>
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            stroke={theme.bgElevated}
            strokeWidth={STROKE}
            fill="none"
          />
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            stroke={isRunning ? theme.cyan : theme.borderStrong}
            strokeWidth={STROKE}
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            fill="none"
            rotation="-90"
            origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
          />
        </Svg>
        <View style={styles.ringCenter} pointerEvents="none">
          <Text style={[styles.timerText, { color: theme.textPrimary }]}>{displayTime}</Text>
          <Text style={[styles.catIndicator, { color: theme.textMuted }]}>
            {category.toUpperCase()}
          </Text>
        </View>
      </View>

      <TextInput
        value={subject}
        onChangeText={setSubject}
        placeholder="What are you focusing on?"
        placeholderTextColor={theme.textMuted}
        style={[
          styles.input,
          { backgroundColor: theme.bgElevated, borderColor: theme.border, color: theme.textPrimary },
        ]}
        maxLength={50}
      />

      <View style={styles.catRow}>
        {CATEGORIES.map((cat) => {
          const active = cat === category;
          return (
            <Pressable
              key={cat}
              onPress={() => setCategory(cat)}
              style={[
                styles.catChip,
                {
                  backgroundColor: active ? theme.cyanSoft : theme.bgElevated,
                  borderColor: active ? theme.cyan : 'transparent',
                },
              ]}
            >
              <Text style={[styles.catText, { color: active ? theme.cyan : theme.textSecondary }]}>
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.controlsRow}>
        <Pressable
          onPress={() => {
            setIsRunning(false);
            endTimeRef.current = null;
            setSecondsLeft(durationMinutes * 60);
          }}
          style={[styles.sideBtn, { backgroundColor: theme.bgElevated }]}
          accessibilityLabel="Reset timer"
        >
          <RotateCcw size={17} color={theme.textSecondary} />
        </Pressable>

        <Pressable
          onPress={() => {
            if (isRunning) {
              endTimeRef.current = null;
              setIsRunning(false);
            } else {
              endTimeRef.current = Date.now() + secondsLeft * 1000;
              setIsRunning(true);
            }
          }}
          style={[
            styles.primaryBtn,
            { backgroundColor: isRunning ? theme.textPrimary : theme.cyan },
          ]}
        >
          {isRunning ? (
            <Pause size={16} color={theme.bg} strokeWidth={2.4} />
          ) : (
            <Play size={15} color={theme.onPrimary} fill={theme.onPrimary} />
          )}
          <Text style={[styles.primaryBtnText, { color: isRunning ? theme.bg : theme.onPrimary }]}>
            {isRunning ? 'Pause' : 'Start session'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setIsRunning(false);
            endTimeRef.current = null;
            const elapsedSec = Math.max(0, durationMinutes * 60 - secondsLeft);
            const loggedMins =
              elapsedSec >= 60 ? Math.max(1, Math.round(elapsedSec / 60)) : durationMinutes;
            onLogSession({ subject: subject.trim() || category, category, durationMinutes: loggedMins });
            setSubject('');
            setSecondsLeft(durationMinutes * 60);
          }}
          style={[styles.sideBtn, { backgroundColor: theme.emeraldSoft }]}
          accessibilityLabel="Log session"
        >
          <Check size={18} color={theme.emerald} strokeWidth={2.5} />
        </Pressable>
      </View>
      <Text style={[styles.helperText, { color: theme.textMuted }]}>
        Tap check to log a completed {durationMinutes}m session right away.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 14, borderRadius: SYSTEM_RADIUS.xl, borderWidth: 1, padding: 18 },
  presetTray: { flexDirection: 'row', borderRadius: SYSTEM_RADIUS.pill, padding: 4, gap: 4, marginBottom: 14 },
  presetChip: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: SYSTEM_RADIUS.pill },
  presetText: { fontSize: 11, fontFamily: FONTS.monoBold, letterSpacing: 0.5 },
  ringWrap: { alignSelf: 'center', width: RING_SIZE, height: RING_SIZE, alignItems: 'center', justifyContent: 'center', marginVertical: 10 },
  ringCenter: { position: 'absolute', alignItems: 'center' },
  timerText: { fontSize: 40, fontFamily: FONTS.monoBold, letterSpacing: -1.5, fontVariant: ['tabular-nums'] },
  catIndicator: { fontSize: 9.5, fontFamily: FONTS.monoBold, letterSpacing: 1.2, marginTop: 3 },
  input: { borderRadius: SYSTEM_RADIUS.md, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, fontFamily: FONTS.medium, marginTop: 12, marginBottom: 12 },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 16 },
  catChip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: SYSTEM_RADIUS.pill, borderWidth: 1 },
  catText: { fontSize: 11.5, fontFamily: FONTS.semibold },
  controlsRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sideBtn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  primaryBtn: { flex: 1, height: 48, borderRadius: SYSTEM_RADIUS.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  primaryBtnText: { fontSize: 14, fontFamily: FONTS.semibold },
  helperText: { fontSize: 11.5, fontFamily: FONTS.regular, textAlign: 'center', marginTop: 11 },
});
