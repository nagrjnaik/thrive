export type StatKey = 'STR' | 'INT' | 'VIT' | 'DIS' | 'FIN';

export type PlayerStats = Record<StatKey, number>;

export type RankTier =
  | 'BRONZE'
  | 'SILVER'
  | 'GOLD'
  | 'PLATINUM'
  | 'EMERALD'
  | 'DIAMOND'
  | 'MASTER';

export interface RankInfo {
  tier: RankTier;
  title: string;
  minLevel: number;
  color: string;
  glowColor: string;
  gradient: [string, string];
  badgeBg: string;
}

export type QuestKind = 'habit' | 'anti_habit';

export type QuestTrackingMode = 'check' | 'timer' | 'counter';

export type QuestStatus = 'none' | 'completed' | 'avoided' | 'slipped';

export interface Quest {
  id: string;
  title: string;
  description?: string;
  kind: QuestKind;
  stat: StatKey;
  xpReward: number;
  /** XP deducted when an anti-habit is marked as slipped (positive integer). */
  penaltyXp: number;
  /** Local YYYY-MM-DD creation date. */
  createdAt: string;
  archived?: boolean;
  /** Optional tracking mode for habit quests: plain check, countdown timer, or counter. */
  trackingMode?: QuestTrackingMode;
  /** Target duration in minutes when trackingMode === 'timer'. */
  targetMinutes?: number;
  /** Target count when trackingMode === 'counter'. */
  targetCount?: number;
  /** Short unit label for counter mode (e.g. 'glasses', 'pages', 'reps'). */
  unitLabel?: string;
  /** Implementation-intention trigger cue (e.g. 'After morning coffee'). */
  cue?: string;
  /** Optional BJ Fogg 2-minute minimum starter (e.g. 'Read 2 pages'). */
  tinyVersion?: string;
}

export interface QuestLogEntry {
  questId: string;
  status: Exclude<QuestStatus, 'none'>;
  /** Signed XP change applied to totalXp (reversible on undo). */
  xpDelta: number;
  stat: StatKey;
  /** Signed stat point change applied to stats[stat] (reversible on undo). */
  statDelta: number;
  updatedAt: string;
}

export interface DailyLog {
  /** Local timezone YYYY-MM-DD key. */
  dateKey: string;
  quests: Record<string, QuestLogEntry>;
  /** Current counter progress keyed by questId for counter-mode quests. */
  questProgress?: Record<string, number>;
  xpEarned: number;
  xpPenalty: number;
  completedCount: number;
  avoidedCount: number;
  slippedCount: number;
}

/**
 * Extensible slot for future modules (Workout, Study, Sleep, Expenses)
 * without requiring schema migrations later.
 */
export type ModuleExtensionData = Record<string, unknown>;

export interface PlayerState {
  version: number;
  playerName: string;
  totalXp: number;
  stats: PlayerStats;
  quests: Quest[];
  /** Daily logs keyed by local YYYY-MM-DD. */
  dailyLogs: Record<string, DailyLog>;
  lastActiveDate: string | null;
  extensions?: Record<string, ModuleExtensionData>;
}

export interface LevelProgress {
  level: number;
  currentXp: number;
  xpForNextLevel: number;
  totalXpForCurrentLevel: number;
  progress: number;
  rank: RankInfo;
  nextRank: RankInfo | null;
  levelsToNextRank: number | null;
}

export interface SystemInsight {
  headline: string;
  subtext: string;
  badge: string;
  accent: string;
}

export interface CreateQuestInput {
  title: string;
  description?: string;
  kind: QuestKind;
  stat: StatKey;
  xpReward: number;
  penaltyXp?: number;
  trackingMode?: QuestTrackingMode;
  targetMinutes?: number;
  targetCount?: number;
  unitLabel?: string;
  cue?: string;
  tinyVersion?: string;
}

export interface ActionFeedback {
  id: number;
  label: string;
  tone: 'positive' | 'negative' | 'neutral';
}

export interface UpdateQuestInput {
  title: string;
  description?: string;
  kind: QuestKind;
  stat: StatKey;
  xpReward: number;
  penaltyXp?: number;
  trackingMode?: QuestTrackingMode;
  targetMinutes?: number;
  targetCount?: number;
  unitLabel?: string;
  cue?: string;
  tinyVersion?: string;
}

export interface LevelUpEvent {
  newLevel: number;
  rank: RankInfo;
  rankedUp: boolean;
}

// ---------------------------------------------------------------------------
// Module 2: Workout & Training Tracker
// ---------------------------------------------------------------------------

export type MuscleGroup =
  | 'Push'
  | 'Pull'
  | 'Legs'
  | 'Core'
  | 'Cardio'
  | 'Full Body';

export type WeightUnit = 'kg' | 'lb';

export type SetType = 'W' | 'N' | 'F' | 'D';

export interface WorkoutSet {
  id: string;
  reps: number;
  weight: number;
  completed: boolean;
  setType?: SetType;
  rpe?: number;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  sets: WorkoutSet[];
}

export interface WorkoutSession {
  id: string;
  /** Local timezone YYYY-MM-DD key. */
  dateKey: string;
  title: string;
  stat: 'STR' | 'VIT';
  exercises: WorkoutExercise[];
  createdAt: string;
  completedAt?: string;
  xpAwarded: number;
  statDeltaAwarded: number;
}

export interface PersonalRecord {
  weight: number;
  reps: number;
  dateKey: string;
}

export interface WorkoutExtensionData {
  sessions: WorkoutSession[];
  /** Custom user-saved workout templates (no hardcoded defaults). */
  savedTemplates?: WorkoutTemplate[];
  /** Keyed by lowercased trimmed exercise name. */
  personalRecords: Record<string, PersonalRecord>;
  weightUnit: WeightUnit;
  defaultRestSeconds?: number;
}

export interface WorkoutTemplateExercise {
  name: string;
  muscleGroup: MuscleGroup;
  defaultSets: number;
  defaultReps: number;
  defaultWeight: number;
}

export interface WorkoutTemplate {
  id: string;
  title: string;
  focus: string;
  stat: 'STR' | 'VIT';
  estimatedMinutes: number;
  exercises: WorkoutTemplateExercise[];
}

// ---------------------------------------------------------------------------
// Module 3: Study & Deep Work Focus
// ---------------------------------------------------------------------------

export type StudyCategory =
  | 'Deep Work'
  | 'Reading'
  | 'Coding'
  | 'Exam Prep'
  | 'Skill';

export interface StudySession {
  id: string;
  /** Local timezone YYYY-MM-DD key. */
  dateKey: string;
  subject: string;
  category: StudyCategory;
  durationMinutes: number;
  completedAt: string;
  stat: 'INT' | 'DIS';
  xpAwarded: number;
  statDeltaAwarded: number;
}

export interface StudyExtensionData {
  sessions: StudySession[];
  dailyGoalMinutes: number;
}

// ---------------------------------------------------------------------------
// Module 4: Sleep & Recovery Tracker
// ---------------------------------------------------------------------------

export type SleepQuality = 1 | 2 | 3 | 4 | 5;

export interface SleepLog {
  id: string;
  /** Local timezone YYYY-MM-DD key (wake-up date). */
  dateKey: string;
  durationHours: number;
  quality: SleepQuality;
  note?: string;
  updatedAt: string;
  xpAwarded: number;
  statDeltaAwarded: number;
}

export interface SleepExtensionData {
  logs: SleepLog[];
  targetHours: number;
}

// ---------------------------------------------------------------------------
// Module 5: Expenses & Finance Tracker
// ---------------------------------------------------------------------------

export type ExpenseKind = 'expense' | 'income' | 'investment' | 'savings' | 'bill';

export type ExpenseCategory =
  | 'Food'
  | 'Transport'
  | 'Bills'
  | 'Shopping'
  | 'Health'
  | 'Entertainment'
  | 'SIP / Mutual Fund'
  | 'Stocks'
  | 'Emergency Fund'
  | 'Goal Savings'
  | 'Rent'
  | 'Utilities'
  | 'Subscription'
  | 'Salary'
  | 'Other';

export interface RecurringBillTemplate {
  id: string;
  name: string;
  amount: number;
  /** Short custom tag, e.g. "Wi-Fi", "Home", "OTT". */
  tag: string;
  dueDay: number;
}

export type PaymentMethod = 'UPI' | 'Card' | 'Cash' | 'Bank';

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  savedAmount: number;
  createdAt: string;
}

export interface ExpenseEntry {
  id: string;
  /** Local timezone YYYY-MM-DD key. */
  dateKey: string;
  title: string;
  amount: number;
  kind: ExpenseKind;
  category: ExpenseCategory;
  /** Optional custom short tag (great for Bills like "Electricity", "Wi-Fi"). */
  tag?: string;
  /** Optional payment source for cash/UPI/card tracking. */
  paymentMethod?: PaymentMethod;
  /** Optional link to recurringBillTemplate id when marked paid. */
  recurringBillId?: string;
  createdAt: string;
  xpAwarded: number;
  statDeltaAwarded: number;
}

export interface ExpenseExtensionData {
  entries: ExpenseEntry[];
  /** Legacy daily budget kept for backwards compatibility. */
  dailyBudget: number;
  /** Custom weekly spending allowance (e.g. 2000). */
  weeklyBudget: number;
  /** Carry unused positive balance from last week into this week's allowance. */
  rolloverWeeklyBudget?: boolean;
  /** User-created financial / savings target goals. */
  savingsGoals?: SavingsGoal[];
  /** Expected monthly income for 1st-of-month reminder & quick-log. */
  monthlyIncome: number;
  /** Actual confirmed monthly income keyed by YYYY-MM. */
  monthlyIncomeByMonth: Record<string, number>;
  /** YYYY-MM where user dismissed the monthly income prompt banner. */
  dismissedIncomeReminderMonth?: string;
  /** User-saved recurring bills with custom tags & due days. */
  recurringBills: RecurringBillTemplate[];
  currencySymbol: string;
  weekStartsOn: 'monday' | 'sunday';
}

// ---------------------------------------------------------------------------
// App Preferences & Theme Settings
// ---------------------------------------------------------------------------

export type ThemeMode = 'dark' | 'light';

export type ThemeAccent = 'blue' | 'tangerine' | 'sage' | 'lavender' | 'coral';

export interface CloudSyncMeta {
  provider: 'google_drive';
  lastSyncedAt?: string;
  lastFileId?: string;
  clientId?: string;
  connectedEmail?: string;
}

export interface SettingsExtensionData {
  themeMode: ThemeMode;
  accentColor?: ThemeAccent;
  /** Pure #000000 AMOLED canvas when Dark mode is enabled. */
  oledBlack?: boolean;
  /** Weekly active-day quota for streak (default: 5 days/week). */
  weeklyQuotaDays?: number;
  hapticsEnabled: boolean;
  soundsEnabled: boolean;
  cloudSync?: CloudSyncMeta;
}

// ---------------------------------------------------------------------------
// One-Off To-Do Tasks
// ---------------------------------------------------------------------------

export type TodoPriority = 'low' | 'medium' | 'high';

export interface TodoItem {
  id: string;
  title: string;
  notes?: string;
  priority: TodoPriority;
  /** Optional local YYYY-MM-DD due date. */
  dueDate?: string;
  stat: StatKey;
  xpReward: number;
  completed: boolean;
  completedAt?: string;
  completedDateKey?: string;
  statDeltaApplied: number;
  createdAt: string;
}

export interface CreateTodoInput {
  title: string;
  notes?: string;
  priority: TodoPriority;
  dueDate?: string;
  stat: StatKey;
}

// ---------------------------------------------------------------------------
// Daily Body & Activity Tracker (Steps, Water, Weight, Health Connect)
// ---------------------------------------------------------------------------

export interface HealthMetricsDay {
  dateKey: string;
  steps: number;
  activeCalories: number;
  waterGlasses: number;
  heartRateAvg?: number;
  weightKg?: number;
  source: 'manual' | 'health_connect';
  updatedAt: string;
}

export interface HealthExtensionData {
  days: Record<string, HealthMetricsDay>;
  stepGoal: number;
  waterGoal: number;
  connected: boolean;
}

// ---------------------------------------------------------------------------
// Behavioral Science Rituals (Mood, Intention, Reflection, Urge Surfing)
// ---------------------------------------------------------------------------

export type MoodKey = 'energized' | 'calm' | 'focused' | 'tired';

export interface DailyRitualEntry {
  dateKey: string;
  mood?: MoodKey;
  intention?: string;
  eveningWin?: string;
  gratitude?: string;
  updatedAt: string;
}

export interface RitualsExtensionData {
  days: Record<string, DailyRitualEntry>;
  urgesSurfed: number;
  graceShieldsCap?: number;
  /** All-time highest consecutive weekly streak (persisted even after a reset). */
  highestStreakWeeks?: number;
}






