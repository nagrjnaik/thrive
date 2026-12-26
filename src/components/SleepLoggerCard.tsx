import { Minus, Plus } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS, cardElevation } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type { SleepLog, SleepQuality } from '@/types/system';

const QUICK_HOURS = [6, 7, 7.5, 8, 9];
const QUALITY_OPTIONS: Array<{ value: SleepQuality; label: string }> = [
  { value: 1, label: 'Rough' },
  { value: 2, label: 'Low' },
  { value: 3, label: 'Okay' },
  { value: 4, label: 'Good' },
  { value: 5, label: 'Great' },
];

interface SleepLoggerCardProps {
  existingToday?: SleepLog;
  targetHours?: number;
  onSave: (input: { durationHours: number; quality: SleepQuality; note?: string }) => void;
}

export function SleepLoggerCard({
  existingToday,
  targetHours = 8,
  onSave,
}: SleepLoggerCardProps) {
  const { theme } = useSystemStore();
  const [hours, setHours] = useState<number>(existingToday?.durationHours ?? 7.5);
  const [quality, setQuality] = useState<SleepQuality>(existingToday?.quality ?? 4);
  const [note, setNote] = useState<string>(existingToday?.note ?? '');

  useEffect(() => {
    if (existingToday) {
      setHours(existingToday.durationHours);
      setQuality(existingToday.quality);
      setNote(existingToday.note ?? '');
    } else {
      setHours(7.5);
      setQuality(4);
      setNote('');
    }
  }, [existingToday]);

  const adjustHours = (delta: number) => {
    setHours((prev) => Math.max(1, Math.min(16, Math.round((prev + delta) * 2) / 2)));
  };

  return (
    <View
      style={[
        styles.card,
        cardElevation(theme.mode),
        { backgroundColor: theme.card, borderColor: theme.border },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.eyebrow, { color: theme.textMuted }]}>
          {existingToday ? 'UPDATE TONIGHT' : 'LOG LAST NIGHT'}
        </Text>
        <Text style={[styles.statusTag, { color: hours >= targetHours ? theme.emerald : theme.textMuted }]}>
          {hours >= targetHours ? 'TARGET MET' : `BELOW ${targetHours}H`}
        </Text>
      </View>

      <View style={styles.stepperRow}>
        <Pressable onPress={() => adjustHours(-0.5)} style={[styles.stepBtn, { backgroundColor: theme.bgElevated }]}>
          <Minus size={18} color={theme.textPrimary} />
        </Pressable>

        <View style={styles.durationCenter}>
          <Text style={[styles.durationValue, { color: theme.textPrimary }]}>{hours.toFixed(1)}</Text>
          <Text style={[styles.durationUnit, { color: theme.textMuted }]}>HOURS</Text>
        </View>

        <Pressable onPress={() => adjustHours(0.5)} style={[styles.stepBtn, { backgroundColor: theme.bgElevated }]}>
          <Plus size={18} color={theme.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.quickRow}>
        {QUICK_HOURS.map((val) => {
          const active = Math.abs(hours - val) < 0.01;
          return (
            <Pressable
              key={val}
              onPress={() => setHours(val)}
              style={[
                styles.quickChip,
                {
                  backgroundColor: active ? theme.cyan : theme.bgElevated,
                },
              ]}
            >
              <Text style={[styles.quickText, { color: active ? theme.onPrimary : theme.textSecondary }]}>
                {val}h
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.fieldLabel, { color: theme.textMuted }]}>QUALITY</Text>
      <View style={styles.qualityRow}>
        {QUALITY_OPTIONS.map((opt) => {
          const active = quality === opt.value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => setQuality(opt.value)}
              style={[
                styles.qualityChip,
                {
                  backgroundColor: active ? theme.emeraldSoft : theme.bgElevated,
                  borderColor: active ? theme.emerald : 'transparent',
                },
              ]}
            >
              <Text style={[styles.qualityNum, { color: active ? theme.emerald : theme.textPrimary }]}>
                {opt.value}
              </Text>
              <Text style={[styles.qualityLabel, { color: active ? theme.emerald : theme.textMuted }]}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Optional note (e.g., woke rested)"
        placeholderTextColor={theme.textMuted}
        style={[
          styles.input,
          { backgroundColor: theme.bgElevated, borderColor: theme.border, color: theme.textPrimary },
        ]}
        maxLength={80}
      />

      <Pressable
        onPress={() => onSave({ durationHours: hours, quality, note })}
        style={[styles.saveBtn, { backgroundColor: theme.cyan }]}
      >
        <Text style={[styles.saveBtnText, { color: theme.onPrimary }]}>
          {existingToday ? 'Save update' : 'Log sleep'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 14, borderRadius: SYSTEM_RADIUS.xl, borderWidth: 1, padding: 18 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  eyebrow: { fontSize: 9.5, fontFamily: FONTS.monoBold, letterSpacing: 1.1 },
  statusTag: { fontSize: 9.5, fontFamily: FONTS.monoBold, letterSpacing: 0.7 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28, marginBottom: 16 },
  stepBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  durationCenter: { alignItems: 'center', minWidth: 96 },
  durationValue: { fontSize: 44, fontFamily: FONTS.display, letterSpacing: -1.6, fontVariant: ['tabular-nums'] },
  durationUnit: { fontSize: 9.5, fontFamily: FONTS.monoBold, letterSpacing: 1.4, marginTop: -2 },
  quickRow: { flexDirection: 'row', gap: 7, marginBottom: 18 },
  quickChip: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: SYSTEM_RADIUS.pill },
  quickText: { fontSize: 12, fontFamily: FONTS.monoBold },
  fieldLabel: { fontSize: 9.5, fontFamily: FONTS.monoBold, letterSpacing: 1.1, marginBottom: 8 },
  qualityRow: { flexDirection: 'row', gap: 6, marginBottom: 14 },
  qualityChip: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: SYSTEM_RADIUS.md, borderWidth: 1, gap: 1 },
  qualityNum: { fontSize: 14, fontFamily: FONTS.monoBold },
  qualityLabel: { fontSize: 9.5, fontFamily: FONTS.medium },
  input: { borderRadius: SYSTEM_RADIUS.md, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 11, fontSize: 14, fontFamily: FONTS.regular, marginBottom: 14 },
  saveBtn: { borderRadius: SYSTEM_RADIUS.pill, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  saveBtnText: { fontSize: 14, fontFamily: FONTS.semibold, color: '#FFFFFF' },
});
