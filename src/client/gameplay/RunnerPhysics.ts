export type CollisionBounds = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

const GRAVITY = 1400;
const JUMP_VELOCITY = -650;
const LANDING_RECOVERY_SECONDS = 0.09;
const JUMP_BUFFER_SECONDS = 0.22;
const LATE_JUMP_WINDOW_SECONDS = 0.12;
const PHYSICS_STEP_SECONDS = 1 / 120;

export class RunnerPhysics {
  private verticalVelocity = 0;
  private recoveryRemaining = 0;
  private bufferedJumpRemaining = 0;
  private airborne = false;
  private positionY: number;
  private groundPositionY: number;

  constructor(initialY: number) {
    this.positionY = initialY;
    this.groundPositionY = initialY;
  }

  get y(): number {
    return this.positionY;
  }

  get isAirborne(): boolean {
    return this.airborne;
  }

  requestJump(): boolean {
    if (!this.airborne && this.recoveryRemaining <= 0) {
      this.startJump();
      return true;
    }

    if (
      this.recoveryRemaining <= JUMP_BUFFER_SECONDS &&
      (!this.airborne ||
        (this.verticalVelocity > 0 &&
          this.getTimeToGround() <= LATE_JUMP_WINDOW_SECONDS))
    ) {
      this.bufferedJumpRemaining = JUMP_BUFFER_SECONDS;
    }
    return false;
  }

  update(
    deltaSeconds: number,
    groundY: number,
    groundOffset: number
  ): boolean {
    this.groundPositionY = groundY - groundOffset;
    this.bufferedJumpRemaining = Math.max(
      0,
      this.bufferedJumpRemaining - deltaSeconds
    );

    if (!this.airborne) {
      this.recoveryRemaining = Math.max(
        0,
        this.recoveryRemaining - deltaSeconds
      );
      if (this.recoveryRemaining > 0 || this.bufferedJumpRemaining <= 0) {
        return false;
      }

      this.bufferedJumpRemaining = 0;
      this.startJump();
    }

    const wasAirborne = this.airborne;
    let remaining = deltaSeconds;
    const landingY = this.groundPositionY;
    while (remaining > 0 && this.airborne) {
      const step = Math.min(remaining, PHYSICS_STEP_SECONDS);
      this.verticalVelocity += GRAVITY * step;
      this.positionY += this.verticalVelocity * step;
      remaining -= step;

      if (this.positionY >= landingY) {
        this.positionY = landingY;
        this.verticalVelocity = 0;
        this.airborne = false;
        this.recoveryRemaining = LANDING_RECOVERY_SECONDS;
      }
    }

    return wasAirborne && !this.airborne;
  }

  setGroundPosition(groundY: number, groundOffset: number): void {
    this.groundPositionY = groundY - groundOffset;
    if (this.airborne) return;
    this.positionY = this.groundPositionY;
  }

  private startJump(): void {
    this.bufferedJumpRemaining = 0;
    this.airborne = true;
    this.verticalVelocity = JUMP_VELOCITY;
  }

  private getTimeToGround(): number {
    const distance = this.groundPositionY - this.positionY;
    if (distance <= 0) return 0;
    const discriminant =
      this.verticalVelocity * this.verticalVelocity + 2 * GRAVITY * distance;
    return (-this.verticalVelocity + Math.sqrt(discriminant)) / GRAVITY;
  }
}

export const getRunnerCollisionBounds = (
  x: number,
  y: number,
  isAirborne: boolean,
  stride: number
): CollisionBounds => {
  const left = x - 13;
  const right =
    x +
    (isAirborne
      ? 12
      : Math.max(11.5, 8 + stride, 10 - stride));
  const height = isAirborne ? 24 : 22 + Math.abs(stride);
  const top = y - 24.5;

  return { left, top, right, bottom: top + height + 24.5 };
};

export const getObstacleCollisionBounds = (
  x: number,
  y: number,
  width: number,
  height: number,
  kind: number
): CollisionBounds => {
  let boundsWidth = width;
  let boundsHeight = height;

  switch (kind % 4) {
    case 1:
      boundsWidth = Math.floor(width * 0.72) + 8;
      boundsHeight = height - 4;
      break;
    case 3:
      boundsHeight = height * 0.9;
      break;
  }

  return {
    left: x - boundsWidth / 2,
    top: y - boundsHeight / 2,
    right: x + boundsWidth / 2,
    bottom: y + boundsHeight / 2,
  };
};

export const intersectsDuringMotion = (
  firstStart: CollisionBounds,
  firstEnd: CollisionBounds,
  secondStart: CollisionBounds,
  secondEnd: CollisionBounds
): boolean => {
  const firstHalfWidth =
    Math.max(
      firstStart.right - firstStart.left,
      firstEnd.right - firstEnd.left
    ) / 2;
  const secondHalfWidth =
    Math.max(
      secondStart.right - secondStart.left,
      secondEnd.right - secondEnd.left
    ) / 2;
  const firstHalfHeight =
    Math.max(
      firstStart.bottom - firstStart.top,
      firstEnd.bottom - firstEnd.top
    ) / 2;
  const secondHalfHeight =
    Math.max(
      secondStart.bottom - secondStart.top,
      secondEnd.bottom - secondEnd.top
    ) / 2;
  const horizontalWindow = getOverlapWindow(
    (firstStart.left + firstStart.right) / 2 -
      (secondStart.left + secondStart.right) / 2,
    (firstEnd.left + firstEnd.right) / 2 -
      (secondEnd.left + secondEnd.right) / 2,
    firstHalfWidth + secondHalfWidth
  );
  if (!horizontalWindow) return false;

  const verticalWindow = getOverlapWindow(
    (firstStart.top + firstStart.bottom) / 2 -
      (secondStart.top + secondStart.bottom) / 2,
    (firstEnd.top + firstEnd.bottom) / 2 -
      (secondEnd.top + secondEnd.bottom) / 2,
    firstHalfHeight + secondHalfHeight
  );
  if (!verticalWindow) return false;

  return (
    Math.max(horizontalWindow[0], verticalWindow[0]) <=
    Math.min(horizontalWindow[1], verticalWindow[1])
  );
};

const getOverlapWindow = (
  startDifference: number,
  endDifference: number,
  combinedHalfSize: number
): [number, number] | null => {
  const difference = endDifference - startDifference;
  if (difference === 0) {
    return Math.abs(startDifference) <= combinedHalfSize
      ? [0, 1]
      : null;
  }

  const first = (-combinedHalfSize - startDifference) / difference;
  const second = (combinedHalfSize - startDifference) / difference;
  const entry = Math.max(0, Math.min(first, second));
  const exit = Math.min(1, Math.max(first, second));
  return entry <= exit ? [entry, exit] : null;
};
