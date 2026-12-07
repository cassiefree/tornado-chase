import type { Scene } from 'phaser';
import {
  OBSTACLE_TEXTURES,
  PLAYER_TEXTURES,
  TORNADO_TEXTURES,
} from '../scenes/EnvironmentArt';

export type SpriteSheetAnimationDefinition = {
  key: string;
  startFrame: number;
  endFrame: number;
  frameRate: number;
  repeat?: number;
};

type ImageAssetDefinition = {
  kind: 'image';
  key: string;
  src: string;
};

type SpriteSheetAssetDefinition = {
  kind: 'spritesheet';
  key: string;
  src: string;
  frameWidth: number;
  frameHeight: number;
  margin?: number;
  spacing?: number;
  animations?: readonly SpriteSheetAnimationDefinition[];
};

export type AssetDefinition =
  | ImageAssetDefinition
  | SpriteSheetAssetDefinition;

const imageAsset = (key: string, src: string): ImageAssetDefinition => ({
  kind: 'image',
  key,
  src,
});

const numberedAssets = (
  keys: readonly string[],
  directory: string,
  filename: string
): ImageAssetDefinition[] =>
  keys.map((key, index) =>
    imageAsset(key, `${directory}/${filename}-${index}.png`)
  );

const debrisAssets = [
  ['storm-debris-plank', 'plank.png'],
  ['storm-debris-roof', 'roof.png'],
  ['storm-debris-branch', 'branch.png'],
  ['storm-debris-leaf', 'leaf.png'],
  ['storm-debris-sign', 'sign.png'],
  ['storm-debris-cloth', 'cloth.png'],
] as const;

const obstacleAssets = [
  [OBSTACLE_TEXTURES[0], 'fence.png'],
  [OBSTACLE_TEXTURES[1], 'barricade.png'],
  [OBSTACLE_TEXTURES[2], 'traffic-cone.png'],
  [OBSTACLE_TEXTURES[3], 'oil-drum.png'],
  [OBSTACLE_TEXTURES[4], 'guardrail.png'],
  [OBSTACLE_TEXTURES[5], 'stop-sign.png'],
  [OBSTACLE_TEXTURES[6], 'fallen-log.png'],
  [OBSTACLE_TEXTURES[7], 'crates.png'],
] as const;

export const ASSET_CATALOG: readonly AssetDefinition[] = [
  ...numberedAssets(PLAYER_TEXTURES, '/assets/sprites/characters', 'runner'),
  ...numberedAssets(TORNADO_TEXTURES, '/assets/sprites/tornado', 'frame'),
  ...debrisAssets.map(([key, filename]) =>
    imageAsset(key, `/assets/sprites/debris/${filename}`)
  ),
  ...obstacleAssets.map(([key, filename]) =>
    imageAsset(key, `/assets/sprites/obstacles/${filename}`)
  ),
  imageAsset('storm-sky', '/assets/backgrounds/storm-sky.png'),
  imageAsset('storm-field', '/assets/backgrounds/storm-field.png'),
  imageAsset('tree-line', '/assets/backgrounds/tree-line.png'),
  imageAsset(
    'rural-structures',
    '/assets/sprites/structures/rural-structures.png'
  ),
  imageAsset('roadside-props', '/assets/backgrounds/roadside-props.png'),
  imageAsset('tornado', '/assets/tornado.png'),
];

export const loadAssetCatalog = (
  scene: Scene,
  assets: readonly AssetDefinition[] = ASSET_CATALOG
): void => {
  for (const asset of assets) {
    if (scene.textures.exists(asset.key)) continue;

    if (asset.kind === 'image') {
      scene.load.image(asset.key, asset.src);
      continue;
    }

    scene.load.spritesheet(asset.key, asset.src, {
      frameWidth: asset.frameWidth,
      frameHeight: asset.frameHeight,
      margin: asset.margin ?? 0,
      spacing: asset.spacing ?? 0,
    });
  }
};

export const createSpriteSheetAnimations = (
  scene: Scene,
  assets: readonly AssetDefinition[] = ASSET_CATALOG
): void => {
  for (const asset of assets) {
    if (asset.kind !== 'spritesheet') continue;

    for (const animation of asset.animations ?? []) {
      if (scene.anims.exists(animation.key)) continue;

      scene.anims.create({
        key: animation.key,
        frames: scene.anims.generateFrameNumbers(asset.key, {
          start: animation.startFrame,
          end: animation.endFrame,
        }),
        frameRate: animation.frameRate,
        repeat: animation.repeat ?? -1,
      });
    }
  }
};
