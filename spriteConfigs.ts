import {SpriteActionConfig, SpriteRenderer} from './SpriteRenderer';

/**
 * Core active assets loaded on startup.
 * Unused legacy forge assets, composite 8192x1792 sheets, unused *_attack/*_other
 * strips, piece PNG sprite sheets, and goal_square_marker_other are excluded.
 */
export const CORE_ASSETS_MANIFEST: Record<string, string> = {
  // Backdrop (capped <= 2048px desktop / <= 1440px mobile; natural 1376x768 is never upscaled)
  studio_backdrop_bg: 'assets/images/studio_backdrop_bg.png',

  // Static Blocker (downscaled to <= 384px desktop / <= 256px mobile)
  board_blocker: 'assets/images/board_blocker.png',

  // Animated Goal Marker (8 evenly spaced frames desktop / 6 mobile, <= 384px / <= 256px)
  goal_square_marker_idle: 'assets/images/goal_square_marker_idle.png',
};

export const ASSETS_MANIFEST: Record<string, string> = {
  ...CORE_ASSETS_MANIFEST,
};

export const MUSIC_URLS = {
  studio: 'assets/audio/bgm_chess_focus.mp3',
} as const;

export const GOAL_SPRITE_CONFIGS: Record<
  'studio',
  Record<string, SpriteActionConfig>
> = {
  studio: {
    idle: {
      imageUrl: 'assets/images/goal_square_marker_idle.png',
      totalFrames: 16,
      frameWidth: 512,
      frameHeight: 512,
      fps: 8,
      loop: true,
      contentBox: {x: 42, y: 164, width: 430, height: 305},
      anchor: 'center',
    },
  },
};

export interface SpriteRegistry {
  goals: Record<'studio', SpriteRenderer>;
}

export function createSpriteRegistry(): SpriteRegistry {
  return {
    goals: {
      studio: new SpriteRenderer(GOAL_SPRITE_CONFIGS.studio),
    },
  };
}
