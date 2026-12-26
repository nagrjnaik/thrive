import { getLocalDateKey } from '@/theme/systemTheme';
import type { ExpenseEntry } from '@/types/system';

export function getMonthKey(dateKey: string): string {
  return dateKey.slice(0, 7); // YYYY-MM
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

export function getDayOfMonth(dateKey: string): number {
  const parts = dateKey.split('-').map(Number);
  return parts[2] || 1;
}

export interface WeekWindow {
  startKey: string;
  endKey: string;
  dateKeys: string[];
  dayLabels: string[];
  daysElapsedIncludingToday: number;
  daysLeftToReset: number;
  resetLabel: string;
}

const WEEKDAY_INITIAL = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function getWeekWindow(
  todayKey: string,
  weekStartsOn: 'monday' | 'sunday' = 'monday',
): WeekWindow {
  const [y, m, d] = todayKey.split('-').map(Number);
  const today = new Date(y, m - 1, d);
  const dow = today.getDay(); // 0=Sun..6=Sat

  const offset =
    weekStartsOn === 'monday' ? (dow === 0 ? 6 : dow - 1) : dow;

  const start = new Date(y, m - 1, d - offset);
  const dateKeys: string[] = [];
  const dayLabels: string[] = [];

  for (let i = 0; i < 7; i++) {
    const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    dateKeys.push(getLocalDateKey(cur));
    dayLabels.push(WEEKDAY_INITIAL[cur.getDay()]);
  }

  const daysElapsedIncludingToday = offset + 1;
  const daysLeftToReset = 7 - offset; // includes today until reset; e.g. Mon=7, Fri=3, Sun=1

  let resetLabel: string;
  if (daysLeftToReset === 1) {
    resetLabel = 'Resets tonight';
  } else if (daysLeftToReset === 2) {
    resetLabel = '1 day left after today';
  } else {
    resetLabel = `${daysLeftToReset} days to reset`;
  }

  return {
    startKey: dateKeys[0],
    endKey: dateKeys[6],
    dateKeys,
    dayLabels,
    daysElapsedIncludingToday,
    daysLeftToReset,
    resetLabel,
  };
}

export interface MonthlyBreakdown {
  income: number;
  loggedIncomeEntries: number;
  hasExplicitIncome: boolean;
  spends: number;
  bills: number;
  investments: number;
  savings: number;
  totalOutflow: number;
  remaining: number;
  savingsRatePct: number;
  spentPct: number;
}

export function computeMonthlyBreakdown(
  entries: ExpenseEntry[],
  monthKey: string,
  monthlyIncomeByMonth: Record<string, number>,
): MonthlyBreakdown {
  let spends = 0;
  let bills = 0;
  let investments = 0;
  let savings = 0;
  let loggedIncomeEntries = 0;

  for (const e of entries) {
    if (getMonthKey(e.dateKey) !== monthKey) continue;
    if (e.kind === 'expense') spends += e.amount;
    else if (e.kind === 'bill') bills += e.amount;
    else if (e.kind === 'investment') investments += e.amount;
    else if (e.kind === 'savings') savings += e.amount;
    else if (e.kind === 'income') loggedIncomeEntries += e.amount;
  }

  const manualMonthIncome = monthlyIncomeByMonth[monthKey] ?? 0;
  const income = Math.max(manualMonthIncome, loggedIncomeEntries) > 0
    ? manualMonthIncome + loggedIncomeEntries
    : 0;
  const hasExplicitIncome = manualMonthIncome > 0 || loggedIncomeEntries > 0;

  const totalOutflow = spends + bills + investments + savings;
  const remaining = income - totalOutflow;
  const savingsRatePct =
    income > 0 ? Math.round(((investments + savings) / income) * 100) : 0;
  const spentPct =
    income > 0 ? Math.round(((spends + bills) / income) * 100) : 0;

  return {
    income: Math.round(income),
    loggedIncomeEntries: Math.round(loggedIncomeEntries),
    hasExplicitIncome,
    spends: Math.round(spends),
    bills: Math.round(bills),
    investments: Math.round(investments),
    savings: Math.round(savings),
    totalOutflow: Math.round(totalOutflow),
    remaining: Math.round(remaining),
    savingsRatePct,
    spentPct,
  };
}

const MONTH_SHORT_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export interface YearlyMonthSummary {
  monthKey: string;
  monthShort: string;
  income: number;
  spends: number;
  bills: number;
  investments: number;
  savings: number;
  totalOutflow: number;
  remaining: number;
}

export interface YearlyBreakdown {
  year: number;
  months: YearlyMonthSummary[];
  income: number;
  spends: number;
  bills: number;
  investments: number;
  savings: number;
  totalOutflow: number;
  remaining: number;
  wealthRatePct: number;
  avgMonthlySpend: number;
  activeMonthsCount: number;
  highestSpendMonth: YearlyMonthSummary | null;
  lowestSpendMonth: YearlyMonthSummary | null;
  topCategories: Array<{ category: string; amount: number; pct: number }>;
  billTags: Array<{ tag: string; amount: number }>;
}

export function computeYearlyBreakdown(
  entries: ExpenseEntry[],
  year: number,
  monthlyIncomeByMonth: Record<string, number>,
): YearlyBreakdown {
  const yearPrefix = `${year}-`;
  const months: YearlyMonthSummary[] = [];

  let income = 0;
  let spends = 0;
  let bills = 0;
  let investments = 0;
  let savings = 0;
  let activeMonthsCount = 0;

  let highestSpendMonth: YearlyMonthSummary | null = null;
  let lowestSpendMonth: YearlyMonthSummary | null = null;

  for (let m = 0; m < 12; m++) {
    const monthKey = `${year}-${String(m + 1).padStart(2, '0')}`;
    const mb = computeMonthlyBreakdown(entries, monthKey, monthlyIncomeByMonth);
    const summary: YearlyMonthSummary = {
      monthKey,
      monthShort: MONTH_SHORT_NAMES[m],
      income: mb.income,
      spends: mb.spends,
      bills: mb.bills,
      investments: mb.investments,
      savings: mb.savings,
      totalOutflow: mb.totalOutflow,
      remaining: mb.remaining,
    };
    months.push(summary);

    income += mb.income;
    spends += mb.spends;
    bills += mb.bills;
    investments += mb.investments;
    savings += mb.savings;

    const spentPlusBills = mb.spends + mb.bills;
    if (spentPlusBills > 0) {
      activeMonthsCount += 1;
      if (
        !highestSpendMonth ||
        spentPlusBills > highestSpendMonth.spends + highestSpendMonth.bills
      ) {
        highestSpendMonth = summary;
      }
      if (
        !lowestSpendMonth ||
        spentPlusBills < lowestSpendMonth.spends + lowestSpendMonth.bills
      ) {
        lowestSpendMonth = summary;
      }
    }
  }

  const byCategory: Record<string, number> = {};
  const byBillTag: Record<string, number> = {};

  for (const e of entries) {
    if (!e.dateKey.startsWith(yearPrefix)) continue;
    if (e.kind === 'expense' || e.kind === 'bill') {
      byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount;
    }
    if (e.kind === 'bill') {
      const tagKey = (e.tag || e.title || 'Bill').trim();
      byBillTag[tagKey] = (byBillTag[tagKey] ?? 0) + e.amount;
    }
  }

  const totalSpendAndBills = spends + bills;
  const topCategories = Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([category, amount]) => ({
      category,
      amount: Math.round(amount),
      pct: totalSpendAndBills > 0 ? Math.round((amount / totalSpendAndBills) * 100) : 0,
    }));

  const billTags = Object.entries(byBillTag)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([tag, amount]) => ({ tag, amount: Math.round(amount) }));

  const totalOutflow = spends + bills + investments + savings;
  const remaining = income - totalOutflow;
  const wealthRatePct =
    income > 0 ? Math.round(((investments + savings) / income) * 100) : 0;
  const avgMonthlySpend =
    activeMonthsCount > 0 ? Math.round(totalSpendAndBills / activeMonthsCount) : 0;

  return {
    year,
    months,
    income,
    spends,
    bills,
    investments,
    savings,
    totalOutflow,
    remaining,
    wealthRatePct,
    avgMonthlySpend,
    activeMonthsCount,
    highestSpendMonth,
    lowestSpendMonth,
    topCategories,
    billTags,
  };
}

export function formatMoney(amount: number, symbol: string): string {
  const abs = Math.abs(Math.round(amount));
  const sign = amount < 0 ? '-' : '';
  return `${sign}${symbol}${abs.toLocaleString()}`;
}

export function getQuickDeductPresets(weeklyBudget: number): number[] {
  if (weeklyBudget <= 500) return [20, 50, 100, 150];
  if (weeklyBudget <= 3000) return [50, 100, 200, 500];
  if (weeklyBudget <= 10000) return [100, 250, 500, 1000];
  return [250, 500, 1000, 2000];
}

/**
 * Counts how many days in the given month (up through todayKey) had zero
 * discretionary 'expense' entries.
 */
export function countNoSpendDays(
  entries: ExpenseEntry[],
  monthKey: string,
  todayKey: string,
): number {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return 0;
  const daysInMonth = new Date(y, m, 0).getDate();
  const isCurrentMonth = getMonthKey(todayKey) === monthKey;
  const maxDay = isCurrentMonth
    ? Math.min(daysInMonth, getDayOfMonth(todayKey))
    : todayKey < `${monthKey}-01`
      ? 0
      : daysInMonth;

  if (maxDay <= 0) return 0;

  const spendDays = new Set<string>();
  for (const e of entries) {
    if (e.kind === 'expense' && getMonthKey(e.dateKey) === monthKey) {
      spendDays.add(e.dateKey);
    }
  }

  let noSpend = 0;
  for (let d = 1; d <= maxDay; d++) {
    const key = `${monthKey}-${String(d).padStart(2, '0')}`;
    if (!spendDays.has(key)) noSpend += 1;
  }
  return noSpend;
}

/**
 * Detects whether the user is burning through their weekly budget ahead of
 * the elapsed week pace.
 */
export function computeWeeklyPace(
  weekSpent: number,
  effectiveBudget: number,
  daysElapsed: number,
): { isBurningFast: boolean; pctUsed: number; expectedPct: number } {
  if (effectiveBudget <= 0) {
    return { isBurningFast: false, pctUsed: 0, expectedPct: 0 };
  }
  const pctUsed = Math.round((weekSpent / effectiveBudget) * 100);
  const expectedPct = Math.round((Math.min(7, Math.max(1, daysElapsed)) / 7) * 100);
  const isBurningFast =
    pctUsed < 100 &&
    ((pctUsed >= 75 && daysElapsed <= 4) || pctUsed - expectedPct >= 25);
  return { isBurningFast, pctUsed, expectedPct };
}

/**
 * Computes unused positive budget from the immediately preceding week.
 * Returns 0 if the previous week overspent or had no allowance.
 */
export function computePreviousWeekRollover(
  entries: ExpenseEntry[],
  weeklyBudget: number,
  todayKey: string,
  weekStartsOn: 'monday' | 'sunday' = 'monday',
): number {
  if (weeklyBudget <= 0) return 0;
  const current = getWeekWindow(todayKey, weekStartsOn);
  const [y, m, d] = current.startKey.split('-').map(Number);
  const prevEnd = new Date(y, (m || 1) - 1, (d || 1) - 1);
  const prevWindow = getWeekWindow(getLocalDateKey(prevEnd), weekStartsOn);
  const prevSet = new Set(prevWindow.dateKeys);

  let prevSpent = 0;
  let hasAnyHistory = false;
  for (const e of entries) {
    if (e.dateKey < current.startKey) hasAnyHistory = true;
    if (e.kind === 'expense' && prevSet.has(e.dateKey)) {
      prevSpent += e.amount;
    }
  }
  if (!hasAnyHistory) return 0;
  return Math.max(0, Math.round(weeklyBudget - prevSpent));
}

export function maskMoney(
  amount: number,
  symbol: string,
  hidden: boolean,
): string {
  if (hidden) return `${symbol}••••`;
  return formatMoney(amount, symbol);
}
