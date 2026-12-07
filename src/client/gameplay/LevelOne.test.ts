import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createLevelOneEvents,
  getLevelOneDurationSeconds,
  LEVEL_ONE_EVENTS,
} from './LevelOne.ts';

void test('Level 1 event timing is authored and identical across retries', () => {
  const firstAttempt = createLevelOneEvents();
  const retriedAttempt = createLevelOneEvents();

  assert.deepEqual(retriedAttempt, firstAttempt);
  assert.deepEqual(
    firstAttempt.map((event) => event.atSeconds),
    [2.5, 6.5, 10.5, 14.5, 18.5]
  );
  assert.ok(
    firstAttempt.every(
      (event) => event.warningAtSeconds < event.atSeconds
    )
  );
});

void test('Level 1 ending follows its final hazard and a clear runway buffer', () => {
  const lastEvent = LEVEL_ONE_EVENTS.at(-1);
  assert.ok(lastEvent);
  assert.equal(getLevelOneDurationSeconds(), lastEvent.atSeconds + 5);
});
