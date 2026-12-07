import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateStormStreakHazardPoints,
  getStormStreakMultiplier,
  StormStreak,
} from './StormStreak.ts';

void test('storm streak multiplier follows the four clear thresholds', () => {
  assert.equal(getStormStreakMultiplier(0), 1);
  assert.equal(getStormStreakMultiplier(2), 1);
  assert.equal(getStormStreakMultiplier(3), 1.25);
  assert.equal(getStormStreakMultiplier(5), 1.25);
  assert.equal(getStormStreakMultiplier(6), 1.5);
  assert.equal(getStormStreakMultiplier(9), 1.5);
  assert.equal(getStormStreakMultiplier(10), 2);
  assert.equal(getStormStreakMultiplier(100), 2);
});

void test('duplicate clears cannot advance or repeat a tier milestone', () => {
  const streak = new StormStreak();
  const firstClear = streak.clearObstacle(101);
  const duplicateClear = streak.clearObstacle(101);
  const secondClear = streak.clearObstacle(102);
  const tierClear = streak.clearObstacle(103);
  const duplicateTierClear = streak.clearObstacle(103);

  assert.equal(firstClear.accepted, true);
  assert.equal(firstClear.count, 1);
  assert.equal(firstClear.tierReached, false);
  assert.equal(duplicateClear.accepted, false);
  assert.equal(duplicateClear.count, 1);
  assert.equal(secondClear.accepted, true);
  assert.equal(secondClear.count, 2);
  assert.equal(tierClear.accepted, true);
  assert.equal(tierClear.count, 3);
  assert.equal(tierClear.tierReached, true);
  assert.equal(duplicateTierClear.accepted, false);
  assert.equal(duplicateTierClear.count, 3);
  assert.equal(duplicateTierClear.tierReached, false);
});

void test('tier notifications happen only when a new multiplier is reached', () => {
  const streak = new StormStreak();
  const milestones: number[] = [];

  for (let obstacleId = 1; obstacleId <= 11; obstacleId += 1) {
    const result = streak.clearObstacle(obstacleId);
    if (result.tierReached) milestones.push(result.count);
  }

  assert.deepEqual(milestones, [3, 6, 10]);
});

void test('hazard points use the streak and existing score multipliers', () => {
  assert.equal(calculateStormStreakHazardPoints(20, 2, 3, 10), 600);
  assert.equal(calculateStormStreakHazardPoints(20, 3, 3, 10), 750);
  assert.equal(calculateStormStreakHazardPoints(20, 6, 3, 10), 900);
  assert.equal(calculateStormStreakHazardPoints(20, 10, 3, 10), 1200);
  assert.equal(calculateStormStreakHazardPoints(17, 3, 1, 10), 212);
});

void test('ending a run prevents later obstacle clears from extending the streak', () => {
  const streak = new StormStreak();
  streak.clearObstacle(1);
  streak.clearObstacle(2);
  streak.endRun();

  const lateClear = streak.clearObstacle(3);

  assert.equal(streak.isRunEnded, true);
  assert.equal(lateClear.accepted, false);
  assert.equal(lateClear.count, 2);
  assert.equal(lateClear.tierReached, false);
  assert.equal(streak.multiplier, 1);
});

void test('reset starts a fresh streak and permits deterministic obstacle IDs', () => {
  const streak = new StormStreak();
  streak.clearObstacle(1);
  streak.endRun();

  streak.reset();
  const firstClear = streak.clearObstacle(1);

  assert.equal(streak.isRunEnded, false);
  assert.equal(firstClear.accepted, true);
  assert.equal(firstClear.count, 1);
});
