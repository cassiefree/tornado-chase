import type { GameObjects } from 'phaser';
import { drawStormEnvironment } from './EnvironmentArt';

export const drawPixelBackdrop = (
  graphics: GameObjects.Graphics,
  width: number,
  height: number
) => {
  drawStormEnvironment(graphics, width, height, height * 0.79);
};
