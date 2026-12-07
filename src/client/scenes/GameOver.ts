import { Scene } from 'phaser';
import * as Phaser from 'phaser';
import { drawPixelBackdrop } from './PixelBackdrop';
import type { LeaderboardResponse } from '../../shared/api';

type GameOverData = {
  score: number;
  levelsCompleted: number;
  reachedShelter: boolean;
};

function isLeaderboardResponse(value: unknown): value is LeaderboardResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'date' in value &&
    typeof value.date === 'string' &&
    'entries' in value &&
    Array.isArray(value.entries) &&
    value.entries.every(
      (entry: unknown) =>
        typeof entry === 'object' &&
        entry !== null &&
        'username' in entry &&
        typeof entry.username === 'string' &&
        'score' in entry &&
        typeof entry.score === 'number'
    )
  );
}

export class GameOver extends Scene {
  private background!: Phaser.GameObjects.Graphics;
  private panels!: Phaser.GameObjects.Graphics;
  private titleText!: Phaser.GameObjects.Text;
  private subtitleText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private sheltersText!: Phaser.GameObjects.Text;
  private leaderboardHeading!: Phaser.GameObjects.Text;
  private leaderboardText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private returnPromptText!: Phaser.GameObjects.Text;
  private score = 0;
  private readonly scoreDisplay = { value: 0 };
  private levelsCompleted = 0;
  private reachedShelter = false;
  private isSceneActive = false;

  constructor() {
    super('GameOver');
  }

  init(data?: GameOverData): void {
    this.score = data?.score ?? 0;
    this.levelsCompleted = data?.levelsCompleted ?? 0;
    this.reachedShelter = data?.reachedShelter ?? false;
  }

  create() {
    this.isSceneActive = true;
    this.scoreDisplay.value = 0;
    this.cameras.main.setBackgroundColor(0x30364e);
    this.background = this.add.graphics().setDepth(-1);
    this.panels = this.add.graphics().setDepth(0);
    this.titleText = this.add
      .text(0, 0, this.reachedShelter ? 'SAFE AT LAST!' : 'STORM CAUGHT YOU', {
        fontFamily: 'monospace',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#f3cb79',
        stroke: '#171a28',
        strokeThickness: 7,
        align: 'center',
      })
      .setOrigin(0.5);
    this.subtitleText = this.add
      .text(0, 0, 'THE RUN ENDS. THE CHASE CONTINUES.', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#c4cae5',
        stroke: '#171a28',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5);
    this.scoreText = this.add
      .text(0, 0, 'SCORE 000000', {
        fontFamily: 'monospace',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#f3cb79',
        stroke: '#171a28',
        strokeThickness: 4,
        align: 'center',
      })
      .setOrigin(0.5);
    this.sheltersText = this.add
      .text(0, 0, `SHELTERS REACHED  ${this.levelsCompleted} / 5`, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#dce0ff',
        stroke: '#171a28',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5);
    this.leaderboardHeading = this.add
      .text(0, 0, "TODAY'S TOP 10", {
        fontFamily: 'monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#f3cb79',
        stroke: '#171a28',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5);
    this.leaderboardText = this.add
      .text(0, 0, 'LOADING DAILY SCORES...', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#dce0ff',
        stroke: '#171a28',
        strokeThickness: 1,
        align: 'center',
        lineSpacing: 1,
      })
      .setOrigin(0.5);
    this.statusText = this.add
      .text(0, 0, 'Submitting your score...', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#c4cae5',
        stroke: '#171a28',
        strokeThickness: 2,
        align: 'center',
      })
      .setOrigin(0.5);
    this.returnPromptText = this.add
      .text(0, 0, 'TAP / CLICK / SPACE / ENTER: MENU', {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#c4cae5',
        stroke: '#171a28',
        strokeThickness: 2,
        align: 'center',
      })
      .setOrigin(0.5);

    this.updateLayout(this.scale.width, this.scale.height);
    const handleResize = (gameSize: Phaser.Structs.Size) => {
      this.updateLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', handleResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.isSceneActive = false;
      this.scale.off('resize', handleResize);
    });

    this.tweens.add({
      targets: this.scoreDisplay,
      value: this.score,
      duration: 900,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        const score = Math.floor(this.scoreDisplay.value);
        this.scoreText.setText(`SCORE ${String(score).padStart(6, '0')}`);
      },
    });
    this.tweens.add({
      targets: this.returnPromptText,
      alpha: 0.65,
      duration: 650,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });

    let isReturningToMenu = false;
    const returnToMenu = () => {
      if (isReturningToMenu) return;
      isReturningToMenu = true;
      this.scene.start('MainMenu');
    };
    this.input.once('pointerdown', returnToMenu);
    this.input.keyboard?.once('keydown-SPACE', returnToMenu);
    this.input.keyboard?.once('keydown-ENTER', returnToMenu);

    void this.loadLeaderboard();
  }

  private async loadLeaderboard(): Promise<void> {
    let submitMessage = '';
    try {
      const submitResponse = await fetch('/api/leaderboard/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ score: this.score }),
      });

      if (!this.isSceneActive) return;
      if (!submitResponse.ok) {
        submitMessage =
          submitResponse.status === 401
            ? 'Sign in to save your score.'
            : `Score not submitted (HTTP ${submitResponse.status}).`;
        console.error(
          'Leaderboard score submission failed',
          submitResponse.status
        );
      }
    } catch (error) {
      submitMessage = 'Could not submit your score.';
      console.error('Leaderboard score submission failed:', error);
    }

    try {
      const response = await fetch('/api/leaderboard');
      if (!response.ok) {
        throw new Error(`Leaderboard request failed (HTTP ${response.status})`);
      }

      const result: unknown = await response.json();
      if (!isLeaderboardResponse(result)) {
        throw new Error('Leaderboard response has an invalid format');
      }

      if (!this.isSceneActive) return;
      this.leaderboardText.setText(
        result.entries.length > 0
          ? result.entries
              .map(
                (entry, index) =>
                  `${String(index + 1).padStart(2, '0')} ${entry.username.slice(0, 20).padEnd(20, ' ')} ${String(entry.score).padStart(6, '0')}`
              )
              .join('\n')
          : 'No scores yet today.'
      );
      this.statusText.setText(
        submitMessage
          ? `${submitMessage} Daily board: ${result.date} UTC`
          : `Daily board: ${result.date} UTC`
      );
    } catch (error) {
      if (!this.isSceneActive) return;
      console.error('Daily leaderboard could not be loaded:', error);
      this.leaderboardText.setText('DAILY BOARD UNAVAILABLE');
      this.statusText.setText(
        submitMessage
          ? `${submitMessage} Leaderboard unavailable.`
          : 'Leaderboard unavailable. Please try again later.'
      );
    }
  }

  private updateLayout(width: number, height: number): void {
    this.cameras.resize(width, height);
    drawPixelBackdrop(this.background, width, height);

    const scaleFactor = Math.min(Math.min(width / 480, height / 430), 1);
    const cardWidth = Math.min(width * 0.88, 520);
    const cardX = (width - cardWidth) / 2;
    const scoreCardY = height * 0.235;
    const scoreCardHeight = height * 0.165;
    const boardCardY = height * 0.415;
    const boardCardHeight = height * 0.405;
    this.panels.clear();
    this.panels.fillStyle(0x171a28, 0.9);
    this.panels.fillRect(cardX, scoreCardY, cardWidth, scoreCardHeight);
    this.panels.lineStyle(3, 0xf3cb79, 0.9);
    this.panels.strokeRect(cardX, scoreCardY, cardWidth, scoreCardHeight);
    this.panels.fillStyle(0x171a28, 0.92);
    this.panels.fillRect(cardX, boardCardY, cardWidth, boardCardHeight);
    this.panels.lineStyle(2, 0x737ca7, 0.95);
    this.panels.strokeRect(cardX, boardCardY, cardWidth, boardCardHeight);

    this.titleText.setPosition(width / 2, height * 0.13).setScale(scaleFactor);
    this.subtitleText
      .setPosition(width / 2, height * 0.21)
      .setScale(scaleFactor);
    this.scoreText.setPosition(width / 2, height * 0.285).setScale(scaleFactor);
    this.sheltersText
      .setPosition(width / 2, height * 0.36)
      .setScale(scaleFactor);
    this.leaderboardHeading
      .setPosition(width / 2, height * 0.445)
      .setScale(scaleFactor);
    this.leaderboardText
      .setPosition(width / 2, height * 0.635)
      .setScale(scaleFactor);
    this.statusText.setPosition(width / 2, height * 0.86).setScale(scaleFactor);
    this.returnPromptText
      .setPosition(width / 2, height * 0.94)
      .setScale(scaleFactor);
  }
}
