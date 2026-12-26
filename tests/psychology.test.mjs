import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  computeDailyMomentum,
  computeGraceBank,
  getDailyPrinciple,
  getIdentityEcho,
  getSmartNextHabit,
} from '../.test-build/src/theme/psychologyHelpers.js';

describe('Behavioral Science Engine — Momentum, Grace Bank & Identity', () => {
  it('computes 0 momentum cleanly on an empty day', () => {
    const res = computeDailyMomentum({
      completedHabits: 0,
      totalHabits: 4,
      avoidedRestraints: 0,
      totalRestraints: 2,
      slippedRestraints: 0,
      hasWorkoutToday: false,
      stepsToday: 0,
      stepGoal: 8000,
      studyMinutesToday: 0,
      studyGoalMinutes: 60,
      hasSleepToday: false,
    });
    assert.equal(res.score, 0);
    assert.equal(res.label, 'Fresh start');
  });

  it('rewards endowed progress & full day completion up to 100', () => {
    const started = computeDailyMomentum({
      completedHabits: 1,
      totalHabits: 4,
      avoidedRestraints: 0,
      totalRestraints: 0,
      slippedRestraints: 0,
      hasWorkoutToday: false,
      stepsToday: 2000,
      stepGoal: 8000,
      studyMinutesToday: 0,
      studyGoalMinutes: 60,
      hasSleepToday: false,
      ritual: { dateKey: '2026-12-26', mood: 'focused', updatedAt: '' },
    });
    assert.ok(started.score >= 20 && started.score < 50);

    const full = computeDailyMomentum({
      completedHabits: 4,
      totalHabits: 4,
      avoidedRestraints: 2,
      totalRestraints: 2,
      slippedRestraints: 0,
      hasWorkoutToday: true,
      stepsToday: 9500,
      stepGoal: 8000,
      studyMinutesToday: 65,
      studyGoalMinutes: 60,
      hasSleepToday: true,
      ritual: { dateKey: '2026-12-26', mood: 'energized', intention: 'Ship', updatedAt: '' },
    });
    assert.equal(full.score, 100);
    assert.equal(full.label, 'Unstoppable');
  });

  it('earns grace shields on 6-7 day weeks and protects a 1-day-short week', () => {
    const activeDates = new Set([
      // Two weeks ago (Mon 2026-12-07 .. Sun 2026-12-13): 6 active days -> earns 1 shield
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      // Last week (Mon 2026-12-14 .. Sun 2026-12-20): 4 active days -> saved by shield!
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
    ]);
    const res = computeGraceBank({
      todayKey: '2026-12-26',
      activeDates,
      quotaDays: 5,
      weekStartsOn: 'monday',
    });
    assert.equal(res.savedLastWeek, true);
    assert.equal(res.protectedStreakWeeks, 2);
    assert.equal(res.shieldsAvailable, 0);
  });

  it('picks quick/tiny unfinished habit first to reduce decision fatigue', () => {
    const habits = [
      { id: 'h1', title: '45m Focus', kind: 'habit', stat: 'INT', xpReward: 25, penaltyXp: 0, createdAt: '2026-12-26', trackingMode: 'timer', targetMinutes: 45 },
      { id: 'h2', title: 'Read', kind: 'habit', stat: 'INT', xpReward: 15, penaltyXp: 0, createdAt: '2026-12-26', tinyVersion: '2 pages' },
    ];
    const log = { dateKey: '2026-12-26', quests: {}, xpEarned: 0, xpPenalty: 0, completedCount: 0, avoidedCount: 0, slippedCount: 0 };
    assert.equal(getSmartNextHabit(habits, log)?.id, 'h2');

    log.quests.h2 = { questId: 'h2', status: 'completed', xpDelta: 15, stat: 'INT', statDelta: 1, updatedAt: '' };
    assert.equal(getSmartNextHabit(habits, log)?.id, 'h1');
  });

  it('returns deterministic daily principle and context-aware identity echo', () => {
    assert.equal(getDailyPrinciple('2026-12-26'), getDailyPrinciple('2026-12-26'));
    const urged = getIdentityEcho({ activeThisWeek: 2, quotaDays: 5, weekStreak: 0, urgesSurfed: 4, dateKey: '2026-12-26' });
    assert.match(urged, /4 urges surfed/);
  });
});
