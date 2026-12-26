import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { validateBackupState } from '../.test-build/src/services/googleDriveSync.js';

describe('Backup Security Validation', () => {
  it('accepts valid backup and strips prototype-pollution keys', () => {
    const raw = JSON.parse(
      '{"version":1,"playerName":"You","totalXp":120,"stats":{"STR":1,"INT":2,"VIT":3,"DIS":4,"FIN":5},"quests":[{"id":"q1","title":"Walk","kind":"habit","stat":"STR","xpReward":20,"penaltyXp":0,"createdAt":"2026-12-26","__proto__":{"polluted":true}}],"dailyLogs":{},"extensions":{"constructor":{"evil":1}},"__proto__":{"admin":true}}',
    );
    const cleaned = validateBackupState(raw);
    assert.ok(cleaned);
    assert.equal(({}).polluted, undefined);
    assert.equal(({}).admin, undefined);
    assert.equal(Object.prototype.hasOwnProperty.call(cleaned.extensions, 'constructor'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(cleaned.quests[0], '__proto__'), false);
  });

  it('rejects malformed, negative, or invalid-typed backups', () => {
    assert.equal(validateBackupState(null), null);
    assert.equal(validateBackupState([]), null);
    assert.equal(
      validateBackupState({ totalXp: -5, stats: { STR: 0, INT: 0, VIT: 0, DIS: 0, FIN: 0 }, quests: [], dailyLogs: {} }),
      null,
    );
    assert.equal(
      validateBackupState({ totalXp: 10, stats: { STR: 0, INT: 0, VIT: 0, DIS: 0, FIN: 0 }, quests: [{ id: '', title: 'Bad' }], dailyLogs: {} }),
      null,
    );
    assert.equal(
      validateBackupState({ totalXp: 10, stats: { STR: 0, INT: 0, VIT: 0, DIS: 0, FIN: 0 }, quests: [], dailyLogs: [] }),
      null,
    );
  });
});
