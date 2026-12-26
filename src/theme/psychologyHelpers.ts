import type { DailyLog, DailyRitualEntry, Quest } from '@/types/system';

export interface MomentumBreakdown {
  score: number; // 0..100
  habitsRatio: number; // 0..1
  moveFocusRatio: number; // 0..1
  label: string;
  sublabel: string;
}

/**
 * Pure behavioral-science Daily Momentum Score (0-100).
 * Incorporates Endowed Progress: a small ritual check-in or first habit
 * immediately rewards momentum to trigger the Zeigarnik completion drive.
 */
export function computeDailyMomentum(params: {
  completedHabits: number;
  totalHabits: number;
  avoidedRestraints: number;
  totalRestraints: number;
  slippedRestraints: number;
  hasWorkoutToday: boolean;
  stepsToday: number;
  stepGoal: number;
  studyMinutesToday: number;
  studyGoalMinutes: number;
  hasSleepToday: boolean;
  ritual?: DailyRitualEntry;
}): MomentumBreakdown {
  const habitPart =
    params.totalHabits > 0
      ? Math.min(1, params.completedHabits / params.totalHabits)
      : params.hasWorkoutToday || params.studyMinutesToday > 0
        ? 0.6
        : 0;

  const restraintPart =
    params.totalRestraints > 0
      ? Math.min(1, params.avoidedRestraints / params.totalRestraints)
      : 0.5;

  const stepRatio =
    params.stepGoal > 0 ? Math.min(1, params.stepsToday / params.stepGoal) : 0;
  const movePart = params.hasWorkoutToday ? 1 : stepRatio;

  const focusPart =
    params.studyGoalMinutes > 0
      ? Math.min(1, params.studyMinutesToday / params.studyGoalMinutes)
      : 0;

  const moveFocusRatio = Math.min(1, movePart * 0.55 + focusPart * 0.45);
  const sleepPart = params.hasSleepToday ? 1 : 0;
  const ritualPart =
    params.ritual && (params.ritual.mood || params.ritual.intention || params.ritual.eveningWin)
      ? 1
      : 0;

  const raw =
    habitPart * 44 +
    restraintPart * 14 +
    moveFocusRatio * 24 +
    sleepPart * 10 +
    ritualPart * 8;

  const penalty = Math.min(12, params.slippedRestraints * 4);
  const score = Math.max(0, Math.min(100, Math.round(raw - penalty)));

  let label = 'Fresh start';
  let sublabel = 'One small tap sets the day in motion.';
  if (score >= 90) {
    label = 'Unstoppable';
    sublabel = 'Peak daily alignment achieved.';
  } else if (score >= 70) {
    label = 'In flow';
    sublabel = 'Strong momentum — finish the last loop cleanly.';
  } else if (score >= 45) {
    label = 'Building';
    sublabel = 'You’re past halfway. Keep the rhythm light.';
  } else if (score >= 15) {
    label = 'Started';
    sublabel = 'The hardest part is over — momentum is alive.';
  }

  return {
    score,
    habitsRatio: Math.min(
      1,
      params.totalHabits + params.totalRestraints > 0
        ? (params.completedHabits + params.avoidedRestraints) /
            (params.totalHabits + params.totalRestraints)
        : 0,
    ),
    moveFocusRatio,
    label,
    sublabel,
  };
}

export interface GraceShieldStatus {
  shieldsAvailable: number; // 0..3 banked from 6/7 or 7/7 weeks
  maxShields: number;
  savedLastWeek: boolean;
  protectedStreakWeeks: number;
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

/**
 * Computes compassionate Grace Shields earned from 6/7 or 7/7 weeks.
 * Prevents the "what-the-hell effect" when one busy week falls 1 day short.
 */
export function computeGraceBank(params: {
  todayKey: string;
  activeDates: Set<string>;
  quotaDays?: number;
  weekStartsOn?: 'monday' | 'sunday';
  maxShields?: number;
}): GraceShieldStatus {
  const quotaDays = Math.min(7, Math.max(1, Math.round(params.quotaDays ?? 5)));
  const maxShields = params.maxShields ?? 3;
  const weekStartsOn = params.weekStartsOn ?? 'monday';
  const startOfThisWeek = getWeekStart(parseLocal(params.todayKey), weekStartsOn);

  const bonusThreshold = Math.min(7, quotaDays + 1);

  // Walk oldest → newest across the past 16 completed weeks to accumulate/spend shields
  let bank = 0;
  let streak = 0;
  let savedLastWeek = false;

  for (let w = 16; w >= 1; w--) {
    const wStart = new Date(startOfThisWeek);
    wStart.setDate(startOfThisWeek.getDate() - w * 7);
    let count = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(wStart);
      d.setDate(wStart.getDate() + i);
      if (params.activeDates.has(toLocalKey(d))) count += 1;
    }

    if (count >= quotaDays) {
      streak += 1;
      if (count >= bonusThreshold && bank < maxShields) {
        bank += 1;
      }
      if (w === 1) savedLastWeek = false;
    } else if (count >= Math.max(1, quotaDays - 1) && bank > 0 && streak > 0) {
      // Spend 1 shield compassionately to protect streak on a near-miss week
      bank -= 1;
      streak += 1;
      if (w === 1) savedLastWeek = true;
    } else {
      streak = 0;
      if (w === 1) savedLastWeek = false;
    }
  }

  // Count current week if quota is already met
  let thisWeekCount = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(startOfThisWeek);
    d.setDate(startOfThisWeek.getDate() + i);
    if (params.activeDates.has(toLocalKey(d))) thisWeekCount += 1;
  }
  if (thisWeekCount >= quotaDays) {
    streak += 1;
    if (thisWeekCount >= bonusThreshold && bank < maxShields) {
      bank += 1;
    }
  }

  return {
    shieldsAvailable: bank,
    maxShields,
    savedLastWeek,
    protectedStreakWeeks: streak,
  };
}

/**
 * Picks the single highest-leverage unfinished habit (reduces decision fatigue — Hick's Law).
 */
export function getSmartNextHabit(
  habits: Quest[],
  todayLog: DailyLog,
): Quest | null {
  const pending = habits.filter((q) => todayLog.quests[q.id]?.status !== 'completed');
  if (pending.length === 0) return null;
  // Prefer tiny-version or quick check habits first to build instant momentum.
  const quick = pending.find((q) => Boolean(q.tinyVersion) || q.trackingMode !== 'timer');
  return quick ?? pending[0];
}

const IDENTITY_PRINCIPLES = [
  'Every completed rep is a quiet vote for who you are becoming.',
  'Two minutes on a hard day beats zero minutes waiting for motivation.',
  'Reduce the friction to start. Momentum takes care of the rest.',
  'Notice the urge, let it crest for 90 seconds, watch it fade.',
  'Consistency across weeks reshapes identity faster than intensity.',
  'Never miss twice: a calm reset beats a perfect streak.',
  'Stack new habits right after an anchor you already do every day.',
];

export function getDailyPrinciple(dateKey: string): string {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) % 100000;
  }
  return IDENTITY_PRINCIPLES[hash % IDENTITY_PRINCIPLES.length];
}

export function getIdentityEcho(params: {
  activeThisWeek: number;
  quotaDays: number;
  weekStreak: number;
  urgesSurfed: number;
  dateKey: string;
}): string {
  if (params.urgesSurfed >= 3 && params.activeThisWeek >= 1) {
    return `${params.urgesSurfed} urges surfed — you’re training impulse control like a muscle.`;
  }
  if (params.activeThisWeek >= params.quotaDays) {
    return `Promise kept ${params.activeThisWeek} days this week. That’s who you are now.`;
  }
  if (params.weekStreak >= 2) {
    return `${params.weekStreak} straight weeks on target. Quiet reliability compounds fast.`;
  }
  return getDailyPrinciple(params.dateKey);
}

export const DEFAULT_RITUAL_TIME_EVENING_HOUR = 17;
