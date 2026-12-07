import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import type {
  DecrementResponse,
  IncrementResponse,
  InitResponse,
  LeaderboardEntry,
  LeaderboardResponse,
  LeaderboardSubmitResponse,
} from '../../shared/api';

type ErrorResponse = {
  status: 'error';
  message: string;
};

type ScoreRequest = {
  score: number;
};

const LEADERBOARD_SIZE = 10;
const LEADERBOARD_TTL_SECONDS = 8 * 24 * 60 * 60;
const MAX_SCORE = 1_000_000;

export const api = new Hono();

function isScoreRequest(value: unknown): value is ScoreRequest {
  return (
    typeof value === 'object' &&
    value !== null &&
    'score' in value &&
    typeof value.score === 'number' &&
    Number.isSafeInteger(value.score) &&
    value.score >= 0 &&
    value.score <= MAX_SCORE
  );
}

function dailyLeaderboardKey(): string {
  return `tornado-chase:leaderboard:${new Date().toISOString().slice(0, 10)}`;
}

api.get('/init', async (c) => {
  const { postId } = context;

  if (!postId) {
    console.error('API Init Error: postId not found in devvit context');
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required but missing from context',
      },
      400
    );
  }

  try {
    const [count, username] = await Promise.all([
      redis.get('count'),
      reddit.getCurrentUsername(),
    ]);

    return c.json<InitResponse>({
      type: 'init',
      postId: postId,
      count: count ? parseInt(count) : 0,
      username: username ?? 'anonymous',
    });
  } catch (error) {
    console.error(`API Init Error for post ${postId}:`, error);
    let errorMessage = 'Unknown error during initialization';
    if (error instanceof Error) {
      errorMessage = `Initialization failed: ${error.message}`;
    }
    return c.json<ErrorResponse>(
      { status: 'error', message: errorMessage },
      400
    );
  }
});

api.post('/increment', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required',
      },
      400
    );
  }

  const count = await redis.incrBy('count', 1);
  return c.json<IncrementResponse>({
    count,
    postId,
    type: 'increment',
  });
});

api.post('/decrement', async (c) => {
  const { postId } = context;
  if (!postId) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: 'postId is required',
      },
      400
    );
  }

  const count = await redis.incrBy('count', -1);
  return c.json<DecrementResponse>({
    count,
    postId,
    type: 'decrement',
  });
});

api.post('/leaderboard/submit', async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json<ErrorResponse>(
      { status: 'error', message: 'A valid JSON score is required' },
      400
    );
  }

  if (!isScoreRequest(body)) {
    return c.json<ErrorResponse>(
      {
        status: 'error',
        message: `Score must be a whole number between 0 and ${MAX_SCORE}`,
      },
      400
    );
  }

  try {
    const username = await reddit.getCurrentUsername();
    if (!username) {
      return c.json<ErrorResponse>(
        { status: 'error', message: 'Sign in to submit a leaderboard score' },
        401
      );
    }

    const key = dailyLeaderboardKey();
    const previousBest = await redis.zScore(key, username);
    const updated = previousBest === undefined || body.score > previousBest;
    const bestScore = updated ? body.score : previousBest;

    if (updated) {
      await redis.zAdd(key, { member: username, score: body.score });
    }
    await redis.expire(key, LEADERBOARD_TTL_SECONDS);

    return c.json<LeaderboardSubmitResponse>({
      date: key.slice(key.lastIndexOf(':') + 1),
      bestScore,
      updated,
    });
  } catch (error) {
    console.error('API Leaderboard Submit Error:', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Unable to save leaderboard score' },
      500
    );
  }
});

api.get('/leaderboard', async (c) => {
  try {
    const key = dailyLeaderboardKey();
    const results = await redis.zRange(key, 0, LEADERBOARD_SIZE - 1, {
      by: 'rank',
      reverse: true,
    });
    const entries: LeaderboardEntry[] = results.map(({ member, score }) => ({
      username: member,
      score,
    }));

    return c.json<LeaderboardResponse>({
      date: key.slice(key.lastIndexOf(':') + 1),
      entries,
    });
  } catch (error) {
    console.error('API Leaderboard Fetch Error:', error);
    return c.json<ErrorResponse>(
      { status: 'error', message: 'Unable to load daily leaderboard' },
      500
    );
  }
});
