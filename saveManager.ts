/**
 * Unified, account-free Save & Progress Manager for Square One: Chess Craft.
 *
 * - Stores all player progress, unlocks, bot records, and settings inside a
 *   single versioned JSON object under canonical key `square_one_chess_save`
 *   with `schemaVersion: 1`.
 * - Probes `window.localStorage` on startup with a real write/read/remove test
 *   and transparently falls back to an in-memory store if storage is blocked
 *   or throws (sandboxed iframes, strict browser privacy settings, quota errors).
 * - Gracefully migrates & merges legacy progress saved under
 *   `square_one_chess_craft_progress_v1` (including historical v1..v6 level
 *   remappings) without ever downgrading stars, scores, or bot records.
 * - Provides strict validation, JSON export/download, clipboard-friendly `SQ1:`
 *   save code encode/decode, safe import, and guarded progress reset helpers.
 */

import {getLevelByNumber, TOTAL_LEVELS} from './chessLevels';
import {isValidPieceSet, PieceSetId} from './chessPieceSets';
import {
  BackdropId,
  BoardPaletteId,
  getConfig,
  isValidBackdropId,
  isValidBoardPalette,
  STORAGE_KEY as LEGACY_STORAGE_KEY,
} from './constants';

export const SAVE_STORAGE_KEY = 'square_one_chess_save';
export const SAVE_SCHEMA_VERSION = 1;
export const SAVE_CODE_PREFIX = 'SQ1:';
export const SAVE_DOWNLOAD_FILENAME = 'square-one-save.json';
export const LEGACY_PROGRESS_SCHEMA_VERSION = 6;
const STORAGE_PROBE_KEY = '__square_one_storage_probe__';

export const BLOCKED_STORAGE_NOTICE_TEXT =
  'Auto-save is blocked by your browser settings—use Export Save to back up progress.';

export type StorageMode = 'localStorage' | 'memory';

export type SaveBotId =
  | 'curious_novice'
  | 'tactical_learner'
  | 'club_challenger'
  | 'tournament_tactician'
  | 'strongest'
  | 'diego'
  | 'richard'
  | 'lloyd';

export const ALL_SAVE_BOT_IDS: ReadonlyArray<SaveBotId> = [
  'curious_novice',
  'tactical_learner',
  'club_challenger',
  'tournament_tactician',
  'strongest',
  'diego',
  'richard',
  'lloyd',
];

export interface SaveLevelRecord {
  stars: number;
  bestMoves: number;
  bestScore?: number;
}

export interface SaveBotRecord {
  wins: number;
  draws: number;
  losses: number;
}

export interface SaveProgressSection {
  /** Preserves historical level-layout schema version (v1..v6) for safe migrations. */
  legacySchemaVersion: number;
  /** Completed sub-level records keyed by level number (1..TOTAL_LEVELS). */
  completed: Record<number, SaveLevelRecord>;
  /** Completed variation IDs per multi-variation drill (e.g. '12-2': ['full_mate']). */
  completedVariations: Record<string, string[]>;
  /** Highest sequentially unlocked level number (1..TOTAL_LEVELS). */
  highestUnlocked: number;
}

export interface SaveUnlocksSection {
  /** Reward milestone IDs already viewed inside the Rewards modal. */
  seenRewardIds: string[];
  /** Chess Field Guide glossary entry IDs already viewed by the player. */
  seenGlossaryIds: string[];
  /** Debug toggle allowing preview access without altering earned stars/scores. */
  unlockAll: boolean;
}

export interface SaveBotsSection {
  curious_novice: SaveBotRecord;
  tactical_learner: SaveBotRecord;
  club_challenger: SaveBotRecord;
  tournament_tactician: SaveBotRecord;
  strongest: SaveBotRecord;
  diego: SaveBotRecord;
  richard: SaveBotRecord;
  lloyd: SaveBotRecord;
}

export interface SaveSettingsSection {
  pieceSet: PieceSetId;
  boardPalette: BoardPaletteId;
  backdropId: BackdropId;
  /** Global audio mute flag (true only when both SFX & music are muted). */
  audioMuted: boolean;
  /** Synchronized inverse of `audioMuted` for forward compatibility. */
  soundEnabled: boolean;
  /** Independent sound-effects mute preference. */
  sfxMuted: boolean;
  /** Independent background-music mute preference. */
  musicMuted: boolean;
  /** Toggle for Bot Match speech-bubble personality quips (default ON). */
  botQuipsEnabled: boolean;
}

export interface SquareOneSaveData {
  schemaVersion: number;
  updatedAt: string;
  progress: SaveProgressSection;
  unlocks: SaveUnlocksSection;
  bots: SaveBotsSection;
  settings: SaveSettingsSection;
}

export type SaveValidationResult =
  | {ok: true; data: SquareOneSaveData}
  | {ok: false; error: string};

// =============================================================================
// DEFAULT SAVE FACTORY & IMMUTABLE REFERENCE
// =============================================================================

export function createDefaultSaveData(): SquareOneSaveData {
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    progress: {
      legacySchemaVersion: LEGACY_PROGRESS_SCHEMA_VERSION,
      completed: {},
      completedVariations: {},
      highestUnlocked: 1,
    },
    unlocks: {
      seenRewardIds: [],
      seenGlossaryIds: [],
      unlockAll: false,
    },
    bots: {
      curious_novice: {wins: 0, draws: 0, losses: 0},
      tactical_learner: {wins: 0, draws: 0, losses: 0},
      club_challenger: {wins: 0, draws: 0, losses: 0},
      tournament_tactician: {wins: 0, draws: 0, losses: 0},
      strongest: {wins: 0, draws: 0, losses: 0},
      diego: {wins: 0, draws: 0, losses: 0},
      richard: {wins: 0, draws: 0, losses: 0},
      lloyd: {wins: 0, draws: 0, losses: 0},
    },
    settings: {
      pieceSet: 'flat',
      boardPalette: 'sage',
      backdropId: 'warm_studio',
      audioMuted: false,
      soundEnabled: true,
      sfxMuted: false,
      musicMuted: false,
      botQuipsEnabled: true,
    },
  };
}

export const DEFAULT_SAVE_DATA: Readonly<SquareOneSaveData> =
  createDefaultSaveData();

// =============================================================================
// SAFE STORAGE PROBE & IN-MEMORY FALLBACK
// =============================================================================

const memoryStore = new Map<string, string>();
let storageProbed = false;
let storageAvailable = false;

function probeLocalStorage(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    const ls = window.localStorage;
    const probeVal = `sq1_probe_${Date.now()}`;
    ls.setItem(STORAGE_PROBE_KEY, probeVal);
    const readBack = ls.getItem(STORAGE_PROBE_KEY);
    ls.removeItem(STORAGE_PROBE_KEY);
    return readBack === probeVal;
  } catch {
    return false;
  }
}

function ensureStorageProbed(): boolean {
  if (!storageProbed) {
    storageProbed = true;
    storageAvailable = probeLocalStorage();
  }
  return storageAvailable;
}

/** Re-runs the real write/read/remove storage probe cleanly. */
export function reprobeStorage(): boolean {
  storageProbed = true;
  storageAvailable = probeLocalStorage();
  return storageAvailable;
}

/** Returns true when real browser `localStorage` is writable and readable. */
export function isStorageAvailable(): boolean {
  return ensureStorageProbed();
}

/** Returns active storage backing mode: `'localStorage'` or `'memory'`. */
export function getStorageMode(): StorageMode {
  return ensureStorageProbed() ? 'localStorage' : 'memory';
}

function safeGetRaw(key: string): string | null {
  if (ensureStorageProbed()) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      storageAvailable = false;
    }
  }
  return memoryStore.get(key) ?? null;
}

/**
 * Safely writes a key/value pair. Returns `true` ONLY if persisted and
 * verified inside real `window.localStorage`, `false` if routed to memory.
 */
function safeSetRaw(key: string, value: string): boolean {
  memoryStore.set(key, value);
  if (ensureStorageProbed()) {
    try {
      window.localStorage.setItem(key, value);
      const verify = window.localStorage.getItem(key);
      return verify === value;
    } catch {
      storageAvailable = false;
    }
  }
  return false;
}

function safeRemoveRaw(key: string): void {
  memoryStore.delete(key);
  if (ensureStorageProbed()) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      storageAvailable = false;
    }
  }
}

// Run probe eagerly on module initialization (safe in SSR / sandboxed frames).
ensureStorageProbed();

// =============================================================================
// HISTORICAL LEVEL-NUMBER MIGRATION HELPERS (v1 -> v6)
// =============================================================================

const V1_TO_V2_LEVEL_MAP: Record<number, number> = {
  1: 18,
  2: 19,
  3: 20,
  4: 21,
  5: 1,
  6: 2,
  7: 3,
  8: 4,
  9: 5,
  10: 6,
  11: 7,
  12: 8,
  13: 9,
  14: 10,
  15: 11,
  16: 12,
  17: 13,
  18: 14,
  19: 15,
  20: 22,
  21: 23,
  22: 24,
  23: 25,
  24: 26,
  25: 27,
};

function mapV3ToV4LevelNumber(levelNum: number): number {
  if (levelNum >= 1 && levelNum <= 48) return levelNum;
  if (levelNum >= 49 && levelNum <= 51) return levelNum + 2;
  if (levelNum >= 52 && levelNum <= 81) return levelNum + 4;
  if (levelNum === 82) return 54;
  if (levelNum === 83) return 86;
  if (levelNum === 84) return 87;
  return levelNum;
}

function mapV4ToV5LevelNumber(levelNum: number): number {
  if (levelNum >= 1 && levelNum <= 45) return levelNum;
  if (levelNum === 46) return 47;
  if (levelNum === 47) return 49;
  if (levelNum === 48) return 50;
  if (levelNum === 49) return 51;
  if (levelNum === 50) return 53;
  if (levelNum >= 51 && levelNum <= 55) return levelNum + 3;
  if (levelNum >= 56 && levelNum <= 87) return levelNum + 7;
  return levelNum;
}

function mapV5ToV6LevelNumber(levelNum: number): number {
  if (levelNum >= 59 && levelNum <= 62) return levelNum - 17;
  if (levelNum >= 42 && levelNum <= 58) return levelNum + 4;
  return levelNum;
}

function computeFallbackScore(levelNum: number, stars: number): number {
  const lvl = getLevelByNumber(levelNum);
  const stepCount = lvl.mode === 'OPENING' ? lvl.par : lvl.enemies.length;
  const capturePts = stepCount * (getConfig('scorePerCapture') as number);
  const clearPts = getConfig('scoreLevelClear') as number;
  const parBonus = getConfig('scoreParBonus') as number;
  const bonus =
    stars >= 3 ? parBonus : stars === 2 ? Math.round(parBonus * 0.5) : 0;
  return capturePts + clearPts + bonus;
}

// =============================================================================
// SANITIZATION & FORWARD-SAFE NORMALIZATION
// =============================================================================

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function toNonNegInt(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : 0;
}

function sanitizeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && item.length > 0) {
      out.add(item);
    }
  }
  return Array.from(out);
}

function sanitizeBotRecord(raw: unknown): SaveBotRecord {
  if (!isPlainObject(raw)) {
    return {wins: 0, draws: 0, losses: 0};
  }
  return {
    wins: toNonNegInt(raw.wins),
    draws: toNonNegInt(raw.draws),
    losses: toNonNegInt(raw.losses),
  };
}

function sanitizeCompletedMap(
  rawCompleted: unknown,
  legacySchemaVersion: number,
): Record<number, SaveLevelRecord> {
  const result: Record<number, SaveLevelRecord> = {};
  if (!isPlainObject(rawCompleted)) return result;

  const needsV1 = legacySchemaVersion < 2;
  const needsV2 = legacySchemaVersion < 3;
  const needsV3 = legacySchemaVersion < 4;
  const needsV4 = legacySchemaVersion < 5;
  const needsV5 = legacySchemaVersion < 6;

  for (const [key, rec] of Object.entries(rawCompleted)) {
    const parsedNum = Number(key);
    if (!Number.isFinite(parsedNum) || !isPlainObject(rec)) continue;

    let targetLvlNum = needsV1 ? V1_TO_V2_LEVEL_MAP[parsedNum] : parsedNum;
    if (
      Number.isFinite(targetLvlNum) &&
      needsV2 &&
      targetLvlNum >= 48 &&
      targetLvlNum <= 77
    ) {
      targetLvlNum += 4;
    }
    if (Number.isFinite(targetLvlNum) && needsV3) {
      targetLvlNum = mapV3ToV4LevelNumber(targetLvlNum);
    }
    if (Number.isFinite(targetLvlNum) && needsV4) {
      targetLvlNum = mapV4ToV5LevelNumber(targetLvlNum);
    }
    if (Number.isFinite(targetLvlNum) && needsV5) {
      targetLvlNum = mapV5ToV6LevelNumber(targetLvlNum);
    }

    if (
      !Number.isFinite(targetLvlNum) ||
      targetLvlNum < 1 ||
      targetLvlNum > TOTAL_LEVELS
    ) {
      continue;
    }

    if (typeof rec.stars !== 'number' || !Number.isFinite(rec.stars)) continue;
    const lvl = getLevelByNumber(targetLvlNum);
    const stars = Math.max(0, Math.min(3, Math.round(rec.stars)));
    const bestMoves =
      typeof rec.bestMoves === 'number' &&
      Number.isFinite(rec.bestMoves) &&
      rec.bestMoves > 0
        ? Math.round(rec.bestMoves)
        : lvl.par;
    const bestScore =
      typeof rec.bestScore === 'number' &&
      Number.isFinite(rec.bestScore) &&
      rec.bestScore >= 0
        ? Math.round(rec.bestScore)
        : computeFallbackScore(targetLvlNum, stars);

    const existing = result[targetLvlNum];
    result[targetLvlNum] = existing
      ? {
          stars: Math.max(existing.stars, stars),
          bestMoves: Math.min(existing.bestMoves, bestMoves),
          bestScore: Math.max(existing.bestScore ?? 0, bestScore),
        }
      : {stars, bestMoves, bestScore};
  }

  return result;
}

function sanitizeVariationsMap(raw: unknown): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  if (!isPlainObject(raw)) return result;
  for (const [lessonKey, val] of Object.entries(raw)) {
    const cleaned = sanitizeStringArray(val);
    if (cleaned.length > 0) {
      result[lessonKey] = cleaned;
    }
  }
  return result;
}

function mergeCompletedMaps(
  primary: Record<number, SaveLevelRecord>,
  secondary: Record<number, SaveLevelRecord>,
): Record<number, SaveLevelRecord> {
  const merged: Record<number, SaveLevelRecord> = {};
  const allKeys = new Set([
    ...Object.keys(primary),
    ...Object.keys(secondary),
  ]);
  for (const k of allKeys) {
    const num = Number(k);
    if (!Number.isFinite(num)) continue;
    const a = primary[num];
    const b = secondary[num];
    if (a && b) {
      merged[num] = {
        stars: Math.max(a.stars, b.stars),
        bestMoves: Math.min(a.bestMoves, b.bestMoves),
        bestScore: Math.max(a.bestScore ?? 0, b.bestScore ?? 0),
      };
    } else if (a) {
      merged[num] = {...a};
    } else if (b) {
      merged[num] = {...b};
    }
  }
  return merged;
}

function mergeVariationsMaps(
  primary: Record<string, string[]>,
  secondary: Record<string, string[]>,
): Record<string, string[]> {
  const merged: Record<string, string[]> = {};
  const keys = new Set([...Object.keys(primary), ...Object.keys(secondary)]);
  for (const k of keys) {
    const union = Array.from(
      new Set([...(primary[k] ?? []), ...(secondary[k] ?? [])]),
    );
    if (union.length > 0) {
      merged[k] = union;
    }
  }
  return merged;
}

function mergeBotRecords(a: SaveBotRecord, b: SaveBotRecord): SaveBotRecord {
  return {
    wins: Math.max(a.wins, b.wins),
    draws: Math.max(a.draws, b.draws),
    losses: Math.max(a.losses, b.losses),
  };
}

function deriveHighestUnlocked(
  completed: Record<number, SaveLevelRecord>,
  rawHighest?: unknown,
): number {
  const nums = Object.keys(completed)
    .map(Number)
    .filter((n) => Number.isFinite(n) && n >= 1 && n <= TOTAL_LEVELS);
  const fromCompleted =
    nums.length > 0 ? Math.min(TOTAL_LEVELS, Math.max(...nums) + 1) : 1;
  const parsed =
    typeof rawHighest === 'number' && Number.isFinite(rawHighest)
      ? Math.round(rawHighest)
      : 1;
  return Math.max(1, Math.min(TOTAL_LEVELS, Math.max(fromCompleted, parsed)));
}

/**
 * Forward-safe deep-merge normalizer. Ensures every field in the canonical
 * `schemaVersion: 1` save object exists with valid types and sane bounds,
 * without ever mutating `DEFAULT_SAVE_DATA`.
 */
export function normalizeSaveData(raw: unknown): SquareOneSaveData {
  const defaults = createDefaultSaveData();
  if (!isPlainObject(raw)) {
    return defaults;
  }

  const rawProgress = isPlainObject(raw.progress) ? raw.progress : {};
  const rawUnlocks = isPlainObject(raw.unlocks) ? raw.unlocks : {};
  const rawBots = isPlainObject(raw.bots) ? raw.bots : {};
  const rawSettings = isPlainObject(raw.settings) ? raw.settings : {};

  const legacySchemaVersion =
    typeof rawProgress.legacySchemaVersion === 'number' &&
    Number.isFinite(rawProgress.legacySchemaVersion)
      ? Math.max(1, Math.floor(rawProgress.legacySchemaVersion))
      : LEGACY_PROGRESS_SCHEMA_VERSION;

  const completed = sanitizeCompletedMap(
    rawProgress.completed,
    legacySchemaVersion,
  );
  const completedVariations = sanitizeVariationsMap(
    rawProgress.completedVariations,
  );
  const highestUnlocked = deriveHighestUnlocked(
    completed,
    rawProgress.highestUnlocked,
  );

  // Audio flags: reconcile `sfxMuted`, `musicMuted`, `audioMuted`, and `soundEnabled`
  const hasSfx = typeof rawSettings.sfxMuted === 'boolean';
  const hasMusic = typeof rawSettings.musicMuted === 'boolean';
  const hasAudioMuted = typeof rawSettings.audioMuted === 'boolean';
  const hasSoundEnabled = typeof rawSettings.soundEnabled === 'boolean';

  let sfxMuted = defaults.settings.sfxMuted;
  let musicMuted = defaults.settings.musicMuted;
  if (hasSfx || hasMusic) {
    sfxMuted = hasSfx ? Boolean(rawSettings.sfxMuted) : false;
    musicMuted = hasMusic ? Boolean(rawSettings.musicMuted) : false;
  } else if (hasAudioMuted) {
    sfxMuted = Boolean(rawSettings.audioMuted);
    musicMuted = Boolean(rawSettings.audioMuted);
  } else if (hasSoundEnabled) {
    sfxMuted = !rawSettings.soundEnabled;
    musicMuted = !rawSettings.soundEnabled;
  }
  const audioMuted = sfxMuted && musicMuted;

  const pieceSet: PieceSetId = isValidPieceSet(rawSettings.pieceSet)
    ? rawSettings.pieceSet
    : defaults.settings.pieceSet;
  const boardPalette: BoardPaletteId = isValidBoardPalette(
    rawSettings.boardPalette,
  )
    ? rawSettings.boardPalette
    : defaults.settings.boardPalette;
  const backdropId: BackdropId = isValidBackdropId(rawSettings.backdropId)
    ? rawSettings.backdropId
    : defaults.settings.backdropId;
  const botQuipsEnabled =
    typeof rawSettings.botQuipsEnabled === 'boolean'
      ? rawSettings.botQuipsEnabled
      : defaults.settings.botQuipsEnabled;

  const updatedAt =
    typeof raw.updatedAt === 'string' &&
    raw.updatedAt.trim().length > 0 &&
    !Number.isNaN(Date.parse(raw.updatedAt))
      ? raw.updatedAt
      : defaults.updatedAt;

  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    updatedAt,
    progress: {
      legacySchemaVersion: LEGACY_PROGRESS_SCHEMA_VERSION,
      completed,
      completedVariations,
      highestUnlocked,
    },
    unlocks: {
      seenRewardIds: sanitizeStringArray(rawUnlocks.seenRewardIds),
      seenGlossaryIds: sanitizeStringArray(rawUnlocks.seenGlossaryIds),
      unlockAll: Boolean(rawUnlocks.unlockAll),
    },
    bots: {
      curious_novice: sanitizeBotRecord(rawBots.curious_novice),
      tactical_learner: sanitizeBotRecord(rawBots.tactical_learner),
      club_challenger: sanitizeBotRecord(rawBots.club_challenger),
      tournament_tactician: sanitizeBotRecord(rawBots.tournament_tactician),
      strongest: sanitizeBotRecord(rawBots.strongest),
      diego: sanitizeBotRecord(rawBots.diego),
      richard: sanitizeBotRecord(rawBots.richard),
      lloyd: sanitizeBotRecord(rawBots.lloyd),
    },
    settings: {
      pieceSet,
      boardPalette,
      backdropId,
      audioMuted,
      soundEnabled: !audioMuted,
      sfxMuted,
      musicMuted,
      botQuipsEnabled,
    },
  };
}

/** Converts a legacy `square_one_chess_craft_progress_v1` payload into v1 canonical format. */
function convertLegacySaveObject(raw: unknown): SquareOneSaveData | null {
  if (!isPlainObject(raw)) return null;
  const legacySchema =
    typeof raw.schemaVersion === 'number' && Number.isFinite(raw.schemaVersion)
      ? Math.max(1, Math.floor(raw.schemaVersion))
      : 1;
  const completed = sanitizeCompletedMap(raw.completed, legacySchema);
  const completedVariations = sanitizeVariationsMap(raw.completedVariations);
  const boardPalette: BoardPaletteId = isValidBoardPalette(raw.boardPalette)
    ? raw.boardPalette
    : raw.theme === 'forge'
      ? 'wood'
      : 'sage';
  const pieceSet: PieceSetId = isValidPieceSet(raw.pieceSet)
    ? raw.pieceSet
    : 'flat';
  const backdropId: BackdropId = isValidBackdropId(raw.backdropId)
    ? raw.backdropId
    : 'warm_studio';
  const rawBotStats = isPlainObject(raw.botStats) ? raw.botStats : {};
  const defaults = createDefaultSaveData();

  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    updatedAt: defaults.updatedAt,
    progress: {
      legacySchemaVersion: LEGACY_PROGRESS_SCHEMA_VERSION,
      completed,
      completedVariations,
      highestUnlocked: deriveHighestUnlocked(completed, raw.highestUnlocked),
    },
    unlocks: {
      seenRewardIds: sanitizeStringArray(raw.seenRewardIds),
      seenGlossaryIds: sanitizeStringArray(raw.seenGlossaryIds),
      unlockAll: Boolean(raw.unlockAll),
    },
    bots: {
      curious_novice: sanitizeBotRecord(rawBotStats.curious_novice),
      tactical_learner: sanitizeBotRecord(rawBotStats.tactical_learner),
      club_challenger: sanitizeBotRecord(rawBotStats.club_challenger),
      tournament_tactician: sanitizeBotRecord(rawBotStats.tournament_tactician),
      strongest: sanitizeBotRecord(rawBotStats.strongest),
      diego: sanitizeBotRecord(rawBotStats.diego),
      richard: sanitizeBotRecord(rawBotStats.richard),
      lloyd: sanitizeBotRecord(rawBotStats.lloyd),
    },
    settings: {
      pieceSet,
      boardPalette,
      backdropId,
      audioMuted: false,
      soundEnabled: true,
      sfxMuted: false,
      musicMuted: false,
      botQuipsEnabled: true,
    },
  };
}

function mergeSaveData(
  canonical: SquareOneSaveData,
  legacy: SquareOneSaveData,
  canonicalRaw: Record<string, unknown>,
): SquareOneSaveData {
  const hasCanonicalSettings = isPlainObject(canonicalRaw.settings);
  const hasCanonicalUnlocks = isPlainObject(canonicalRaw.unlocks);
  const completed = mergeCompletedMaps(
    canonical.progress.completed,
    legacy.progress.completed,
  );
  const completedVariations = mergeVariationsMaps(
    canonical.progress.completedVariations,
    legacy.progress.completedVariations,
  );
  const seenRewardIds = Array.from(
    new Set([
      ...canonical.unlocks.seenRewardIds,
      ...legacy.unlocks.seenRewardIds,
    ]),
  );
  const seenGlossaryIds = Array.from(
    new Set([
      ...canonical.unlocks.seenGlossaryIds,
      ...legacy.unlocks.seenGlossaryIds,
    ]),
  );

  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    progress: {
      legacySchemaVersion: LEGACY_PROGRESS_SCHEMA_VERSION,
      completed,
      completedVariations,
      highestUnlocked: deriveHighestUnlocked(
        completed,
        Math.max(
          canonical.progress.highestUnlocked,
          legacy.progress.highestUnlocked,
        ),
      ),
    },
    unlocks: {
      seenRewardIds,
      seenGlossaryIds,
      unlockAll: hasCanonicalUnlocks
        ? canonical.unlocks.unlockAll
        : legacy.unlocks.unlockAll,
    },
    bots: {
      curious_novice: mergeBotRecords(
        canonical.bots.curious_novice,
        legacy.bots.curious_novice,
      ),
      tactical_learner: mergeBotRecords(
        canonical.bots.tactical_learner,
        legacy.bots.tactical_learner,
      ),
      club_challenger: mergeBotRecords(
        canonical.bots.club_challenger,
        legacy.bots.club_challenger,
      ),
      tournament_tactician: mergeBotRecords(
        canonical.bots.tournament_tactician,
        legacy.bots.tournament_tactician,
      ),
      strongest: mergeBotRecords(
        canonical.bots.strongest,
        legacy.bots.strongest,
      ),
      diego: mergeBotRecords(canonical.bots.diego, legacy.bots.diego),
      richard: mergeBotRecords(canonical.bots.richard, legacy.bots.richard),
      lloyd: mergeBotRecords(canonical.bots.lloyd, legacy.bots.lloyd),
    },
    settings: hasCanonicalSettings ? canonical.settings : legacy.settings,
  };
}

// =============================================================================
// LOAD / SAVE / RESET
// =============================================================================

let cachedSave: SquareOneSaveData | null = null;

function parseJsonSafe(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Reads the canonical save object (`square_one_chess_save`), gracefully
 * migrating and merging any legacy `square_one_chess_craft_progress_v1` data
 * when present. Never throws even when storage is blocked or corrupted.
 */
export function loadSaveData(): SquareOneSaveData {
  const canonicalRawStr = safeGetRaw(SAVE_STORAGE_KEY);
  const canonicalParsed = parseJsonSafe(canonicalRawStr);
  const hasValidCanonical = isPlainObject(canonicalParsed);

  const canonicalMissingSection =
    hasValidCanonical &&
    (!isPlainObject(canonicalParsed.progress) ||
      !isPlainObject(canonicalParsed.unlocks) ||
      !isPlainObject(canonicalParsed.bots) ||
      !isPlainObject(canonicalParsed.settings));

  const shouldCheckLegacy = !hasValidCanonical || canonicalMissingSection;
  const legacyRawStr = shouldCheckLegacy ? safeGetRaw(LEGACY_STORAGE_KEY) : null;
  const legacyParsed = shouldCheckLegacy ? parseJsonSafe(legacyRawStr) : null;
  const convertedLegacy = legacyParsed
    ? convertLegacySaveObject(legacyParsed)
    : null;

  let finalData: SquareOneSaveData;
  let needsPersist = false;

  if (hasValidCanonical && convertedLegacy) {
    const normalizedCanonical = normalizeSaveData(canonicalParsed);
    finalData = mergeSaveData(
      normalizedCanonical,
      convertedLegacy,
      canonicalParsed,
    );
    needsPersist = true;
  } else if (hasValidCanonical) {
    finalData = normalizeSaveData(canonicalParsed);
    if (canonicalMissingSection) {
      needsPersist = true;
    }
  } else if (convertedLegacy) {
    finalData = normalizeSaveData(convertedLegacy);
    needsPersist = true;
  } else {
    finalData = cachedSave ? normalizeSaveData(cachedSave) : createDefaultSaveData();
  }

  cachedSave = finalData;

  if (needsPersist) {
    const confirmedInLocalStorage = saveSaveData(finalData);
    // Clean legacy key ONLY once canonical save is confirmed written in real localStorage.
    if (confirmedInLocalStorage && legacyRawStr !== null) {
      safeRemoveRaw(LEGACY_STORAGE_KEY);
    }
  }

  return normalizeSaveData(finalData);
}

/**
 * Persists a normalized `SquareOneSaveData` object to `square_one_chess_save`
 * with an updated ISO timestamp. Returns `true` if verified in real `localStorage`,
 * or `false` if written to the in-memory fallback.
 */
export function saveSaveData(data: SquareOneSaveData): boolean {
  const normalized = normalizeSaveData({
    ...data,
    schemaVersion: SAVE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
  });
  cachedSave = normalized;
  try {
    const serialized = JSON.stringify(normalized);
    return safeSetRaw(SAVE_STORAGE_KEY, serialized);
  } catch {
    return false;
  }
}

/**
 * Imports a validated `SquareOneSaveData` object into active storage and
 * returns the normalized copy.
 */
export function importSaveData(data: SquareOneSaveData): SquareOneSaveData {
  const normalized = normalizeSaveData({
    ...data,
    schemaVersion: SAVE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
  });
  const confirmed = saveSaveData(normalized);
  if (confirmed) {
    safeRemoveRaw(LEGACY_STORAGE_KEY);
  }
  return normalizeSaveData(normalized);
}

/**
 * Wipes all player progress, unlocks (including seen rewards, seen glossary,
 * and `unlockAll`), and bot W/D/L records cleanly back to defaults.
 * Preserves audio mute preferences while resetting equipped cosmetics to `0★`
 * starter-safe defaults (`flat` / `sage` / `warm_studio`) so no locked theme
 * remains equipped after reset.
 */
export function resetAllProgress(options?: {
  preserveAudioSettings?: boolean;
}): SquareOneSaveData {
  const preserveAudio = options?.preserveAudioSettings ?? true;
  const current = cachedSave ?? createDefaultSaveData();
  const fresh = createDefaultSaveData();
  if (preserveAudio) {
    fresh.settings.sfxMuted = current.settings.sfxMuted;
    fresh.settings.musicMuted = current.settings.musicMuted;
    fresh.settings.audioMuted =
      fresh.settings.sfxMuted && fresh.settings.musicMuted;
    fresh.settings.soundEnabled = !fresh.settings.audioMuted;
    fresh.settings.botQuipsEnabled = current.settings.botQuipsEnabled !== false;
  }
  const confirmed = saveSaveData(fresh);
  if (confirmed) {
    safeRemoveRaw(LEGACY_STORAGE_KEY);
  }
  return normalizeSaveData(fresh);
}

// =============================================================================
// EXPORT, SAVE CODE ENCODE/DECODE, CLIPBOARD & STRICT VALIDATION
// =============================================================================

/** Pretty-printed JSON export string containing the validated `schemaVersion: 1` save. */
export function exportSaveJson(data?: SquareOneSaveData): string {
  const target = normalizeSaveData(data ?? cachedSave ?? loadSaveData());
  return JSON.stringify(target, null, 2);
}

/** Triggers a clean Blob file download named `square-one-save.json`. */
export function downloadSaveFile(data?: SquareOneSaveData): boolean {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') {
    return false;
  }
  try {
    const json = exportSaveJson(data);
    const blob = new Blob([json], {type: 'application/json;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = SAVE_DOWNLOAD_FILENAME;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore cleanup failures
      }
    }, 1000);
    return true;
  } catch {
    return false;
  }
}

function utf8ToBase64(text: string): string {
  if (typeof TextEncoder !== 'undefined' && typeof btoa === 'function') {
    const bytes = new TextEncoder().encode(text);
    const chunkSize = 0x8000;
    let binary = '';
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const slice = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode(...Array.from(slice));
    }
    return btoa(binary);
  }
  throw new Error('Base64 encoding unavailable in this environment.');
}

function base64ToUtf8(b64: string): string {
  if (typeof TextDecoder !== 'undefined' && typeof atob === 'function') {
    const clean = b64.replace(/\s+/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder('utf-8', {fatal: true}).decode(bytes);
  }
  throw new Error('Base64 decoding unavailable in this environment.');
}

/** Encodes a save object into a compact, clipboard-friendly `SQ1:` save code. */
export function encodeSaveCode(data?: SquareOneSaveData): string {
  const target = normalizeSaveData(data ?? cachedSave ?? loadSaveData());
  const compactJson = JSON.stringify(target);
  return `${SAVE_CODE_PREFIX}${utf8ToBase64(compactJson)}`;
}

/** Decodes a `SQ1:` prefixed base64 save code back into a JSON string. */
export function decodeSaveCode(code: string): string {
  const trimmed = code.trim();
  if (!trimmed.startsWith(SAVE_CODE_PREFIX)) {
    throw new Error(`Save code must begin with "${SAVE_CODE_PREFIX}".`);
  }
  const payload = trimmed.slice(SAVE_CODE_PREFIX.length).trim();
  if (!payload) {
    throw new Error('Save code is empty.');
  }
  return base64ToUtf8(payload);
}

/** Copies text to clipboard using `navigator.clipboard` with safe textarea fallback. */
export async function copySaveCodeToClipboard(code: string): Promise<boolean> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(code);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  if (typeof document === 'undefined') return false;
  let textarea: HTMLTextAreaElement | null = null;
  try {
    textarea = document.createElement('textarea');
    textarea.value = code;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '0';
    textarea.style.width = '1px';
    textarea.style.height = '1px';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus({preventScroll: true});
    textarea.select();
    textarea.setSelectionRange(0, code.length);
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    if (textarea && textarea.parentNode) {
      textarea.parentNode.removeChild(textarea);
    }
  }
}

function validateStringArrayField(value: unknown, label: string): string | null {
  if (value === undefined) return null;
  if (!Array.isArray(value)) return `"${label}" must be an array.`;
  for (const item of value) {
    if (typeof item !== 'string') {
      return `"${label}" contains a non-string entry.`;
    }
  }
  return null;
}

function validateBotRecordField(value: unknown, label: string): string | null {
  if (value === undefined) return null;
  if (!isPlainObject(value)) return `"${label}" must be an object.`;
  for (const key of ['wins', 'draws', 'losses'] as const) {
    const num = value[key];
    if (
      num !== undefined &&
      (typeof num !== 'number' || !Number.isFinite(num) || num < 0)
    ) {
      return `"${label}.${key}" must be a non-negative number.`;
    }
  }
  return null;
}

/**
 * Strictly parses & validates either raw JSON or a `SQ1:` encoded save code.
 * Never modifies the currently active save on invalid or corrupted input.
 */
export function validateAndParseSave(input: string): SaveValidationResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Please choose a .json save file or paste a save code first.',
    };
  }

  let jsonStr = trimmed;
  if (trimmed.startsWith(SAVE_CODE_PREFIX)) {
    try {
      jsonStr = decodeSaveCode(trimmed);
    } catch {
      return {
        ok: false,
        error: 'Invalid save code — your current progress was kept.',
      };
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonStr);
  } catch {
    return {
      ok: false,
      error: 'Invalid save file — your current progress was kept.',
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      error: 'Save data must be a valid JSON object — your current progress was kept.',
    };
  }

  const version = parsed.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return {
      ok: false,
      error: 'Missing or invalid save version — your current progress was kept.',
    };
  }

  if (version > SAVE_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `This save uses newer version v${version} (supported: v${SAVE_SCHEMA_VERSION}) — your current progress was kept.`,
    };
  }

  const hasAnySection =
    parsed.progress !== undefined ||
    parsed.unlocks !== undefined ||
    parsed.bots !== undefined ||
    parsed.settings !== undefined;
  if (!hasAnySection) {
    return {
      ok: false,
      error: 'Unrecognized save structure — your current progress was kept.',
    };
  }

  // Validate `progress` section shape
  if (parsed.progress !== undefined) {
    if (!isPlainObject(parsed.progress)) {
      return {
        ok: false,
        error: 'Corrupted progress section — your current progress was kept.',
      };
    }
    const p = parsed.progress;
    if (p.completed !== undefined) {
      if (!isPlainObject(p.completed)) {
        return {
          ok: false,
          error: 'Corrupted level records — your current progress was kept.',
        };
      }
      for (const [k, rec] of Object.entries(p.completed)) {
        if (!Number.isFinite(Number(k)) || !isPlainObject(rec)) {
          return {
            ok: false,
            error: 'Invalid level entry found — your current progress was kept.',
          };
        }
        if (
          typeof rec.stars !== 'number' ||
          !Number.isFinite(rec.stars) ||
          rec.stars < 0 ||
          rec.stars > 3
        ) {
          return {
            ok: false,
            error: 'Invalid star count in save — your current progress was kept.',
          };
        }
        if (
          rec.bestMoves !== undefined &&
          (typeof rec.bestMoves !== 'number' ||
            !Number.isFinite(rec.bestMoves) ||
            rec.bestMoves < 0)
        ) {
          return {
            ok: false,
            error: 'Invalid move count in save — your current progress was kept.',
          };
        }
        if (
          rec.bestScore !== undefined &&
          (typeof rec.bestScore !== 'number' ||
            !Number.isFinite(rec.bestScore) ||
            rec.bestScore < 0)
        ) {
          return {
            ok: false,
            error: 'Invalid score value in save — your current progress was kept.',
          };
        }
      }
    }
    if (p.completedVariations !== undefined) {
      if (!isPlainObject(p.completedVariations)) {
        return {
          ok: false,
          error: 'Corrupted variation data — your current progress was kept.',
        };
      }
      for (const [lessonKey, val] of Object.entries(p.completedVariations)) {
        const err = validateStringArrayField(
          val,
          `completedVariations.${lessonKey}`,
        );
        if (err) {
          return {
            ok: false,
            error: `${err} Your current progress was kept.`,
          };
        }
      }
    }
    if (
      p.highestUnlocked !== undefined &&
      (typeof p.highestUnlocked !== 'number' ||
        !Number.isFinite(p.highestUnlocked) ||
        p.highestUnlocked < 1)
    ) {
      return {
        ok: false,
        error: 'Invalid unlock counter — your current progress was kept.',
      };
    }
  }

  // Validate `unlocks` section shape
  if (parsed.unlocks !== undefined) {
    if (!isPlainObject(parsed.unlocks)) {
      return {
        ok: false,
        error: 'Corrupted unlocks section — your current progress was kept.',
      };
    }
    const u = parsed.unlocks;
    const rewardErr = validateStringArrayField(u.seenRewardIds, 'seenRewardIds');
    const glossaryErr = validateStringArrayField(
      u.seenGlossaryIds,
      'seenGlossaryIds',
    );
    if (rewardErr || glossaryErr) {
      return {
        ok: false,
        error: `${rewardErr ?? glossaryErr} Your current progress was kept.`,
      };
    }
    if (u.unlockAll !== undefined && typeof u.unlockAll !== 'boolean') {
      return {
        ok: false,
        error: 'Invalid unlockAll setting — your current progress was kept.',
      };
    }
  }

  // Validate `bots` section shape
  if (parsed.bots !== undefined) {
    if (!isPlainObject(parsed.bots)) {
      return {
        ok: false,
        error: 'Corrupted bot records — your current progress was kept.',
      };
    }
    const b = parsed.bots;
    for (const botId of ALL_SAVE_BOT_IDS) {
      const err = validateBotRecordField(b[botId], `bots.${botId}`);
      if (err) {
        return {
          ok: false,
          error: `${err} Your current progress was kept.`,
        };
      }
    }
  }

  // Validate `settings` section shape
  if (parsed.settings !== undefined) {
    if (!isPlainObject(parsed.settings)) {
      return {
        ok: false,
        error: 'Corrupted settings section — your current progress was kept.',
      };
    }
    const s = parsed.settings;
    for (const strKey of ['pieceSet', 'boardPalette', 'backdropId'] as const) {
      if (s[strKey] !== undefined && typeof s[strKey] !== 'string') {
        return {
          ok: false,
          error: `Invalid ${strKey} setting — your current progress was kept.`,
        };
      }
    }
    for (const boolKey of [
      'audioMuted',
      'soundEnabled',
      'sfxMuted',
      'musicMuted',
      'botQuipsEnabled',
    ] as const) {
      if (s[boolKey] !== undefined && typeof s[boolKey] !== 'boolean') {
        return {
          ok: false,
          error: `Invalid ${boolKey} setting — your current progress was kept.`,
        };
      }
    }
  }

  return {
    ok: true,
    data: normalizeSaveData(parsed),
  };
}

/** Computes concise live stats for display inside Settings -> Progress & Save Data. */
export function computeSaveSummaryStats(data: SquareOneSaveData): {
  totalStars: number;
  completedLevels: number;
  totalBotGames: number;
} {
  let totalStars = 0;
  let completedLevels = 0;
  for (const rec of Object.values(data.progress.completed)) {
    if (rec && rec.stars > 0) {
      completedLevels += 1;
      totalStars += Math.min(3, Math.round(rec.stars));
    }
  }
  const b = data.bots;
  let totalBotGames = 0;
  for (const botId of ALL_SAVE_BOT_IDS) {
    const rec = b[botId];
    totalBotGames += rec.wins + rec.draws + rec.losses;
  }

  return {totalStars, completedLevels, totalBotGames};
}
