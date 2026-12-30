import {
  ADVANCED_ENDGAMES_CHAPTER_ID,
  ADVANCED_ENDGAMES_META,
  CHAPTERS,
  ChapterMeta,
  CLUB_READINESS_CHAPTER_ID,
  getLevelByNumber,
  LEVELS,
  OPENING_REPERTOIRE_CHAPTER_ID,
  OPENING_REPERTOIRE_CHAPTER_META,
  PuzzleLevel,
  TOTAL_LEVELS,
} from './chessLevels';
import {isValidPieceSet, PieceSetId} from './chessPieceSets';
import {
  BackdropId,
  BoardPaletteId,
  getConfig,
  isValidBackdropId,
} from './constants';
import {
  LEGACY_PROGRESS_SCHEMA_VERSION,
  loadSaveData,
  saveSaveData,
  SquareOneSaveData,
} from './saveManager';
import {
  ADVANCED_ENDGAMES_REQUIRED_STARS,
  CHAPTER_12_REQUIRED_STARS,
} from './starRewards';

export {
  ADVANCED_ENDGAMES_CHAPTER_ID,
  CLUB_READINESS_CHAPTER_ID,
  OPENING_REPERTOIRE_CHAPTER_ID,
};
export const REQUIRED_STARS_TO_UNLOCK = 2;
export const OPENING_PRINCIPLES_CHAPTER_ID = 7;
export const CHECKMATE_PATTERNS_CHAPTER_ID = 8;
export const BASIC_TACTICS_CHAPTER_ID = 9;
export const PRACTICAL_ENDGAMES_CHAPTER_ID = 10;
export const MIDDLEGAME_CHAPTER_ID = 11;
export const LAST_CHAPTER_ID = CLUB_READINESS_CHAPTER_ID;
export const CURRENT_PROGRESS_SCHEMA_VERSION = LEGACY_PROGRESS_SCHEMA_VERSION;

export interface LevelProgressRecord {
  stars: number;
  bestMoves: number;
  bestScore?: number;
}

export interface BotMatchRecord {
  wins: number;
  draws: number;
  losses: number;
}

export type BotId =
  | 'curious_novice'
  | 'tactical_learner'
  | 'club_challenger'
  | 'tournament_tactician'
  | 'strongest'
  | 'diego'
  | 'richard'
  | 'lloyd';

export interface BotStatsMap {
  curious_novice: BotMatchRecord;
  tactical_learner: BotMatchRecord;
  club_challenger: BotMatchRecord;
  tournament_tactician: BotMatchRecord;
  strongest: BotMatchRecord;
  diego: BotMatchRecord;
  richard: BotMatchRecord;
  lloyd: BotMatchRecord;
}

export const DEFAULT_BOT_STATS: BotStatsMap = {
  curious_novice: {wins: 0, draws: 0, losses: 0},
  tactical_learner: {wins: 0, draws: 0, losses: 0},
  club_challenger: {wins: 0, draws: 0, losses: 0},
  tournament_tactician: {wins: 0, draws: 0, losses: 0},
  strongest: {wins: 0, draws: 0, losses: 0},
  diego: {wins: 0, draws: 0, losses: 0},
  richard: {wins: 0, draws: 0, losses: 0},
  lloyd: {wins: 0, draws: 0, losses: 0},
};

export interface SavedProgress {
  schemaVersion?: number;
  completed: Record<number, LevelProgressRecord>;
  /** Per-variation completion tracking for multi-variation drills (e.g. '12-2': ['full_mate', 'rook_fork']) */
  completedVariations?: Record<string, string[]>;
  highestUnlocked: number;
  pieceSet: PieceSetId;
  boardPalette: BoardPaletteId;
  /** Selected Studio Backdrop theme (persisted alongside pieceSet & boardPalette) */
  backdropId: BackdropId;
  /** Reward IDs already viewed by the player inside the Rewards modal */
  seenRewardIds?: string[];
  /** Chess Field Guide glossary entry IDs already viewed by the player */
  seenGlossaryIds?: string[];
  /** Persisted W/D/L records for playable Beginner Bots */
  botStats?: BotStatsMap;
  /** Debug toggle: temporarily unlocks all chapters & sub-levels without altering saved stars/scores */
  unlockAll?: boolean;
  /** Persisted audio mute preferences (routed through saveManager.ts) */
  sfxMuted?: boolean;
  musicMuted?: boolean;
  audioMuted?: boolean;
  soundEnabled?: boolean;
  /** Persisted preference for Bot Match speech-bubble personality quips */
  botQuipsEnabled?: boolean;
}

export type ChapterStatus =
  | 'locked'
  | 'available'
  | 'in_progress'
  | 'completed'
  | 'mastered';

export interface ChapterProgressSummary {
  chapter: ChapterMeta;
  subLevels: PuzzleLevel[];
  clearedCount: number;
  totalSubLevels: number;
  allCleared: boolean;
  subStarsEarned: number;
  subStarsMax: number;
  /** 0 if not all sub-levels cleared; 1, 2, or 3 once all sub-levels are cleared */
  chapterStars: 0 | 1 | 2 | 3;
  /** Sum of best sub-level scores within this chapter */
  chapterScore: number;
  /** True if Chapter 1, previous chapter reached >= 2 stars, or debug unlockAll is active */
  isUnlocked: boolean;
  /** True only when this chapter is unlocked solely because debug unlockAll is active */
  unlockedByDebug: boolean;
  /** True if this chapter's rating satisfies the 2-star requirement to unlock the next node */
  unlocksNext: boolean;
  /** Sub-level stars still needed to reach a 2-star chapter rating (0 if already >= 2★) */
  starsNeededForTwoStar: number;
  status: ChapterStatus;
}

export const OPENING_PRINCIPLES_META = {
  id: OPENING_PRINCIPLES_CHAPTER_ID,
  name: 'Opening Principles',
  subtitle: 'Center Control, Development & King Safety',
  accent: '#D8A23A',
  badge: 'Coming Soon',
  topics: [
    {
      title: 'Center Control',
      description:
        'Claim d4, e4, d5, and e5 early to maximize piece mobility and tactical reach.',
    },
    {
      title: 'Piece Development',
      description:
        'Activate Knights and Bishops swiftly toward active squares without moving the same piece twice.',
    },
    {
      title: 'King Safety',
      description:
        'Connect your Rooks and castle cleanly before opening central files.',
    },
  ],
} as const;

export const OPENING_REPERTOIRE_META = {
  id: OPENING_REPERTOIRE_CHAPTER_ID,
  name: 'The Opening Repertoire',
  shortName: 'Opening Repertoire',
  subtitle: 'Traps, White Repertoire & Black Repertoire (20 Drills)',
  accent: '#E09B4A',
  badge: '20 Drills',
  description:
    'Master 20 verified interactive opening drills across three wings: Beginner Traps & Attacks, your White Repertoire, and your flipped-board Black Repertoire.',
  topics: [
    {
      title: 'Wing 1 · Beginner Traps & Attacks',
      description:
        "Scholar's Mate (2 variations), Fried Liver Attack (2 variations), Traxler Counterattack, and Englund Gambit Trap.",
    },
    {
      title: 'Wing 2 · White Repertoire',
      description:
        'Italian, Spanish, Traditional & Jobava London, Colle, English, Bird, and Tayler Opening (4 variations).',
    },
    {
      title: 'Wing 3 · Black Repertoire',
      description:
        'Italian, French, Caro-Kann, Scandinavian Traditional & Modern (5 variations), QGD, Nimzo-Indian, and Classical Dutch Defense.',
    },
  ],
} as const;

export const DEFAULT_PROGRESS: SavedProgress = {
  schemaVersion: CURRENT_PROGRESS_SCHEMA_VERSION,
  completed: {},
  completedVariations: {},
  highestUnlocked: 1,
  pieceSet: 'flat',
  boardPalette: 'sage',
  backdropId: 'warm_studio',
  seenRewardIds: [],
  seenGlossaryIds: [],
  botStats: {
    curious_novice: {wins: 0, draws: 0, losses: 0},
    tactical_learner: {wins: 0, draws: 0, losses: 0},
    club_challenger: {wins: 0, draws: 0, losses: 0},
    tournament_tactician: {wins: 0, draws: 0, losses: 0},
    strongest: {wins: 0, draws: 0, losses: 0},
    diego: {wins: 0, draws: 0, losses: 0},
    richard: {wins: 0, draws: 0, losses: 0},
    lloyd: {wins: 0, draws: 0, losses: 0},
  },
  unlockAll: false,
  sfxMuted: false,
  musicMuted: false,
  audioMuted: false,
  soundEnabled: true,
  botQuipsEnabled: true,
};

function sanitizeBotRecord(raw: unknown): BotMatchRecord {
  if (!raw || typeof raw !== 'object') {
    return {wins: 0, draws: 0, losses: 0};
  }
  const obj = raw as Partial<BotMatchRecord>;
  const safeCount = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
  return {
    wins: safeCount(obj.wins),
    draws: safeCount(obj.draws),
    losses: safeCount(obj.losses),
  };
}

export function getBotStats(
  progress: SavedProgress,
  botId: BotId = 'curious_novice',
): BotMatchRecord {
  return sanitizeBotRecord(progress.botStats?.[botId]);
}

export function getAllBotStats(progress: SavedProgress): BotStatsMap {
  return {
    curious_novice: sanitizeBotRecord(progress.botStats?.curious_novice),
    tactical_learner: sanitizeBotRecord(progress.botStats?.tactical_learner),
    club_challenger: sanitizeBotRecord(progress.botStats?.club_challenger),
    tournament_tactician: sanitizeBotRecord(
      progress.botStats?.tournament_tactician,
    ),
    strongest: sanitizeBotRecord(progress.botStats?.strongest),
    diego: sanitizeBotRecord(progress.botStats?.diego),
    richard: sanitizeBotRecord(progress.botStats?.richard),
    lloyd: sanitizeBotRecord(progress.botStats?.lloyd),
  };
}

export function getTotalBotStats(progress: SavedProgress): BotMatchRecord {
  const all = getAllBotStats(progress);
  return {
    wins:
      all.curious_novice.wins +
      all.tactical_learner.wins +
      all.club_challenger.wins +
      all.tournament_tactician.wins +
      all.strongest.wins +
      all.diego.wins +
      all.richard.wins +
      all.lloyd.wins,
    draws:
      all.curious_novice.draws +
      all.tactical_learner.draws +
      all.club_challenger.draws +
      all.tournament_tactician.draws +
      all.strongest.draws +
      all.diego.draws +
      all.richard.draws +
      all.lloyd.draws,
    losses:
      all.curious_novice.losses +
      all.tactical_learner.losses +
      all.club_challenger.losses +
      all.tournament_tactician.losses +
      all.strongest.losses +
      all.diego.losses +
      all.richard.losses +
      all.lloyd.losses,
  };
}

export function formatBotWdlBadge(rec: BotMatchRecord): string {
  return `${rec.wins}W · ${rec.draws}D · ${rec.losses}L`;
}

export function recordBotMatchResult(
  progress: SavedProgress,
  botId: BotId,
  outcome: 'win' | 'draw' | 'loss',
): SavedProgress {
  const prevAll = getAllBotStats(progress);
  const prev = prevAll[botId];
  const nextRec: BotMatchRecord = {
    wins: prev.wins + (outcome === 'win' ? 1 : 0),
    draws: prev.draws + (outcome === 'draw' ? 1 : 0),
    losses: prev.losses + (outcome === 'loss' ? 1 : 0),
  };
  return {
    ...progress,
    botStats: {
      ...prevAll,
      [botId]: nextRec,
    },
  };
}

/**
 * Returns the deduplicated list of completed variation IDs for a multi-variation lesson.
 */
export function getCompletedVariations(
  progress: SavedProgress,
  lessonId: string,
): string[] {
  const list = progress.completedVariations?.[lessonId];
  return Array.isArray(list) ? list : [];
}

/**
 * Returns a new SavedProgress with the given variation ID marked completed (deduplicated).
 */
export function markVariationCompleted(
  progress: SavedProgress,
  lessonId: string,
  variationId: string,
): SavedProgress {
  const prevMap = progress.completedVariations ?? {};
  const existing = Array.isArray(prevMap[lessonId]) ? prevMap[lessonId] : [];
  if (existing.includes(variationId)) {
    return progress;
  }
  return {
    ...progress,
    completedVariations: {
      ...prevMap,
      [lessonId]: [...existing, variationId],
    },
  };
}

/**
 * Smart variation selector for multi-variation drills (used on Stage 12-2):
 * - 0 completed: start on first variation (Full Mate / 4... d5)
 * - 1 of 2 (or < all) completed: always pick the first uncompleted variation
 * - All completed: 50/50 random (or uniform random for >2)
 */
export function pickSmartVariationId(
  variations: ReadonlyArray<{id: string}>,
  completedIds: ReadonlyArray<string>,
): string | undefined {
  if (!variations.length) return undefined;
  if (variations.length === 1) return variations[0].id;
  const completedSet = new Set(completedIds);
  const uncompleted = variations.filter((v) => !completedSet.has(v.id));
  if (uncompleted.length === variations.length) {
    return variations[0].id;
  }
  if (uncompleted.length > 0) {
    return uncompleted[0].id;
  }
  if (variations.length === 2) {
    return Math.random() < 0.5 ? variations[0].id : variations[1].id;
  }
  return variations[Math.floor(Math.random() * variations.length)].id;
}

/**
 * Computes the points earned for clearing a sub-level with the given star rating.
 * Used both on live clears and as a deterministic migration fallback for older saves.
 */
export function computeLevelScoreEarned(
  level: PuzzleLevel,
  stars: number,
): number {
  const stepCount =
    level.mode === 'OPENING' ? level.par : level.enemies.length;
  const capturePts = stepCount * (getConfig('scorePerCapture') as number);
  const clearPts = getConfig('scoreLevelClear') as number;
  const parBonus = getConfig('scoreParBonus') as number;
  const bonus =
    stars >= 3 ? parBonus : stars === 2 ? Math.round(parBonus * 0.5) : 0;
  return capturePts + clearPts + bonus;
}

/**
 * Returns a sub-level's recorded best score, gracefully migrating older records
 * that were saved before `bestScore` existed.
 */
export function getLevelBestScore(
  level: PuzzleLevel,
  rec: LevelProgressRecord | undefined,
): number {
  if (!rec || rec.stars <= 0) return 0;
  if (typeof rec.bestScore === 'number' && Number.isFinite(rec.bestScore)) {
    return rec.bestScore;
  }
  return computeLevelScoreEarned(level, rec.stars);
}

/**
 * Calculates chapter completion, 0–3 star chapter rating, chapter score,
 * and sequential 2-star unlock progression across all 6 playable chapters.
 */
export function computeAllChapterSummaries(
  progress: SavedProgress,
): {
  chapters: ChapterProgressSummary[];
  openingPrinciplesUnlocked: boolean;
  openingRepertoireUnlocked: boolean;
  totalStarsEarned: number;
  totalMaxStars: number;
  totalCampaignScore: number;
  completedChaptersCount: number;
} {
  const rawPerChapter = CHAPTERS.map((chapter) => {
    const subLevels = LEVELS.filter((l) => l.chapterId === chapter.id);
    let clearedCount = 0;
    let subStarsEarned = 0;
    let chapterScore = 0;

    for (const lvl of subLevels) {
      const rec = progress.completed[lvl.levelNumber];
      if (rec && rec.stars > 0) {
        clearedCount += 1;
        subStarsEarned += Math.min(3, rec.stars);
        chapterScore += getLevelBestScore(lvl, rec);
      }
    }

    const totalSubLevels = subLevels.length;
    const subStarsMax = totalSubLevels * 3;
    const allCleared = totalSubLevels > 0 && clearedCount === totalSubLevels;
    const minSubStarsForTwo = totalSubLevels * REQUIRED_STARS_TO_UNLOCK;

    let chapterStars: 0 | 1 | 2 | 3 = 0;
    if (allCleared) {
      if (subStarsEarned >= subStarsMax) {
        chapterStars = 3;
      } else if (subStarsEarned >= minSubStarsForTwo) {
        chapterStars = 2;
      } else {
        chapterStars = 1;
      }
    }

    const unlocksNext = chapterStars >= REQUIRED_STARS_TO_UNLOCK;
    const starsNeededForTwoStar = Math.max(
      0,
      minSubStarsForTwo - subStarsEarned,
    );

    return {
      chapter,
      subLevels,
      clearedCount,
      totalSubLevels,
      allCleared,
      subStarsEarned,
      subStarsMax,
      chapterStars,
      chapterScore,
      unlocksNext,
      starsNeededForTwoStar,
    };
  });

  const debugUnlockAll = Boolean(progress.unlockAll);

  // Compute real total earned stars & score across all 102 playable levels
  // (Ch. 1–11 [72] + Club Readiness [8] + Opening Repertoire [20] + Advanced Endgames [2] = max 306★)
  const totalStarsEarned = computeTotalEarnedStars(progress);
  const orSummary = computeOpeningRepertoireSummary(progress);
  const aeSummary = computeAdvancedEndgamesSummary(progress);
  let totalCampaignScore = orSummary.chapterScore + aeSummary.chapterScore;
  let completedChaptersCount = 0;
  for (const rawItem of rawPerChapter) {
    totalCampaignScore += rawItem.chapterScore;
    if (rawItem.allCleared) completedChaptersCount += 1;
  }

  const chapters: ChapterProgressSummary[] = [];
  for (let i = 0; i < rawPerChapter.length; i++) {
    const item = rawPerChapter[i];
    const prev = i > 0 ? chapters[i - 1] : null;
    // All 12 main progression chapters (including Ch. 12 Club Readiness) unlock linearly via 2★!
    const isUnlockedNormally =
      i === 0 ||
      (Boolean(prev?.isUnlocked) &&
        !prev?.unlockedByDebug &&
        Boolean(prev?.unlocksNext));
    const isUnlocked = debugUnlockAll || isUnlockedNormally;
    const unlockedByDebug = debugUnlockAll && !isUnlockedNormally;

    let status: ChapterStatus;
    if (!isUnlocked) {
      status = 'locked';
    } else if (item.chapterStars === 3) {
      status = 'mastered';
    } else if (item.allCleared) {
      status = 'completed';
    } else if (item.clearedCount > 0) {
      status = 'in_progress';
    } else {
      status = 'available';
    }

    chapters.push({
      ...item,
      isUnlocked,
      unlockedByDebug,
      status,
    });
  }

  const openingCh = chapters.find(
    (c) => c.chapter.id === OPENING_PRINCIPLES_CHAPTER_ID,
  );
  const openingPrinciplesUnlocked = Boolean(openingCh?.isUnlocked);

  return {
    chapters,
    openingPrinciplesUnlocked,
    openingRepertoireUnlocked: orSummary.isUnlocked,
    totalStarsEarned,
    totalMaxStars: TOTAL_LEVELS * 3,
    totalCampaignScore,
    completedChaptersCount,
  };
}

/** Fast helper to compute total real earned stars across all saved sub-levels (102 total = 306 max ★). */
export function computeTotalEarnedStars(progress: SavedProgress): number {
  let total = 0;
  for (const lvl of LEVELS) {
    const rec = progress.completed[lvl.levelNumber];
    if (rec && rec.stars > 0) {
      total += Math.min(3, rec.stars);
    }
  }
  return total;
}

/** Checks whether the Bonus Vault Opening Repertoire module is unlocked (80★ OR Unlock All). */
export function isOpeningRepertoireUnlocked(progress: SavedProgress): boolean {
  return (
    Boolean(progress.unlockAll) ||
    computeTotalEarnedStars(progress) >= CHAPTER_12_REQUIRED_STARS
  );
}

/** Computes live progress summary for Bonus Vault: Opening Repertoire (internal chapterId 12, 20 drills). */
export function computeOpeningRepertoireSummary(
  progress: SavedProgress,
): ChapterProgressSummary {
  const subLevels = LEVELS.filter(
    (l) => l.chapterId === OPENING_REPERTOIRE_CHAPTER_ID,
  );
  let clearedCount = 0;
  let subStarsEarned = 0;
  let chapterScore = 0;
  for (const lvl of subLevels) {
    const rec = progress.completed[lvl.levelNumber];
    if (rec && rec.stars > 0) {
      clearedCount += 1;
      subStarsEarned += Math.min(3, rec.stars);
      chapterScore += getLevelBestScore(lvl, rec);
    }
  }
  const totalSubLevels = subLevels.length;
  const subStarsMax = totalSubLevels * 3;
  const allCleared = totalSubLevels > 0 && clearedCount === totalSubLevels;
  const minSubStarsForTwo = totalSubLevels * REQUIRED_STARS_TO_UNLOCK;
  let chapterStars: 0 | 1 | 2 | 3 = 0;
  if (allCleared) {
    if (subStarsEarned >= subStarsMax) {
      chapterStars = 3;
    } else if (subStarsEarned >= minSubStarsForTwo) {
      chapterStars = 2;
    } else {
      chapterStars = 1;
    }
  }
  const totalRealStars = computeTotalEarnedStars(progress);
  const isUnlockedNormally = totalRealStars >= CHAPTER_12_REQUIRED_STARS;
  const isUnlocked = Boolean(progress.unlockAll) || isUnlockedNormally;
  const unlockedByDebug = Boolean(progress.unlockAll) && !isUnlockedNormally;
  let status: ChapterStatus;
  if (!isUnlocked) {
    status = 'locked';
  } else if (chapterStars === 3) {
    status = 'mastered';
  } else if (allCleared) {
    status = 'completed';
  } else if (clearedCount > 0) {
    status = 'in_progress';
  } else {
    status = 'available';
  }
  return {
    chapter: OPENING_REPERTOIRE_CHAPTER_META,
    subLevels,
    clearedCount,
    totalSubLevels,
    allCleared,
    subStarsEarned,
    subStarsMax,
    chapterStars,
    chapterScore,
    isUnlocked,
    unlockedByDebug,
    unlocksNext: false,
    starsNeededForTwoStar: Math.max(0, minSubStarsForTwo - subStarsEarned),
    status,
  };
}

/** Checks whether the playable Advanced Endgames bonus module is unlocked (95★ OR Unlock All). */
export function isAdvancedEndgamesUnlocked(progress: SavedProgress): boolean {
  return (
    Boolean(progress.unlockAll) ||
    computeTotalEarnedStars(progress) >= ADVANCED_ENDGAMES_REQUIRED_STARS
  );
}

/** Computes live progress summary for Advanced Endgames (Chapter 13 / Wing 1: AE-1..AE-2). */
export function computeAdvancedEndgamesSummary(
  progress: SavedProgress,
): ChapterProgressSummary {
  const subLevels = LEVELS.filter(
    (l) => l.chapterId === ADVANCED_ENDGAMES_CHAPTER_ID,
  );
  let clearedCount = 0;
  let subStarsEarned = 0;
  let chapterScore = 0;
  for (const lvl of subLevels) {
    const rec = progress.completed[lvl.levelNumber];
    if (rec && rec.stars > 0) {
      clearedCount += 1;
      subStarsEarned += Math.min(3, rec.stars);
      chapterScore += getLevelBestScore(lvl, rec);
    }
  }
  const totalSubLevels = subLevels.length;
  const subStarsMax = totalSubLevels * 3;
  const allCleared = totalSubLevels > 0 && clearedCount === totalSubLevels;
  const minSubStarsForTwo = totalSubLevels * REQUIRED_STARS_TO_UNLOCK;
  let chapterStars: 0 | 1 | 2 | 3 = 0;
  if (allCleared) {
    if (subStarsEarned >= subStarsMax) {
      chapterStars = 3;
    } else if (subStarsEarned >= minSubStarsForTwo) {
      chapterStars = 2;
    } else {
      chapterStars = 1;
    }
  }
  const totalRealStars = computeTotalEarnedStars(progress);
  const isUnlockedNormally = totalRealStars >= ADVANCED_ENDGAMES_REQUIRED_STARS;
  const isUnlocked = Boolean(progress.unlockAll) || isUnlockedNormally;
  const unlockedByDebug = Boolean(progress.unlockAll) && !isUnlockedNormally;
  let status: ChapterStatus;
  if (!isUnlocked) {
    status = 'locked';
  } else if (chapterStars === 3) {
    status = 'mastered';
  } else if (allCleared) {
    status = 'completed';
  } else if (clearedCount > 0) {
    status = 'in_progress';
  } else {
    status = 'available';
  }
  return {
    chapter: ADVANCED_ENDGAMES_META,
    subLevels,
    clearedCount,
    totalSubLevels,
    allCleared,
    subStarsEarned,
    subStarsMax,
    chapterStars,
    chapterScore,
    isUnlocked,
    unlockedByDebug,
    unlocksNext: false,
    starsNeededForTwoStar: Math.max(0, minSubStarsForTwo - subStarsEarned),
    status,
  };
}

/** Returns the set of all cleared chapter IDs (Ch 1–11, 14 Club Readiness, plus Bonus Vault 12 Opening Repertoire & 13 AE Wing 1). */
export function getCompletedChapterIdSet(progress: SavedProgress): Set<number> {
  const summaries = computeAllChapterSummaries(progress);
  const set = new Set<number>();
  for (const ch of summaries.chapters) {
    if (ch.allCleared) {
      set.add(ch.chapter.id);
    }
  }
  const orSummary = computeOpeningRepertoireSummary(progress);
  if (orSummary.allCleared) {
    set.add(OPENING_REPERTOIRE_CHAPTER_ID);
  }
  const ae = computeAdvancedEndgamesSummary(progress);
  if (ae.allCleared) {
    set.add(ADVANCED_ENDGAMES_CHAPTER_ID);
  }
  return set;
}

export function getChapterSummaryById(
  progress: SavedProgress,
  chapterId: number,
): ChapterProgressSummary | undefined {
  if (chapterId === OPENING_REPERTOIRE_CHAPTER_ID) {
    return computeOpeningRepertoireSummary(progress);
  }
  if (chapterId === ADVANCED_ENDGAMES_CHAPTER_ID) {
    return computeAdvancedEndgamesSummary(progress);
  }
  return computeAllChapterSummaries(progress).chapters.find(
    (c) => c.chapter.id === chapterId,
  );
}

/**
 * Checks whether a specific sub-level is currently unlocked under the 2-star chapter rule
 * (or 80★ for Opening Repertoire / 95★ for Advanced Endgames in Bonus Vault).
 */
export function isLevelUnlocked(
  levelNum: number,
  progress: SavedProgress,
): boolean {
  const lvl = getLevelByNumber(levelNum);
  if (lvl.chapterId === OPENING_REPERTOIRE_CHAPTER_ID) {
    return isOpeningRepertoireUnlocked(progress);
  }
  if (lvl.chapterId === ADVANCED_ENDGAMES_CHAPTER_ID) {
    return isAdvancedEndgamesUnlocked(progress);
  }
  const summary = getChapterSummaryById(progress, lvl.chapterId);
  return Boolean(summary?.isUnlocked);
}

/**
 * Picks the best default sub-level to launch when clicking the primary Play/Continue CTA.
 */
export function getRecommendedPlayableLevel(
  progress: SavedProgress,
): PuzzleLevel {
  const {chapters} = computeAllChapterSummaries(progress);

  // 1. First unlocked chapter with an uncleared sub-level
  for (const ch of chapters) {
    if (!ch.isUnlocked) continue;
    const firstUncleared = ch.subLevels.find(
      (l) => (progress.completed[l.levelNumber]?.stars ?? 0) <= 0,
    );
    if (firstUncleared) return firstUncleared;
  }

  // 2. If all unlocked chapters are cleared, find the first chapter stuck at 1★
  for (const ch of chapters) {
    if (!ch.isUnlocked) continue;
    if (!ch.unlocksNext) {
      const improvable = ch.subLevels.find(
        (l) => (progress.completed[l.levelNumber]?.stars ?? 0) < 3,
      );
      if (improvable) return improvable;
      return ch.subLevels[0];
    }
  }

  // 3. Otherwise first non-3★ sub-level across campaign, or Stage 1-1
  const nonPerfect = LEVELS.find(
    (l) => (progress.completed[l.levelNumber]?.stars ?? 0) < 3,
  );
  return nonPerfect ?? LEVELS[0];
}

export function saveDataToProgress(data: SquareOneSaveData): SavedProgress {
  const sfxMuted = Boolean(data.settings.sfxMuted);
  const musicMuted = Boolean(data.settings.musicMuted);
  const audioMuted = sfxMuted && musicMuted;
  return {
    schemaVersion: CURRENT_PROGRESS_SCHEMA_VERSION,
    completed: {...data.progress.completed},
    completedVariations: {...data.progress.completedVariations},
    highestUnlocked: data.progress.highestUnlocked,
    pieceSet: isValidPieceSet(data.settings.pieceSet)
      ? data.settings.pieceSet
      : 'flat',
    boardPalette: data.settings.boardPalette,
    backdropId: isValidBackdropId(data.settings.backdropId)
      ? data.settings.backdropId
      : 'warm_studio',
    seenRewardIds: [...data.unlocks.seenRewardIds],
    seenGlossaryIds: [...data.unlocks.seenGlossaryIds],
    botStats: {
      curious_novice: sanitizeBotRecord(data.bots.curious_novice),
      tactical_learner: sanitizeBotRecord(data.bots.tactical_learner),
      club_challenger: sanitizeBotRecord(data.bots.club_challenger),
      tournament_tactician: sanitizeBotRecord(data.bots.tournament_tactician),
      strongest: sanitizeBotRecord(data.bots.strongest),
      diego: sanitizeBotRecord(data.bots.diego),
      richard: sanitizeBotRecord(data.bots.richard),
      lloyd: sanitizeBotRecord(data.bots.lloyd),
    },
    unlockAll: Boolean(data.unlocks.unlockAll),
    sfxMuted,
    musicMuted,
    audioMuted,
    soundEnabled: !audioMuted,
    botQuipsEnabled: data.settings.botQuipsEnabled !== false,
  };
}

export function progressToSaveData(progress: SavedProgress): SquareOneSaveData {
  const sfxMuted = Boolean(progress.sfxMuted ?? progress.audioMuted ?? false);
  const musicMuted = Boolean(
    progress.musicMuted ?? progress.audioMuted ?? false,
  );
  const audioMuted = sfxMuted && musicMuted;
  return {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    progress: {
      legacySchemaVersion: CURRENT_PROGRESS_SCHEMA_VERSION,
      completed: {...progress.completed},
      completedVariations: {...(progress.completedVariations ?? {})},
      highestUnlocked: progress.highestUnlocked,
    },
    unlocks: {
      seenRewardIds: Array.isArray(progress.seenRewardIds)
        ? Array.from(new Set(progress.seenRewardIds))
        : [],
      seenGlossaryIds: Array.isArray(progress.seenGlossaryIds)
        ? Array.from(new Set(progress.seenGlossaryIds))
        : [],
      unlockAll: Boolean(progress.unlockAll),
    },
    bots: {
      curious_novice: sanitizeBotRecord(progress.botStats?.curious_novice),
      tactical_learner: sanitizeBotRecord(progress.botStats?.tactical_learner),
      club_challenger: sanitizeBotRecord(progress.botStats?.club_challenger),
      tournament_tactician: sanitizeBotRecord(
        progress.botStats?.tournament_tactician,
      ),
      strongest: sanitizeBotRecord(progress.botStats?.strongest),
      diego: sanitizeBotRecord(progress.botStats?.diego),
      richard: sanitizeBotRecord(progress.botStats?.richard),
      lloyd: sanitizeBotRecord(progress.botStats?.lloyd),
    },
    settings: {
      pieceSet: isValidPieceSet(progress.pieceSet) ? progress.pieceSet : 'flat',
      boardPalette: progress.boardPalette,
      backdropId: isValidBackdropId(progress.backdropId)
        ? progress.backdropId
        : 'warm_studio',
      audioMuted,
      soundEnabled: !audioMuted,
      sfxMuted,
      musicMuted,
      botQuipsEnabled: progress.botQuipsEnabled !== false,
    },
  };
}

export function loadProgress(): SavedProgress {
  return saveDataToProgress(loadSaveData());
}

export function saveProgress(progress: SavedProgress): boolean {
  return saveSaveData(progressToSaveData(progress));
}
