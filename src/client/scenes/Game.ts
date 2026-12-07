import { Scene } from 'phaser';
import * as Phaser from 'phaser';
import {
  CLOUD_TEXTURES,
  DEBRIS_TEXTURES,
  OBSTACLE_TEXTURES,
  PLAYER_TEXTURES,
  TORNADO_TEXTURES,
  drawStormEnvironment,
} from './EnvironmentArt';
import {
  COURSE_WARNING_LEAD_SECONDS,
  createObstaclePatternPlan,
  type CourseEvent,
  type FlyingDebrisEvent,
  type GroundObstacleEvent,
} from '../gameplay/ObstaclePatterns';
import {
  createLevelOneEvents,
  getLevelOneDurationSeconds,
} from '../gameplay/LevelOne';
import { CampaignScore } from '../gameplay/CampaignScore';
import {
  getObstacleCollisionBounds,
  getRunnerCollisionBounds,
  intersectsDuringMotion,
  type CollisionBounds,
  RunnerPhysics,
} from '../gameplay/RunnerPhysics';
import {
  calculateStormStreakHazardPoints,
  StormStreak,
} from '../gameplay/StormStreak';

const LEVEL_DURATIONS_SECONDS = [30, 45, 60, 75, 90] as const;
const CAMPAIGN_SCROLL_SPEED = 200;
const SHELTER_BONUSES = [100, 200, 300, 400, 500] as const;
const LEVEL_DISTANCE_MULTIPLIERS = [1, 1.2, 1.5, 1.8, 2.2] as const;
const DAILY_MULTIPLIERS = [2, 3, 4] as const;
const MULTIPLIER_DURATION_SECONDS = 6;
const SCORE_SCALE = 10;
const DISTANCE_UNITS_PER_SCORE_POINT = 100;
const COURSE_WARNING_DURATION_SECONDS = COURSE_WARNING_LEAD_SECONDS + 0.15;
const OBSTACLE_STREAK_MILESTONE = 5;
const PERFECT_JUMP_BONUS = 15;
const PERFECT_JUMP_IDEAL_SECONDS = 0.41;
const PERFECT_JUMP_WINDOW_SECONDS = 0.11;
const PERFECT_JUMP_PRECISION_BONUS = 10;
const COMBO_BONUS_PER_JUMP = 2;
const MAX_COMBO_BONUS = 20;

type PowerupPlan = {
  atSeconds: number;
  heightAboveGround: number;
  multiplier: number;
};

type LevelPlan = {
  events: CourseEvent[];
  powerup?: PowerupPlan;
};

type ActivePowerup = {
  sprite: Phaser.GameObjects.Container;
  multiplier: number;
  glow: Phaser.GameObjects.Ellipse;
};

type ActiveObstacle = {
  id: number;
  gameObject: Phaser.GameObjects.Container | Phaser.GameObjects.Image;
  collisionBounds: CollisionBounds;
  cleared: boolean;
  motion?: {
    sprite: Phaser.GameObjects.Image;
    baseY: number;
    amplitude: number;
    frequency: number;
    phase: number;
    startedAt: number;
  };
};

type EnvironmentArtwork = {
  sky: Phaser.GameObjects.Image;
  field: Phaser.GameObjects.Image;
  treeLine: Phaser.GameObjects.Image;
  structures: Phaser.GameObjects.Image;
  roadside: Phaser.GameObjects.Image;
};

export class Game extends Scene {
  private background!: Phaser.GameObjects.Graphics;
  private environmentArtwork!: EnvironmentArtwork;
  private lightning!: Phaser.GameObjects.Graphics;
  private tornado!: Phaser.GameObjects.Container;
  private tornadoArtwork!: Phaser.GameObjects.Image;
  private tornadoDebris: {
    sprite: Phaser.GameObjects.Image;
    phase: number;
    speed: number;
    radius: number;
    angle: number;
  }[] = [];
  private player!: Phaser.GameObjects.Container;
  private playerArtwork!: Phaser.GameObjects.Image;
  private playerRimLight!: Phaser.GameObjects.Image;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private rain: Phaser.GameObjects.Rectangle[] = [];
  private windStreaks: Phaser.GameObjects.Rectangle[] = [];
  private parallaxClouds: {
    sprite: Phaser.GameObjects.TileSprite;
    speed: number;
    yRatio: number;
    heightRatio: number;
    alpha: number;
  }[] = [];
  private ambientDebris: {
    sprite: Phaser.GameObjects.Image;
    speed: number;
    spin: number;
    phase: number;
    baseY: number;
  }[] = [];
  private tornadoFrame = 0;
  private tornadoFrameTimer = 0;
  private hudPanel!: Phaser.GameObjects.Rectangle;
  private levelText!: Phaser.GameObjects.Text;
  private stormStreakPanel!: Phaser.GameObjects.Rectangle;
  private stormStreakText!: Phaser.GameObjects.Text;
  private controlsText!: Phaser.GameObjects.Text;
  private progressLabel!: Phaser.GameObjects.Text;
  private progressTrack!: Phaser.GameObjects.Rectangle;
  private progressFill!: Phaser.GameObjects.Rectangle;
  private progressTrackWidth = 0;
  private obstacles: ActiveObstacle[] = [];
  private powerups: ActivePowerup[] = [];
  private coursePlan: LevelPlan[] = [];
  private stormStreak = new StormStreak();
  private perfectJumpObstacles = new Set<ActiveObstacle>();
  private perfectJumpPrecisionBonuses = new Map<ActiveObstacle, number>();

  private runnerPhysics!: RunnerPhysics;
  private jumpKeys: Phaser.Input.Keyboard.Key[] = [];
  private jumpRequested = false;
  private playerStride = 0;
  private scoreLedger = new CampaignScore();
  private distanceScoreRemainder = 0;
  private obstaclesCleared = 0;
  private scoreText!: Phaser.GameObjects.Text;
  private randomState = 0;
  private gameEnded = false;
  private isTransitioning = false;
  private level = 1;
  private levelElapsed = 0;
  private nextCourseEventIndex = 0;
  private nextCourseWarningIndex = 0;
  private nextObstacleId = 0;
  private powerupSpawned = false;
  private activeWindGustRemaining = 0;
  private activeWindGustMultiplier = 1;
  private courseWarningText = '';
  private courseWarningExpiresAt = 0;
  private perfectJumpStreak = 0;
  private activeMultiplier = 1;
  private multiplierExpiresAt = 0;
  private lastMultiplierHudText = '';
  private shelter: Phaser.GameObjects.Container | null = null;
  private groundY = 0;
  private lightningTimer = 0;
  private elapsedTime = 0;
  private readonly playerGroundOffset = 25;

  private get score(): number {
    return this.scoreLedger.score;
  }

  constructor() {
    super('Game');
  }

  create() {
    const width = this.scale.width;
    const height = this.scale.height;
    this.jumpRequested = false;
    this.scoreLedger = new CampaignScore();
    this.stormStreak = new StormStreak();
    this.nextObstacleId = 0;
    this.powerups = [];
    this.coursePlan = [];
    this.perfectJumpObstacles.clear();
    this.perfectJumpPrecisionBonuses.clear();
    this.randomState = this.seedForRun();
    this.coursePlan = this.createRunCourse();
    this.gameEnded = false;
    this.isTransitioning = false;
    this.level = 1;
    this.levelElapsed = 0;
    this.nextCourseEventIndex = 0;
    this.nextCourseWarningIndex = 0;
    this.distanceScoreRemainder = 0;
    this.obstaclesCleared = 0;
    this.powerupSpawned = false;
    this.activeWindGustRemaining = 0;
    this.activeWindGustMultiplier = 1;
    this.courseWarningText = '';
    this.courseWarningExpiresAt = 0;
    this.perfectJumpStreak = 0;
    this.activeMultiplier = 1;
    this.multiplierExpiresAt = 0;
    this.lastMultiplierHudText = '';
    this.shelter = null;
    this.elapsedTime = 0;
    this.obstacles = [];
    this.windStreaks = [];
    this.ambientDebris = [];
    this.parallaxClouds = [];
    this.tornadoDebris = [];
    this.playerStride = 0;
    this.tornadoFrame = 0;
    this.tornadoFrameTimer = 0;
    this.groundY = height * 0.82;
    this.runnerPhysics = new RunnerPhysics(
      this.groundY - this.playerGroundOffset
    );
    this.cameras.main.setBackgroundColor('#426b78');

    this.background = this.add.graphics().setDepth(-2);
    this.drawBackground(width, height);
    this.createEnvironmentArtwork(width, height);
    this.createParallaxClouds(width, height);
    this.createWindGusts(width, height);
    this.tornado = this.createTornado(width, height);
    this.updateTornadoDebris(0, 1);
    this.playerShadow = this.add
      .ellipse(this.playerX(width), this.groundY - 3, 32, 8, 0x171a28, 0.38)
      .setDepth(0.8);

    this.player = this.createPlayer(
      this.playerX(width),
      this.groundY - this.playerGroundOffset
    );
    this.createWeather(width, height);

    this.hudPanel = this.add
      .rectangle(width / 2, 48, 420, 90, 0x171a28, 0.94)
      .setStrokeStyle(3, 0xf3cb79, 0.95)
      .setDepth(5);

    this.levelText = this.add
      .text(width / 2, 18, `LEVEL ${this.level}/5`, {
        fontSize: '16px',
        color: '#dce0ff',
        fontFamily: 'monospace',
        fontStyle: 'bold',
        stroke: '#171a28',
        strokeThickness: 3,
      })
      .setOrigin(0, 0.5)
      .setDepth(6);

    this.scoreText = this.add
      .text(width / 2, 18, this.scoreLabel(), {
        fontSize: '18px',
        color: '#f3cb79',
        fontFamily: 'monospace',
        fontStyle: 'bold',
        stroke: '#171a28',
        strokeThickness: 3,
      })
      .setOrigin(1, 0.5)
      .setDepth(6);

    this.stormStreakPanel = this.add
      .rectangle(width / 2, 37, 220, 19, 0x22263b, 0.96)
      .setStrokeStyle(1, 0x737ca7, 0.95)
      .setDepth(5.5);
    this.stormStreakText = this.add
      .text(width / 2, 37, 'STORM STREAK 0  1.0X', {
        fontSize: '13px',
        color: '#c4cae5',
        fontFamily: 'monospace',
        fontStyle: 'bold',
        stroke: '#171a28',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(6);

    this.controlsText = this.add
      .text(width / 2, 55, 'TAP / SPACE / UP TO JUMP', {
        fontSize: '13px',
        color: '#c4cae5',
        fontFamily: 'monospace',
        stroke: '#171a28',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(6);

    this.progressLabel = this.add
      .text(0, 0, 'TO SHELTER', {
        fontSize: '8px',
        color: '#9ca4ca',
        fontFamily: 'monospace',
        fontStyle: 'bold',
        stroke: '#171a28',
        strokeThickness: 2,
      })
      .setOrigin(0, 0.5)
      .setDepth(6);

    this.progressTrack = this.add
      .rectangle(0, 0, 1, 7, 0x30364b)
      .setStrokeStyle(1, 0x737ca7, 0.95)
      .setDepth(6);

    this.progressFill = this.add
      .rectangle(0, 0, 0, 3, 0x7fe0a2)
      .setOrigin(0, 0.5)
      .setDepth(7);

    this.layoutHud(width);
    this.updateLevelProgress();
    this.updateStormStreakHud();
    this.updateMultiplierHud();

    const requestJump = () => {
      if (!this.gameEnded && !this.isTransitioning) {
        this.jumpRequested = true;
      }
    };
    this.input.on('pointerdown', requestJump);
    const keyboard = this.input.keyboard;
    this.jumpKeys = keyboard
      ? [
          keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
          keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
        ]
      : [];

    const handleResize = (gameSize: Phaser.Structs.Size) => {
      this.groundY = gameSize.height * 0.82;
      this.drawBackground(gameSize.width, gameSize.height);
      this.layoutEnvironmentArtwork(gameSize.width, gameSize.height);
      this.layoutParallaxClouds(gameSize.width, gameSize.height);
      this.createWindGusts(gameSize.width, gameSize.height);
      const tornadoScale = Math.min(
        1,
        gameSize.width / 650,
        gameSize.height / 380
      );
      this.tornado.setScale(tornadoScale);
      this.tornado.setPosition(
        Math.max(
          48 * tornadoScale,
          Math.max(gameSize.width * 0.27, 60) - 48 * tornadoScale - 32
        ),
        this.groundY - 4
      );
      this.playerShadow.setPosition(this.player.x, this.groundY - 3);
      this.layoutHud(gameSize.width);

      this.player.setX(this.playerX(gameSize.width));
      this.runnerPhysics.setGroundPosition(
        this.groundY,
        this.playerGroundOffset
      );
      this.player.setY(this.runnerPhysics.y);
      this.playerStride = 0;
      this.rain.forEach((drop, index) => {
        drop.setPosition(
          (index * 37) % gameSize.width,
          (index * 53) % gameSize.height
        );
      });
      this.ambientDebris.forEach((debris, index) => {
        debris.baseY =
          gameSize.height * (0.44 + ((index * 11) % 32) / 100);
        debris.sprite.setPosition(
          (index * gameSize.width) / this.ambientDebris.length,
          debris.baseY
        );
      });
    };
    this.scale.on('resize', handleResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off('pointerdown', requestJump);
      this.scale.off('resize', handleResize);
      this.jumpKeys = [];
    });
  }

  override update(_time: number, delta: number) {
    const keyboardJumpPressed = this.jumpKeys.some((key) =>
      Phaser.Input.Keyboard.JustDown(key)
    );
    if (this.gameEnded || this.isTransitioning) {
      this.jumpRequested = false;
      return;
    }

    const dt = delta / 1000;
    const previousPlayerBounds = this.getPlayerCollisionBounds();
    if (this.jumpRequested || keyboardJumpPressed) {
      this.attemptJump();
    }
    this.jumpRequested = false;
    this.elapsedTime += dt;
    this.levelElapsed += dt;
    if (
      this.activeMultiplier > 1 &&
      this.elapsedTime >= this.multiplierExpiresAt
    ) {
      this.activeMultiplier = 1;
    }
    const levelDuration =
      this.getCurrentLevelDuration();
    const levelPlan = this.coursePlan[this.level - 1];
    if (!this.shelter && levelPlan) {
      this.processCourseEvents(levelPlan);
      if (
        levelPlan.powerup &&
        !this.powerupSpawned &&
        levelPlan.powerup.atSeconds <= this.levelElapsed
      ) {
        const powerup = this.createPowerup(
          this.scale.width + 40,
          this.groundY - levelPlan.powerup.heightAboveGround,
          levelPlan.powerup.multiplier
        );
        this.powerups.push(powerup);
        this.powerupSpawned = true;
      }
    }

    const windSpeedMultiplier = this.getFrameWindSpeedMultiplier(dt);
    const obstacleSpeed = this.getObstacleSpeed();
    this.awardDistancePoints(obstacleSpeed, dt);
    this.updateWindGusts(dt, obstacleSpeed);
    this.updateParallaxClouds(dt, windSpeedMultiplier);
    this.updateLevelProgress();
    this.animateRunner(_time);
    this.updateWeather(dt);
    this.updateAmbientDebris(dt, windSpeedMultiplier);
    this.animateTornado(dt);
    this.updateTornadoDebris(dt, windSpeedMultiplier);
    this.tornado.x = Math.max(
      48 * this.tornado.scaleX,
      this.player.x - 48 * this.tornado.scaleX - 32
    );

    const landed = this.runnerPhysics.update(
      dt,
      this.groundY,
      this.playerGroundOffset
    );
    this.player.setY(this.runnerPhysics.y);
    if (landed) {
      this.showLandingDust();
      this.playLandingAnimation();
    }
    this.updatePlayerShadow();

    if (this.levelElapsed >= levelDuration && !this.shelter) {
      this.shelter = this.createShelter(this.scale.width + 100);
    }

    // Move obstacles toward the player
    const playerBounds = this.getPlayerCollisionBounds();
    const playerRectangle = new Phaser.Geom.Rectangle(
      playerBounds.left,
      playerBounds.top,
      playerBounds.right - playerBounds.left,
      playerBounds.bottom - playerBounds.top
    );
    for (const obstacle of this.obstacles) {
      const previousObstacleBounds = { ...obstacle.collisionBounds };
      if (obstacle.motion) {
        const motionTime = this.elapsedTime - obstacle.motion.startedAt;
        const motionPhase =
          motionTime * obstacle.motion.frequency + obstacle.motion.phase;
        obstacle.motion.sprite.x -= obstacleSpeed * dt;
        obstacle.motion.sprite.y =
          obstacle.motion.baseY +
          Math.sin(motionPhase) * obstacle.motion.amplitude;
        obstacle.motion.sprite.setRotation(Math.sin(motionPhase) * 0.18);
        obstacle.collisionBounds = this.collisionBoundsFromRectangle(
          obstacle.motion.sprite.getBounds()
        );
      } else {
        obstacle.gameObject.x -= obstacleSpeed * dt;
        obstacle.collisionBounds.left -= obstacleSpeed * dt;
        obstacle.collisionBounds.right -= obstacleSpeed * dt;
      }

      if (
        intersectsDuringMotion(
          previousPlayerBounds,
          playerBounds,
          previousObstacleBounds,
          obstacle.collisionBounds
        )
      ) {
        this.suckUpPlayer();
        return;
      }

      if (
        !obstacle.cleared &&
        obstacle.collisionBounds.right < playerBounds.left
      ) {
        obstacle.cleared = true;
        const perfect = this.perfectJumpObstacles.delete(obstacle);
        const precisionBonus =
          this.perfectJumpPrecisionBonuses.get(obstacle) ?? 0;
        this.perfectJumpPrecisionBonuses.delete(obstacle);
        this.awardObstacleClear(obstacle, perfect, precisionBonus);
      }
    }

    // Remove obstacles that have left the screen
    this.obstacles = this.obstacles.filter((obstacle) => {
      if (obstacle.gameObject.x < -50) {
        obstacle.gameObject.destroy();
        this.perfectJumpObstacles.delete(obstacle);
        this.perfectJumpPrecisionBonuses.delete(obstacle);
        return false;
      }

      return true;
    });

    this.powerups = this.powerups.filter((powerup) => {
      powerup.sprite.x -= obstacleSpeed * dt;
      powerup.glow.x -= obstacleSpeed * dt;
      if (
        this.runnerPhysics.isAirborne &&
        Phaser.Geom.Intersects.RectangleToRectangle(
          playerRectangle,
          powerup.sprite.getBounds()
        )
      ) {
        this.activateMultiplier(powerup.multiplier);
        powerup.sprite.destroy();
        powerup.glow.destroy();
        return false;
      }
      if (powerup.sprite.x < -50) {
        powerup.sprite.destroy();
        powerup.glow.destroy();
        return false;
      }
      return true;
    });
    this.activeWindGustRemaining = Math.max(
      0,
      this.activeWindGustRemaining - dt
    );
    if (this.activeWindGustRemaining === 0) {
      this.activeWindGustMultiplier = 1;
    }

    if (this.shelter) {
      this.shelter.x -= obstacleSpeed * dt;
      if (this.shelter.x <= this.player.x + 24) {
        this.finishLevel();
      }
    }

    this.updateMultiplierHud();
  }

  private drawBackground(width: number, height: number) {
    drawStormEnvironment(this.background, width, height, height * 0.82);
  }

  private createEnvironmentArtwork(width: number, height: number): void {
    this.environmentArtwork = {
      sky: this.add.image(0, 0, 'storm-sky').setDepth(-1.95),
      field: this.add.image(0, 0, 'storm-field').setDepth(-1.9),
      treeLine: this.add.image(0, 0, 'tree-line').setDepth(-1.85),
      structures: this.add
        .image(0, 0, 'rural-structures')
        .setDepth(-1.8),
      roadside: this.add.image(0, 0, 'roadside-props').setDepth(-1.7),
    };
    this.layoutEnvironmentArtwork(width, height);
  }

  private layoutEnvironmentArtwork(width: number, height: number): void {
    const groundY = height * 0.82;
    const centerCover = (
      image: Phaser.GameObjects.Image,
      layerHeight: number,
      centerY: number
    ): void => {
      const scale = Math.max(width / image.width, layerHeight / image.height);
      image.setScale(scale).setPosition(width / 2, centerY);
    };

    centerCover(this.environmentArtwork.sky, height * 0.56, height * 0.28);
    centerCover(
      this.environmentArtwork.field,
      height * 0.4,
      height * 0.62
    );
    centerCover(
      this.environmentArtwork.treeLine,
      height * 0.3,
      height * 0.67
    );
    centerCover(
      this.environmentArtwork.structures,
      height * 0.15,
      groundY - height * 0.075
    );

    const roadsideHeight = height * 0.2;
    const roadsideScale = Math.min(
      (width * 0.72) / this.environmentArtwork.roadside.width,
      roadsideHeight / this.environmentArtwork.roadside.height
    );
    this.environmentArtwork.roadside
      .setScale(roadsideScale)
      .setPosition(width * 0.7, groundY - roadsideHeight / 2);
  }

  private createParallaxClouds(width: number, height: number): void {
    this.parallaxClouds = [
      {
        sprite: this.add
          .tileSprite(
            width / 2,
            height * 0.14,
            width,
            height * 0.16,
            CLOUD_TEXTURES[0]
          )
          .setAlpha(0.35)
          .setDepth(-1.5),
        speed: 4,
        yRatio: 0.14,
        heightRatio: 0.16,
        alpha: 0.35,
      },
      {
        sprite: this.add
          .tileSprite(
            width / 2,
            height * 0.29,
            width,
            height * 0.13,
            CLOUD_TEXTURES[1]
          )
          .setAlpha(0.24)
          .setDepth(-1),
        speed: 11,
        yRatio: 0.29,
        heightRatio: 0.13,
        alpha: 0.24,
      },
    ];
  }

  private layoutParallaxClouds(width: number, height: number): void {
    for (const layer of this.parallaxClouds) {
      layer.sprite
        .setPosition(width / 2, height * layer.yRatio)
        .setSize(width, height * layer.heightRatio)
        .setAlpha(layer.alpha);
    }
  }

  private updateParallaxClouds(delta: number, windMultiplier: number): void {
    const stormIntensity = 1 + (this.level - 1) * 0.08;
    for (const layer of this.parallaxClouds) {
      layer.sprite.tilePositionX +=
        layer.speed * delta * windMultiplier * stormIntensity;
    }
  }

  private playerX(width: number): number {
    return Math.max(width * 0.27, 60);
  }

  private createWindGusts(width: number, height: number): void {
    this.windStreaks.forEach((streak) => streak.destroy());
    const streakCount = Math.max(6, Math.ceil(width / 72));
    this.windStreaks = Array.from({ length: streakCount }, (_, index) => {
      const streakWidth = 22 + (index % 3) * 14;
      const streakY = height * (0.12 + ((index * 17) % 38) / 100);
      return this.add
        .rectangle(
          (index * width) / streakCount,
          streakY,
          streakWidth,
          2,
          index % 2 === 0 ? 0xc3d1c8 : 0x344c50
        )
        .setOrigin(0, 0.5)
        .setAlpha(0.18)
        .setDepth(0.25);
    });
  }

  private updateWindGusts(delta: number, obstacleSpeed: number): void {
    const width = this.scale.width;
    const gustActive = this.activeWindGustRemaining > 0;
    const windWarning =
      this.elapsedTime < this.courseWarningExpiresAt &&
      this.courseWarningText.includes('WIND');
    for (const [index, streak] of this.windStreaks.entries()) {
      const idleAlpha =
        0.14 + (Math.sin(this.elapsedTime * 4 + index) + 1) * 0.04;
      let streakColor = index % 2 === 0 ? 0xc3d1c8 : 0x344c50;
      let streakAlpha = idleAlpha;
      let speedMultiplier = 1;
      if (windWarning) {
        streakColor = 0xdce0ff;
        streakAlpha = 0.46;
        speedMultiplier = 1.35;
      }
      if (gustActive) {
        streakColor = 0xf3cb79;
        streakAlpha = 0.78;
        speedMultiplier = 2;
      }
      streak.setAlpha(streakAlpha).setFillStyle(streakColor);
      streak.x -=
        (28 + obstacleSpeed * 0.2 + (index % 3) * 8) *
        delta *
        speedMultiplier;
      if (streak.x + streak.width < 0) {
        streak.x = width + streak.width;
      }
    }
  }

  private createTornado(width: number, height: number) {
    const scale = Math.min(1, width / 650, height / 380);
    const playerX = Math.max(width * 0.27, 60);
    const tornado = this.add
      .container(
        Math.max(48 * scale, playerX - 48 * scale - 32),
        this.groundY - 4
      )
      .setScale(scale)
      .setDepth(1);
    this.tornadoArtwork = this.add
      .image(-27, 0, TORNADO_TEXTURES[0])
      .setOrigin(0.5, 1)
      .setDisplaySize(150, 225);
    tornado.add(this.tornadoArtwork);
    this.tornadoDebris = Array.from({ length: 6 }, (_, index) => {
      const sprite = this.add
        .image(
          0,
          -30 - index * 24,
          DEBRIS_TEXTURES[index % DEBRIS_TEXTURES.length] ?? DEBRIS_TEXTURES[0]
        )
        .setDisplaySize(15 + (index % 3) * 3, 11 + (index % 2) * 3)
        .setAlpha(0.82);
      tornado.add(sprite);
      return {
        sprite,
        phase: index / 6,
        speed: 2.4 + (index % 3) * 0.45,
        radius: 25 + (index % 4) * 7,
        angle: 0,
      };
    });

    return tornado;
  }

  private animateTornado(delta: number): void {
    this.tornadoFrameTimer += delta;
    this.tornadoArtwork.setAngle(Math.sin(this.elapsedTime * 2.2) * 1.2);
    if (this.tornadoFrameTimer < 0.12) return;

    this.tornadoFrameTimer %= 0.12;
    this.tornadoFrame = (this.tornadoFrame + 1) % TORNADO_TEXTURES.length;
    this.tornadoArtwork.setTexture(
      TORNADO_TEXTURES[this.tornadoFrame] ?? TORNADO_TEXTURES[0]
    );
  }

  private updateTornadoDebris(delta: number, windMultiplier: number): void {
    for (const debris of this.tornadoDebris) {
      const heightProgress = (this.elapsedTime * 0.17 + debris.phase) % 1;
      debris.angle += debris.speed * delta * windMultiplier;
      const angle = debris.angle + debris.phase * Math.PI * 2;
      const outward = Math.sin(heightProgress * Math.PI) * 17;
      debris.sprite.x = Math.sin(angle) * (debris.radius + outward);
      debris.sprite.y = -31 - heightProgress * 166;
      debris.sprite.rotation = angle * 0.8;
      debris.sprite.setAlpha(0.3 + Math.sin(heightProgress * Math.PI) * 0.55);
    }
  }

  private createWeather(width: number, height: number) {
    const dropCount = Math.min(42, Math.max(14, Math.floor(width / 12)));
    this.rain = Array.from({ length: dropCount }, (_, index) =>
      this.add
        .rectangle(
          (index * 37) % width,
          (index * 53) % height,
          2,
          10,
          index % 3 === 0 ? 0xc2e0e0 : 0x9fc3ce,
          0.48
        )
        .setAngle(14)
        .setDepth(0.45)
    );
    const debrisCount = 12;
    this.ambientDebris = Array.from({ length: debrisCount }, (_, index) => {
      const sprite = this.add
        .image(
          (index * width) / debrisCount,
          height * (0.44 + ((index * 11) % 32) / 100),
          DEBRIS_TEXTURES[index % DEBRIS_TEXTURES.length] ??
            DEBRIS_TEXTURES[0]
        )
        .setDisplaySize(17 + (index % 4) * 5, 13 + (index % 3) * 4)
        .setAlpha(0.7 + (index % 3) * 0.08)
        .setDepth(0.65);

      return {
        sprite,
        speed: 38 + (index % 5) * 16,
        spin:
          index % 2 === 0
            ? 1.2 + (index % 3) * 0.3
            : -1.5 - (index % 4) * 0.25,
        phase: index * 1.37,
        baseY: sprite.y,
      };
    });
    this.lightning = this.add.graphics().setAlpha(0).setDepth(0.5);
    this.lightningTimer = Phaser.Math.FloatBetween(3, 6);
  }

  private updateAmbientDebris(delta: number, windMultiplier: number): void {
    const width = this.scale.width;
    for (const debris of this.ambientDebris) {
      debris.sprite.x -= debris.speed * delta * windMultiplier;
      debris.sprite.rotation += debris.spin * delta * windMultiplier;
      debris.sprite.y =
        debris.baseY + Math.sin(this.elapsedTime * 2 + debris.phase) * 7;
      if (debris.sprite.x < -32) debris.sprite.x = width + 32;
    }
  }

  private updateWeather(delta: number) {
    const width = this.scale.width;
    const height = this.scale.height;

    for (const drop of this.rain) {
      drop.x -= 36 * delta;
      drop.y += 230 * delta;
      if (drop.y > height || drop.x < 0) {
        drop.setPosition(
          width + Phaser.Math.Between(0, 20),
          Phaser.Math.Between(-20, 0)
        );
      }
    }

    this.lightningTimer -= delta;
    if (this.lightningTimer <= 0) {
      this.flashLightning(width, height);
      this.lightningTimer = Phaser.Math.FloatBetween(9, 15);
    }
  }

  private flashLightning(width: number, height: number) {
    const unit = Math.max(2, Math.round(width / 100));
    const x = width * 0.78;
    const y = height * 0.2;

    this.lightning.clear();
    this.lightning.setAlpha(0.9);
    this.lightning.fillStyle(0xeaf0cb);
    this.lightning.fillRect(x, y, unit * 4, unit * 3);
    this.lightning.fillRect(x + unit, y + unit * 3, unit * 3, unit * 3);
    this.lightning.fillRect(x - unit * 2, y + unit * 6, unit * 4, unit * 3);
    this.lightning.fillRect(x - unit * 4, y + unit * 9, unit * 4, unit * 3);
    this.lightning.fillStyle(0xffffff);
    this.lightning.fillRect(x + unit, y + unit, unit, unit * 2);

    this.tweens.add({
      targets: this.lightning,
      alpha: 0,
      duration: 420,
      onComplete: () => this.lightning.clear(),
    });
  }

  private createPlayer(x: number, y: number) {
    const player = this.add.container(x, y).setDepth(2);
    this.playerRimLight = this.add
      .image(0, 0, PLAYER_TEXTURES[0])
      .setDisplaySize(40, 58)
      .setTint(0xf3cb79)
      .setTintMode(Phaser.TintModes.FILL)
      .setAlpha(0.9);
    this.playerArtwork = this.add
      .image(0, 0, PLAYER_TEXTURES[0])
      .setDisplaySize(36, 54);
    player.add([this.playerRimLight, this.playerArtwork]);

    return player;
  }

  private attemptJump(): void {
    if (
      this.gameEnded ||
      this.isTransitioning ||
      !this.runnerPhysics.requestJump()
    ) {
      return;
    }

    const target = this.obstacles.find(
      (obstacle) => obstacle.gameObject.x > this.player.x
    );
    if (!target) return;

    const timeToObstacle =
      (target.gameObject.x - this.player.x) /
      (this.getObstacleSpeed() * this.getWindSpeedMultiplier());
    if (timeToObstacle < 0.3 || timeToObstacle > 0.52) return;

    this.perfectJumpObstacles.add(target);
    const timingError = Math.abs(timeToObstacle - PERFECT_JUMP_IDEAL_SECONDS);
    const precisionBonus = Math.round(
      PERFECT_JUMP_PRECISION_BONUS *
        (1 - timingError / PERFECT_JUMP_WINDOW_SECONDS)
    );
    this.perfectJumpPrecisionBonuses.set(target, Math.max(0, precisionBonus));
  }

  private animateRunner(time: number) {
    const airborne = this.runnerPhysics.isAirborne;
    const frame = airborne
      ? 3 + Math.floor(time / 150) % 2
      : Math.floor(time / 115) % PLAYER_TEXTURES.length;
    const texture = PLAYER_TEXTURES[frame] ?? PLAYER_TEXTURES[0];
    this.playerArtwork.setTexture(texture);
    this.playerRimLight.setTexture(texture);
    this.playerStride = airborne ? 0 : Math.round(Math.sin(time * 0.018) * 3);
    const runnerY = airborne
      ? Math.round(Math.sin(time * 0.02))
      : Math.round(Math.sin(time * 0.015));
    const runnerAngle = airborne ? -7 : 0;
    this.playerArtwork.setPosition(0, runnerY).setAngle(runnerAngle);
    this.playerRimLight.setPosition(0, runnerY).setAngle(runnerAngle);
  }

  private playLandingAnimation(): void {
    this.tweens.killTweensOf(this.player);
    this.player.setScale(1);
    this.tweens.add({
      targets: this.player,
      scaleX: 1.07,
      scaleY: 0.9,
      duration: 70,
      ease: 'Quad.easeOut',
      yoyo: true,
      onComplete: () => this.player.setScale(1),
    });
  }

  private getPlayerCollisionBounds(): CollisionBounds {
    return getRunnerCollisionBounds(
      this.player.x,
      this.player.y,
      this.runnerPhysics.isAirborne,
      this.playerStride
    );
  }

  private updatePlayerShadow(): void {
    const heightAboveGround = Math.max(
      0,
      this.groundY - this.playerGroundOffset - this.player.y
    );
    this.playerShadow
      .setPosition(this.player.x, this.groundY - 3)
      .setScale(Math.max(0.58, 1 - heightAboveGround / 220), 1)
      .setAlpha(Math.max(0.12, 0.38 - heightAboveGround / 500));
  }

  private showLandingDust(): void {
    const impact = this.add
      .graphics()
      .setPosition(
        this.player.x,
        this.runnerPhysics.y + this.playerGroundOffset
      )
      .setDepth(1.8);
    impact.fillStyle(0xf3cb79, 0.92);
    impact.fillRect(-16, -4, 5, 2);
    impact.fillRect(-11, -7, 4, 2);
    impact.fillRect(-6, -3, 4, 2);
    impact.fillRect(3, -3, 5, 2);
    impact.fillRect(10, -6, 4, 2);
    impact.fillRect(15, -3, 4, 2);
    impact.fillStyle(0xdce0ff, 0.88);
    impact.fillRect(-13, -11, 2, 4);
    impact.fillRect(10, -12, 2, 4);
    impact.fillRect(-21, -2, 3, 2);
    impact.fillRect(18, -2, 3, 2);
    impact.fillStyle(0xffffff, 0.95);
    impact.fillRect(-3, -6, 6, 2);

    this.tweens.add({
      targets: impact,
      y: impact.y - 2,
      scaleX: 1.35,
      scaleY: 1.25,
      alpha: 0,
      duration: 210,
      ease: 'Quad.easeOut',
      onComplete: () => impact.destroy(),
    });
  }

  private showPointPopup(label: string, color: string): void {
    const popup = this.add
      .text(this.player.x + 14, this.player.y - 48, label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color,
        stroke: '#171a28',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(7);

    this.tweens.add({
      targets: popup,
      y: popup.y - 20,
      alpha: 0,
      duration: 650,
      ease: 'Quad.easeOut',
      onComplete: () => popup.destroy(),
    });
  }

  private createObstacle(
    x: number,
    y: number,
    height: number,
    width: number,
    kind: number
  ): ActiveObstacle {
    const obstacle = this.add.container(x, y).setDepth(1);
    const debris = this.add.graphics();
    const geometryKind = kind % 4;
    const collisionBounds = getObstacleCollisionBounds(
      x,
      y,
      width,
      height,
      kind
    );
    const boundsWidth = collisionBounds.right - collisionBounds.left;
    const boundsHeight = collisionBounds.bottom - collisionBounds.top;

    switch (geometryKind) {
      case 0:
        this.drawBrokenBoards(debris, width, height);
        break;
      case 1:
        this.drawMetalBarrel(debris, width, height);
        break;
      case 2:
        this.drawRoofing(debris, width, height);
        break;
      default:
        this.drawTreeBranches(debris, width, height);
        break;
    }

    const textureIndex = geometryKind * 2 + ((width + height) % 2);
    const textureKey = OBSTACLE_TEXTURES[textureIndex] ?? OBSTACLE_TEXTURES[0];
    const sprite = this.add.image(0, 0, textureKey);
    const scale = Math.min(
      (boundsWidth - 2) / sprite.width,
      (boundsHeight - 2) / sprite.height
    );
    sprite.setScale(scale);

    debris.setAlpha(0);
    obstacle.add([debris, sprite]);
    return {
      id: this.nextObstacleId++,
      gameObject: obstacle,
      collisionBounds,
      cleared: false,
    };
  }

  private createFlyingDebris(event: FlyingDebrisEvent): ActiveObstacle {
    const texture = DEBRIS_TEXTURES[event.textureIndex] ?? DEBRIS_TEXTURES[0];
    const sprite = this.add
      .image(
        this.scale.width + 40,
        this.groundY - event.heightAboveGround,
        texture
      )
      .setOrigin(0.5)
      .setDisplaySize(event.displayWidth, event.displayHeight)
      .setDepth(1);
    const collisionBounds = this.collisionBoundsFromRectangle(
      sprite.getBounds()
    );

    return {
      id: this.nextObstacleId++,
      gameObject: sprite,
      collisionBounds,
      cleared: false,
      motion: {
        sprite,
        baseY: sprite.y,
        amplitude: event.motionAmplitude,
        frequency: event.motionFrequency,
        phase: event.motionPhase,
        startedAt: this.elapsedTime,
      },
    };
  }

  private collisionBoundsFromRectangle(
    rectangle: Phaser.Geom.Rectangle
  ): CollisionBounds {
    return {
      left: rectangle.left,
      top: rectangle.top,
      right: rectangle.right,
      bottom: rectangle.bottom,
    };
  }

  private processCourseEvents(levelPlan: LevelPlan): void {
    while (this.nextCourseWarningIndex < levelPlan.events.length) {
      const event = levelPlan.events[this.nextCourseWarningIndex];
      if (!event || event.warningAtSeconds > this.levelElapsed) break;

      this.showCourseWarning(event.warningText);
      this.nextCourseWarningIndex += 1;
    }

    while (this.nextCourseEventIndex < levelPlan.events.length) {
      const event = levelPlan.events[this.nextCourseEventIndex];
      if (!event || event.atSeconds > this.levelElapsed) break;

      if (event.type === 'ground-obstacle') {
        this.obstacles.push(this.createGroundObstacle(event));
      } else if (event.type === 'flying-debris') {
        this.obstacles.push(this.createFlyingDebris(event));
      } else {
        this.activeWindGustRemaining = event.durationSeconds;
        this.activeWindGustMultiplier = event.speedMultiplier;
      }

      this.nextCourseEventIndex += 1;
    }
  }

  private createGroundObstacle(event: GroundObstacleEvent): ActiveObstacle {
    return this.createObstacle(
      this.scale.width + 40,
      this.groundY - event.height / 2,
      event.height,
      event.width,
      event.kind
    );
  }

  private showCourseWarning(label: string): void {
    this.courseWarningText = label;
    this.courseWarningExpiresAt =
      this.elapsedTime + COURSE_WARNING_DURATION_SECONDS;
    this.updateMultiplierHud();
  }

  private createPowerup(
    x: number,
    y: number,
    multiplier: number
  ): ActivePowerup {
    const color =
      multiplier === 2 ? 0x7fe0a2 : multiplier === 3 ? 0xf3cb79 : 0xe59aef;
    const glow = this.add
      .ellipse(x, y, 48, 54, color, 0.16)
      .setStrokeStyle(2, color, 0.72)
      .setDepth(1.8);
    const sprite = this.add.container(x, y).setDepth(2);
    const art = this.add.graphics();
    art.fillStyle(0x171a28);
    art.fillRect(-10, -20, 20, 8);
    art.fillRect(-6, -12, 16, 8);
    art.fillRect(-15, -4, 20, 8);
    art.fillRect(-10, 4, 16, 8);
    art.fillRect(-6, 12, 10, 8);
    art.fillStyle(color);
    art.fillRect(-6, -17, 12, 4);
    art.fillRect(-2, -13, 9, 6);
    art.fillRect(-11, -5, 14, 5);
    art.fillRect(-6, 0, 9, 6);
    art.fillRect(-2, 6, 5, 5);
    const hitbox = this.add.rectangle(0, 0, 40, 44, 0xffffff, 0);
    const label = this.add
      .text(0, 26, `JUMP ${multiplier}X`, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#f3cb79',
        stroke: '#171a28',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    sprite.add([glow, art, hitbox, label]);
    this.tweens.add({
      targets: glow,
      alpha: 0.38,
      scale: 1.18,
      duration: 520,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
    return { sprite, multiplier, glow };
  }

  private seedForRun(): number {
    const date = new Date().toISOString().slice(0, 10);
    let seed = 2166136261;
    for (const character of date) {
      seed = Math.imul(seed ^ character.charCodeAt(0), 16777619);
    }
    seed = Math.imul(seed ^ Date.now(), 16777619);
    seed = Math.imul(
      seed ^ Math.floor(Math.random() * 0x100000000),
      16777619
    );
    return seed >>> 0;
  }

  private createRunCourse(): LevelPlan[] {
    return LEVEL_DURATIONS_SECONDS.map((duration, levelIndex) => {
      if (levelIndex === 0) {
        return { events: createLevelOneEvents() };
      }

      const multiplierIndex = this.randomInteger(
        0,
        DAILY_MULTIPLIERS.length - 1
      );
      return {
        events: createObstaclePatternPlan(levelIndex, duration, () =>
          this.nextRandom()
        ),
        powerup: {
          atSeconds: duration * this.randomBetween(0.38, 0.62),
          heightAboveGround: this.randomInteger(145, 160),
          multiplier: DAILY_MULTIPLIERS[multiplierIndex] ?? 2,
        },
      };
    });
  }

  private randomInteger(minimum: number, maximum: number): number {
    return minimum + Math.floor(this.nextRandom() * (maximum - minimum + 1));
  }

  private randomBetween(minimum: number, maximum: number): number {
    return minimum + this.nextRandom() * (maximum - minimum);
  }

  private nextRandom(): number {
    this.randomState =
      (Math.imul(this.randomState, 1664525) + 1013904223) >>> 0;
    return this.randomState / 0x100000000;
  }

  private getObstacleSpeed(): number {
    return CAMPAIGN_SCROLL_SPEED;
  }

  private getCurrentLevelDuration(): number {
    return this.level === 1
      ? getLevelOneDurationSeconds()
      : (LEVEL_DURATIONS_SECONDS[this.level - 1] ??
          LEVEL_DURATIONS_SECONDS[4]);
  }

  private getWindSpeedMultiplier(): number {
    return this.activeWindGustRemaining > 0
      ? this.activeWindGustMultiplier
      : 1;
  }

  private getFrameWindSpeedMultiplier(delta: number): number {
    if (this.activeWindGustRemaining <= 0 || delta <= 0) return 1;

    const gustActiveFor = Math.min(delta, this.activeWindGustRemaining);
    return 1 + (this.activeWindGustMultiplier - 1) * (gustActiveFor / delta);
  }

  private awardDistancePoints(speed: number, deltaSeconds: number): void {
    const levelMultiplier =
      LEVEL_DISTANCE_MULTIPLIERS[this.level - 1] ??
      LEVEL_DISTANCE_MULTIPLIERS[4];
    this.distanceScoreRemainder +=
      (speed *
        deltaSeconds *
        levelMultiplier *
        this.activeMultiplier) /
      DISTANCE_UNITS_PER_SCORE_POINT;

    const basePoints = Math.floor(this.distanceScoreRemainder);
    if (basePoints <= 0) return;

    this.distanceScoreRemainder -= basePoints;
    this.scoreLedger.addAttemptPoints(basePoints * SCORE_SCALE);
    this.updateScoreText();
  }

  private awardObstacleClear(
    obstacle: ActiveObstacle,
    perfect: boolean,
    precisionBonus = 0
  ): void {
    const clear = this.stormStreak.clearObstacle(obstacle.id);
    if (!clear.accepted) return;

    this.obstaclesCleared += 1;
    const levelIndex = this.level - 1;
    let basePoints = 10 + levelIndex * 2;
    let label = 'DEBRIS';
    let color = '#dce0ff';

    if (perfect) {
      this.perfectJumpStreak = Math.min(this.perfectJumpStreak + 1, 10);
      const comboBonus = Math.min(
        this.perfectJumpStreak * COMBO_BONUS_PER_JUMP,
        MAX_COMBO_BONUS
      );
      basePoints += PERFECT_JUMP_BONUS + comboBonus + precisionBonus;
      label = 'PERFECT!';
      color = '#f3cb79';
    } else {
      this.perfectJumpStreak = 0;
    }

    if (this.obstaclesCleared % OBSTACLE_STREAK_MILESTONE === 0) {
      basePoints += 20 + levelIndex * 5;
      label = `${label} MILESTONE`;
    }

    const points = this.awardHazardPoints(basePoints, clear.count);
    this.updateStormStreakHud();
    this.showPointPopup(`+${points} ${label}`, color);
    if (clear.tierReached) {
      this.showStormStreakMilestone(clear.count, clear.multiplier);
    }
  }

  private awardHazardPoints(basePoints: number, streakCount: number): number {
    const points = calculateStormStreakHazardPoints(
      basePoints,
      streakCount,
      this.activeMultiplier,
      SCORE_SCALE
    );
    this.scoreLedger.addAttemptPoints(points);
    this.updateScoreText();
    return points;
  }

  private awardPoints(basePoints: number): number {
    const points = Math.floor(
      basePoints * this.activeMultiplier * SCORE_SCALE
    );
    this.scoreLedger.addAttemptPoints(points);
    this.updateScoreText();
    return points;
  }

  private updateStormStreakHud(): void {
    const multiplierLabel =
      this.stormStreak.multiplier === 1
        ? '1.0X'
        : `${this.stormStreak.multiplier}X`;
    const color = this.getStormStreakColor(this.stormStreak.multiplier);
    this.stormStreakText
      .setText(`STORM STREAK ${this.stormStreak.count}  ${multiplierLabel}`)
      .setColor(color);
    this.stormStreakPanel.setStrokeStyle(
      1,
      Number.parseInt(color.slice(1), 16),
      0.95
    );
  }

  private showStormStreakMilestone(count: number, multiplier: number): void {
    const topTier = multiplier >= 2;
    const pulseScale = topTier ? 1.24 : multiplier >= 1.5 ? 1.16 : 1.08;
    const noticeColor = this.getStormStreakColor(multiplier);
    const multiplierLabel = multiplier === 1 ? '1.0X' : `${multiplier}X`;
    const notice = this.add.container(this.scale.width / 2, 115).setDepth(7);
    notice.add([
      this.add
        .rectangle(0, 0, topTier ? 224 : 204, 27, 0x171a28, 0.94)
        .setStrokeStyle(2, Number.parseInt(noticeColor.slice(1), 16), 0.95),
      this.add
        .text(0, 0, `STORM STREAK ${count}!  ${multiplierLabel}`, {
          fontFamily: 'monospace',
          fontSize: topTier ? '15px' : '13px',
          fontStyle: 'bold',
          color: noticeColor,
          stroke: '#171a28',
          strokeThickness: 4,
        })
        .setOrigin(0.5),
    ]);

    this.tweens.add({
      targets: this.stormStreakText,
      scale: pulseScale,
      duration: topTier ? 450 : multiplier >= 1.5 ? 340 : 260,
      ease: 'Back.easeOut',
      yoyo: true,
    });
    this.tweens.add({
      targets: notice,
      alpha: 0,
      y: notice.y - 8,
      duration: topTier ? 1050 : multiplier >= 1.5 ? 850 : 700,
      ease: 'Quad.easeOut',
      onComplete: () => notice.destroy(),
    });
  }

  private getStormStreakColor(multiplier: number): string {
    if (multiplier >= 2) return '#e59aef';
    if (multiplier >= 1.5) return '#f3cb79';
    if (multiplier >= 1.25) return '#7fe0a2';
    return '#c4cae5';
  }

  private scoreLabel(): string {
    return `SCORE ${String(this.score).padStart(6, '0')}`;
  }

  private updateScoreText() {
    this.scoreText.setText(this.scoreLabel());
  }

  private updateLevelText() {
    this.levelText.setText(`LEVEL ${this.level}/5`);
  }

  private updateLevelProgress(): void {
    const levelDuration = this.getCurrentLevelDuration();
    const progress = Phaser.Math.Clamp(this.levelElapsed / levelDuration, 0, 1);
    this.progressFill
      .setSize(this.progressTrackWidth * progress, 3)
      .setFillStyle(progress >= 0.82 ? 0xf3cb79 : 0x7fe0a2);
  }

  private updateMultiplierHud() {
    const warningActive = this.elapsedTime < this.courseWarningExpiresAt;
    const label = warningActive
      ? this.courseWarningText
      : this.activeMultiplier > 1
        ? `${this.activeMultiplier}X BOOST - ${Math.max(
            1,
            Math.ceil(this.multiplierExpiresAt - this.elapsedTime)
          )}s`
        : 'TAP / CLICK / SPACE / UP: JUMP';
    this.controlsText.setColor(
      warningActive || this.activeMultiplier > 1 ? '#f3cb79' : '#c4cae5'
    );
    if (label !== this.lastMultiplierHudText) {
      this.controlsText.setText(label);
      this.lastMultiplierHudText = label;
    }
  }

  private activateMultiplier(multiplier: number) {
    this.activeMultiplier = multiplier;
    this.multiplierExpiresAt = this.elapsedTime + MULTIPLIER_DURATION_SECONDS;
    this.updateMultiplierHud();
    const message = this.add
      .text(this.player.x, this.player.y - 70, `${multiplier}X SCORE BOOST!`, {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#f3cb79',
        stroke: '#171a28',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(7);
    this.tweens.add({
      targets: message,
      y: message.y - 24,
      alpha: 0,
      duration: 700,
      onComplete: () => message.destroy(),
    });
  }

  private createShelter(x: number): Phaser.GameObjects.Container {
    const shelter = this.add.container(x, this.groundY - 58).setDepth(1);
    const art = this.add.graphics();
    art.fillStyle(0x171a28);
    art.fillRect(-82, -37, 164, 78);
    art.fillRect(-91, -43, 182, 14);
    art.fillRect(-101, -51, 202, 10);
    art.fillStyle(0x58617f);
    art.fillRect(-76, -31, 152, 64);
    art.fillStyle(0x9299b8);
    art.fillRect(-71, -27, 8, 54);
    art.fillRect(-59, -27, 4, 54);
    art.fillStyle(0x30364b);
    art.fillRect(-25, -19, 50, 52);
    art.fillStyle(0x747c9d);
    art.fillRect(-20, -14, 40, 47);
    art.fillStyle(0x263344);
    art.fillRect(-15, -9, 30, 42);
    art.fillStyle(0xf3cb79);
    art.fillRect(-47, -18, 12, 12);
    art.fillRect(35, -18, 12, 12);
    art.fillStyle(0xb9d8e2);
    art.fillRect(-45, -16, 8, 8);
    art.fillRect(37, -16, 8, 8);
    art.fillStyle(0xdce0ff);
    art.fillRect(-53, -46, 106, 13);
    shelter.add([
      art,
      this.add
        .text(0, -40, 'STORM SHELTER', {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: '#171a28',
          fontStyle: 'bold',
        })
        .setOrigin(0.5),
    ]);

    return shelter;
  }

  private finishLevel() {
    if (this.isTransitioning || this.gameEnded) return;

    this.isTransitioning = true;
    if (this.level === LEVEL_DURATIONS_SECONDS.length) {
      this.stormStreak.endRun();
    }
    const bonus = SHELTER_BONUSES[this.level - 1] ?? 0;
    const awardedBonus = this.awardPoints(bonus);
    this.scoreLedger.completeLevel();
    if (this.level < LEVEL_DURATIONS_SECONDS.length) {
      this.stormStreak.reset();
      this.updateStormStreakHud();
    }
    this.shelter?.destroy();
    this.shelter = null;
    this.obstacles.forEach((obstacle) => obstacle.gameObject.destroy());
    this.obstacles = [];
    this.powerups.forEach((powerup) => {
      powerup.sprite.destroy();
      powerup.glow.destroy();
    });
    this.powerups = [];
    this.perfectJumpObstacles.clear();
    this.perfectJumpPrecisionBonuses.clear();
    this.perfectJumpStreak = 0;

    const transitionY = this.scale.height * 0.34;
    const transitionScale = Math.min(
      1,
      this.scale.width / 480,
      this.scale.height / 430
    );
    const transitionPanel = this.add
      .rectangle(
        this.scale.width / 2,
        transitionY,
        Math.min(360, this.scale.width - 32),
        82 * transitionScale,
        0x171a28,
        0.94
      )
      .setStrokeStyle(3, 0xf3cb79, 0.95)
      .setDepth(6.5)
      .setScale(0.88)
      .setAlpha(0);
    const message = this.add
      .text(
        this.scale.width / 2,
        transitionY,
        `LEVEL ${this.level} COMPLETE!\n+${awardedBonus} BONUS`,
        {
          fontFamily: 'monospace',
          fontSize: `${Math.min(26, Math.max(14, 26 * transitionScale))}px`,
          color: '#f3cb79',
          stroke: '#171a28',
          strokeThickness: 5,
          align: 'center',
        }
      )
      .setOrigin(0.5)
      .setDepth(7);
    message.setScale(0.88).setAlpha(0);
    this.tweens.add({
      targets: [transitionPanel, message],
      scale: 1,
      alpha: 1,
      duration: 260,
      ease: 'Back.easeOut',
    });

    this.time.delayedCall(1500, () => {
      transitionPanel.destroy();
      message.destroy();

      if (this.level === LEVEL_DURATIONS_SECONDS.length) {
        this.gameEnded = true;
        this.scene.start('GameOver', {
          score: this.score,
          levelsCompleted: this.scoreLedger.completedLevels,
          reachedShelter: true,
        });
        return;
      }

      this.level += 1;
      this.levelElapsed = 0;
      this.nextCourseEventIndex = 0;
      this.nextCourseWarningIndex = 0;
      this.powerupSpawned = false;
      this.activeWindGustRemaining = 0;
      this.activeWindGustMultiplier = 1;
      this.courseWarningText = '';
      this.courseWarningExpiresAt = 0;
      this.updateLevelText();
      this.updateLevelProgress();
      this.updateMultiplierHud();
      this.updateScoreText();
      this.isTransitioning = false;
    });
  }

  private drawBrokenBoards(
    graphics: Phaser.GameObjects.Graphics,
    width: number,
    height: number
  ) {
    const boardHeight = Math.max(8, Math.floor(height / 4));
    graphics.fillStyle(0x493a35);
    graphics.fillRect(-width / 2, -boardHeight, width, boardHeight);
    graphics.fillRect(-width / 2 + 4, 2, width - 8, boardHeight);
    graphics.fillStyle(0x98633f);
    graphics.fillRect(
      -width / 2 + 4,
      -boardHeight + 4,
      width - 12,
      boardHeight - 4
    );
    graphics.fillRect(-width / 2 + 8, 6, width - 12, boardHeight - 4);
    graphics.fillStyle(0xc08a55);
    graphics.fillRect(-width / 2 + 8, -boardHeight + 4, 8, 4);
    graphics.fillRect(width / 2 - 16, 6, 8, 4);
    graphics.fillStyle(0x4c3b32);
    graphics.fillRect(-width / 2 + 4, -height / 2, 8, 8);
    graphics.fillRect(width / 2 - 12, height / 2 - 8, 8, 8);
    graphics.fillStyle(0x3e302b);
    graphics.fillRect(-width / 2 + 12, -height / 2 + 4, 4, 4);
    graphics.fillRect(width / 2 - 16, height / 2 - 12, 4, 4);
  }

  private drawMetalBarrel(
    graphics: Phaser.GameObjects.Graphics,
    width: number,
    height: number
  ) {
    const barrelWidth = Math.floor(width * 0.72);
    const barrelHeight = height - 4;
    graphics.fillStyle(0x171a28);
    graphics.fillRect(
      -barrelWidth / 2 - 4,
      -barrelHeight / 2,
      barrelWidth + 8,
      barrelHeight
    );
    graphics.fillStyle(0x535b83);
    graphics.fillRect(
      -barrelWidth / 2,
      -barrelHeight / 2 + 4,
      barrelWidth,
      barrelHeight - 8
    );
    graphics.fillStyle(0x929bc5);
    graphics.fillRect(
      -barrelWidth / 2 + 4,
      -barrelHeight / 2 + 8,
      4,
      barrelHeight - 20
    );
    graphics.fillStyle(0x30364e);
    graphics.fillRect(-barrelWidth / 2 - 2, -8, barrelWidth + 4, 4);
    graphics.fillRect(-barrelWidth / 2 - 2, 8, barrelWidth + 4, 4);
    graphics.fillStyle(0xb4badb);
    graphics.fillRect(-barrelWidth / 2, -barrelHeight / 2, barrelWidth, 4);
    graphics.fillRect(-4, -barrelHeight / 2 + 4, 8, 4);
  }

  private drawRoofing(
    graphics: Phaser.GameObjects.Graphics,
    width: number,
    height: number
  ) {
    const panelHeight = Math.max(8, Math.floor(height / 4));
    graphics.fillStyle(0x171a28);
    graphics.fillRect(-width / 2, -panelHeight, width - 4, panelHeight);
    graphics.fillRect(-width / 2 + 8, 4, width - 8, panelHeight);
    graphics.fillStyle(0x545c83);
    graphics.fillRect(
      -width / 2 + 4,
      -panelHeight + 4,
      width - 12,
      panelHeight - 4
    );
    graphics.fillRect(-width / 2 + 12, 8, width - 16, panelHeight - 4);
    graphics.fillStyle(0xa1a8d1);
    for (let stripeX = -width / 2 + 8; stripeX < width / 2 - 8; stripeX += 8) {
      graphics.fillRect(stripeX, -panelHeight + 4, 2, panelHeight - 8);
    }
    graphics.fillStyle(0x252a40);
    graphics.fillRect(-width / 2 + 4, -height / 2, 8, 8);
    graphics.fillRect(width / 2 - 12, height / 2 - 8, 8, 8);
  }

  private drawTreeBranches(
    graphics: Phaser.GameObjects.Graphics,
    width: number,
    height: number
  ) {
    const branchHeight = Math.max(8, Math.floor(height / 5));
    graphics.fillStyle(0x3c3028);
    graphics.fillRect(-width / 2, -branchHeight / 2, width, branchHeight);
    graphics.fillRect(-width / 3, -height / 2, branchHeight, height * 0.72);
    graphics.fillRect(0, -height / 4, branchHeight, height * 0.72);
    graphics.fillStyle(0x71503a);
    graphics.fillRect(-width / 2 + 4, -branchHeight / 2 + 4, width - 8, 6);
    graphics.fillRect(-width / 3 + 4, -height / 2 + 8, 4, height * 0.5);
    graphics.fillStyle(0x9a7045);
    graphics.fillRect(-width / 2 + 12, -branchHeight / 2 + 4, 8, 4);
    graphics.fillRect(4, height / 4, 8, 4);
  }

  private layoutHud(width: number) {
    const panelWidth = Math.min(420, Math.max(260, width - 20));
    const scoreFontSize = Math.min(18, Math.max(11, width * 0.034));
    const controlsFontSize = Math.min(14, Math.max(9, width * 0.026));
    const left = width / 2 - panelWidth / 2;
    const progressLeft = left + 84;

    this.hudPanel.setPosition(width / 2, 48).setSize(panelWidth, 90);
    this.levelText.setPosition(left + 14, 17).setFontSize(scoreFontSize * 0.9);
    this.scoreText
      .setPosition(left + panelWidth - 14, 17)
      .setFontSize(scoreFontSize);
    this.stormStreakText
      .setPosition(width / 2, 37)
      .setFontSize(Math.min(14, Math.max(10, width * 0.029)));
    this.stormStreakPanel
      .setPosition(width / 2, 37)
      .setSize(Math.min(220, panelWidth - 28), 19);
    this.controlsText
      .setPosition(width / 2, 55)
      .setFontSize(controlsFontSize);
    this.progressLabel
      .setPosition(left + 14, 78)
      .setFontSize(Math.min(9, Math.max(7, width * 0.018)));
    this.progressTrackWidth = panelWidth - 98;
    this.progressTrack
      .setPosition(progressLeft + this.progressTrackWidth / 2, 78)
      .setSize(this.progressTrackWidth, 7);
    this.progressFill
      .setPosition(progressLeft, 78)
      .setSize(
        this.progressTrackWidth *
          Phaser.Math.Clamp(
            this.levelElapsed / this.getCurrentLevelDuration(),
            0,
            1
          ),
        3
      );
  }

  private suckUpPlayer() {
    if (this.gameEnded) return;
    this.gameEnded = true;
    this.scoreLedger.retryLevel();
    this.stormStreak.reset();
    this.updateScoreText();
    this.updateStormStreakHud();
    this.player.setDepth(3);
    this.cameras.main.shake(220, 0.008);
    const retryMessage = this.add
      .text(this.scale.width / 2, this.scale.height * 0.36, 'SUCKED UP!', {
        fontFamily: 'monospace',
        fontSize: '24px',
        color: '#dce0ff',
        stroke: '#171a28',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(7);

    this.tweens.add({
      targets: this.player,
      x: this.tornado.x,
      y: Math.min(
        this.tornado.y - 78 * this.tornado.scaleY,
        this.player.y - 48
      ),
      scaleX: 0.2,
      scaleY: 0.2,
      angle: this.player.angle + 720,
      duration: 360,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        retryMessage.destroy();
        this.resetLevelAttempt();
      },
    });
  }

  private resetLevelAttempt(): void {
    this.tweens.killTweensOf(this.player);
    this.obstacles.forEach((obstacle) => obstacle.gameObject.destroy());
    this.obstacles = [];
    this.powerups.forEach((powerup) => {
      powerup.sprite.destroy();
      powerup.glow.destroy();
    });
    this.powerups = [];
    this.shelter?.destroy();
    this.shelter = null;
    this.perfectJumpObstacles.clear();
    this.perfectJumpPrecisionBonuses.clear();

    this.levelElapsed = 0;
    this.elapsedTime = 0;
    this.nextCourseEventIndex = 0;
    this.nextCourseWarningIndex = 0;
    this.nextObstacleId = 0;
    this.powerupSpawned = false;
    this.distanceScoreRemainder = 0;
    this.obstaclesCleared = 0;
    this.perfectJumpStreak = 0;
    this.activeMultiplier = 1;
    this.multiplierExpiresAt = 0;
    this.activeWindGustRemaining = 0;
    this.activeWindGustMultiplier = 1;
    this.courseWarningText = '';
    this.courseWarningExpiresAt = 0;
    this.lastMultiplierHudText = '';

    this.runnerPhysics = new RunnerPhysics(
      this.groundY - this.playerGroundOffset
    );
    this.player
      .setPosition(
        this.playerX(this.scale.width),
        this.groundY - this.playerGroundOffset
      )
      .setDepth(1)
      .setScale(1)
      .setAngle(0)
      .setAlpha(1);
    this.playerStride = 0;
    this.jumpRequested = false;
    this.scoreLedger.retryLevel();
    this.stormStreak.reset();
    this.gameEnded = false;

    this.updatePlayerShadow();
    this.updateScoreText();
    this.updateStormStreakHud();
    this.updateLevelProgress();
    this.updateMultiplierHud();
  }
}
