import {TOTAL_LEVELS} from './chessLevels';
import {isValidPieceSet, PieceSetId} from './chessPieceSets';
import {BackdropId, BoardPaletteId} from './constants';

export const CHAPTER_12_REQUIRED_STARS = 80;
export const ADVANCED_ENDGAMES_REQUIRED_STARS = 95;
export const BEGINNER_BOTS_REQUIRED_STARS = 135;
export const MAX_CAMPAIGN_STARS = TOTAL_LEVELS * 3; // Dynamically derived (102 sub-levels = 306★)

export type RewardCategory = 'piece' | 'board' | 'backdrop' | 'chapter' | 'mode';

export type BonusModeId =
  | 'advanced_endgames'
  | 'advanced_checkmates'
  | 'beginner_bots'
  | 'endless_puzzles';

export interface StarRewardItem {
  id: string;
  category: RewardCategory;
  targetId: string;
  name: string;
  shortDesc: string;
  requiredStars: number;
  comingSoon?: boolean;
}

export interface BonusModeRoadmapTopic {
  title: string;
  description: string;
}

export interface BonusModeRoadmapSection {
  title: string;
  wingNum?: 1 | 2 | 3;
  isLive?: boolean;
  statusLabel?: string;
  topics: BonusModeRoadmapTopic[];
}

export interface BonusModePlaceholder {
  id: BonusModeId;
  rewardId: string;
  name: string;
  shortTeaser: string;
  description: string;
  requiredStars: number;
  accent: string;
  bgTint: string;
  borderTint: string;
  isPlayable?: boolean;
  chapterId?: number;
  playableDrillsCount?: number;
  playableBotsCount?: number;
  highlights: string[];
  roadmapSections?: BonusModeRoadmapSection[];
}

export const PIECE_SET_COSTS: Record<PieceSetId, number> = {
  flat: 0,
  staunton: 12,
  diagram: 28,
};

export const BOARD_PALETTE_COSTS: Record<BoardPaletteId, number> = {
  sage: 0,
  tournament: 18,
  wood: 36,
  blue: 60,
};

export const BACKDROP_COSTS: Record<BackdropId, number> = {
  warm_studio: 0,
  sage_linen: 24,
  walnut_study: 45,
  midnight_slate: 72,
};

export const BONUS_MODE_PLACEHOLDERS: BonusModePlaceholder[] = [
  {
    id: 'advanced_endgames',
    rewardId: 'mode:advanced_endgames',
    name: 'Advanced Endgames',
    shortTeaser: 'Endgame Mastery · Bonus Vault',
    description:
      'Endgame Mastery · Bonus Vault — sharpen tournament technique across 3 wings, starting with 2 iconic live Theoretical Rook Endgame drills (Lucena Bridge & Philidor Draw).',
    requiredStars: ADVANCED_ENDGAMES_REQUIRED_STARS,
    accent: '#57B894',
    bgTint: 'rgba(87, 184, 148, 0.14)',
    borderTint: 'rgba(87, 184, 148, 0.42)',
    isPlayable: true,
    chapterId: 13,
    playableDrillsCount: 2,
    highlights: [
      'LIVE: Lucena Position & Philidor Position',
      'Coming Soon: Tournament Technique (Triangulation, Shouldering & Zugzwang)',
      'Coming Soon: Fortresses & Master Motifs',
    ],
    roadmapSections: [
      {
        title: 'Wing 1 · Theoretical Rook Endgames',
        wingNum: 1,
        isLive: true,
        statusLabel: 'PLAYABLE · 2 Drills',
        topics: [
          {
            title: 'Lucena Position ("Building the Bridge")',
            description:
              'Kick the enemy King off the pawn’s file, lift your Rook to the 4th rank, and build a shield against checks to promote.',
          },
          {
            title: 'Philidor Position (The 3rd-Rank Draw)',
            description:
              'Black’s defensive mirror: hold the 6th/3rd rank, then swing behind the pawn the instant it advances to rain back-rank checks.',
          },
        ],
      },
      {
        title: 'Wing 2 · Tournament Technique',
        wingNum: 2,
        isLive: false,
        statusLabel: 'Coming Soon',
        topics: [
          {
            title: 'Triangulation',
            description:
              'Walk a 3-square King triangle to return to the same square with the opponent to move, forcing zugzwang.',
          },
          {
            title: 'Shouldering',
            description:
              'Physically block the enemy King’s shortest path back to stop your passed pawn.',
          },
          {
            title: 'Distant Opposition & Zugzwang',
            description:
              'Hold odd-square distances across files and ranks to force the opposing King to yield critical entry squares.',
          },
          {
            title: 'Outside Passed Pawn Races',
            description:
              'Calculate tight pawn races and decoy timing to promote first or win the decisive wing.',
          },
        ],
      },
      {
        title: 'Wing 3 · Fortresses & Master Motifs',
        wingNum: 3,
        isLive: false,
        statusLabel: 'Coming Soon',
        topics: [
          {
            title: 'Wrong-Color Bishop Fortress',
            description:
              'Build an unbreakable corner shelter when the opposing Bishop cannot control the promotion square.',
          },
          {
            title: 'Opposite-Colored Bishops Blockade',
            description:
              'Hold a draw down multiple pawns by building a color-complex fortress the enemy Bishop can never touch.',
          },
          {
            title: 'Connected Pawns on the 6th vs. Rook',
            description:
              'Prove how two connected passed pawns on the 6th rank overpower a lone defending Rook.',
          },
          {
            title: 'Queen vs. Pawn on the 7th',
            description:
              'Close the winning staircase against a center pawn, or spot stalemate saves with a flank pawn.',
          },
        ],
      },
    ],
  },
  {
    id: 'advanced_checkmates',
    rewardId: 'mode:advanced_checkmates',
    name: 'Advanced Checkmates',
    shortTeaser: 'Smothered, Arabian, Boden’s & B+N mates',
    description:
      "Master smothered mates, Anastasia's, Arabian & Boden's mates, Bishop + Knight checkmate, and multi-move mating nets.",
    requiredStars: 110,
    accent: '#E27B63',
    bgTint: 'rgba(226, 123, 99, 0.14)',
    borderTint: 'rgba(226, 123, 99, 0.42)',
    highlights: [
      'Smothered & Anastasia’s mating nets',
      'Arabian & Boden’s mate geometries',
      'Guided Bishop + Knight checkmate',
    ],
  },
  {
    id: 'beginner_bots',
    rewardId: 'mode:beginner_bots',
    name: 'Bots',
    shortTeaser: 'Beginner, Advanced & Unorthodox · 450–1950',
    description:
      'Play full rule-accurate 8×8 chess matches against 8 tiered AI opponents across Beginner (Curious Novice 450, Tactical Learner 850, Club Challenger 1200), Advanced (Tournament Tactician 1650 + Club Regulars: Tony 1950, Diego 1950, Richard 1950), and Unorthodox (Lloyd 1500).',
    requiredStars: BEGINNER_BOTS_REQUIRED_STARS,
    accent: '#6E9CE8',
    bgTint: 'rgba(110, 156, 232, 0.14)',
    borderTint: 'rgba(110, 156, 232, 0.42)',
    isPlayable: true,
    playableBotsCount: 8,
    highlights: [
      'Beginner (3): Curious Novice (450), Tactical Learner (850), Club Challenger (1200)',
      'Advanced (4): Tournament Tactician (1650) + Club Regulars (Tony, Diego & Richard · 1950)',
      'Unorthodox (1): Lloyd (1500) — Bird, Classical Dutch & Marshall Scandinavian',
      'Full rules: castling, en passant, promotions, draw offers, PGN export & W·D·L',
    ],
  },
  {
    id: 'endless_puzzles',
    rewardId: 'mode:endless_puzzles',
    name: 'Endless Puzzle Mode',
    shortTeaser: 'Relaxed streak of mixed tactical drills',
    description:
      'Tackle a relaxed endless streak of mixed tactics, mates, and endgame drills with rising difficulty and personal-best tracking.',
    requiredStars: 160,
    accent: '#D8A84E',
    bgTint: 'rgba(216, 168, 78, 0.14)',
    borderTint: 'rgba(216, 168, 78, 0.42)',
    highlights: [
      'Rising difficulty with zero harsh timers',
      'Mixed tactics, mates & endgames',
      'Personal-best streak tracking',
    ],
  },
];

export const ALL_STAR_REWARDS: StarRewardItem[] = [
  // Piece Sets
  {
    id: 'piece:flat',
    category: 'piece',
    targetId: 'flat',
    name: 'Modern Flat',
    shortDesc: 'Starter solid vector silhouettes',
    requiredStars: PIECE_SET_COSTS.flat,
  },
  {
    id: 'piece:staunton',
    category: 'piece',
    targetId: 'staunton',
    name: 'Classic Staunton',
    shortDesc: 'Traditional tournament piece contours',
    requiredStars: PIECE_SET_COSTS.staunton,
  },
  {
    id: 'piece:diagram',
    category: 'piece',
    targetId: 'diagram',
    name: 'Study Diagram',
    shortDesc: 'Crisp print-book diagram pieces',
    requiredStars: PIECE_SET_COSTS.diagram,
  },

  // Board Palettes
  {
    id: 'board:sage',
    category: 'board',
    targetId: 'sage',
    name: 'Sage Slate',
    shortDesc: 'Starter cream & muted sage board',
    requiredStars: BOARD_PALETTE_COSTS.sage,
  },
  {
    id: 'board:tournament',
    category: 'board',
    targetId: 'tournament',
    name: 'Tournament Green',
    shortDesc: 'Soft ivory & classic green squares',
    requiredStars: BOARD_PALETTE_COSTS.tournament,
  },
  {
    id: 'board:wood',
    category: 'board',
    targetId: 'wood',
    name: 'Warm Walnut',
    shortDesc: 'Light maple & warm walnut squares',
    requiredStars: BOARD_PALETTE_COSTS.wood,
  },
  {
    id: 'board:blue',
    category: 'board',
    targetId: 'blue',
    name: 'Slate Blue',
    shortDesc: 'Ice white & calm steel-blue squares',
    requiredStars: BOARD_PALETTE_COSTS.blue,
  },

  // Studio Backdrops
  {
    id: 'backdrop:warm_studio',
    category: 'backdrop',
    targetId: 'warm_studio',
    name: 'Warm Studio',
    shortDesc: 'Starter matte slate backdrop',
    requiredStars: BACKDROP_COSTS.warm_studio,
  },
  {
    id: 'backdrop:sage_linen',
    category: 'backdrop',
    targetId: 'sage_linen',
    name: 'Sage Linen',
    shortDesc: 'Calm woven sage matte studio',
    requiredStars: BACKDROP_COSTS.sage_linen,
  },
  {
    id: 'backdrop:walnut_study',
    category: 'backdrop',
    targetId: 'walnut_study',
    name: 'Walnut Study',
    shortDesc: 'Rich muted espresso ambient vignette',
    requiredStars: BACKDROP_COSTS.walnut_study,
  },
  {
    id: 'backdrop:midnight_slate',
    category: 'backdrop',
    targetId: 'midnight_slate',
    name: 'Midnight Slate',
    shortDesc: 'Deep evening slate-blue ambient studio',
    requiredStars: BACKDROP_COSTS.midnight_slate,
  },

  // Star-Gated Bonus Vault Module (ID preserved for save compatibility)
  {
    id: 'chapter:12',
    category: 'chapter',
    targetId: '12',
    name: 'Opening Repertoire',
    shortDesc: 'Bonus Vault • 20 interactive opening drills',
    requiredStars: CHAPTER_12_REQUIRED_STARS,
  },

  // Bonus Modes (Advanced Endgames Wing 1 LIVE; remaining 3 Coming Soon)
  ...BONUS_MODE_PLACEHOLDERS.map((m) => ({
    id: m.rewardId,
    category: 'mode' as const,
    targetId: m.id,
    name: m.name,
    shortDesc: m.isPlayable
      ? m.playableBotsCount
        ? `PLAYABLE · ${m.playableBotsCount} Bots (Beginner, Advanced & Unorthodox · 450–1950)`
        : `PLAYABLE · ${m.playableDrillsCount ?? 2} Theoretical Rook Endgame Drills`
      : m.shortTeaser,
    requiredStars: m.requiredStars,
    comingSoon: !m.isPlayable,
  })),
];

export const UNLOCKABLE_STAR_REWARDS: StarRewardItem[] = ALL_STAR_REWARDS.filter(
  (r) => r.requiredStars > 0,
);

export function isRewardUnlocked(
  requiredStars: number,
  totalEarnedStars: number,
  unlockAll: boolean,
): boolean {
  return unlockAll || totalEarnedStars >= requiredStars;
}

export function isPieceSetUnlocked(
  pieceSetId: PieceSetId,
  totalEarnedStars: number,
  unlockAll: boolean,
): boolean {
  if (!isValidPieceSet(pieceSetId)) return false;
  return isRewardUnlocked(PIECE_SET_COSTS[pieceSetId], totalEarnedStars, unlockAll);
}

export function isBoardPaletteUnlocked(
  paletteId: BoardPaletteId,
  totalEarnedStars: number,
  unlockAll: boolean,
): boolean {
  return isRewardUnlocked(BOARD_PALETTE_COSTS[paletteId], totalEarnedStars, unlockAll);
}

export function isBackdropUnlocked(
  backdropId: BackdropId,
  totalEarnedStars: number,
  unlockAll: boolean,
): boolean {
  return isRewardUnlocked(BACKDROP_COSTS[backdropId], totalEarnedStars, unlockAll);
}

export function getEffectivePieceSet(
  saved: PieceSetId,
  totalEarnedStars: number,
  unlockAll: boolean,
): PieceSetId {
  if (!isValidPieceSet(saved)) return 'flat';
  return isPieceSetUnlocked(saved, totalEarnedStars, unlockAll) ? saved : 'flat';
}

export function getEffectiveBoardPalette(
  saved: BoardPaletteId,
  totalEarnedStars: number,
  unlockAll: boolean,
): BoardPaletteId {
  return isBoardPaletteUnlocked(saved, totalEarnedStars, unlockAll) ? saved : 'sage';
}

export function getEffectiveBackdropId(
  saved: BackdropId,
  totalEarnedStars: number,
  unlockAll: boolean,
): BackdropId {
  return isBackdropUnlocked(saved, totalEarnedStars, unlockAll)
    ? saved
    : 'warm_studio';
}

/** Returns all unlockable (>0★) reward IDs genuinely unlocked by real earned stars */
export function getEarnedRewardIds(totalEarnedStars: number): string[] {
  return UNLOCKABLE_STAR_REWARDS.filter(
    (r) => totalEarnedStars >= r.requiredStars,
  ).map((r) => r.id);
}

/** Returns rewards genuinely unlocked since the player last opened the Rewards view */
export function getUnseenUnlockedRewards(
  totalEarnedStars: number,
  seenRewardIds?: ReadonlyArray<string>,
): StarRewardItem[] {
  const seen = new Set(seenRewardIds ?? []);
  return UNLOCKABLE_STAR_REWARDS.filter(
    (r) => totalEarnedStars >= r.requiredStars && !seen.has(r.id),
  );
}

/** Returns rewards crossed specifically by transitioning from prevStars -> nextStars */
export function getNewlyCrossedRewards(
  prevTotalStars: number,
  nextTotalStars: number,
): StarRewardItem[] {
  if (nextTotalStars <= prevTotalStars) return [];
  return UNLOCKABLE_STAR_REWARDS.filter(
    (r) => prevTotalStars < r.requiredStars && nextTotalStars >= r.requiredStars,
  ).sort((a, b) => a.requiredStars - b.requiredStars);
}

/** Returns the very next reward milestone above the player's real earned stars */
export function getNextUnlockMilestone(
  totalEarnedStars: number,
): StarRewardItem | null {
  const sorted = [...UNLOCKABLE_STAR_REWARDS].sort(
    (a, b) => a.requiredStars - b.requiredStars,
  );
  return sorted.find((r) => totalEarnedStars < r.requiredStars) ?? null;
}

export function getRewardCategoryLabel(category: RewardCategory): string {
  switch (category) {
    case 'piece':
      return 'Piece Set';
    case 'board':
      return 'Board Palette';
    case 'backdrop':
      return 'Studio Backdrop';
    case 'chapter':
      return 'Bonus Vault';
    case 'mode':
      return 'Bonus Mode';
  }
}
