import test from 'node:test';
import assert from 'node:assert/strict';
import { wagerLimits, clampWager } from './wagerLimits.js';

test('zero and insufficient balances cannot produce an invalid bet', () => {
  for (const balance of [0, 10, 19]) {
    const limits = wagerLimits(balance, 20, 500);
    assert.equal(limits.canBet, false);
    assert.equal(clampWager(50, limits), 0);
  }
});
test('affordable bets stay within balance, server limits, and range steps', () => {
  assert.equal(clampWager(50, wagerLimits(20, 20, 500)), 20);
  assert.equal(clampWager(50, wagerLimits(32, 20, 500)), 30);
  assert.equal(clampWager(500, wagerLimits(1000, 20, 100)), 100);
  assert.equal(clampWager(-5, wagerLimits(100, 20, 500)), 20);
  assert.equal(clampWager(50, wagerLimits(100, 20, 10)), 0);
});
