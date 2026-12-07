import type { Scene } from 'phaser';
import type { GameObjects } from 'phaser';

export const TORNADO_TEXTURES = [
  'storm-tornado-0',
  'storm-tornado-1',
  'storm-tornado-2',
  'storm-tornado-3',
  'storm-tornado-4',
  'storm-tornado-5',
  'storm-tornado-6',
  'storm-tornado-7',
  'storm-tornado-8',
  'storm-tornado-9',
] as const;

export const PLAYER_TEXTURES = [
  'storm-runner-0',
  'storm-runner-1',
  'storm-runner-2',
  'storm-runner-3',
  'storm-runner-4',
] as const;

export const CLOUD_TEXTURES = [
  'storm-cloud-far',
  'storm-cloud-near',
] as const;

export const DEBRIS_TEXTURES = [
  'storm-debris-plank',
  'storm-debris-roof',
  'storm-debris-branch',
  'storm-debris-leaf',
  'storm-debris-sign',
  'storm-debris-cloth',
] as const;

export const OBSTACLE_TEXTURES = [
  'storm-obstacle-fence',
  'storm-obstacle-barricade',
  'storm-obstacle-cone',
  'storm-obstacle-drum',
  'storm-obstacle-guardrail',
  'storm-obstacle-stop-sign',
  'storm-obstacle-log',
  'storm-obstacle-crates',
] as const;

type PixelGraphics = GameObjects.Graphics;

const createTexture = (
  scene: Scene,
  key: string,
  width: number,
  height: number,
  draw: (graphics: PixelGraphics) => void
): void => {
  if (scene.textures.exists(key)) return;

  const graphics = scene.add.graphics();
  draw(graphics);
  graphics.generateTexture(key, width, height);
  graphics.destroy();
};

const drawTornadoFrame = (graphics: PixelGraphics, frame: number): void => {
  const unit = 4;
  const phase = (frame / TORNADO_TEXTURES.length) * Math.PI * 2;

  graphics.fillStyle(0x273440);
  graphics.fillRect(13, 30, 134, 20);
  graphics.fillRect(23, 18, 112, 16);
  graphics.fillRect(37, 10, 82, 12);
  graphics.fillRect(53, 5, 55, 10);
  graphics.fillStyle(0x4c6069);
  graphics.fillRect(20, 26, 104, 12);
  graphics.fillRect(35, 16, 78, 10);
  graphics.fillRect(54, 9, 50, 8);
  graphics.fillStyle(0x9aa99e);
  graphics.fillRect(37, 18, 56, 4);
  graphics.fillRect(56, 11, 35, 3);
  graphics.fillRect(22, 28, 38, 3);
  graphics.fillStyle(0x728a8c);
  graphics.fillRect(108, 27, 21, 5);
  graphics.fillRect(125, 31, 14, 4);
  graphics.fillStyle(0x35444e);
  graphics.fillRect(6, 34, 20, 8);
  graphics.fillRect(135, 35, 19, 9);

  for (let y = 30; y < 204; y += unit) {
    const progress = (y - 30) / 174;
    const taper =
      progress < 0.18
        ? 62 - progress * 34
        : 56 * (1 - progress) ** 1.08 + 4;
    const turbulence =
      Math.sin(y / 12 + phase) * 3 +
      Math.sin(y / 5.5 - phase * 1.4) * 1.5;
    const center =
      80 + Math.sin(y / 19 + phase) * 8 + Math.sin(y / 37 - phase) * 4;
    const leftRadius = Math.max(2, taper + turbulence);
    const rightRadius = Math.max(2, taper - turbulence * 0.65);
    const left = Math.round(center - leftRadius);
    const right = Math.round(center + rightRadius);
    const width = right - left;
    const band = Math.floor((y + frame * 13) / 20) % 5;

    graphics.fillStyle(0x1c2831);
    graphics.fillRect(left - 5, y, width + 10, unit);
    graphics.fillStyle(band === 2 ? 0x536874 : 0x354750);
    graphics.fillRect(left, y, width, unit);
    graphics.fillStyle(0x71878a);
    graphics.fillRect(left + 4, y, Math.max(2, width * 0.24), unit);
    graphics.fillStyle(0x465b64);
    graphics.fillRect(
      left + Math.round(width * 0.25),
      y,
      Math.max(2, width * 0.36),
      unit
    );
    graphics.fillStyle(0x293841);
    graphics.fillRect(
      left + Math.round(width * 0.61),
      y,
      Math.max(2, width * 0.39),
      unit
    );

    const swirl = Math.round(Math.sin(y / 16 + phase * 1.3) * 18);
    if (band === 0 || band === 2 || band === 4) {
      graphics.fillStyle(band === 2 ? 0xc0c7b5 : 0x8ea19c);
      graphics.fillRect(center + swirl - 29, y, 25, unit);
      graphics.fillRect(center + swirl + 8, y, 20, unit);
      graphics.fillStyle(0x526a72);
      graphics.fillRect(center + swirl - 4, y, 12, unit);
      graphics.fillStyle(0x364a52);
      graphics.fillRect(center + swirl + 28, y, 8, unit);
    }

    if (y % 28 === (frame * 4) % 28) {
      graphics.fillStyle(0xd0d0b9, 0.78);
      graphics.fillRect(left - 12, y + unit, 8, 3);
      graphics.fillRect(right + 4, y - unit, 12, 3);
      graphics.fillStyle(0x9baaa0, 0.7);
      graphics.fillRect(left - 5, y - unit, 4, 3);
    }

    if (y % 44 === (frame * 8) % 44) {
      graphics.fillStyle(0x24343b);
      graphics.fillRect(left - 17, y + unit, 6, 4);
      graphics.fillRect(right + 9, y - unit, 5, 4);
    }
  }

  graphics.fillStyle(0x26373d);
  graphics.fillRect(30, 188, 98, 8);
  graphics.fillRect(19, 196, 122, 8);
  graphics.fillRect(9 + frame * 3, 200, 26, 4);
  graphics.fillRect(124 - frame * 2, 196, 23, 4);
  graphics.fillStyle(0x566967);
  graphics.fillRect(17 + frame * 2, 192, 34, 4);
  graphics.fillRect(75 - frame * 2, 200, 37, 4);
  graphics.fillStyle(0x9b9d88);
  graphics.fillRect(6, 204, 20, 4);
  graphics.fillRect(136, 204, 17, 4);
  graphics.fillRect(38 + frame * 4, 212, 13, 4);
  graphics.fillRect(91 - frame * 3, 208, 18, 4);
  graphics.fillStyle(0x3e4e47);
  graphics.fillRect(0 + frame * 2, 208, 20, 4);
  graphics.fillRect(140 - frame * 2, 212, 20, 4);

  graphics.fillStyle(0x6a795d);
  graphics.fillRect(12 + frame * 4, 166, 5, 5);
  graphics.fillRect(139 - frame * 3, 153, 4, 4);
  graphics.fillRect(121 + frame * 2, 181, 5, 4);
  graphics.fillRect(27 - frame * 2, 181, 4, 4);
};

const drawStormChaser = (graphics: PixelGraphics, frame: number): void => {
  const stride = [0, 2, 0, -2][frame] ?? 0;
  const counterStride = -stride;

  graphics.fillStyle(0x18232d);
  graphics.fillRect(17, 37, 8, 10);
  graphics.fillRect(16 + stride, 45, 8, 10);
  graphics.fillRect(25, 37, 8, 10);
  graphics.fillRect(27 + counterStride, 45, 8, 10);
  graphics.fillStyle(0x30414a);
  graphics.fillRect(18, 39, 3, 6);
  graphics.fillRect(26, 39, 3, 6);
  graphics.fillStyle(0x27323a);
  graphics.fillRect(14 + stride, 53, 12, 7);
  graphics.fillRect(26 + counterStride, 53, 12, 7);
  graphics.fillStyle(0x8d674a);
  graphics.fillRect(17 + stride, 54, 6, 2);
  graphics.fillRect(29 + counterStride, 54, 6, 2);
  graphics.fillStyle(0x111a22);
  graphics.fillRect(13 + stride, 59, 14, 3);
  graphics.fillRect(25 + counterStride, 59, 14, 3);
  graphics.fillStyle(0xb8a17b);
  graphics.fillRect(15 + stride, 56, 8, 1);
  graphics.fillRect(27 + counterStride, 56, 8, 1);

  graphics.fillStyle(0x18232d);
  graphics.fillRect(8, 22, 11, 17);
  graphics.fillRect(10, 20, 8, 3);
  graphics.fillStyle(0x374b4c);
  graphics.fillRect(10, 24, 7, 12);
  graphics.fillStyle(0x66805c);
  graphics.fillRect(11, 25, 4, 7);
  graphics.fillStyle(0xb8b59b);
  graphics.fillRect(12, 27, 2, 2);
  graphics.fillStyle(0x28343b);
  graphics.fillRect(17, 23, 3, 14);
  graphics.fillRect(21, 24, 3, 13);
  graphics.fillStyle(0x6b5945);
  graphics.fillRect(9, 36, 10, 3);

  graphics.fillStyle(0x17232c);
  graphics.fillRect(13, 21, 23, 21);
  graphics.fillRect(15, 19, 19, 4);
  graphics.fillStyle(0x914936);
  graphics.fillRect(15, 23, 19, 16);
  graphics.fillStyle(0xc7663f);
  graphics.fillRect(17, 23, 14, 14);
  graphics.fillStyle(0xe3a252);
  graphics.fillRect(18, 24, 3, 10);
  graphics.fillRect(28, 25, 2, 10);
  graphics.fillStyle(0xf1d18a);
  graphics.fillRect(21, 28, 6, 2);
  graphics.fillRect(21, 34, 7, 2);
  graphics.fillStyle(0x773d35);
  graphics.fillRect(16, 38, 19, 3);
  graphics.fillStyle(0xd8d6bb);
  graphics.fillRect(18, 30, 3, 2);
  graphics.fillRect(28, 30, 2, 2);
  graphics.fillStyle(0x28343b);
  graphics.fillRect(23, 22, 2, 17);
  graphics.fillStyle(0xf1d18a);
  graphics.fillRect(22, 24, 1, 12);
  graphics.fillStyle(0x91a18c);
  graphics.fillRect(17, 40, 15, 1);

  const armLift = [0, 2, 0, -1][frame] ?? 0;
  graphics.fillStyle(0x713d34);
  graphics.fillRect(11, 24 + armLift, 6, 10);
  graphics.fillRect(9, 31 + armLift, 6, 7);
  graphics.fillStyle(0xc7663f);
  graphics.fillRect(12, 25 + armLift, 4, 7);
  graphics.fillStyle(0xf1d18a);
  graphics.fillRect(10, 32 + armLift, 3, 2);
  graphics.fillStyle(0x17232c);
  graphics.fillRect(32, 24 - armLift, 6, 7);
  graphics.fillRect(35, 29 - armLift, 6, 5);
  graphics.fillStyle(0xc7663f);
  graphics.fillRect(33, 25 - armLift, 4, 5);
  graphics.fillRect(36, 29 - armLift, 4, 3);
  graphics.fillStyle(0x283943);
  graphics.fillRect(38, 25 - armLift, 7, 8);
  graphics.fillStyle(0x71868a);
  graphics.fillRect(39, 26 - armLift, 5, 5);
  graphics.fillStyle(0xe2c979);
  graphics.fillRect(40, 27 - armLift, 2, 2);
  graphics.fillStyle(0x18232d);
  graphics.fillRect(41, 23 - armLift, 1, 3);

  graphics.fillStyle(0x17232c);
  graphics.fillRect(16, 5, 17, 3);
  graphics.fillRect(14, 8, 21, 4);
  graphics.fillRect(13, 11, 23, 8);
  graphics.fillRect(16, 18, 18, 4);
  graphics.fillStyle(0x34494e);
  graphics.fillRect(17, 7, 13, 2);
  graphics.fillRect(15, 10, 17, 3);
  graphics.fillStyle(0x5b7778);
  graphics.fillRect(18, 8, 10, 2);
  graphics.fillRect(15, 11, 3, 6);
  graphics.fillStyle(0x18232d);
  graphics.fillRect(20, 10, 13, 10);
  graphics.fillStyle(0xc88d65);
  graphics.fillRect(21, 11, 10, 8);
  graphics.fillRect(30, 14, 4, 3);
  graphics.fillStyle(0xe0ad7a);
  graphics.fillRect(23, 12, 5, 3);
  graphics.fillStyle(0x28343b);
  graphics.fillRect(28, 12, 2, 2);
  graphics.fillStyle(0xf1d18a);
  graphics.fillRect(20, 19, 14, 4);
  graphics.fillStyle(0x26353c);
  graphics.fillRect(18, 19, 16, 2);
  graphics.fillRect(16, 21, 18, 2);
  graphics.fillStyle(0xb7c5b7);
  graphics.fillRect(19, 9, 7, 1);
  graphics.fillRect(14, 13, 2, 4);
  graphics.fillStyle(0x8ea09a);
  graphics.fillRect(15, 18, 4, 2);
};

const drawDebrisTexture = (
  graphics: PixelGraphics,
  kind: (typeof DEBRIS_TEXTURES)[number]
): void => {
  if (kind === 'storm-debris-plank') {
    graphics.fillStyle(0x392c28);
    graphics.fillRect(2, 10, 27, 7);
    graphics.fillRect(25, 7, 5, 4);
    graphics.fillStyle(0x94613c);
    graphics.fillRect(4, 11, 21, 4);
    graphics.fillStyle(0xc08a55);
    graphics.fillRect(6, 11, 12, 2);
    graphics.fillRect(24, 8, 4, 2);
    graphics.fillStyle(0x302a29);
    graphics.fillRect(4, 15, 3, 3);
    graphics.fillRect(24, 10, 2, 2);
    return;
  }

  if (kind === 'storm-debris-roof') {
    graphics.fillStyle(0x202b36);
    graphics.fillRect(3, 5, 26, 14);
    graphics.fillStyle(0x667984);
    graphics.fillRect(5, 6, 21, 10);
    graphics.fillStyle(0xa8bec0);
    graphics.fillRect(7, 7, 16, 2);
    graphics.fillRect(9, 10, 2, 5);
    graphics.fillRect(16, 10, 2, 5);
    graphics.fillStyle(0x3d5965);
    graphics.fillRect(22, 8, 5, 8);
    graphics.fillRect(4, 16, 7, 2);
    return;
  }

  if (kind === 'storm-debris-branch') {
    graphics.fillStyle(0x43332a);
    graphics.fillRect(14, 3, 5, 20);
    graphics.fillRect(6, 8, 18, 4);
    graphics.fillRect(8, 5, 4, 8);
    graphics.fillRect(21, 8, 5, 8);
    graphics.fillStyle(0x8c6440);
    graphics.fillRect(15, 5, 2, 14);
    graphics.fillRect(9, 9, 10, 2);
    graphics.fillStyle(0x497149);
    graphics.fillRect(4, 4, 5, 3);
    graphics.fillRect(23, 5, 5, 3);
    graphics.fillStyle(0x92a354);
    graphics.fillRect(5, 4, 2, 2);
    graphics.fillRect(24, 5, 2, 2);
    return;
  }

  if (kind === 'storm-debris-sign') {
    graphics.fillStyle(0x202c32);
    graphics.fillRect(4, 5, 25, 16);
    graphics.fillRect(8, 19, 3, 10);
    graphics.fillStyle(0xa34f3e);
    graphics.fillRect(6, 6, 20, 12);
    graphics.fillStyle(0xd38a5d);
    graphics.fillRect(8, 7, 14, 2);
    graphics.fillRect(7, 9, 2, 6);
    graphics.fillStyle(0xead29a);
    graphics.fillRect(11, 11, 10, 2);
    graphics.fillRect(14, 14, 4, 2);
    graphics.fillStyle(0x4c3b35);
    graphics.fillRect(22, 6, 5, 3);
    graphics.fillRect(6, 16, 5, 3);
    return;
  }

  if (kind === 'storm-debris-cloth') {
    graphics.fillStyle(0x25363b);
    graphics.fillRect(5, 5, 22, 16);
    graphics.fillRect(9, 20, 5, 5);
    graphics.fillRect(20, 18, 5, 4);
    graphics.fillStyle(0x596f70);
    graphics.fillRect(7, 7, 17, 10);
    graphics.fillStyle(0xb15b43);
    graphics.fillRect(8, 8, 7, 7);
    graphics.fillRect(17, 12, 6, 6);
    graphics.fillStyle(0xe0b274);
    graphics.fillRect(9, 9, 3, 3);
    graphics.fillRect(19, 13, 2, 2);
    return;
  }

  graphics.fillStyle(0x34563f);
  graphics.fillRect(10, 6, 12, 12);
  graphics.fillRect(6, 10, 20, 5);
  graphics.fillStyle(0x74a65d);
  graphics.fillRect(12, 7, 8, 5);
  graphics.fillRect(8, 11, 7, 3);
  graphics.fillStyle(0xb4bd65);
  graphics.fillRect(14, 8, 3, 2);
  graphics.fillStyle(0x243b36);
  graphics.fillRect(8, 15, 5, 3);
  graphics.fillRect(21, 13, 4, 3);
  graphics.fillStyle(0x9ca85e);
  graphics.fillRect(17, 6, 3, 2);
};

export const createPixelArtTextures = (scene: Scene): void => {
  TORNADO_TEXTURES.forEach((key, frame) => {
    createTexture(scene, key, 160, 240, (graphics) =>
      drawTornadoFrame(graphics, frame)
    );
  });
  PLAYER_TEXTURES.forEach((key, frame) => {
    createTexture(scene, key, 48, 64, (graphics) =>
      drawStormChaser(graphics, frame)
    );
  });
  DEBRIS_TEXTURES.forEach((key) => {
    createTexture(scene, key, 40, 32, (graphics) =>
      drawDebrisTexture(graphics, key)
    );
  });
  CLOUD_TEXTURES.forEach((key, layer) => {
    createTexture(scene, key, 256, 72, (graphics) =>
      drawCloudBank(graphics, layer)
    );
  });
};

const drawPixelCloud = (
  graphics: PixelGraphics,
  x: number,
  y: number,
  unit: number,
  color: number,
  highlight: number
): void => {
  graphics.fillStyle(0x303c4c, 0.92);
  graphics.fillRect(x, y + unit * 2, unit * 19, unit * 5);
  graphics.fillRect(x + unit * 3, y, unit * 12, unit * 4);
  graphics.fillRect(x + unit * 7, y - unit * 2, unit * 7, unit * 3);
  graphics.fillRect(x + unit * 15, y + unit, unit * 5, unit * 5);
  graphics.fillStyle(color);
  graphics.fillRect(x + unit, y + unit * 2, unit * 16, unit * 3);
  graphics.fillRect(x + unit * 4, y + unit, unit * 10, unit * 2);
  graphics.fillRect(x + unit * 8, y - unit, unit * 5, unit * 2);
  graphics.fillRect(x + unit * 16, y + unit * 2, unit * 3, unit * 3);
  graphics.fillStyle(highlight);
  graphics.fillRect(x + unit * 5, y + unit, unit * 5, Math.max(2, unit));
  graphics.fillRect(x + unit * 9, y, unit * 3, Math.max(2, unit));
  graphics.fillRect(x + unit * 2, y + unit * 2, unit * 4, 2);
};

const drawCloudBank = (graphics: PixelGraphics, layer: number): void => {
  const unit = layer === 0 ? 3 : 4;
  const clusters = [
    { x: -28, y: 17, tone: 0x617982, light: 0xb0c3b5 },
    { x: 44, y: 30, tone: 0x536d78, light: 0x8ea7a4 },
    { x: 124, y: 11, tone: 0x586f79, light: 0xa2b4ad },
    { x: 196, y: 27, tone: 0x4d6571, light: 0x91a7a5 },
    { x: 228, y: 17, tone: 0x617982, light: 0xb0c3b5 },
  ];

  for (const [index, cluster] of clusters.entries()) {
    const yOffset = layer === 0 ? 0 : (index % 2) * 7 - 3;
    drawPixelCloud(
      graphics,
      cluster.x,
      cluster.y + yOffset,
      unit,
      layer === 0 ? cluster.tone : 0x465b68,
      layer === 0 ? cluster.light : 0x7d9698
    );
    if (layer === 1) {
      graphics.fillStyle(0x384b58, 0.9);
      graphics.fillRect(cluster.x + unit * 2, cluster.y + unit * 5, unit * 17, 8);
      graphics.fillStyle(0x6a8188, 0.8);
      graphics.fillRect(cluster.x + unit * 6, cluster.y + unit * 4, unit * 7, 3);
    }
  }
};

const drawSteppedHill = (
  graphics: PixelGraphics,
  width: number,
  height: number,
  groundY: number,
  peakX: number,
  peakY: number,
  color: number,
  step: number
): void => {
  graphics.fillStyle(color);
  for (let x = 0; x < width; x += step) {
    const distance = Math.abs(x + step / 2 - peakX);
    const rolling = Math.sin((x + peakX) / (step * 5)) * step * 1.5;
    const top = peakY + (groundY - peakY) * (distance / (width * 0.58));
    const steppedTop = Math.floor((top + rolling) / step) * step;
    graphics.fillRect(x, steppedTop, step, height - steppedTop);
  }
};

const drawBarn = (
  graphics: PixelGraphics,
  x: number,
  baseY: number,
  unit: number,
  widthUnits: number,
  heightUnits: number,
  shade: number
): void => {
  const w = widthUnits * unit;
  const h = heightUnits * unit;
  const top = baseY - h;
  const rightDetail = Math.max(6, widthUnits - 4);
  graphics.fillStyle(0x26323a);
  graphics.fillRect(x - unit * 2, top + unit * 2, w + unit * 4, h);
  graphics.fillRect(x, top, w, unit * 3);
  graphics.fillRect(x - unit * 2, top + unit * 2, w + unit * 4, unit * 2);

  graphics.fillStyle(0x573f3c);
  graphics.fillRect(x - unit, top + unit, w + unit * 2, unit);
  graphics.fillStyle(0xc3835e);
  graphics.fillRect(x + unit, top + unit, w - unit * 2, Math.max(2, unit / 2));
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < widthUnits / 2; column += 1) {
      const shingleX = x - unit + column * unit * 2 + (row % 2) * unit;
      const shingleY = top + unit * (row + 1);
      graphics.fillStyle(
        (column + row) % 4 === 0 ? 0x9b6049 : 0x75463e
      );
      graphics.fillRect(shingleX, shingleY, unit * 2, Math.max(2, unit / 2));
    }
  }

  graphics.fillStyle(shade);
  graphics.fillRect(x + unit, top + unit * 4, w - unit * 2, h - unit * 4);
  graphics.fillStyle(0x713f3a);
  for (let row = 0; row < heightUnits - 5; row += 2) {
    graphics.fillRect(
      x + unit,
      top + unit * (5 + row),
      w - unit * 2,
      Math.max(1, unit / 4)
    );
  }
  graphics.fillStyle(0xb65f49);
  graphics.fillRect(x + unit * 2, top + unit * 4, unit * 2, h - unit * 4);
  graphics.fillRect(x + unit * 8, top + unit * 4, unit * 2, h - unit * 4);
  graphics.fillRect(
    x + unit * rightDetail,
    top + unit * 4,
    unit,
    h - unit * 4
  );

  graphics.fillStyle(0xd38b61);
  graphics.fillRect(x + unit, top + unit * 4, w - unit * 2, Math.max(2, unit / 2));
  graphics.fillRect(x + unit, baseY - unit * 2, w - unit * 2, Math.max(2, unit / 2));

  graphics.fillStyle(0x493a36);
  graphics.fillRect(x + unit * 3, top + unit * 5, unit * 3, unit * 3);
  graphics.fillRect(
    x + unit * (rightDetail - 2),
    top + unit * 5,
    unit * 2,
    unit * 3
  );
  graphics.fillStyle(0x34484b);
  graphics.fillRect(x + unit * 3 + 2, top + unit * 5 + 2, unit * 2, unit * 2);
  graphics.fillRect(
    x + unit * (rightDetail - 2) + 2,
    top + unit * 5 + 2,
    unit * 2,
    unit * 2
  );
  graphics.fillStyle(0xc0d0bb);
  graphics.fillRect(x + unit * 4, top + unit * 5 + 2, Math.max(2, unit / 2), unit * 2);
  graphics.fillRect(
    x + unit * (rightDetail - 1),
    top + unit * 5 + 2,
    Math.max(2, unit / 2),
    unit * 2
  );

  graphics.fillStyle(0x723f3a);
  graphics.fillRect(x + w * 0.47, top + unit * 7, w * 0.27, h - unit * 7);
  graphics.fillRect(x + w * 0.47, top + unit * 7, Math.max(2, unit / 2), h - unit * 7);
  graphics.fillRect(x + w * 0.73, top + unit * 7, Math.max(2, unit / 2), h - unit * 7);
  graphics.fillStyle(0x4c3b38);
  graphics.fillRect(x + w * 0.6, top + unit * 7, Math.max(2, unit / 2), h - unit * 7);
  graphics.fillRect(x + w * 0.51, top + unit * 8, w * 0.08, h - unit * 9);
  graphics.fillRect(x + w * 0.63, top + unit * 8, w * 0.08, h - unit * 9);
  graphics.fillStyle(0xd09065);
  graphics.fillRect(x + w * 0.49, top + unit * 7, w * 0.21, Math.max(2, unit / 2));
  graphics.fillRect(x + w * 0.49, baseY - unit * 2, w * 0.21, Math.max(2, unit / 2));
  graphics.fillStyle(0xd89562);
  graphics.fillRect(x + w * 0.59, top + unit * 8, Math.max(2, unit / 2), h - unit * 9);
  graphics.fillRect(x + w * 0.68, top + unit * 8, Math.max(2, unit / 2), h - unit * 9);

  graphics.fillStyle(0x334349);
  graphics.fillRect(x + unit * 9, top + unit * 3, unit * 2, unit * 2);
  graphics.fillStyle(0xc2d0b8);
  graphics.fillRect(x + unit * 9 + 2, top + unit * 3 + 2, unit, unit);
  graphics.fillStyle(0x29383b);
  graphics.fillRect(x - unit, baseY - unit * 2, w + unit * 2, unit * 2);
  graphics.fillStyle(0xa89875);
  for (let stone = 0; stone < widthUnits; stone += 3) {
    graphics.fillRect(x + unit * stone, baseY - unit, unit * 2, Math.max(2, unit / 2));
  }
  graphics.fillStyle(0x334349);
  graphics.fillRect(x + unit, top + unit * 3, w - unit * 2, unit);
};

const drawHouse = (
  graphics: PixelGraphics,
  x: number,
  baseY: number,
  unit: number
): void => {
  const width = unit * 17;
  const top = baseY - unit * 11;
  graphics.fillStyle(0x29343b);
  graphics.fillRect(x + unit * 2, top + unit * 3, width - unit * 4, unit * 3);
  graphics.fillRect(x, top + unit * 5, width, unit * 2);
  graphics.fillRect(x + unit * 2, top + unit * 7, width - unit * 4, baseY - top - unit * 7);

  graphics.fillStyle(0x473b38);
  graphics.fillRect(x + unit * 3, top + unit * 2, width - unit * 6, unit * 3);
  graphics.fillRect(x + unit, top + unit * 4, width - unit * 2, unit * 2);
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 5; column += 1) {
      graphics.fillStyle((row + column) % 3 === 0 ? 0xa97758 : 0x765244);
      graphics.fillRect(
        x + unit * (3 + column * 2 + (row % 2)),
        top + unit * (2 + row),
        unit * 2,
        Math.max(2, unit / 2)
      );
    }
  }
  graphics.fillStyle(0xd09a68);
  graphics.fillRect(x + unit * 4, top + unit * 2, unit * 6, Math.max(2, unit / 2));
  graphics.fillRect(x + unit * 7, top + unit, unit * 3, Math.max(2, unit / 2));
  graphics.fillStyle(0x4d483e);
  graphics.fillRect(x + unit * 14, top + unit * 2, unit * 2, unit * 3);

  graphics.fillStyle(0xb9a17c);
  graphics.fillRect(x + unit * 3, top + unit * 7, width - unit * 6, baseY - top - unit * 8);
  graphics.fillStyle(0x9f896d);
  for (let row = 0; row < 4; row += 1) {
    graphics.fillRect(
      x + unit * 3,
      top + unit * (8 + row * 2),
      width - unit * 6,
      Math.max(1, unit / 4)
    );
  }
  graphics.fillStyle(0x79614f);
  graphics.fillRect(x + unit * 2, top + unit * 7, unit, baseY - top - unit * 7);
  graphics.fillRect(x + unit * 14, top + unit * 7, unit, baseY - top - unit * 7);
  graphics.fillStyle(0x6f5145);
  graphics.fillRect(x + unit * 4, top + unit * 2, width - unit * 8, unit * 3);
  graphics.fillRect(x + unit * 2, top + unit * 4, width - unit * 4, unit);
  graphics.fillStyle(0x52646a);
  graphics.fillRect(x + unit * 4, top + unit * 8, unit * 3, unit * 3);
  graphics.fillRect(x + unit * 11, top + unit * 8, unit * 3, unit * 3);
  graphics.fillStyle(0x263a42);
  graphics.fillRect(x + unit * 4, top + unit * 8, unit * 3, unit);
  graphics.fillRect(x + unit * 11, top + unit * 8, unit * 3, unit);
  graphics.fillStyle(0xc5e0d7);
  graphics.fillRect(x + unit * 5, top + unit * 8, unit, unit);
  graphics.fillRect(x + unit * 12, top + unit * 8, unit, unit);
  graphics.fillStyle(0x375058);
  graphics.fillRect(x + unit * 5, top + unit * 9, Math.max(2, unit / 2), unit * 2);
  graphics.fillRect(x + unit * 12, top + unit * 9, Math.max(2, unit / 2), unit * 2);
  graphics.fillStyle(0x6b493c);
  graphics.fillRect(x + unit * 7, top + unit * 8, Math.max(2, unit / 2), unit * 3);
  graphics.fillRect(x + unit * 14, top + unit * 8, Math.max(2, unit / 2), unit * 3);
  graphics.fillStyle(0x543b36);
  graphics.fillRect(x + unit * 8, baseY - unit * 5, unit * 3, unit * 5);
  graphics.fillRect(x + unit * 7, baseY - unit, unit * 5, unit);
  graphics.fillStyle(0xe2c37d);
  graphics.fillRect(x + unit * 9, baseY - unit * 3, unit, unit);
  graphics.fillStyle(0x543b36);
  graphics.fillRect(x + unit * 8, baseY - unit * 4, unit, Math.max(2, unit / 2));
  graphics.fillRect(x + unit * 10, baseY - unit * 4, unit, Math.max(2, unit / 2));
  graphics.fillStyle(0x44554a);
  graphics.fillRect(x + unit * 7, baseY - unit * 6, unit * 5, unit);
  graphics.fillStyle(0xd4c19b);
  graphics.fillRect(x + unit * 3, baseY - unit, width - unit * 6, Math.max(2, unit / 2));
};

const drawTree = (
  graphics: PixelGraphics,
  x: number,
  baseY: number,
  unit: number,
  scale: number
): void => {
  const trunkHeight = Math.round(unit * 9 * scale);
  const leaf = Math.max(1, Math.round(unit * scale));
  const canopyTop = baseY - trunkHeight - leaf * 5;

  graphics.fillStyle(0x3e382f);
  graphics.fillRect(x - leaf, baseY - trunkHeight, leaf * 2, trunkHeight);
  graphics.fillRect(x - leaf * 2, baseY - trunkHeight + leaf * 2, leaf, trunkHeight / 2);
  graphics.fillStyle(0x967047);
  graphics.fillRect(x - leaf, baseY - trunkHeight + leaf * 3, Math.max(1, leaf / 2), trunkHeight / 2);
  graphics.fillStyle(0x253f37);
  graphics.fillRect(x - leaf * 5, canopyTop + leaf * 3, leaf * 10, leaf * 4);
  graphics.fillRect(x - leaf * 4, canopyTop + leaf, leaf * 8, leaf * 4);
  graphics.fillRect(x - leaf * 2, canopyTop, leaf * 5, leaf * 3);
  graphics.fillRect(x - leaf * 6, canopyTop + leaf * 4, leaf * 12, leaf * 3);
  graphics.fillStyle(0x365a3e);
  graphics.fillRect(x - leaf * 4, canopyTop + leaf * 2, leaf * 4, leaf * 2);
  graphics.fillRect(x + leaf, canopyTop + leaf * 4, leaf * 4, leaf * 2);
  graphics.fillRect(x - leaf * 5, canopyTop + leaf * 5, leaf * 3, leaf);
  graphics.fillStyle(0x557c48);
  graphics.fillRect(x - leaf * 4, canopyTop + leaf * 2, leaf * 2, leaf);
  graphics.fillRect(x - leaf, canopyTop + leaf, leaf * 2, leaf);
  graphics.fillRect(x + leaf * 2, canopyTop + leaf * 3, leaf * 2, leaf);
  graphics.fillStyle(0x94a457);
  graphics.fillRect(x - leaf * 3, canopyTop + leaf * 2, leaf, Math.max(1, leaf / 2));
  graphics.fillRect(x + leaf * 2, canopyTop + leaf * 4, leaf, Math.max(1, leaf / 2));
  graphics.fillStyle(0x1e332e);
  graphics.fillRect(x - leaf * 5, canopyTop + leaf * 6, leaf * 3, leaf);
  graphics.fillRect(x + leaf * 2, canopyTop + leaf * 6, leaf * 3, leaf);
};

export const drawStormEnvironment = (
  graphics: PixelGraphics,
  width: number,
  height: number,
  groundY: number
): void => {
  const unit = Math.max(2, Math.floor(width / 256));
  const step = Math.max(4, unit * 2);

  graphics.clear();
  graphics.fillStyle(0x4d8190);
  graphics.fillRect(0, 0, width, height);
  graphics.fillStyle(0x66939a);
  graphics.fillRect(0, height * 0.14, width, height * 0.2);
  graphics.fillStyle(0x9aaf9a);
  graphics.fillRect(0, height * 0.34, width, height * 0.2);
  graphics.fillStyle(0xb4b68c);
  graphics.fillRect(0, height * 0.5, width, height * 0.12);

  drawPixelCloud(
    graphics,
    -unit * 3,
    height * 0.12,
    unit,
    0x526d7a,
    0xa9b8ad
  );
  drawPixelCloud(
    graphics,
    width * 0.34,
    height * 0.2,
    Math.max(2, Math.round(unit * 0.8)),
    0x5c7580,
    0xb8c3ad
  );
  drawPixelCloud(
    graphics,
    width * 0.73,
    height * 0.1,
    unit,
    0x526d7a,
    0xaab9a8
  );
  graphics.fillStyle(0xd0c9a5, 0.38);
  graphics.fillRect(width * 0.03, height * 0.41, width * 0.25, 3);
  graphics.fillRect(width * 0.39, height * 0.45, width * 0.29, 2);
  graphics.fillRect(width * 0.72, height * 0.39, width * 0.22, 3);

  drawSteppedHill(
    graphics,
    width,
    height,
    groundY,
    width * 0.42,
    height * 0.57,
    0x638689,
    step
  );
  drawSteppedHill(
    graphics,
    width,
    height,
    groundY,
    width * 0.76,
    height * 0.64,
    0x52774f,
    step
  );
  drawSteppedHill(
    graphics,
    width,
    height,
    groundY,
    width * 0.18,
    height * 0.67,
    0x3d6542,
    step
  );

  const fieldTop = Math.min(groundY - unit * 18, height * 0.7);
  graphics.fillStyle(0x557a45);
  graphics.fillRect(0, fieldTop, width, groundY - fieldTop);
  graphics.fillStyle(0x90a151);
  graphics.fillRect(0, fieldTop + unit * 3, width, Math.max(2, unit / 2));
  graphics.fillStyle(0x3f6740);
  for (let row = 0; row < 4; row += 1) {
    const y = fieldTop + unit * (7 + row * 3);
    for (let x = (row % 2) * unit * 5; x < width; x += unit * 15) {
      graphics.fillStyle(row % 2 === 0 ? 0x385b3d : 0x466b41);
      graphics.fillRect(x, y, unit * 8, Math.max(2, unit - 1));
      graphics.fillStyle(0x88a04d);
      graphics.fillRect(x + unit, y - 2, unit * 2, Math.max(2, unit / 2));
      graphics.fillRect(x + unit * 4, y - unit, Math.max(2, unit / 2), unit * 2);
      graphics.fillStyle(0xc2b76e);
      graphics.fillRect(x + unit * 6, y - unit, Math.max(2, unit / 2), unit);
      graphics.fillStyle(0x385b3d);
      graphics.fillRect(x + unit * 2, y + unit, unit, unit);
    }
  }

  drawTree(graphics, width * 0.12, fieldTop + unit * 8, unit, 0.92);
  drawTree(graphics, width * 0.9, fieldTop + unit * 9, unit, 0.84);
  drawTree(graphics, width * 0.04, fieldTop + unit * 7, unit, 0.38);
  drawTree(graphics, width * 0.24, fieldTop + unit * 7, unit, 0.34);
  drawTree(graphics, width * 0.34, fieldTop + unit * 6, unit, 0.3);
  drawTree(graphics, width * 0.59, fieldTop + unit * 6, unit, 0.31);
  drawTree(graphics, width * 0.77, fieldTop + unit * 7, unit, 0.36);
  drawTree(graphics, width * 0.98, fieldTop + unit * 7, unit, 0.4);
  drawBarn(graphics, width * 0.46, fieldTop + unit * 14, unit, 20, 12, 0x9e5143);
  drawBarn(graphics, width * 0.68, fieldTop + unit * 14, unit, 13, 9, 0x78604a);
  drawHouse(graphics, width * 0.79, fieldTop + unit * 14, unit);

  const siloX = width * 0.46 + unit * 21;
  const siloBase = fieldTop + unit * 14;
  graphics.fillStyle(0x35444a);
  graphics.fillRect(siloX, siloBase - unit * 13, unit * 7, unit * 13);
  graphics.fillRect(siloX + unit, siloBase - unit * 15, unit * 5, unit * 2);
  graphics.fillStyle(0x99a9a0);
  graphics.fillRect(siloX + unit, siloBase - unit * 12, unit * 5, unit * 11);
  graphics.fillStyle(0xc2c5ad);
  graphics.fillRect(siloX + unit * 2, siloBase - unit * 11, unit, unit * 8);
  graphics.fillStyle(0x5d706b);
  graphics.fillRect(siloX + unit * 5, siloBase - unit * 12, unit, unit * 11);
  graphics.fillStyle(0x6f8580);
  for (let ring = 0; ring < 4; ring += 1) {
    graphics.fillRect(
      siloX + unit,
      siloBase - unit * (10 - ring * 2),
      unit * 5,
      Math.max(1, unit / 4)
    );
  }
  graphics.fillStyle(0xc1c7b1);
  graphics.fillRect(siloX + unit, siloBase - unit * 13, unit * 5, Math.max(2, unit / 2));
  graphics.fillRect(siloX + unit * 3, siloBase - unit * 14, unit, unit);
  graphics.fillStyle(0x39464a);
  graphics.fillRect(siloX - unit, siloBase - unit, unit * 9, unit);

  const drawFence = (start: number, end: number, y: number): void => {
    graphics.fillStyle(0x463d34);
    graphics.fillRect(start, y, end - start, unit);
    graphics.fillRect(start, y + unit * 3, end - start, unit);
    for (let x = start; x <= end; x += unit * 8) {
      graphics.fillRect(x, y - unit * 2, unit, unit * 7);
      graphics.fillStyle(0x93724c);
      graphics.fillRect(x + 1, y - unit, Math.max(2, unit - 2), 2);
      graphics.fillStyle(0x463d34);
    }
    graphics.fillStyle(0xb39465);
    graphics.fillRect(start + unit, y + 1, end - start - unit * 2, 2);
  };
  drawFence(width * 0.03, width * 0.34, fieldTop + unit * 13);
  drawFence(width * 0.84, width * 0.99, fieldTop + unit * 13);

  const signX = width * 0.27;
  const signY = fieldTop + unit * 7;
  graphics.fillStyle(0x3c3934);
  graphics.fillRect(signX, signY, unit, unit * 8);
  graphics.fillStyle(0x2d443d);
  graphics.fillRect(signX - unit * 3, signY - unit * 3, unit * 8, unit * 4);
  graphics.fillRect(signX - unit * 2, signY - unit * 4, unit * 6, unit);
  graphics.fillStyle(0xc2b77f);
  graphics.fillRect(signX - unit * 2, signY - unit * 2, unit * 6, 2);
  graphics.fillStyle(0xf0d89c);
  graphics.fillRect(signX - unit, signY - unit * 3, unit * 4, 2);

  const mailboxX = width * 0.35;
  const mailboxY = fieldTop + unit * 11;
  graphics.fillStyle(0x3f3c35);
  graphics.fillRect(mailboxX, mailboxY, Math.max(2, unit / 2), unit * 4);
  graphics.fillStyle(0x485b4d);
  graphics.fillRect(mailboxX - unit * 2, mailboxY - unit * 2, unit * 4, unit * 2);
  graphics.fillRect(mailboxX - unit, mailboxY - unit * 3, unit * 2, unit);
  graphics.fillStyle(0xb95140);
  graphics.fillRect(mailboxX + unit, mailboxY - unit * 2, unit, Math.max(2, unit / 2));
  graphics.fillStyle(0xc6b27e);
  graphics.fillRect(mailboxX - unit, mailboxY - unit, unit * 2, 1);

  const poleXs = [width * 0.06, width * 0.38, width * 0.7, width * 0.94];
  graphics.fillStyle(0x333f3c);
  const poleY = fieldTop + unit * 2;
  for (const x of poleXs) {
    graphics.fillRect(x, poleY, unit, groundY - poleY - unit * 3);
    graphics.fillRect(x - unit * 2, poleY, unit * 5, Math.max(2, unit / 2));
    graphics.fillRect(x - unit, poleY + unit * 2, unit * 3, Math.max(2, unit / 2));
    graphics.fillRect(x - unit * 2, poleY - unit, unit, unit);
    graphics.fillRect(x + unit * 2, poleY - unit, unit, unit);
    graphics.fillStyle(0xd5ad69);
    graphics.fillRect(x, poleY + unit, unit, unit);
    graphics.fillStyle(0x333f3c);
  }

  graphics.fillStyle(0x3a4947, 0.8);
  for (let pole = 0; pole < poleXs.length - 1; pole += 1) {
    const start = poleXs[pole] ?? 0;
    const end = poleXs[pole + 1] ?? width;
    for (let segment = 0; segment <= 12; segment += 1) {
      const progress = segment / 12;
      const x = Math.round(start + (end - start) * progress);
      const sag = Math.round(Math.sin(progress * Math.PI) * unit * 2);
      graphics.fillRect(x, poleY + unit + sag, Math.max(1, unit / 2), 1);
      graphics.fillStyle(0x52665c, 0.7);
      graphics.fillRect(x, poleY + unit * 3 + sag, Math.max(1, unit / 3), 1);
      graphics.fillStyle(0x3a4947, 0.8);
    }
  }

  graphics.fillStyle(0x293c34);
  graphics.fillRect(0, groundY, width, height - groundY);
  graphics.fillStyle(0x81915d);
  graphics.fillRect(0, groundY - unit * 2, width, unit * 2);
  graphics.fillStyle(0x596c50);
  graphics.fillRect(0, groundY - unit, width, Math.max(2, unit / 2));
  graphics.fillStyle(0x333d3e);
  graphics.fillRect(0, groundY - 2, width, height - groundY + 2);
  const roadRows = Math.ceil((height - groundY) / (unit * 6));
  const roadColumns = Math.ceil(width / (unit * 8));
  for (let row = 0; row < roadRows; row += 1) {
    for (let column = 0; column < roadColumns; column += 1) {
      const grain = (column * 11 + row * 7 + column * row * 3) % 17;
      if (grain < 7) continue;

      const x = column * unit * 8 + ((row % 2) * unit * 3);
      const y = groundY + unit * (row * 6 + 2);
      graphics.fillStyle(grain % 3 === 0 ? 0x46514d : 0x3c4745, 0.72);
      graphics.fillRect(x, y, unit + (grain % 2) * 2, Math.max(1, unit / 3));
      if (grain % 5 === 0) {
        graphics.fillStyle(0x788377, 0.62);
        graphics.fillRect(x + unit, y + unit, Math.max(1, unit / 2), 1);
      }
    }
  }
  graphics.fillStyle(0x496a6b, 0.65);
  graphics.fillRect(width * 0.18, groundY + unit * 7, unit * 9, Math.max(2, unit / 2));
  graphics.fillRect(width * 0.74, groundY + unit * 11, unit * 6, Math.max(2, unit / 2));
  graphics.fillStyle(0xb4bdab, 0.65);
  graphics.fillRect(width * 0.18 + unit, groundY + unit * 7, unit * 3, 1);
  graphics.fillRect(width * 0.74 + unit, groundY + unit * 11, unit * 2, 1);
  graphics.fillStyle(0x59615a);
  graphics.fillRect(0, groundY + unit * 2, width, height * 0.04);
  graphics.fillStyle(0xd3c58f, 0.85);
  graphics.fillRect(0, groundY + unit * 2, width, 2);
  graphics.fillStyle(0xe2d6a5, 0.8);
  for (let x = unit * 2; x < width; x += unit * 12) {
    graphics.fillRect(x, groundY + unit * 4, unit * 4, Math.max(2, unit / 2));
  }

  graphics.fillStyle(0x99a365);
  for (let x = 3, blade = 0; x < width; x += unit * 7, blade += 1) {
    const tuftHeight = unit * (1 + (blade % 3));
    graphics.fillRect(x, groundY - unit * 2, Math.max(1, unit / 2), tuftHeight);
    graphics.fillRect(x + unit * 2, groundY - unit * 3, Math.max(1, unit / 2), tuftHeight + unit);
    if (blade % 4 === 1) {
      graphics.fillStyle(0xd0b96f);
      graphics.fillRect(x + unit * 3, groundY - unit * 3, Math.max(2, unit / 2), Math.max(2, unit / 2));
      graphics.fillStyle(0x99a365);
    } else if (blade % 3 === 0) {
      graphics.fillStyle(0x648446);
      graphics.fillRect(x - unit, groundY - unit * 2, unit * 2, Math.max(1, unit / 2));
      graphics.fillStyle(0x99a365);
    }
  }
  graphics.fillStyle(0xc4b77a);
  graphics.fillRect(width * 0.37, groundY - unit * 2, unit, 2);
  graphics.fillRect(width * 0.62, groundY - unit * 2, unit, 2);
};
