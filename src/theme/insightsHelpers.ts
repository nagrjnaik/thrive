import { LIFE_PILLARS } from '@/theme/habitHelpers';
import { STAT_KEYS, shiftDateKey } from '@/theme/systemTheme';
import type {
  DailyLog,
  ExpenseEntry,
  HealthMetricsDay,
  SleepLog,
  StatKey,
  StudySession,
  TodoItem,
  WorkoutSession,
} from '@/types/system';

export type InsightPeriod = '7d' | '30d' | 'year';

export interface SeriesBucket {
  label: string;
  current: number;
  previous: number;
}

export interface PillarComparison {
  key: StatKey;
  label: string;
  current: number;
  previous: number;
  delta: number;
}

export interface InsightsReport {
  period: InsightPeriod;
  periodLabel: string;
  compareLabel: string;
  totalActions: number;
  prevTotalActions: number;
  deltaPct: number | null;
  habitsDone: number;
  prevHabitsDone: number;
  habitsDelta: number;
  restraintsHeld: number;
  workouts: number;
  prevWorkouts: number;
  workoutsDelta: number;
  focusMinutes: number;
  prevFocusMinutes: number;
  focusDelta: number;
  sleepAvg: number;
  prevSleepAvg: number;
  sleepDelta: number;
  avgSteps: number;
  incomeTotal: number;
  outflowTotal: number;
  wealthTotal: number;
  savingsRatePct: number;
  dailySeries: SeriesBucket[];
  habitsSparkline: number[];
  focusSparkline: number[];
  pillars: PillarComparison[];
  headline: string;
  tip: string;
}

const MONTH_SHORT = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const WEEKDAY_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function parseDate(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function buildRangeKeys(endKey: string, length: number, offsetDaysBack = 0): string[] {
  const keys: string[] = [];
  for (let i = length - 1; i >= 0; i--) {
    keys.push(shiftDateKey(endKey, i + offsetDaysBack));
  }
  return keys;
}

function countByDateSet(params: {
  keys: Set<string>;
  dailyLogs: Record<string, DailyLog>;
  completedWorkouts: WorkoutSession[];
  studySessions: StudySession[];
  sleepLogs: SleepLog[];
  expenseEntries: ExpenseEntry[];
  todos: TodoItem[];
}) {
  let habitsDone = 0;
  let restraintsHeld = 0;
  let workouts = 0;
  let focusMinutes = 0;
  let sleepSum = 0;
  let sleepCount = 0;
  let incomeTotal = 0;
  let outflowTotal = 0;
  let wealthTotal = 0;
  const pillars: Record<StatKey, number> = { STR: 0, INT: 0, VIT: 0, DIS: 0, FIN: 0 };

  for (const k of params.keys) {
    const log = params.dailyLogs[k];
    if (log) {
      habitsDone += log.completedCount;
      restraintsHeld += log.avoidedCount;
      for (const entry of Object.values(log.quests)) {
        if (entry.status === 'completed' || entry.status === 'avoided') {
          pillars[entry.stat] += 1;
        }
      }
    }
  }

  for (const w of params.completedWorkouts) {
    if (params.keys.has(w.dateKey)) {
      workouts += 1;
      pillars[w.stat] += 1;
    }
  }

  for (const s of params.studySessions) {
    if (params.keys.has(s.dateKey)) {
      focusMinutes += s.durationMinutes;
      pillars[s.stat] += 1;
    }
  }

  for (const l of params.sleepLogs) {
    if (params.keys.has(l.dateKey)) {
      sleepSum += l.durationHours;
      sleepCount += 1;
      pillars.VIT += 1;
    }
  }

  for (const t of params.todos) {
    if (t.completed && t.completedDateKey && params.keys.has(t.completedDateKey)) {
      habitsDone += 1;
      pillars[t.stat] += 1;
    }
  }

  for (const e of params.expenseEntries) {
    if (params.keys.has(e.dateKey)) {
      pillars.FIN += 1;
      if (e.kind === 'income') incomeTotal += e.amount;
      else if (e.kind === 'expense' || e.kind === 'bill') outflowTotal += e.amount;
      else if (e.kind === 'investment' || e.kind === 'savings') wealthTotal += e.amount;
    }
  }

  const sleepAvg = sleepCount > 0 ? Math.round((sleepSum / sleepCount) * 10) / 10 : 0;
  const totalActions =
    habitsDone +
    restraintsHeld +
    workouts +
    params.studySessions.filter((s) => params.keys.has(s.dateKey)).length +
    sleepCount;

  return {
    habitsDone,
    restraintsHeld,
    workouts,
    focusMinutes,
    sleepAvg,
    incomeTotal,
    outflowTotal,
    wealthTotal,
    totalActions,
    pillars,
  };
}

function dayActivityScore(
  key: string,
  dailyLogs: Record<string, DailyLog>,
  workoutsByDate: Map<string, number>,
  studyByDate: Map<string, number>,
  sleepSet: Set<string>,
  todoByDate: Map<string, number>,
): number {
  const log = dailyLogs[key];
  let score = (log?.completedCount ?? 0) + (log?.avoidedCount ?? 0);
  score += workoutsByDate.get(key) ?? 0;
  score += studyByDate.has(key) ? 1 : 0;
  score += sleepSet.has(key) ? 1 : 0;
  score += todoByDate.get(key) ?? 0;
  return score;
}

export function computeInsightsReport(params: {
  period: InsightPeriod;
  todayKey: string;
  dailyLogs: Record<string, DailyLog>;
  completedWorkouts: WorkoutSession[];
  studySessions: StudySession[];
  sleepLogs: SleepLog[];
  expenseEntries: ExpenseEntry[];
  healthDays: Record<string, HealthMetricsDay>;
  todos: TodoItem[];
}): InsightsReport {
  const { period, todayKey } = params;
  const yearNum = Number(todayKey.slice(0, 4));
  const prevYearNum = yearNum - 1;

  // Build date lookup maps once (fast O(N) instead of O(N*D))
  const workoutsByDate = new Map<string, number>();
  for (const w of params.completedWorkouts) {
    workoutsByDate.set(w.dateKey, (workoutsByDate.get(w.dateKey) ?? 0) + 1);
  }
  const studyByDate = new Map<string, number>();
  for (const s of params.studySessions) {
    studyByDate.set(s.dateKey, (studyByDate.get(s.dateKey) ?? 0) + s.durationMinutes);
  }
  const sleepSet = new Set(params.sleepLogs.map((s) => s.dateKey));
  const todoByDate = new Map<string, number>();
  for (const t of params.todos) {
    if (t.completed && t.completedDateKey) {
      todoByDate.set(t.completedDateKey, (todoByDate.get(t.completedDateKey) ?? 0) + 1);
    }
  }

  let curKeys: string[] = [];
  let prevKeys: string[] = [];
  let dailySeries: SeriesBucket[] = [];
  let periodLabel = 'Last 7 days';
  let compareLabel = 'vs previous 7 days';

  if (period === '7d') {
    curKeys = buildRangeKeys(todayKey, 7, 0);
    prevKeys = buildRangeKeys(todayKey, 7, 7);
    dailySeries = curKeys.map((k, idx) => ({
      label: WEEKDAY_SHORT[parseDate(k).getDay()],
      current: dayActivityScore(k, params.dailyLogs, workoutsByDate, studyByDate, sleepSet, todoByDate),
      previous: dayActivityScore(prevKeys[idx], params.dailyLogs, workoutsByDate, studyByDate, sleepSet, todoByDate),
    }));
  } else if (period === '30d') {
    periodLabel = 'Last 30 days';
    compareLabel = 'vs previous 30 days';
    curKeys = buildRangeKeys(todayKey, 30, 0);
    prevKeys = buildRangeKeys(todayKey, 30, 30);
    // 6 clean 5-day buckets for crisp mobile rendering
    for (let b = 0; b < 6; b++) {
      let curSum = 0;
      let prevSum = 0;
      for (let i = 0; i < 5; i++) {
        curSum += dayActivityScore(curKeys[b * 5 + i], params.dailyLogs, workoutsByDate, studyByDate, sleepSet, todoByDate);
        prevSum += dayActivityScore(prevKeys[b * 5 + i], params.dailyLogs, workoutsByDate, studyByDate, sleepSet, todoByDate);
      }
      dailySeries.push({ label: `W${b + 1}`, current: curSum, previous: prevSum });
    }
  } else {
    periodLabel = `${yearNum}`;
    compareLabel = `vs ${prevYearNum}`;
    const curPrefix = `${yearNum}-`;
    const prevPrefix = `${prevYearNum}-`;

    const collectAllKeys = (prefix: string) => {
      const s = new Set<string>();
      for (const k of Object.keys(params.dailyLogs)) if (k.startsWith(prefix)) s.add(k);
      for (const w of params.completedWorkouts) if (w.dateKey.startsWith(prefix)) s.add(w.dateKey);
      for (const st of params.studySessions) if (st.dateKey.startsWith(prefix)) s.add(st.dateKey);
      for (const sl of params.sleepLogs) if (sl.dateKey.startsWith(prefix)) s.add(sl.dateKey);
      for (const e of params.expenseEntries) if (e.dateKey.startsWith(prefix)) s.add(e.dateKey);
      for (const t of params.todos) {
        if (t.completed && t.completedDateKey?.startsWith(prefix)) s.add(t.completedDateKey);
      }
      return Array.from(s);
    };

    curKeys = collectAllKeys(curPrefix);
    prevKeys = collectAllKeys(prevPrefix);

    const curMonthTotals = Array(12).fill(0);
    const prevMonthTotals = Array(12).fill(0);
    for (const k of curKeys) {
      const m = Number(k.slice(5, 7)) - 1;
      if (m >= 0 && m < 12) {
        curMonthTotals[m] += dayActivityScore(k, params.dailyLogs, workoutsByDate, studyByDate, sleepSet, todoByDate);
      }
    }
    for (const k of prevKeys) {
      const m = Number(k.slice(5, 7)) - 1;
      if (m >= 0 && m < 12) {
        prevMonthTotals[m] += dayActivityScore(k, params.dailyLogs, workoutsByDate, studyByDate, sleepSet, todoByDate);
      }
    }
    dailySeries = MONTH_SHORT.map((label, m) => ({
      label,
      current: curMonthTotals[m],
      previous: prevMonthTotals[m],
    }));
  }

  const cur = countByDateSet({
    keys: new Set(curKeys),
    dailyLogs: params.dailyLogs,
    completedWorkouts: params.completedWorkouts,
    studySessions: params.studySessions,
    sleepLogs: params.sleepLogs,
    expenseEntries: params.expenseEntries,
    todos: params.todos,
  });

  const prev = countByDateSet({
    keys: new Set(prevKeys),
    dailyLogs: params.dailyLogs,
    completedWorkouts: params.completedWorkouts,
    studySessions: params.studySessions,
    sleepLogs: params.sleepLogs,
    expenseEntries: params.expenseEntries,
    todos: params.todos,
  });

  const deltaPct =
    prev.totalActions > 0
      ? Math.round(((cur.totalActions - prev.totalActions) / prev.totalActions) * 100)
      : cur.totalActions > 0
        ? 100
        : null;

  // Steps average over current period days that have logged steps
  let stepsSum = 0;
  let stepsCount = 0;
  for (const k of curKeys) {
    const steps = params.healthDays[k]?.steps ?? 0;
    if (steps > 0) {
      stepsSum += steps;
      stepsCount += 1;
    }
  }
  const avgSteps = stepsCount > 0 ? Math.round(stepsSum / stepsCount) : 0;

  // Sparklines (last 7 days always snappy and clear)
  const sparkKeys = buildRangeKeys(todayKey, 7, 0);
  const habitsSparkline = sparkKeys.map(
    (k) => (params.dailyLogs[k]?.completedCount ?? 0) + (todoByDate.get(k) ?? 0),
  );
  const focusSparkline = sparkKeys.map((k) => studyByDate.get(k) ?? 0);

  const pillars: PillarComparison[] = STAT_KEYS.map((key) => ({
    key,
    label: LIFE_PILLARS[key].shortLabel,
    current: cur.pillars[key],
    previous: prev.pillars[key],
    delta: cur.pillars[key] - prev.pillars[key],
  }));

  const sorted = [...pillars].sort((a, b) => b.current - a.current);
  const strongest = sorted[0];
  const weakest = sorted[sorted.length - 1];

  const headline =
    cur.totalActions === 0
      ? 'Start logging to unlock your trends'
      : deltaPct === null
        ? `${cur.totalActions} actions logged this period`
        : deltaPct > 0
          ? `Up ${deltaPct}% ${compareLabel}`
          : deltaPct < 0
            ? `${Math.abs(deltaPct)}% lighter ${compareLabel}`
            : `Matching your pace ${compareLabel}`;

  const tip =
    cur.totalActions === 0
      ? 'Complete one habit, workout, or focus session today to begin tracking progress.'
      : strongest.current > 0 && weakest.current < strongest.current
        ? `${strongest.label} is leading (${strongest.current} logs). Adding a small ${weakest.label} log brings balance.`
        : 'All 5 life areas are moving steadily together. Keep showing up 5 days a week.';

  const savingsRatePct =
    cur.incomeTotal > 0 ? Math.round((cur.wealthTotal / cur.incomeTotal) * 100) : 0;

  return {
    period,
    periodLabel,
    compareLabel,
    totalActions: cur.totalActions,
    prevTotalActions: prev.totalActions,
    deltaPct,
    habitsDone: cur.habitsDone,
    prevHabitsDone: prev.habitsDone,
    habitsDelta: cur.habitsDone - prev.habitsDone,
    restraintsHeld: cur.restraintsHeld,
    workouts: cur.workouts,
    prevWorkouts: prev.workouts,
    workoutsDelta: cur.workouts - prev.workouts,
    focusMinutes: cur.focusMinutes,
    prevFocusMinutes: prev.focusMinutes,
    focusDelta: cur.focusMinutes - prev.focusMinutes,
    sleepAvg: cur.sleepAvg,
    prevSleepAvg: prev.sleepAvg,
    sleepDelta: Math.round((cur.sleepAvg - prev.sleepAvg) * 10) / 10,
    avgSteps,
    incomeTotal: cur.incomeTotal,
    outflowTotal: cur.outflowTotal,
    wealthTotal: cur.wealthTotal,
    savingsRatePct,
    dailySeries,
    habitsSparkline,
    focusSparkline,
    pillars,
    headline,
    tip,
  };
}
