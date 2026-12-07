export class CampaignScore {
  private committedScoreValue = 0;
  private attemptScoreValue = 0;
  private completedLevelsValue = 0;

  get score(): number {
    return this.committedScoreValue + this.attemptScoreValue;
  }

  get completedLevels(): number {
    return this.completedLevelsValue;
  }

  addAttemptPoints(points: number): void {
    if (!Number.isSafeInteger(points) || points < 0) {
      throw new RangeError('Attempt points must be a non-negative safe integer');
    }

    this.attemptScoreValue += points;
  }

  completeLevel(): void {
    this.committedScoreValue += this.attemptScoreValue;
    this.attemptScoreValue = 0;
    this.completedLevelsValue += 1;
  }

  retryLevel(): void {
    this.attemptScoreValue = 0;
  }
}
