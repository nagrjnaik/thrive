import type { DailyLog, StatKey, StudySession, SleepLog, TodoItem, WorkoutSession } from '@/types/system';

export const DEFAULT_WEEKLY_QUOTA = 5;

/**
 * Meaningful real-life pillar labels (preserves internal storage keys for compatibility).
 */
export const LIFE_PILLARS: Record<
  StatKey,
  { key: StatKey; label: string; shortLabel: string }
> = {
  STR: { key: 'STR', label: 'Body', shortLabel: 'Body' },
  INT: { key: 'INT', label: 'Mind', shortLabel: 'Mind' },
  VIT: { key: 'VIT', label: 'Health', shortLabel: 'Health' },
  DIS: { key: 'DIS', label: 'Habits', shortLabel: 'Habits' },
  FIN: { key: 'FIN', label: 'Money', shortLabel: 'Money' },
};

export interface StreakStageInfo {
  stage: 0 | 1 | 2 | 3 | 4 | 5;
  label: string;
  minWeeks: number;
  nextStageWeeks: number | null;
  primaryColor: string;
  secondaryColor: string;
}

export const STREAK_STAGES: StreakStageInfo[] = [
  { stage: 0, label: 'Spark', minWeeks: 0, nextStageWeeks: 1, primaryColor: '#94A3B8', secondaryColor: '#CBD5E1' },
  { stage: 1, label: 'Ember', minWeeks: 1, nextStageWeeks: 3, primaryColor: '#F59E0B', secondaryColor: '#FCD34D' },
  { stage: 2, label: 'Steady', minWeeks: 3, nextStageWeeks: 6, primaryColor: '#F97316', secondaryColor: '#FBBF24' },
  { stage: 3, label: 'Bright', minWeeks: 6, nextStageWeeks: 12, primaryColor: '#EA580C', secondaryColor: '#F59E0B' },
  { stage: 4, label: 'Blaze', minWeeks: 12, nextStageWeeks: 24, primaryColor: '#E11D48', secondaryColor: '#FB923C' },
  { stage: 5, label: 'Beacon', minWeeks: 24, nextStageWeeks: null, primaryColor: '#D97706', secondaryColor: '#FEF08A' },
];

export function getStreakStage(weekStreak: number): StreakStageInfo {
  const safe = Math.max(0, Math.floor(weekStreak));
  let matched = STREAK_STAGES[0];
  for (const info of STREAK_STAGES) {
    if (safe >= info.minWeeks) matched = info;
  }
  return matched;
}

/**
 * Formats streak numbers compactly so counters inside circular gauges never overflow.
 */
export function formatCompactStreak(value: number): string {
  const safe = Math.max(0, Math.floor(value));
  if (safe >= 1000) return '999+';
  return String(safe);
}

function parseLocal(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toLocalKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getWeekStart(date: Date, weekStartsOn: 'monday' | 'sunday'): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diff = weekStartsOn === 'monday' ? (day === 0 ? -6 : 1 - day) : -day;
  d.setDate(d.getDate() + diff);
  return d;
}

export interface WeekQuotaDay {
  dateKey: string;
  label: string;
  isActive: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export interface WeeklyQuotaSummary {
  days: WeekQuotaDay[];
  activeThisWeek: number;
  quotaDays: number;
  freeDaysPerWeek: number;
  remainingDays: number;
  remainingFreeDays: number;
  quotaMet: boolean;
  weekStreak: number;
  bestStreakWeeks: number;
  totalActiveDays: number;
  yearActiveDays: number;
  daysLeftInYear: number;
  stage: StreakStageInfo;
  statusMessage: string;
}

/**
 * Collects every local date where the user meaningfully showed up
 * (at least 1 completed habit, avoided restraint, workout, focus session, sleep log, or done task).
 */
export function getActiveDateSet(params: {
  dailyLogs: Record<string, DailyLog>;
  completedWorkouts: WorkoutSession[];
  studySessions: StudySession[];
  sleepLogs: SleepLog[];
  todos: TodoItem[];
}): Set<string> {
  const active = new Set<string>();

  for (const [dateKey, log] of Object.entries(params.dailyLogs)) {
    if (log && (log.completedCount > 0 || log.avoidedCount > 0)) {
      active.add(dateKey);
    }
  }
  for (const w of params.completedWorkouts) {
    if (w.dateKey) active.add(w.dateKey);
  }
  for (const s of params.studySessions) {
    if (s.dateKey) active.add(s.dateKey);
  }
  for (const l of params.sleepLogs) {
    if (l.dateKey) active.add(l.dateKey);
  }
  for (const t of params.todos) {
    if (t.completed && t.completedDateKey) active.add(t.completedDateKey);
  }

  return active;
}

/**
 * Computes weekly streak progress (default 5 active days/week with 2 free rest days).
 * Preserves the streak through last week while the current week is still in progress,
 * resets to 0 if a completed week misses the quota, and computes the all-time highest streak.
 */
export function computeWeeklyQuota(params: {
  todayKey: string;
  activeDates: Set<string>;
  quotaDays?: number;
  weekStartsOn?: 'monday' | 'sunday';
}): WeeklyQuotaSummary {
  const quotaDays = Math.min(7, Math.max(1, Math.round(params.quotaDays ?? DEFAULT_WEEKLY_QUOTA)));
  const freeDaysPerWeek = Math.max(0, 7 - quotaDays);
  const weekStartsOn = params.weekStartsOn ?? 'monday';
  const today = parseLocal(params.todayKey);
  const startOfThisWeek = getWeekStart(today, weekStartsOn);

  const dayNames =
    weekStartsOn === 'monday'
      ? ['M', 'T', 'W', 'T', 'F', 'S', 'S']
      : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  const days: WeekQuotaDay[] = [];
  let activeThisWeek = 0;
  let missedPastDays = 0;

  for (let i = 0; i < 7; i++) {
    const d = new Date(startOfThisWeek);
    d.setDate(startOfThisWeek.getDate() + i);
    const key = toLocalKey(d);
    const isActive = params.activeDates.has(key);
    const isToday = key === params.todayKey;
    const isFuture = key > params.todayKey;
    if (isActive) activeThisWeek += 1;
    else if (!isFuture && !isToday) missedPastDays += 1;

    days.push({
      dateKey: key,
      label: dayNames[i],
      isActive,
      isToday,
      isFuture,
    });
  }

  const quotaMet = activeThisWeek >= quotaDays;
  const remainingDays = Math.max(0, quotaDays - activeThisWeek);
  const remainingFreeDays = Math.max(0, freeDaysPerWeek - missedPastDays);

  // Count consecutive weeks meeting >= quotaDays (resets cleanly to 0 if last week missed quota).
  let weekStreak = quotaMet ? 1 : 0;
  for (let w = 1; w <= 520; w++) {
    const wStart = new Date(startOfThisWeek);
    wStart.setDate(startOfThisWeek.getDate() - w * 7);
    let count = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(wStart);
      d.setDate(wStart.getDate() + i);
      if (params.activeDates.has(toLocalKey(d))) count += 1;
    }
    if (count >= quotaDays) {
      weekStreak += 1;
    } else {
      break;
    }
  }

  // Compute all-time highest consecutive weekly streak across all logged weeks.
  const weekCounts = new Map<string, number>();
  for (const key of params.activeDates) {
    const ws = toLocalKey(getWeekStart(parseLocal(key), weekStartsOn));
    weekCounts.set(ws, (weekCounts.get(ws) ?? 0) + 1);
  }
  const qualifyingWeekStarts = [...weekCounts.entries()]
    .filter(([, count]) => count >= quotaDays)
    .map(([wk]) => wk)
    .sort();

  let bestStreakWeeks = weekStreak;
  let running = 0;
  let prevWeekTime: number | null = null;
  const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

  for (const wk of qualifyingWeekStarts) {
    const curTime = parseLocal(wk).getTime();
    if (prevWeekTime !== null && Math.round((curTime - prevWeekTime) / WEEK_MS) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreakWeeks) bestStreakWeeks = running;
    prevWeekTime = curTime;
  }

  // Yearly consistency count
  const yearPrefix = params.todayKey.slice(0, 4);
  let yearActiveDays = 0;
  for (const key of params.activeDates) {
    if (key.startsWith(yearPrefix)) yearActiveDays += 1;
  }

  const endOfYear = new Date(today.getFullYear(), 11, 31);
  const daysLeftInYear = Math.max(
    0,
    Math.ceil((endOfYear.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)),
  );

  const stage = getStreakStage(weekStreak);

  let statusMessage: string;
  if (quotaMet) {
    statusMessage =
      activeThisWeek === 7
        ? 'Perfect 7/7 week. Remarkable consistency.'
        : `${quotaDays}-day goal met (${activeThisWeek}/7). Enjoy your free rest days.`;
  } else if (remainingDays === 1) {
    statusMessage = '1 more active day locks in this week’s streak.';
  } else if (freeDaysPerWeek > 0) {
    statusMessage = `${remainingDays} more days this week · ${remainingFreeDays} free buffer ${
      remainingFreeDays === 1 ? 'day' : 'days'
    } left.`;
  } else {
    statusMessage = `${remainingDays} more days to complete your ${quotaDays}-day goal.`;
  }

  return {
    days,
    activeThisWeek,
    quotaDays,
    freeDaysPerWeek,
    remainingDays,
    remainingFreeDays,
    quotaMet,
    weekStreak,
    bestStreakWeeks,
    totalActiveDays: params.activeDates.size,
    yearActiveDays,
    daysLeftInYear,
    stage,
    statusMessage,
  };
}

/**
 * Computes weekly log counts across the 5 real-life pillars (Body, Mind, Health, Habits, Money).
 */
export function computeWeeklyPillarCounts(params: {
  weekDateKeys: string[];
  dailyLogs: Record<string, DailyLog>;
  completedWorkouts: WorkoutSession[];
  studySessions: StudySession[];
  sleepLogs: SleepLog[];
  expenseCountThisWeek: number;
  todos: TodoItem[];
}): Record<StatKey, number> {
  const valid = new Set(params.weekDateKeys);
  const counts: Record<StatKey, number> = { STR: 0, INT: 0, VIT: 0, DIS: 0, FIN: 0 };

  for (const key of valid) {
    const log = params.dailyLogs[key];
    if (!log) continue;
    for (const entry of Object.values(log.quests)) {
      if (entry.status === 'completed' || entry.status === 'avoided') {
        counts[entry.stat] = (counts[entry.stat] ?? 0) + 1;
      }
    }
  }

  for (const w of params.completedWorkouts) {
    if (valid.has(w.dateKey)) counts[w.stat] += 1;
  }
  for (const s of params.studySessions) {
    if (valid.has(s.dateKey)) counts[s.stat] += 1;
  }
  for (const l of params.sleepLogs) {
    if (valid.has(l.dateKey)) counts.VIT += 1;
  }
  for (const t of params.todos) {
    if (t.completed && t.completedDateKey && valid.has(t.completedDateKey)) {
      counts[t.stat] += 1;
    }
  }
  counts.FIN += params.expenseCountThisWeek;

  return counts;
}
