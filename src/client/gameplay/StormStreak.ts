export type StormStreakClearResult = {
  accepted: boolean;
  count: number;
  multiplier: number;
  tierReached: boolean;
};

export const getStormStreakMultiplier = (count: number): number => {
  if (count >= 10) return 2;
  if (count >= 6) return 1.5;
  if (count >= 3) return 1.25;
  return 1;
};

export const calculateStormStreakHazardPoints = (
  basePoints: number,
  streakCount: number,
  existingMultiplier: number,
  scoreScale: number
): number =>
  Math.floor(
    basePoints *
      getStormStreakMultiplier(streakCount) *
      existingMultiplier *
      scoreScale
  );

export class StormStreak {
  private readonly clearedObstacleIds = new Set<number>();
  private clearedCount = 0;
  private runEnded = false;

  get count(): number {
    return this.clearedCount;
  }

  get multiplier(): number {
    return getStormStreakMultiplier(this.clearedCount);
  }

  get isRunEnded(): boolean {
    return this.runEnded;
  }

  clearObstacle(obstacleId: number): StormStreakClearResult {
    const previousMultiplier = this.multiplier;
    if (this.runEnded || this.clearedObstacleIds.has(obstacleId)) {
      return {
        accepted: false,
        count: this.clearedCount,
        multiplier: previousMultiplier,
        tierReached: false,
      };
    }

    this.clearedObstacleIds.add(obstacleId);
    this.clearedCount += 1;
    const multiplier = this.multiplier;

    return {
      accepted: true,
      count: this.clearedCount,
      multiplier,
      tierReached: multiplier > previousMultiplier,
    };
  }

  endRun(): void {
    this.runEnded = true;
  }

  reset(): void {
    this.clearedObstacleIds.clear();
    this.clearedCount = 0;
    this.runEnded = false;
  }
}
