import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { computeInsightsReport } from '../.test-build/src/theme/insightsHelpers.js';

describe('Thrive Insights & Comparisons Engine', () => {
  it('handles empty histories cleanly without NaN or crashes', () => {
    const report = computeInsightsReport({
      period: '7d',
      todayKey: '2026-12-25',
      dailyLogs: {},
      completedWorkouts: [],
      studySessions: [],
      sleepLogs: [],
      expenseEntries: [],
      healthDays: {},
      todos: [],
    });

    assert.equal(report.totalActions, 0);
    assert.equal(report.deltaPct, null);
    assert.equal(report.sleepAvg, 0);
    assert.equal(report.avgSteps, 0);
    assert.equal(report.savingsRatePct, 0);
    assert.equal(report.dailySeries.length, 7);
    assert.equal(report.pillars.length, 5);
  });

  it('compares current 7 days against previous 7 days accurately', () => {
    const report = computeInsightsReport({
      period: '7d',
      todayKey: '2026-12-25',
      dailyLogs: {
        // Previous 7 days (Dec 12–18) -> 1 completed
        '2026-12-15': {
          dateKey: '2026-12-15',
          xpEarned: 25,
          xpPenalty: 0,
          completedCount: 1,
          avoidedCount: 0,
          slippedCount: 0,
          quests: {
            q1: { questId: 'q1', status: 'completed', xpDelta: 25, stat: 'DIS', statDelta: 5, updatedAt: '' },
          },
        },
        // Current 7 days (Dec 19–25) -> 2 completed
        '2026-12-24': {
          dateKey: '2026-12-24',
          xpEarned: 50,
          xpPenalty: 0,
          completedCount: 2,
          avoidedCount: 0,
          slippedCount: 0,
          quests: {
            q1: { questId: 'q1', status: 'completed', xpDelta: 25, stat: 'STR', statDelta: 5, updatedAt: '' },
            q2: { questId: 'q2', status: 'completed', xpDelta: 25, stat: 'INT', statDelta: 5, updatedAt: '' },
          },
        },
      },
      completedWorkouts: [
        { id: 'w1', dateKey: '2026-12-25', title: 'Walk', stat: 'VIT', exercises: [], createdAt: '', xpAwarded: 20, statDeltaAwarded: 4 },
      ],
      studySessions: [
        { id: 's1', dateKey: '2026-12-25', subject: 'Read', category: 'Reading', durationMinutes: 45, completedAt: '', stat: 'INT', xpAwarded: 30, statDeltaAwarded: 6 },
      ],
      sleepLogs: [
        { id: 'sl1', dateKey: '2026-12-25', durationHours: 8, quality: 4, updatedAt: '', xpAwarded: 30, statDeltaAwarded: 6 },
      ],
      expenseEntries: [
        { id: 'e1', dateKey: '2026-12-25', title: 'Salary', amount: 1000, kind: 'income', category: 'Salary', createdAt: '', xpAwarded: 10, statDeltaAwarded: 2 },
        { id: 'e2', dateKey: '2026-12-25', title: 'Save', amount: 250, kind: 'savings', category: 'Goal Savings', createdAt: '', xpAwarded: 10, statDeltaAwarded: 2 },
      ],
      healthDays: {
        '2026-12-25': { dateKey: '2026-12-25', steps: 9000, activeCalories: 320, waterGlasses: 0, source: 'manual', updatedAt: '' },
      },
      todos: [],
    });

    assert.equal(report.habitsDone, 2);
    assert.equal(report.prevHabitsDone, 1);
    assert.equal(report.habitsDelta, 1);
    assert.equal(report.workouts, 1);
    assert.equal(report.focusMinutes, 45);
    assert.equal(report.sleepAvg, 8);
    assert.equal(report.avgSteps, 9000);
    assert.equal(report.savingsRatePct, 25);
    assert.ok(report.deltaPct !== null && report.deltaPct > 0);
  });

  it('builds 6 buckets for 30d and 12 months for year period', () => {
    const r30 = computeInsightsReport({
      period: '30d',
      todayKey: '2026-12-25',
      dailyLogs: {},
      completedWorkouts: [],
      studySessions: [],
      sleepLogs: [],
      expenseEntries: [],
      healthDays: {},
      todos: [],
    });
    assert.equal(r30.dailySeries.length, 6);

    const rYear = computeInsightsReport({
      period: 'year',
      todayKey: '2026-12-25',
      dailyLogs: {},
      completedWorkouts: [],
      studySessions: [],
      sleepLogs: [],
      expenseEntries: [],
      healthDays: {},
      todos: [],
    });
    assert.equal(rYear.dailySeries.length, 12);
    assert.equal(rYear.periodLabel, '2026');
  });
});
