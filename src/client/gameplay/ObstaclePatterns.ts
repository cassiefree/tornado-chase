export const COURSE_WARNING_LEAD_SECONDS = 0.9;
export const MIN_HAZARD_GAP_SECONDS = 1.6;
export const WIND_GUST_DURATION_SECONDS = 0.7;
export const WIND_GUST_SPEED_MULTIPLIER = 1.15;

type CourseEventBase = {
  atSeconds: number;
  warningAtSeconds: number;
  warningText: string;
};

export type GroundObstacleEvent = CourseEventBase & {
  type: 'ground-obstacle';
  height: number;
  kind: number;
  width: number;
};

export type FlyingDebrisEvent = CourseEventBase & {
  type: 'flying-debris';
  displayHeight: number;
  displayWidth: number;
  heightAboveGround: number;
  motionAmplitude: number;
  motionFrequency: number;
  motionPhase: number;
  textureIndex: number;
};

export type WindGustEvent = CourseEventBase & {
  type: 'wind-gust';
  durationSeconds: number;
  speedMultiplier: number;
};

export type CourseEvent =
  | GroundObstacleEvent
  | FlyingDebrisEvent
  | WindGustEvent;

const LEVEL_INTERVAL_RANGES = [
  [3.4, 4.2],
  [2.9, 3.7],
  [2.4, 3.1],
  [1.9, 2.6],
  [MIN_HAZARD_GAP_SECONDS, 2],
] as const;
const PAIR_CHANCES = [0, 0.2, 0.28, 0.35, 0.4] as const;
const PAIR_GAP_SECONDS = [1.65, 1.9] as const;
const COURSE_END_BUFFER_SECONDS = 2.1;
const PATTERNS_BETWEEN_GUSTS = 3;

export const createObstaclePatternPlan = (
  levelIndex: number,
  durationSeconds: number,
  random: () => number
): CourseEvent[] => {
  const boundedLevelIndex = Math.max(0, Math.min(4, Math.floor(levelIndex)));
  const intervalRange =
    LEVEL_INTERVAL_RANGES[boundedLevelIndex] ?? LEVEL_INTERVAL_RANGES[4];
  const pairChance = PAIR_CHANCES[boundedLevelIndex] ?? PAIR_CHANCES[4];
  const events: CourseEvent[] = [];
  let nextPatternAt = randomBetween(random, 1.2, 1.8);
  let patternsSinceGust = 0;
  let previousPatternWasPair = false;
  let previousGroundKind = -1;

  while (nextPatternAt < durationSeconds - COURSE_END_BUFFER_SECONDS) {
    if (
      boundedLevelIndex > 0 &&
      patternsSinceGust >= PATTERNS_BETWEEN_GUSTS
    ) {
      if (
        nextPatternAt + WIND_GUST_DURATION_SECONDS + MIN_HAZARD_GAP_SECONDS >=
        durationSeconds - COURSE_END_BUFFER_SECONDS
      ) {
        break;
      }

      events.push({
        type: 'wind-gust',
        atSeconds: nextPatternAt,
        warningAtSeconds: Math.max(
          0,
          nextPatternAt - COURSE_WARNING_LEAD_SECONDS
        ),
        warningText: 'WIND BURST! BE READY',
        durationSeconds: WIND_GUST_DURATION_SECONDS,
        speedMultiplier: WIND_GUST_SPEED_MULTIPLIER,
      });
      nextPatternAt +=
        WIND_GUST_DURATION_SECONDS +
        randomBetween(random, intervalRange[0], intervalRange[1]);
      patternsSinceGust = 0;
      previousPatternWasPair = false;
      continue;
    }

    const makePair =
      boundedLevelIndex > 0 &&
      !previousPatternWasPair &&
      random() < pairChance;
    const firstIsFlying =
      boundedLevelIndex >= 2 &&
      random() < 0.12 + (boundedLevelIndex - 2) * 0.035;
    const first = createObstacleEvent(
      random,
      nextPatternAt,
      firstIsFlying,
      previousGroundKind
    );
    if (first.type === 'ground-obstacle') {
      previousGroundKind = first.kind;
    }
    events.push(first);

    let lastEventAt = nextPatternAt;
    let addedPair = false;
    if (
      makePair &&
      nextPatternAt + PAIR_GAP_SECONDS[1] <
        durationSeconds - COURSE_END_BUFFER_SECONDS
    ) {
      const secondIsFlying =
        boundedLevelIndex >= 2 &&
        first.type !== 'flying-debris' &&
        random() < 0.45 + (boundedLevelIndex - 2) * 0.04;
      lastEventAt += randomBetween(
        random,
        PAIR_GAP_SECONDS[0],
        PAIR_GAP_SECONDS[1]
      );
      const second = createObstacleEvent(
        random,
        lastEventAt,
        secondIsFlying,
        previousGroundKind
      );
      if (second.type === 'ground-obstacle') {
        previousGroundKind = second.kind;
      }
      events.push(second);
      addedPair = true;
    }

    previousPatternWasPair = addedPair;
    const nextIntervalMinimum = addedPair
      ? Math.max(intervalRange[0], 1.9)
      : intervalRange[0];
    nextPatternAt =
      lastEventAt +
      randomBetween(
        random,
        nextIntervalMinimum,
        Math.max(intervalRange[1], nextIntervalMinimum)
      );
    patternsSinceGust += 1;
  }

  return events;
};

const createObstacleEvent = (
  random: () => number,
  atSeconds: number,
  flying: boolean,
  previousGroundKind: number
): GroundObstacleEvent | FlyingDebrisEvent => {
  const warningAtSeconds = Math.max(
    0,
    atSeconds - COURSE_WARNING_LEAD_SECONDS
  );
  if (flying) {
    return {
      type: 'flying-debris',
      atSeconds,
      warningAtSeconds,
      warningText: 'FLYING DEBRIS! JUMP',
      displayHeight: randomInteger(random, 24, 30),
      displayWidth: randomInteger(random, 40, 50),
      heightAboveGround: randomInteger(random, 24, 34),
      motionAmplitude: randomInteger(random, 3, 7),
      motionFrequency: 2.4 + random() * 0.8,
      motionPhase: random() * Math.PI * 2,
      textureIndex: randomInteger(random, 0, 5),
    };
  }

  let kind = randomInteger(random, 0, 3);
  if (kind === previousGroundKind) {
    kind = (kind + randomInteger(random, 1, 3)) % 4;
  }

  return {
    type: 'ground-obstacle',
    atSeconds,
    warningAtSeconds,
    warningText: 'ROAD DEBRIS! JUMP',
    height: randomInteger(random, 35, 75),
    width: randomInteger(random, 36, 48),
    kind,
  };
};

const randomInteger = (
  random: () => number,
  minimum: number,
  maximum: number
): number => minimum + Math.floor(random() * (maximum - minimum + 1));

const randomBetween = (
  random: () => number,
  minimum: number,
  maximum: number
): number => minimum + random() * (maximum - minimum);
