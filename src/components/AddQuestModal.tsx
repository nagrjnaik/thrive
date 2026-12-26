import { BlurView } from 'expo-blur';
import {
  CheckSquare,
  Hash,
  ShieldAlert,
  Sparkles,
  Timer,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { triggerHaptic } from '@/services/haptics';
import { useSystemStore } from '@/store/useSystemStore';
import { LIFE_PILLARS } from '@/theme/habitHelpers';
import { STAT_KEYS, STAT_META, SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';
import type {
  CreateQuestInput,
  Quest,
  QuestKind,
  QuestTrackingMode,
  StatKey,
} from '@/types/system';

const XP_OPTIONS = [10, 15, 20, 25, 35, 50];
const PENALTY_OPTIONS = [10, 15, 25, 30];
const TIMER_PRESETS = [5, 10, 15, 20, 30, 45, 60];

interface AddQuestModalProps {
  visible: boolean;
  defaultKind: QuestKind;
  editingQuest?: Quest | null;
  onClose: () => void;
  onSubmit: (input: CreateQuestInput, editingQuestId?: string) => void;
}

export function AddQuestModal({
  visible,
  defaultKind,
  editingQuest = null,
  onClose,
  onSubmit,
}: AddQuestModalProps) {
  const { theme } = useSystemStore();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState<QuestKind>(defaultKind);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [stat, setStat] = useState<StatKey>('DIS');
  const [xpReward, setXpReward] = useState<number>(25);
  const [penaltyXp, setPenaltyXp] = useState<number>(15);
  const [trackingMode, setTrackingMode] = useState<QuestTrackingMode>('check');
  const [targetMinutes, setTargetMinutes] = useState<string>('30');
  const [targetCount, setTargetCount] = useState<string>('8');
  const [unitLabel, setUnitLabel] = useState<string>('');
  const [cue, setCue] = useState<string>('');
  const [tinyVersion, setTinyVersion] = useState<string>('');

  const isEditing = !!editingQuest;

  useEffect(() => {
    if (visible) {
      if (editingQuest) {
        setKind(editingQuest.kind);
        setTitle(editingQuest.title);
        setDescription(editingQuest.description ?? '');
        setStat(editingQuest.stat);
        setXpReward(editingQuest.xpReward);
        setPenaltyXp(editingQuest.penaltyXp || 15);
        setTrackingMode(editingQuest.trackingMode ?? 'check');
        setTargetMinutes(String(editingQuest.targetMinutes ?? 30));
        setTargetCount(String(editingQuest.targetCount ?? 8));
        setUnitLabel(editingQuest.unitLabel ?? '');
        setCue(editingQuest.cue ?? '');
        setTinyVersion(editingQuest.tinyVersion ?? '');
      } else {
        setKind(defaultKind);
        setTitle('');
        setDescription('');
        setStat(defaultKind === 'habit' ? 'STR' : 'DIS');
        setXpReward(25);
        setPenaltyXp(15);
        setTrackingMode('check');
        setTargetMinutes('30');
        setTargetCount('8');
        setUnitLabel('');
        setCue('');
        setTinyVersion('');
      }
    }
  }, [defaultKind, editingQuest, visible]);

  const canSubmit = title.trim().length > 0;

  const handleSave = () => {
    if (!canSubmit) return;
    const mins = Math.max(1, Math.min(240, Math.round(Number(targetMinutes) || 30)));
    const count = Math.max(1, Math.min(999, Math.round(Number(targetCount) || 8)));

    onSubmit(
      {
        title: title.trim(),
        description: description.trim() || undefined,
        kind,
        stat,
        xpReward,
        penaltyXp: kind === 'anti_habit' ? penaltyXp : 0,
        trackingMode: kind === 'habit' ? trackingMode : 'check',
        targetMinutes: kind === 'habit' && trackingMode === 'timer' ? mins : undefined,
        targetCount: kind === 'habit' && trackingMode === 'counter' ? count : undefined,
        unitLabel:
          kind === 'habit' && trackingMode === 'counter'
            ? unitLabel.trim() || undefined
            : undefined,
        cue: cue.trim() || undefined,
        tinyVersion: kind === 'habit' ? (tinyVersion.trim() || undefined) : undefined,
      },
      editingQuest?.id,
    );
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={[styles.backdrop, { backgroundColor: theme.overlay }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.dismissArea} onPress={onClose} />

        <View style={[styles.sheet, { backgroundColor: theme.glassFillStrong, borderColor: theme.border, elevation: 16, paddingBottom: Math.max(22, insets.bottom + 14) }]}>
          {Platform.OS === 'ios' ? (
            <BlurView intensity={60} tint={theme.glassBlurTint} style={StyleSheet.absoluteFill} />
          ) : null}
          <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />

          <View style={styles.headerRow}>
            <Text style={[styles.sheetTitle, { color: theme.textPrimary }]}>
              {isEditing ? (kind === 'habit' ? 'Edit habit' : 'Edit restraint') : kind === 'habit' ? 'New daily habit' : 'New restraint'}
            </Text>
            <Pressable onPress={onClose} style={[styles.closeBtn, { backgroundColor: theme.cardElevated }]} hitSlop={8}>
              <X size={18} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContent}>
            <View style={[styles.segmentWrap, { backgroundColor: theme.bgElevated }]}>
              <Pressable onPress={() => setKind('habit')} style={[styles.segmentBtn, kind === 'habit' && { backgroundColor: theme.cyanSoft }]}>
                <Sparkles size={14} color={kind === 'habit' ? theme.cyan : theme.textMuted} />
                <Text style={[styles.segmentText, { color: kind === 'habit' ? theme.cyan : theme.textMuted }]}>Daily habit</Text>
              </Pressable>

              <Pressable onPress={() => setKind('anti_habit')} style={[styles.segmentBtn, kind === 'anti_habit' && { backgroundColor: theme.violetSoft }]}>
                <ShieldAlert size={14} color={kind === 'anti_habit' ? theme.violet : theme.textMuted} />
                <Text style={[styles.segmentText, { color: kind === 'anti_habit' ? theme.violet : theme.textMuted }]}>Avoid</Text>
              </Pressable>
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Title</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={kind === 'habit' ? 'e.g., 30m Walk, Read 20 pages' : 'e.g., No late-night scrolling'}
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { backgroundColor: theme.bgElevated, borderColor: theme.border, color: theme.textPrimary }]}
              maxLength={60}
            />

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Note (optional)</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder={kind === 'habit' ? 'Short reminder' : 'Why this matters to you'}
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { backgroundColor: theme.bgElevated, borderColor: theme.border, color: theme.textPrimary }]}
              maxLength={100}
            />

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              {kind === 'habit' ? 'Cue / trigger (optional)' : 'Common trigger (optional)'}
            </Text>
            <TextInput
              value={cue}
              onChangeText={setCue}
              placeholder={kind === 'habit' ? 'After morning coffee, at 7 AM…' : 'Late at night, stressed after work…'}
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { backgroundColor: theme.bgElevated, borderColor: theme.border, color: theme.textPrimary }]}
              maxLength={80}
            />

            {kind === 'habit' ? (
              <>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  2-minute tiny version (optional)
                </Text>
                <TextInput
                  value={tinyVersion}
                  onChangeText={setTinyVersion}
                  placeholder="e.g., Read 2 pages, walk 2 min"
                  placeholderTextColor={theme.textMuted}
                  style={[styles.input, { backgroundColor: theme.bgElevated, borderColor: theme.border, color: theme.textPrimary }]}
                  maxLength={50}
                />
              </>
            ) : null}

            {/* Optional Tracking Mode: Check | Timer | Counter */}
            {kind === 'habit' ? (
              <>
                <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                  Tracking style
                </Text>
                <View style={[styles.modeRow, { backgroundColor: theme.bgElevated }]}>
                  {(
                    [
                      { key: 'check', label: 'Check', icon: CheckSquare },
                      { key: 'timer', label: 'Timer', icon: Timer },
                      { key: 'counter', label: 'Counter', icon: Hash },
                    ] as const
                  ).map((m) => {
                    const Icon = m.icon;
                    const active = trackingMode === m.key;
                    return (
                      <Pressable
                        key={m.key}
                        onPress={() => setTrackingMode(m.key)}
                        style={[
                          styles.modeBtn,
                          active && { backgroundColor: theme.cyanSoft },
                        ]}
                      >
                        <Icon size={13} color={active ? theme.cyan : theme.textMuted} />
                        <Text
                          style={[
                            styles.modeText,
                            { color: active ? theme.cyan : theme.textMuted },
                          ]}
                        >
                          {m.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {trackingMode === 'timer' ? (
                  <View style={[styles.subBox, { backgroundColor: theme.bgElevated }]}>
                    <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
                      Countdown duration (minutes)
                    </Text>
                    <View style={styles.chipRowTight}>
                      {TIMER_PRESETS.map((m) => {
                        const active = Number(targetMinutes) === m;
                        return (
                          <Pressable
                            key={m}
                            onPress={() => setTargetMinutes(String(m))}
                            style={[
                              styles.presetChip,
                              { backgroundColor: active ? theme.cyan : theme.card },
                            ]}
                          >
                            <Text
                              style={[
                                styles.presetTxt,
                                { color: active ? theme.onPrimary : theme.textSecondary },
                              ]}
                            >
                              {m}m
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    <TextInput
                      value={targetMinutes}
                      onChangeText={(t) => setTargetMinutes(t.replace(/[^0-9]/g, ''))}
                      placeholder="Custom minutes"
                      placeholderTextColor={theme.textMuted}
                      keyboardType="number-pad"
                      style={[
                        styles.subInput,
                        { backgroundColor: theme.card, borderColor: theme.border, color: theme.textPrimary },
                      ]}
                      maxLength={3}
                    />
                  </View>
                ) : null}

                {trackingMode === 'counter' ? (
                  <View style={[styles.subBox, { backgroundColor: theme.bgElevated }]}>
                    <View style={styles.twoCol}>
                      <View style={{ width: 96 }}>
                        <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
                          Target
                        </Text>
                        <TextInput
                          value={targetCount}
                          onChangeText={(t) => setTargetCount(t.replace(/[^0-9]/g, ''))}
                          placeholder="8"
                          placeholderTextColor={theme.textMuted}
                          keyboardType="number-pad"
                          style={[
                            styles.subInput,
                            { backgroundColor: theme.card, borderColor: theme.border, color: theme.textPrimary },
                          ]}
                          maxLength={3}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.subLabel, { color: theme.textSecondary }]}>
                          Unit (optional)
                        </Text>
                        <TextInput
                          value={unitLabel}
                          onChangeText={setUnitLabel}
                          placeholder="glasses, pages, reps"
                          placeholderTextColor={theme.textMuted}
                          style={[
                            styles.subInput,
                            { backgroundColor: theme.card, borderColor: theme.border, color: theme.textPrimary },
                          ]}
                          maxLength={16}
                        />
                      </View>
                    </View>
                  </View>
                ) : null}
              </>
            ) : null}

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Life area</Text>
            <View style={styles.statRow}>
              {STAT_KEYS.map((key) => {
                const meta = STAT_META[key];
                const selected = stat === key;
                return (
                  <Pressable
                    key={key}
                    onPress={() => setStat(key)}
                    style={[
                      styles.statChip,
                      { backgroundColor: selected ? meta.bg : theme.bgElevated, borderColor: selected ? meta.border : 'transparent' },
                    ]}
                  >
                    <Text style={[styles.statChipKey, { color: selected ? meta.color : theme.textSecondary }]}>
                      {LIFE_PILLARS[key].shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <Pressable
            onPress={handleSave}
            disabled={!canSubmit}
            style={[styles.submitBtn, { backgroundColor: theme.cyan, opacity: canSubmit ? 1 : 0.38 }]}
          >
            <Text style={[styles.submitText, { color: '#FFFFFF' }]}>
              {isEditing ? 'Save changes' : kind === 'habit' ? 'Add habit' : 'Add restraint'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  dismissArea: { flex: 1 },
  sheet: { borderTopLeftRadius: 32, borderTopRightRadius: 32, borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 10, maxHeight: '90%', overflow: 'hidden' },
  handle: { width: 36, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  sheetTitle: { fontSize: 19, fontFamily: FONTS.bold },
  closeBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { paddingBottom: 14 },
  segmentWrap: { flexDirection: 'row', borderRadius: SYSTEM_RADIUS.md, padding: 4, gap: 4, marginBottom: 14 },
  segmentBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: SYSTEM_RADIUS.sm },
  segmentText: { fontSize: 13, fontFamily: FONTS.bold },
  fieldLabel: { fontSize: 12, fontFamily: FONTS.semibold, marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: SYSTEM_RADIUS.md, paddingHorizontal: 13, paddingVertical: 10, fontSize: 14.5, fontFamily: FONTS.medium, marginBottom: 13 },
  modeRow: { flexDirection: 'row', borderRadius: SYSTEM_RADIUS.md, padding: 4, gap: 4, marginBottom: 10 },
  modeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 9, borderRadius: SYSTEM_RADIUS.sm },
  modeText: { fontSize: 12.5, fontFamily: FONTS.bold },
  subBox: { borderRadius: SYSTEM_RADIUS.md, padding: 12, marginBottom: 13 },
  subLabel: { fontSize: 11.5, fontFamily: FONTS.semibold, marginBottom: 7 },
  chipRowTight: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 9 },
  presetChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  presetTxt: { fontSize: 12, fontFamily: FONTS.bold },
  subInput: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 11, paddingVertical: 8, fontSize: 14, fontFamily: FONTS.semibold },
  twoCol: { flexDirection: 'row', gap: 10 },
  statRow: { flexDirection: 'row', gap: 6, marginBottom: 14 },
  statChip: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: SYSTEM_RADIUS.sm, borderWidth: 1 },
  statChipKey: { fontSize: 11.5, fontFamily: FONTS.bold },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 14 },
  xpChip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: SYSTEM_RADIUS.sm, borderWidth: 1 },
  xpChipText: { fontSize: 13, fontFamily: FONTS.bold },
  submitBtn: { marginTop: 6, borderRadius: SYSTEM_RADIUS.pill, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  submitText: { fontSize: 14.5, fontFamily: FONTS.bold },
});
