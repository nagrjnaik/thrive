import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  computeMonthlyBreakdown,
  computePreviousWeekRollover,
  computeWeeklyPace,
  computeYearlyBreakdown,
  countNoSpendDays,
  formatMoney,
  getDayOfMonth,
  getMonthKey,
  getQuickDeductPresets,
  getWeekWindow,
  maskMoney,
  shiftMonthKey,
} from '../.test-build/src/theme/financeHelpers.js';
import {
  DARK_PALETTE,
  LIGHT_PALETTE,
  RANKS,
  getDynamicInsight,
  getLevelProgress,
  getLocalDateKey,
  getRankForLevel,
  getXpForNextLevel,
  shiftDateKey,
} from '../.test-build/src/theme/systemTheme.js';
import {
  WORKOUT_TEMPLATES,
  computeSessionVolume,
  countCompletedSets,
  normalizeExerciseKey,
} from '../.test-build/src/theme/workoutTemplates.js';

describe('XP & Rank Progression Engine', () => {
  it('computes linear XP curve correctly', () => {
    assert.equal(getXpForNextLevel(1), 100);
    assert.equal(getXpForNextLevel(2), 145);
    assert.equal(getXpForNextLevel(0), 100);
    assert.equal(getXpForNextLevel(-5), 100);
  });

  it('maps every level boundary to the right rank tier', () => {
    assert.equal(getRankForLevel(1).rank.tier, 'BRONZE');
    assert.equal(getRankForLevel(4).rank.tier, 'BRONZE');
    assert.equal(getRankForLevel(5).rank.tier, 'SILVER');
    assert.equal(getRankForLevel(10).rank.tier, 'GOLD');
    assert.equal(getRankForLevel(18).rank.tier, 'PLATINUM');
    assert.equal(getRankForLevel(28).rank.tier, 'EMERALD');
    assert.equal(getRankForLevel(40).rank.tier, 'DIAMOND');
    assert.equal(getRankForLevel(55).rank.tier, 'MASTER');
    assert.equal(getRankForLevel(99).nextRank, null);
    assert.equal(getRankForLevel(99).levelsToNextRank, null);
  });

  it('rolls over exact XP cleanly and clamps negatives', () => {
    assert.equal(getLevelProgress(-50).level, 1);
    assert.equal(getLevelProgress(-50).currentXp, 0);

    const lv1 = getLevelProgress(99);
    assert.equal(lv1.level, 1);
    assert.equal(lv1.currentXp, 99);

    const lv2 = getLevelProgress(100);
    assert.equal(lv2.level, 2);
    assert.equal(lv2.currentXp, 0);
    assert.equal(lv2.xpForNextLevel, 145);

    const lv3 = getLevelProgress(245);
    assert.equal(lv3.level, 3);
    assert.equal(lv3.currentXp, 0);
    assert.equal(RANKS.length, 7);
  });

  it('provides palettes for both light and dark modes', () => {
    assert.equal(LIGHT_PALETTE.mode, 'light');
    assert.equal(DARK_PALETTE.mode, 'dark');
    assert.notEqual(LIGHT_PALETTE.bg, DARK_PALETTE.bg);
  });
});

describe('Local Date Helpers', () => {
  it('formats local date keys with zero padding', () => {
    assert.equal(getLocalDateKey(new Date(2026, 0, 5)), '2026-01-05');
    assert.equal(getLocalDateKey(new Date(2026, 11, 25)), '2026-12-25');
  });

  it('shifts across month, year, and leap-day boundaries cleanly', () => {
    assert.equal(shiftDateKey('2026-01-01', 1), '2025-12-31');
    assert.equal(shiftDateKey('2024-03-01', 1), '2024-02-29');
    assert.equal(shiftDateKey('2025-03-01', 1), '2025-02-28');
  });
});

describe('Dynamic Insights', () => {
  const zeroStats = { STR: 0, INT: 0, VIT: 0, DIS: 0, FIN: 0 };

  it('handles awakening, full clear, streak, and slip recovery states', () => {
    assert.equal(
      getDynamicInsight({
        completedToday: 0,
        totalHabits: 5,
        avoidedToday: 0,
        slippedToday: 0,
        bestStreak: 0,
        totalXp: 0,
        stats: zeroStats,
      }).badge,
      'Start',
    );

    assert.equal(
      getDynamicInsight({
        completedToday: 5,
        totalHabits: 5,
        avoidedToday: 1,
        slippedToday: 0,
        bestStreak: 3,
        totalXp: 300,
        stats: { ...zeroStats, STR: 10 },
      }).badge,
      'Top 5%',
    );

    assert.equal(
      getDynamicInsight({
        completedToday: 0,
        totalHabits: 5,
        avoidedToday: 0,
        slippedToday: 1,
        bestStreak: 0,
        totalXp: 50,
        stats: zeroStats,
      }).badge,
      'Reset',
    );
  });
});

describe('Workout Helpers & No Default Templates', () => {
  it('ships with zero hardcoded default workout routines', () => {
    assert.equal(WORKOUT_TEMPLATES.length, 0);
  });

  it('computes volume and completed sets accurately', () => {
    const sample = {
      exercises: [
        {
          sets: [
            { weight: 60, reps: 10, completed: true },
            { weight: 60, reps: 8, completed: true },
            { weight: 80, reps: 5, completed: false },
          ],
        },
        {
          sets: [{ weight: 0, reps: 30, completed: true }],
        },
      ],
    };
    assert.equal(countCompletedSets(sample), 3);
    assert.equal(computeSessionVolume(sample), 1080);
    assert.equal(normalizeExerciseKey('  Bench Press '), 'bench press');
  });
});

describe('Finance Helpers — Monthly, Weekly & Yearly Reports', () => {
  const sampleEntries = [
    {
      id: '1',
      dateKey: '2026-01-05',
      title: 'Rent',
      amount: 10000,
      kind: 'bill',
      category: 'Rent',
      tag: 'Home',
      createdAt: '',
      xpAwarded: 10,
      statDeltaAwarded: 2,
    },
    {
      id: '2',
      dateKey: '2026-01-12',
      title: 'Groceries',
      amount: 2500,
      kind: 'expense',
      category: 'Food',
      createdAt: '',
      xpAwarded: 10,
      statDeltaAwarded: 2,
    },
    {
      id: '3',
      dateKey: '2026-01-15',
      title: 'Index SIP',
      amount: 8000,
      kind: 'investment',
      category: 'SIP / Mutual Fund',
      createdAt: '',
      xpAwarded: 15,
      statDeltaAwarded: 3,
    },
    {
      id: '4',
      dateKey: '2026-01-20',
      title: 'Emergency Stash',
      amount: 5000,
      kind: 'savings',
      category: 'Emergency Fund',
      createdAt: '',
      xpAwarded: 15,
      statDeltaAwarded: 3,
    },
    {
      id: '5',
      dateKey: '2026-06-10',
      title: 'Flight',
      amount: 7000,
      kind: 'expense',
      category: 'Transport',
      createdAt: '',
      xpAwarded: 10,
      statDeltaAwarded: 2,
    },
    {
      id: '6',
      dateKey: '2026-06-05',
      title: 'Fiber Wi-Fi',
      amount: 999,
      kind: 'bill',
      category: 'Utilities',
      tag: 'Wi-Fi',
      createdAt: '',
      xpAwarded: 10,
      statDeltaAwarded: 2,
    },
    {
      id: '7',
      dateKey: '2025-12-30',
      title: 'Last Year Coffee',
      amount: 250,
      kind: 'expense',
      category: 'Food',
      createdAt: '',
      xpAwarded: 10,
      statDeltaAwarded: 2,
    },
  ];

  const incomeByMonth = {
    '2026-01': 50000,
    '2026-06': 50000,
    '2025-12': 40000,
  };

  it('handles month shifts across year rollovers', () => {
    assert.equal(getMonthKey('2026-12-25'), '2026-12');
    assert.equal(getDayOfMonth('2026-12-01'), 1);
    assert.equal(shiftMonthKey('2026-12', 1), '2027-01');
    assert.equal(shiftMonthKey('2026-01', -1), '2025-12');
  });

  it('computes Monday & Sunday week reset windows accurately', () => {
    // 2026-12-25 is a Friday
    const monWeek = getWeekWindow('2026-12-25', 'monday');
    assert.equal(monWeek.startKey, '2026-12-21');
    assert.equal(monWeek.endKey, '2026-12-27');
    assert.equal(monWeek.daysLeftToReset, 3);
    assert.equal(monWeek.resetLabel, '3 days to reset');

    const sunLast = getWeekWindow('2026-12-27', 'monday');
    assert.equal(sunLast.daysLeftToReset, 1);
    assert.equal(sunLast.resetLabel, 'Resets tonight');

    const sunStart = getWeekWindow('2026-12-25', 'sunday');
    assert.equal(sunStart.startKey, '2026-12-20');
    assert.equal(sunStart.endKey, '2026-12-26');
    assert.equal(sunStart.daysLeftToReset, 2);
  });

  it('computes monthly income breakdown accurately', () => {
    const mb = computeMonthlyBreakdown(sampleEntries, '2026-01', incomeByMonth);
    assert.equal(mb.income, 50000);
    assert.equal(mb.spends, 2500);
    assert.equal(mb.bills, 10000);
    assert.equal(mb.investments, 8000);
    assert.equal(mb.savings, 5000);
    assert.equal(mb.totalOutflow, 25500);
    assert.equal(mb.remaining, 24500);
    assert.equal(mb.savingsRatePct, 26);
    assert.equal(mb.spentPct, 25);
  });

  it('computes yearly analytics strictly scoped to the chosen year', () => {
    const yr = computeYearlyBreakdown(sampleEntries, 2026, incomeByMonth);
    assert.equal(yr.year, 2026);
    assert.equal(yr.months.length, 12);
    assert.equal(yr.income, 100000);
    assert.equal(yr.spends, 9500);
    assert.equal(yr.bills, 10999);
    assert.equal(yr.investments, 8000);
    assert.equal(yr.savings, 5000);
    assert.equal(yr.totalOutflow, 33499);
    assert.equal(yr.remaining, 66501);
    assert.equal(yr.wealthRatePct, 13);
    assert.equal(yr.activeMonthsCount, 2);
    assert.equal(yr.avgMonthlySpend, Math.round(20499 / 2));
    assert.equal(yr.highestSpendMonth?.monthShort, 'Jan');
    assert.equal(yr.lowestSpendMonth?.monthShort, 'Jun');
    assert.equal(yr.topCategories[0].category, 'Rent');
    assert.equal(yr.billTags.length, 2);
    assert.equal(yr.billTags[0].tag, 'Home');
    assert.equal(yr.billTags[1].tag, 'Wi-Fi');
  });

  it('handles empty years cleanly without division by zero', () => {
    const empty = computeYearlyBreakdown([], 2030, {});
    assert.equal(empty.income, 0);
    assert.equal(empty.wealthRatePct, 0);
    assert.equal(empty.avgMonthlySpend, 0);
    assert.equal(empty.highestSpendMonth, null);
    assert.equal(empty.lowestSpendMonth, null);
  });

  it('formats money and generates sensible quick deduct presets', () => {
    assert.equal(formatMoney(2000, '₹'), '₹2,000');
    assert.equal(formatMoney(-350, '₹'), '-₹350');
    assert.deepEqual(getQuickDeductPresets(2000), [50, 100, 200, 500]);
    assert.equal(maskMoney(2000, '₹', true), '₹••••');
    assert.equal(maskMoney(2000, '₹', false), '₹2,000');
  });

  it('computes no-spend days, weekly pace alerts, and budget rollover', () => {
    const sample = [
      { id: 'a', dateKey: '2026-12-01', title: 'Coffee', amount: 150, kind: 'expense', category: 'Food', createdAt: '', xpAwarded: 10, statDeltaAwarded: 1 },
      { id: 'b', dateKey: '2026-12-03', title: 'Bill', amount: 900, kind: 'bill', category: 'Utilities', createdAt: '', xpAwarded: 10, statDeltaAwarded: 1 },
      // Previous week relative to Friday 2026-12-25 (Mon 2026-12-14..Sun 2026-12-20)
      { id: 'c', dateKey: '2026-12-16', title: 'Lunch', amount: 600, kind: 'expense', category: 'Food', createdAt: '', xpAwarded: 10, statDeltaAwarded: 1 },
    ];
    // Days 1..5 of Dec 2026: only day 1 had a discretionary expense (bill does not count)
    assert.equal(countNoSpendDays(sample, '2026-12', '2026-12-05'), 4);
    assert.equal(computeWeeklyPace(1600, 2000, 2).isBurningFast, true);
    assert.equal(computeWeeklyPace(500, 2000, 3).isBurningFast, false);
    assert.equal(computePreviousWeekRollover(sample, 2000, '2026-12-25', 'monday'), 1400);
  });
});
