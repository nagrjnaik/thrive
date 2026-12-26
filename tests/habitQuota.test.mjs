import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  LIFE_PILLARS,
  computeWeeklyPillarCounts,
  computeWeeklyQuota,
  formatCompactStreak,
  getStreakStage,
} from '../.test-build/src/theme/habitHelpers.js';

describe('Weekly 5-Day Quota Streak Engine', () => {
  it('maps internal stat keys to meaningful life pillars', () => {
    assert.equal(LIFE_PILLARS.STR.label, 'Body');
    assert.equal(LIFE_PILLARS.INT.label, 'Mind');
    assert.equal(LIFE_PILLARS.VIT.label, 'Health');
    assert.equal(LIFE_PILLARS.DIS.label, 'Habits');
    assert.equal(LIFE_PILLARS.FIN.label, 'Money');
  });

  it('tracks remaining days in an in-progress week while preserving prior week streak', () => {
    const activeDates = new Set([
      // Prior week (Mon Dec 14 - Fri Dec 18, 2026) -> 5/5 HIT
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      // Current week (Mon Dec 21 - Wed Dec 23, 2026) -> 3/5 so far
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
    ]);

    const res = computeWeeklyQuota({
      todayKey: '2026-12-25', // Friday
      activeDates,
      quotaDays: 5,
      weekStartsOn: 'monday',
    });

    assert.equal(res.activeThisWeek, 3);
    assert.equal(res.remainingDays, 2);
    assert.equal(res.quotaMet, false);
    assert.equal(res.weekStreak, 1); // Prior week streak preserved mid-week
    assert.equal(res.yearActiveDays, 8);
  });

  it('increments streak immediately once 5/5 quota is hit in the current week', () => {
    const activeDates = new Set([
      // Two weeks ago (5 days)
      '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11',
      // Last week (6 days)
      '2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19',
      // This week (5 days)
      '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25',
    ]);

    const res = computeWeeklyQuota({
      todayKey: '2026-12-25',
      activeDates,
      quotaDays: 5,
      weekStartsOn: 'monday',
    });

    assert.equal(res.activeThisWeek, 5);
    assert.equal(res.remainingDays, 0);
    assert.equal(res.quotaMet, true);
    assert.equal(res.weekStreak, 3);
  });

  it('counts weekly logs per life pillar accurately', () => {
    const counts = computeWeeklyPillarCounts({
      weekDateKeys: ['2026-12-21', '2026-12-22'],
      dailyLogs: {
        '2026-12-21': {
          dateKey: '2026-12-21',
          xpEarned: 50,
          xpPenalty: 0,
          completedCount: 2,
          avoidedCount: 0,
          slippedCount: 0,
          quests: {
            q1: { questId: 'q1', status: 'completed', xpDelta: 25, stat: 'STR', statDelta: 5, updatedAt: '' },
            q2: { questId: 'q2', status: 'completed', xpDelta: 25, stat: 'DIS', statDelta: 5, updatedAt: '' },
          },
        },
      },
      completedWorkouts: [
        { id: 'w1', dateKey: '2026-12-22', title: 'Run', stat: 'VIT', exercises: [], createdAt: '', xpAwarded: 20, statDeltaAwarded: 4 },
      ],
      studySessions: [
        { id: 's1', dateKey: '2026-12-22', subject: 'Book', category: 'Reading', durationMinutes: 30, completedAt: '', stat: 'INT', xpAwarded: 20, statDeltaAwarded: 4 },
      ],
      sleepLogs: [
        { id: 'sl1', dateKey: '2026-12-21', durationHours: 7.5, quality: 4, updatedAt: '', xpAwarded: 25, statDeltaAwarded: 5 },
      ],
      expenseCountThisWeek: 3,
      todos: [
        { id: 't1', title: 'Clean desk', priority: 'low', stat: 'DIS', xpReward: 15, completed: true, completedDateKey: '2026-12-22', statDeltaApplied: 3, createdAt: '' },
      ],
    });

    assert.deepEqual(counts, {
      STR: 1,
      INT: 1,
      VIT: 2, // 1 workout VIT + 1 sleep log
      DIS: 2, // 1 habit + 1 todo
      FIN: 3, // 3 expense entries
    });
  });

  it('resets current streak after a missed week while keeping highest streak & 2 free days', () => {
    const activeDates = new Set([
      // 2 consecutive 5-day weeks earlier in Dec (Nov 30 - Dec 4, Dec 7 - Dec 11)
      '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04',
      '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11',
      // Missed last week (Dec 14 - Dec 20: only 2 days!)
      '2026-12-14', '2026-12-15',
      // This week: 2 days so far
      '2026-12-21', '2026-12-22',
    ]);

    const res = computeWeeklyQuota({
      todayKey: '2026-12-25',
      activeDates,
      quotaDays: 5,
      weekStartsOn: 'monday',
    });

    assert.equal(res.freeDaysPerWeek, 2);
    assert.equal(res.weekStreak, 0);
    assert.equal(res.bestStreakWeeks, 2);
    assert.equal(res.stage.stage, 0);
    assert.equal(res.stage.label, 'Spark');
  });

  it('evolves streak stage smoothly and caps circle display cleanly at 999+', () => {
    assert.equal(getStreakStage(0).label, 'Spark');
    assert.equal(getStreakStage(1).label, 'Ember');
    assert.equal(getStreakStage(4).label, 'Steady');
    assert.equal(getStreakStage(8).label, 'Bright');
    assert.equal(getStreakStage(15).label, 'Blaze');
    assert.equal(getStreakStage(30).label, 'Beacon');
    assert.equal(formatCompactStreak(0), '0');
    assert.equal(formatCompactStreak(42), '42');
    assert.equal(formatCompactStreak(1250), '999+');
  });
});
