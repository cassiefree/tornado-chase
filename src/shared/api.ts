export type InitResponse = {
  type: 'init';
  postId: string;
  count: number;
  username: string;
};

export type IncrementResponse = {
  type: 'increment';
  postId: string;
  count: number;
};

export type DecrementResponse = {
  type: 'decrement';
  postId: string;
  count: number;
};

export type LeaderboardEntry = {
  username: string;
  score: number;
};

export type LeaderboardResponse = {
  date: string;
  entries: LeaderboardEntry[];
};

export type LeaderboardSubmitResponse = {
  date: string;
  bestScore: number;
  updated: boolean;
};
