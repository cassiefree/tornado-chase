import { Scene } from 'phaser';
import * as Phaser from 'phaser';
import { TORNADO_TEXTURES } from './EnvironmentArt';
import { drawPixelBackdrop } from './PixelBackdrop';

export class MainMenu extends Scene {
  private background!: Phaser.GameObjects.Graphics;
  private frame!: Phaser.GameObjects.Graphics;
  private tornado!: Phaser.GameObjects.Image;
  private title!: Phaser.GameObjects.Text;
  private subtitle!: Phaser.GameObjects.Text;
  private tagline!: Phaser.GameObjects.Text;
  private playShadow!: Phaser.GameObjects.Rectangle;
  private playButton!: Phaser.GameObjects.Rectangle;
  private playLabel!: Phaser.GameObjects.Text;
  private detailsText!: Phaser.GameObjects.Text;
  private controlsText!: Phaser.GameObjects.Text;
  private isStarting = false;
  private tornadoFrame = 0;
  private tornadoFrameTimer = 0;
  private tornadoBaseScaleX = 1;
  private tornadoBaseScaleY = 1;

  constructor() {
    super('MainMenu');
  }

  create() {
    this.isStarting = false;
    this.tornadoFrame = 0;
    this.tornadoFrameTimer = 0;
    this.background = this.add.graphics().setDepth(-2);
    this.frame = this.add.graphics().setDepth(0);
    this.tornado = this.add
      .image(0, 0, TORNADO_TEXTURES[0])
      .setDepth(1)
      .setAlpha(0.86);

    this.title = this.add
      .text(0, 0, 'TORNADO', {
        fontFamily: 'monospace',
        fontSize: '48px',
        fontStyle: 'bold',
        color: '#f3cb79',
        stroke: '#171a28',
        strokeThickness: 7,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(2);
    this.subtitle = this.add
      .text(0, 0, 'CHASE', {
        fontFamily: 'monospace',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#dce0ff',
        stroke: '#171a28',
        strokeThickness: 6,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(2);
    this.tagline = this.add
      .text(0, 0, 'RUN / JUMP / REACH SAFETY', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#c4cae5',
        stroke: '#171a28',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(2);

    this.playShadow = this.add
      .rectangle(0, 0, 360, 56, 0x171a28)
      .setOrigin(0.5)
      .setDepth(2);
    this.playButton = this.add
      .rectangle(0, 0, 360, 56, 0xf3cb79)
      .setStrokeStyle(3, 0x171a28)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .setDepth(3);
    this.playLabel = this.add
      .text(0, 0, 'START RUN', {
        fontFamily: 'monospace',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#25283c',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(4);
    this.detailsText = this.add
      .text(0, 0, '5 LEVELS  /  DAILY TOP 10', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#f3cb79',
        stroke: '#171a28',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(2);
    this.controlsText = this.add
      .text(0, 0, 'TAP PLAY / SPACE / ENTER TO START', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#c4cae5',
        stroke: '#171a28',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(2);

    this.playButton.on('pointerover', () => {
      this.playButton.setFillStyle(0xffdf8a);
    });
    this.playButton.on('pointerout', () => {
      this.playButton.setFillStyle(0xf3cb79);
    });
    this.playButton.on('pointerdown', () => this.startGame());
    this.input.keyboard?.once('keydown-SPACE', () => this.startGame());
    this.input.keyboard?.once('keydown-ENTER', () => this.startGame());

    this.refreshLayout(this.scale.width, this.scale.height);
    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.handleResize, this);
    });
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.refreshLayout(gameSize.width, gameSize.height);
  }

  override update(time: number, delta: number): void {
    this.tornadoFrameTimer += delta;
    if (this.tornadoFrameTimer >= 140) {
      this.tornadoFrameTimer %= 140;
      this.tornadoFrame = (this.tornadoFrame + 1) % TORNADO_TEXTURES.length;
      this.tornado.setTexture(
        TORNADO_TEXTURES[this.tornadoFrame] ?? TORNADO_TEXTURES[0]
      );
    }

    const swell = 1 + Math.sin(time * 0.0014) * 0.018;
    this.tornado
      .setScale(this.tornadoBaseScaleX * swell, this.tornadoBaseScaleY * swell)
      .setAngle(Math.sin(time * 0.0009) * 1.2);
  }

  private refreshLayout(width: number, height: number): void {
    this.cameras.resize(width, height);
    drawPixelBackdrop(this.background, width, height);
    const scaleFactor = Math.min(width / 480, height / 430, 1);
    const panelWidth = Math.min(width - 24, 500);
    const panelHeight = Math.min(height - 24, 700);
    this.frame.clear();
    this.frame.fillStyle(0x171a28, 0.42);
    this.frame.fillRect(
      (width - panelWidth) / 2,
      (height - panelHeight) / 2,
      panelWidth,
      panelHeight
    );
    this.frame.lineStyle(3, 0x171a28, 0.9);
    this.frame.strokeRect(
      (width - panelWidth) / 2,
      (height - panelHeight) / 2,
      panelWidth,
      panelHeight
    );
    this.frame.lineStyle(2, 0xf3cb79, 0.7);
    this.frame.strokeRect(
      (width - panelWidth) / 2 + 5,
      (height - panelHeight) / 2 + 5,
      panelWidth - 10,
      panelHeight - 10
    );

    this.title.setPosition(width / 2, height * 0.15).setScale(scaleFactor);
    this.subtitle.setPosition(width / 2, height * 0.27).setScale(scaleFactor);
    this.tagline.setPosition(width / 2, height * 0.37).setScale(scaleFactor);
    this.tornado
      .setPosition(width / 2, height * 0.52)
      .setDisplaySize(150 * scaleFactor, 225 * scaleFactor);
    this.tornadoBaseScaleX = this.tornado.scaleX;
    this.tornadoBaseScaleY = this.tornado.scaleY;
    this.playShadow
      .setPosition(width / 2, height * 0.73 + 4)
      .setScale(scaleFactor);
    this.playButton.setPosition(width / 2, height * 0.73).setScale(scaleFactor);
    this.playLabel.setPosition(width / 2, height * 0.73).setScale(scaleFactor);
    this.detailsText
      .setPosition(width / 2, height * 0.86)
      .setScale(scaleFactor);
    this.controlsText
      .setPosition(width / 2, height * 0.94)
      .setScale(scaleFactor);
  }

  private startGame(): void {
    if (this.isStarting) return;
    this.isStarting = true;
    this.scene.start('Game');
  }
}
