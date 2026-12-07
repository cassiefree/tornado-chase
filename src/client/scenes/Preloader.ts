import { Scene } from 'phaser';
import * as Phaser from 'phaser';
import {
  createSpriteSheetAnimations,
  loadAssetCatalog,
} from '../assets/AssetRegistry';
import { createPixelArtTextures } from './EnvironmentArt';
import { drawPixelBackdrop } from './PixelBackdrop';

export class Preloader extends Scene {
  private background!: Phaser.GameObjects.Graphics;
  private panel!: Phaser.GameObjects.Graphics;
  private title!: Phaser.GameObjects.Text;
  private status!: Phaser.GameObjects.Text;
  private progressFrame!: Phaser.GameObjects.Rectangle;
  private progressBar!: Phaser.GameObjects.Rectangle;
  private progress = 0;

  constructor() {
    super('Preloader');
  }

  init() {
    this.background = this.add.graphics().setDepth(-1);
    this.panel = this.add.graphics().setDepth(0);
    this.title = this.add
      .text(0, 0, 'TORNADO CHASE', {
        fontFamily: 'monospace',
        fontSize: '38px',
        fontStyle: 'bold',
        color: '#f3cb79',
        stroke: '#171a28',
        strokeThickness: 6,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(1);
    this.status = this.add
      .text(0, 0, 'TRACKING THE STORM... 0%', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#dce0ff',
        stroke: '#171a28',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(1);
    this.progressFrame = this.add
      .rectangle(0, 0, 420, 26, 0x171a28, 0.96)
      .setStrokeStyle(3, 0xf3cb79)
      .setDepth(1);
    this.progressBar = this.add
      .rectangle(0, 0, 1, 12, 0xf3cb79)
      .setOrigin(0, 0.5)
      .setDepth(2);

    this.refreshLayout(this.scale.width, this.scale.height);
    this.scale.on('resize', this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.handleResize, this);
    });

    this.load.on('progress', (progress: number) => {
      this.progress = progress;
      this.progressBar.setSize(400 * progress, 12);
      this.status.setText(
        `TRACKING THE STORM... ${Math.round(progress * 100)}%`
      );
    });
  }

  preload() {
    loadAssetCatalog(this);
  }

  create() {
    createPixelArtTextures(this);
    createSpriteSheetAnimations(this);
    this.scene.start('MainMenu');
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.refreshLayout(gameSize.width, gameSize.height);
  }

  private refreshLayout(width: number, height: number): void {
    drawPixelBackdrop(this.background, width, height);
    const scaleFactor = Math.min(width / 480, height / 430, 1);
    const panelWidth = Math.min(width - 28, 540);
    const panelHeight = Math.min(height - 28, 250);
    const panelX = (width - panelWidth) / 2;
    const panelY = (height - panelHeight) / 2;

    this.panel.clear();
    this.panel.fillStyle(0x171a28, 0.84);
    this.panel.fillRect(panelX, panelY, panelWidth, panelHeight);
    this.panel.lineStyle(3, 0xf3cb79, 0.9);
    this.panel.strokeRect(panelX, panelY, panelWidth, panelHeight);

    this.title.setPosition(width / 2, height * 0.42).setScale(scaleFactor);
    this.status.setPosition(width / 2, height * 0.57).setScale(scaleFactor);
    this.progressFrame
      .setPosition(width / 2, height * 0.68)
      .setScale(scaleFactor);
    this.progressBar
      .setPosition(width / 2 - 200 * scaleFactor, height * 0.68)
      .setScale(scaleFactor)
      .setSize(400 * this.progress, 12);
  }
}
