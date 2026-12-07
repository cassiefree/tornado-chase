import assert from 'node:assert/strict';
import test from 'node:test';
import { RunnerPhysics } from './RunnerPhysics.ts';
import {
  COURSE_WARNING_LEAD_SECONDS,
  createObstaclePatternPlan,
  MIN_HAZARD_GAP_SECONDS,
  WIND_GUST_DURATION_SECONDS,
  WIND_GUST_SPEED_MULTIPLIER,
  type CourseEvent,
} from './ObstaclePatterns.ts';

const LEVEL_DURATIONS_SECONDS = [30, 45, 60, 75, 90] as const;

const createRandom = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
};

const isHazard = (
  event: CourseEvent
): event is Extract<
  CourseEvent,
  { type: 'ground-obstacle' | 'flying-debris' }
> =>
  event.type !== 'wind-gust';

void test(
  'all five levels produce ordered patterns with reaction warnings',
  () => {
    for (
      let levelIndex = 0;
      levelIndex < LEVEL_DURATIONS_SECONDS.length;
      levelIndex += 1
    ) {
      const duration = LEVEL_DURATIONS_SECONDS[levelIndex] ?? 0;
      for (let seed = 1; seed <= 20; seed += 1) {
        const events = createObstaclePatternPlan(
          levelIndex,
          duration,
          createRandom(seed * (levelIndex + 1))
        );

        for (let index = 0; index < events.length; index += 1) {
          const event = events[index];
          assert.ok(event);
          assert.ok(event.atSeconds > 0);
          assert.ok(event.atSeconds < duration);
          assert.ok(event.warningAtSeconds <= event.atSeconds);
          assert.ok(
            event.atSeconds - event.warningAtSeconds <=
              COURSE_WARNING_LEAD_SECONDS + 1e-9
          );
          if (index > 0) {
            const previous = events[index - 1];
            assert.ok(previous);
            assert.ok(previous.atSeconds <= event.atSeconds);
          }
        }

        const hazards = events.filter(isHazard);
        for (let index = 1; index < hazards.length; index += 1) {
          const previous = hazards[index - 1];
          const current = hazards[index];
          assert.ok(previous);
          assert.ok(current);
          assert.ok(
            current.atSeconds - previous.atSeconds >= MIN_HAZARD_GAP_SECONDS
          );
        }

        const gusts = events.filter(
          (event): event is Extract<CourseEvent, { type: 'wind-gust' }> =>
            event.type === 'wind-gust'
        );
        for (const gust of gusts) {
          const previousHazard = hazards
            .filter((hazard) => hazard.atSeconds < gust.atSeconds)
            .at(-1);
          const nextHazard = hazards.find(
            (hazard) => hazard.atSeconds > gust.atSeconds
          );
          if (previousHazard) {
            assert.ok(
              gust.atSeconds - previousHazard.atSeconds >=
                MIN_HAZARD_GAP_SECONDS
            );
          }
          if (nextHazard) {
            assert.ok(
              nextHazard.atSeconds -
                (gust.atSeconds + gust.durationSeconds) >=
                MIN_HAZARD_GAP_SECONDS
            );
          }
          assert.equal(gust.durationSeconds, WIND_GUST_DURATION_SECONDS);
          assert.equal(gust.speedMultiplier, WIND_GUST_SPEED_MULTIPLIER);
        }
      }
    }
  }
);

void test(
  'minimum event spacing leaves time to jump and recover during a gust',
  () => {
    const runner = new RunnerPhysics(0);
    const step = 1 / 120;
    let jumpDuration = 0;

    assert.equal(runner.requestJump(), true);
    while (runner.isAirborne && jumpDuration < 2) {
      runner.update(step, 25, 25);
      jumpDuration += step;
    }

    assert.equal(runner.isAirborne, false);
    assert.equal(runner.requestJump(), false);
    while (!runner.isAirborne && jumpDuration < 2) {
      runner.update(step, 25, 25);
      jumpDuration += step;
    }

    const worstCaseEventGap =
      MIN_HAZARD_GAP_SECONDS / WIND_GUST_SPEED_MULTIPLIER;
    assert.ok(worstCaseEventGap >= jumpDuration + 0.2);
  }
);

void test(
  'later levels introduce mixed debris and telegraphed wind patterns',
  () => {
    const events = Array.from({ length: 20 }, (_, seed) =>
      createObstaclePatternPlan(
        4,
        LEVEL_DURATIONS_SECONDS[4],
        createRandom(seed + 100)
      )
    ).flat();

    assert.ok(events.some((event) => event.type === 'ground-obstacle'));
    assert.ok(events.some((event) => event.type === 'flying-debris'));
    assert.ok(events.some((event) => event.type === 'wind-gust'));
  }
);
