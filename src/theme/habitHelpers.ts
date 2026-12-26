import type { DailyLog, StatKey, StudySession, SleepLog, TodoItem, WorkoutSession } from '@/types/system';

export const DEFAULT_WEEKLY_QUOTA = 5;

/**
 * Meaningful real-life pillar labels (replaces RPG STR/INT/VIT/DIS/FIN in the UI
 * while preserving the underlying storage keys for full backwards compatibility).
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
  remainingDays: number;
  quotaMet: boolean;
  weekStreak: number;
  totalActiveDays: number;
  yearActiveDays: number;
  daysLeftInYear: number;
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
 * Computes weekly quota progress (default 5/7 days per week) and consecutive weekly streak.
 * Preserves the streak through last week while the current week is still in progress.
 */
export function computeWeeklyQuota(params: {
  todayKey: string;
  activeDates: Set<string>;
  quotaDays?: number;
  weekStartsOn?: 'monday' | 'sunday';
}): WeeklyQuotaSummary {
  const quotaDays = Math.min(7, Math.max(1, Math.round(params.quotaDays ?? DEFAULT_WEEKLY_QUOTA)));
  const weekStartsOn = params.weekStartsOn ?? 'monday';
  const today = parseLocal(params.todayKey);
  const startOfThisWeek = getWeekStart(today, weekStartsOn);

  const dayNames =
    weekStartsOn === 'monday'
      ? ['M', 'T', 'W', 'T', 'F', 'S', 'S']
      : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  const days: WeekQuotaDay[] = [];
  let activeThisWeek = 0;

  for (let i = 0; i < 7; i++) {
    const d = new Date(startOfThisWeek);
    d.setDate(startOfThisWeek.getDate() + i);
    const key = toLocalKey(d);
    const isActive = params.activeDates.has(key);
    const isToday = key === params.todayKey;
    const isFuture = key > params.todayKey;
    if (isActive) activeThisWeek += 1;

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

  // Count consecutive weeks meeting >= quotaDays
  let weekStreak = quotaMet ? 1 : 0;
  for (let w = 1; w <= 104; w++) {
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

  let statusMessage: string;
  if (quotaMet) {
    statusMessage =
      activeThisWeek === 7
        ? 'Perfect 7/7 week. Remarkable discipline.'
        : `Weekly goal hit (${activeThisWeek}/${quotaDays} days). Keep it steady.`;
  } else {
    statusMessage =
      remainingDays === 1
        ? '1 more active day completes this week’s quota.'
        : `${remainingDays} more days to complete your ${quotaDays}-day weekly goal.`;
  }

  return {
    days,
    activeThisWeek,
    quotaDays,
    remainingDays,
    quotaMet,
    weekStreak,
    totalActiveDays: params.activeDates.size,
    yearActiveDays,
    daysLeftInYear,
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
