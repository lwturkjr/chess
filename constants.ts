import {SpriteConfig} from './utils/helper';

/**
 * Configuration for Square One: Chess Craft.
 * All tunable values, grid timings, scoring rules, and asset aspect ratios live here.
 */
export const CONFIG = {
  // Core Game Metadata
  title: {
    value: 'Square One: Chess Craft',
    type: 'string',
    label: 'Game Title',
    group: 'GAME',
  },
  playerSprite: {
    value: undefined as SpriteConfig | undefined,
    type: 'sprite',
    label: 'Player Sprite',
    group: 'Visuals',
  },
  baseCanvasWidth: {
    value: 1376,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'GAME',
  },
  baseCanvasHeight: {
    value: 768,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'GAME',
  },

  // System Constants
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'SYSTEM',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'SYSTEM',
  },
  maxSubSteps: {
    value: 5,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'SYSTEM',
  },

  // Thematic Palette & Typography
  backgroundColor: {
    value: '#6E7A82',
    type: 'color',
    label: 'Background Color',
    group: 'THEME',
  },
  primaryColor: {
    value: '#2E7D73',
    type: 'color',
    label: 'Primary Color',
    group: 'THEME',
  },
  fontFamily: {
    value: '"Space Grotesk", system-ui, sans-serif',
    type: 'string',
    label: 'Font Family',
    group: 'THEME',
  },

  // Grid & Animation Parameters
  slideDurationMs: {
    value: 165,
    type: 'number',
    label: 'Piece Glide Speed (ms)',
    group: 'Grid',
  },
  knightArcDurationMs: {
    value: 215,
    type: 'number',
    label: 'Knight Leap Duration (ms)',
    group: 'Grid',
  },
  knightArcHeightRatio: {
    value: 0.42,
    type: 'number',
    label: 'Knight Arc Height',
    group: 'Grid',
  },
  boardSizePx: {
    value: 656,
    type: 'number',
    label: 'Board Size (px)',
    group: 'Grid',
  },
  boardOffsetX: {
    value: 360,
    type: 'number',
    label: 'Board X Origin',
    group: 'Grid',
  },
  boardOffsetY: {
    value: 56,
    type: 'number',
    label: 'Board Y Origin',
    group: 'Grid',
  },
  showCoordinates: {
    value: true,
    type: 'boolean',
    label: 'Show Rank & File Labels',
    group: 'Grid',
  },
  showThreatOverlay: {
    value: true,
    type: 'boolean',
    label: 'Show King Danger Zones',
    group: 'Grid',
  },

  // Rules & Scoring
  scorePerCapture: {
    value: 100,
    type: 'number',
    label: 'Points Per Capture',
    group: 'Rules',
  },
  scoreLevelClear: {
    value: 250,
    type: 'number',
    label: 'Sub-Level Clear Bonus',
    group: 'Rules',
  },
  scoreParBonus: {
    value: 300,
    type: 'number',
    label: 'Par Mastery Bonus',
    group: 'Rules',
  },
  extraMovesAllowance: {
    value: 3,
    type: 'number',
    label: 'Extra Moves Over Par',
    group: 'Rules',
  },
  assistExtraMoves: {
    value: 2,
    type: 'number',
    label: 'Assist Bonus Moves',
    group: 'Rules',
  },

  // Controls (Touch Ergonomics)
  touchSnapMarginRatio: {
    value: 0.24,
    type: 'number',
    label: 'Touch Drop Forgiveness',
    group: 'CONTROLS',
  },
  desktopSnapMarginRatio: {
    value: 0.08,
    type: 'number',
    label: 'Pointer Drop Tolerance',
    group: 'CONTROLS',
  },
  dragLiftPx: {
    value: 14,
    type: 'number',
    label: 'Piece Lift Offset (px)',
    group: 'CONTROLS',
  },

  // Audio Levels
  defaultMusicVolume: {
    value: 0.45,
    type: 'number',
    label: 'Default Music Volume',
    group: 'AUDIO',
  },
  defaultSfxVolume: {
    value: 0.65,
    type: 'number',
    label: 'Default SFX Volume',
    group: 'AUDIO',
  },

  // Asset Dimensions & Aspect Ratios (derived strictly from read_assets_metadata)
  assetStudioBgAspectRatio: {
    value: 1376 / 768,
    type: 'number',
    label: 'Studio Backdrop Aspect Ratio',
    group: 'ASSETS',
  },
  assetStudioBgWidth: {
    value: 1376,
    type: 'number',
    label: 'Studio Backdrop Width',
    group: 'ASSETS',
  },
  assetStudioBgHeight: {
    value: 768,
    type: 'number',
    label: 'Studio Backdrop Height',
    group: 'ASSETS',
  },
  assetBoardBlockerAspectRatio: {
    value: 1.394,
    type: 'number',
    label: 'Slate Blocker Aspect Ratio',
    group: 'ASSETS',
  },
  assetBoardBlockerWidth: {
    value: 772,
    type: 'number',
    label: 'Slate Blocker Width',
    group: 'ASSETS',
  },
  assetBoardBlockerHeight: {
    value: 554,
    type: 'number',
    label: 'Slate Blocker Height',
    group: 'ASSETS',
  },
  assetGoalMarkerAspectRatio: {
    value: 1.41,
    type: 'number',
    label: 'Goal Ring Aspect Ratio',
    group: 'ASSETS',
  },
  assetSpriteFrameWidth: {
    value: 512,
    type: 'number',
    label: 'Sprite Frame Width',
    group: 'ASSETS',
  },
  assetSpriteFrameHeight: {
    value: 512,
    type: 'number',
    label: 'Sprite Frame Height',
    group: 'ASSETS',
  },
  assetSpriteTotalFrames: {
    value: 16,
    type: 'number',
    label: 'Sprite Total Frames',
    group: 'ASSETS',
  },
  spriteMaxDimDesktop: {
    value: 384,
    type: 'number',
    label: 'Baked Piece Max Size (Desktop)',
    group: 'ASSETS',
  },
  spriteMaxDimMobile: {
    value: 256,
    type: 'number',
    label: 'Baked Piece Max Size (Mobile)',
    group: 'ASSETS',
  },
  blockerMaxWidthDesktop: {
    value: 384,
    type: 'number',
    label: 'Baked Blocker Max Width (Desktop)',
    group: 'ASSETS',
  },
  blockerMaxWidthMobile: {
    value: 256,
    type: 'number',
    label: 'Baked Blocker Max Width (Mobile)',
    group: 'ASSETS',
  },
  goalMarkerMaxWidth: {
    value: 384,
    type: 'number',
    label: 'Baked Goal Marker Max Width (Desktop)',
    group: 'ASSETS',
  },
  goalMarkerMaxWidthMobile: {
    value: 256,
    type: 'number',
    label: 'Baked Goal Marker Max Width (Mobile)',
    group: 'ASSETS',
  },
  bgMaxWidthDesktop: {
    value: 2048,
    type: 'number',
    label: 'Baked Backdrop Max Width (Desktop)',
    group: 'ASSETS',
  },
  bgMaxWidthMobile: {
    value: 1440,
    type: 'number',
    label: 'Baked Backdrop Max Width (Mobile)',
    group: 'ASSETS',
  },
};

// Merge customized config values if present (injected by Playground)
const {playgroundConfig} = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], {value});
    }
  }
}

export type ConfigKey = keyof typeof CONFIG;

export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

export const PRESETS = {};

export type BoardPaletteId = 'sage' | 'tournament' | 'wood' | 'blue';
export type BoardThemeId = BoardPaletteId;

export function isValidBoardPalette(value: unknown): value is BoardPaletteId {
  return (
    value === 'sage' ||
    value === 'tournament' ||
    value === 'wood' ||
    value === 'blue'
  );
}

export interface BoardPalette {
  id: BoardPaletteId;
  name: string;
  subtitle: string;
  backdropFallback: string;
  backdropTint: string;
  frameOuter: string;
  frameInner: string;
  frameBorder: string;
  lightSquare: string;
  darkSquare: string;
  coordColor: string;
  legalDot: string;
  legalDotRing: string;
  captureRing: string;
  captureFill: string;
  selectedTile: string;
  lastMoveTile: string;
  cursorStroke: string;
  hintStroke: string;
  hintFill: string;
  enPassantAccent: string;
  threatFill: string;
  threatStripe: string;
  cardBg: string;
  cardBorder: string;
  textPrimary: string;
  textSecondary: string;
  accentTeal: string;
  accentGold: string;
}

export const BOARD_PALETTES: Record<BoardPaletteId, BoardPalette> = {
  sage: {
    id: 'sage',
    name: 'Sage Slate',
    subtitle: 'Warm cream & muted sage',
    backdropFallback: '#6E7A82',
    backdropTint: 'rgba(20, 26, 30, 0.08)',
    frameOuter: '#273138',
    frameInner: '#36434B',
    frameBorder: '#C9C4B6',
    lightSquare: '#F1EEE6',
    darkSquare: '#7C938D',
    coordColor: '#CBD4D6',
    legalDot: 'rgba(28, 108, 100, 0.84)',
    legalDotRing: 'rgba(248, 246, 240, 0.92)',
    captureRing: '#D45A47',
    captureFill: 'rgba(212, 90, 71, 0.24)',
    selectedTile: 'rgba(46, 125, 115, 0.30)',
    lastMoveTile: 'rgba(218, 178, 66, 0.28)',
    cursorStroke: '#2E7D73',
    hintStroke: '#D8A23A',
    hintFill: 'rgba(216, 162, 58, 0.28)',
    enPassantAccent: '#D89A34',
    threatFill: 'rgba(212, 90, 71, 0.25)',
    threatStripe: 'rgba(205, 76, 56, 0.48)',
    cardBg: 'rgba(30, 38, 44, 0.90)',
    cardBorder: 'rgba(209, 204, 192, 0.28)',
    textPrimary: '#F5F2EB',
    textSecondary: '#B9C4C8',
    accentTeal: '#4AB3A6',
    accentGold: '#E6B85C',
  },
  tournament: {
    id: 'tournament',
    name: 'Tournament Green',
    subtitle: 'Soft ivory & classic green',
    backdropFallback: '#303A31',
    backdropTint: 'rgba(24, 38, 26, 0.34)',
    frameOuter: '#222C23',
    frameInner: '#303F31',
    frameBorder: '#C4CFAF',
    lightSquare: '#EEEED2',
    darkSquare: '#769656',
    coordColor: '#D6DFC8',
    legalDot: 'rgba(28, 48, 22, 0.68)',
    legalDotRing: 'rgba(255, 255, 242, 0.88)',
    captureRing: '#D64836',
    captureFill: 'rgba(214, 72, 54, 0.26)',
    selectedTile: 'rgba(186, 202, 43, 0.42)',
    lastMoveTile: 'rgba(242, 232, 92, 0.38)',
    cursorStroke: '#2F6F4E',
    hintStroke: '#E89B1E',
    hintFill: 'rgba(232, 155, 30, 0.30)',
    enPassantAccent: '#E39A22',
    threatFill: 'rgba(214, 65, 48, 0.28)',
    threatStripe: 'rgba(196, 48, 34, 0.54)',
    cardBg: 'rgba(26, 35, 28, 0.92)',
    cardBorder: 'rgba(196, 207, 175, 0.30)',
    textPrimary: '#F5F4EC',
    textSecondary: '#BCC9B9',
    accentTeal: '#6BC48D',
    accentGold: '#E8BC5C',
  },
  wood: {
    id: 'wood',
    name: 'Warm Walnut',
    subtitle: 'Light maple & warm walnut',
    backdropFallback: '#382E28',
    backdropTint: 'rgba(44, 30, 20, 0.36)',
    frameOuter: '#2E2219',
    frameInner: '#413023',
    frameBorder: '#D4B68F',
    lightSquare: '#F0D9B5',
    darkSquare: '#B58863',
    coordColor: '#E5CFAF',
    legalDot: 'rgba(34, 106, 98, 0.88)',
    legalDotRing: 'rgba(255, 248, 236, 0.92)',
    captureRing: '#C93B2B',
    captureFill: 'rgba(201, 59, 43, 0.26)',
    selectedTile: 'rgba(42, 136, 124, 0.32)',
    lastMoveTile: 'rgba(220, 178, 48, 0.34)',
    cursorStroke: '#2A887C',
    hintStroke: '#2A9486',
    hintFill: 'rgba(42, 148, 134, 0.28)',
    enPassantAccent: '#2A8E80',
    threatFill: 'rgba(198, 46, 36, 0.28)',
    threatStripe: 'rgba(180, 34, 24, 0.54)',
    cardBg: 'rgba(36, 28, 23, 0.92)',
    cardBorder: 'rgba(212, 182, 143, 0.32)',
    textPrimary: '#F7F0E4',
    textSecondary: '#CEBFA9',
    accentTeal: '#52BFAE',
    accentGold: '#E8B85A',
  },
  blue: {
    id: 'blue',
    name: 'Slate Blue',
    subtitle: 'Ice white & calm steel-blue',
    backdropFallback: '#2A3542',
    backdropTint: 'rgba(20, 32, 46, 0.34)',
    frameOuter: '#1F2A36',
    frameInner: '#2D3C4E',
    frameBorder: '#B9CBE0',
    lightSquare: '#EBF0F5',
    darkSquare: '#7D99B5',
    coordColor: '#CBD8E8',
    legalDot: 'rgba(26, 86, 130, 0.86)',
    legalDotRing: 'rgba(246, 250, 254, 0.92)',
    captureRing: '#D9514C',
    captureFill: 'rgba(217, 81, 76, 0.25)',
    selectedTile: 'rgba(56, 142, 194, 0.32)',
    lastMoveTile: 'rgba(232, 188, 68, 0.30)',
    cursorStroke: '#388EC2',
    hintStroke: '#E0A128',
    hintFill: 'rgba(224, 161, 40, 0.28)',
    enPassantAccent: '#E09A26',
    threatFill: 'rgba(217, 72, 62, 0.27)',
    threatStripe: 'rgba(204, 56, 46, 0.52)',
    cardBg: 'rgba(25, 34, 44, 0.92)',
    cardBorder: 'rgba(185, 203, 224, 0.30)',
    textPrimary: '#F2F6FA',
    textSecondary: '#B5C5D6',
    accentTeal: '#5FB4E0',
    accentGold: '#E8BE5E',
  },
};

export const BOARD_PALETTE_LIST: BoardPalette[] = [
  BOARD_PALETTES.sage,
  BOARD_PALETTES.tournament,
  BOARD_PALETTES.wood,
  BOARD_PALETTES.blue,
];

export type BackdropId =
  | 'warm_studio'
  | 'sage_linen'
  | 'walnut_study'
  | 'midnight_slate';

export function isValidBackdropId(value: unknown): value is BackdropId {
  return (
    value === 'warm_studio' ||
    value === 'sage_linen' ||
    value === 'walnut_study' ||
    value === 'midnight_slate'
  );
}

export interface BackdropTheme {
  id: BackdropId;
  name: string;
  subtitle: string;
  /** Solid outer base color matching canvas & viewport */
  outerBg: string;
  /** Layered CSS background for viewport & Chapter Map (no extra PNG downloads) */
  cssBackground: string;
  /** Optional subtle woven/grain CSS overlay pattern */
  cssOverlayPattern?: string;
  /** Modal/hub dim overlay tint so cards remain crisp and legible */
  hubDimColor: string;
  /** Canvas gradient center color (used for non-image backdrops) */
  canvasCenter: string;
  /** Canvas gradient mid color */
  canvasMid: string;
  /** Canvas gradient edge color */
  canvasEdge: string;
  /** Subtle ambient vignette alpha along outer perimeter */
  vignetteColor: string;
  /** Optional subtle line texture tint on canvas */
  textureTint: string;
  /** Whether to draw the baked studio_backdrop_bg image underneath */
  usesBakedImage: boolean;
  /** Preview swatch CSS gradient for compact UI tiles */
  swatchCss: string;
}

export const BACKDROP_THEMES: Record<BackdropId, BackdropTheme> = {
  warm_studio: {
    id: 'warm_studio',
    name: 'Warm Studio',
    subtitle: 'Original matte slate studio',
    outerBg: '#242B30',
    cssBackground:
      'radial-gradient(ellipse at 50% 35%, #3B464E 0%, #2B343A 55%, #1E252A 100%)',
    hubDimColor: 'rgba(26, 34, 39, 0.88)',
    canvasCenter: '#7E8A91',
    canvasMid: '#5E6B73',
    canvasEdge: '#39434A',
    vignetteColor: 'rgba(15, 20, 24, 0.28)',
    textureTint: 'rgba(255, 255, 255, 0.0)',
    usesBakedImage: true,
    swatchCss:
      'radial-gradient(circle at 50% 38%, #8A949A 0%, #5B6770 52%, #2B343A 100%)',
  },
  sage_linen: {
    id: 'sage_linen',
    name: 'Sage Linen',
    subtitle: 'Calm woven sage matte',
    outerBg: '#202D2A',
    cssBackground:
      'radial-gradient(ellipse at 50% 30%, #4E6860 0%, #2F433E 52%, #1C2725 100%)',
    cssOverlayPattern:
      'repeating-linear-gradient(0deg, rgba(240,247,242,0.03) 0px, rgba(240,247,242,0.03) 1px, transparent 1px, transparent 7px), repeating-linear-gradient(90deg, rgba(20,32,28,0.04) 0px, rgba(20,32,28,0.04) 1px, transparent 1px, transparent 7px)',
    hubDimColor: 'rgba(24, 37, 34, 0.78)',
    canvasCenter: '#688279',
    canvasMid: '#486059',
    canvasEdge: '#273632',
    vignetteColor: 'rgba(12, 22, 19, 0.34)',
    textureTint: 'rgba(235, 245, 240, 0.045)',
    usesBakedImage: false,
    swatchCss:
      'radial-gradient(circle at 50% 35%, #7C998F 0%, #4B665D 55%, #23332F 100%)',
  },
  walnut_study: {
    id: 'walnut_study',
    name: 'Walnut Study',
    subtitle: 'Rich muted espresso warmth',
    outerBg: '#281F1A',
    cssBackground:
      'radial-gradient(ellipse at 50% 32%, #5D4738 0%, #3A2B22 54%, #211813 100%)',
    cssOverlayPattern:
      'repeating-linear-gradient(0deg, rgba(244,216,184,0.028) 0px, rgba(244,216,184,0.028) 1px, transparent 1px, transparent 9px)',
    hubDimColor: 'rgba(34, 24, 19, 0.78)',
    canvasCenter: '#715644',
    canvasMid: '#4E392D',
    canvasEdge: '#2B1F18',
    vignetteColor: 'rgba(18, 11, 8, 0.40)',
    textureTint: 'rgba(245, 214, 178, 0.04)',
    usesBakedImage: false,
    swatchCss:
      'radial-gradient(circle at 50% 36%, #886750 0%, #553E30 55%, #261B15 100%)',
  },
  midnight_slate: {
    id: 'midnight_slate',
    name: 'Midnight Slate',
    subtitle: 'Deep evening slate-blue',
    outerBg: '#161D28',
    cssBackground:
      'radial-gradient(ellipse at 50% 28%, #2E4159 0%, #1C2738 54%, #101620 100%)',
    cssOverlayPattern:
      'radial-gradient(circle at 20% 22%, rgba(130,174,224,0.07) 0%, transparent 45%), radial-gradient(circle at 82% 74%, rgba(92,138,196,0.06) 0%, transparent 42%)',
    hubDimColor: 'rgba(16, 22, 32, 0.78)',
    canvasCenter: '#3B516D',
    canvasMid: '#243448',
    canvasEdge: '#131B26',
    vignetteColor: 'rgba(8, 12, 20, 0.44)',
    textureTint: 'rgba(178, 208, 245, 0.038)',
    usesBakedImage: false,
    swatchCss:
      'radial-gradient(circle at 50% 34%, #4D6A8E 0%, #273950 56%, #111824 100%)',
  },
};

export const BACKDROP_THEME_LIST: BackdropTheme[] = [
  BACKDROP_THEMES.warm_studio,
  BACKDROP_THEMES.sage_linen,
  BACKDROP_THEMES.walnut_study,
  BACKDROP_THEMES.midnight_slate,
];

export const THEME = BOARD_PALETTES;

export const STORAGE_KEY = 'square_one_chess_craft_progress_v1';
