import {
  COURSE_WARNING_LEAD_SECONDS,
  type CourseEvent,
} from './ObstaclePatterns.ts';

export const LEVEL_ONE_EVENTS = [
  {
    type: 'ground-obstacle',
    atSeconds: 2.5,
    warningAtSeconds: 2.5 - COURSE_WARNING_LEAD_SECONDS,
    warningText: 'ROAD DEBRIS! JUMP',
    height: 52,
    width: 44,
    kind: 3,
  },
  {
    type: 'ground-obstacle',
    atSeconds: 6.5,
    warningAtSeconds: 6.5 - COURSE_WARNING_LEAD_SECONDS,
    warningText: 'ROAD DEBRIS! JUMP',
    height: 46,
    width: 46,
    kind: 0,
  },
  {
    type: 'ground-obstacle',
    atSeconds: 10.5,
    warningAtSeconds: 10.5 - COURSE_WARNING_LEAD_SECONDS,
    warningText: 'ROAD DEBRIS! JUMP',
    height: 54,
    width: 40,
    kind: 1,
  },
  {
    type: 'ground-obstacle',
    atSeconds: 14.5,
    warningAtSeconds: 14.5 - COURSE_WARNING_LEAD_SECONDS,
    warningText: 'ROAD DEBRIS! JUMP',
    height: 50,
    width: 48,
    kind: 2,
  },
  {
    type: 'ground-obstacle',
    atSeconds: 18.5,
    warningAtSeconds: 18.5 - COURSE_WARNING_LEAD_SECONDS,
    warningText: 'ROAD DEBRIS! JUMP',
    height: 56,
    width: 44,
    kind: 3,
  },
] satisfies readonly CourseEvent[];

export const LEVEL_ONE_END_BUFFER_SECONDS = 5;

export const createLevelOneEvents = (): CourseEvent[] =>
  LEVEL_ONE_EVENTS.map((event) => ({ ...event }));

export const getLevelOneDurationSeconds = (): number =>
  (LEVEL_ONE_EVENTS.at(-1)?.atSeconds ?? 0) +
  LEVEL_ONE_END_BUFFER_SECONDS;
