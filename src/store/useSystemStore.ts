import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import {
  setHapticsEnabledGlobal,
  triggerHaptic,
} from '@/services/haptics';
import {
  playSoundEffect,
  preloadSoundEffects,
  setSoundsEnabledGlobal,
} from '@/services/soundEffects';
import {
  computeWeeklyQuota,
  getActiveDateSet,
} from '@/theme/habitHelpers';
import {
  getLevelProgress,
  getLocalDateKey,
  getPalette,
  shiftDateKey,
  type ThemePalette,
} from '@/theme/systemTheme';
import {
  countCompletedSets,
  normalizeExerciseKey,
} from '@/theme/workoutTemplates';
import type {
  ActionFeedback,
  CloudSyncMeta,
  CreateQuestInput,
  CreateTodoInput,
  DailyLog,
  DailyRitualEntry,
  ExpenseCategory,
  ExpenseEntry,
  ExpenseExtensionData,
  ExpenseKind,
  HealthExtensionData,
  HealthMetricsDay,
  LevelProgress,
  LevelUpEvent,
  MoodKey,
  MuscleGroup,
  PaymentMethod,
  PlayerState,
  Quest,
  QuestLogEntry,
  QuestStatus,
  RecurringBillTemplate,
  RitualsExtensionData,
  SavingsGoal,
  SetType,
  SettingsExtensionData,
  SleepExtensionData,
  SleepLog,
  SleepQuality,
  StatKey,
  StudyCategory,
  StudyExtensionData,
  StudySession,
  ThemeAccent,
  ThemeMode,
  TodoItem,
  TodoPriority,
  UpdateQuestInput,
  WorkoutExercise,
  WorkoutExtensionData,
  WorkoutSession,
  WorkoutSet,
  WorkoutTemplate,
} from '@/types/system';

const PRIORITY_XP: Record<TodoPriority, number> = {
  low: 15,
  medium: 25,
  high: 40,
};

function readTodos(state: PlayerState): TodoItem[] {
  const raw = state.extensions?.todos;
  return Array.isArray(raw) ? (raw as TodoItem[]) : [];
}

function readHealthData(state: PlayerState): HealthExtensionData {
  const raw = state.extensions?.health as Partial<HealthExtensionData> | undefined;
  return {
    days: raw?.days && typeof raw.days === 'object' ? raw.days : {},
    stepGoal: typeof raw?.stepGoal === 'number' && raw.stepGoal >= 1000 ? raw.stepGoal : 8000,
    waterGoal: typeof raw?.waterGoal === 'number' && raw.waterGoal >= 1 ? raw.waterGoal : 8,
    connected: Boolean(raw?.connected),
  };
}

function readRitualsData(state: PlayerState): RitualsExtensionData {
  const raw = state.extensions?.rituals as Partial<RitualsExtensionData> | undefined;
  return {
    days: raw?.days && typeof raw.days === 'object' ? raw.days : {},
    urgesSurfed:
      typeof raw?.urgesSurfed === 'number' && raw.urgesSurfed >= 0
        ? Math.floor(raw.urgesSurfed)
        : 0,
    graceShieldsCap:
      typeof raw?.graceShieldsCap === 'number' && raw.graceShieldsCap >= 1
        ? raw.graceShieldsCap
        : 3,
    highestStreakWeeks:
      typeof raw?.highestStreakWeeks === 'number' && raw.highestStreakWeeks >= 0
        ? Math.floor(raw.highestStreakWeeks)
        : 0,
  };
}

function createEmptyHealthDay(dateKey: string): HealthMetricsDay {
  return {
    dateKey,
    steps: 0,
    activeCalories: 0,
    waterGlasses: 0,
    source: 'manual',
    updatedAt: new Date().toISOString(),
  };
}

const DEFAULT_WORKOUT_DATA: WorkoutExtensionData = {
  sessions: [],
  personalRecords: {},
  weightUnit: 'kg',
};

function readWorkoutData(state: PlayerState): WorkoutExtensionData {
  const raw = state.extensions?.workout as Partial<WorkoutExtensionData> | undefined;
  return {
    sessions: Array.isArray(raw?.sessions) ? raw.sessions : [],
    savedTemplates: Array.isArray(raw?.savedTemplates) ? raw.savedTemplates : [],
    personalRecords:
      raw?.personalRecords && typeof raw.personalRecords === 'object'
        ? raw.personalRecords
        : {},
    weightUnit: raw?.weightUnit === 'lb' ? 'lb' : 'kg',
    defaultRestSeconds:
      typeof raw?.defaultRestSeconds === 'number' && raw.defaultRestSeconds >= 15
        ? raw.defaultRestSeconds
        : 90,
  };
}

function readStudyData(state: PlayerState): StudyExtensionData {
  const raw = state.extensions?.study as Partial<StudyExtensionData> | undefined;
  return {
    sessions: Array.isArray(raw?.sessions) ? raw.sessions : [],
    dailyGoalMinutes:
      typeof raw?.dailyGoalMinutes === 'number' && raw.dailyGoalMinutes >= 15
        ? raw.dailyGoalMinutes
        : 90,
  };
}

function readSleepData(state: PlayerState): SleepExtensionData {
  const raw = state.extensions?.sleep as Partial<SleepExtensionData> | undefined;
  return {
    logs: Array.isArray(raw?.logs) ? raw.logs : [],
    targetHours:
      typeof raw?.targetHours === 'number' && raw.targetHours >= 4
        ? raw.targetHours
        : 8,
  };
}

const CURRENCY_CYCLE = ['₹', '$', '€', '£'];

function readExpenseData(state: PlayerState): ExpenseExtensionData {
  const raw = state.extensions?.expenses as Partial<ExpenseExtensionData> | undefined;
  return {
    ...raw,
    entries: Array.isArray(raw?.entries) ? raw.entries : [],
    dailyBudget:
      typeof raw?.dailyBudget === 'number' && raw.dailyBudget >= 1
        ? raw.dailyBudget
        : 1000,
    weeklyBudget:
      typeof raw?.weeklyBudget === 'number' && raw.weeklyBudget >= 1
        ? raw.weeklyBudget
        : 2000,
    monthlyIncome:
      typeof raw?.monthlyIncome === 'number' && raw.monthlyIncome >= 0
        ? raw.monthlyIncome
        : 0,
    monthlyIncomeByMonth:
      raw?.monthlyIncomeByMonth && typeof raw.monthlyIncomeByMonth === 'object'
        ? raw.monthlyIncomeByMonth
        : {},
    dismissedIncomeReminderMonth:
      typeof raw?.dismissedIncomeReminderMonth === 'string'
        ? raw.dismissedIncomeReminderMonth
        : undefined,
    recurringBills: Array.isArray(raw?.recurringBills) ? raw.recurringBills : [],
    rolloverWeeklyBudget: Boolean(raw?.rolloverWeeklyBudget),
    savingsGoals: Array.isArray(raw?.savingsGoals) ? raw.savingsGoals : [],
    currencySymbol:
      typeof raw?.currencySymbol === 'string' && raw.currencySymbol.trim()
        ? raw.currencySymbol
        : '₹',
    weekStartsOn: raw?.weekStartsOn === 'sunday' ? 'sunday' : 'monday',
  };
}

function readSettingsData(state: PlayerState): SettingsExtensionData {
  const raw = state.extensions?.settings as Partial<SettingsExtensionData> | undefined;
  const validAccents: ThemeAccent[] = ['blue', 'tangerine', 'sage', 'lavender', 'coral'];
  const accentColor: ThemeAccent =
    raw?.accentColor && validAccents.includes(raw.accentColor)
      ? raw.accentColor
      : 'blue';
  const weeklyQuotaDays =
    typeof raw?.weeklyQuotaDays === 'number' && raw.weeklyQuotaDays >= 1 && raw.weeklyQuotaDays <= 7
      ? Math.round(raw.weeklyQuotaDays)
      : 5;
  return {
    ...raw,
    themeMode: raw?.themeMode === 'dark' ? 'dark' : 'light',
    accentColor,
    oledBlack: Boolean(raw?.oledBlack),
    weeklyQuotaDays,
    hapticsEnabled: raw?.hapticsEnabled !== false,
    soundsEnabled: raw?.soundsEnabled !== false,
    cloudSync:
      raw?.cloudSync && typeof raw.cloudSync === 'object'
        ? raw.cloudSync
        : undefined,
  };
}

function computeSleepXp(durationHours: number, quality: SleepQuality): number {
  const durationBonus =
    durationHours >= 7 && durationHours <= 9.5
      ? 20
      : durationHours >= 6
        ? 10
        : 0;
  return Math.min(60, Math.max(10, 15 + durationBonus + quality * 3));
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const STORAGE_KEY = '@solo_tracker:system_state_v1';
const SCHEMA_VERSION = 1;
const DEFAULT_PENALTY_XP = 15;

function createEmptyDailyLog(dateKey: string): DailyLog {
  return {
    dateKey,
    quests: {},
    xpEarned: 0,
    xpPenalty: 0,
    completedCount: 0,
    avoidedCount: 0,
    slippedCount: 0,
  };
}

function createStarterQuests(todayKey: string): Quest[] {
  return [
    {
      id: 'starter-habit-workout',
      title: '30m Strength or Walk',
      description: 'Move your body deliberately before the day gets noisy.',
      kind: 'habit',
      stat: 'STR',
      xpReward: 30,
      penaltyXp: 0,
      createdAt: todayKey,
      trackingMode: 'timer',
      targetMinutes: 30,
    },
    {
      id: 'starter-habit-deepwork',
      title: '45m Deep Focus Block',
      description: 'Phone away, single priority, real cognitive output.',
      kind: 'habit',
      stat: 'INT',
      xpReward: 35,
      penaltyXp: 0,
      createdAt: todayKey,
      trackingMode: 'timer',
      targetMinutes: 45,
    },
    {
      id: 'starter-habit-hydration',
      title: 'Hydrate & Clean Meals',
      description: 'Hit your water goal and fuel with real food.',
      kind: 'habit',
      stat: 'VIT',
      xpReward: 20,
      penaltyXp: 0,
      createdAt: todayKey,
      trackingMode: 'counter',
      targetCount: 8,
      unitLabel: 'glasses',
    },
    {
      id: 'starter-habit-plan',
      title: 'Night-Before Shutdown',
      description: 'Review wins and lock tomorrow’s top 3 priorities.',
      kind: 'habit',
      stat: 'DIS',
      xpReward: 20,
      penaltyXp: 0,
      createdAt: todayKey,
    },
    {
      id: 'starter-habit-finance',
      title: 'Track Every Expense',
      description: 'Zero blind spending — log every purchase today.',
      kind: 'habit',
      stat: 'FIN',
      xpReward: 25,
      penaltyXp: 0,
      createdAt: todayKey,
    },
    {
      id: 'starter-anti-doomscroll',
      title: 'No Morning Doomscroll',
      description: 'Avoid feeds & short-form video during your first hour awake.',
      kind: 'anti_habit',
      stat: 'DIS',
      xpReward: 25,
      penaltyXp: DEFAULT_PENALTY_XP,
      createdAt: todayKey,
    },
    {
      id: 'starter-anti-junkfood',
      title: 'No Junk Food or Sugar',
      description: 'Pass on ultra-processed snacks and sugary drinks.',
      kind: 'anti_habit',
      stat: 'VIT',
      xpReward: 20,
      penaltyXp: DEFAULT_PENALTY_XP,
      createdAt: todayKey,
    },
    {
      id: 'starter-anti-impulse',
      title: 'No Impulse Spending',
      description: 'Wait 24 hours before any unplanned non-essential buy.',
      kind: 'anti_habit',
      stat: 'FIN',
      xpReward: 25,
      penaltyXp: DEFAULT_PENALTY_XP,
      createdAt: todayKey,
    },
  ];
}

function createInitialState(todayKey: string): PlayerState {
  return {
    version: SCHEMA_VERSION,
    playerName: 'You',
    totalXp: 0,
    stats: {
      STR: 0,
      INT: 0,
      VIT: 0,
      DIS: 0,
      FIN: 0,
    },
    quests: createStarterQuests(todayKey),
    dailyLogs: {},
    lastActiveDate: todayKey,
    extensions: {},
  };
}

function recomputeDailyLogCounters(log: DailyLog): DailyLog {
  let xpEarned = 0;
  let xpPenalty = 0;
  let completedCount = 0;
  let avoidedCount = 0;
  let slippedCount = 0;

  for (const entry of Object.values(log.quests)) {
    if (entry.xpDelta >= 0) {
      xpEarned += entry.xpDelta;
    } else {
      xpPenalty += Math.abs(entry.xpDelta);
    }

    if (entry.status === 'completed') completedCount += 1;
    else if (entry.status === 'avoided') avoidedCount += 1;
    else if (entry.status === 'slipped') slippedCount += 1;
  }

  return {
    ...log,
    xpEarned,
    xpPenalty,
    completedCount,
    avoidedCount,
    slippedCount,
  };
}

function getStatDeltaForXp(xpDelta: number): number {
  if (xpDelta === 0) return 0;
  const magnitude = Math.max(1, Math.round(Math.abs(xpDelta) / 5));
  return xpDelta > 0 ? magnitude : -magnitude;
}

interface SystemContextValue {
  state: PlayerState;
  isHydrated: boolean;
  todayKey: string;
  levelProgress: LevelProgress;
  todayLog: DailyLog;
  habits: Quest[];
  restraints: Quest[];
  bestStreak: number;
  lastFeedback: ActionFeedback | null;
  levelUpEvent: LevelUpEvent | null;
  dismissLevelUp: () => void;
  getQuestStatus: (questId: string, dateKey?: string) => QuestStatus;
  getQuestProgress: (questId: string, dateKey?: string) => number;
  getQuestStreak: (questId: string, referenceDateKey?: string) => number;
  toggleHabitQuest: (questId: string, dateKey?: string) => void;
  completeHabitQuest: (questId: string, dateKey?: string) => void;
  incrementQuestCounter: (questId: string, delta: number, dateKey?: string) => void;
  setAntiHabitStatus: (
    questId: string,
    target: 'avoided' | 'slipped',
    dateKey?: string,
  ) => void;
  addQuest: (input: CreateQuestInput) => void;
  updateQuest: (questId: string, input: UpdateQuestInput) => void;
  deleteQuest: (questId: string) => void;
  setPlayerName: (name: string) => void;
  resetAllData: () => Promise<void>;

  // Module 2: Workout & Training Tracker
  workoutData: WorkoutExtensionData;
  activeWorkout: WorkoutSession | null;
  completedWorkouts: WorkoutSession[];
  toggleWeightUnit: () => void;
  startWorkout: (template?: WorkoutTemplate, dateKey?: string) => void;
  addExerciseToActiveWorkout: (name: string, muscleGroup: MuscleGroup) => void;
  removeExerciseFromActiveWorkout: (exerciseId: string) => void;
  addSetToExercise: (exerciseId: string) => void;
  updateSetInExercise: (
    exerciseId: string,
    setId: string,
    patch: Partial<Pick<WorkoutSet, 'weight' | 'reps' | 'setType' | 'rpe'>>,
  ) => void;
  cycleSetType: (exerciseId: string, setId: string) => void;
  setDefaultRestSeconds: (seconds: number) => void;
  toggleSetCompleted: (exerciseId: string, setId: string) => void;
  finishActiveWorkout: () => void;
  discardActiveWorkout: () => void;
  deleteWorkoutSession: (sessionId: string) => void;
  saveWorkoutTemplate: (template: Omit<WorkoutTemplate, 'id'> & { id?: string }) => void;
  deleteWorkoutTemplate: (templateId: string) => void;
  saveSessionAsTemplate: (session: WorkoutSession) => void;

  // Module 3: Study & Deep Work Focus
  studyData: StudyExtensionData;
  todayStudyMinutes: number;
  logStudySession: (input: {
    subject: string;
    category: StudyCategory;
    durationMinutes: number;
    dateKey?: string;
  }) => void;
  deleteStudySession: (sessionId: string) => void;
  setStudyDailyGoal: (minutes: number) => void;

  // Module 4: Sleep & Recovery Tracker
  sleepData: SleepExtensionData;
  logSleep: (input: {
    durationHours: number;
    quality: SleepQuality;
    note?: string;
    dateKey?: string;
  }) => void;
  deleteSleepLog: (dateKey: string) => void;
  setSleepTargetHours: (hours: number) => void;

  // Module 5: Expenses & Finance Tracker
  expenseData: ExpenseExtensionData;
  todaySpent: number;
  logExpenseEntry: (input: {
    title: string;
    amount: number;
    kind: ExpenseKind;
    category: ExpenseCategory;
    tag?: string;
    paymentMethod?: PaymentMethod;
    recurringBillId?: string;
    dateKey?: string;
  }) => void;
  updateExpenseEntry: (
    entryId: string,
    input: {
      title: string;
      amount: number;
      kind: ExpenseKind;
      category: ExpenseCategory;
      tag?: string;
      paymentMethod?: PaymentMethod;
    },
  ) => void;
  deleteExpenseEntry: (entryId: string) => void;
  toggleRolloverWeeklyBudget: () => void;
  saveSavingsGoal: (goal: { id?: string; title: string; targetAmount: number; savedAmount?: number }) => void;
  contributeToSavingsGoal: (goalId: string, delta: number) => void;
  deleteSavingsGoal: (goalId: string) => void;
  setExpenseDailyBudget: (amount: number) => void;
  setWeeklyBudget: (amount: number) => void;
  confirmMonthlyIncome: (monthKey: string, amount: number) => void;
  dismissMonthlyIncomeReminder: (monthKey: string) => void;
  saveRecurringBill: (bill: Omit<RecurringBillTemplate, 'id'> & { id?: string }) => void;
  deleteRecurringBill: (billId: string) => void;
  markRecurringBillPaid: (bill: RecurringBillTemplate, dateKey?: string) => void;
  unmarkRecurringBillPaid: (billId: string, monthKey: string) => void;
  setWeekStartsOn: (start: 'monday' | 'sunday') => void;
  cycleCurrencySymbol: () => void;

  // App Theme & Preferences
  settingsData: SettingsExtensionData;
  theme: ThemePalette;
  setThemeMode: (mode: ThemeMode) => void;
  setThemeAccent: (accent: ThemeAccent) => void;
  toggleOledBlack: () => void;
  setWeeklyQuotaDays: (days: number) => void;
  setCloudSyncMeta: (meta: CloudSyncMeta | undefined) => void;
  importBackupState: (backup: PlayerState) => Promise<void>;
  toggleHaptics: () => void;
  toggleSounds: () => void;

  // One-Off To-Do Tasks
  todos: TodoItem[];
  addTodo: (input: CreateTodoInput) => void;
  updateTodo: (todoId: string, patch: Partial<Pick<TodoItem, 'title' | 'priority' | 'dueDate' | 'stat'>>) => void;
  toggleTodo: (todoId: string, dateKey?: string) => void;
  deleteTodo: (todoId: string) => void;
  clearCompletedTodos: () => void;

  // Daily Body & Activity Tracker (Health Connect / Manual)
  healthData: HealthExtensionData;
  todayHealth: HealthMetricsDay;
  updateHealthDay: (patch: Partial<Omit<HealthMetricsDay, 'dateKey' | 'updatedAt'>>, dateKey?: string) => void;
  incrementWater: (delta: number, dateKey?: string) => void;
  setStepGoal: (steps: number) => void;
  setWaterGoal: (glasses: number) => void;

  // Behavioral Science Rituals (Mood, Intention, Reflection, Urge Surfing)
  ritualsData: RitualsExtensionData;
  saveDailyRitual: (
    patch: Partial<{ mood: MoodKey; intention: string; eveningWin: string; gratitude: string }>,
    dateKey?: string,
  ) => void;
  recordUrgeSurfed: () => void;
}

const SystemContext = createContext<SystemContextValue | null>(null);

export function SystemProvider({ children }: { children: React.ReactNode }) {
  const [todayKey, setTodayKey] = useState<string>(() => getLocalDateKey());
  const [state, setState] = useState<PlayerState>(() => createInitialState(getLocalDateKey()));
  const [isHydrated, setIsHydrated] = useState<boolean>(false);
  const [lastFeedback, setLastFeedback] = useState<ActionFeedback | null>(null);
  const [levelUpEvent, setLevelUpEvent] = useState<LevelUpEvent | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedbackIdRef = useRef<number>(1);
  const prevProgressRef = useRef<{ level: number; tier: string } | null>(null);

  const dismissLevelUp = useCallback(() => {
    setLevelUpEvent(null);
  }, []);

  const emitFeedback = useCallback(
    (label: string, tone: ActionFeedback['tone']) => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
      const next: ActionFeedback = {
        id: feedbackIdRef.current++,
        label,
        tone,
      };
      setLastFeedback(next);
      feedbackTimerRef.current = setTimeout(() => {
        setLastFeedback((prev) => (prev?.id === next.id ? null : prev));
      }, 1700);
    },
    [],
  );

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  // Hydrate persisted state from AsyncStorage
  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (!active) return;

        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PlayerState>;
          const fallback = createInitialState(getLocalDateKey());

          const hydrated: PlayerState = {
            version: typeof parsed.version === 'number' ? parsed.version : SCHEMA_VERSION,
            playerName:
              typeof parsed.playerName === 'string' &&
              parsed.playerName.trim() &&
              parsed.playerName.trim().toUpperCase() !== 'HUNTER'
                ? parsed.playerName
                : fallback.playerName,
            totalXp: typeof parsed.totalXp === 'number' ? Math.max(0, parsed.totalXp) : 0,
            stats: {
              STR: Math.max(0, parsed.stats?.STR ?? 0),
              INT: Math.max(0, parsed.stats?.INT ?? 0),
              VIT: Math.max(0, parsed.stats?.VIT ?? 0),
              DIS: Math.max(0, parsed.stats?.DIS ?? 0),
              FIN: Math.max(0, parsed.stats?.FIN ?? 0),
            },
            quests: Array.isArray(parsed.quests)
              ? parsed.quests.map((q) => {
                  if (q.trackingMode) return q;
                  if (q.id === 'starter-habit-workout') {
                    return { ...q, trackingMode: 'timer' as const, targetMinutes: 30 };
                  }
                  if (q.id === 'starter-habit-deepwork') {
                    return { ...q, trackingMode: 'timer' as const, targetMinutes: 45 };
                  }
                  if (q.id === 'starter-habit-hydration') {
                    return {
                      ...q,
                      trackingMode: 'counter' as const,
                      targetCount: 8,
                      unitLabel: 'glasses',
                    };
                  }
                  return q;
                })
              : fallback.quests,
            dailyLogs:
              parsed.dailyLogs && typeof parsed.dailyLogs === 'object'
                ? parsed.dailyLogs
                : {},
            lastActiveDate: parsed.lastActiveDate ?? getLocalDateKey(),
            extensions:
              parsed.extensions && typeof parsed.extensions === 'object'
                ? parsed.extensions
                : {},
          };
          setState(hydrated);
        }
      } catch (err) {
        console.warn('Failed to hydrate solo-tracker state:', err);
      } finally {
        if (active) setIsHydrated(true);
      }
    }

    hydrate();
    return () => {
      active = false;
    };
  }, []);

  // Keep latest state ref for immediate flush on backgrounding
  const latestStateRef = useRef<PlayerState>(state);
  latestStateRef.current = state;

  // Debounced persistence so rapid taps stay silky smooth at 120Hz
  useEffect(() => {
    if (!isHydrated) return;

    const timer = setTimeout(() => {
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(latestStateRef.current)).catch((err) => {
        console.warn('Failed to persist solo-tracker state:', err);
      });
    }, 220);

    return () => clearTimeout(timer);
  }, [state, isHydrated]);

  // Refresh local date key when app returns to foreground; flush pending writes on background
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        const freshKey = getLocalDateKey();
        setTodayKey((prev) => (prev === freshKey ? prev : freshKey));
      } else if (isHydrated) {
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(latestStateRef.current)).catch((err) => {
          console.warn('Failed to flush solo-tracker state:', err);
        });
      }
    });
    return () => subscription.remove();
  }, [isHydrated]);

  const applyQuestTransition = useCallback(
    (
      questId: string,
      nextEntryBuilder: (quest: Quest, existing?: QuestLogEntry) => QuestLogEntry | null,
      dateKey?: string,
    ) => {
      const targetDate = dateKey ?? todayKey;

      setState((prev) => {
        const quest = prev.quests.find((q) => q.id === questId && !q.archived);
        if (!quest) return prev;

        const existingLog = prev.dailyLogs[targetDate] ?? createEmptyDailyLog(targetDate);
        const existingEntry = existingLog.quests[questId];
        const nextEntry = nextEntryBuilder(quest, existingEntry);

        let nextTotalXp = prev.totalXp;
        const nextStats = { ...prev.stats };

        // Step 1: Completely reverse previous entry if present
        if (existingEntry) {
          nextTotalXp -= existingEntry.xpDelta;
          nextStats[existingEntry.stat] -= existingEntry.statDelta;
        }

        // Step 2: Apply next entry if present
        const nextQuestsMap = { ...existingLog.quests };
        if (nextEntry) {
          nextTotalXp += nextEntry.xpDelta;
          nextStats[nextEntry.stat] += nextEntry.statDelta;
          nextQuestsMap[questId] = nextEntry;
        } else {
          delete nextQuestsMap[questId];
        }

        // Clamp non-negative values defensively
        nextTotalXp = Math.max(0, nextTotalXp);
        (Object.keys(nextStats) as StatKey[]).forEach((k) => {
          nextStats[k] = Math.max(0, nextStats[k]);
        });

        const updatedLog = recomputeDailyLogCounters({
          ...existingLog,
          quests: nextQuestsMap,
        });

        return {
          ...prev,
          totalXp: nextTotalXp,
          stats: nextStats,
          lastActiveDate: targetDate,
          dailyLogs: {
            ...prev.dailyLogs,
            [targetDate]: updatedLog,
          },
        };
      });
    },
    [todayKey],
  );

  const toggleHabitQuest = useCallback(
    (questId: string, dateKey?: string) => {
      const targetDate = dateKey ?? todayKey;
      const quest = state.quests.find((q) => q.id === questId && q.kind === 'habit');
      if (!quest) return;

      const existing = state.dailyLogs[targetDate]?.quests[questId];
      const isUndoing = existing?.status === 'completed';

      applyQuestTransition(
        questId,
        (q, prevEntry) => {
          if (prevEntry?.status === 'completed') {
            return null;
          }
          const xpDelta = q.xpReward;
          return {
            questId: q.id,
            status: 'completed',
            xpDelta,
            stat: q.stat,
            statDelta: getStatDeltaForXp(xpDelta),
            updatedAt: new Date().toISOString(),
          };
        },
        targetDate,
      );

      if (isUndoing) {
        triggerHaptic('light');
        emitFeedback('Unchecked', 'neutral');
      } else {
        triggerHaptic('success');
        playSoundEffect('complete');
        emitFeedback('Habit done', 'positive');
      }
    },
    [applyQuestTransition, emitFeedback, state.dailyLogs, state.quests, todayKey],
  );

  const completeHabitQuest = useCallback(
    (questId: string, dateKey?: string) => {
      const targetDate = dateKey ?? todayKey;
      const quest = state.quests.find((q) => q.id === questId && q.kind === 'habit');
      if (!quest) return;
      const existing = state.dailyLogs[targetDate]?.quests[questId];
      if (existing?.status === 'completed') return;

      applyQuestTransition(
        questId,
        (q) => ({
          questId: q.id,
          status: 'completed',
          xpDelta: q.xpReward,
          stat: q.stat,
          statDelta: getStatDeltaForXp(q.xpReward),
          updatedAt: new Date().toISOString(),
        }),
        targetDate,
      );

      triggerHaptic('success');
      playSoundEffect('timer');
      emitFeedback('Timer done', 'positive');
    },
    [applyQuestTransition, emitFeedback, state.dailyLogs, state.quests, todayKey],
  );

  const incrementQuestCounter = useCallback(
    (questId: string, delta: number, dateKey?: string) => {
      const targetDate = dateKey ?? todayKey;
      const quest = state.quests.find((q) => q.id === questId && q.kind === 'habit');
      if (!quest || quest.trackingMode !== 'counter') return;

      const target = Math.max(1, quest.targetCount ?? 1);
      const currentLog = state.dailyLogs[targetDate];
      const prevCount = currentLog?.questProgress?.[questId] ?? 0;
      const nextCount = Math.max(0, Math.min(target * 3, prevCount + delta));
      const wasDone = currentLog?.quests[questId]?.status === 'completed';
      const nowDone = nextCount >= target;

      setState((prev) => {
        const existingLog = prev.dailyLogs[targetDate] ?? createEmptyDailyLog(targetDate);
        const existingEntry = existingLog.quests[questId];
        const nextProgress = {
          ...(existingLog.questProgress ?? {}),
          [questId]: nextCount,
        };

        let nextTotalXp = prev.totalXp;
        const nextStats = { ...prev.stats };
        const nextQuestsMap = { ...existingLog.quests };

        if (nowDone && existingEntry?.status !== 'completed') {
          if (existingEntry) {
            nextTotalXp -= existingEntry.xpDelta;
            nextStats[existingEntry.stat] -= existingEntry.statDelta;
          }
          const sd = getStatDeltaForXp(quest.xpReward);
          nextQuestsMap[questId] = {
            questId: quest.id,
            status: 'completed',
            xpDelta: quest.xpReward,
            stat: quest.stat,
            statDelta: sd,
            updatedAt: new Date().toISOString(),
          };
          nextTotalXp += quest.xpReward;
          nextStats[quest.stat] += sd;
        } else if (!nowDone && existingEntry?.status === 'completed') {
          nextTotalXp -= existingEntry.xpDelta;
          nextStats[existingEntry.stat] -= existingEntry.statDelta;
          delete nextQuestsMap[questId];
        }

        nextTotalXp = Math.max(0, nextTotalXp);
        (Object.keys(nextStats) as StatKey[]).forEach((k) => {
          nextStats[k] = Math.max(0, nextStats[k]);
        });

        const updatedLog = recomputeDailyLogCounters({
          ...existingLog,
          quests: nextQuestsMap,
          questProgress: nextProgress,
        });

        return {
          ...prev,
          totalXp: nextTotalXp,
          stats: nextStats,
          lastActiveDate: targetDate,
          dailyLogs: {
            ...prev.dailyLogs,
            [targetDate]: updatedLog,
          },
        };
      });

      if (!wasDone && nowDone) {
        triggerHaptic('success');
        playSoundEffect('complete');
        emitFeedback('Goal reached', 'positive');
      } else if (wasDone && !nowDone) {
        triggerHaptic('light');
        emitFeedback('Progress updated', 'neutral');
      } else {
        triggerHaptic('light');
      }
    },
    [emitFeedback, state.dailyLogs, state.quests, todayKey],
  );

  const setAntiHabitStatus = useCallback(
    (questId: string, target: 'avoided' | 'slipped', dateKey?: string) => {
      const targetDate = dateKey ?? todayKey;
      const quest = state.quests.find((q) => q.id === questId && q.kind === 'anti_habit');
      if (!quest) return;

      const existing = state.dailyLogs[targetDate]?.quests[questId];
      const isUndoing = existing?.status === target;
      const penalty = Math.max(1, quest.penaltyXp || DEFAULT_PENALTY_XP);

      applyQuestTransition(
        questId,
        (q, prevEntry) => {
          if (prevEntry?.status === target) {
            return null;
          }
          const xpDelta =
            target === 'avoided' ? q.xpReward : -Math.max(1, q.penaltyXp || DEFAULT_PENALTY_XP);
          return {
            questId: q.id,
            status: target,
            xpDelta,
            stat: q.stat,
            statDelta: getStatDeltaForXp(xpDelta),
            updatedAt: new Date().toISOString(),
          };
        },
        targetDate,
      );

      if (isUndoing) {
        triggerHaptic('light');
        emitFeedback('Status undone', 'neutral');
      } else if (target === 'avoided') {
        triggerHaptic('success');
        playSoundEffect('complete');
        emitFeedback('Avoided · nice control', 'positive');
      } else {
        triggerHaptic('warning');
        playSoundEffect('slip');
        emitFeedback('Slip logged', 'negative');
      }
    },
    [applyQuestTransition, emitFeedback, state.dailyLogs, state.quests, todayKey],
  );

  const addQuest = useCallback(
    (input: CreateQuestInput) => {
      const trimmedTitle = input.title.trim();
      if (!trimmedTitle) return;

      const trackingMode = input.kind === 'habit' ? (input.trackingMode ?? 'check') : 'check';
      const newQuest: Quest = {
        id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: trimmedTitle,
        description: input.description?.trim() || undefined,
        kind: input.kind,
        stat: input.stat,
        xpReward: Math.max(5, Math.min(200, Math.round(input.xpReward))),
        penaltyXp:
          input.kind === 'anti_habit'
            ? Math.max(5, Math.min(100, Math.round(input.penaltyXp ?? DEFAULT_PENALTY_XP)))
            : 0,
        createdAt: todayKey,
        trackingMode,
        targetMinutes:
          trackingMode === 'timer'
            ? Math.max(1, Math.min(240, Math.round(input.targetMinutes ?? 30)))
            : undefined,
        targetCount:
          trackingMode === 'counter'
            ? Math.max(1, Math.min(999, Math.round(input.targetCount ?? 8)))
            : undefined,
        unitLabel:
          trackingMode === 'counter' ? (input.unitLabel?.trim() || undefined) : undefined,
        cue: input.cue?.trim() || undefined,
        tinyVersion: input.tinyVersion?.trim() || undefined,
      };

      setState((prev) => ({
        ...prev,
        quests: [newQuest, ...prev.quests],
      }));

      triggerHaptic('medium');
      emitFeedback(
        input.kind === 'habit' ? 'Habit added' : 'Restraint added',
        'positive',
      );
    },
    [emitFeedback, todayKey],
  );

  const updateQuest = useCallback(
    (questId: string, input: UpdateQuestInput) => {
      const trimmedTitle = input.title.trim();
      if (!trimmedTitle) return;

      setState((prev) => ({
        ...prev,
        quests: prev.quests.map((q) => {
          if (q.id !== questId) return q;
          const trackingMode = input.kind === 'habit' ? (input.trackingMode ?? 'check') : 'check';
          return {
            ...q,
            title: trimmedTitle,
            description: input.description?.trim() || undefined,
            kind: input.kind,
            stat: input.stat,
            xpReward: Math.max(5, Math.min(200, Math.round(input.xpReward))),
            penaltyXp:
              input.kind === 'anti_habit'
                ? Math.max(5, Math.min(100, Math.round(input.penaltyXp ?? DEFAULT_PENALTY_XP)))
                : 0,
            trackingMode,
            targetMinutes:
              trackingMode === 'timer'
                ? Math.max(1, Math.min(240, Math.round(input.targetMinutes ?? 30)))
                : undefined,
            targetCount:
              trackingMode === 'counter'
                ? Math.max(1, Math.min(999, Math.round(input.targetCount ?? 8)))
                : undefined,
            unitLabel:
              trackingMode === 'counter' ? (input.unitLabel?.trim() || undefined) : undefined,
            cue: input.cue?.trim() || undefined,
            tinyVersion: input.tinyVersion?.trim() || undefined,
          };
        }),
      }));

      triggerHaptic('medium');
      emitFeedback('Updated', 'positive');
    },
    [emitFeedback],
  );

  const deleteQuest = useCallback(
    (questId: string) => {
      setState((prev) => ({
        ...prev,
        quests: prev.quests.filter((q) => q.id !== questId),
      }));
      triggerHaptic('light');
      emitFeedback('Removed', 'neutral');
    },
    [emitFeedback],
  );

  const setPlayerName = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      playerName: trimmed.slice(0, 24),
    }));
  }, []);

  const resetAllData = useCallback(async () => {
    const fresh = createInitialState(getLocalDateKey());
    setState(fresh);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore write failure on reset
    }
    emitFeedback('All data reset', 'neutral');
  }, [emitFeedback]);

  // -------------------------------------------------------------------------
  // Module 2: Workout & Training Tracker actions
  // -------------------------------------------------------------------------

  const updateWorkoutExtension = useCallback(
    (updater: (prevWorkout: WorkoutExtensionData, prevState: PlayerState) => {
      workout: WorkoutExtensionData;
      totalXp?: number;
      stats?: PlayerState['stats'];
    }) => {
      setState((prev) => {
        const currentWorkout = readWorkoutData(prev);
        const result = updater(currentWorkout, prev);
        return {
          ...prev,
          totalXp:
            typeof result.totalXp === 'number'
              ? Math.max(0, result.totalXp)
              : prev.totalXp,
          stats: result.stats ?? prev.stats,
          extensions: {
            ...(prev.extensions ?? {}),
            workout: result.workout as unknown as Record<string, unknown>,
          },
        };
      });
    },
    [],
  );

  const toggleWeightUnit = useCallback(() => {
    updateWorkoutExtension((prev) => ({
      workout: {
        ...prev,
        weightUnit: prev.weightUnit === 'kg' ? 'lb' : 'kg',
      },
    }));
    triggerHaptic('light');
  }, [updateWorkoutExtension]);

  const startWorkout = useCallback(
    (template?: WorkoutTemplate, dateKey?: string) => {
      const targetDate = dateKey ?? todayKey;

      const exercises: WorkoutExercise[] = template
        ? template.exercises.map((tpl) => ({
            id: makeId('ex'),
            name: tpl.name,
            muscleGroup: tpl.muscleGroup,
            sets: Array.from({ length: tpl.defaultSets }, () => ({
              id: makeId('set'),
              reps: tpl.defaultReps,
              weight: tpl.defaultWeight,
              completed: false,
            })),
          }))
        : [];

      const session: WorkoutSession = {
        id: makeId('wk'),
        dateKey: targetDate,
        title: template?.title ?? 'Custom workout',
        stat: template?.stat ?? 'STR',
        exercises,
        createdAt: new Date().toISOString(),
        xpAwarded: 0,
        statDeltaAwarded: 0,
      };

      updateWorkoutExtension((prev) => {
        // Keep any completed sessions; replace any unfinished draft
        const kept = prev.sessions.filter((s) => Boolean(s.completedAt));
        return {
          workout: {
            ...prev,
            sessions: [session, ...kept],
          },
        };
      });

      triggerHaptic('medium');
      emitFeedback(template ? `${template.title} started` : 'Workout started', 'positive');
    },
    [emitFeedback, todayKey, updateWorkoutExtension],
  );

  const addExerciseToActiveWorkout = useCallback(
    (name: string, muscleGroup: MuscleGroup) => {
      const trimmed = name.trim();
      if (!trimmed) return;

      const newExercise: WorkoutExercise = {
        id: makeId('ex'),
        name: trimmed,
        muscleGroup,
        sets: [
          {
            id: makeId('set'),
            reps: 10,
            weight: 0,
            completed: false,
          },
        ],
      };

      updateWorkoutExtension((prev) => ({
        workout: {
          ...prev,
          sessions: prev.sessions.map((s) =>
            s.completedAt
              ? s
              : { ...s, exercises: [...s.exercises, newExercise] },
          ),
        },
      }));

      triggerHaptic('light');
    },
    [updateWorkoutExtension],
  );

  const removeExerciseFromActiveWorkout = useCallback(
    (exerciseId: string) => {
      updateWorkoutExtension((prev) => ({
        workout: {
          ...prev,
          sessions: prev.sessions.map((s) =>
            s.completedAt
              ? s
              : { ...s, exercises: s.exercises.filter((ex) => ex.id !== exerciseId) },
          ),
        },
      }));
      triggerHaptic('light');
    },
    [updateWorkoutExtension],
  );

  const addSetToExercise = useCallback(
    (exerciseId: string) => {
      updateWorkoutExtension((prev) => ({
        workout: {
          ...prev,
          sessions: prev.sessions.map((s) => {
            if (s.completedAt) return s;
            return {
              ...s,
              exercises: s.exercises.map((ex) => {
                if (ex.id !== exerciseId) return ex;
                const lastSet = ex.sets[ex.sets.length - 1];
                return {
                  ...ex,
                  sets: [
                    ...ex.sets,
                    {
                      id: makeId('set'),
                      reps: lastSet?.reps ?? 10,
                      weight: lastSet?.weight ?? 0,
                      completed: false,
                    },
                  ],
                };
              }),
            };
          }),
        },
      }));
      triggerHaptic('light');
    },
    [updateWorkoutExtension],
  );

  const updateSetInExercise = useCallback(
    (
      exerciseId: string,
      setId: string,
      patch: Partial<Pick<WorkoutSet, 'weight' | 'reps' | 'setType' | 'rpe'>>,
    ) => {
      updateWorkoutExtension((prev) => ({
        workout: {
          ...prev,
          sessions: prev.sessions.map((s) => {
            if (s.completedAt) return s;
            return {
              ...s,
              exercises: s.exercises.map((ex) => {
                if (ex.id !== exerciseId) return ex;
                return {
                  ...ex,
                  sets: ex.sets.map((st) =>
                    st.id === setId ? { ...st, ...patch } : st,
                  ),
                };
              }),
            };
          }),
        },
      }));
    },
    [updateWorkoutExtension],
  );

  const SET_TYPE_ORDER: SetType[] = ['N', 'W', 'F', 'D'];

  const cycleSetType = useCallback(
    (exerciseId: string, setId: string) => {
      updateWorkoutExtension((prev) => ({
        workout: {
          ...prev,
          sessions: prev.sessions.map((s) => {
            if (s.completedAt) return s;
            return {
              ...s,
              exercises: s.exercises.map((ex) => {
                if (ex.id !== exerciseId) return ex;
                return {
                  ...ex,
                  sets: ex.sets.map((st) => {
                    if (st.id !== setId) return st;
                    const curr = st.setType ?? 'N';
                    const next = SET_TYPE_ORDER[(SET_TYPE_ORDER.indexOf(curr) + 1) % SET_TYPE_ORDER.length];
                    return { ...st, setType: next };
                  }),
                };
              }),
            };
          }),
        },
      }));
      triggerHaptic('light');
    },
    [updateWorkoutExtension],
  );

  const setDefaultRestSeconds = useCallback(
    (seconds: number) => {
      const safe = Math.max(15, Math.min(300, Math.round(seconds)));
      updateWorkoutExtension((prev) => ({
        workout: {
          ...prev,
          defaultRestSeconds: safe,
        },
      }));
    },
    [updateWorkoutExtension],
  );

  const toggleSetCompleted = useCallback(
    (exerciseId: string, setId: string) => {
      // Compute PR feedback synchronously before React state batching
      const currentWorkout = readWorkoutData(state);
      const draft = currentWorkout.sessions.find((s) => !s.completedAt);
      const targetEx = draft?.exercises.find((ex) => ex.id === exerciseId);
      const targetSet = targetEx?.sets.find((st) => st.id === setId);
      let hitPr = false;

      if (draft && targetEx && targetSet && !targetSet.completed && targetSet.weight > 0) {
        const key = normalizeExerciseKey(targetEx.name);
        const existingPr = currentWorkout.personalRecords[key];
        const isBetter =
          !existingPr ||
          targetSet.weight > existingPr.weight ||
          (targetSet.weight === existingPr.weight && targetSet.reps > existingPr.reps);
        hitPr = Boolean(existingPr && isBetter);
      }

      updateWorkoutExtension((prev) => {
        const nextPrs = { ...prev.personalRecords };

        const nextSessions = prev.sessions.map((s) => {
          if (s.completedAt) return s;
          return {
            ...s,
            exercises: s.exercises.map((ex) => {
              if (ex.id !== exerciseId) return ex;
              return {
                ...ex,
                sets: ex.sets.map((st) => {
                  if (st.id !== setId) return st;
                  const nextCompleted = !st.completed;

                  if (nextCompleted && st.weight > 0) {
                    const key = normalizeExerciseKey(ex.name);
                    const existingPr = nextPrs[key];
                    const isBetter =
                      !existingPr ||
                      st.weight > existingPr.weight ||
                      (st.weight === existingPr.weight && st.reps > existingPr.reps);

                    if (isBetter) {
                      nextPrs[key] = {
                        weight: st.weight,
                        reps: st.reps,
                        dateKey: s.dateKey,
                      };
                    }
                  }

                  return { ...st, completed: nextCompleted };
                }),
              };
            }),
          };
        });

        return {
          workout: {
            ...prev,
            sessions: nextSessions,
            personalRecords: nextPrs,
          },
        };
      });

      if (!targetSet) return;
      if (hitPr) {
        triggerHaptic('success');
        playSoundEffect('levelup');
        emitFeedback('New personal record!', 'positive');
      } else if (!targetSet.completed) {
        triggerHaptic('light');
        playSoundEffect('complete');
      } else {
        triggerHaptic('light');
      }
    },
    [emitFeedback, state, updateWorkoutExtension],
  );

  const finishActiveWorkout = useCallback(() => {
    const currentWorkout = readWorkoutData(state);
    const draft = currentWorkout.sessions.find((s) => !s.completedAt);
    if (!draft) return;

    const completedSets = countCompletedSets(draft);
    if (completedSets === 0) {
      triggerHaptic('warning');
      emitFeedback('Check off at least 1 set first', 'negative');
      return;
    }

    const awardedXp = Math.min(120, 20 + completedSets * 5);
    const awardedStat: 'STR' | 'VIT' = draft.stat;
    const statDelta = getStatDeltaForXp(awardedXp);

    updateWorkoutExtension((prev, prevState) => {
      const target = prev.sessions.find((s) => !s.completedAt);
      if (!target) return { workout: prev };

      const setsDone = countCompletedSets(target);
      if (setsDone === 0) return { workout: prev };

      const xp = Math.min(120, 20 + setsDone * 5);
      const sd = getStatDeltaForXp(xp);

      const nextSessions = prev.sessions.map((s) =>
        s.id === target.id
          ? {
              ...s,
              completedAt: new Date().toISOString(),
              xpAwarded: xp,
              statDeltaAwarded: sd,
            }
          : s,
      );

      return {
        workout: {
          ...prev,
          sessions: nextSessions,
        },
        totalXp: prevState.totalXp + xp,
        stats: {
          ...prevState.stats,
          [target.stat]: prevState.stats[target.stat] + sd,
        },
      };
    });

    triggerHaptic('success');
    playSoundEffect('levelup');
    emitFeedback('Workout logged', 'positive');
  }, [emitFeedback, state, updateWorkoutExtension]);

  const discardActiveWorkout = useCallback(() => {
    updateWorkoutExtension((prev) => ({
      workout: {
        ...prev,
        sessions: prev.sessions.filter((s) => Boolean(s.completedAt)),
      },
    }));
    triggerHaptic('light');
    emitFeedback('Workout discarded', 'neutral');
  }, [emitFeedback, updateWorkoutExtension]);

  const deleteWorkoutSession = useCallback(
    (sessionId: string) => {
      updateWorkoutExtension((prev, prevState) => {
        const target = prev.sessions.find((s) => s.id === sessionId);
        if (!target) return { workout: prev };

        const nextTotalXp = Math.max(0, prevState.totalXp - target.xpAwarded);
        const nextStats = {
          ...prevState.stats,
          [target.stat]: Math.max(
            0,
            prevState.stats[target.stat] - target.statDeltaAwarded,
          ),
        };

        return {
          workout: {
            ...prev,
            sessions: prev.sessions.filter((s) => s.id !== sessionId),
          },
          totalXp: nextTotalXp,
          stats: nextStats,
        };
      });
      triggerHaptic('light');
      emitFeedback('Session deleted', 'neutral');
    },
    [emitFeedback, updateWorkoutExtension],
  );

  const saveWorkoutTemplate = useCallback(
    (input: Omit<WorkoutTemplate, 'id'> & { id?: string }) => {
      const cleanTitle = input.title.trim();
      if (!cleanTitle) return;

      const template: WorkoutTemplate = {
        id: input.id ?? makeId('tpl'),
        title: cleanTitle,
        focus: input.focus.trim(),
        stat: input.stat,
        estimatedMinutes: Math.max(5, Math.min(240, Math.round(input.estimatedMinutes || 40))),
        exercises: input.exercises.filter((ex) => ex.name.trim().length > 0),
      };

      updateWorkoutExtension((prev) => {
        const existing = prev.savedTemplates ?? [];
        const exists = existing.some((t) => t.id === template.id);
        const nextTemplates = exists
          ? existing.map((t) => (t.id === template.id ? template : t))
          : [template, ...existing];

        return {
          workout: {
            ...prev,
            savedTemplates: nextTemplates,
          },
        };
      });

      triggerHaptic('success');
      playSoundEffect('complete');
      emitFeedback(input.id ? 'Session updated' : 'Session saved', 'positive');
    },
    [emitFeedback, updateWorkoutExtension],
  );

  const deleteWorkoutTemplate = useCallback(
    (templateId: string) => {
      updateWorkoutExtension((prev) => ({
        workout: {
          ...prev,
          savedTemplates: (prev.savedTemplates ?? []).filter((t) => t.id !== templateId),
        },
      }));
      triggerHaptic('light');
      emitFeedback('Saved session removed', 'neutral');
    },
    [emitFeedback, updateWorkoutExtension],
  );

  const saveSessionAsTemplate = useCallback(
    (session: WorkoutSession) => {
      const exercises = session.exercises.map((ex) => {
        const first = ex.sets[0];
        return {
          name: ex.name,
          muscleGroup: ex.muscleGroup,
          defaultSets: Math.max(1, ex.sets.length),
          defaultReps: first?.reps || 10,
          defaultWeight: first?.weight || 0,
        };
      });

      saveWorkoutTemplate({
        title: session.title,
        focus: `${exercises.length} saved exercises`,
        stat: session.stat,
        estimatedMinutes: Math.max(15, exercises.length * 10),
        exercises,
      });
    },
    [saveWorkoutTemplate],
  );

  // -------------------------------------------------------------------------
  // Module 3: Study & Deep Work Focus actions
  // -------------------------------------------------------------------------

  const logStudySession = useCallback(
    (input: {
      subject: string;
      category: StudyCategory;
      durationMinutes: number;
      dateKey?: string;
    }) => {
      const minutes = Math.max(5, Math.min(240, Math.round(input.durationMinutes)));
      const xpAwarded = Math.min(100, Math.max(10, Math.round(minutes * 0.8)));
      const statDelta = getStatDeltaForXp(xpAwarded);
      const stat: 'INT' | 'DIS' = input.category === 'Deep Work' ? 'DIS' : 'INT';

      const session: StudySession = {
        id: makeId('st'),
        dateKey: input.dateKey ?? todayKey,
        subject: input.subject.trim() || input.category,
        category: input.category,
        durationMinutes: minutes,
        completedAt: new Date().toISOString(),
        stat,
        xpAwarded,
        statDeltaAwarded: statDelta,
      };

      setState((prev) => {
        const current = readStudyData(prev);
        return {
          ...prev,
          totalXp: prev.totalXp + xpAwarded,
          stats: {
            ...prev.stats,
            [stat]: prev.stats[stat] + statDelta,
          },
          extensions: {
            ...(prev.extensions ?? {}),
            study: {
              ...current,
              sessions: [session, ...current.sessions],
            } as unknown as Record<string, unknown>,
          },
        };
      });

      triggerHaptic('success');
      playSoundEffect('complete');
      emitFeedback(`${minutes}m focus logged`, 'positive');
    },
    [emitFeedback, todayKey],
  );

  const deleteStudySession = useCallback(
    (sessionId: string) => {
      setState((prev) => {
        const current = readStudyData(prev);
        const target = current.sessions.find((s) => s.id === sessionId);
        if (!target) return prev;

        return {
          ...prev,
          totalXp: Math.max(0, prev.totalXp - target.xpAwarded),
          stats: {
            ...prev.stats,
            [target.stat]: Math.max(
              0,
              prev.stats[target.stat] - target.statDeltaAwarded,
            ),
          },
          extensions: {
            ...(prev.extensions ?? {}),
            study: {
              ...current,
              sessions: current.sessions.filter((s) => s.id !== sessionId),
            } as unknown as Record<string, unknown>,
          },
        };
      });

      triggerHaptic('light');
      emitFeedback('Focus session removed', 'neutral');
    },
    [emitFeedback],
  );

  const setStudyDailyGoal = useCallback((minutes: number) => {
    const safeMinutes = Math.max(15, Math.min(480, Math.round(minutes)));
    setState((prev) => {
      const current = readStudyData(prev);
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          study: {
            ...current,
            dailyGoalMinutes: safeMinutes,
          } as unknown as Record<string, unknown>,
        },
      };
    });
  }, []);

  // -------------------------------------------------------------------------
  // Module 4: Sleep & Recovery Tracker actions
  // -------------------------------------------------------------------------

  const logSleep = useCallback(
    (input: {
      durationHours: number;
      quality: SleepQuality;
      note?: string;
      dateKey?: string;
    }) => {
      const targetDate = input.dateKey ?? todayKey;
      const hours = Math.max(1, Math.min(16, Math.round(input.durationHours * 2) / 2));
      const xpAwarded = computeSleepXp(hours, input.quality);
      const statDelta = getStatDeltaForXp(xpAwarded);

      setState((prev) => {
        const current = readSleepData(prev);
        const existing = current.logs.find((l) => l.dateKey === targetDate);

        let nextTotalXp = prev.totalXp;
        let nextVit = prev.stats.VIT;

        if (existing) {
          nextTotalXp -= existing.xpAwarded;
          nextVit -= existing.statDeltaAwarded;
        }

        nextTotalXp = Math.max(0, nextTotalXp + xpAwarded);
        nextVit = Math.max(0, nextVit + statDelta);

        const entry: SleepLog = {
          id: existing?.id ?? makeId('slp'),
          dateKey: targetDate,
          durationHours: hours,
          quality: input.quality,
          note: input.note?.trim() || undefined,
          updatedAt: new Date().toISOString(),
          xpAwarded,
          statDeltaAwarded: statDelta,
        };

        const remaining = current.logs.filter((l) => l.dateKey !== targetDate);
        const nextLogs = [entry, ...remaining].sort((a, b) =>
          b.dateKey.localeCompare(a.dateKey),
        );

        return {
          ...prev,
          totalXp: nextTotalXp,
          stats: {
            ...prev.stats,
            VIT: nextVit,
          },
          extensions: {
            ...(prev.extensions ?? {}),
            sleep: {
              ...current,
              logs: nextLogs,
            } as unknown as Record<string, unknown>,
          },
        };
      });

      triggerHaptic('success');
      playSoundEffect('complete');
      emitFeedback(`${hours}h sleep logged`, 'positive');
    },
    [emitFeedback, todayKey],
  );

  const deleteSleepLog = useCallback(
    (dateKey: string) => {
      setState((prev) => {
        const current = readSleepData(prev);
        const target = current.logs.find((l) => l.dateKey === dateKey);
        if (!target) return prev;

        return {
          ...prev,
          totalXp: Math.max(0, prev.totalXp - target.xpAwarded),
          stats: {
            ...prev.stats,
            VIT: Math.max(0, prev.stats.VIT - target.statDeltaAwarded),
          },
          extensions: {
            ...(prev.extensions ?? {}),
            sleep: {
              ...current,
              logs: current.logs.filter((l) => l.dateKey !== dateKey),
            } as unknown as Record<string, unknown>,
          },
        };
      });
      triggerHaptic('light');
      emitFeedback('Sleep log removed', 'neutral');
    },
    [emitFeedback],
  );

  const setSleepTargetHours = useCallback((hours: number) => {
    const safeHours = Math.max(5, Math.min(11, Math.round(hours * 2) / 2));
    setState((prev) => {
      const current = readSleepData(prev);
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          sleep: {
            ...current,
            targetHours: safeHours,
          } as unknown as Record<string, unknown>,
        },
      };
    });
  }, []);

  // -------------------------------------------------------------------------
  // Module 5: Expenses & Finance Tracker actions
  // -------------------------------------------------------------------------

  const logExpenseEntry = useCallback(
    (input: {
      title: string;
      amount: number;
      kind: ExpenseKind;
      category: ExpenseCategory;
      tag?: string;
      paymentMethod?: PaymentMethod;
      recurringBillId?: string;
      dateKey?: string;
    }) => {
      const safeAmount = Math.max(0.01, Math.round(input.amount * 100) / 100);
      const xpAwarded = input.kind === 'investment' || input.kind === 'savings' ? 15 : 10;
      const statDelta = getStatDeltaForXp(xpAwarded);

      const entry: ExpenseEntry = {
        id: makeId('exp'),
        dateKey: input.dateKey ?? todayKey,
        title: input.title.trim() || input.category,
        amount: safeAmount,
        kind: input.kind,
        category: input.category,
        tag: input.tag?.trim() || undefined,
        paymentMethod: input.paymentMethod,
        recurringBillId: input.recurringBillId,
        createdAt: new Date().toISOString(),
        xpAwarded,
        statDeltaAwarded: statDelta,
      };

      setState((prev) => {
        const current = readExpenseData(prev);
        return {
          ...prev,
          totalXp: prev.totalXp + xpAwarded,
          stats: {
            ...prev.stats,
            FIN: prev.stats.FIN + statDelta,
          },
          extensions: {
            ...(prev.extensions ?? {}),
            expenses: {
              ...current,
              entries: [entry, ...current.entries],
            } as unknown as Record<string, unknown>,
          },
        };
      });

      triggerHaptic('success');
      playSoundEffect('complete');
      const labelMap: Record<ExpenseKind, string> = {
        expense: 'Spend logged',
        income: 'Income logged',
        investment: 'Investment logged',
        savings: 'Savings logged',
        bill: 'Bill paid',
      };
      emitFeedback(labelMap[input.kind], 'positive');
    },
    [emitFeedback, todayKey],
  );

  const updateExpenseEntry = useCallback(
    (
      entryId: string,
      input: {
        title: string;
        amount: number;
        kind: ExpenseKind;
        category: ExpenseCategory;
        tag?: string;
        paymentMethod?: PaymentMethod;
      },
    ) => {
      const safeAmount = Math.max(0.01, Math.round(input.amount * 100) / 100);
      setState((prev) => {
        const current = readExpenseData(prev);
        return {
          ...prev,
          extensions: {
            ...(prev.extensions ?? {}),
            expenses: {
              ...current,
              entries: current.entries.map((e) =>
                e.id === entryId
                  ? {
                      ...e,
                      title: input.title.trim() || input.category,
                      amount: safeAmount,
                      kind: input.kind,
                      category: input.category,
                      tag: input.tag?.trim() || undefined,
                      paymentMethod: input.paymentMethod,
                    }
                  : e,
              ),
            } as unknown as Record<string, unknown>,
          },
        };
      });
      triggerHaptic('light');
      emitFeedback('Entry updated', 'positive');
    },
    [emitFeedback],
  );

  const toggleRolloverWeeklyBudget = useCallback(() => {
    setState((prev) => {
      const current = readExpenseData(prev);
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          expenses: {
            ...current,
            rolloverWeeklyBudget: !current.rolloverWeeklyBudget,
          } as unknown as Record<string, unknown>,
        },
      };
    });
    triggerHaptic('tick');
  }, []);

  const saveSavingsGoal = useCallback(
    (input: { id?: string; title: string; targetAmount: number; savedAmount?: number }) => {
      const trimmed = input.title.trim();
      const target = Math.max(1, Math.round(input.targetAmount));
      if (!trimmed) return;
      setState((prev) => {
        const current = readExpenseData(prev);
        const existingGoals = current.savingsGoals ?? [];
        const nextGoals: SavingsGoal[] = input.id
          ? existingGoals.map((g) =>
              g.id === input.id
                ? {
                    ...g,
                    title: trimmed,
                    targetAmount: target,
                    savedAmount:
                      input.savedAmount !== undefined
                        ? Math.max(0, Math.round(input.savedAmount))
                        : g.savedAmount,
                  }
                : g,
            )
          : [
              {
                id: makeId('goal'),
                title: trimmed,
                targetAmount: target,
                savedAmount: Math.max(0, Math.round(input.savedAmount ?? 0)),
                createdAt: new Date().toISOString(),
              },
              ...existingGoals,
            ];
        return {
          ...prev,
          extensions: {
            ...(prev.extensions ?? {}),
            expenses: {
              ...current,
              savingsGoals: nextGoals,
            } as unknown as Record<string, unknown>,
          },
        };
      });
      triggerHaptic('success');
      emitFeedback(input.id ? 'Goal updated' : 'Goal added', 'positive');
    },
    [emitFeedback],
  );

  const contributeToSavingsGoal = useCallback(
    (goalId: string, delta: number) => {
      setState((prev) => {
        const current = readExpenseData(prev);
        const nextGoals = (current.savingsGoals ?? []).map((g) =>
          g.id === goalId
            ? { ...g, savedAmount: Math.max(0, Math.round(g.savedAmount + delta)) }
            : g,
        );
        return {
          ...prev,
          extensions: {
            ...(prev.extensions ?? {}),
            expenses: {
              ...current,
              savingsGoals: nextGoals,
            } as unknown as Record<string, unknown>,
          },
        };
      });
      triggerHaptic(delta >= 0 ? 'success' : 'light');
      emitFeedback(delta >= 0 ? 'Progress added' : 'Goal adjusted', 'positive');
    },
    [emitFeedback],
  );

  const deleteSavingsGoal = useCallback(
    (goalId: string) => {
      setState((prev) => {
        const current = readExpenseData(prev);
        return {
          ...prev,
          extensions: {
            ...(prev.extensions ?? {}),
            expenses: {
              ...current,
              savingsGoals: (current.savingsGoals ?? []).filter((g) => g.id !== goalId),
            } as unknown as Record<string, unknown>,
          },
        };
      });
      triggerHaptic('light');
      emitFeedback('Goal removed', 'neutral');
    },
    [emitFeedback],
  );

  const deleteExpenseEntry = useCallback(
    (entryId: string) => {
      setState((prev) => {
        const current = readExpenseData(prev);
        const target = current.entries.find((e) => e.id === entryId);
        if (!target) return prev;

        return {
          ...prev,
          totalXp: Math.max(0, prev.totalXp - target.xpAwarded),
          stats: {
            ...prev.stats,
            FIN: Math.max(0, prev.stats.FIN - target.statDeltaAwarded),
          },
          extensions: {
            ...(prev.extensions ?? {}),
            expenses: {
              ...current,
              entries: current.entries.filter((e) => e.id !== entryId),
            } as unknown as Record<string, unknown>,
          },
        };
      });
      triggerHaptic('light');
      emitFeedback('Entry removed', 'neutral');
    },
    [emitFeedback],
  );

  const setExpenseDailyBudget = useCallback((amount: number) => {
    const safeAmount = Math.max(50, Math.min(1000000, Math.round(amount)));
    setState((prev) => {
      const current = readExpenseData(prev);
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          expenses: {
            ...current,
            dailyBudget: safeAmount,
          } as unknown as Record<string, unknown>,
        },
      };
    });
  }, []);

  const setWeeklyBudget = useCallback((amount: number) => {
    const safeAmount = Math.max(100, Math.min(10000000, Math.round(amount)));
    setState((prev) => {
      const current = readExpenseData(prev);
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          expenses: {
            ...current,
            weeklyBudget: safeAmount,
          } as unknown as Record<string, unknown>,
        },
      };
    });
    triggerHaptic('light');
  }, []);

  const confirmMonthlyIncome = useCallback(
    (monthKey: string, amount: number) => {
      const safeAmount = Math.max(0, Math.round(amount));
      setState((prev) => {
        const current = readExpenseData(prev);
        const alreadySet = (current.monthlyIncomeByMonth[monthKey] ?? 0) > 0;
        const xpBonus = !alreadySet && safeAmount > 0 ? 15 : 0;
        const statDelta = xpBonus > 0 ? getStatDeltaForXp(xpBonus) : 0;

        return {
          ...prev,
          totalXp: prev.totalXp + xpBonus,
          stats: {
            ...prev.stats,
            FIN: prev.stats.FIN + statDelta,
          },
          extensions: {
            ...(prev.extensions ?? {}),
            expenses: {
              ...current,
              monthlyIncome: safeAmount > 0 ? safeAmount : current.monthlyIncome,
              monthlyIncomeByMonth: {
                ...current.monthlyIncomeByMonth,
                [monthKey]: safeAmount,
              },
              dismissedIncomeReminderMonth: undefined,
            } as unknown as Record<string, unknown>,
          },
        };
      });
      triggerHaptic('success');
      playSoundEffect('complete');
      emitFeedback('Monthly income saved', 'positive');
    },
    [emitFeedback],
  );

  const dismissMonthlyIncomeReminder = useCallback((monthKey: string) => {
    setState((prev) => {
      const current = readExpenseData(prev);
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          expenses: {
            ...current,
            dismissedIncomeReminderMonth: monthKey,
          } as unknown as Record<string, unknown>,
        },
      };
    });
  }, []);

  const saveRecurringBill = useCallback(
    (input: Omit<RecurringBillTemplate, 'id'> & { id?: string }) => {
      const name = input.name.trim();
      if (!name) return;
      const bill: RecurringBillTemplate = {
        id: input.id ?? makeId('bill'),
        name,
        amount: Math.max(1, Math.round(input.amount)),
        tag: input.tag.trim() || 'Bill',
        dueDay: Math.max(1, Math.min(31, Math.round(input.dueDay || 1))),
      };
      setState((prev) => {
        const current = readExpenseData(prev);
        const exists = current.recurringBills.some((b) => b.id === bill.id);
        const nextBills = exists
          ? current.recurringBills.map((b) => (b.id === bill.id ? bill : b))
          : [...current.recurringBills, bill];
        return {
          ...prev,
          extensions: {
            ...(prev.extensions ?? {}),
            expenses: {
              ...current,
              recurringBills: nextBills,
            } as unknown as Record<string, unknown>,
          },
        };
      });
      triggerHaptic('light');
      emitFeedback(input.id ? 'Bill updated' : 'Bill saved', 'positive');
    },
    [emitFeedback],
  );

  const deleteRecurringBill = useCallback(
    (billId: string) => {
      setState((prev) => {
        const current = readExpenseData(prev);
        return {
          ...prev,
          extensions: {
            ...(prev.extensions ?? {}),
            expenses: {
              ...current,
              recurringBills: current.recurringBills.filter((b) => b.id !== billId),
            } as unknown as Record<string, unknown>,
          },
        };
      });
      triggerHaptic('light');
      emitFeedback('Bill removed', 'neutral');
    },
    [emitFeedback],
  );

  const markRecurringBillPaid = useCallback(
    (bill: RecurringBillTemplate, dateKey?: string) => {
      logExpenseEntry({
        title: bill.name,
        amount: bill.amount,
        kind: 'bill',
        category: 'Bills',
        tag: bill.tag,
        recurringBillId: bill.id,
        dateKey: dateKey ?? todayKey,
      });
    },
    [logExpenseEntry, todayKey],
  );

  const setWeekStartsOn = useCallback((start: 'monday' | 'sunday') => {
    setState((prev) => {
      const current = readExpenseData(prev);
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          expenses: {
            ...current,
            weekStartsOn: start,
          } as unknown as Record<string, unknown>,
        },
      };
    });
  }, []);

  const unmarkRecurringBillPaid = useCallback(
    (billId: string, monthKey: string) => {
      setState((prev) => {
        const current = readExpenseData(prev);
        const remaining = current.entries.filter(
          (e) =>
            !(
              e.kind === 'bill' &&
              e.recurringBillId === billId &&
              e.dateKey.startsWith(monthKey)
            ),
        );
        if (remaining.length === current.entries.length) return prev;
        return {
          ...prev,
          extensions: {
            ...(prev.extensions ?? {}),
            expenses: {
              ...current,
              entries: remaining,
            } as unknown as Record<string, unknown>,
          },
        };
      });
      triggerHaptic('light');
      emitFeedback('Bill unmarked', 'neutral');
    },
    [emitFeedback],
  );

  const cycleCurrencySymbol = useCallback(() => {
    setState((prev) => {
      const current = readExpenseData(prev);
      const idx = CURRENCY_CYCLE.indexOf(current.currencySymbol);
      const nextSymbol = CURRENCY_CYCLE[(idx + 1) % CURRENCY_CYCLE.length];
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          expenses: {
            ...current,
            currencySymbol: nextSymbol,
          } as unknown as Record<string, unknown>,
        },
      };
    });
    triggerHaptic('light');
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setState((prev) => {
      const current = readSettingsData(prev);
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          settings: {
            ...current,
            themeMode: mode,
          } as unknown as Record<string, unknown>,
        },
      };
    });
    triggerHaptic('light');
  }, []);

  const setThemeAccent = useCallback((accent: ThemeAccent) => {
    setState((prev) => {
      const current = readSettingsData(prev);
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          settings: {
            ...current,
            accentColor: accent,
          } as unknown as Record<string, unknown>,
        },
      };
    });
    triggerHaptic('light');
  }, []);

  const toggleOledBlack = useCallback(() => {
    setState((prev) => {
      const current = readSettingsData(prev);
      const nextOled = !current.oledBlack;
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          settings: {
            ...current,
            oledBlack: nextOled,
            // Turning OLED on naturally ensures dark mode is active
            themeMode: nextOled ? 'dark' : current.themeMode,
          } as unknown as Record<string, unknown>,
        },
      };
    });
    triggerHaptic('tick');
  }, []);

  const setWeeklyQuotaDays = useCallback((days: number) => {
    const clamped = Math.min(7, Math.max(1, Math.round(days)));
    setState((prev) => {
      const current = readSettingsData(prev);
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          settings: {
            ...current,
            weeklyQuotaDays: clamped,
          } as unknown as Record<string, unknown>,
        },
      };
    });
    triggerHaptic('light');
  }, []);

  const setCloudSyncMeta = useCallback((meta: CloudSyncMeta | undefined) => {
    setState((prev) => {
      const current = readSettingsData(prev);
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          settings: {
            ...current,
            cloudSync: meta,
          } as unknown as Record<string, unknown>,
        },
      };
    });
  }, []);

  const importBackupState = useCallback(async (backup: PlayerState) => {
    setState((prev) => {
      const prevSettings = readSettingsData(prev);
      const incomingSettings = readSettingsData(backup);
      return {
        ...backup,
        extensions: {
          ...(backup.extensions ?? {}),
          settings: {
            ...incomingSettings,
            cloudSync: incomingSettings.cloudSync ?? prevSettings.cloudSync,
          } as unknown as Record<string, unknown>,
        },
      };
    });
    triggerHaptic('success');
    playSoundEffect('complete');
    emitFeedback('Backup restored successfully', 'positive');
  }, [emitFeedback]);

  const toggleHaptics = useCallback(() => {
    const current = readSettingsData(latestStateRef.current);
    const next = !current.hapticsEnabled;
    setHapticsEnabledGlobal(next);
    if (next) {
      triggerHaptic('toggleOn', true);
    }
    setState((prev) => ({
      ...prev,
      extensions: {
        ...(prev.extensions ?? {}),
        settings: {
          ...readSettingsData(prev),
          hapticsEnabled: next,
        } as unknown as Record<string, unknown>,
      },
    }));
  }, []);

  const toggleSounds = useCallback(() => {
    const current = readSettingsData(latestStateRef.current);
    const next = !current.soundsEnabled;
    setSoundsEnabledGlobal(next);
    if (next) {
      preloadSoundEffects().then(() => playSoundEffect('complete', true));
    }
    setState((prev) => ({
      ...prev,
      extensions: {
        ...(prev.extensions ?? {}),
        settings: {
          ...readSettingsData(prev),
          soundsEnabled: next,
        } as unknown as Record<string, unknown>,
      },
    }));
  }, []);

  const saveDailyRitual = useCallback(
    (
      patch: Partial<{
        mood: MoodKey;
        intention: string;
        eveningWin: string;
        gratitude: string;
      }>,
      dateKey?: string,
    ) => {
      const targetDate = dateKey ?? todayKey;
      setState((prev) => {
        const current = readRitualsData(prev);
        const existing: DailyRitualEntry = current.days[targetDate] ?? {
          dateKey: targetDate,
          updatedAt: new Date().toISOString(),
        };
        const updated: DailyRitualEntry = {
          ...existing,
          ...patch,
          dateKey: targetDate,
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          lastActiveDate: targetDate,
          extensions: {
            ...(prev.extensions ?? {}),
            rituals: {
              ...current,
              days: {
                ...current.days,
                [targetDate]: updated,
              },
            } as unknown as Record<string, unknown>,
          },
        };
      });
      triggerHaptic('success');
      playSoundEffect('tick');
      emitFeedback('Check-in saved', 'positive');
    },
    [emitFeedback, todayKey],
  );

  const recordUrgeSurfed = useCallback(() => {
    setState((prev) => {
      const current = readRitualsData(prev);
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          rituals: {
            ...current,
            urgesSurfed: current.urgesSurfed + 1,
          } as unknown as Record<string, unknown>,
        },
      };
    });
    triggerHaptic('celebrate');
    playSoundEffect('levelup');
    emitFeedback('Urge surfed — stayed in control', 'positive');
  }, [emitFeedback]);

  // -------------------------------------------------------------------------
  // One-Off To-Do Tasks actions
  // -------------------------------------------------------------------------

  const addTodo = useCallback(
    (input: CreateTodoInput) => {
      const trimmed = input.title.trim();
      if (!trimmed) return;
      const item: TodoItem = {
        id: makeId('todo'),
        title: trimmed,
        notes: input.notes?.trim() || undefined,
        priority: input.priority,
        dueDate: input.dueDate || todayKey,
        stat: input.stat,
        xpReward: PRIORITY_XP[input.priority],
        completed: false,
        statDeltaApplied: 0,
        createdAt: todayKey,
      };
      setState((prev) => ({
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          todos: [item, ...readTodos(prev)] as unknown as Record<string, unknown>,
        },
      }));
      triggerHaptic('medium');
      emitFeedback('Task added', 'positive');
    },
    [emitFeedback, todayKey],
  );

  const toggleTodo = useCallback(
    (todoId: string, dateKey?: string) => {
      const targetDate = dateKey ?? todayKey;
      const currentTarget = readTodos(state).find((t) => t.id === todoId);
      if (!currentTarget) return;

      const becameDone = !currentTarget.completed;
      const xpDiff = becameDone ? currentTarget.xpReward : -currentTarget.xpReward;

      setState((prev) => {
        const list = readTodos(prev);
        const target = list.find((t) => t.id === todoId);
        if (!target) return prev;

        const nextCompleted = !target.completed;
        const statDelta = getStatDeltaForXp(target.xpReward);
        const deltaXp = nextCompleted ? target.xpReward : -target.xpReward;

        const nextList = list.map((t) =>
          t.id === todoId
            ? {
                ...t,
                completed: nextCompleted,
                completedAt: nextCompleted ? new Date().toISOString() : undefined,
                completedDateKey: nextCompleted ? targetDate : undefined,
                statDeltaApplied: nextCompleted ? statDelta : 0,
              }
            : t,
        );

        const nextTotalXp = Math.max(0, prev.totalXp + deltaXp);
        const nextStatVal = Math.max(
          0,
          prev.stats[target.stat] + (nextCompleted ? statDelta : -target.statDeltaApplied),
        );

        return {
          ...prev,
          totalXp: nextTotalXp,
          stats: { ...prev.stats, [target.stat]: nextStatVal },
          extensions: {
            ...(prev.extensions ?? {}),
            todos: nextList as unknown as Record<string, unknown>,
          },
        };
      });

      if (becameDone) {
        triggerHaptic('success');
        playSoundEffect('complete');
        emitFeedback('Task done', 'positive');
      } else {
        triggerHaptic('light');
        emitFeedback('Task reopened', 'neutral');
      }
    },
    [emitFeedback, state, todayKey],
  );

  const deleteTodo = useCallback(
    (todoId: string) => {
      setState((prev) => ({
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          todos: readTodos(prev).filter((t) => t.id !== todoId) as unknown as Record<string, unknown>,
        },
      }));
      triggerHaptic('light');
      emitFeedback('Task removed', 'neutral');
    },
    [emitFeedback],
  );

  const updateTodo = useCallback(
    (
      todoId: string,
      patch: Partial<Pick<TodoItem, 'title' | 'priority' | 'dueDate' | 'stat'>>,
    ) => {
      setState((prev) => ({
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          todos: readTodos(prev).map((t) =>
            t.id === todoId
              ? {
                  ...t,
                  title: patch.title !== undefined ? patch.title.trim() || t.title : t.title,
                  priority: patch.priority ?? t.priority,
                  dueDate: patch.dueDate !== undefined ? patch.dueDate : t.dueDate,
                  stat: patch.stat ?? t.stat,
                }
              : t,
          ) as unknown as Record<string, unknown>,
        },
      }));
      triggerHaptic('light');
      emitFeedback('Task updated', 'positive');
    },
    [emitFeedback],
  );

  const clearCompletedTodos = useCallback(() => {
    setState((prev) => ({
      ...prev,
      extensions: {
        ...(prev.extensions ?? {}),
        todos: readTodos(prev).filter((t) => !t.completed) as unknown as Record<string, unknown>,
      },
    }));
    triggerHaptic('light');
    emitFeedback('Completed tasks cleared', 'neutral');
  }, [emitFeedback]);

  // -------------------------------------------------------------------------
  // Daily Body & Activity Metrics actions
  // -------------------------------------------------------------------------

  const updateHealthDay = useCallback(
    (
      patch: Partial<Omit<HealthMetricsDay, 'dateKey' | 'updatedAt'>>,
      dateKey?: string,
    ) => {
      const targetDate = dateKey ?? todayKey;
      setState((prev) => {
        const current = readHealthData(prev);
        const existing = current.days[targetDate] ?? createEmptyHealthDay(targetDate);
        const updated: HealthMetricsDay = {
          ...existing,
          ...patch,
          dateKey: targetDate,
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          extensions: {
            ...(prev.extensions ?? {}),
            health: {
              ...current,
              days: { ...current.days, [targetDate]: updated },
            } as unknown as Record<string, unknown>,
          },
        };
      });
      triggerHaptic('light');
    },
    [todayKey],
  );

  const incrementWater = useCallback(
    (delta: number, dateKey?: string) => {
      const targetDate = dateKey ?? todayKey;
      setState((prev) => {
        const current = readHealthData(prev);
        const existing = current.days[targetDate] ?? createEmptyHealthDay(targetDate);
        const nextCount = Math.max(0, Math.min(30, existing.waterGlasses + delta));
        const hitGoal = existing.waterGlasses < current.waterGoal && nextCount >= current.waterGoal;
        const updated: HealthMetricsDay = {
          ...existing,
          waterGlasses: nextCount,
          updatedAt: new Date().toISOString(),
        };
        if (hitGoal) {
          playSoundEffect('complete');
        }
        return {
          ...prev,
          extensions: {
            ...(prev.extensions ?? {}),
            health: {
              ...current,
              days: { ...current.days, [targetDate]: updated },
            } as unknown as Record<string, unknown>,
          },
        };
      });
      triggerHaptic('light');
    },
    [todayKey],
  );

  const setStepGoal = useCallback((steps: number) => {
    const safe = Math.max(1000, Math.min(50000, Math.round(steps)));
    setState((prev) => {
      const current = readHealthData(prev);
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          health: { ...current, stepGoal: safe } as unknown as Record<string, unknown>,
        },
      };
    });
  }, []);

  const setWaterGoal = useCallback((glasses: number) => {
    const safe = Math.max(1, Math.min(20, Math.round(glasses)));
    setState((prev) => {
      const current = readHealthData(prev);
      return {
        ...prev,
        extensions: {
          ...(prev.extensions ?? {}),
          health: { ...current, waterGoal: safe } as unknown as Record<string, unknown>,
        },
      };
    });
  }, []);

  const getQuestStatus = useCallback(
    (questId: string, dateKey?: string): QuestStatus => {
      const key = dateKey ?? todayKey;
      return state.dailyLogs[key]?.quests[questId]?.status ?? 'none';
    },
    [state.dailyLogs, todayKey],
  );

  const getQuestProgress = useCallback(
    (questId: string, dateKey?: string): number => {
      const key = dateKey ?? todayKey;
      return state.dailyLogs[key]?.questProgress?.[questId] ?? 0;
    },
    [state.dailyLogs, todayKey],
  );

  const getQuestStreak = useCallback(
    (questId: string, referenceDateKey?: string): number => {
      const ref = referenceDateKey ?? todayKey;
      const quest = state.quests.find((q) => q.id === questId);
      if (!quest) return 0;

      const successStatus = quest.kind === 'habit' ? 'completed' : 'avoided';
      const todayStatus = state.dailyLogs[ref]?.quests[questId]?.status;

      // If today isn't logged yet, keep showing the active streak ending yesterday.
      let cursor = todayStatus === successStatus ? ref : shiftDateKey(ref, 1);
      let streak = 0;

      for (let i = 0; i < 365; i++) {
        const entry = state.dailyLogs[cursor]?.quests[questId];
        if (entry?.status === successStatus) {
          streak += 1;
          cursor = shiftDateKey(cursor, 1);
        } else {
          break;
        }
      }

      return streak;
    },
    [state.dailyLogs, state.quests, todayKey],
  );

  // XP / Level-Up popups removed — weekly streak system replaces XP progression.
  const levelProgress = useMemo(() => getLevelProgress(0), []);

  const todayLog = useMemo(
    () => state.dailyLogs[todayKey] ?? createEmptyDailyLog(todayKey),
    [state.dailyLogs, todayKey],
  );

  const habits = useMemo(
    () => state.quests.filter((q) => q.kind === 'habit' && !q.archived),
    [state.quests],
  );

  const restraints = useMemo(
    () => state.quests.filter((q) => q.kind === 'anti_habit' && !q.archived),
    [state.quests],
  );

  const bestStreak = useMemo(() => {
    let best = 0;
    for (const q of state.quests) {
      if (q.archived) continue;
      const s = getQuestStreak(q.id, todayKey);
      if (s > best) best = s;
    }
    return best;
  }, [getQuestStreak, state.quests, todayKey]);

  const workoutData = useMemo(
    () => readWorkoutData(state) ?? DEFAULT_WORKOUT_DATA,
    [state],
  );

  const activeWorkout = useMemo(
    () => workoutData.sessions.find((s) => !s.completedAt) ?? null,
    [workoutData.sessions],
  );

  const completedWorkouts = useMemo(
    () =>
      workoutData.sessions
        .filter((s) => Boolean(s.completedAt))
        .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')),
    [workoutData.sessions],
  );

  const studyData = useMemo(() => readStudyData(state), [state]);

  const todayStudyMinutes = useMemo(() => {
    let total = 0;
    for (const s of studyData.sessions) {
      if (s.dateKey === todayKey) total += s.durationMinutes;
    }
    return total;
  }, [studyData.sessions, todayKey]);

  const sleepData = useMemo(() => readSleepData(state), [state]);

  const expenseData = useMemo(() => readExpenseData(state), [state]);

  const settingsData = useMemo(() => readSettingsData(state), [state]);

  // Keep imperative sound/haptic helpers synchronized with user preferences & warm up audio
  useEffect(() => {
    setHapticsEnabledGlobal(settingsData.hapticsEnabled);
    setSoundsEnabledGlobal(settingsData.soundsEnabled);
    if (isHydrated && settingsData.soundsEnabled) {
      preloadSoundEffects();
    }
  }, [isHydrated, settingsData.hapticsEnabled, settingsData.soundsEnabled]);

  const todos = useMemo(() => readTodos(state), [state]);
  const healthData = useMemo(() => readHealthData(state), [state]);
  const ritualsData = useMemo(() => readRitualsData(state), [state]);
  const prevBestStreakRef = useRef<number | null>(null);

  // Automatically log all-time highest consecutive weekly streak (persisted even if current streak resets).
  useEffect(() => {
    if (!isHydrated) return;
    const activeDates = getActiveDateSet({
      dailyLogs: state.dailyLogs,
      completedWorkouts,
      studySessions: studyData.sessions,
      sleepLogs: sleepData.logs,
      todos,
    });
    const quota = computeWeeklyQuota({
      todayKey,
      activeDates,
      quotaDays: settingsData.weeklyQuotaDays ?? 5,
      weekStartsOn: expenseData.weekStartsOn,
    });
    const computedBest = Math.max(quota.weekStreak, quota.bestStreakWeeks);
    const storedBest = ritualsData.highestStreakWeeks ?? 0;

    if (prevBestStreakRef.current === null) {
      prevBestStreakRef.current = Math.max(storedBest, computedBest);
    }

    if (computedBest > storedBest) {
      const celebrate = prevBestStreakRef.current < computedBest && storedBest > 0;
      prevBestStreakRef.current = computedBest;
      setState((prev) => {
        const current = readRitualsData(prev);
        if ((current.highestStreakWeeks ?? 0) >= computedBest) return prev;
        return {
          ...prev,
          extensions: {
            ...(prev.extensions ?? {}),
            rituals: {
              ...current,
              highestStreakWeeks: computedBest,
            } as unknown as Record<string, unknown>,
          },
        };
      });
      if (celebrate) {
        triggerHaptic('celebrate');
        playSoundEffect('levelup');
        emitFeedback(`New highest streak: ${computedBest} wk`, 'positive');
      }
    }
  }, [
    completedWorkouts,
    emitFeedback,
    expenseData.weekStartsOn,
    isHydrated,
    ritualsData.highestStreakWeeks,
    settingsData.weeklyQuotaDays,
    sleepData.logs,
    state.dailyLogs,
    studyData.sessions,
    todayKey,
    todos,
  ]);
  const todayHealth = useMemo(
    () => healthData.days[todayKey] ?? createEmptyHealthDay(todayKey),
    [healthData.days, todayKey],
  );

  const theme = useMemo(
    () =>
      getPalette(
        settingsData.themeMode,
        settingsData.accentColor ?? 'blue',
        Boolean(settingsData.oledBlack),
      ),
    [settingsData.accentColor, settingsData.oledBlack, settingsData.themeMode],
  );

  const todaySpent = useMemo(() => {
    let total = 0;
    for (const e of expenseData.entries) {
      if (e.dateKey === todayKey && e.kind === 'expense') {
        total += e.amount;
      }
    }
    return Math.round(total * 100) / 100;
  }, [expenseData.entries, todayKey]);

  const value = useMemo<SystemContextValue>(
    () => ({
      state,
      isHydrated,
      todayKey,
      levelProgress,
      todayLog,
      habits,
      restraints,
      bestStreak,
      lastFeedback,
      levelUpEvent,
      dismissLevelUp,
      getQuestStatus,
      getQuestProgress,
      getQuestStreak,
      toggleHabitQuest,
      completeHabitQuest,
      incrementQuestCounter,
      setAntiHabitStatus,
      addQuest,
      updateQuest,
      deleteQuest,
      setPlayerName,
      resetAllData,
      workoutData,
      activeWorkout,
      completedWorkouts,
      toggleWeightUnit,
      startWorkout,
      addExerciseToActiveWorkout,
      removeExerciseFromActiveWorkout,
      addSetToExercise,
      updateSetInExercise,
      cycleSetType,
      setDefaultRestSeconds,
      toggleSetCompleted,
      finishActiveWorkout,
      discardActiveWorkout,
      deleteWorkoutSession,
      saveWorkoutTemplate,
      deleteWorkoutTemplate,
      saveSessionAsTemplate,
      studyData,
      todayStudyMinutes,
      logStudySession,
      deleteStudySession,
      setStudyDailyGoal,
      sleepData,
      logSleep,
      deleteSleepLog,
      setSleepTargetHours,
      expenseData,
      todaySpent,
      logExpenseEntry,
      updateExpenseEntry,
      deleteExpenseEntry,
      toggleRolloverWeeklyBudget,
      saveSavingsGoal,
      contributeToSavingsGoal,
      deleteSavingsGoal,
      setExpenseDailyBudget,
      setWeeklyBudget,
      confirmMonthlyIncome,
      dismissMonthlyIncomeReminder,
      saveRecurringBill,
      deleteRecurringBill,
      markRecurringBillPaid,
      unmarkRecurringBillPaid,
      setWeekStartsOn,
      cycleCurrencySymbol,
      settingsData,
      theme,
      setThemeMode,
      setThemeAccent,
      toggleOledBlack,
      setWeeklyQuotaDays,
      setCloudSyncMeta,
      importBackupState,
      toggleHaptics,
      toggleSounds,
      todos,
      addTodo,
      updateTodo,
      toggleTodo,
      deleteTodo,
      clearCompletedTodos,
      healthData,
      todayHealth,
      updateHealthDay,
      incrementWater,
      setStepGoal,
      setWaterGoal,
      ritualsData,
      saveDailyRitual,
      recordUrgeSurfed,
    }),
    [
      state,
      isHydrated,
      todayKey,
      levelProgress,
      todayLog,
      habits,
      restraints,
      bestStreak,
      lastFeedback,
      levelUpEvent,
      dismissLevelUp,
      getQuestStatus,
      getQuestProgress,
      getQuestStreak,
      toggleHabitQuest,
      completeHabitQuest,
      incrementQuestCounter,
      setAntiHabitStatus,
      addQuest,
      updateQuest,
      deleteQuest,
      setPlayerName,
      resetAllData,
      workoutData,
      activeWorkout,
      completedWorkouts,
      toggleWeightUnit,
      startWorkout,
      addExerciseToActiveWorkout,
      removeExerciseFromActiveWorkout,
      addSetToExercise,
      updateSetInExercise,
      cycleSetType,
      setDefaultRestSeconds,
      toggleSetCompleted,
      finishActiveWorkout,
      discardActiveWorkout,
      deleteWorkoutSession,
      saveWorkoutTemplate,
      deleteWorkoutTemplate,
      saveSessionAsTemplate,
      studyData,
      todayStudyMinutes,
      logStudySession,
      deleteStudySession,
      setStudyDailyGoal,
      sleepData,
      logSleep,
      deleteSleepLog,
      setSleepTargetHours,
      expenseData,
      todaySpent,
      logExpenseEntry,
      updateExpenseEntry,
      deleteExpenseEntry,
      toggleRolloverWeeklyBudget,
      saveSavingsGoal,
      contributeToSavingsGoal,
      deleteSavingsGoal,
      setExpenseDailyBudget,
      setWeeklyBudget,
      confirmMonthlyIncome,
      dismissMonthlyIncomeReminder,
      saveRecurringBill,
      deleteRecurringBill,
      markRecurringBillPaid,
      unmarkRecurringBillPaid,
      setWeekStartsOn,
      cycleCurrencySymbol,
      settingsData,
      theme,
      setThemeMode,
      setThemeAccent,
      toggleOledBlack,
      setWeeklyQuotaDays,
      setCloudSyncMeta,
      importBackupState,
      toggleHaptics,
      toggleSounds,
      todos,
      addTodo,
      updateTodo,
      toggleTodo,
      deleteTodo,
      clearCompletedTodos,
      healthData,
      todayHealth,
      updateHealthDay,
      incrementWater,
      setStepGoal,
      setWaterGoal,
      ritualsData,
      saveDailyRitual,
      recordUrgeSurfed,
    ],
  );

  return React.createElement(SystemContext.Provider, { value }, children);
}

export function useSystemStore(): SystemContextValue {
  const ctx = useContext(SystemContext);
  if (!ctx) {
    throw new Error('useSystemStore must be used inside a <SystemProvider>.');
  }
  return ctx;
}
