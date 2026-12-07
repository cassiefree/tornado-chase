import assert from 'node:assert/strict';
import test from 'node:test';
import {
  RunnerPhysics,
  getObstacleCollisionBounds,
  getRunnerCollisionBounds,
  intersectsDuringMotion,
} from './RunnerPhysics.ts';

void test(
  'runner jumps once, lands at ground level, and observes recovery time',
  () => {
    const runner = new RunnerPhysics(75);

    assert.equal(runner.requestJump(), true);
    assert.equal(runner.requestJump(), false);
    assert.equal(runner.isAirborne, true);

    let landed = false;
    for (let frame = 0; frame < 120 && !landed; frame += 1) {
      landed = runner.update(1 / 120, 100, 25);
    }

    assert.equal(landed, true);
    assert.equal(runner.isAirborne, false);
    assert.equal(runner.y, 75);
    assert.equal(runner.requestJump(), false);

    runner.update(0.09, 100, 25);
    assert.equal(runner.isAirborne, true);
  }
);

void test('a late jump press is buffered through landing recovery', () => {
  const runner = new RunnerPhysics(75);
  runner.requestJump();

  for (let frame = 0; frame < 100; frame += 1) {
    runner.update(1 / 120, 100, 25);
  }

  assert.equal(runner.requestJump(), false);
  assert.equal(runner.isAirborne, true);

  let landed = false;
  for (let frame = 0; frame < 30 && !landed; frame += 1) {
    landed = runner.update(1 / 120, 100, 25);
  }

  assert.equal(landed, true);
  assert.equal(runner.isAirborne, false);

  runner.update(0.09, 100, 25);
  assert.equal(runner.isAirborne, true);
});

void test(
  'runner hitboxes stay inside their defined horizontal and vertical extents',
  () => {
    const bounds = getRunnerCollisionBounds(100, 75, false, 0);

    assert.deepEqual(bounds, {
      left: 87,
      top: 50.5,
      right: 111.5,
      bottom: 97,
    });
  }
);

void test('barrel collision bounds reflect its narrower visible shape', () => {
  const bounds = getObstacleCollisionBounds(200, 300, 40, 60, 1);

  assert.deepEqual(bounds, {
    left: 182,
    top: 272,
    right: 218,
    bottom: 328,
  });
});

void test(
  'collision detection catches fast crossings but ignores separated paths',
  () => {
    const playerStart = { left: 95, top: 20, right: 120, bottom: 70 };
    const playerEnd = { left: 95, top: 20, right: 120, bottom: 70 };
    const crossingStart = { left: 140, top: 30, right: 170, bottom: 60 };
    const crossingEnd = { left: 70, top: 30, right: 100, bottom: 60 };
    const highStart = { left: 140, top: 100, right: 170, bottom: 130 };
    const highEnd = { left: 70, top: 100, right: 100, bottom: 130 };

    assert.equal(
      intersectsDuringMotion(
        playerStart,
        playerEnd,
        crossingStart,
        crossingEnd
      ),
      true
    );
    assert.equal(
      intersectsDuringMotion(playerStart, playerEnd, highStart, highEnd),
      false
    );
  }
);
