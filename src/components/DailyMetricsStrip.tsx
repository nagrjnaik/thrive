import { Footprints, Pencil, Plus, RefreshCw } from 'lucide-react-native';
import React, { memo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useConfirm } from '@/components/ConfirmDialog';
import { GlassCard } from '@/components/glass/GlassPrimitives';
import { sanitizeDecimalInput, useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { triggerHaptic } from '@/services/haptics';
import {
  estimateCaloriesFromSteps,
  openHealthConnectSettingsScreen,
  syncHealthConnectToday,
} from '@/services/healthSync';
import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';

/**
 * Daily Steps & Body Weight Card (now placed cleanly inside Train tab — water selector removed).
 */
export const DailyMetricsStrip = memo(function DailyMetricsStrip({
  dateKey,
}: {
  dateKey: string;
}) {
  const { theme, healthData, sleepData, updateHealthDay, logSleep } = useSystemStore();
  const { confirm, notify } = useConfirm();
  const keyboardHeight = useKeyboardHeight();

  const day = healthData.days[dateKey] ?? {
    dateKey,
    steps: 0,
    activeCalories: 0,
    waterGlasses: 0,
    source: 'manual' as const,
    updatedAt: '',
  };

  const [editVisible, setEditVisible] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [stepsInput, setStepsInput] = useState(String(day.steps || ''));
  const [weightInput, setWeightInput] = useState(day.weightKg ? String(day.weightKg) : '');

  const stepPct = Math.min(1, healthData.stepGoal > 0 ? day.steps / healthData.stepGoal : 0);

  const handleHealthSync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const result = await syncHealthConnectToday(dateKey);
      if (!result.ok) {
        if (result.reason === 'permission_denied' || result.reason === 'unavailable') {
          confirm({
            title: 'Health Connect',
            message: result.message,
            confirmText: result.reason === 'permission_denied' ? 'Open settings' : 'OK',
            cancelText: 'Close',
            onConfirm: () => {
              if (result.reason === 'permission_denied') {
                openHealthConnectSettingsScreen();
              }
            },
          });
        } else {
          notify('Health Connect', result.message);
        }
        return;
      }

      const { snapshot, syncedFields } = result;
      updateHealthDay(
        {
          steps: snapshot.steps > 0 ? snapshot.steps : day.steps,
          activeCalories:
            snapshot.activeCalories > 0
              ? snapshot.activeCalories
              : estimateCaloriesFromSteps(snapshot.steps > 0 ? snapshot.steps : day.steps),
          weightKg: snapshot.weightKg ?? day.weightKg,
          heartRateAvg: snapshot.heartRateAvg ?? day.heartRateAvg,
          source: 'health_connect',
        },
        dateKey,
      );

      const hasSleepLogToday = sleepData.logs.some((l) => l.dateKey === dateKey);
      if (snapshot.sleepHours && !hasSleepLogToday) {
        logSleep({
          durationHours: snapshot.sleepHours,
          quality: 4,
          note: 'Synced from Health Connect',
          dateKey,
        });
      }

      notify(
        'Synced',
        syncedFields.length > 0
          ? `Updated ${syncedFields.join(', ')} from Health Connect.`
          : 'Connected, but no new data found for today yet.',
      );
    } finally {
      setSyncing(false);
    }
  };

  const openEditor = () => {
    setStepsInput(day.steps > 0 ? String(day.steps) : '');
    setWeightInput(day.weightKg ? String(day.weightKg) : '');
    setEditVisible(true);
  };

  const addQuickSteps = (delta: number) => {
    const nextSteps = Math.max(0, day.steps + delta);
    updateHealthDay(
      {
        steps: nextSteps,
        activeCalories: estimateCaloriesFromSteps(nextSteps),
        source: 'manual',
      },
      dateKey,
    );
  };

  const saveEditor = () => {
    const parsedSteps = Math.max(0, Math.round(Number(stepsInput.replace(/[^0-9]/g, '')) || 0));
    const parsedWeight = Number(weightInput.replace(/[^0-9.]/g, ''));
    updateHealthDay(
      {
        steps: parsedSteps,
        activeCalories: estimateCaloriesFromSteps(parsedSteps),
        weightKg: Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : undefined,
        source: 'manual',
      },
      dateKey,
    );
    setEditVisible(false);
  };

  return (
    <GlassCard style={styles.card} contentStyle={styles.cardInner}>
      <View style={styles.topRow}>
        <View style={styles.leftRow}>
          <View style={[styles.iconCircle, { backgroundColor: theme.emeraldSoft }]}>
            <Footprints size={16} color={theme.emerald} />
          </View>
          <View>
            <Text style={[styles.title, { color: theme.textSecondary }]}>
              Daily steps
            </Text>
            <Text style={[styles.value, { color: theme.textPrimary }]}>
              {day.steps.toLocaleString()}
              <Text style={[styles.target, { color: theme.textMuted }]}>
                {' / '}
                {healthData.stepGoal.toLocaleString()}
              </Text>
            </Text>
          </View>
        </View>

        <View style={styles.rightBtns}>
          <Pressable
            onPress={handleHealthSync}
            disabled={syncing}
            style={({ pressed }) => [
              styles.syncBtn,
              { backgroundColor: theme.cyanSoft },
              pressed && { opacity: 0.78 },
            ]}
            accessibilityLabel="Sync from Health Connect"
            hitSlop={6}
          >
            {syncing ? (
              <ActivityIndicator size="small" color={theme.cyan} />
            ) : (
              <RefreshCw size={12.5} color={theme.cyan} strokeWidth={2.3} />
            )}
          </Pressable>
          <Pressable
            onPress={() => addQuickSteps(1000)}
            style={({ pressed }) => [
              styles.quickPill,
              { backgroundColor: theme.emeraldSoft },
              pressed && { opacity: 0.78 },
            ]}
          >
            <Plus size={11} color={theme.emerald} strokeWidth={2.5} />
            <Text style={[styles.quickTxt, { color: theme.emerald }]}>1k</Text>
          </Pressable>
          <Pressable
            onPress={openEditor}
            style={({ pressed }) => [
              styles.editBtn,
              { backgroundColor: theme.bgElevated },
              pressed && { opacity: 0.78 },
            ]}
            hitSlop={6}
          >
            <Pencil size={13} color={theme.textSecondary} />
          </Pressable>
        </View>
      </View>

      <View style={[styles.barTrack, { backgroundColor: theme.bgElevated }]}>
        <View
          style={[
            styles.barFill,
            { width: `${Math.round(stepPct * 100)}%`, backgroundColor: theme.emerald },
          ]}
        />
      </View>

      <View style={styles.footerRow}>
        <Text style={[styles.metaTxt, { color: theme.textMuted }]}>
          {Math.round(stepPct * 100)}% · ~{day.activeCalories > 0 ? day.activeCalories : estimateCaloriesFromSteps(day.steps)} kcal
          {day.source === 'health_connect' ? ' · Health Connect' : ''}
        </Text>
        {day.weightKg ? (
          <Text style={[styles.metaTxt, { color: theme.textSecondary, fontFamily: FONTS.bold }]}>
            {day.weightKg} kg
          </Text>
        ) : null}
      </View>

      {/* Edit Modal */}
      <Modal visible={editVisible} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setEditVisible(false)}>
        <Pressable style={[styles.backdrop, { backgroundColor: theme.overlay, paddingBottom: keyboardHeight }]} onPress={() => setEditVisible(false)}>
          <Pressable style={[styles.modalCard, { backgroundColor: theme.glassFillStrong, borderColor: theme.glassBorder, elevation: 18 }]}>
            <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
              Update steps & weight
            </Text>
            <Text style={[styles.modalSub, { color: theme.textMuted }]}>
              Log your steps manually or tap sync above to pull from Health Connect.
            </Text>

            <Text style={[styles.fieldLbl, { color: theme.textSecondary }]}>Steps</Text>
            <TextInput
              value={stepsInput}
              onChangeText={(t) => setStepsInput(t.replace(/[^0-9]/g, ''))}
              placeholder="e.g., 8000"
              placeholderTextColor={theme.textMuted}
              keyboardType="number-pad"
              returnKeyType="done"
              onSubmitEditing={saveEditor}
              style={[
                styles.input,
                { backgroundColor: theme.glassFillInset, borderColor: theme.border, color: theme.textPrimary },
              ]}
            />
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
              {[500, 1000, 2500].map((inc) => (
                <Pressable
                  key={inc}
                  onPress={() => {
                    triggerHaptic('tick');
                    const base = Math.max(0, Number(stepsInput) || 0);
                    setStepsInput(String(base + inc));
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: 7,
                    borderRadius: SYSTEM_RADIUS.pill,
                    backgroundColor: theme.cyanSoft,
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: 11, fontFamily: FONTS.monoBold, color: theme.cyan }}>
                    +{inc.toLocaleString()}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.fieldLbl, { color: theme.textSecondary }]}>Body weight (kg, optional)</Text>
            <TextInput
              value={weightInput}
              onChangeText={(t) => setWeightInput(sanitizeDecimalInput(t))}
              placeholder="e.g., 72.5"
              placeholderTextColor={theme.textMuted}
              keyboardType="decimal-pad"
              returnKeyType="done"
              onSubmitEditing={saveEditor}
              style={[
                styles.input,
                { backgroundColor: theme.glassFillInset, borderColor: theme.border, color: theme.textPrimary },
              ]}
            />

            <Pressable onPress={saveEditor} style={[styles.saveBtn, { backgroundColor: theme.cyan }]}>
              <Text style={[styles.saveText, { color: '#FFFFFF' }]}>Save</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </GlassCard>
  );
});

const styles = StyleSheet.create({
  card: {
    marginTop: 12,
    marginBottom: 4,
  },
  cardInner: {
    padding: 15,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 11,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 11.5,
    fontFamily: FONTS.bold,
  },
  value: {
    fontSize: 17.5,
    fontFamily: FONTS.extrabold,
    letterSpacing: -0.3,
  },
  target: {
    fontSize: 12.5,
    fontFamily: FONTS.medium,
  },
  rightBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: SYSTEM_RADIUS.pill,
  },
  quickTxt: {
    fontSize: 12,
    fontFamily: FONTS.extrabold,
  },
  editBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  barTrack: {
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaTxt: {
    fontSize: 11.5,
    fontFamily: FONTS.medium,
  },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  modalCard: { width: '100%', maxWidth: 340, borderRadius: 26, borderWidth: 1, padding: 22 },
  modalTitle: { fontSize: 18.5, fontFamily: FONTS.extrabold, marginBottom: 4 },
  modalSub: { fontSize: 12.5, fontFamily: FONTS.regular, lineHeight: 18, marginBottom: 14 },
  fieldLbl: { fontSize: 12, fontFamily: FONTS.bold, marginBottom: 6 },
  input: {
    borderRadius: SYSTEM_RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 15,
    fontFamily: FONTS.bold,
    marginBottom: 13,
  },
  saveBtn: { borderRadius: SYSTEM_RADIUS.pill, paddingVertical: 13, alignItems: 'center' },
  saveText: { fontSize: 14, fontFamily: FONTS.extrabold },
});
