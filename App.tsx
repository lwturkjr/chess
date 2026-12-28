// tslint:disable
/* eslint-disable */
import {
  ArrowLeft,
  Home,
  Info,
  Menu,
  Play,
  RotateCw,
  Settings,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import AppearanceModal, {
  ChessPieceIcon,
  StyleTriggerIcon,
} from './AppearanceModal';
import BeginnerBotsModal from './BeginnerBotsModal';
import BotMatchView from './BotMatchView';
import {
  ActiveMoveAnim,
  BoardRenderContext,
  DragVisualState,
  getBoardMetrics,
  IntroEnemyAnim,
  MOBILE_BOARD_CANVAS_SIZE,
  OpeningPieceAnim,
  OpeningSnapBackAnim,
  ParticleVfx,
  renderBoardScene,
  RippleVfx,
  SnapBackAnim,
  tileCenter,
} from './boardRenderer';
import ChapterMapHub, {ChapterRevealBanner} from './ChapterMapHub';
import ChessFieldGuideDrawer, {
  BookOpenIcon,
  FieldGuideTab,
} from './ChessFieldGuideDrawer';
import {
  ADVANCED_ENDGAMES_CHAPTER_ID,
  BotId,
  CLUB_READINESS_CHAPTER_ID,
  computeAdvancedEndgamesSummary,
  computeAllChapterSummaries,
  computeLevelScoreEarned,
  computeOpeningRepertoireSummary,
  computeTotalEarnedStars,
  getAllBotStats,
  getBotStats,
  getCompletedChapterIdSet,
  getCompletedVariations,
  getRecommendedPlayableLevel,
  getTotalBotStats,
  isLevelUnlocked,
  LevelProgressRecord,
  loadProgress,
  markVariationCompleted,
  OPENING_REPERTOIRE_CHAPTER_ID,
  pickSmartVariationId,
  recordBotMatchResult,
  saveDataToProgress,
  SavedProgress,
  saveProgress,
} from './chapterProgression';
import {Color} from './chessRules';
import {
  computeThreatSet,
  createInitialBoardState,
  getAllVerifiedPars,
  getLegalMoves,
  getVerifiedPar,
  isGoalReached,
  isSquareThreatened,
  LegalMove,
  LogicalBoardState,
  PromotablePiece,
  solveBoardBFS,
  SolverMove,
  squareName,
} from './chessEngine';
import {
  FINAL_MAIN_CAMPAIGN_LEVEL_NUMBER,
  getChapterMeta,
  getLevelByNumber,
  LEVELS,
  MAIN_CAMPAIGN_LEVEL_COUNT,
  PieceType,
  PuzzleLevel,
  TOTAL_LEVELS,
} from './chessLevels';
import {PieceSetId, preloadAllVectorPieceSets} from './chessPieceSets';
import {
  BACKDROP_THEMES,
  BackdropId,
  BOARD_PALETTES,
  BoardPaletteId,
  getConfig,
} from './constants';
import {
  buildDecodedNotationList,
  DecodedNotationEntry,
  getNewlyUnlockedGlossaryEntries,
  getPostLevelPracticalTip,
  getRealUnlockedGlossaryIds,
  getUnseenGlossaryCount,
  pickFeaturedDecodedMove,
} from './glossary';
import RewardsModal, {BonusModePreviewModal} from './RewardsModal';
import {
  BLOCKED_STORAGE_NOTICE_TEXT,
  getStorageMode,
  isStorageAvailable,
  SquareOneSaveData,
  StorageMode,
} from './saveManager';
import SettingsModal from './SettingsModal';
import {
  BEGINNER_BOTS_REQUIRED_STARS,
  BonusModePlaceholder,
  getEarnedRewardIds,
  getEffectiveBackdropId,
  getEffectiveBoardPalette,
  getEffectivePieceSet,
  getNewlyCrossedRewards,
  getRewardCategoryLabel,
  getUnseenUnlockedRewards,
  StarRewardItem,
} from './starRewards';
import {
  applyOpeningMove,
  boardToView,
  cloneOpeningBoard,
  createLessonInitialBoard,
  findLegalMoveByUci,
  getLessonTotalSteps,
  getOpeningLegalMoves,
  getOpeningLesson,
  isInsufficientMaterialDraw,
  isStalematePosition,
  OpeningBoardState,
  OpeningHintRecommendation,
  OpeningLegalMove,
  OpeningLessonSpec,
  OpeningStepContext,
  pieceAt,
  viewToBoard,
} from './openingEngine';
import {SpriteAnimationState} from './SpriteRenderer';
import {useOptimizedAssets} from './assetOptimizer';
import {
  CORE_ASSETS_MANIFEST,
  createSpriteRegistry,
  MUSIC_URLS,
  SpriteRegistry,
} from './spriteConfigs';
import {createTouchState, useTouchMode, useTouchReset} from './TouchControls';
import BackgroundMusic from './utils/BackgroundMusic';
import {
  createFixedStepper,
  gameAudio,
  GameState,
  MenuOverlay,
  prepareCanvas,
  useAutoFocus,
  useInput,
  useIsMobile,
  usePageVisibility,
} from './utils/helper';
import {
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
} from './utils/usePlayground';

interface CustomWindow extends Window {
  canHandleBackKey?: boolean;
}

interface UndoSnapshot {
  boardState: LogicalBoardState;
  movesUsed: number;
  score: number;
  puzzleMoveLog: string[];
  lastMove: {
    fromRow: number;
    fromCol: number;
    toRow: number;
    toCol: number;
  } | null;
}

interface OpeningUndoSnapshot {
  board: OpeningBoardState;
  stepIndex: number;
  branchId?: string;
  playerHistoryUci: string[];
  score: number;
  lastMove: {
    fromRow: number;
    fromCol: number;
    toRow: number;
    toCol: number;
  } | null;
  coachFeedback: {text: string; tone: 'tip' | 'praise' | 'hint'} | null;
}

interface OpeningSimState {
  lesson: OpeningLessonSpec;
  board: OpeningBoardState;
  flipped: boolean;
  allLegalMoves: OpeningLegalMove[];
  selectedSquare: {row: number; col: number} | null;
  selectedLegalMoves: OpeningLegalMove[];
  stepIndex: number;
  branchId?: string;
  mistakes: number;
  playerHistoryUci: string[];
  undoStack: OpeningUndoSnapshot[];
  moveAnim: OpeningPieceAnim | null;
  pendingAfterMove: (() => void) | null;
  snapBack: OpeningSnapBackAnim | null;
  coachFeedback: {text: string; tone: 'tip' | 'praise' | 'hint'} | null;
  hintRec: OpeningHintRecommendation | null;
  opponentReplyTimer: number;
  pendingReplyUci: string | null;
  pendingReplyPraise: string | null;
  completeAfterPendingReply: boolean;
  matedKingCoord: {row: number; col: number} | null;
  stalemateKingCoord: {row: number; col: number} | null;
  pendingCompleteTimer: number;
  pendingCompleteInfo: {
    row: number;
    col: number;
    isStalemateDraw: boolean;
    isInsufficientDraw?: boolean;
  } | null;
}

type ViewportLayoutMode = 'desktop' | 'mobile-portrait' | 'mobile-landscape';

interface MobileHudInfo {
  promptLabel: string;
  promptText: string;
  promptTone: 'neutral' | 'tip' | 'praise' | 'hint';
  ruleTip: string;
  targetsText: string;
  checklist?: {items: string[]; activeIdx: number};
}

function computeViewportLayoutMode(): ViewportLayoutMode {
  if (typeof window === 'undefined') return 'desktop';
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (vh <= 540) {
    return vw >= vh ? 'mobile-landscape' : 'mobile-portrait';
  }
  if (vw < 768 || vh > vw) {
    return 'mobile-portrait';
  }
  if (vw < 960) {
    return 'mobile-landscape';
  }
  return 'desktop';
}

function makeIdleAnim(offset = 0): SpriteAnimationState {
  return {
    currentAction: 'idle',
    currentFrame: offset % 16,
    timer: 0,
  };
}

const PIECE_SAN_LETTER: Record<PieceType, string> = {
  king: 'K',
  queen: 'Q',
  rook: 'R',
  bishop: 'B',
  knight: 'N',
  pawn: '',
};

/** Formats a single Ch. 1–6 puzzle move into accurate algebraic chess notation. */
function formatPuzzleMoveSan(
  piece: PieceType,
  fromRow: number,
  fromCol: number,
  toRow: number,
  toCol: number,
  boardSize: number,
  isCapture: boolean,
  isEnPassant?: boolean,
): string {
  const dest = squareName(toRow, toCol, boardSize);
  if (piece === 'pawn') {
    if (isCapture) {
      const fromFile = String.fromCharCode(97 + fromCol);
      return `${fromFile}x${dest}${isEnPassant ? ' e.p.' : ''}`;
    }
    return dest;
  }
  return `${PIECE_SAN_LETTER[piece]}${isCapture ? 'x' : ''}${dest}`;
}

/** Extracts player-only moves from an 8x8 lesson moveLog with authentic chess turn numbering. */
function extractOpeningPlayerMoves(
  moveLog: ReadonlyArray<{color: 'white' | 'black'; san: string}>,
  initialMoveCount: number,
  playerSide: 'white' | 'black',
): Array<{san: string; displayLabel: string}> {
  const result: Array<{san: string; displayLabel: string}> = [];
  if (moveLog.length === 0) return result;
  let moveNum = 1;
  for (let i = 0; i < moveLog.length; i++) {
    const entry = moveLog[i];
    if (i > 0 && entry.color === 'white') {
      moveNum += 1;
    }
    if (i >= initialMoveCount && entry.color === playerSide) {
      const prefix = entry.color === 'white' ? `${moveNum}.` : `${moveNum}...`;
      result.push({
        san: entry.san,
        displayLabel: `${prefix} ${entry.san}`,
      });
    }
  }
  return result;
}

function PostLevelStudyNotes({
  featuredMove,
  decodedMoves,
  practicalTip,
  expanded,
  onToggleExpand,
  onOpenNotationGuide,
}: {
  featuredMove?: DecodedNotationEntry | null;
  decodedMoves?: DecodedNotationEntry[];
  practicalTip?: string;
  expanded: boolean;
  onToggleExpand: () => void;
  onOpenNotationGuide: () => void;
}) {
  const hasMultipleMoves = (decodedMoves?.length ?? 0) > 1;
  if (!featuredMove && !practicalTip) return null;

  return (
    <div className="w-full flex flex-col gap-1.5 min-w-0">
      {/* Compact, Calm Post-Level Notation Breakdown Strip */}
      {featuredMove && (
        <div className="w-full rounded-xl bg-[#182221] border border-white/10 overflow-hidden">
          <div className="w-full px-2.5 py-2 flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (hasMultipleMoves) {
                  gameAudio.playCrispClick();
                  onToggleExpand();
                }
              }}
              aria-expanded={hasMultipleMoves ? expanded : undefined}
              aria-label={
                hasMultipleMoves
                  ? expanded
                    ? 'Collapse move notation breakdown'
                    : 'Expand move notation breakdown'
                  : `Move notation: ${featuredMove.san}`
              }
              className={`flex-1 min-w-0 flex items-center gap-2 text-left rounded-md transition-colors ${
                hasMultipleMoves ? 'cursor-pointer hover:bg-white/5 py-0.5 -my-0.5 px-0.5 -mx-0.5' : 'cursor-default'
              }`}>
              <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-[#2E7D73]/30 border border-[#4AB3A6]/45 font-mono-num text-[11px] font-bold text-[#F5F2EB] whitespace-nowrap">
                {featuredMove.san}
              </span>
              <span className="flex-1 min-w-0 text-[11px] text-[#CBE0DC] leading-snug truncate">
                {featuredMove.explanation}
              </span>
              {hasMultipleMoves && (
                <svg
                  width={13}
                  height={13}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  className={`shrink-0 text-[#8FA8A4] transition-transform ${
                    expanded ? 'rotate-180' : ''
                  }`}>
                  <path d="m6 9 6 6 6-6" />
                </svg>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onOpenNotationGuide();
              }}
              className="shrink-0 min-h-[28px] px-2 py-0.5 rounded-md bg-[#213331] hover:bg-[#2B4340] border border-[#4AB3A6]/40 text-[10px] font-bold text-[#7FE2D6] whitespace-nowrap transition-colors">
              Full Guide →
            </button>
          </div>

          {expanded && decodedMoves && decodedMoves.length > 1 && (
            <div className="border-t border-white/10 bg-[#131B1A] px-2.5 py-1.5 max-h-[116px] overflow-y-auto touch-auto flex flex-col gap-1">
              {decodedMoves.map((entry, idx) => (
                <div
                  key={`${entry.displayLabel}-${idx}`}
                  className="flex items-baseline gap-2 text-[11px] leading-snug min-w-0">
                  <span className="shrink-0 font-mono-num font-bold text-[#F2CF83] min-w-[54px] whitespace-nowrap">
                    {entry.displayLabel}
                  </span>
                  <span className="flex-1 min-w-0 text-[#C8DBD7]">
                    {entry.explanation}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* One-Line Contextual Practical Chess Habit */}
      {practicalTip && (
        <div className="w-full rounded-xl bg-[#1A2422] border border-[#E6B85C]/25 px-2.5 py-1.5 flex items-start gap-2 min-w-0 [@media(max-height:450px)]:hidden">
          <span
            aria-hidden="true"
            className="mt-0.5 w-4 h-4 rounded-full bg-[#E6B85C]/20 border border-[#E6B85C]/40 text-[#F2C96B] flex items-center justify-center shrink-0">
            <svg
              width={10}
              height={10}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round">
              <path d="M9 18h6" />
              <path d="M10 22h4" />
              <path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2h6c0-.8.4-1.5 1-2A7 7 0 0 0 12 2Z" />
            </svg>
          </span>
          <p className="flex-1 min-w-0 text-[11px] text-[#DCE6E3] leading-snug">
            {practicalTip}
          </p>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepperRef = useRef<ReturnType<typeof createFixedStepper>>();
  const spritesRef = useRef<SpriteRegistry | null>(null);
  if (!spritesRef.current) {
    spritesRef.current = createSpriteRegistry();
  }

  // Pre-verify exact BFS Par counts for all capture puzzles on mount
  const verifiedPars = useMemo(() => getAllVerifiedPars(), []);

  // --- GLOBAL PAUSE / MENU STATE ---
  const lastCancelRef = useRef(false);

  // --- PLAYGROUND SDK INTEGRATION ---
  const {sdk, isReady} = usePlayground();
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');

  // Persistent progression, piece set, board palette & backdrop theme
  const [progress, setProgress] = useState<SavedProgress>(loadProgress);
  const progressRef = useRef<SavedProgress>(progress);
  progressRef.current = progress;
  const unlockAll = Boolean(progress.unlockAll);
  const realTotalStars = useMemo(
    () => computeTotalEarnedStars(progress),
    [progress],
  );
  // Safe cosmetic fallbacks: when Unlock All is OFF, never render a locked cosmetic above earned stars
  const pieceSet = getEffectivePieceSet(
    progress.pieceSet,
    realTotalStars,
    unlockAll,
  );
  const boardPalette = getEffectiveBoardPalette(
    progress.boardPalette,
    realTotalStars,
    unlockAll,
  );
  const backdropId = getEffectiveBackdropId(
    progress.backdropId,
    realTotalStars,
    unlockAll,
  );
  const backdropTheme = BACKDROP_THEMES[backdropId];
  const palette = BOARD_PALETTES[boardPalette];
  const unseenRewardsCount = useMemo(
    () =>
      getUnseenUnlockedRewards(realTotalStars, progress.seenRewardIds).length,
    [realTotalStars, progress.seenRewardIds],
  );
  const effectiveCosmeticsRef = useRef({pieceSet, boardPalette, backdropId});
  effectiveCosmeticsRef.current = {pieceSet, boardPalette, backdropId};
  const playfieldBackdropStyle: React.CSSProperties = {
    backgroundColor: backdropTheme.outerBg,
    backgroundImage: backdropTheme.cssOverlayPattern
      ? `${backdropTheme.cssOverlayPattern}, ${backdropTheme.cssBackground}`
      : backdropTheme.cssBackground,
  };

  // --- OPTIMIZED ASSETS (downscaled offscreen canvases for backdrop, blocker & goal marker) ---
  const {assets, isReady: assetsReady} = useOptimizedAssets(CORE_ASSETS_MANIFEST);
  const isPageVisible = usePageVisibility();

  const canvasWidth = getConfig('baseCanvasWidth') as number;
  const canvasHeight = getConfig('baseCanvasHeight') as number;

  // Responsive layout mode: preserves desktop 100% untouched while giving mobile portrait & landscape dedicated layouts
  const [layoutMode, setLayoutMode] = useState<ViewportLayoutMode>(
    computeViewportLayoutMode,
  );
  const isBoardOnly = layoutMode !== 'desktop';
  const isBoardOnlyRef = useRef(isBoardOnly);
  isBoardOnlyRef.current = isBoardOnly;

  const activeCanvasWidth = isBoardOnly
    ? MOBILE_BOARD_CANVAS_SIZE
    : canvasWidth;
  const activeCanvasHeight = isBoardOnly
    ? MOBILE_BOARD_CANVAS_SIZE
    : canvasHeight;
  const activeCanvasSizeRef = useRef({
    w: activeCanvasWidth,
    h: activeCanvasHeight,
  });
  activeCanvasSizeRef.current = {w: activeCanvasWidth, h: activeCanvasHeight};

  const mobileBoardWrapRef = useRef<HTMLDivElement>(null);
  const [mobileBoardPx, setMobileBoardPx] = useState<number>(320);
  const [isTipExpanded, setIsTipExpanded] = useState(false);

  // Responsive mobile hint & touch mode tracking (no virtual pad)
  const isMobile = useIsMobile();
  const touchRef = useRef(createTouchState());
  const showTouchControls = useTouchMode(touchRef);

  // Pre-rasterize all 36 high-DPI vector piece bitmaps eagerly on mount
  useEffect(() => {
    preloadAllVectorPieceSets();
  }, []);

  // Overlay & settings states (Game Menu keeps primary gameState === 'PLAYING')
  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [isChapterMapOpen, setIsChapterMapOpen] = useState(false);
  const [isStyleModalOpen, setIsStyleModalOpen] = useState(false);
  const [isRewardsModalOpen, setIsRewardsModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState<boolean>(() =>
    isStorageAvailable(),
  );
  const [storageMode, setStorageMode] = useState<StorageMode>(() =>
    getStorageMode(),
  );
  const [storageNoticeDismissed, setStorageNoticeDismissed] = useState(false);
  const syncStorageStatus = useCallback(() => {
    setStorageAvailable(isStorageAvailable());
    setStorageMode(getStorageMode());
  }, []);
  const [isFieldGuideOpen, setIsFieldGuideOpen] = useState(false);
  const [fieldGuideInitialTab, setFieldGuideInitialTab] =
    useState<FieldGuideTab>('glossary');
  const [isNotationExpanded, setIsNotationExpanded] = useState(false);
  const levelClearCountRef = useRef<Record<string, number>>({});
  const lastPracticalTipRef = useRef<string | undefined>(undefined);
  const [activeBonusModePreview, setActiveBonusModePreview] =
    useState<BonusModePlaceholder | null>(null);
  const [isBeginnerBotsModalOpen, setIsBeginnerBotsModalOpen] = useState(false);
  const [lastSelectedBotId, setLastSelectedBotId] =
    useState<BotId>('curious_novice');
  const [activeBotMatch, setActiveBotMatch] = useState<{
    sessionKey: number;
    botId: BotId;
    playerColor: Color;
  } | null>(null);
  const botMatchSeqRef = useRef(1);
  const [newlyUnlockedChapterId, setNewlyUnlockedChapterId] = useState<
    number | null
  >(null);
  const [mapFocusChapterId, setMapFocusChapterId] = useState<number | null>(
    null,
  );
  const [openOrNonce, setOpenOrNonce] = useState(0);
  const [openAeNonce, setOpenAeNonce] = useState(0);
  const [mapRevealNonce, setMapRevealNonce] = useState(0);
  const [mapRevealBanner, setMapRevealBanner] =
    useState<ChapterRevealBanner | null>(null);
  const [sfxMuted, setSfxMuted] = useState<boolean>(() =>
    Boolean(progress.sfxMuted),
  );
  const [musicMuted, setMusicMuted] = useState<boolean>(() =>
    Boolean(progress.musicMuted),
  );
  const [botQuipsEnabled, setBotQuipsEnabled] = useState<boolean>(
    () => progress.botQuipsEnabled !== false,
  );
  const [assistOn, setAssistOn] = useState(false);

  // Promotion modal state
  const [pendingPromotion, setPendingPromotion] = useState<{
    toRow: number;
    toCol: number;
    capturedEnemyIndex: number | null;
    recommendedPiece?: PromotablePiece;
  } | null>(null);

  // Last clear summary for Level Complete / Victory overlays
  const [clearSummary, setClearSummary] = useState<{
    stars: number;
    movesUsed: number;
    par: number;
    mistakes?: number;
    isOpening?: boolean;
    isExam?: boolean;
    revealTag?: string;
    isStalemateDraw?: boolean;
    isInsufficientDraw?: boolean;
    isPositionDraw?: boolean;
    drawBadgeLabel?: string;
    openingSummary?: string;
    lessonId?: string;
    isMultiVariation?: boolean;
    completedVariationIds?: string[];
    totalVariations?: number;
    variations?: Array<{
      id: string;
      label: string;
      shortLabel?: string;
      subtitle?: string;
    }>;
    otherVariation?: {
      id: string;
      label: string;
      shortLabel?: string;
      subtitle?: string;
    } | null;
    pointsEarned: number;
    levelCode: string;
    levelTitle: string;
    isLastInChapter: boolean;
    didJustCompleteChapter: boolean;
    isChapterCompletion: boolean;
    chapterId: number;
    chapterName: string;
    chapterStars: 0 | 1 | 2 | 3;
    chapterScore: number;
    subStarsEarned: number;
    subStarsMax: number;
    allChapterCleared: boolean;
    nextChapterUnlocked: boolean;
    didJustUnlockNext: boolean;
    starsNeededForTwoStar: number;
    nextChapterName: string | null;
    newlyUnlockedRewards?: StarRewardItem[];
    newlyUnlockedGlossaryCount?: number;
    featuredMove?: DecodedNotationEntry | null;
    decodedMoves?: DecodedNotationEntry[];
    practicalTip?: string;
  } | null>(null);
  const clearSummaryRef = useRef(clearSummary);
  clearSummaryRef.current = clearSummary;

  // Failure reason for calm Out of Moves / Deadlock modal
  const [failReason, setFailReason] = useState<string>(
    'Out of moves before clearing all targets.',
  );

  // Live HUD mirrors (synchronized with verified BFS Par from frame 0)
  const [hudMoves, setHudMoves] = useState(0);
  const [hudMoveLimit, setHudMoveLimit] = useState(
    () =>
      (verifiedPars[1] ?? LEVELS[0].par) +
      (getConfig('extraMovesAllowance') as number),
  );
  const [hudPar, setHudPar] = useState(() => verifiedPars[1] ?? LEVELS[0].par);
  const [hudOpeningStep, setHudOpeningStep] = useState(1);
  const [hudOpeningTotal, setHudOpeningTotal] = useState(3);
  const [hudOpeningMistakes, setHudOpeningMistakes] = useState(0);
  const [hudVariationId, setHudVariationId] = useState<string | undefined>(
    undefined,
  );
  const [hudMoveLog, setHudMoveLog] = useState<
    Array<{color: 'white' | 'black'; san: string}>
  >([]);
  const moveLogScrollRef = useRef<HTMLDivElement>(null);
  const mobileMoveLogScrollRef = useRef<HTMLDivElement>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [mobileHud, setMobileHud] = useState<MobileHudInfo>(() => ({
    promptLabel: 'GOAL',
    promptText: LEVELS[0].objective,
    promptTone: 'neutral',
    ruleTip: LEVELS[0].ruleTip,
    targetsText: `${LEVELS[0].enemies.length}/${LEVELS[0].enemies.length} left`,
  }));

  // Keep scrollable HUD move-history strips anchored to the latest move
  useEffect(() => {
    const el = moveLogScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
    const mobileEl = mobileMoveLogScrollRef.current;
    if (mobileEl) {
      mobileEl.scrollLeft = mobileEl.scrollWidth;
      mobileEl.scrollTop = mobileEl.scrollHeight;
    }
  }, [hudMoveLog, layoutMode]);

  const moveLogPairs = useMemo(() => {
    const pairs: Array<{num: number; white?: string; black?: string}> = [];
    if (hudMoveLog.length === 0) return pairs;
    let moveNum = 1;
    let idx = 0;
    if (hudMoveLog[0].color === 'black') {
      pairs.push({num: 1, white: '...', black: hudMoveLog[0].san});
      idx = 1;
      moveNum = 2;
    }
    for (; idx < hudMoveLog.length; idx += 2) {
      pairs.push({
        num: moveNum,
        white: hudMoveLog[idx]?.san,
        black: hudMoveLog[idx + 1]?.san,
      });
      moveNum += 1;
    }
    return pairs;
  }, [hudMoveLog]);

  const assistOnRef = useRef(assistOn);
  assistOnRef.current = assistOn;

  const isGameMenuOpenRef = useRef(isGameMenuOpen);
  isGameMenuOpenRef.current = isGameMenuOpen;

  const isModalBlockingRef = useRef(false);
  isModalBlockingRef.current =
    isGameMenuOpen ||
    isHowToPlayOpen ||
    isChapterMapOpen ||
    isStyleModalOpen ||
    isRewardsModalOpen ||
    isSettingsModalOpen ||
    isFieldGuideOpen ||
    isBeginnerBotsModalOpen ||
    activeBotMatch !== null ||
    activeBonusModePreview !== null ||
    pendingPromotion !== null;

  // Initialize default audio volumes and apply persisted mute state
  useEffect(() => {
    gameAudio.setVolume(getConfig('defaultSfxVolume') as number);
    gameAudio.setMuted(Boolean(progressRef.current.sfxMuted));
  }, []);

  // Do not remove: Playground save/resume
  const {initialLevel, initialScore, persistenceEnabled, autoStartPending} =
    usePlaygroundResume({
      isReady,
      assetsReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START') {
          initGame();
        }
      },
    });

  const startLevel = Math.max(1, Math.min(initialLevel, TOTAL_LEVELS));
  const startScore = initialScore;

  const levelStartScoreRef = useRef(startScore);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
    moves: 0,
  });

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  useTouchReset(touchRef, gameState.status, showTouchControls, isGameMenuOpen);

  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
    }
  }, [gameState.level]);

  useEffect(() => {
    if (gameState.status === 'VICTORY') {
      runWonRef.current = true;
    }
  }, [gameState.status]);

  // Win / Loss Audio Stingers tied to gameState.status
  useEffect(() => {
    if (gameState.status === 'GAME_OVER') {
      gameAudio.playDefeatMotif();
    } else if (gameState.status === 'VICTORY') {
      gameAudio.playVictoryFanfare();
    } else if (gameState.status === 'LEVEL_COMPLETE') {
      gameAudio.playLevelUpStinger();
    }
  }, [gameState.status]);

  useEffect(() => {
    const canHandleBackKey =
      gameState.status !== 'START' ||
      isHowToPlayOpen ||
      isChapterMapOpen ||
      isStyleModalOpen ||
      isRewardsModalOpen ||
      isSettingsModalOpen ||
      isFieldGuideOpen ||
      isBeginnerBotsModalOpen ||
      activeBotMatch !== null ||
      activeBonusModePreview !== null ||
      isGameMenuOpen;
    (window as CustomWindow).canHandleBackKey = canHandleBackKey;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'PLAYGROUND_CAN_HANDLE_BACK_KEY',
          value: canHandleBackKey,
        },
        '*',
      );
    }
  }, [
    gameState.status,
    isHowToPlayOpen,
    isChapterMapOpen,
    isStyleModalOpen,
    isRewardsModalOpen,
    isSettingsModalOpen,
    isFieldGuideOpen,
    isBeginnerBotsModalOpen,
    activeBotMatch,
    activeBonusModePreview,
    isGameMenuOpen,
  ]);

  const inputRef = useInput(canvasRef, true, {
    width: canvasWidth,
    height: canvasHeight,
  });
  void inputRef;

  // --- High-Frequency Mutable Simulation State (useRef for 60 FPS smoothness) ---
  const initialLvlObj = getLevelByNumber(startLevel);
  const simRef = useRef<{
    level: PuzzleLevel;
    boardState: LogicalBoardState;
    legalMoves: LegalMove[];
    verifiedPar: number;
    movesUsed: number;
    moveLimit: number;
    puzzleMoveLog: string[];
    undoStack: UndoSnapshot[];
    goalAnim: SpriteAnimationState;
    moveAnim: ActiveMoveAnim | null;
    snapBack: SnapBackAnim | null;
    pendingAfterMove: (() => void) | null;
    introAnim: IntroEnemyAnim | null;
    drag: DragVisualState;
    hoverTile: {row: number; col: number} | null;
    selectPulse: number;
    activePointerId: number | null;
    pointerDownOnPlayer: boolean;
    pointerStartX: number;
    pointerStartY: number;
    cursor: {row: number; col: number; visible: boolean};
    hintMove: SolverMove | null;
    hintBanner: string | null;
    errorTile: {row: number; col: number; ttl: number} | null;
    lastMove: {
      fromRow: number;
      fromCol: number;
      toRow: number;
      toCol: number;
    } | null;
    lastTrail: {
      fromRow: number;
      fromCol: number;
      toRow: number;
      toCol: number;
      ttl: number;
    } | null;
    ripples: RippleVfx[];
    particles: ParticleVfx[];
    time: number;
    opening: OpeningSimState | null;
  }>({
    level: initialLvlObj,
    boardState: createInitialBoardState(initialLvlObj),
    legalMoves: getLegalMoves(
      initialLvlObj,
      createInitialBoardState(initialLvlObj),
    ),
    verifiedPar: getVerifiedPar(initialLvlObj),
    movesUsed: 0,
    moveLimit:
      getVerifiedPar(initialLvlObj) +
      (getConfig('extraMovesAllowance') as number),
    puzzleMoveLog: [],
    undoStack: [],
    goalAnim: makeIdleAnim(0),
    moveAnim: null,
    snapBack: null,
    pendingAfterMove: null,
    introAnim: null,
    drag: {
      active: false,
      pressed: false,
      isTouch: false,
      pointerX: 0,
      pointerY: 0,
      hoverRow: -1,
      hoverCol: -1,
    },
    hoverTile: null,
    selectPulse: 0,
    activePointerId: null,
    pointerDownOnPlayer: false,
    pointerStartX: 0,
    pointerStartY: 0,
    cursor: {
      row: initialLvlObj.playerStart.row,
      col: initialLvlObj.playerStart.col,
      visible: false,
    },
    hintMove: null,
    hintBanner: null,
    errorTile: null,
    lastMove: null,
    lastTrail: null,
    ripples: [],
    particles: [],
    time: 0,
    opening: null,
  });

  // Compute dynamic move limit based on Par + Config + Assist toggle
  const computeMoveLimit = useCallback((par: number, useAssist: boolean) => {
    const extra = getConfig('extraMovesAllowance') as number;
    const assistBonus = useAssist ? (getConfig('assistExtraMoves') as number) : 0;
    return par + extra + assistBonus;
  }, []);

  // Recompute move limit cleanly if player toggles Assist mid-level
  useEffect(() => {
    const sim = simRef.current;
    const nextLimit = computeMoveLimit(sim.verifiedPar, assistOn);
    sim.moveLimit = nextLimit;
    setHudMoveLimit(nextLimit);
  }, [assistOn, computeMoveLimit]);

  const syncMobileHud = useCallback(() => {
    const sim = simRef.current;
    if (sim.opening) {
      const op = sim.opening;
      const {lesson} = op;
      const stepCtx: OpeningStepContext = {
        stepIndex: op.stepIndex,
        board: op.board,
        playerHistoryUci: op.playerHistoryUci,
        playerSide: lesson.playerSide,
        branchId: op.branchId,
      };
      const activeTotalSteps = getLessonTotalSteps(lesson, stepCtx);
      const isExam = Boolean(lesson.isExamLesson);
      const sideText =
        lesson.playerSide === 'black' ? 'Black to move' : 'White to move';
      const activePrompt = isExam
        ? 'Find the best move.'
        : (lesson.getStepPrompt?.(stepCtx) ??
          lesson.stepPrompts?.[
            Math.min(op.stepIndex, (lesson.stepPrompts?.length ?? 1) - 1)
          ] ??
          lesson.motto);
      const checklistItems = lesson.getChecklist
        ? lesson.getChecklist(stepCtx)
        : lesson.checklist;
      const checklistIdx = lesson.getChecklistIndex
        ? lesson.getChecklistIndex(op.stepIndex, stepCtx)
        : op.stepIndex;

      let promptLabel = isExam
        ? `MOVE ${Math.min(activeTotalSteps, op.stepIndex + 1)}`
        : `STEP ${Math.min(activeTotalSteps, op.stepIndex + 1)}`;
      let promptText = activePrompt;
      let promptTone: MobileHudInfo['promptTone'] = 'neutral';

      if (op.coachFeedback) {
        const isTip = op.coachFeedback.tone === 'tip';
        const isPraise = op.coachFeedback.tone === 'praise';
        const isStalemate =
          !isExam &&
          isTip &&
          op.coachFeedback.text.toLowerCase().includes('stalemate');
        promptLabel = isExam
          ? isTip
            ? 'TRY AGAIN'
            : isPraise
              ? 'GOOD MOVE'
              : 'HINT'
          : isStalemate
            ? 'STALEMATE'
            : isTip
              ? 'COACH TIP'
              : isPraise
                ? op.stalemateKingCoord
                  ? '½–½ DRAW'
                  : lesson.isEndgameLesson
                    ? 'GREAT ENDGAME'
                    : lesson.isTacticsLesson
                      ? 'GREAT TACTIC'
                      : lesson.isCheckmateLesson || lesson.isRepertoireLesson
                        ? 'GOOD MOVE'
                        : 'GOOD PRINCIPLE'
                : 'HINT';
        promptText = isExam && !isTip && !isPraise
          ? 'Consider the highlighted move.'
          : op.coachFeedback.text;
        promptTone = op.coachFeedback.tone;
      } else if (op.pendingReplyUci) {
        promptLabel = 'OPPONENT';
        promptText = 'Opponent responding...';
        promptTone = 'neutral';
      }

      setMobileHud({
        promptLabel,
        promptText,
        promptTone,
        ruleTip: isExam
          ? `${sideText}. Find the best continuation.`
          : lesson.getCoreIdea
            ? lesson.getCoreIdea(stepCtx)
            : lesson.motto,
        targetsText: sideText,
        checklist: {items: checklistItems, activeIdx: checklistIdx},
      });
      return;
    }

    const {level, boardState} = sim;
    let remainingTargets = 0;
    for (let i = 0; i < level.enemies.length; i++) {
      if ((boardState.aliveMask & (1 << i)) !== 0) remainingTargets += 1;
    }
    const targetsText =
      level.mode === 'GOAL'
        ? `Goal ${squareName(
            level.goalSquares?.[0]?.row ?? 0,
            level.goalSquares?.[0]?.col ?? 0,
            level.boardSize,
          ).toUpperCase()}`
        : `${remainingTargets}/${level.enemies.length} left`;

    if (sim.hintBanner) {
      setMobileHud({
        promptLabel: 'HINT',
        promptText: sim.hintBanner,
        promptTone: 'hint',
        ruleTip: level.ruleTip,
        targetsText,
      });
    } else {
      setMobileHud({
        promptLabel: 'GOAL',
        promptText: level.objective,
        promptTone: 'neutral',
        ruleTip: level.ruleTip,
        targetsText,
      });
    }
  }, []);

  // Track viewport layout mode & measure maximized square chessboard cleanly on resize/orientation change
  useEffect(() => {
    const handleResize = () => {
      setLayoutMode(computeViewportLayoutMode());
      const sim = simRef.current;
      if (sim.drag.active || sim.pointerDownOnPlayer) {
        sim.activePointerId = null;
        sim.pointerDownOnPlayer = false;
        sim.drag.active = false;
        sim.drag.pressed = false;
        sim.drag.hoverRow = -1;
        sim.drag.hoverCol = -1;
      }
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  useEffect(() => {
    if (!isBoardOnly) return;
    const measure = () => {
      const el = mobileBoardWrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const style = window.getComputedStyle(el);
      const padX =
        (parseFloat(style.paddingLeft) || 0) +
        (parseFloat(style.paddingRight) || 0);
      const padY =
        (parseFloat(style.paddingTop) || 0) +
        (parseFloat(style.paddingBottom) || 0);
      const innerW = Math.max(0, rect.width - padX);
      const innerH = Math.max(0, rect.height - padY);
      const side = Math.floor(Math.max(180, Math.min(innerW, innerH)));
      setMobileBoardPx((prev) => (prev === side ? prev : side));
    };
    measure();
    const raf = requestAnimationFrame(measure);
    const el = mobileBoardWrapRef.current;
    const ro =
      typeof ResizeObserver !== 'undefined' && el
        ? new ResizeObserver(measure)
        : null;
    if (ro && el) ro.observe(el);
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, [isBoardOnly, layoutMode, gameState.level, gameState.status]);

  const spawnCaptureVfx = useCallback(
    (row: number, col: number, color: string, isGold = false) => {
      const sim = simRef.current;
      const metrics = getBoardMetrics(
        sim.level.boardSize,
        isBoardOnlyRef.current,
      );
      const vCoords = sim.opening
        ? boardToView(row, col, sim.opening.flipped)
        : {vRow: row, vCol: col};
      const c = tileCenter(metrics, vCoords.vRow, vCoords.vCol);
      sim.ripples.push({
        x: c.x,
        y: c.y,
        radius: metrics.tileSize * 0.14,
        maxRadius: metrics.tileSize * 0.72,
        color,
        alpha: 0.85,
        ttl: 0.42,
        maxTtl: 0.42,
      });
      const count = isGold ? 16 : 11;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
        const speed = 55 + Math.random() * 95;
        sim.particles.push({
          x: c.x,
          y: c.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: isGold ? 4.5 : 3.5,
          color: i % 2 === 0 ? color : '#F5F2EB',
          ttl: 0.38 + Math.random() * 0.16,
          maxTtl: 0.54,
        });
      }
    },
    [],
  );

  // Centralized Level Loader & State Reset
  const loadPuzzleLevel = useCallback(
    (
      levelNum: number,
      scoreValue: number,
      nextStatus: GameState['status'],
      preferredBranchId?: string,
    ) => {
      const clamped = Math.max(1, Math.min(TOTAL_LEVELS, levelNum));
      const lvl = getLevelByNumber(clamped);
      const initBoard = createInitialBoardState(lvl);
      const exactPar = getVerifiedPar(lvl);
      const limit = computeMoveLimit(exactPar, assistOnRef.current);

      const sim = simRef.current;
      sim.level = lvl;
      sim.boardState = initBoard;
      sim.legalMoves = getLegalMoves(lvl, initBoard);
      sim.verifiedPar = exactPar;
      sim.movesUsed = 0;
      sim.moveLimit = limit;
      sim.puzzleMoveLog = [];
      sim.undoStack = [];
      sim.goalAnim = makeIdleAnim(0);
      sim.moveAnim = null;
      sim.snapBack = null;
      sim.pendingAfterMove = null;
      sim.drag = {
        active: false,
        pressed: false,
        isTouch: false,
        pointerX: 0,
        pointerY: 0,
        hoverRow: -1,
        hoverCol: -1,
      };
      sim.hoverTile = null;
      sim.selectPulse = 0;
      sim.activePointerId = null;
      sim.pointerDownOnPlayer = false;
      if (canvasRef.current) {
        canvasRef.current.style.cursor = 'default';
      }
      sim.cursor = {
        row: lvl.playerStart.row,
        col: lvl.playerStart.col,
        visible: false,
      };
      sim.hintMove = null;
      sim.hintBanner = null;
      sim.errorTile = null;
      sim.lastMove = null;
      sim.lastTrail = null;
      sim.ripples = [];
      sim.particles = [];

      if (lvl.enPassantIntro) {
        sim.introAnim = {
          enemyIndex: lvl.enPassantIntro.enemyIndex,
          fromRow: lvl.enPassantIntro.fromRow,
          fromCol: lvl.enPassantIntro.fromCol,
          toRow: lvl.enPassantIntro.toRow,
          toCol: lvl.enPassantIntro.toCol,
          elapsed: 0,
          duration: 0.42,
        };
      } else {
        sim.introAnim = null;
      }

      // Initialize Opening Principles multi-piece state if this is a Chapter 7 lesson
      if (lvl.mode === 'OPENING' && lvl.openingLessonId) {
        const lesson = getOpeningLesson(lvl.openingLessonId);
        if (lesson) {
          const opBoard = createLessonInitialBoard(lesson);
          const flipped = lesson.playerSide === 'black';
          const allLegal = getOpeningLegalMoves(opBoard, lesson.playerSide);
          const lastEntry =
            opBoard.moveLog.length > 0
              ? opBoard.moveLog[opBoard.moveLog.length - 1]
              : null;
          let introMoveAnim: OpeningPieceAnim | null = null;
          let introAfterMove: (() => void) | null = null;
          if (lastEntry && lastEntry.uci.length >= 4) {
            const fc = lastEntry.uci.charCodeAt(0) - 97;
            const fr = 8 - parseInt(lastEntry.uci[1], 10);
            const tc = lastEntry.uci.charCodeAt(2) - 97;
            const tr = 8 - parseInt(lastEntry.uci[3], 10);
            sim.lastMove = {fromRow: fr, fromCol: fc, toRow: tr, toCol: tc};
            if (lesson.animateLastInitialMove) {
              const movedPiece = pieceAt(opBoard.pieces, tr, tc);
              if (movedPiece) {
                introMoveAnim = {
                  pieceId: movedPiece.id,
                  color: movedPiece.color,
                  piece: movedPiece.type,
                  fromRow: fr,
                  fromCol: fc,
                  toRow: tr,
                  toCol: tc,
                  elapsed: 0,
                  duration: 0.36,
                  isKnight: movedPiece.type === 'knight',
                  isCapture: false,
                };
                sim.lastTrail = {
                  fromRow: fr,
                  fromCol: fc,
                  toRow: tr,
                  toCol: tc,
                  ttl: 0.55,
                };
                introAfterMove = () => {
                  gameAudio.playFootstepWood();
                };
              }
            }
          }
          const hasPreferredVariation =
            preferredBranchId &&
            lesson.variations?.some((v) => v.id === preferredBranchId);
          const initialBranchId = hasPreferredVariation
            ? preferredBranchId
            : lesson.initialBranchId;
          const initialTotalSteps = getLessonTotalSteps(lesson, {
            stepIndex: 0,
            board: opBoard,
            playerHistoryUci: [],
            playerSide: lesson.playerSide,
            branchId: initialBranchId,
          });
          sim.opening = {
            lesson,
            board: opBoard,
            flipped,
            allLegalMoves: allLegal,
            selectedSquare: null,
            selectedLegalMoves: [],
            stepIndex: 0,
            branchId: initialBranchId,
            mistakes: 0,
            playerHistoryUci: [],
            undoStack: [],
            moveAnim: introMoveAnim,
            pendingAfterMove: introAfterMove,
            snapBack: null,
            coachFeedback: null,
            hintRec: null,
            opponentReplyTimer: 0,
            pendingReplyUci: null,
            pendingReplyPraise: null,
            completeAfterPendingReply: false,
            matedKingCoord: null,
            stalemateKingCoord: null,
            pendingCompleteTimer: 0,
            pendingCompleteInfo: null,
          };
          sim.cursor = {
            row: flipped ? 1 : 6,
            col: 4,
            visible: false,
          };
          setHudOpeningStep(1);
          setHudOpeningTotal(initialTotalSteps);
          setHudOpeningMistakes(0);
          setHudVariationId(initialBranchId);
          setHudMoveLog(
            opBoard.moveLog.map((m) => ({color: m.color, san: m.san})),
          );
        } else {
          sim.opening = null;
          setHudVariationId(undefined);
          setHudMoveLog([]);
        }
      } else {
        sim.opening = null;
        setHudVariationId(undefined);
        setHudMoveLog([]);
      }

      setHudMoves(0);
      setHudMoveLimit(limit);
      setHudPar(exactPar);
      setCanUndo(false);
      setIsTipExpanded(false);
      setIsNotationExpanded(false);
      setPendingPromotion(null);
      setClearSummary(null);
      setMapFocusChapterId(null);
      setMapRevealBanner(null);
      setIsGameMenuOpen(false);
      setIsHowToPlayOpen(false);
      setIsChapterMapOpen(false);
      syncMobileHud();

      setGameState((prev) => ({
        ...prev,
        status: nextStatus,
        level: clamped,
        score: scoreValue,
        moves: 0,
      }));
    },
    [computeMoveLimit, syncMobileHud],
  );

  // Smart variation picker used when entering or replaying multi-variation drills (e.g. 12-2, 12-12)
  const resolveSmartBranchForLevel = useCallback(
    (
      levelNum: number,
      prog: SavedProgress,
      explicitBranchId?: string,
    ): string | undefined => {
      if (explicitBranchId) return explicitBranchId;
      const lvl = getLevelByNumber(levelNum);
      if (!lvl.openingLessonId) return undefined;
      const lesson = getOpeningLesson(lvl.openingLessonId);
      if (
        !lesson?.smartVariationRotation ||
        !lesson.variations ||
        lesson.variations.length < 2
      ) {
        return undefined;
      }
      return pickSmartVariationId(
        lesson.variations,
        getCompletedVariations(prog, lesson.id),
      );
    },
    [],
  );

  // --- Core Game Lifecycle (Preserving Playground Save/Resume Contract) ---
  const startRun = useCallback(
    (level: number, score: number, preferredBranchId?: string) => {
      const clamped = Math.max(1, Math.min(TOTAL_LEVELS, level));
      levelStartScoreRef.current = score;
      prevLevelRef.current = clamped;
      runWonRef.current = false;
      loadPuzzleLevel(clamped, score, 'PLAYING', preferredBranchId);
      if (sdk) {
        sdk.startGame();
      }
    },
    [loadPuzzleLevel, sdk],
  );

  const initGame = useCallback(() => {
    if (persistenceEnabled && !runWonRef.current) {
      const branchId = resolveSmartBranchForLevel(
        gameStateRef.current.level,
        progressRef.current,
      );
      startRun(gameStateRef.current.level, levelStartScoreRef.current, branchId);
    } else {
      startRun(1, 0);
    }
  }, [startRun, persistenceEnabled, resolveSmartBranchForLevel]);

  const resetGame = useCallback(() => {
    startRun(1, 0);
  }, [startRun]);

  // Strictly restart the exact current sub-level & active variation (never falling back to 1-1 or switching lines)
  const handleRetryCurrentLevel = useCallback(() => {
    const currentLevelNum =
      simRef.current.level?.levelNumber ?? gameStateRef.current.level;
    const activeBranch = simRef.current.opening?.branchId;
    startRun(currentLevelNum, levelStartScoreRef.current, activeBranch);
  }, [startRun]);

  // --- PLAYGROUND SDK SCORE & LIFECYCLE REPORTING ---
  usePlaygroundGameLifecycle(gameState, sdk);

  // Auto-start when ?autoplay is in the URL
  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      assetsReady &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      initGame();
    }
  }, [initGame, assetsReady]);

  // Post-move win / deadlock / out-of-moves evaluation
  const evaluateBoardOutcome = useCallback(() => {
    const sim = simRef.current;
    const {level, boardState, movesUsed, moveLimit, verifiedPar} = sim;

    // 1. Check Victory / Sub-Level Clear
    if (isGoalReached(level, boardState)) {
      const stars =
        movesUsed <= verifiedPar ? 3 : movesUsed <= verifiedPar + 1 ? 2 : 1;
      const clearPts = getConfig('scoreLevelClear') as number;
      const parBonus = getConfig('scoreParBonus') as number;
      const bonus =
        stars === 3 ? parBonus : stars === 2 ? Math.round(parBonus * 0.5) : 0;
      const earned = clearPts + bonus;
      const nextScore = gameStateRef.current.score + earned;

      // Persist best stars, best score & compute chapter unlock progression
      const prevProgress = progressRef.current;
      const prevSummaries = computeAllChapterSummaries(prevProgress);
      const existing = prevProgress.completed[level.levelNumber];
      const levelTotalScore = computeLevelScoreEarned(level, stars);
      const nextRec: LevelProgressRecord = {
        stars: Math.max(existing?.stars ?? 0, stars),
        bestMoves:
          existing !== undefined
            ? Math.min(existing.bestMoves, movesUsed)
            : movesUsed,
        bestScore: Math.max(existing?.bestScore ?? 0, levelTotalScore),
      };
      const updatedProgress: SavedProgress = {
        ...prevProgress,
        completed: {
          ...prevProgress.completed,
          [level.levelNumber]: nextRec,
        },
        highestUnlocked: Math.max(
          prevProgress.highestUnlocked,
          Math.min(TOTAL_LEVELS, level.levelNumber + 1),
        ),
      };
      const nextSummaries = computeAllChapterSummaries(updatedProgress);
      const newlyUnlockedRewards = getNewlyCrossedRewards(
        prevSummaries.totalStarsEarned,
        nextSummaries.totalStarsEarned,
      );
      const prevClearedChapters = getCompletedChapterIdSet(prevProgress);
      const nextClearedChapters = getCompletedChapterIdSet(updatedProgress);
      const newlyUnlockedGlossaryCount = getNewlyUnlockedGlossaryEntries(
        prevClearedChapters,
        nextClearedChapters,
      ).length;

      const prevCh = prevSummaries.chapters.find(
        (c) => c.chapter.id === level.chapterId,
      );
      const nextCh = nextSummaries.chapters.find(
        (c) => c.chapter.id === level.chapterId,
      );
      const chapterSubLevels = nextCh?.subLevels ?? [];
      const isLastInChapter =
        chapterSubLevels.length > 0 &&
        chapterSubLevels[chapterSubLevels.length - 1].levelNumber ===
          level.levelNumber;
      const didJustCompleteChapter =
        !prevCh?.allCleared && Boolean(nextCh?.allCleared);

      let nextChapterUnlocked = false;
      let didJustUnlockNext = false;
      let nextChapterName: string | null = null;

      const curChIdx = prevSummaries.chapters.findIndex(
        (c) => c.chapter.id === level.chapterId,
      );
      if (curChIdx >= 0 && curChIdx < prevSummaries.chapters.length - 1) {
        const prevNext = prevSummaries.chapters[curChIdx + 1];
        const curNext = nextSummaries.chapters[curChIdx + 1];
        nextChapterName = curNext?.chapter.name ?? null;
        nextChapterUnlocked = Boolean(curNext?.isUnlocked);
        didJustUnlockNext =
          !prevNext?.isUnlocked && Boolean(curNext?.isUnlocked);
        if (didJustUnlockNext && curNext) {
          setNewlyUnlockedChapterId(curNext.chapter.id);
        }
      }

      const isChapterCompletion =
        isLastInChapter || didJustCompleteChapter || didJustUnlockNext;

      progressRef.current = updatedProgress;
      saveProgress(updatedProgress);
      syncStorageStatus();
      setProgress(updatedProgress);

      const decodedMoves = buildDecodedNotationList(
        sim.puzzleMoveLog.map((san, idx) => ({
          san,
          displayLabel: `${idx + 1}. ${san}`,
        })),
      );
      const featuredMove = pickFeaturedDecodedMove(decodedMoves);
      const prevClearCount = levelClearCountRef.current[level.code] ?? 0;
      levelClearCountRef.current[level.code] = prevClearCount + 1;
      const practicalTip = getPostLevelPracticalTip(
        level.code,
        level.chapterId,
        prevClearCount,
        lastPracticalTipRef.current,
      );
      lastPracticalTipRef.current = practicalTip;

      setIsNotationExpanded(false);
      setClearSummary({
        stars,
        movesUsed,
        par: verifiedPar,
        pointsEarned: earned,
        levelCode: level.code,
        levelTitle: level.title,
        isLastInChapter,
        didJustCompleteChapter,
        isChapterCompletion,
        chapterId: level.chapterId,
        chapterName: nextCh?.chapter.name ?? prevCh?.chapter.name ?? '',
        chapterStars: nextCh?.chapterStars ?? 0,
        chapterScore: nextCh?.chapterScore ?? 0,
        subStarsEarned: nextCh?.subStarsEarned ?? 0,
        subStarsMax: nextCh?.subStarsMax ?? 9,
        allChapterCleared: Boolean(nextCh?.allCleared),
        nextChapterUnlocked,
        didJustUnlockNext,
        starsNeededForTwoStar: nextCh?.starsNeededForTwoStar ?? 0,
        nextChapterName,
        newlyUnlockedRewards,
        newlyUnlockedGlossaryCount,
        featuredMove,
        decodedMoves,
        practicalTip,
      });

      spawnCaptureVfx(
        boardState.playerRow,
        boardState.playerCol,
        BOARD_PALETTES[effectiveCosmeticsRef.current.boardPalette].accentGold,
        true,
      );

      // Final main campaign level (Club Readiness 12-8 / level 102) ends directly in VICTORY
      if (level.levelNumber === FINAL_MAIN_CAMPAIGN_LEVEL_NUMBER) {
        setGameState((prev) => ({
          ...prev,
          status: 'VICTORY',
          score: nextScore,
          moves: movesUsed,
        }));
      } else {
        setGameState((prev) => ({
          ...prev,
          status: 'LEVEL_COMPLETE',
          score: nextScore,
          moves: movesUsed,
        }));
      }
      return;
    }

    // 2. Check Out of Moves
    if (movesUsed >= moveLimit) {
      setFailReason(
        `Used all ${moveLimit} moves (Par ${verifiedPar}). Undo a step or retry!`,
      );
      setGameState((prev) => ({
        ...prev,
        status: 'GAME_OVER',
        moves: movesUsed,
      }));
      return;
    }

    // 3. Check Deadlock (0 legal moves remaining)
    const nextLegal = getLegalMoves(level, boardState);
    sim.legalMoves = nextLegal;
    if (nextLegal.length === 0) {
      setFailReason(
        'No legal moves remain from this square. Undo a step or retry!',
      );
      setGameState((prev) => ({
        ...prev,
        status: 'GAME_OVER',
        moves: movesUsed,
      }));
    }
  }, [spawnCaptureVfx]);

  // Execute a verified legal move with smooth glide / knight arc (or crisp settle from drag drop)
  const executeLegalMove = useCallback(
    (
      move: LegalMove,
      dropFrom?: {x: number; y: number; startLiftY: number},
    ) => {
      const sim = simRef.current;
      if (sim.moveAnim || sim.introAnim || isModalBlockingRef.current) return;
      if (gameStateRef.current.status !== 'PLAYING') return;

      // Save snapshot for unlimited instant Undo
      sim.undoStack.push({
        boardState: {
          ...sim.boardState,
          enPassant: sim.boardState.enPassant
            ? {...sim.boardState.enPassant}
            : null,
        },
        movesUsed: sim.movesUsed,
        score: gameStateRef.current.score,
        puzzleMoveLog: [...sim.puzzleMoveLog],
        lastMove: sim.lastMove ? {...sim.lastMove} : null,
      });
      setCanUndo(true);

      const fromRow = sim.boardState.playerRow;
      const fromCol = sim.boardState.playerCol;
      const movingPiece = sim.boardState.playerPiece;
      const isKnight = movingPiece === 'knight';
      const durationMs = dropFrom
        ? 90
        : isKnight
          ? (getConfig('knightArcDurationMs') as number)
          : (getConfig('slideDurationMs') as number);

      const recommendedPromo =
        sim.hintMove &&
        sim.hintMove.toRow === move.row &&
        sim.hintMove.toCol === move.col
          ? sim.hintMove.promoteTo
          : undefined;

      // Clear active hint, snap-back & drag state
      sim.hintMove = null;
      sim.hintBanner = null;
      sim.snapBack = null;
      sim.drag.active = false;
      sim.drag.pressed = false;
      sim.activePointerId = null;
      sim.pointerDownOnPlayer = false;

      if (move.isCapture) {
        gameAudio.playCoinPickup();
      } else {
        if (isKnight) {
          gameAudio.playFootstepStone();
        } else {
          gameAudio.playFootstepWood();
        }
      }

      sim.lastMove = {
        fromRow,
        fromCol,
        toRow: move.row,
        toCol: move.col,
      };
      sim.lastTrail = {
        fromRow,
        fromCol,
        toRow: move.row,
        toCol: move.col,
        ttl: 0.45,
      };

      sim.moveAnim = {
        fromRow,
        fromCol,
        toRow: move.row,
        toCol: move.col,
        piece: movingPiece,
        elapsed: 0,
        duration: durationMs / 1000,
        isKnight,
        isCapture: move.isCapture,
        fromX: dropFrom?.x,
        fromY: dropFrom?.y,
        startLiftY: dropFrom?.startLiftY,
      };

      sim.pendingAfterMove = () => {
        const nextMask =
          move.capturedEnemyIndex !== null
            ? sim.boardState.aliveMask & ~(1 << move.capturedEnemyIndex)
            : sim.boardState.aliveMask;

        const nextMovesUsed = sim.movesUsed + 1;
        let nextScore = gameStateRef.current.score;
        if (move.isCapture) {
          nextScore += getConfig('scorePerCapture') as number;
          const capTarget =
            move.isEnPassant && move.capturedEnemyIndex !== null
              ? sim.level.enemies[move.capturedEnemyIndex]
              : {row: move.row, col: move.col};
          spawnCaptureVfx(
            capTarget.row,
            capTarget.col,
            BOARD_PALETTES[progressRef.current.boardPalette].captureRing,
          );
        }

        sim.puzzleMoveLog.push(
          formatPuzzleMoveSan(
            movingPiece,
            fromRow,
            fromCol,
            move.row,
            move.col,
            sim.level.boardSize,
            move.isCapture,
            move.isEnPassant,
          ),
        );
        sim.boardState = {
          playerRow: move.row,
          playerCol: move.col,
          playerPiece: movingPiece,
          canDoubleStep: false,
          enPassant: null,
          aliveMask: nextMask,
        };
        sim.movesUsed = nextMovesUsed;
        sim.cursor.row = move.row;
        sim.cursor.col = move.col;
        setHudMoves(nextMovesUsed);
        setGameState((prev) => ({
          ...prev,
          score: nextScore,
          moves: nextMovesUsed,
        }));

        if (move.triggersPromotion) {
          gameAudio.playConfirmSelect();
          syncMobileHud();
          setPendingPromotion({
            toRow: move.row,
            toCol: move.col,
            capturedEnemyIndex: move.capturedEnemyIndex,
            recommendedPiece: recommendedPromo,
          });
          return;
        }

        sim.legalMoves = getLegalMoves(sim.level, sim.boardState);
        syncMobileHud();
        evaluateBoardOutcome();
      };
    },
    [evaluateBoardOutcome, spawnCaptureVfx, syncMobileHud],
  );

  // Record & celebrate completion of an interactive 8x8 lesson (Ch. 5 Castling, Ch. 7-10)
  const completeOpeningLesson = useCallback(
    (
      finalRow: number,
      finalCol: number,
      isStalemateDraw = false,
      isInsufficientDraw = false,
    ) => {
      const sim = simRef.current;
      const op = sim.opening;
      if (!op) return;
      const {level} = sim;
      const {lesson, mistakes} = op;

      const stars = mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;
      const clearPts = getConfig('scoreLevelClear') as number;
      const parBonus = getConfig('scoreParBonus') as number;
      const bonus =
        stars === 3 ? parBonus : stars === 2 ? Math.round(parBonus * 0.5) : 0;
      const earned = clearPts + bonus;
      const nextScore = gameStateRef.current.score + earned;

      const completedSteps = Math.max(1, op.stepIndex);
      const prevProgress = progressRef.current;
      const prevSummaries = computeAllChapterSummaries(prevProgress);
      const existing = prevProgress.completed[level.levelNumber];
      const levelTotalScore = computeLevelScoreEarned(level, stars);
      const nextRec: LevelProgressRecord = {
        stars: Math.max(existing?.stars ?? 0, stars),
        bestMoves:
          existing !== undefined
            ? Math.min(existing.bestMoves, completedSteps + mistakes)
            : completedSteps + mistakes,
        bestScore: Math.max(existing?.bestScore ?? 0, levelTotalScore),
      };
      let updatedProgress: SavedProgress = {
        ...prevProgress,
        completed: {
          ...prevProgress.completed,
          [level.levelNumber]: nextRec,
        },
        highestUnlocked: Math.max(
          prevProgress.highestUnlocked,
          Math.min(TOTAL_LEVELS, level.levelNumber + 1),
        ),
      };
      const lessonVariations = lesson.variations ?? [];
      const isMultiVariation = lessonVariations.length > 1;
      if (isMultiVariation && op.branchId) {
        updatedProgress = markVariationCompleted(
          updatedProgress,
          lesson.id,
          op.branchId,
        );
      }
      const completedVariationIds = isMultiVariation
        ? getCompletedVariations(updatedProgress, lesson.id)
        : [];
      const uncompletedVariations = isMultiVariation
        ? lessonVariations.filter((v) => !completedVariationIds.includes(v.id))
        : [];
      const otherVariation =
        isMultiVariation &&
        ((lessonVariations.length === 2 &&
          uncompletedVariations.length === 1) ||
          (lessonVariations.length > 2 && uncompletedVariations.length > 0))
          ? uncompletedVariations[0]
          : null;
      const nextSummaries = computeAllChapterSummaries(updatedProgress);
      const newlyUnlockedRewards = getNewlyCrossedRewards(
        prevSummaries.totalStarsEarned,
        nextSummaries.totalStarsEarned,
      );
      const isOrModule = level.chapterId === OPENING_REPERTOIRE_CHAPTER_ID;
      const isAeModule = level.chapterId === ADVANCED_ENDGAMES_CHAPTER_ID;
      const isBonusModule = isOrModule || isAeModule;
      const prevClearedChapters = getCompletedChapterIdSet(prevProgress);
      const nextClearedChapters = getCompletedChapterIdSet(updatedProgress);
      const newlyUnlockedGlossaryCount = getNewlyUnlockedGlossaryEntries(
        prevClearedChapters,
        nextClearedChapters,
      ).length;
      const prevCh = isOrModule
        ? computeOpeningRepertoireSummary(prevProgress)
        : isAeModule
          ? computeAdvancedEndgamesSummary(prevProgress)
          : prevSummaries.chapters.find(
              (c) => c.chapter.id === level.chapterId,
            );
      const nextCh = isOrModule
        ? computeOpeningRepertoireSummary(updatedProgress)
        : isAeModule
          ? computeAdvancedEndgamesSummary(updatedProgress)
          : nextSummaries.chapters.find(
              (c) => c.chapter.id === level.chapterId,
            );
      const chapterSubLevels = nextCh?.subLevels ?? [];
      const isLastInChapter =
        chapterSubLevels.length > 0 &&
        chapterSubLevels[chapterSubLevels.length - 1].levelNumber ===
          level.levelNumber;
      const didJustCompleteChapter =
        !prevCh?.allCleared && Boolean(nextCh?.allCleared);

      let nextChapterUnlocked = false;
      let didJustUnlockNext = false;
      let nextChapterName: string | null = null;

      if (!isBonusModule) {
        const curChIdx = prevSummaries.chapters.findIndex(
          (c) => c.chapter.id === level.chapterId,
        );
        if (curChIdx >= 0 && curChIdx < prevSummaries.chapters.length - 1) {
          const prevNext = prevSummaries.chapters[curChIdx + 1];
          const curNext = nextSummaries.chapters[curChIdx + 1];
          nextChapterName = curNext?.chapter.name ?? null;
          nextChapterUnlocked = Boolean(curNext?.isUnlocked);
          didJustUnlockNext =
            !prevNext?.isUnlocked && Boolean(curNext?.isUnlocked);
          if (didJustUnlockNext && curNext) {
            setNewlyUnlockedChapterId(curNext.chapter.id);
          }
        }
      }

      const isChapterCompletion =
        isLastInChapter || didJustCompleteChapter || didJustUnlockNext;

      progressRef.current = updatedProgress;
      saveProgress(updatedProgress);
      syncStorageStatus();
      setProgress(updatedProgress);

      const rawPlayerMoves = extractOpeningPlayerMoves(
        op.board.moveLog,
        lesson.initialMoves.length,
        lesson.playerSide,
      );
      const decodedMoves = buildDecodedNotationList(rawPlayerMoves);
      const featuredMove = pickFeaturedDecodedMove(decodedMoves);
      const prevClearCount = levelClearCountRef.current[level.code] ?? 0;
      levelClearCountRef.current[level.code] = prevClearCount + 1;
      const practicalTip = getPostLevelPracticalTip(
        level.code,
        level.chapterId,
        prevClearCount,
        lastPracticalTipRef.current,
      );
      lastPracticalTipRef.current = practicalTip;

      setIsNotationExpanded(false);
      setClearSummary({
        stars,
        movesUsed: completedSteps,
        par: completedSteps,
        mistakes,
        isOpening: true,
        isExam: Boolean(lesson.isExamLesson),
        revealTag: lesson.revealTag ?? level.revealTag,
        isStalemateDraw,
        isInsufficientDraw,
        isPositionDraw: Boolean(lesson.winByDraw),
        drawBadgeLabel: lesson.drawBadgeText,
        openingSummary: lesson.isExamLesson ? undefined : op.coachFeedback?.text,
        lessonId: lesson.id,
        isMultiVariation,
        completedVariationIds,
        totalVariations: lessonVariations.length,
        variations: isMultiVariation ? lessonVariations : undefined,
        otherVariation,
        pointsEarned: earned,
        levelCode: level.code,
        levelTitle: lesson.title,
        isLastInChapter,
        didJustCompleteChapter,
        isChapterCompletion,
        chapterId: level.chapterId,
        chapterName: nextCh?.chapter.name ?? prevCh?.chapter.name ?? '',
        chapterStars: nextCh?.chapterStars ?? 0,
        chapterScore: nextCh?.chapterScore ?? 0,
        subStarsEarned: nextCh?.subStarsEarned ?? 0,
        subStarsMax: nextCh?.subStarsMax ?? 15,
        allChapterCleared: Boolean(nextCh?.allCleared),
        nextChapterUnlocked,
        didJustUnlockNext,
        starsNeededForTwoStar: nextCh?.starsNeededForTwoStar ?? 0,
        nextChapterName,
        newlyUnlockedRewards,
        newlyUnlockedGlossaryCount,
        featuredMove,
        decodedMoves,
        practicalTip,
      });

      spawnCaptureVfx(
        finalRow,
        finalCol,
        BOARD_PALETTES[effectiveCosmeticsRef.current.boardPalette].accentGold,
        true,
      );

      if (level.levelNumber === FINAL_MAIN_CAMPAIGN_LEVEL_NUMBER) {
        setGameState((prev) => ({
          ...prev,
          status: 'VICTORY',
          score: nextScore,
          moves: completedSteps,
        }));
      } else {
        setGameState((prev) => ({
          ...prev,
          status: 'LEVEL_COMPLETE',
          score: nextScore,
          moves: completedSteps,
        }));
      }
    },
    [spawnCaptureVfx],
  );

  // Execute a player move in Chapter 7 Opening Principles (validates principle, animates piece + castling rook + auto-reply!)
  const executeOpeningPlayerMove = useCallback(
    (
      move: OpeningLegalMove,
      dropFrom?: {x: number; y: number; startLiftY: number},
    ) => {
      const sim = simRef.current;
      const op = sim.opening;
      if (
        !op ||
        op.moveAnim ||
        op.pendingReplyUci ||
        op.pendingCompleteInfo ||
        isModalBlockingRef.current ||
        gameStateRef.current.status !== 'PLAYING'
      ) {
        return;
      }

      const movingPiece = pieceAt(op.board.pieces, move.fromRow, move.fromCol);
      if (!movingPiece) return;

      const evalRes = op.lesson.evaluateMove(
        {
          stepIndex: op.stepIndex,
          board: op.board,
          playerHistoryUci: op.playerHistoryUci,
          playerSide: op.lesson.playerSide,
          branchId: op.branchId,
        },
        move,
      );

      // Clear active drag state
      sim.drag.active = false;
      sim.drag.pressed = false;
      sim.activePointerId = null;
      sim.pointerDownOnPlayer = false;

      if (!evalRes.accepted) {
        // Gentle Coach Tip + snap-back without locking the player out!
        op.mistakes += 1;
        setHudOpeningMistakes(op.mistakes);
        const rawTip =
          evalRes.coachTip ??
          (op.lesson.isEndgameLesson
            ? 'Try a move that follows this endgame technique!'
            : op.lesson.isCheckmateLesson
              ? 'Try a move that follows this checkmate pattern!'
              : 'Try a move that follows this lesson’s opening principle!');
        const finalTip =
          (op.lesson.isCheckmateLesson ||
            (op.lesson.isEndgameLesson && !op.lesson.winByStalemateDraw)) &&
          move.isStalemate &&
          !rawTip.toLowerCase().includes('stalemate')
            ? `Stalemate trap! Playing ${move.san} leaves your opponent with no legal moves and no check (a draw)! ${rawTip}`
            : rawTip;
        op.coachFeedback = {
          text: finalTip,
          tone: 'tip',
        };
        sim.errorTile = {row: move.toRow, col: move.toCol, ttl: 0.34};
        gameAudio.playErrorBuzz();
        syncMobileHud();

        const metrics = getBoardMetrics(8, isBoardOnlyRef.current);
        const destView = boardToView(move.toRow, move.toCol, op.flipped);
        const destCenter = tileCenter(metrics, destView.vRow, destView.vCol);
        op.snapBack = {
          pieceId: movingPiece.id,
          fromX: dropFrom ? dropFrom.x : destCenter.x,
          fromY: dropFrom ? dropFrom.y : destCenter.y,
          toRow: move.fromRow,
          toCol: move.fromCol,
          elapsed: 0,
          duration: 0.2,
          startLiftY: dropFrom ? dropFrom.startLiftY : 8,
        };
        return;
      }

      // Accepted principled move! Save undo snapshot cleanly before mutating
      op.undoStack.push({
        board: cloneOpeningBoard(op.board),
        stepIndex: op.stepIndex,
        branchId: op.branchId,
        playerHistoryUci: [...op.playerHistoryUci],
        score: gameStateRef.current.score,
        lastMove: sim.lastMove ? {...sim.lastMove} : null,
        coachFeedback: op.coachFeedback ? {...op.coachFeedback} : null,
      });
      setCanUndo(true);

      op.selectedSquare = null;
      op.selectedLegalMoves = [];
      op.hintRec = null;
      op.snapBack = null;
      if (evalRes.praise) {
        op.coachFeedback = {text: evalRes.praise, tone: 'praise'};
      }

      const isKnight = move.pieceType === 'knight';
      const durationMs = dropFrom
        ? 95
        : move.isCastle
          ? 230
          : isKnight
            ? (getConfig('knightArcDurationMs') as number)
            : (getConfig('slideDurationMs') as number);

      if (move.isCapture) {
        gameAudio.playCoinPickup();
      } else if (move.isCastle || move.promotesTo) {
        gameAudio.playConfirmSelect();
      } else if (isKnight) {
        gameAudio.playFootstepStone();
      } else {
        gameAudio.playFootstepWood();
      }

      let castleRookAnim: OpeningPieceAnim['castleRook'] = undefined;
      if (move.isCastle && move.rookFrom && move.rookTo) {
        const rook = pieceAt(op.board.pieces, move.rookFrom.row, move.rookFrom.col);
        if (rook) {
          castleRookAnim = {
            pieceId: rook.id,
            fromRow: move.rookFrom.row,
            fromCol: move.rookFrom.col,
            toRow: move.rookTo.row,
            toCol: move.rookTo.col,
          };
        }
      }

      sim.lastMove = {
        fromRow: move.fromRow,
        fromCol: move.fromCol,
        toRow: move.toRow,
        toCol: move.toCol,
      };
      sim.lastTrail = {
        fromRow: move.fromRow,
        fromCol: move.fromCol,
        toRow: move.toRow,
        toCol: move.toCol,
        ttl: 0.45,
      };

      op.moveAnim = {
        pieceId: movingPiece.id,
        color: movingPiece.color,
        piece: movingPiece.type,
        fromRow: move.fromRow,
        fromCol: move.fromCol,
        toRow: move.toRow,
        toCol: move.toCol,
        elapsed: 0,
        duration: durationMs / 1000,
        isKnight,
        isCapture: move.isCapture,
        fromX: dropFrom?.x,
        fromY: dropFrom?.y,
        startLiftY: dropFrom?.startLiftY,
        castleRook: castleRookAnim,
      };

      op.pendingAfterMove = () => {
        const curOp = simRef.current.opening;
        if (!curOp) return;
        curOp.board = applyOpeningMove(curOp.board, move);
        curOp.playerHistoryUci.push(move.uci);
        curOp.stepIndex += 1;
        if (evalRes.nextBranchId !== undefined) {
          curOp.branchId = evalRes.nextBranchId;
          setHudVariationId(evalRes.nextBranchId);
        }
        const activeTotalSteps = getLessonTotalSteps(curOp.lesson, {
          stepIndex: curOp.stepIndex,
          board: curOp.board,
          playerHistoryUci: curOp.playerHistoryUci,
          playerSide: curOp.lesson.playerSide,
          branchId: curOp.branchId,
        });
        setHudMoveLog(
          curOp.board.moveLog.map((m) => ({color: m.color, san: m.san})),
        );

        const stepBonus = getConfig('scorePerCapture') as number;
        const nextScore = gameStateRef.current.score + stepBonus;
        setHudOpeningTotal(activeTotalSteps);
        setHudOpeningStep(
          Math.min(activeTotalSteps, curOp.stepIndex + 1),
        );
        setGameState((prev) => ({
          ...prev,
          score: nextScore,
          moves: curOp.stepIndex,
        }));

        spawnCaptureVfx(
          move.toRow,
          move.toCol,
          move.isCastle || move.promotesTo
            ? BOARD_PALETTES[progressRef.current.boardPalette].accentGold
            : BOARD_PALETTES[progressRef.current.boardPalette].accentTeal,
          Boolean(move.isCastle || move.promotesTo),
        );

        if (evalRes.completeAfterReply && evalRes.replyUci) {
          curOp.pendingReplyUci = evalRes.replyUci;
          curOp.pendingReplyPraise = evalRes.replyPraise ?? null;
          curOp.completeAfterPendingReply = true;
          curOp.opponentReplyTimer = 0.36;
          syncMobileHud();
          return;
        }

        if (evalRes.isComplete || curOp.stepIndex >= activeTotalSteps) {
          const isInsuffDraw =
            Boolean(curOp.lesson.isEndgameLesson) &&
            isInsufficientMaterialDraw(curOp.board);
          if (move.isCheckmate) {
            const enemySide =
              curOp.lesson.playerSide === 'white' ? 'black' : 'white';
            const matedKing = curOp.board.pieces.find(
              (p) => p.color === enemySide && p.type === 'king',
            );
            if (matedKing) {
              curOp.matedKingCoord = {
                row: matedKing.row,
                col: matedKing.col,
              };
              spawnCaptureVfx(
                matedKing.row,
                matedKing.col,
                '#E85E4A',
                true,
              );
            }
          } else if (curOp.lesson.winByDraw || isInsuffDraw) {
            const enemySide =
              curOp.lesson.playerSide === 'white' ? 'black' : 'white';
            const drawKing = curOp.board.pieces.find(
              (p) => p.color === enemySide && p.type === 'king',
            );
            if (drawKing) {
              curOp.stalemateKingCoord = {
                row: drawKing.row,
                col: drawKing.col,
              };
              spawnCaptureVfx(
                drawKing.row,
                drawKing.col,
                '#6ED4AD',
                true,
              );
            }
          }
          completeOpeningLesson(move.toRow, move.toCol, false, isInsuffDraw);
          return;
        }

        if (evalRes.replyUci) {
          curOp.pendingReplyUci = evalRes.replyUci;
          curOp.pendingReplyPraise = evalRes.replyPraise ?? null;
          curOp.completeAfterPendingReply = false;
          curOp.opponentReplyTimer = 0.32;
          syncMobileHud();
        } else {
          curOp.pendingReplyPraise = null;
          curOp.completeAfterPendingReply = false;
          curOp.allLegalMoves = getOpeningLegalMoves(
            curOp.board,
            curOp.lesson.playerSide,
          );
          syncMobileHud();
        }
      };
    },
    [completeOpeningLesson, spawnCaptureVfx, syncMobileHud],
  );

  // Confirm Pawn Promotion choice
  const handleSelectPromotion = useCallback(
    (chosen: PromotablePiece) => {
      const sim = simRef.current;
      if (sim.puzzleMoveLog.length > 0) {
        const lastIdx = sim.puzzleMoveLog.length - 1;
        sim.puzzleMoveLog[lastIdx] =
          `${sim.puzzleMoveLog[lastIdx]}=${PIECE_SAN_LETTER[chosen]}`;
      }
      sim.boardState = {
        ...sim.boardState,
        playerPiece: chosen,
      };
      sim.legalMoves = getLegalMoves(sim.level, sim.boardState);
      setPendingPromotion(null);
      gameAudio.playLevelUpStinger();
      spawnCaptureVfx(
        sim.boardState.playerRow,
        sim.boardState.playerCol,
        BOARD_PALETTES[progressRef.current.boardPalette].accentGold,
        true,
      );
      syncMobileHud();
      evaluateBoardOutcome();
    },
    [evaluateBoardOutcome, spawnCaptureVfx, syncMobileHud],
  );

  // Unlimited Instant Undo (works during active play AND from Out of Moves modal!)
  const handleUndo = useCallback(() => {
    const sim = simRef.current;
    if (sim.opening) {
      const op = sim.opening;
      if (op.moveAnim) return;
      if (op.undoStack.length === 0) {
        gameAudio.playErrorBuzz();
        return;
      }
      const snap = op.undoStack.pop()!;
      op.board = snap.board;
      op.stepIndex = snap.stepIndex;
      op.branchId = snap.branchId;
      op.playerHistoryUci = snap.playerHistoryUci;
      op.pendingReplyUci = null;
      op.pendingReplyPraise = null;
      op.completeAfterPendingReply = false;
      op.opponentReplyTimer = 0;
      op.pendingCompleteTimer = 0;
      op.pendingCompleteInfo = null;
      op.selectedSquare = null;
      op.selectedLegalMoves = [];
      op.hintRec = null;
      op.coachFeedback = snap.coachFeedback ? {...snap.coachFeedback} : null;
      op.snapBack = null;
      op.matedKingCoord = null;
      op.stalemateKingCoord = null;
      op.allLegalMoves = getOpeningLegalMoves(op.board, op.lesson.playerSide);
      sim.lastMove = snap.lastMove;
      sim.lastTrail = null;
      const restoredTotalSteps = getLessonTotalSteps(op.lesson, {
        stepIndex: op.stepIndex,
        board: op.board,
        playerHistoryUci: op.playerHistoryUci,
        playerSide: op.lesson.playerSide,
        branchId: op.branchId,
      });
      setHudOpeningTotal(restoredTotalSteps);
      setHudOpeningStep(Math.min(restoredTotalSteps, op.stepIndex + 1));
      setHudVariationId(op.branchId);
      setHudMoveLog(op.board.moveLog.map((m) => ({color: m.color, san: m.san})));
      setCanUndo(op.undoStack.length > 0);
      syncMobileHud();
      setGameState((prev) => ({
        ...prev,
        status: 'PLAYING',
        score: snap.score,
        moves: op.stepIndex,
      }));
      gameAudio.playConfirmSelect();
      return;
    }
    if (sim.moveAnim || sim.introAnim) return;
    if (sim.undoStack.length === 0) {
      gameAudio.playErrorBuzz();
      return;
    }
    const snap = sim.undoStack.pop()!;
    sim.boardState = snap.boardState;
    sim.movesUsed = snap.movesUsed;
    sim.puzzleMoveLog = [...snap.puzzleMoveLog];
    sim.legalMoves = getLegalMoves(sim.level, sim.boardState);
    sim.snapBack = null;
    sim.errorTile = null;
    sim.hintMove = null;
    sim.hintBanner = null;
    sim.lastMove = snap.lastMove;
    sim.lastTrail = null;
    sim.cursor.row = snap.boardState.playerRow;
    sim.cursor.col = snap.boardState.playerCol;
    setPendingPromotion(null);
    setHudMoves(snap.movesUsed);
    setCanUndo(sim.undoStack.length > 0);
    syncMobileHud();
    setGameState((prev) => ({
      ...prev,
      status: 'PLAYING',
      score: snap.score,
      moves: snap.movesUsed,
    }));
    gameAudio.playConfirmSelect();
  }, [syncMobileHud]);

  // One-Tap Instant Reset (always restarts the exact current sub-level & active variation)
  const handleResetLevel = useCallback(() => {
    gameAudio.playCrispClick();
    const currentLevelNum =
      simRef.current.level?.levelNumber ?? gameStateRef.current.level;
    const activeBranch = simRef.current.opening?.branchId;
    if (gameStateRef.current.status !== 'PLAYING') {
      startRun(currentLevelNum, levelStartScoreRef.current, activeBranch);
    } else {
      loadPuzzleLevel(
        currentLevelNum,
        levelStartScoreRef.current,
        'PLAYING',
        activeBranch,
      );
    }
  }, [loadPuzzleLevel, startRun]);

  // Replay from Level Complete modal (smartly rotates Stage 12-2 variations based on completion!)
  const handleReplayFromComplete = useCallback(() => {
    gameAudio.playCrispClick();
    const currentLevelNum =
      simRef.current.level?.levelNumber ?? gameStateRef.current.level;
    const nextBranch = resolveSmartBranchForLevel(
      currentLevelNum,
      progressRef.current,
    );
    startRun(currentLevelNum, levelStartScoreRef.current, nextBranch);
  }, [resolveSmartBranchForLevel, startRun]);

  // Jump straight into the uncompleted variation from the Level Complete modal
  const handlePlayOtherVariation = useCallback(
    (variationId: string) => {
      gameAudio.playConfirmSelect();
      const currentLevelNum =
        simRef.current.level?.levelNumber ?? gameStateRef.current.level;
      startRun(currentLevelNum, levelStartScoreRef.current, variationId);
    },
    [startRun],
  );

  // Switch cleanly between variations inside multi-variation opening drills (e.g. 12-1 & 12-2)
  const handleSwitchVariation = useCallback(
    (variationId: string) => {
      const sim = simRef.current;
      if (!sim.opening || !sim.opening.lesson.variations) return;
      const op = sim.opening;
      if (
        op.branchId === variationId &&
        op.stepIndex === 0 &&
        !op.hintRec &&
        !op.coachFeedback &&
        op.mistakes === 0
      ) {
        return;
      }
      gameAudio.playConfirmSelect();
      loadPuzzleLevel(
        sim.level.levelNumber,
        levelStartScoreRef.current,
        'PLAYING',
        variationId,
      );
    },
    [loadPuzzleLevel],
  );

  // Embedded BFS Optimal Hint (and Opening Principles Recommended Move Hint!)
  const handleHint = useCallback(() => {
    const sim = simRef.current;
    if (
      sim.moveAnim ||
      sim.introAnim ||
      gameStateRef.current.status !== 'PLAYING' ||
      isModalBlockingRef.current
    ) {
      return;
    }
    if (sim.opening) {
      const op = sim.opening;
      if (op.moveAnim || op.pendingReplyUci || op.pendingCompleteInfo) return;
      const rec = op.lesson.getHint(
        {
          stepIndex: op.stepIndex,
          board: op.board,
          playerHistoryUci: op.playerHistoryUci,
          playerSide: op.lesson.playerSide,
          branchId: op.branchId,
        },
        op.allLegalMoves,
      );
      if (rec) {
        op.hintRec = rec;
        op.coachFeedback = {text: rec.message, tone: 'hint'};
        op.selectedSquare = {row: rec.fromRow, col: rec.fromCol};
        op.selectedLegalMoves = op.allLegalMoves.filter(
          (m) => m.fromRow === rec.fromRow && m.fromCol === rec.fromCol,
        );
        syncMobileHud();
        gameAudio.playConfirmSelect();
      } else {
        gameAudio.playErrorBuzz();
      }
      return;
    }
    const res = solveBoardBFS(sim.level, sim.boardState);
    if (res.solvable && res.moves.length > 0) {
      const next = res.moves[0];
      sim.hintMove = next;
      const dest = squareName(next.toRow, next.toCol, sim.level.boardSize).toUpperCase();
      if (next.isEnPassant) {
        sim.hintBanner = `Hint: En Passant to ${dest}`;
      } else if (next.promoteTo) {
        const promoName =
          next.promoteTo.charAt(0).toUpperCase() + next.promoteTo.slice(1);
        sim.hintBanner = `Hint: Move to ${dest} & promote to ${promoName}`;
      } else {
        sim.hintBanner = `Hint: Move to ${dest} (${res.moves.length} left)`;
      }
      syncMobileHud();
      gameAudio.playConfirmSelect();
    } else {
      sim.hintMove = null;
      sim.hintBanner = 'No path from here — press Undo or Reset.';
      syncMobileHud();
      gameAudio.playErrorBuzz();
    }
  }, [syncMobileHud]);

  // Return cleanly to the Chapter Progression Map with smooth progression reveal
  const handleReturnToChapterMap = useCallback(() => {
    gameAudio.playConfirmSelect();
    const summary = clearSummaryRef.current;
    if (summary) {
      if (summary.chapterId === OPENING_REPERTOIRE_CHAPTER_ID) {
        setMapFocusChapterId(OPENING_REPERTOIRE_CHAPTER_ID);
        setNewlyUnlockedChapterId(null);
        setOpenOrNonce((n) => n + 1);
      } else if (summary.chapterId === ADVANCED_ENDGAMES_CHAPTER_ID) {
        setMapFocusChapterId(ADVANCED_ENDGAMES_CHAPTER_ID);
        setNewlyUnlockedChapterId(null);
        setOpenAeNonce((n) => n + 1);
      } else {
        const allMain = computeAllChapterSummaries(progressRef.current).chapters;
        const curIdx = allMain.findIndex(
          (c) => c.chapter.id === summary.chapterId,
        );
        const nextMain =
          curIdx >= 0 && curIdx < allMain.length - 1
            ? allMain[curIdx + 1]
            : null;
        if (summary.nextChapterUnlocked && nextMain) {
          setMapFocusChapterId(nextMain.chapter.id);
          setNewlyUnlockedChapterId(nextMain.chapter.id);
        } else {
          setMapFocusChapterId(summary.chapterId);
          setNewlyUnlockedChapterId(null);
        }
      }
      setMapRevealBanner({
        chapterId: summary.chapterId,
        chapterName: summary.chapterName,
        chapterStars: summary.chapterStars,
        allChapterCleared: summary.allChapterCleared,
        nextChapterUnlocked: summary.nextChapterUnlocked,
        didJustUnlockNext: summary.didJustUnlockNext,
        nextChapterName: summary.nextChapterName,
        starsNeededForTwoStar: summary.starsNeededForTwoStar,
      });
      setMapRevealNonce((n) => n + 1);
    }
    setIsChapterMapOpen(false);
    setIsGameMenuOpen(false);
    setIsHowToPlayOpen(false);
    setPendingPromotion(null);
    setClearSummary(null);
    setGameState((prev) => ({...prev, status: 'START'}));
  }, []);

  // Advance to next puzzle from Level Complete (strictly intra-chapter so Ch.11 never jumps into Bonus Vault)
  const handleNextLevel = useCallback(() => {
    const curLevel = getLevelByNumber(gameStateRef.current.level);
    const sameChapterLevels = LEVELS.filter(
      (l) => l.chapterId === curLevel.chapterId,
    );
    const curPos = sameChapterLevels.findIndex(
      (l) => l.levelNumber === curLevel.levelNumber,
    );
    const nextInChapter =
      curPos >= 0 && curPos < sameChapterLevels.length - 1
        ? sameChapterLevels[curPos + 1]
        : null;
    if (!nextInChapter || !isLevelUnlocked(nextInChapter.levelNumber, progressRef.current)) {
      handleReturnToChapterMap();
      return;
    }
    const nextLvl = nextInChapter.levelNumber;
    gameAudio.playConfirmSelect();
    levelStartScoreRef.current = gameStateRef.current.score;
    prevLevelRef.current = nextLvl;
    const nextBranch = resolveSmartBranchForLevel(nextLvl, progressRef.current);
    loadPuzzleLevel(nextLvl, gameStateRef.current.score, 'PLAYING', nextBranch);
  }, [handleReturnToChapterMap, loadPuzzleLevel, resolveSmartBranchForLevel]);

  // Jump to any unlocked sub-level from Chapter Map (explicit variation mini-pill OR smart auto-selection on 12-2)
  const handleSelectChapterLevel = useCallback(
    (levelNum: number, preferredBranchId?: string) => {
      if (!isLevelUnlocked(levelNum, progressRef.current)) {
        gameAudio.playErrorBuzz();
        return;
      }
      setNewlyUnlockedChapterId(null);
      gameAudio.playConfirmSelect();
      const scoreToKeep = runWonRef.current ? 0 : gameStateRef.current.score;
      const targetBranch = resolveSmartBranchForLevel(
        levelNum,
        progressRef.current,
        preferredBranchId,
      );
      startRun(levelNum, scoreToKeep, targetBranch);
    },
    [resolveSmartBranchForLevel, startRun],
  );

  // Live Piece Set, Board Palette & Studio Backdrop switchers (persisted through saveManager.ts)
  const handleSelectPieceSet = useCallback(
    (nextSet: PieceSetId) => {
      setProgress((prev) => {
        const next: SavedProgress = {
          ...prev,
          pieceSet: nextSet,
        };
        progressRef.current = next;
        saveProgress(next);
        syncStorageStatus();
        return next;
      });
    },
    [syncStorageStatus],
  );

  const handleSelectBoardPalette = useCallback(
    (nextPalette: BoardPaletteId) => {
      setProgress((prev) => {
        const next: SavedProgress = {
          ...prev,
          boardPalette: nextPalette,
        };
        progressRef.current = next;
        saveProgress(next);
        syncStorageStatus();
        return next;
      });
    },
    [syncStorageStatus],
  );

  const handleSelectBackdrop = useCallback(
    (nextBackdrop: BackdropId) => {
      setProgress((prev) => {
        const next: SavedProgress = {
          ...prev,
          backdropId: nextBackdrop,
        };
        progressRef.current = next;
        saveProgress(next);
        syncStorageStatus();
        return next;
      });
    },
    [syncStorageStatus],
  );

  // Opening the Rewards Modal marks all genuinely earned reward IDs as seen (clears header dot badge)
  const handleOpenRewards = useCallback(() => {
    setProgress((prev) => {
      const realEarned = computeTotalEarnedStars(prev);
      const earnedIds = getEarnedRewardIds(realEarned);
      const prevSeen = prev.seenRewardIds ?? [];
      const merged = Array.from(new Set([...prevSeen, ...earnedIds]));
      if (merged.length === prevSeen.length) return prev;
      const next: SavedProgress = {
        ...prev,
        seenRewardIds: merged,
      };
      progressRef.current = next;
      saveProgress(next);
      syncStorageStatus();
      return next;
    });
    setIsRewardsModalOpen(true);
  }, [syncStorageStatus]);

  // Opening the Chess Field Guide drawer never resets or loses puzzle state; clears unseen glossary dot badge when opening Glossary
  const handleOpenFieldGuide = useCallback(
    (tab: FieldGuideTab = 'glossary') => {
      setFieldGuideInitialTab(tab);
      if (tab === 'glossary') {
        setProgress((prev) => {
          const clearedSet = getCompletedChapterIdSet(prev);
          const unlockedIds = getRealUnlockedGlossaryIds(clearedSet);
          const prevSeen = prev.seenGlossaryIds ?? [];
          const merged = Array.from(new Set([...prevSeen, ...unlockedIds]));
          if (merged.length === prevSeen.length) return prev;
          const next: SavedProgress = {
            ...prev,
            seenGlossaryIds: merged,
          };
          progressRef.current = next;
          saveProgress(next);
          syncStorageStatus();
          return next;
        });
      }
      setIsFieldGuideOpen(true);
    },
    [syncStorageStatus],
  );

  const handleJumpToChapter12 = useCallback(() => {
    setIsRewardsModalOpen(false);
    setActiveBonusModePreview(null);
    setActiveBotMatch(null);
    setIsBeginnerBotsModalOpen(false);
    setIsGameMenuOpen(false);
    setMapFocusChapterId(OPENING_REPERTOIRE_CHAPTER_ID);
    setOpenOrNonce((n) => n + 1);
    if (gameStateRef.current.status === 'START') {
      setIsChapterMapOpen(false);
    } else {
      setIsChapterMapOpen(true);
    }
  }, []);

  const handleOpenAdvancedEndgames = useCallback(() => {
    setIsRewardsModalOpen(false);
    setActiveBonusModePreview(null);
    setActiveBotMatch(null);
    setIsBeginnerBotsModalOpen(false);
    setIsGameMenuOpen(false);
    setMapFocusChapterId(ADVANCED_ENDGAMES_CHAPTER_ID);
    setOpenAeNonce((n) => n + 1);
    if (gameStateRef.current.status === 'START') {
      setIsChapterMapOpen(false);
    } else {
      setIsChapterMapOpen(true);
    }
  }, []);

  const handleOpenBeginnerBots = useCallback(() => {
    setIsRewardsModalOpen(false);
    setActiveBonusModePreview(null);
    setIsGameMenuOpen(false);
    setIsBeginnerBotsModalOpen(true);
  }, []);

  const handleStartBotMatch = useCallback((botId: BotId, chosenColor: Color) => {
    setLastSelectedBotId(botId);
    setIsBeginnerBotsModalOpen(false);
    setIsRewardsModalOpen(false);
    setIsChapterMapOpen(false);
    setIsGameMenuOpen(false);
    setIsHowToPlayOpen(false);
    setIsFieldGuideOpen(false);
    setIsStyleModalOpen(false);
    setActiveBonusModePreview(null);
    botMatchSeqRef.current += 1;
    setActiveBotMatch({
      sessionKey: botMatchSeqRef.current,
      botId,
      playerColor: chosenColor,
    });
  }, []);

  const handleRecordBotResult = useCallback(
    (botId: BotId, outcome: 'win' | 'draw' | 'loss') => {
      setProgress((prev) => {
        const next = recordBotMatchResult(prev, botId, outcome);
        progressRef.current = next;
        saveProgress(next);
        syncStorageStatus();
        return next;
      });
    },
    [syncStorageStatus],
  );

  const handleCloseBotMatch = useCallback(() => {
    setActiveBotMatch(null);
    setIsBeginnerBotsModalOpen(false);
    setIsChapterMapOpen(false);
    setIsRewardsModalOpen(false);
    setIsGameMenuOpen(false);
    setIsHowToPlayOpen(false);
    setIsFieldGuideOpen(false);
    setIsStyleModalOpen(false);
    setActiveBonusModePreview(null);
    setGameState((prev) =>
      prev.status === 'START' ? prev : {...prev, status: 'START'},
    );
  }, []);

  const handleExitBotMatchToBotsMenu = useCallback(() => {
    setActiveBotMatch(null);
    setIsChapterMapOpen(false);
    setIsRewardsModalOpen(false);
    setIsGameMenuOpen(false);
    setIsHowToPlayOpen(false);
    setIsFieldGuideOpen(false);
    setIsStyleModalOpen(false);
    setActiveBonusModePreview(null);
    setGameState((prev) =>
      prev.status === 'START' ? prev : {...prev, status: 'START'},
    );
    setIsBeginnerBotsModalOpen(true);
  }, []);

  // Debug "Unlock All Stages" toggle (persisted via saveManager.ts; preserves all real stars/scores)
  const handleToggleUnlockAll = useCallback(() => {
    setProgress((prev) => {
      const next: SavedProgress = {
        ...prev,
        unlockAll: !prev.unlockAll,
      };
      progressRef.current = next;
      saveProgress(next);
      syncStorageStatus();
      return next;
    });
  }, [syncStorageStatus]);

  const persistAudioFlags = useCallback(
    (nextSfxMuted: boolean, nextMusicMuted: boolean) => {
      const allMuted = nextSfxMuted && nextMusicMuted;
      setProgress((prev) => {
        const next: SavedProgress = {
          ...prev,
          sfxMuted: nextSfxMuted,
          musicMuted: nextMusicMuted,
          audioMuted: allMuted,
          soundEnabled: !allMuted,
        };
        progressRef.current = next;
        saveProgress(next);
        syncStorageStatus();
        return next;
      });
    },
    [syncStorageStatus],
  );

  const handleToggleSfx = useCallback(() => {
    const nextMuted = gameAudio.toggleMute();
    setSfxMuted(nextMuted);
    persistAudioFlags(nextMuted, musicMuted);
    if (!nextMuted) gameAudio.playCrispClick();
  }, [musicMuted, persistAudioFlags]);

  const handleToggleMusic = useCallback(() => {
    const nextMusicMuted = !musicMuted;
    setMusicMuted(nextMusicMuted);
    persistAudioFlags(sfxMuted, nextMusicMuted);
    gameAudio.playCrispClick();
  }, [musicMuted, sfxMuted, persistAudioFlags]);

  const handleToggleBotQuips = useCallback(() => {
    setBotQuipsEnabled((prev) => {
      const nextVal = !prev;
      setProgress((prevProg) => {
        const nextProg: SavedProgress = {
          ...prevProg,
          botQuipsEnabled: nextVal,
        };
        progressRef.current = nextProg;
        saveProgress(nextProg);
        syncStorageStatus();
        return nextProg;
      });
      return nextVal;
    });
  }, [syncStorageStatus]);

  // Quick audio toggle for compact mobile top bar & mobile Chapter Map header
  const isAllAudioMuted = sfxMuted && musicMuted;
  const handleToggleAllAudio = useCallback(() => {
    if (sfxMuted && musicMuted) {
      gameAudio.setMuted(false);
      setSfxMuted(false);
      setMusicMuted(false);
      persistAudioFlags(false, false);
      gameAudio.playCrispClick();
    } else {
      gameAudio.setMuted(true);
      setSfxMuted(true);
      setMusicMuted(true);
      persistAudioFlags(true, true);
    }
  }, [sfxMuted, musicMuted, persistAudioFlags]);

  // Hydrate all live React state immediately after Import Save or Reset Progress (zero page reload!)
  const handleHydrateSave = useCallback(
    (data: SquareOneSaveData, reason: 'import' | 'reset') => {
      const hydrated = saveDataToProgress(data);
      progressRef.current = hydrated;
      setProgress(hydrated);
      syncStorageStatus();

      const nextSfxMuted = Boolean(hydrated.sfxMuted);
      const nextMusicMuted = Boolean(hydrated.musicMuted);
      gameAudio.setMuted(nextSfxMuted);
      setSfxMuted(nextSfxMuted);
      setMusicMuted(nextMusicMuted);
      setBotQuipsEnabled(hydrated.botQuipsEnabled !== false);

      // Clear any stray transient banners, selection, or promotion dialogs
      setClearSummary(null);
      setPendingPromotion(null);
      setActiveBonusModePreview(null);
      setNewlyUnlockedChapterId(null);
      setMapRevealBanner(null);
      setMapFocusChapterId(null);
      setIsNotationExpanded(false);
      setIsTipExpanded(false);

      if (reason === 'reset') {
        levelStartScoreRef.current = 0;
        prevLevelRef.current = 1;
        runWonRef.current = false;
        levelClearCountRef.current = {};
        setActiveBotMatch(null);
        setIsBeginnerBotsModalOpen(false);
        setIsChapterMapOpen(false);
        setIsStyleModalOpen(false);
        setIsRewardsModalOpen(false);
        setIsFieldGuideOpen(false);
        setIsGameMenuOpen(false);
        setIsHowToPlayOpen(false);
        loadPuzzleLevel(1, 0, 'START');
      } else {
        // Ensure active level / bot match stays valid under newly imported unlocks
        const importedStars = computeTotalEarnedStars(hydrated);
        const importedUnlockAll = Boolean(hydrated.unlockAll);
        if (
          activeBotMatch !== null &&
          !importedUnlockAll &&
          importedStars < BEGINNER_BOTS_REQUIRED_STARS
        ) {
          setActiveBotMatch(null);
          setIsBeginnerBotsModalOpen(false);
        }
        if (
          gameStateRef.current.status !== 'START' &&
          !isLevelUnlocked(gameStateRef.current.level, hydrated)
        ) {
          loadPuzzleLevel(1, 0, 'START');
        }
      }
    },
    [activeBotMatch, loadPuzzleLevel, syncStorageStatus],
  );

  // Map logical canvas pointer coordinates to board tile (with ergonomic forgiving snap to legal targets)
  const hitTestBoardTile = useCallback(
    (
      px: number,
      py: number,
      allowForgivingSnap: boolean,
    ): {row: number; col: number} | null => {
      const sim = simRef.current;
      if (sim.opening) {
        const op = sim.opening;
        const metrics = getBoardMetrics(8, isBoardOnlyRef.current);
        const vCol = Math.floor((px - metrics.gridX) / metrics.tileSize);
        const vRow = Math.floor((py - metrics.gridY) / metrics.tileSize);
        const inBounds = vRow >= 0 && vRow < 8 && vCol >= 0 && vCol < 8;
        const exactBoard = inBounds ? viewToBoard(vRow, vCol, op.flipped) : null;

        if (!allowForgivingSnap) {
          return exactBoard;
        }
        if (exactBoard) {
          if (
            op.selectedSquare &&
            exactBoard.row === op.selectedSquare.row &&
            exactBoard.col === op.selectedSquare.col
          ) {
            return exactBoard;
          }
          if (
            op.selectedLegalMoves.some(
              (m) => m.toRow === exactBoard.row && m.toCol === exactBoard.col,
            )
          ) {
            return exactBoard;
          }
        }
        const marginRatio = touchRef.current.usingTouch
          ? (getConfig('touchSnapMarginRatio') as number)
          : (getConfig('desktopSnapMarginRatio') as number);
        const maxDist = metrics.tileSize * (0.5 + marginRatio);
        let best: {row: number; col: number} | null = null;
        let bestDist = maxDist;
        for (const m of op.selectedLegalMoves) {
          const v = boardToView(m.toRow, m.toCol, op.flipped);
          const c = tileCenter(metrics, v.vRow, v.vCol);
          const d = Math.hypot(px - c.x, py - c.y);
          if (d < bestDist) {
            bestDist = d;
            best = {row: m.toRow, col: m.toCol};
          }
        }
        if (best) return best;
        return exactBoard;
      }

      const metrics = getBoardMetrics(
        sim.level.boardSize,
        isBoardOnlyRef.current,
      );
      const col = Math.floor((px - metrics.gridX) / metrics.tileSize);
      const row = Math.floor((py - metrics.gridY) / metrics.tileSize);
      const inBounds =
        row >= 0 &&
        row < sim.level.boardSize &&
        col >= 0 &&
        col < sim.level.boardSize;

      if (!allowForgivingSnap) {
        return inBounds ? {row, col} : null;
      }

      // Never snap away from the origin square or an exact legal square
      if (inBounds) {
        if (
          row === sim.boardState.playerRow &&
          col === sim.boardState.playerCol
        ) {
          return {row, col};
        }
        if (sim.legalMoves.some((m) => m.row === row && m.col === col)) {
          return {row, col};
        }
      }

      // Ergonomic snap to nearest legal square within touch/pointer forgiveness margin
      const marginRatio = touchRef.current.usingTouch
        ? (getConfig('touchSnapMarginRatio') as number)
        : (getConfig('desktopSnapMarginRatio') as number);
      const maxDist = metrics.tileSize * (0.5 + marginRatio);
      let best: {row: number; col: number} | null = null;
      let bestDist = maxDist;
      for (const m of sim.legalMoves) {
        const c = tileCenter(metrics, m.row, m.col);
        const d = Math.hypot(px - c.x, py - c.y);
        if (d < bestDist) {
          bestDist = d;
          best = {row: m.row, col: m.col};
        }
      }
      if (best) return best;

      return inBounds ? {row, col} : null;
    },
    [],
  );

  // Convert client pointer coordinates accurately into active logical canvas space (1376x768 desktop or 680x680 mobile)
  const getLogicalCanvasCoords = useCallback(
    (clientX: number, clientY: number): {x: number; y: number} | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const {w, h} = activeCanvasSizeRef.current;
      return {
        x: ((clientX - rect.left) / rect.width) * w,
        y: ((clientY - rect.top) / rect.height) * h,
      };
    },
    [],
  );

  // Check if pointer hits the player piece (exact tile or upright piece crown when not stealing a legal move)
  const isPointOnPlayerPiece = useCallback(
    (px: number, py: number, exactTile: {row: number; col: number} | null): boolean => {
      const sim = simRef.current;
      if (
        exactTile &&
        exactTile.row === sim.boardState.playerRow &&
        exactTile.col === sim.boardState.playerCol
      ) {
        return true;
      }
      // Do not steal clicks on a legal destination square right above the piece
      if (
        exactTile &&
        sim.legalMoves.some(
          (m) => m.row === exactTile.row && m.col === exactTile.col,
        )
      ) {
        return false;
      }
      const metrics = getBoardMetrics(
        sim.level.boardSize,
        isBoardOnlyRef.current,
      );
      const tileX = metrics.gridX + sim.boardState.playerCol * metrics.tileSize;
      const tileY = metrics.gridY + sim.boardState.playerRow * metrics.tileSize;
      return (
        px >= tileX + metrics.tileSize * 0.1 &&
        px <= tileX + metrics.tileSize * 0.9 &&
        py >= tileY - metrics.tileSize * 0.16 &&
        py <= tileY + metrics.tileSize
      );
    },
    [],
  );

  // Trigger gentle feedback when tapping an illegal / guarded square
  const triggerIllegalTileFeedback = useCallback((row: number, col: number) => {
    const sim = simRef.current;
    sim.errorTile = {row, col, ttl: 0.32};
    gameAudio.playErrorBuzz();
    if (sim.level.threatZonesActive) {
      const threats = computeThreatSet(sim.level, sim.boardState.aliveMask);
      if (isSquareThreatened(threats, row, col)) {
        sim.hintBanner = 'Guarded square! Capture its defender first.';
        syncMobileHud();
      }
    }
  }, [syncMobileHud]);

  // Update desktop hover cursor smoothly without React re-renders
  const updateCanvasCursor = useCallback(
    (px: number, py: number, pointerType: string) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (pointerType === 'touch') {
        canvas.style.cursor = 'default';
        return;
      }
      const sim = simRef.current;
      if (
        gameStateRef.current.status !== 'PLAYING' ||
        isModalBlockingRef.current ||
        sim.moveAnim ||
        sim.introAnim
      ) {
        canvas.style.cursor = 'default';
        return;
      }
      if (sim.drag.active || sim.pointerDownOnPlayer) {
        canvas.style.cursor = 'grabbing';
        return;
      }
      const exactTile = hitTestBoardTile(px, py, false);
      if (sim.opening) {
        const op = sim.opening;
        if (op.moveAnim || op.pendingReplyUci || op.pendingCompleteInfo) {
          canvas.style.cursor = 'default';
          return;
        }
        if (exactTile) {
          const clickedPiece = pieceAt(
            op.board.pieces,
            exactTile.row,
            exactTile.col,
          );
          if (clickedPiece && clickedPiece.color === op.lesson.playerSide) {
            canvas.style.cursor = 'grab';
            return;
          }
          if (
            op.selectedLegalMoves.some(
              (m) => m.toRow === exactTile.row && m.toCol === exactTile.col,
            )
          ) {
            canvas.style.cursor = 'pointer';
            return;
          }
        }
        canvas.style.cursor = 'default';
        return;
      }
      if (isPointOnPlayerPiece(px, py, exactTile)) {
        canvas.style.cursor = 'grab';
        return;
      }
      if (
        exactTile &&
        sim.legalMoves.some(
          (m) => m.row === exactTile.row && m.col === exactTile.col,
        )
      ) {
        canvas.style.cursor = 'pointer';
        return;
      }
      canvas.style.cursor = 'default';
    },
    [hitTestBoardTile, isPointOnPlayerPiece],
  );

  // Direct event-driven pointer handlers on the chessboard canvas (click-to-move + drag-and-drop)
  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const sim = simRef.current;
      if (
        gameStateRef.current.status !== 'PLAYING' ||
        isModalBlockingRef.current ||
        sim.moveAnim ||
        sim.introAnim
      ) {
        return;
      }

      const pt = getLogicalCanvasCoords(e.clientX, e.clientY);
      if (!pt) return;

      setIsTipExpanded(false);
      sim.cursor.visible = false;
      sim.snapBack = null;

      const exactTile = hitTestBoardTile(pt.x, pt.y, false);

      // --- OPENING PRINCIPLES MULTI-PIECE INTERACTION ---
      if (sim.opening) {
        const op = sim.opening;
        if (op.moveAnim || op.pendingReplyUci || op.pendingCompleteInfo) return;
        op.snapBack = null;

        // 1. Clicking a legal destination of the currently selected piece executes the move
        if (exactTile && op.selectedSquare) {
          const matched = op.selectedLegalMoves.find(
            (m) => m.toRow === exactTile.row && m.toCol === exactTile.col,
          );
          if (matched) {
            executeOpeningPlayerMove(matched);
            return;
          }
        }

        // 2. Pressing on ANY of the player's own pieces selects it and starts potential drag
        if (exactTile) {
          const clickedPiece = pieceAt(
            op.board.pieces,
            exactTile.row,
            exactTile.col,
          );
          if (clickedPiece && clickedPiece.color === op.lesson.playerSide) {
            const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
            op.selectedSquare = {row: exactTile.row, col: exactTile.col};
            op.selectedLegalMoves = op.allLegalMoves.filter(
              (m) => m.fromRow === exactTile.row && m.fromCol === exactTile.col,
            );
            sim.activePointerId = e.pointerId;
            sim.pointerDownOnPlayer = true;
            sim.pointerStartX = pt.x;
            sim.pointerStartY = pt.y;
            sim.selectPulse = 0.25;
            sim.drag = {
              active: false,
              pressed: true,
              isTouch,
              pointerX: pt.x,
              pointerY: pt.y,
              hoverRow: exactTile.row,
              hoverCol: exactTile.col,
            };
            if (e.currentTarget.isConnected) {
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Ignore InvalidStateError
              }
            }
            if (e.pointerType !== 'touch') {
              e.currentTarget.style.cursor = 'grabbing';
            }
            gameAudio.playCrispClick();
            return;
          }
        }

        // 3. Ergonomic touch forgiveness tap on legal move edge
        if (
          (e.pointerType === 'touch' || e.pointerType === 'pen') &&
          op.selectedSquare
        ) {
          const forgivingTile = hitTestBoardTile(pt.x, pt.y, true);
          if (forgivingTile) {
            const matched = op.selectedLegalMoves.find(
              (m) =>
                m.toRow === forgivingTile.row && m.toCol === forgivingTile.col,
            );
            if (matched) {
              executeOpeningPlayerMove(matched);
              return;
            }
          }
        }

        // 4. Clicking an empty/non-legal square deselects cleanly
        if (op.selectedSquare && exactTile) {
          sim.errorTile = {row: exactTile.row, col: exactTile.col, ttl: 0.22};
          gameAudio.playCrispClick();
        }
        return;
      }

      // 1. Pressing on the player piece selects it and begins potential drag
      if (isPointOnPlayerPiece(pt.x, pt.y, exactTile)) {
        const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
        sim.activePointerId = e.pointerId;
        sim.pointerDownOnPlayer = true;
        sim.pointerStartX = pt.x;
        sim.pointerStartY = pt.y;
        sim.selectPulse = 0.28;
        sim.drag = {
          active: false,
          pressed: true,
          isTouch,
          pointerX: pt.x,
          pointerY: pt.y,
          hoverRow: sim.boardState.playerRow,
          hoverCol: sim.boardState.playerCol,
        };
        if (e.currentTarget.isConnected) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore InvalidStateError from synthetic/stale pointerIds.
          }
        }
        if (e.pointerType !== 'touch') {
          e.currentTarget.style.cursor = 'grabbing';
        }
        gameAudio.playCrispClick();
        return;
      }

      // 2. Clicking / tapping directly on any highlighted legal destination or capture square moves immediately
      if (exactTile) {
        const matched = sim.legalMoves.find(
          (m) => m.row === exactTile.row && m.col === exactTile.col,
        );
        if (matched) {
          executeLegalMove(matched);
          return;
        }
      }

      // 3. Ergonomic touch tap forgiveness: if finger landed just on the edge of a legal square
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        const forgivingTile = hitTestBoardTile(pt.x, pt.y, true);
        if (forgivingTile) {
          const matched = sim.legalMoves.find(
            (m) => m.row === forgivingTile.row && m.col === forgivingTile.col,
          );
          if (matched) {
            executeLegalMove(matched);
            return;
          }
        }
      }

      // 4. Clicked/tapped an invalid in-bounds square -> gentle feedback
      if (exactTile) {
        triggerIllegalTileFeedback(exactTile.row, exactTile.col);
      }
    },
    [
      executeLegalMove,
      executeOpeningPlayerMove,
      getLogicalCanvasCoords,
      hitTestBoardTile,
      isPointOnPlayerPiece,
      triggerIllegalTileFeedback,
    ],
  );

  const handleCanvasPointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const pt = getLogicalCanvasCoords(e.clientX, e.clientY);
      if (!pt) return;
      const sim = simRef.current;

      if (
        sim.pointerDownOnPlayer &&
        sim.activePointerId === e.pointerId &&
        gameStateRef.current.status === 'PLAYING' &&
        !isModalBlockingRef.current &&
        !sim.moveAnim &&
        !sim.introAnim
      ) {
        const dist = Math.hypot(
          pt.x - sim.pointerStartX,
          pt.y - sim.pointerStartY,
        );
        if (dist >= 8 || sim.drag.active) {
          sim.drag.active = true;
          sim.drag.pointerX = pt.x;
          sim.drag.pointerY = pt.y;
          // Prefer exact tile if it's inside the board; otherwise use forgiving snap to nearest legal square
          const exact = hitTestBoardTile(pt.x, pt.y, false);
          const isLegalExact = sim.opening
            ? Boolean(
                exact &&
                  sim.opening.selectedLegalMoves.some(
                    (m) => m.toRow === exact.row && m.toCol === exact.col,
                  ),
              )
            : Boolean(
                exact &&
                  sim.legalMoves.some(
                    (m) => m.row === exact.row && m.col === exact.col,
                  ),
              );
          const hover = isLegalExact
            ? exact
            : hitTestBoardTile(pt.x, pt.y, true) ?? exact;
          sim.drag.hoverRow = hover?.row ?? -1;
          sim.drag.hoverCol = hover?.col ?? -1;
        }
        if (e.pointerType !== 'touch') {
          e.currentTarget.style.cursor = 'grabbing';
        }
        return;
      }

      // Desktop hover tracking (highlights legal tiles & updates grab/pointer cursor)
      if (e.pointerType !== 'touch') {
        const exact = hitTestBoardTile(pt.x, pt.y, false);
        sim.hoverTile = exact;
        updateCanvasCursor(pt.x, pt.y, e.pointerType);
      }
    },
    [getLogicalCanvasCoords, hitTestBoardTile, updateCanvasCursor],
  );

  const finishCanvasDrag = useCallback(
    (
      e: React.PointerEvent<HTMLCanvasElement>,
      cancelled: boolean,
    ) => {
      const sim = simRef.current;
      if (sim.activePointerId !== e.pointerId) return;

      if (
        typeof e.currentTarget.hasPointerCapture === 'function' &&
        e.currentTarget.hasPointerCapture(e.pointerId)
      ) {
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore if capture was already released.
        }
      }

      const wasDragging = sim.drag.active;
      const wasTouch = sim.drag.isTouch;
      const pt = getLogicalCanvasCoords(e.clientX, e.clientY);
      const releaseX = pt ? pt.x : sim.drag.pointerX;
      const releaseY = pt ? pt.y : sim.drag.pointerY;
      const currentLiftY = wasTouch
        ? (getConfig('dragLiftPx') as number) + 34
        : 4;

      sim.activePointerId = null;
      sim.pointerDownOnPlayer = false;
      sim.drag.active = false;
      sim.drag.pressed = false;
      sim.drag.hoverRow = -1;
      sim.drag.hoverCol = -1;

      if (
        wasDragging &&
        !cancelled &&
        gameStateRef.current.status === 'PLAYING' &&
        !isModalBlockingRef.current &&
        !sim.moveAnim &&
        !sim.introAnim
      ) {
        if (sim.opening) {
          const op = sim.opening;
          if (!op.moveAnim && !op.pendingReplyUci && op.selectedSquare) {
            const exact = hitTestBoardTile(releaseX, releaseY, false);
            const dropTile =
              exact &&
              op.selectedLegalMoves.some(
                (m) => m.toRow === exact.row && m.toCol === exact.col,
              )
                ? exact
                : hitTestBoardTile(releaseX, releaseY, true) ?? exact;
            if (dropTile) {
              const matched = op.selectedLegalMoves.find(
                (m) => m.toRow === dropTile.row && m.toCol === dropTile.col,
              );
              if (matched) {
                executeOpeningPlayerMove(matched, {
                  x: releaseX,
                  y: releaseY,
                  startLiftY: currentLiftY,
                });
                if (pt) updateCanvasCursor(pt.x, pt.y, e.pointerType);
                return;
              }
            }
            const selPiece = pieceAt(
              op.board.pieces,
              op.selectedSquare.row,
              op.selectedSquare.col,
            );
            if (selPiece) {
              op.snapBack = {
                pieceId: selPiece.id,
                fromX: releaseX,
                fromY: releaseY,
                toRow: op.selectedSquare.row,
                toCol: op.selectedSquare.col,
                elapsed: 0,
                duration: 0.16,
                startLiftY: currentLiftY,
              };
            }
          }
          if (pt) updateCanvasCursor(pt.x, pt.y, e.pointerType);
          return;
        }

        const exact = hitTestBoardTile(releaseX, releaseY, false);
        const dropTile =
          exact &&
          sim.legalMoves.some((m) => m.row === exact.row && m.col === exact.col)
            ? exact
            : hitTestBoardTile(releaseX, releaseY, true) ?? exact;

        if (dropTile) {
          const matched = sim.legalMoves.find(
            (m) => m.row === dropTile.row && m.col === dropTile.col,
          );
          if (matched) {
            executeLegalMove(matched, {
              x: releaseX,
              y: releaseY,
              startLiftY: currentLiftY,
            });
            if (pt) updateCanvasCursor(pt.x, pt.y, e.pointerType);
            return;
          }
          if (
            dropTile.row !== sim.boardState.playerRow ||
            dropTile.col !== sim.boardState.playerCol
          ) {
            triggerIllegalTileFeedback(dropTile.row, dropTile.col);
          }
        }
        // Invalid drop or released on origin square -> gentle snap-back, stays selected
        sim.snapBack = {
          fromX: releaseX,
          fromY: releaseY,
          elapsed: 0,
          duration: 0.16,
          startLiftY: currentLiftY,
        };
      } else if (wasDragging && cancelled) {
        if (sim.opening && sim.opening.selectedSquare) {
          const selPiece = pieceAt(
            sim.opening.board.pieces,
            sim.opening.selectedSquare.row,
            sim.opening.selectedSquare.col,
          );
          if (selPiece) {
            sim.opening.snapBack = {
              pieceId: selPiece.id,
              fromX: releaseX,
              fromY: releaseY,
              toRow: sim.opening.selectedSquare.row,
              toCol: sim.opening.selectedSquare.col,
              elapsed: 0,
              duration: 0.16,
              startLiftY: currentLiftY,
            };
          }
        } else {
          sim.snapBack = {
            fromX: releaseX,
            fromY: releaseY,
            elapsed: 0,
            duration: 0.16,
            startLiftY: currentLiftY,
          };
        }
      }

      if (pt) {
        updateCanvasCursor(pt.x, pt.y, e.pointerType);
      } else if (canvasRef.current) {
        canvasRef.current.style.cursor = 'default';
      }
    },
    [
      executeLegalMove,
      executeOpeningPlayerMove,
      getLogicalCanvasCoords,
      hitTestBoardTile,
      triggerIllegalTileFeedback,
      updateCanvasCursor,
    ],
  );

  const handleCanvasPointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      finishCanvasDrag(e, false);
    },
    [finishCanvasDrag],
  );

  const handleCanvasPointerCancel = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      finishCanvasDrag(e, true);
    },
    [finishCanvasDrag],
  );

  const handleCanvasLostPointerCapture = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      finishCanvasDrag(e, true);
    },
    [finishCanvasDrag],
  );

  const handleCanvasPointerLeave = useCallback(() => {
    const sim = simRef.current;
    if (!sim.drag.active) {
      sim.hoverTile = null;
      if (canvasRef.current) {
        canvasRef.current.style.cursor = 'default';
      }
    }
  }, []);

  // Cancel any in-progress board drag cleanly if the window blurs
  useEffect(() => {
    const handleWindowBlur = () => {
      const sim = simRef.current;
      if (sim.drag.active || sim.pointerDownOnPlayer) {
        sim.activePointerId = null;
        sim.pointerDownOnPlayer = false;
        sim.drag.active = false;
        sim.drag.pressed = false;
        sim.drag.hoverRow = -1;
        sim.drag.hoverCol = -1;
        sim.hoverTile = null;
        if (canvasRef.current) {
          canvasRef.current.style.cursor = 'default';
        }
      }
    };
    window.addEventListener('blur', handleWindowBlur);
    return () => window.removeEventListener('blur', handleWindowBlur);
  }, []);

  // --- Keyboard Controls (Arrows/WASD cursor, Enter/Space confirm, Z Undo, R Reset, H Hint, Esc Menu) ---
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      // Promotion picker number shortcuts
      if (pendingPromotion) {
        if (e.key === '1') {
          e.preventDefault();
          handleSelectPromotion('queen');
        } else if (e.key === '2') {
          e.preventDefault();
          handleSelectPromotion('rook');
        } else if (e.key === '3') {
          e.preventDefault();
          handleSelectPromotion('bishop');
        } else if (e.key === '4') {
          e.preventDefault();
          handleSelectPromotion('knight');
        }
        return;
      }

      // Escape toggles Settings / Field Guide / How to Play / Preview / Rewards / Style Selector / Chapter Map / Game Menu cleanly
      if ((e.key === 'Escape' || e.code === 'Escape') && !e.repeat) {
        if (isSettingsModalOpen) {
          e.preventDefault();
          setIsSettingsModalOpen(false);
          return;
        }
        if (isFieldGuideOpen) {
          e.preventDefault();
          setIsFieldGuideOpen(false);
          return;
        }
        if (activeBonusModePreview) {
          e.preventDefault();
          setActiveBonusModePreview(null);
          return;
        }
        if (isBeginnerBotsModalOpen) {
          e.preventDefault();
          setIsBeginnerBotsModalOpen(false);
          return;
        }
        if (isRewardsModalOpen) {
          e.preventDefault();
          setIsRewardsModalOpen(false);
          return;
        }
        if (isHowToPlayOpen) {
          e.preventDefault();
          setIsHowToPlayOpen(false);
          return;
        }
        if (isStyleModalOpen) {
          e.preventDefault();
          setIsStyleModalOpen(false);
          return;
        }
        if (activeBotMatch) {
          return;
        }
        if (isChapterMapOpen) {
          e.preventDefault();
          setIsChapterMapOpen(false);
          return;
        }
        if (gameStateRef.current.status === 'PLAYING') {
          e.preventDefault();
          setIsGameMenuOpen((prev) => !prev);
          return;
        }
        if (gameStateRef.current.status === 'START') {
          exitChat({}).catch(() => {});
          return;
        }
        if (
          gameStateRef.current.status === 'VICTORY' ||
          (gameStateRef.current.status === 'LEVEL_COMPLETE' &&
            clearSummaryRef.current?.isChapterCompletion)
        ) {
          e.preventDefault();
          handleReturnToChapterMap();
          return;
        }
        if (
          gameStateRef.current.status === 'GAME_OVER' ||
          gameStateRef.current.status === 'LEVEL_COMPLETE'
        ) {
          e.preventDefault();
          setGameState((prev) => ({...prev, status: 'START'}));
          return;
        }
      }

      // Keyboard Enter / Space fallback confirm on Level Complete & Victory overlays
      if (
        (gameStateRef.current.status === 'LEVEL_COMPLETE' ||
          gameStateRef.current.status === 'VICTORY') &&
        !isGameMenuOpen &&
        !isHowToPlayOpen &&
        !isStyleModalOpen &&
        !isRewardsModalOpen &&
        !isSettingsModalOpen &&
        !isFieldGuideOpen &&
        !isBeginnerBotsModalOpen &&
        !activeBotMatch &&
        !activeBonusModePreview &&
        !isChapterMapOpen &&
        (e.key === 'Enter' || e.key === ' ') &&
        !e.repeat
      ) {
        const active = document.activeElement;
        if (
          active instanceof HTMLElement &&
          active.matches('button:not([disabled])')
        ) {
          return;
        }
        e.preventDefault();
        if (
          gameStateRef.current.status === 'VICTORY' ||
          clearSummaryRef.current?.isChapterCompletion
        ) {
          handleReturnToChapterMap();
        } else {
          handleNextLevel();
        }
        return;
      }

      // Keyboard shortcuts while Out of Moves / Deadlock (GAME_OVER) modal is displayed
      if (
        gameStateRef.current.status === 'GAME_OVER' &&
        !isGameMenuOpen &&
        !isHowToPlayOpen &&
        !isStyleModalOpen &&
        !isRewardsModalOpen &&
        !isSettingsModalOpen &&
        !isFieldGuideOpen &&
        !isBeginnerBotsModalOpen &&
        !activeBotMatch &&
        !activeBonusModePreview &&
        !isChapterMapOpen &&
        !e.repeat
      ) {
        const lowerKey = e.key.toLowerCase();
        if (lowerKey === 'r') {
          e.preventDefault();
          gameAudio.playCrispClick();
          handleRetryCurrentLevel();
          return;
        }
        if (lowerKey === 'z' || e.key === 'Backspace') {
          e.preventDefault();
          handleUndo();
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          const active = document.activeElement;
          if (
            active instanceof HTMLElement &&
            active.matches('button:not([disabled])')
          ) {
            return;
          }
          e.preventDefault();
          gameAudio.playCrispClick();
          handleRetryCurrentLevel();
          return;
        }
      }

      if (
        gameStateRef.current.status !== 'PLAYING' ||
        isGameMenuOpen ||
        isHowToPlayOpen ||
        isStyleModalOpen ||
        isRewardsModalOpen ||
        isSettingsModalOpen ||
        isFieldGuideOpen ||
        isBeginnerBotsModalOpen ||
        activeBotMatch !== null ||
        activeBonusModePreview !== null ||
        isChapterMapOpen
      ) {
        return;
      }

      const sim = simRef.current;
      const key = e.key.toLowerCase();

      if (key === 'z' || e.key === 'Backspace') {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (key === 'r') {
        e.preventDefault();
        handleResetLevel();
        return;
      }
      if (key === 'h') {
        e.preventDefault();
        handleHint();
        return;
      }

      // Directional board cursor movement
      let dr = 0;
      let dc = 0;
      if (e.key === 'ArrowUp' || key === 'w') dr = -1;
      else if (e.key === 'ArrowDown' || key === 's') dr = 1;
      else if (e.key === 'ArrowLeft' || key === 'a') dc = -1;
      else if (e.key === 'ArrowRight' || key === 'd') dc = 1;

      if (dr !== 0 || dc !== 0) {
        e.preventDefault();
        sim.cursor.visible = true;
        const flipSign = sim.opening?.flipped ? -1 : 1;
        sim.cursor.row = Math.max(
          0,
          Math.min(sim.level.boardSize - 1, sim.cursor.row + dr * flipSign),
        );
        sim.cursor.col = Math.max(
          0,
          Math.min(sim.level.boardSize - 1, sim.cursor.col + dc * flipSign),
        );
        gameAudio.playCrispClick();
        return;
      }

      if (e.key === 'Enter' || e.key === ' ') {
        const active = document.activeElement;
        if (
          active instanceof HTMLElement &&
          active.matches('button:not([disabled])')
        ) {
          return;
        }
        e.preventDefault();
        if (!sim.cursor.visible) {
          sim.cursor.visible = true;
          return;
        }
        if (sim.opening) {
          const op = sim.opening;
          if (op.moveAnim || op.pendingReplyUci || op.pendingCompleteInfo) return;
          if (op.selectedSquare) {
            const matched = op.selectedLegalMoves.find(
              (m) => m.toRow === sim.cursor.row && m.toCol === sim.cursor.col,
            );
            if (matched) {
              executeOpeningPlayerMove(matched);
              return;
            }
          }
          const targetPiece = pieceAt(
            op.board.pieces,
            sim.cursor.row,
            sim.cursor.col,
          );
          if (targetPiece && targetPiece.color === op.lesson.playerSide) {
            op.selectedSquare = {row: sim.cursor.row, col: sim.cursor.col};
            op.selectedLegalMoves = op.allLegalMoves.filter(
              (m) =>
                m.fromRow === sim.cursor.row && m.fromCol === sim.cursor.col,
            );
            gameAudio.playCrispClick();
          } else {
            sim.errorTile = {row: sim.cursor.row, col: sim.cursor.col, ttl: 0.25};
            gameAudio.playErrorBuzz();
          }
          return;
        }
        const matched = sim.legalMoves.find(
          (m) => m.row === sim.cursor.row && m.col === sim.cursor.col,
        );
        if (matched) {
          executeLegalMove(matched);
        } else if (
          sim.cursor.row !== sim.boardState.playerRow ||
          sim.cursor.col !== sim.boardState.playerCol
        ) {
          triggerIllegalTileFeedback(sim.cursor.row, sim.cursor.col);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    executeLegalMove,
    executeOpeningPlayerMove,
    exitChat,
    handleHint,
    handleNextLevel,
    handleResetLevel,
    handleRetryCurrentLevel,
    handleReturnToChapterMap,
    handleSelectPromotion,
    handleUndo,
    activeBonusModePreview,
    isChapterMapOpen,
    isGameMenuOpen,
    isHowToPlayOpen,
    isRewardsModalOpen,
    isSettingsModalOpen,
    isFieldGuideOpen,
    isBeginnerBotsModalOpen,
    activeBotMatch,
    isStyleModalOpen,
    pendingPromotion,
    triggerIllegalTileFeedback,
  ]);

  // --- Frame-Independent Simulation Update ---
  const update = (dt: number) => {
    const sim = simRef.current;
    const sprites = spritesRef.current;
    if (!sprites) return;

    // Pause simulation cleanly while Game Menu / overlays are open
    if (gameStateRef.current.status !== 'PLAYING' || isModalBlockingRef.current) {
      sim.drag.active = false;
      sim.drag.pressed = false;
      sim.activePointerId = null;
      sim.pointerDownOnPlayer = false;
      sim.hoverTile = null;
      if (canvasRef.current && canvasRef.current.style.cursor !== 'default') {
        canvasRef.current.style.cursor = 'default';
      }
      return;
    }

    sim.time += dt;

    // --- OPENING / INTERACTIVE 8x8 SIMULATION TICK ---
    if (sim.opening) {
      const op = sim.opening;
      if (op.pendingCompleteInfo) {
        op.pendingCompleteTimer -= dt;
        if (op.pendingCompleteTimer <= 0) {
          const doneInfo = op.pendingCompleteInfo;
          op.pendingCompleteInfo = null;
          op.pendingCompleteTimer = 0;
          completeOpeningLesson(
            doneInfo.row,
            doneInfo.col,
            doneInfo.isStalemateDraw,
            Boolean(doneInfo.isInsufficientDraw),
          );
          return;
        }
      } else if (op.moveAnim) {
        op.moveAnim.elapsed += dt;
        if (op.moveAnim.elapsed >= op.moveAnim.duration) {
          const doneCb = op.pendingAfterMove;
          op.moveAnim = null;
          op.pendingAfterMove = null;
          doneCb?.();
        }
      } else if (op.pendingReplyUci) {
        op.opponentReplyTimer -= dt;
        if (op.opponentReplyTimer <= 0) {
          const replyUci = op.pendingReplyUci;
          op.pendingReplyUci = null;
          const replyMove = findLegalMoveByUci(op.board, replyUci);
          if (replyMove) {
            const mover = pieceAt(
              op.board.pieces,
              replyMove.fromRow,
              replyMove.fromCol,
            );
            const isKnight = replyMove.pieceType === 'knight';
            const durMs = replyMove.isCastle
              ? 230
              : isKnight
                ? (getConfig('knightArcDurationMs') as number)
                : (getConfig('slideDurationMs') as number);
            if (replyMove.isCapture) {
              gameAudio.playCoinPickup();
            } else if (replyMove.isCastle) {
              gameAudio.playFootstepWood();
            } else if (isKnight) {
              gameAudio.playFootstepStone();
            } else {
              gameAudio.playFootstepWood();
            }
            let replyCastleRook: OpeningPieceAnim['castleRook'] = undefined;
            if (
              replyMove.isCastle &&
              replyMove.rookFrom &&
              replyMove.rookTo
            ) {
              const rook = pieceAt(
                op.board.pieces,
                replyMove.rookFrom.row,
                replyMove.rookFrom.col,
              );
              if (rook) {
                replyCastleRook = {
                  pieceId: rook.id,
                  fromRow: replyMove.rookFrom.row,
                  fromCol: replyMove.rookFrom.col,
                  toRow: replyMove.rookTo.row,
                  toCol: replyMove.rookTo.col,
                };
              }
            }
            sim.lastMove = {
              fromRow: replyMove.fromRow,
              fromCol: replyMove.fromCol,
              toRow: replyMove.toRow,
              toCol: replyMove.toCol,
            };
            sim.lastTrail = {
              fromRow: replyMove.fromRow,
              fromCol: replyMove.fromCol,
              toRow: replyMove.toRow,
              toCol: replyMove.toCol,
              ttl: 0.42,
            };
            if (mover) {
              op.moveAnim = {
                pieceId: mover.id,
                color: mover.color,
                piece: mover.type,
                fromRow: replyMove.fromRow,
                fromCol: replyMove.fromCol,
                toRow: replyMove.toRow,
                toCol: replyMove.toCol,
                elapsed: 0,
                duration: durMs / 1000,
                isKnight,
                isCapture: replyMove.isCapture,
                castleRook: replyCastleRook,
              };
              op.pendingAfterMove = () => {
                const curOp = simRef.current.opening;
                if (!curOp) return;
                curOp.board = applyOpeningMove(curOp.board, replyMove);
                setHudMoveLog(
                  curOp.board.moveLog.map((m) => ({
                    color: m.color,
                    san: m.san,
                  })),
                );
                if (curOp.pendingReplyPraise) {
                  curOp.coachFeedback = {
                    text: curOp.pendingReplyPraise,
                    tone: 'praise',
                  };
                  curOp.pendingReplyPraise = null;
                }
                if (curOp.completeAfterPendingReply) {
                  curOp.completeAfterPendingReply = false;
                  const isStaleDraw =
                    Boolean(curOp.lesson.winByStalemateDraw) &&
                    isStalematePosition(curOp.board);
                  const isBareDraw =
                    Boolean(curOp.lesson.isEndgameLesson) &&
                    isInsufficientMaterialDraw(curOp.board);
                  const drawVictory = isStaleDraw || isBareDraw;
                  if (drawVictory) {
                    const playerKing = curOp.board.pieces.find(
                      (p) =>
                        p.color === curOp.lesson.playerSide &&
                        p.type === 'king',
                    );
                    if (playerKing) {
                      curOp.stalemateKingCoord = {
                        row: playerKing.row,
                        col: playerKing.col,
                      };
                      spawnCaptureVfx(
                        playerKing.row,
                        playerKing.col,
                        '#6ED4AD',
                        true,
                      );
                    }
                    gameAudio.playConfirmSelect();
                  }
                  curOp.allLegalMoves = [];
                  curOp.pendingCompleteTimer = 0.65;
                  curOp.pendingCompleteInfo = {
                    row: replyMove.toRow,
                    col: replyMove.toCol,
                    isStalemateDraw: isStaleDraw,
                    isInsufficientDraw: isBareDraw,
                  };
                  syncMobileHud();
                  return;
                }
                curOp.allLegalMoves = getOpeningLegalMoves(
                  curOp.board,
                  curOp.lesson.playerSide,
                );
                syncMobileHud();
              };
            } else {
              op.board = applyOpeningMove(op.board, replyMove);
              setHudMoveLog(
                op.board.moveLog.map((m) => ({color: m.color, san: m.san})),
              );
              if (op.pendingReplyPraise) {
                op.coachFeedback = {
                  text: op.pendingReplyPraise,
                  tone: 'praise',
                };
                op.pendingReplyPraise = null;
              }
              if (op.completeAfterPendingReply) {
                op.completeAfterPendingReply = false;
                const isStaleDraw =
                  Boolean(op.lesson.winByStalemateDraw) &&
                  isStalematePosition(op.board);
                const isBareDraw =
                  Boolean(op.lesson.isEndgameLesson) &&
                  isInsufficientMaterialDraw(op.board);
                const drawVictory = isStaleDraw || isBareDraw;
                if (drawVictory) {
                  const playerKing = op.board.pieces.find(
                    (p) =>
                      p.color === op.lesson.playerSide && p.type === 'king',
                  );
                  if (playerKing) {
                    op.stalemateKingCoord = {
                      row: playerKing.row,
                      col: playerKing.col,
                    };
                    spawnCaptureVfx(
                      playerKing.row,
                      playerKing.col,
                      '#6ED4AD',
                      true,
                    );
                  }
                  gameAudio.playConfirmSelect();
                }
                op.allLegalMoves = [];
                op.pendingCompleteTimer = 0.65;
                op.pendingCompleteInfo = {
                  row: replyMove.toRow,
                  col: replyMove.toCol,
                  isStalemateDraw: isStaleDraw,
                  isInsufficientDraw: isBareDraw,
                };
                syncMobileHud();
              } else {
                op.allLegalMoves = getOpeningLegalMoves(
                  op.board,
                  op.lesson.playerSide,
                );
                syncMobileHud();
              }
            }
          } else {
            op.pendingReplyPraise = null;
            op.completeAfterPendingReply = false;
            op.allLegalMoves = getOpeningLegalMoves(
              op.board,
              op.lesson.playerSide,
            );
            syncMobileHud();
          }
        }
      }

      if (op.snapBack) {
        op.snapBack.elapsed += dt;
        if (op.snapBack.elapsed >= op.snapBack.duration) {
          op.snapBack = null;
        }
      }
      if (sim.selectPulse > 0) {
        sim.selectPulse = Math.max(0, sim.selectPulse - dt);
      }
      if (sim.errorTile) {
        sim.errorTile.ttl -= dt;
        if (sim.errorTile.ttl <= 0) sim.errorTile = null;
      }
      if (sim.lastTrail) {
        sim.lastTrail.ttl -= dt;
        if (sim.lastTrail.ttl <= 0) sim.lastTrail = null;
      }
      for (let i = sim.ripples.length - 1; i >= 0; i--) {
        sim.ripples[i].ttl -= dt;
        if (sim.ripples[i].ttl <= 0) sim.ripples.splice(i, 1);
      }
      for (let i = sim.particles.length - 1; i >= 0; i--) {
        const p = sim.particles[i];
        p.ttl -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.08, dt);
        p.vy *= Math.pow(0.08, dt);
        if (p.ttl <= 0) sim.particles.splice(i, 1);
      }
      return;
    }

    // 1. Advance SpriteRenderer goal marker animation
    sim.goalAnim = sprites.goals.studio.getNextState(sim.goalAnim, dt);

    // 2. Advance Intro En Passant Enemy Glide
    if (sim.introAnim) {
      sim.introAnim.elapsed += dt;
      if (sim.introAnim.elapsed >= sim.introAnim.duration) {
        sim.introAnim = null;
        gameAudio.playFootstepWood();
      }
    }

    // 3. Advance Player Move Glide / Knight Arc
    if (sim.moveAnim) {
      sim.moveAnim.elapsed += dt;
      if (sim.moveAnim.elapsed >= sim.moveAnim.duration) {
        const doneCb = sim.pendingAfterMove;
        sim.moveAnim = null;
        sim.pendingAfterMove = null;
        doneCb?.();
      }
    }

    // 4. Advance Snap-Back & VFX Timers
    if (sim.snapBack) {
      sim.snapBack.elapsed += dt;
      if (sim.snapBack.elapsed >= sim.snapBack.duration) {
        sim.snapBack = null;
      }
    }
    if (sim.selectPulse > 0) {
      sim.selectPulse = Math.max(0, sim.selectPulse - dt);
    }
    if (sim.errorTile) {
      sim.errorTile.ttl -= dt;
      if (sim.errorTile.ttl <= 0) sim.errorTile = null;
    }
    if (sim.lastTrail) {
      sim.lastTrail.ttl -= dt;
      if (sim.lastTrail.ttl <= 0) sim.lastTrail = null;
    }
    for (let i = sim.ripples.length - 1; i >= 0; i--) {
      sim.ripples[i].ttl -= dt;
      if (sim.ripples[i].ttl <= 0) sim.ripples.splice(i, 1);
    }
    for (let i = sim.particles.length - 1; i >= 0; i--) {
      const p = sim.particles[i];
      p.ttl -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.08, dt);
      p.vy *= Math.pow(0.08, dt);
      if (p.ttl <= 0) sim.particles.splice(i, 1);
    }
  };

  // --- Render Frame ---
  const draw = (ctx: CanvasRenderingContext2D) => {
    const {w: curW, h: curH} = activeCanvasSizeRef.current;
    prepareCanvas(ctx, curW, curH);
    const sim = simRef.current;
    const sprites = spritesRef.current;
    if (!sprites) return;

    const eff = effectiveCosmeticsRef.current;
    const rc: BoardRenderContext = {
      level: sim.level,
      boardState: sim.boardState,
      legalMoves: sim.legalMoves,
      verifiedPar: sim.verifiedPar,
      movesUsed: sim.movesUsed,
      moveLimit: sim.moveLimit,
      palette: BOARD_PALETTES[eff.boardPalette],
      boardPalette: eff.boardPalette,
      backdropId: eff.backdropId,
      pieceSet: eff.pieceSet,
      assets,
      sprites,
      goalAnim: sim.goalAnim,
      moveAnim: sim.moveAnim,
      snapBack: sim.snapBack,
      introAnim: sim.introAnim,
      drag: sim.drag,
      hoverTile: sim.hoverTile,
      selectPulse: sim.selectPulse,
      cursor: sim.cursor,
      hintMove: sim.hintMove,
      hintBanner: sim.hintBanner,
      errorTile: sim.errorTile,
      lastMove: sim.lastMove,
      lastTrail: sim.lastTrail,
      ripples: sim.ripples,
      particles: sim.particles,
      time: sim.time,
      assistOn,
      boardOnly: isBoardOnlyRef.current,
      opening: sim.opening
        ? {
            lesson: sim.opening.lesson,
            board: sim.opening.board,
            flipped: sim.opening.flipped,
            selectedSquare: sim.opening.selectedSquare,
            selectedLegalMoves: sim.opening.selectedLegalMoves,
            stepIndex: sim.opening.stepIndex,
            branchId: sim.opening.branchId,
            completedVariationIds: getCompletedVariations(
              progressRef.current,
              sim.opening.lesson.id,
            ),
            mistakes: sim.opening.mistakes,
            playerHistoryUci: sim.opening.playerHistoryUci,
            moveAnim: sim.opening.moveAnim,
            snapBack: sim.opening.snapBack,
            coachFeedback: sim.opening.coachFeedback,
            hintRec: sim.opening.hintRec,
            awaitingOpponent: Boolean(
              sim.opening.pendingReplyUci || sim.opening.pendingCompleteInfo,
            ),
            matedKingCoord: sim.opening.matedKingCoord,
            stalemateKingCoord: sim.opening.stalemateKingCoord,
          }
        : null,
    };

    renderBoardScene(ctx, curW, curH, rc);
  };

  // Ref-cached game loop (never resubscribes on score/level changes!)
  const updateRef = useRef(update);
  const drawRef = useRef(draw);
  updateRef.current = update;
  drawRef.current = draw;

  const drawCanvasFrame = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) drawRef.current(ctx);
  }, []);

  useEffect(() => {
    if (!isPageVisible) return;

    stepperRef.current = createFixedStepper(
      getConfig('stepMs') as number,
      getConfig('maxSubSteps') as number,
    );
    let raf = 0;
    const loop = (time: number) => {
      stepperRef.current?.(time, (dt) => updateRef.current(dt));
      drawCanvasFrame();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [assetsReady, drawCanvasFrame, isPageVisible]);

  // Keep lastCancelRef synchronized cleanly
  void lastCancelRef;

  const activeLevelObj = getLevelByNumber(gameState.level);
  const activeChapterObj = getChapterMeta(activeLevelObj.chapterId);
  const activeLessonSpec = useMemo(
    () =>
      activeLevelObj.mode === 'OPENING' && activeLevelObj.openingLessonId
        ? getOpeningLesson(activeLevelObj.openingLessonId)
        : null,
    [activeLevelObj.mode, activeLevelObj.openingLessonId],
  );
  const activeVariations = activeLessonSpec?.variations ?? null;
  const resolvedVariationId =
    hudVariationId ?? activeLessonSpec?.initialBranchId;
  const activeCompletedVariationIds = useMemo(
    () =>
      activeLessonSpec?.id
        ? getCompletedVariations(progress, activeLessonSpec.id)
        : [],
    [progress, activeLessonSpec?.id],
  );
  const activeCompletedVariationCount = useMemo(
    () =>
      activeVariations
        ? activeVariations.filter((v) =>
            activeCompletedVariationIds.includes(v.id),
          ).length
        : 0,
    [activeVariations, activeCompletedVariationIds],
  );
  const activeTotalVariations = activeVariations?.length ?? 0;
  const activeAllVariationsMastered =
    activeTotalVariations > 1 &&
    activeCompletedVariationCount >= activeTotalVariations;
  const activeVariationStatusText = activeAllVariationsMastered
    ? activeLessonSpec?.id === '12-2'
      ? `${activeCompletedVariationCount}/${activeTotalVariations} Mastered • 50/50 Random`
      : activeTotalVariations > 2 && activeLessonSpec?.smartVariationRotation
        ? `${activeCompletedVariationCount}/${activeTotalVariations} Mastered • Random`
        : `${activeCompletedVariationCount}/${activeTotalVariations} Mastered`
    : `${activeCompletedVariationCount}/${activeTotalVariations} Variations`;
  const activeVariationCompactTag = activeAllVariationsMastered
    ? activeLessonSpec?.id === '12-2'
      ? `${activeCompletedVariationCount}/${activeTotalVariations} • 50/50`
      : activeTotalVariations > 2 && activeLessonSpec?.smartVariationRotation
        ? `${activeCompletedVariationCount}/${activeTotalVariations} • Rand`
        : `${activeCompletedVariationCount}/${activeTotalVariations} ✓`
    : `${activeCompletedVariationCount}/${activeTotalVariations} Vars`;

  const campaignSummary = useMemo(
    () => computeAllChapterSummaries(progress),
    [progress],
  );
  const aeSummary = useMemo(
    () => computeAdvancedEndgamesSummary(progress),
    [progress],
  );
  const completedChapterIds = useMemo(
    () => getCompletedChapterIdSet(progress),
    [progress],
  );
  const unseenGlossaryCount = useMemo(
    () =>
      getUnseenGlossaryCount(completedChapterIds, progress.seenGlossaryIds),
    [completedChapterIds, progress.seenGlossaryIds],
  );
  const totalStarsEarned = campaignSummary.totalStarsEarned;
  const recommendedLevel = useMemo(
    () => getRecommendedPlayableLevel(progress),
    [progress],
  );
  const hasAnySavedCompletion = Object.keys(progress.completed).length > 0;
  const shouldUseResumeLevel =
    persistenceEnabled &&
    !runWonRef.current &&
    startLevel > 1 &&
    !progress.completed[startLevel] &&
    isLevelUnlocked(startLevel, progress);
  const startPrimaryLevel = shouldUseResumeLevel
    ? getLevelByNumber(startLevel)
    : recommendedLevel;
  const startPrimaryCtaLabel = hasAnySavedCompletion
    ? `Continue ${startPrimaryLevel.code}`
    : `Play ${startPrimaryLevel.code}`;

  const handleHubPrimaryStart = useCallback(() => {
    if (
      persistenceEnabled &&
      !runWonRef.current &&
      startLevel > 1 &&
      !progressRef.current.completed[startLevel] &&
      isLevelUnlocked(startLevel, progressRef.current)
    ) {
      initGame();
      return;
    }
    const target = getRecommendedPlayableLevel(progressRef.current);
    const scoreToKeep = runWonRef.current ? 0 : gameStateRef.current.score;
    const nextBranch = resolveSmartBranchForLevel(
      target.levelNumber,
      progressRef.current,
    );
    setNewlyUnlockedChapterId(null);
    startRun(target.levelNumber, scoreToKeep, nextBranch);
  }, [
    initGame,
    persistenceEnabled,
    resolveSmartBranchForLevel,
    startLevel,
    startRun,
  ]);

  const isMusicPlaying =
    (gameState.status === 'PLAYING' || activeBotMatch !== null) &&
    !isGameMenuOpen &&
    !isHowToPlayOpen;

  const startBtnRef = useAutoFocus<HTMLButtonElement>(
    gameState.status === 'START' &&
      !autoStartPending &&
      assetsReady &&
      !isChapterMapOpen &&
      !isStyleModalOpen &&
      !isRewardsModalOpen &&
      !isSettingsModalOpen &&
      !isFieldGuideOpen &&
      !isBeginnerBotsModalOpen &&
      activeBotMatch === null &&
      !activeBonusModePreview &&
      !isHowToPlayOpen,
  );
  const resumeBtnRef = useAutoFocus<HTMLButtonElement>(
    isGameMenuOpen && !isHowToPlayOpen && !isFieldGuideOpen,
  );
  const nextLvlBtnRef = useAutoFocus<HTMLButtonElement>(
    gameState.status === 'LEVEL_COMPLETE' && !isFieldGuideOpen,
  );
  const retryBtnRef = useAutoFocus<HTMLButtonElement>(
    gameState.status === 'GAME_OVER' && !isFieldGuideOpen,
  );
  const victoryBtnRef = useAutoFocus<HTMLButtonElement>(
    gameState.status === 'VICTORY' && !isFieldGuideOpen,
  );

  const PROMO_CARDS: Array<{
    type: PromotablePiece;
    label: string;
    desc: string;
    keyNum: string;
  }> = [
    {type: 'queen', label: 'Queen', desc: 'All 8 rays', keyNum: '1'},
    {type: 'rook', label: 'Rook', desc: 'Ranks & files', keyNum: '2'},
    {type: 'bishop', label: 'Bishop', desc: 'Diagonals', keyNum: '3'},
    {type: 'knight', label: 'Knight', desc: 'L-leaps', keyNum: '4'},
  ];

  const mobilePromptToneClasses =
    mobileHud.promptTone === 'tip'
      ? 'bg-[#362221] border-[#E57F6C]/55 text-[#FFE5E0]'
      : mobileHud.promptTone === 'praise'
        ? 'bg-[#19302D] border-[#4AB3A6]/55 text-[#DAF7F2]'
        : mobileHud.promptTone === 'hint'
          ? 'bg-[#302A1D] border-[#E6B85C]/55 text-[#FCE8BA]'
          : 'bg-[#1C2429] border-white/15 text-[#E8EDF0]';

  const mobilePromptBadgeClasses =
    mobileHud.promptTone === 'tip'
      ? 'bg-[#D46552]/30 text-[#FFB8AA] border-[#E57F6C]/45'
      : mobileHud.promptTone === 'praise'
        ? 'bg-[#2E7D73]/35 text-[#8EE6DA] border-[#4AB3A6]/45'
        : mobileHud.promptTone === 'hint'
          ? 'bg-[#E6B85C]/25 text-[#FCE3A6] border-[#E6B85C]/50'
          : 'bg-[#2E7D73]/25 text-[#7BD9CC] border-[#4AB3A6]/35';

  return (
    <div
      className="fixed inset-0 w-screen h-[100dvh] overflow-hidden touch-none flex flex-col text-[#F5F2EB] select-none"
      style={{
        fontFamily: getConfig('fontFamily') as string,
        ...playfieldBackdropStyle,
      }}>
      {/* Distinctive Editorial & Geometric Typography */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=JetBrains+Mono:wght@500;700&family=Space+Grotesk:wght@400;500;600;700&display=swap');
        .font-editorial { font-family: 'Fraunces', Georgia, serif; }
        .font-mono-num { font-family: 'JetBrains Mono', monospace; }
      `}</style>

      {!assetsReady && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#232A2F] text-[#F5F2EB] gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-[#4AB3A6] border-t-transparent animate-spin" />
          <div className="text-sm font-medium tracking-wider uppercase text-[#B9C4C8]">
            Preparing Chess Studio...
          </div>
        </div>
      )}

      <BackgroundMusic
        url={MUSIC_URLS.studio}
        isPlaying={isMusicPlaying}
        isMuted={musicMuted}
      />

      {layoutMode === 'desktop' ? (
        <>
          {/* =============================================================== */}
          {/* DESKTOP TOP HUD BAR (Preserved 100% Untouched)                  */}
          {/* =============================================================== */}
          <header className="w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-3 py-1.5 bg-[#1B2329] border-b border-white/10 z-20 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsChapterMapOpen(true);
                }}
                className="h-9 px-2.5 rounded-xl bg-[#253038] hover:bg-[#303E48] border border-white/15 text-xs font-semibold text-[#F5F2EB] whitespace-nowrap transition-colors flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{backgroundColor: activeChapterObj.accent}}
                />
                <span className="font-mono-num">{activeLevelObj.code}</span>
                <span className="max-[400px]:hidden text-[#B9C4C8]">
                  {activeChapterObj.name}
                </span>
              </button>

              {activeLevelObj.mode === 'OPENING' &&
                (activeLevelObj.chapterId === 9 ||
                  activeLevelObj.chapterId === 10 ||
                  activeLevelObj.chapterId === ADVANCED_ENDGAMES_CHAPTER_ID ||
                  activeLevelObj.chapterId === CLUB_READINESS_CHAPTER_ID ||
                  activeLessonSpec?.playerSide === 'black') && (
                  <span
                    className={`h-9 px-2 rounded-xl border text-[10px] font-bold uppercase tracking-wider whitespace-nowrap flex items-center ${
                      activeLessonSpec?.playerSide === 'black'
                        ? 'bg-[#141A1F] text-[#DCE8F4] border-[#8CB4DC]/50'
                        : 'bg-[#F2EDE2]/15 text-[#FAF2DF] border-[#E6C78B]/55'
                    }`}>
                    {activeLessonSpec?.playerSide === 'black' ? 'Black' : 'White'}
                  </span>
                )}

              {activeLevelObj.mode === 'OPENING' ? (
                <div className="h-9 px-2.5 rounded-xl bg-[#232C33] border border-white/10 text-xs font-mono-num whitespace-nowrap text-[#E9E6DD] flex items-center">
                  Step {hudOpeningStep}/{hudOpeningTotal}
                  <span className="text-[#E6B85C] ml-1.5">
                    {hudOpeningMistakes === 0
                      ? '★★★'
                      : hudOpeningMistakes === 1
                        ? '★★☆'
                        : '★☆☆'}
                  </span>
                </div>
              ) : (
                <div className="h-9 px-2.5 rounded-xl bg-[#232C33] border border-white/10 text-xs font-mono-num whitespace-nowrap text-[#E9E6DD] flex items-center">
                  Moves {hudMoves}/{hudMoveLimit}
                  <span className="text-[#4AB3A6] ml-1.5">Par {hudPar}</span>
                </div>
              )}

              <div className="h-9 px-2.5 rounded-xl bg-[#232C33] border border-white/10 text-xs font-mono-num whitespace-nowrap text-[#E9E6DD] flex items-center">
                Score {gameState.score}
              </div>

              <div className="max-[480px]:hidden h-9 px-2.5 rounded-xl bg-[#27231B] border border-[#E6B85C]/35 text-xs font-mono-num whitespace-nowrap text-[#F5D689] flex items-center gap-1">
                <Star size={12} className="fill-[#E6B85C] text-[#E6B85C] shrink-0" />
                {totalStarsEarned}/{TOTAL_LEVELS * 3}
              </div>
            </div>

            {/* Right HUD Controls: Unified Height & Radius */}
            <div className="flex flex-wrap items-center gap-1.5 min-w-0 shrink-0">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsStyleModalOpen(true);
                }}
                aria-label="Open Chess Set and Board Style selector"
                className="shrink-0 h-9 px-2.5 rounded-xl bg-[#253038] hover:bg-[#303E48] text-[#F5F2EB] text-xs font-semibold flex items-center gap-1.5 border border-white/15 whitespace-nowrap transition-colors">
                <StyleTriggerIcon boardPalette={boardPalette} size={14} />
                <span>Style</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsSettingsModalOpen(true);
                }}
                aria-label="Open Settings and Save Data"
                title="Settings & Save Data"
                className="shrink-0 h-9 px-2.5 rounded-xl bg-[#253038] hover:bg-[#303E48] text-[#F5F2EB] text-xs font-semibold flex items-center gap-1.5 border border-white/15 whitespace-nowrap transition-colors">
                <Settings size={14} className="text-[#CBD7DC]" />
                <span>Settings</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  if (gameState.status === 'PLAYING') {
                    setIsGameMenuOpen((prev) => !prev);
                  } else {
                    setIsGameMenuOpen(true);
                  }
                }}
                aria-label="Open Game Menu"
                className="shrink-0 h-9 px-3 rounded-xl bg-[#2E7D73] hover:bg-[#389488] text-white text-xs font-bold tracking-wide flex items-center gap-1.5 border border-[#96DCD2]/35 shadow-sm whitespace-nowrap transition-colors">
                <Menu size={14} />
                <span>Menu</span>
              </button>
            </div>
          </header>

          {/* Subtle Dismissible Blocked-Storage Notice (Desktop Playing Header Area) */}
          {!storageAvailable &&
            !storageNoticeDismissed &&
            gameState.status === 'PLAYING' && (
              <div
                role="status"
                aria-live="polite"
                className="w-full max-w-full bg-[#2B251D] border-b border-[#E6B85C]/50 px-3 py-1.5 text-xs text-[#F9E4B4] flex items-center justify-between gap-3 z-20 shrink-0">
                <span className="min-w-0 leading-snug truncate">
                  {BLOCKED_STORAGE_NOTICE_TEXT}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsSettingsModalOpen(true);
                    }}
                    className="min-h-[28px] px-2.5 py-0.5 rounded-md bg-[#E6B85C]/22 hover:bg-[#E6B85C]/32 border border-[#E6B85C]/55 text-[11px] font-bold text-[#FCE3A6] whitespace-nowrap">
                    Export Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setStorageNoticeDismissed(true);
                    }}
                    aria-label="Dismiss storage notice"
                    className="min-w-[28px] min-h-[28px] rounded-md hover:bg-white/10 text-[#E6CFA0] flex items-center justify-center">
                    <X size={13} />
                  </button>
                </div>
              </div>
            )}

          {/* DESKTOP SCROLLABLE MOVE-HISTORY STRIP (+ compact variation switch pills on 12-1 / 12-2) */}
          {activeLevelObj.mode === 'OPENING' && gameState.status === 'PLAYING' && (
            <div className="w-full max-w-full overflow-x-hidden bg-[#192025]/95 border-b border-white/10 px-2 sm:px-3 py-1 z-20 shrink-0 flex flex-wrap items-center justify-between gap-2">
              {activeVariations && activeVariations.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <div
                    role="tablist"
                    aria-label="Opening variations"
                    className="flex flex-wrap items-center gap-1 bg-[#12181C] p-0.5 rounded-lg border border-white/10">
                    {activeVariations.map((v) => {
                      const isActive = resolvedVariationId === v.id;
                      const isDone = activeCompletedVariationIds.includes(v.id);
                      const pillLabel =
                        activeVariations.length > 2
                          ? (v.shortLabel ?? v.label)
                          : v.label;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          title={`${v.label}${v.subtitle ? ` — ${v.subtitle}` : ''}${isDone ? ' (Completed)' : ''}`}
                          onClick={() => handleSwitchVariation(v.id)}
                          className={`min-h-[30px] px-2.5 py-1 rounded-md text-[11px] font-bold whitespace-nowrap flex items-center gap-1 transition-colors ${
                            isActive
                              ? 'bg-[#E09B4A] text-[#1A1510] shadow-sm'
                              : isDone
                                ? 'text-[#A8EFE2] bg-[#2E7D73]/18 hover:bg-[#2E7D73]/30'
                                : 'text-[#B9C8CE] hover:text-white hover:bg-white/10'
                          }`}>
                          {isDone && (
                            <span
                              aria-label="Completed"
                              className={`text-[10px] font-black leading-none ${
                                isActive ? 'text-[#163631]' : 'text-[#5FE0CC]'
                              }`}>
                              ✓
                            </span>
                          )}
                          <span>{pillLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                  <span
                    className={`px-2 py-1 rounded-md text-[10px] font-mono-num font-semibold border whitespace-nowrap ${
                      activeAllVariationsMastered
                        ? 'bg-[#2E7D73]/22 border-[#4AB3A6]/50 text-[#B4F5E9]'
                        : 'bg-[#232D34] border-white/10 text-[#B6C5CB]'
                    }`}>
                    {activeVariationStatusText}
                  </span>
                </div>
              )}

              <div className="flex-1 min-w-0 flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#9AA8B0] whitespace-nowrap shrink-0">
                  Moves
                </span>
                <div
                  ref={moveLogScrollRef}
                  aria-label="Move history log"
                  className="flex-1 min-w-0 max-h-[42px] sm:max-h-[46px] [@media(max-height:450px)]:max-h-[26px] overflow-y-auto touch-auto flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono-num text-[10px] sm:text-[11px] leading-tight pr-1">
                  {moveLogPairs.length === 0 ? (
                    <span className="text-[#7F8C94] italic">Starting position</span>
                  ) : (
                    moveLogPairs.map((pair, idx) => {
                      const isLatest = idx === moveLogPairs.length - 1;
                      return (
                        <span
                          key={pair.num}
                          className={`px-1.5 py-0.5 rounded whitespace-nowrap ${
                            isLatest
                              ? 'bg-[#2E7D73]/30 text-[#E9FAF7] border border-[#4AB3A6]/45 font-bold'
                              : 'bg-[#242E35] text-[#CFD8DC] border border-white/5'
                          }`}>
                          <span className="text-[#8DA0A8] mr-0.5">{pair.num}.</span>
                          <span>{pair.white}</span>
                          {pair.black && (
                            <span className="ml-1 text-[#E6D9BE]">{pair.black}</span>
                          )}
                        </span>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          )}

          {/* DESKTOP PLAYFIELD CANVAS CONTAINER */}
          <div
            className="flex-1 w-full min-h-0 flex items-center justify-center relative"
            style={playfieldBackdropStyle}>
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerCancel}
              onLostPointerCapture={handleCanvasLostPointerCapture}
              onPointerLeave={handleCanvasPointerLeave}
              onContextMenu={(e) => e.preventDefault()}
              style={{
                aspectRatio: `${canvasWidth} / ${canvasHeight}`,
                width: `min(100%, calc(100vh * ${canvasWidth} / ${canvasHeight}))`,
                WebkitTouchCallout: 'none',
              }}
              className="h-auto max-w-full max-h-full select-none touch-none"
            />

            {/* DESKTOP RIGHT SIDEBAR CONTROLS (Guide + Undo / Reset / Hint) */}
            {assetsReady &&
              gameState.status === 'PLAYING' &&
              !isGameMenuOpen &&
              !isHowToPlayOpen &&
              !isChapterMapOpen &&
              !isStyleModalOpen &&
              !isRewardsModalOpen &&
              !isSettingsModalOpen &&
              !isFieldGuideOpen &&
              !activeBonusModePreview &&
              !pendingPromotion && (
                <div className="absolute inset-0 z-20 pointer-events-none">
                  <div
                    className="absolute right-8 flex flex-row sm:flex-col items-end justify-end gap-2.5 max-w-[calc(100%-64px)]"
                    style={{
                      bottom: 'calc(28px + env(safe-area-inset-bottom, 0px))',
                    }}>
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        handleOpenFieldGuide();
                      }}
                      aria-label={
                        unseenGlossaryCount > 0
                          ? `Open Chess Field Guide (${unseenGlossaryCount} new terms)`
                          : 'Open Chess Field Guide'
                      }
                      className="pointer-events-auto relative min-w-[48px] min-h-[44px] px-3.5 py-2 rounded-xl bg-[#203331]/95 hover:bg-[#2A4240] text-[#E3F7F3] border border-[#4AB3A6]/45 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all">
                      <BookOpenIcon size={15} className="text-[#72DCD0]" />
                      <span>Guide</span>
                      {unseenGlossaryCount > 0 && (
                        <span
                          aria-label={`${unseenGlossaryCount} new Field Guide terms unlocked`}
                          className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#E6B85C] ring-2 ring-[#203331]"
                        />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleUndo}
                      disabled={!canUndo}
                      aria-label="Undo last move"
                      className={`pointer-events-auto min-w-[48px] min-h-[48px] px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-lg transition-all ${
                        canUndo
                          ? 'bg-[#263138]/95 hover:bg-[#32414A] text-[#F5F2EB] border-white/20 active:scale-95'
                          : 'bg-[#1F272C]/70 text-[#7F8C94] border-white/10 cursor-not-allowed'
                      }`}>
                      <ArrowLeft size={16} />
                      <span>Undo</span>
                      {!showTouchControls && (
                        <span className="text-[10px] font-mono-num text-[#9AA8B0]">
                          [Z]
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleResetLevel}
                      aria-label="Reset current puzzle"
                      className="pointer-events-auto min-w-[48px] min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#263138]/95 hover:bg-[#32414A] text-[#F5F2EB] border border-white/20 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all">
                      <RotateCw size={15} />
                      <span>Reset</span>
                      {!showTouchControls && (
                        <span className="text-[10px] font-mono-num text-[#9AA8B0]">
                          [R]
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleHint}
                      aria-label="Show optimal hint"
                      className="pointer-events-auto min-w-[48px] min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#2E7D73]/95 hover:bg-[#39968A] text-white border border-[#96DCD2]/40 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all">
                      <Sparkles size={15} />
                      <span>Hint</span>
                      {!showTouchControls && (
                        <span className="text-[10px] font-mono-num text-[#D5F3EE]">
                          [H]
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              )}
          </div>
        </>
      ) : layoutMode === 'mobile-portrait' ? (
        <>
          {/* =============================================================== */}
          {/* MOBILE PORTRAIT: COMPACT SINGLE-ROW TOP BAR (360px safe)        */}
          {/* =============================================================== */}
          <header className="w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 px-2 py-1.5 bg-[#1B2329] border-b border-white/10 z-20 shrink-0">
            <div className="flex flex-wrap items-center gap-1 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsChapterMapOpen(true);
                }}
                aria-label="Back to Chapter Map"
                title="Chapter Map"
                className="shrink-0 min-w-[38px] min-h-[40px] h-10 w-[38px] rounded-xl bg-[#253038] active:scale-95 border border-white/15 text-[#F5F2EB] flex items-center justify-center transition-all">
                <ArrowLeft size={15} />
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsChapterMapOpen(true);
                }}
                className="min-w-0 min-h-[40px] h-10 px-2 rounded-xl bg-[#232C33] border border-white/12 flex items-center gap-1.5 text-left">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{backgroundColor: activeChapterObj.accent}}
                />
                <span className="font-mono-num text-[11px] min-[400px]:text-xs font-bold text-[#F5F2EB] shrink-0">
                  {activeLevelObj.code}
                </span>
                <span className="max-[420px]:hidden text-[11px] font-medium text-[#C5D1D6] truncate max-w-[110px]">
                  {activeLevelObj.title}
                </span>
              </button>

              {activeLevelObj.mode === 'OPENING' ? (
                <div className="min-h-[40px] h-10 px-2 rounded-xl bg-[#232C33] border border-white/10 text-[10.5px] font-mono-num whitespace-nowrap text-[#E9E6DD] flex items-center">
                  <span>
                    {hudOpeningStep}/{hudOpeningTotal}
                  </span>
                  <span className="max-[400px]:hidden text-[#E6B85C] ml-1">
                    {hudOpeningMistakes === 0
                      ? '★★★'
                      : hudOpeningMistakes === 1
                        ? '★★☆'
                        : '★☆☆'}
                  </span>
                </div>
              ) : (
                <div className="min-h-[40px] h-10 px-2 rounded-xl bg-[#232C33] border border-white/10 text-[10.5px] font-mono-num whitespace-nowrap text-[#E9E6DD] flex items-center">
                  {hudMoves}/{hudMoveLimit}
                  <span className="text-[#4AB3A6] ml-1">P{hudPar}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1 min-w-0 shrink-0">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  handleOpenFieldGuide();
                }}
                aria-label={
                  unseenGlossaryCount > 0
                    ? `Open Chess Field Guide (${unseenGlossaryCount} new terms)`
                    : 'Open Chess Field Guide'
                }
                title="Chess Field Guide"
                className="relative shrink-0 min-w-[38px] min-h-[40px] h-10 px-2 rounded-xl bg-[#213331] active:scale-95 border border-[#4AB3A6]/45 text-[#CCF5EE] flex items-center justify-center gap-1 transition-all">
                <BookOpenIcon size={15} className="text-[#72DCD0] shrink-0" />
                <span className="hidden min-[520px]:inline text-[11px] font-semibold">
                  Guide
                </span>
                {unseenGlossaryCount > 0 && (
                  <span
                    aria-label={`${unseenGlossaryCount} new Field Guide terms unlocked`}
                    className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#E6B85C] ring-2 ring-[#213331]"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsStyleModalOpen(true);
                }}
                aria-label="Open Chess Set and Board Style selector"
                className="shrink-0 min-w-[38px] min-h-[40px] h-10 w-[38px] rounded-xl bg-[#253038] active:scale-95 border border-white/15 flex items-center justify-center transition-all">
                <StyleTriggerIcon boardPalette={boardPalette} size={14} />
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsSettingsModalOpen(true);
                }}
                aria-label="Open Settings and Save Data"
                title="Settings & Save Data"
                className="shrink-0 min-w-[38px] min-h-[40px] h-10 w-[38px] rounded-xl bg-[#253038] active:scale-95 border border-white/15 flex items-center justify-center transition-all">
                <Settings size={14} className="text-[#CBD7DC]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen((prev) => !prev);
                }}
                aria-label="Open Game Menu"
                className="shrink-0 min-w-[38px] min-h-[40px] h-10 w-[38px] rounded-xl bg-[#2E7D73] active:scale-95 text-white border border-[#96DCD2]/35 flex items-center justify-center shadow-sm transition-all">
                <Menu size={15} />
              </button>
            </div>
          </header>

          {/* Subtle Dismissible Blocked-Storage Notice (Mobile Portrait) */}
          {!storageAvailable &&
            !storageNoticeDismissed &&
            gameState.status === 'PLAYING' && (
              <div
                role="status"
                aria-live="polite"
                className="w-full max-w-full bg-[#2B251D] border-b border-[#E6B85C]/50 px-2 py-1.5 text-[10.5px] text-[#F9E4B4] flex items-center justify-between gap-2 z-20 shrink-0">
                <span className="flex-1 min-w-0 leading-snug">
                  {BLOCKED_STORAGE_NOTICE_TEXT}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsSettingsModalOpen(true);
                    }}
                    className="min-h-[28px] px-2 py-0.5 rounded-md bg-[#E6B85C]/22 border border-[#E6B85C]/55 text-[10px] font-bold text-[#FCE3A6] whitespace-nowrap">
                    Export Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setStorageNoticeDismissed(true);
                    }}
                    aria-label="Dismiss storage notice"
                    className="min-w-[28px] min-h-[28px] rounded-md hover:bg-white/10 text-[#E6CFA0] flex items-center justify-center">
                    <X size={13} />
                  </button>
                </div>
              </div>
            )}

          {/* MOBILE PORTRAIT: SLIM OBJECTIVE / COACH TIP STRIP (+ compact variation switch pills on 12-1 / 12-2) */}
          <div className="w-full px-2 pt-1.5 pb-1 shrink-0 relative z-20 flex flex-col gap-1">
            {activeVariations &&
              activeVariations.length > 1 &&
              gameState.status === 'PLAYING' && (
                <div className="w-full flex flex-col gap-1 bg-[#161D22] p-1 rounded-xl border border-white/10">
                  <div
                    role="tablist"
                    aria-label="Opening variations"
                    className={`w-full ${
                      activeVariations.length > 4
                        ? 'flex flex-wrap items-center justify-center gap-1'
                        : 'grid grid-cols-2 gap-1.5'
                    }`}>
                    {activeVariations.map((v) => {
                      const isActive = resolvedVariationId === v.id;
                      const isDone = activeCompletedVariationIds.includes(v.id);
                      const isManyVars = activeVariations.length > 4;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => handleSwitchVariation(v.id)}
                          className={`${
                            isManyVars
                              ? 'min-h-[32px] px-2 py-1 text-[10.5px] flex-auto min-w-[calc(30%-4px)]'
                              : 'min-h-[38px] px-2 py-1 text-[11px]'
                          } rounded-lg font-bold whitespace-nowrap truncate flex items-center justify-center gap-1 active:scale-[0.98] transition-all ${
                            isActive
                              ? 'bg-[#E09B4A] text-[#1A1510] shadow-sm'
                              : isDone
                                ? 'bg-[#1F3330] text-[#BAF5EA] border border-[#4AB3A6]/45'
                                : 'bg-[#222B31] text-[#C5D2D8] border border-white/10'
                          }`}>
                          {isDone && (
                            <span
                              className={`text-[10px] font-black shrink-0 ${
                                isActive ? 'text-[#163631]' : 'text-[#5FE0CC]'
                              }`}>
                              ✓
                            </span>
                          )}
                          <span className="truncate">
                            {v.shortLabel ?? v.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div
                    className={`w-full text-center text-[10px] font-mono-num font-semibold px-1.5 py-0.5 rounded-md truncate ${
                      activeAllVariationsMastered
                        ? 'text-[#A8F2E6] bg-[#1B3330]'
                        : 'text-[#B4C4CC]'
                    }`}>
                    {activeVariationStatusText}
                  </div>
                </div>
              )}

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setIsTipExpanded((prev) => !prev);
              }}
              aria-expanded={isTipExpanded}
              className={`w-full rounded-xl border px-2.5 py-1.5 text-left flex items-start gap-2 transition-colors ${mobilePromptToneClasses}`}>
              <div className="flex flex-col items-start gap-1 shrink-0 mt-0.5">
                <span
                  className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border whitespace-nowrap ${mobilePromptBadgeClasses}`}>
                  {mobileHud.promptLabel}
                </span>
                {activeLevelObj.mode === 'OPENING' &&
                  (activeLevelObj.chapterId === 9 ||
                    activeLevelObj.chapterId === 10 ||
                    activeLevelObj.chapterId === ADVANCED_ENDGAMES_CHAPTER_ID ||
                    activeLevelObj.chapterId === CLUB_READINESS_CHAPTER_ID ||
                    activeLessonSpec?.playerSide === 'black') && (
                    <span
                      className={`text-[8.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border whitespace-nowrap ${
                        activeLessonSpec?.playerSide === 'black'
                          ? 'bg-[#141A1F] text-[#DCE8F4] border-[#8CB4DC]/50'
                          : 'bg-[#F2EDE2]/15 text-[#FAF2DF] border-[#E6C78B]/55'
                      }`}>
                      {activeLessonSpec?.playerSide === 'black' ? 'Black' : 'White'}
                    </span>
                  )}
              </div>
              <span className="flex-1 min-w-0 text-[11px] leading-snug line-clamp-2 font-medium">
                {mobileHud.promptText}
              </span>
              <span className="text-[10px] font-mono-num text-[#9AAAB2] shrink-0 mt-0.5">
                {isTipExpanded ? '▲' : '▼'}
              </span>
            </button>

            {isTipExpanded && (
              <div
                style={{backgroundColor: '#1E272D'}}
                className="absolute left-2 right-2 top-full mt-1 z-30 rounded-xl bg-[#1E272D] border border-[#616F78] p-3 shadow-[0_18px_40px_rgba(0,0,0,0.68),0_4px_12px_rgba(0,0,0,0.45)] flex flex-col gap-2 max-h-[45dvh] overflow-y-auto touch-auto">
                <div className="flex items-center justify-between gap-2 border-b border-[#344149] pb-1.5">
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono-num uppercase text-[#6CD4C6] font-bold">
                      Stage {activeLevelObj.code} • {activeChapterObj.name}
                    </div>
                    <div className="font-editorial text-sm font-bold text-[#F7F4EE] leading-snug">
                      {activeLevelObj.title}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsTipExpanded(false)}
                    aria-label="Collapse tip"
                    className="min-w-[36px] min-h-[36px] rounded-lg bg-[#2E3A42] active:bg-[#3A4852] border border-[#72828C] flex items-center justify-center text-[#F5F2EB] shrink-0 transition-colors">
                    <X size={15} />
                  </button>
                </div>
                <p className="text-xs text-[#F2F5F7] leading-relaxed">
                  {mobileHud.promptText}
                </p>
                {!activeLevelObj.isExamLesson &&
                  mobileHud.ruleTip &&
                  mobileHud.ruleTip !== mobileHud.promptText && (
                    <div
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] border ${
                        activeLevelObj.chapterId === 12
                          ? 'bg-[#2F261B] border-[#E09B4A]/60 text-[#FDEED4]'
                          : 'bg-[#18302C] border-[#4AB3A6]/60 text-[#DCF5F0]'
                      }`}>
                      <span
                        className={`font-bold uppercase tracking-wider text-[9px] mr-1.5 ${
                          activeLevelObj.chapterId === 12
                            ? 'text-[#F5BA70]'
                            : 'text-[#6ED8C9]'
                        }`}>
                        {activeLevelObj.chapterId === 12 ? 'Core Idea:' : 'Tip:'}
                      </span>
                      {mobileHud.ruleTip}
                    </div>
                  )}
                {mobileHud.checklist && mobileHud.checklist.items.length > 0 && (
                  <div className="flex flex-col gap-1 pt-0.5">
                    {mobileHud.checklist.items.map((item, idx) => {
                      const done = idx < mobileHud.checklist!.activeIdx;
                      const active = idx === mobileHud.checklist!.activeIdx;
                      return (
                        <div
                          key={idx}
                          className={`text-[11px] flex items-center gap-1.5 ${
                            done
                              ? 'text-[#8BE3D6] line-through opacity-85'
                              : active
                                ? 'text-[#F7F4EE] font-semibold'
                                : 'text-[#B8C6CD]'
                          }`}>
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              done
                                ? 'bg-[#4AB3A6]'
                                : active
                                  ? 'bg-[#E6B85C]'
                                  : 'bg-[#56646D]'
                            }`}
                          />
                          <span>{item}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="flex items-center justify-between text-[11px] font-mono-num text-[#B9C7CE] pt-1 border-t border-[#344149]">
                  <span>{mobileHud.targetsText}</span>
                  <span>Score {gameState.score}</span>
                </div>
              </div>
            )}
          </div>

          {/* MOBILE PORTRAIT: MAXIMIZED CENTERED SQUARE CHESSBOARD */}
          <div
            ref={mobileBoardWrapRef}
            className="flex-1 w-full min-h-0 flex items-center justify-center px-2 py-1 relative"
            style={playfieldBackdropStyle}>
            <canvas
              ref={canvasRef}
              width={MOBILE_BOARD_CANVAS_SIZE}
              height={MOBILE_BOARD_CANVAS_SIZE}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerCancel}
              onLostPointerCapture={handleCanvasLostPointerCapture}
              onPointerLeave={handleCanvasPointerLeave}
              onContextMenu={(e) => e.preventDefault()}
              style={{
                width: `${mobileBoardPx}px`,
                height: `${mobileBoardPx}px`,
                WebkitTouchCallout: 'none',
              }}
              className="max-w-full max-h-full aspect-square select-none touch-none"
            />
          </div>

          {/* MOBILE PORTRAIT: SINGLE-LINE HORIZONTALLY SCROLLABLE MOVE-HISTORY STRIP (8x8 Opening/Checkmate) */}
          {activeLevelObj.mode === 'OPENING' && gameState.status === 'PLAYING' && (
            <div className="w-full max-w-full bg-[#192025]/95 border-t border-white/10 px-2.5 py-1 shrink-0 flex items-center gap-2 z-20">
              <span className="text-[9px] font-bold uppercase tracking-wider text-[#9AA8B0] whitespace-nowrap shrink-0">
                Moves
              </span>
              <div
                ref={mobileMoveLogScrollRef}
                aria-label="Move history log"
                className="flex-1 min-w-0 overflow-x-auto touch-auto whitespace-nowrap flex items-center gap-1.5 font-mono-num text-[11px] leading-tight py-0.5">
                {moveLogPairs.length === 0 ? (
                  <span className="text-[#7F8C94] italic text-[10px]">
                    Starting position
                  </span>
                ) : (
                  moveLogPairs.map((pair, idx) => {
                    const isLatest = idx === moveLogPairs.length - 1;
                    return (
                      <span
                        key={pair.num}
                        className={`px-1.5 py-0.5 rounded whitespace-nowrap shrink-0 ${
                          isLatest
                            ? 'bg-[#2E7D73]/30 text-[#E9FAF7] border border-[#4AB3A6]/45 font-bold'
                            : 'bg-[#242E35] text-[#CFD8DC] border border-white/5'
                        }`}>
                        <span className="text-[#8DA0A8] mr-0.5">{pair.num}.</span>
                        <span>{pair.white}</span>
                        {pair.black && (
                          <span className="ml-1 text-[#E6D9BE]">{pair.black}</span>
                        )}
                      </span>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* MOBILE PORTRAIT: THUMB-FRIENDLY BOTTOM ACTION BAR (Undo / Reset / Hint, >= 48px) */}
          <div
            role="toolbar"
            aria-label="Board actions"
            className="w-full shrink-0 bg-[#1B2227]/95 border-t border-white/10 px-3 pt-2 z-20"
            style={{
              paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
            }}>
            <div className="w-full max-w-md mx-auto grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={handleUndo}
                disabled={!canUndo}
                aria-label="Undo last move"
                className={`min-h-[48px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 shadow-md transition-all ${
                  canUndo
                    ? 'bg-[#263138] active:bg-[#32414A] text-[#F5F2EB] border-white/20 active:scale-95'
                    : 'bg-[#1F272C]/70 text-[#7F8C94] border-white/10 cursor-not-allowed'
                }`}>
                <ArrowLeft size={16} />
                <span>Undo</span>
              </button>

              <button
                type="button"
                onClick={handleResetLevel}
                aria-label="Reset current puzzle"
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#263138] active:bg-[#32414A] text-[#F5F2EB] border border-white/20 text-xs font-bold flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all">
                <RotateCw size={15} />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={handleHint}
                aria-label="Show optimal hint"
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#2E7D73] active:bg-[#39968A] text-white border border-[#96DCD2]/40 text-xs font-bold flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all">
                <Sparkles size={15} />
                <span>Hint</span>
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* =============================================================== */}
          {/* MOBILE LANDSCAPE: COMPACT SINGLE-ROW TOP BAR (<= 44px)          */}
          {/* =============================================================== */}
          <header className="w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 px-2.5 py-1 bg-[#1B2329] border-b border-white/10 z-20 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsChapterMapOpen(true);
                }}
                aria-label="Back to Chapter Map"
                className="shrink-0 h-9 w-9 rounded-xl bg-[#253038] active:scale-95 border border-white/15 text-[#F5F2EB] flex items-center justify-center transition-all">
                <ArrowLeft size={15} />
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsChapterMapOpen(true);
                }}
                className="min-w-0 h-9 px-2.5 rounded-xl bg-[#232C33] border border-white/12 flex items-center gap-1.5 text-left">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{backgroundColor: activeChapterObj.accent}}
                />
                <span className="font-mono-num text-[11px] font-bold text-[#F5F2EB] shrink-0">
                  {activeLevelObj.code}
                </span>
                <span className="text-[11px] font-medium text-[#C5D1D6] truncate max-w-[170px]">
                  {activeLevelObj.title}
                </span>
              </button>

              {activeLevelObj.mode === 'OPENING' ? (
                <div className="h-9 px-2 rounded-xl bg-[#232C33] border border-white/10 text-[10.5px] font-mono-num whitespace-nowrap text-[#E9E6DD] flex items-center">
                  Step {hudOpeningStep}/{hudOpeningTotal}
                  <span className="text-[#E6B85C] ml-1">
                    {hudOpeningMistakes === 0
                      ? '★★★'
                      : hudOpeningMistakes === 1
                        ? '★★☆'
                        : '★☆☆'}
                  </span>
                </div>
              ) : (
                <div className="h-9 px-2 rounded-xl bg-[#232C33] border border-white/10 text-[10.5px] font-mono-num whitespace-nowrap text-[#E9E6DD] flex items-center">
                  Moves {hudMoves}/{hudMoveLimit}
                  <span className="text-[#4AB3A6] ml-1.5">Par {hudPar}</span>
                </div>
              )}

              <div className="max-[640px]:hidden h-9 px-2 rounded-xl bg-[#232C33] border border-white/10 text-[10.5px] font-mono-num whitespace-nowrap text-[#E9E6DD] flex items-center">
                Score {gameState.score}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 min-w-0 shrink-0">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  handleOpenFieldGuide();
                }}
                aria-label={
                  unseenGlossaryCount > 0
                    ? `Open Chess Field Guide (${unseenGlossaryCount} new terms)`
                    : 'Open Chess Field Guide'
                }
                title="Chess Field Guide"
                className="relative shrink-0 h-9 px-2.5 rounded-xl bg-[#213331] active:scale-95 border border-[#4AB3A6]/45 text-[11px] font-semibold text-[#CCF5EE] flex items-center gap-1 transition-all">
                <BookOpenIcon size={14} className="text-[#72DCD0] shrink-0" />
                <span className="hidden sm:inline">Guide</span>
                {unseenGlossaryCount > 0 && (
                  <span
                    aria-label={`${unseenGlossaryCount} new Field Guide terms unlocked`}
                    className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#E6B85C] ring-2 ring-[#213331]"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsStyleModalOpen(true);
                }}
                aria-label="Open Chess Set and Board Style selector"
                className="shrink-0 h-9 px-2.5 rounded-xl bg-[#253038] active:scale-95 border border-white/15 text-[11px] font-semibold text-[#F5F2EB] flex items-center gap-1.5 transition-all">
                <StyleTriggerIcon boardPalette={boardPalette} size={14} />
                <span className="hidden sm:inline">Style</span>
              </button>

              <button
                type="button"
                onClick={handleToggleAllAudio}
                aria-label={isAllAudioMuted ? 'Unmute audio' : 'Mute audio'}
                className="shrink-0 h-9 w-9 rounded-xl bg-[#253038] active:scale-95 border border-white/15 flex items-center justify-center transition-all">
                {isAllAudioMuted ? (
                  <VolumeX size={15} className="text-[#D46552]" />
                ) : (
                  <Volume2 size={15} className="text-[#4AB3A6]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsSettingsModalOpen(true);
                }}
                aria-label="Open Settings and Save Data"
                title="Settings & Save Data"
                className="shrink-0 h-9 w-9 rounded-xl bg-[#253038] active:scale-95 border border-white/15 flex items-center justify-center transition-all">
                <Settings size={14} className="text-[#CBD7DC]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen((prev) => !prev);
                }}
                aria-label="Open Game Menu"
                className="shrink-0 h-9 px-2.5 rounded-xl bg-[#2E7D73] active:scale-95 text-white text-[11px] font-bold flex items-center gap-1 border border-[#96DCD2]/35 shadow-sm transition-all">
                <Menu size={14} />
                <span>Menu</span>
              </button>
            </div>
          </header>

          {/* Subtle Dismissible Blocked-Storage Notice (Mobile Landscape) */}
          {!storageAvailable &&
            !storageNoticeDismissed &&
            gameState.status === 'PLAYING' && (
              <div
                role="status"
                aria-live="polite"
                className="w-full max-w-full bg-[#2B251D] border-b border-[#E6B85C]/50 px-2.5 py-1 text-[10.5px] text-[#F9E4B4] flex items-center justify-between gap-2 z-20 shrink-0">
                <span className="flex-1 min-w-0 truncate">
                  {BLOCKED_STORAGE_NOTICE_TEXT}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsSettingsModalOpen(true);
                    }}
                    className="min-h-[26px] px-2 rounded-md bg-[#E6B85C]/22 border border-[#E6B85C]/55 text-[10px] font-bold text-[#FCE3A6] whitespace-nowrap">
                    Export Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setStorageNoticeDismissed(true);
                    }}
                    aria-label="Dismiss storage notice"
                    className="min-w-[26px] min-h-[26px] rounded-md hover:bg-white/10 text-[#E6CFA0] flex items-center justify-center">
                    <X size={12} />
                  </button>
                </div>
              </div>
            )}

          {/* MOBILE LANDSCAPE: MAXIMIZED VERTICAL BOARD + COMPACT RIGHT TACTICAL PANEL */}
          <div
            className="flex-1 min-h-0 w-full flex flex-row items-stretch gap-2 px-2 py-1.5 overflow-hidden"
            style={{
              ...playfieldBackdropStyle,
              paddingBottom: 'calc(6px + env(safe-area-inset-bottom, 0px))',
              paddingLeft: 'calc(8px + env(safe-area-inset-left, 0px))',
              paddingRight: 'calc(8px + env(safe-area-inset-right, 0px))',
            }}>
            {/* Left: Maximized Vertically-Fitted Square Chessboard */}
            <div
              ref={mobileBoardWrapRef}
              className="h-full aspect-square max-w-[58%] shrink-0 flex items-center justify-center relative">
              <canvas
                ref={canvasRef}
                width={MOBILE_BOARD_CANVAS_SIZE}
                height={MOBILE_BOARD_CANVAS_SIZE}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerCancel}
                onLostPointerCapture={handleCanvasLostPointerCapture}
                onPointerLeave={handleCanvasPointerLeave}
                onContextMenu={(e) => e.preventDefault()}
                style={{
                  width: `${mobileBoardPx}px`,
                  height: `${mobileBoardPx}px`,
                  WebkitTouchCallout: 'none',
                }}
                className="max-w-full max-h-full aspect-square select-none touch-none"
              />
            </div>

            {/* Right: Zero-Overflow Compact Tactical Panel */}
            <div className="flex-1 min-w-0 h-full flex flex-col justify-between gap-1.5 overflow-hidden">
              <div className="flex-1 min-h-0 overflow-y-auto touch-auto flex flex-col gap-1.5 pr-0.5">
                {/* Compact Variation Switch Pills (12-1 & 12-2) */}
                {activeVariations &&
                  activeVariations.length > 1 &&
                  gameState.status === 'PLAYING' && (
                    <div className="w-full flex flex-col gap-1 bg-[#161D22] p-1 rounded-xl border border-white/10 shrink-0">
                      <div
                        role="tablist"
                        aria-label="Opening variations"
                        className={`w-full ${
                          activeVariations.length > 4
                            ? 'flex flex-wrap items-center justify-center gap-1'
                            : 'grid grid-cols-2 gap-1'
                        }`}>
                        {activeVariations.map((v) => {
                          const isActive = resolvedVariationId === v.id;
                          const isDone = activeCompletedVariationIds.includes(
                            v.id,
                          );
                          const isManyVars = activeVariations.length > 4;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              role="tab"
                              aria-selected={isActive}
                              onClick={() => handleSwitchVariation(v.id)}
                              className={`${
                                isManyVars
                                  ? 'min-h-[30px] px-1.5 py-1 text-[10px] flex-auto min-w-[calc(31%-4px)]'
                                  : 'min-h-[34px] px-1.5 py-1 text-[10.5px]'
                              } rounded-lg font-bold whitespace-nowrap truncate flex items-center justify-center gap-1 active:scale-[0.98] transition-all ${
                                isActive
                                  ? 'bg-[#E09B4A] text-[#1A1510] shadow-sm'
                                  : isDone
                                    ? 'bg-[#1F3330] text-[#BAF5EA] border border-[#4AB3A6]/45'
                                    : 'bg-[#222B31] text-[#C5D2D8] border border-white/10'
                              }`}>
                              {isDone && (
                                <span
                                  className={`text-[9.5px] font-black shrink-0 ${
                                    isActive
                                      ? 'text-[#163631]'
                                      : 'text-[#5FE0CC]'
                                  }`}>
                                  ✓
                                </span>
                              )}
                              <span className="truncate">
                                {v.shortLabel ?? v.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <div
                        className={`text-center text-[9.5px] font-mono-num font-semibold truncate ${
                          activeAllVariationsMastered
                            ? 'text-[#9AECE0]'
                            : 'text-[#9FB0B8]'
                        }`}>
                        {activeVariationCompactTag}
                      </div>
                    </div>
                  )}

                {/* Objective / Coach Tip Card */}
                <div
                  className={`rounded-xl border px-2.5 py-2 flex flex-col gap-1 ${mobilePromptToneClasses}`}>
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border whitespace-nowrap ${mobilePromptBadgeClasses}`}>
                      {mobileHud.promptLabel}
                    </span>
                    <span
                      className={`text-[10px] font-mono-num truncate ${
                        activeLessonSpec?.playerSide === 'black'
                          ? 'text-[#DCE8F4] font-semibold'
                          : 'text-[#9FB0B8]'
                      }`}>
                      {mobileHud.targetsText}
                    </span>
                  </div>
                  <p className="text-[11px] leading-snug font-medium">
                    {mobileHud.promptText}
                  </p>
                </div>

                {/* Opening/Checkmate Scrollable Move Log OR Piece Craft Tip */}
                {activeLevelObj.mode === 'OPENING' ? (
                  <>
                    <div className="rounded-xl bg-[#1A2227]/95 border border-white/10 px-2.5 py-1.5 flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-[#9AA8B0]">
                        <span>Move Log</span>
                        {hudMoveLog.length > 0 && (
                          <span className="font-mono-num text-[#4AB3A6]">
                            {Math.ceil(hudMoveLog.length / 2)}m
                          </span>
                        )}
                      </div>
                      <div
                        ref={mobileMoveLogScrollRef}
                        aria-label="Move history log"
                        className="max-h-[58px] overflow-y-auto touch-auto flex flex-wrap items-center gap-1 font-mono-num text-[10px] leading-tight">
                        {moveLogPairs.length === 0 ? (
                          <span className="text-[#7F8C94] italic">
                            Starting position
                          </span>
                        ) : (
                          moveLogPairs.map((pair, idx) => {
                            const isLatest = idx === moveLogPairs.length - 1;
                            return (
                              <span
                                key={pair.num}
                                className={`px-1.5 py-0.5 rounded whitespace-nowrap ${
                                  isLatest
                                    ? 'bg-[#2E7D73]/30 text-[#E9FAF7] border border-[#4AB3A6]/45 font-bold'
                                    : 'bg-[#242E35] text-[#CFD8DC] border border-white/5'
                                }`}>
                                <span className="text-[#8DA0A8] mr-0.5">
                                  {pair.num}.
                                </span>
                                <span>{pair.white}</span>
                                {pair.black && (
                                  <span className="ml-1 text-[#E6D9BE]">
                                    {pair.black}
                                  </span>
                                )}
                              </span>
                            );
                          })
                        )}
                      </div>
                    </div>
                    {!activeLevelObj.isExamLesson &&
                      activeLevelObj.chapterId === 12 &&
                      mobileHud.ruleTip && (
                        <div className="rounded-xl bg-[#2A231C] border border-[#E09B4A]/35 px-2.5 py-1.5 text-[10.5px] text-[#FCE6C4] leading-snug">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-[#E09B4A] mr-1.5">
                            Core Idea
                          </span>
                          <span>{mobileHud.ruleTip}</span>
                        </div>
                      )}
                  </>
                ) : (
                  mobileHud.ruleTip && (
                    <div className="rounded-xl bg-[#1C262B] border border-[#4AB3A6]/25 px-2.5 py-1.5 text-[11px] text-[#C8DBD7] leading-snug">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-[#4AB3A6] mr-1.5">
                        Piece Craft
                      </span>
                      <span>{mobileHud.ruleTip}</span>
                    </div>
                  )
                )}
              </div>

              {/* Right-Panel Spacious Action Controls (>= 48px tap targets, zero overlap) */}
              <div
                role="toolbar"
                aria-label="Board actions"
                className="shrink-0 grid grid-cols-3 gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={!canUndo}
                  aria-label="Undo last move"
                  className={`min-h-[48px] px-2 py-1.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 shadow-md transition-all ${
                    canUndo
                      ? 'bg-[#263138] active:bg-[#32414A] text-[#F5F2EB] border-white/20 active:scale-95'
                      : 'bg-[#1F272C]/70 text-[#7F8C94] border-white/10 cursor-not-allowed'
                  }`}>
                  <ArrowLeft size={15} />
                  <span>Undo</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetLevel}
                  aria-label="Reset current puzzle"
                  className="min-h-[48px] px-2 py-1.5 rounded-xl bg-[#263138] active:bg-[#32414A] text-[#F5F2EB] border border-white/20 text-xs font-bold flex items-center justify-center gap-1 shadow-md active:scale-95 transition-all">
                  <RotateCw size={14} />
                  <span>Reset</span>
                </button>

                <button
                  type="button"
                  onClick={handleHint}
                  aria-label="Show optimal hint"
                  className="min-h-[48px] px-2 py-1.5 rounded-xl bg-[#2E7D73] active:bg-[#39968A] text-white border border-[#96DCD2]/40 text-xs font-bold flex items-center justify-center gap-1 shadow-md active:scale-95 transition-all">
                  <Sparkles size={14} />
                  <span>Hint</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ===================================================================== */}
      {/* START HUB — CONNECTED CHAPTER PROGRESSION MAP                         */}
      {/* ===================================================================== */}
      {gameState.status === 'START' &&
        !autoStartPending &&
        assetsReady &&
        !activeBotMatch && (
        <ChapterMapHub
          mode="start"
          progress={progress}
          verifiedPars={verifiedPars}
          currentLevelNumber={gameState.level}
          isPlaying={false}
          pieceSet={pieceSet}
          boardPalette={boardPalette}
          backdropId={backdropId}
          unseenRewardsCount={unseenRewardsCount}
          unseenGlossaryCount={unseenGlossaryCount}
          newlyUnlockedChapterId={newlyUnlockedChapterId}
          focusedChapterId={mapFocusChapterId}
          openOpeningRepertoireNonce={openOrNonce}
          openAdvancedEndgamesNonce={openAeNonce}
          revealNonce={mapRevealNonce}
          revealBanner={mapRevealBanner}
          primaryCtaLevel={startPrimaryLevel}
          primaryCtaLabel={startPrimaryCtaLabel}
          startBtnRef={startBtnRef}
          isAudioMuted={isAllAudioMuted}
          onToggleAudio={handleToggleAllAudio}
          onPrimaryStart={handleHubPrimaryStart}
          onSelectLevel={handleSelectChapterLevel}
          onOpenStyleSelector={() => setIsStyleModalOpen(true)}
          onOpenRewards={handleOpenRewards}
          onOpenFieldGuide={handleOpenFieldGuide}
          onSelectBonusMode={(m) => setActiveBonusModePreview(m)}
          onOpenBeginnerBots={handleOpenBeginnerBots}
          onToggleUnlockAll={handleToggleUnlockAll}
          onOpenHowToPlay={() => setIsHowToPlayOpen(true)}
          onOpenSettings={() => setIsSettingsModalOpen(true)}
          storageAvailable={storageAvailable}
          storageNoticeDismissed={storageNoticeDismissed}
          onDismissStorageNotice={() => setStorageNoticeDismissed(true)}
          onAcknowledgeNewUnlock={() => setNewlyUnlockedChapterId(null)}
          onDismissRevealBanner={() => setMapRevealBanner(null)}
        />
      )}

      {/* ===================================================================== */}
      {/* GAME MENU / PAUSE OVERLAY (4 Compact Rows, Music/SFX/Assist Toggles) */}
      {/* ===================================================================== */}
      {isGameMenuOpen && (
        <MenuOverlay
          tone="neutral"
          zIndex={40}
          backdropClassName="bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[min(90dvh,calc(100dvh-16px))] overflow-y-auto touch-auto flex flex-col items-center bg-[#232C32] border border-[#C9C4B6]/35 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <div className="text-center">
              <h2 className="font-editorial text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-bold text-[#F5F2EB] leading-tight">
                Game Menu
              </h2>
              <p className="text-xs text-[#B9C4C8] [@media(max-height:450px)]:hidden">
                Stage {activeLevelObj.code} • {activeLevelObj.title}
              </p>
            </div>

            {/* Row 1: ONLY Resume is full-width */}
            <button
              ref={resumeBtnRef}
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setIsGameMenuOpen(false);
              }}
              className="w-full min-h-[48px] px-4 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-[#2E7D73] hover:bg-[#39958A] text-white font-bold text-base sm:text-lg [@media(max-height:450px)]:text-sm flex items-center justify-center gap-2 border border-white/15 transition-colors">
              <Play size={18} className="fill-white" />
              <span>Resume</span>
            </button>

            {/* Rows 2-4: All Secondary Controls in 2-Column Grid */}
            <div className="w-full grid grid-cols-2 gap-2 [@media(max-height:450px)]:gap-1.5">
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen(false);
                  handleRetryCurrentLevel();
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#2D3840] hover:bg-[#384650] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors">
                <RotateCw size={15} className="text-[#4AB3A6]" />
                <span>Try Level Again</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsGameMenuOpen(false);
                  setIsHowToPlayOpen(false);
                  setIsChapterMapOpen(false);
                  setPendingPromotion(null);
                  setGameState((prev) => ({...prev, status: 'START'}));
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#2D3840] hover:bg-[#384650] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors">
                <Home size={15} className="text-[#E6B85C]" />
                <span>Quit to Menu</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMusic}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#2D3840] hover:bg-[#384650] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors">
                {musicMuted ? (
                  <VolumeX size={15} className="text-[#D46552]" />
                ) : (
                  <Volume2 size={15} className="text-[#4AB3A6]" />
                )}
                <span>Music: {musicMuted ? 'Off' : 'On'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleSfx}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#2D3840] hover:bg-[#384650] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors">
                {sfxMuted ? (
                  <VolumeX size={15} className="text-[#D46552]" />
                ) : (
                  <Volume2 size={15} className="text-[#4AB3A6]" />
                )}
                <span>SFX: {sfxMuted ? 'Off' : 'On'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setAssistOn((prev) => !prev);
                }}
                className={`min-h-[48px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  assistOn
                    ? 'bg-[#2E7D73]/30 border-[#4AB3A6] text-[#E9F9F6]'
                    : 'bg-[#2D3840] hover:bg-[#384650] border-white/15 text-[#F5F2EB]'
                }`}>
                <Shield
                  size={15}
                  className={assistOn ? 'text-[#4AB3A6]' : 'text-[#9AA8B0]'}
                />
                <span>Assist: {assistOn ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(true);
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#2D3840] hover:bg-[#384650] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors">
                <Info size={15} className="text-[#E6B85C]" />
                <span>How to Play</span>
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* ===================================================================== */}
      {/* PAWN PROMOTION PICKER (Stage 1-4)                                     */}
      {/* ===================================================================== */}
      {pendingPromotion && (
        <MenuOverlay
          tone="neutral"
          zIndex={45}
          backdropClassName="bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[min(90dvh,calc(100dvh-16px))] overflow-y-auto touch-auto flex flex-col items-center bg-[#232C32] border border-[#E6B85C]/50 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-2 shadow-2xl">
            <div className="text-center">
              <div className="text-xs font-bold tracking-widest uppercase text-[#E6B85C]">
                Final Rank Reached • Same Move
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-bold text-[#F5F2EB]">
                Promote Your Pawn
              </h2>
            </div>

            <div className="w-full grid grid-cols-2 gap-2.5 [@media(max-height:450px)]:gap-2">
              {PROMO_CARDS.map((opt) => {
                const isBest = pendingPromotion.recommendedPiece === opt.type;
                return (
                  <button
                    key={opt.type}
                    type="button"
                    autoFocus={opt.type === 'queen'}
                    onClick={() => handleSelectPromotion(opt.type)}
                    className={`min-h-[60px] [@media(max-height:450px)]:min-h-[48px] px-3 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl border text-left flex items-center gap-2.5 transition-all active:scale-95 ${
                      isBest
                        ? 'bg-[#2E7D73]/35 border-[#E6B85C] text-white'
                        : 'bg-[#2D3840] hover:bg-[#384650] border-white/15 text-[#F5F2EB]'
                    }`}>
                    <div className="w-10 h-10 rounded-lg bg-[#1A2328] border border-white/12 flex items-center justify-center shrink-0">
                      <ChessPieceIcon
                        piece={opt.type}
                        side="white"
                        pieceSet={pieceSet}
                        size={32}
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
                      <div className="flex items-center justify-between w-full gap-1">
                        <span className="font-bold text-sm sm:text-base truncate">
                          {opt.label}
                        </span>
                        {isBest ? (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#E6B85C] text-[#1D2429] shrink-0">
                            BEST
                          </span>
                        ) : (
                          !showTouchControls && (
                            <span className="text-[10px] font-mono-num text-[#9AA8B0] shrink-0">
                              [{opt.keyNum}]
                            </span>
                          )
                        )}
                      </div>
                      <span className="text-xs text-[#B9C4C8] truncate">
                        {opt.desc}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* ===================================================================== */}
      {/* IN-GAME CONNECTED CHAPTER MAP OVERLAY                                 */}
      {/* ===================================================================== */}
      {isChapterMapOpen && (
        <ChapterMapHub
          mode="modal"
          progress={progress}
          verifiedPars={verifiedPars}
          currentLevelNumber={gameState.level}
          isPlaying={gameState.status === 'PLAYING'}
          pieceSet={pieceSet}
          boardPalette={boardPalette}
          backdropId={backdropId}
          unseenRewardsCount={unseenRewardsCount}
          unseenGlossaryCount={unseenGlossaryCount}
          newlyUnlockedChapterId={newlyUnlockedChapterId}
          focusedChapterId={mapFocusChapterId}
          openOpeningRepertoireNonce={openOrNonce}
          openAdvancedEndgamesNonce={openAeNonce}
          primaryCtaLevel={startPrimaryLevel}
          primaryCtaLabel={startPrimaryCtaLabel}
          isAudioMuted={isAllAudioMuted}
          onToggleAudio={handleToggleAllAudio}
          onSelectLevel={handleSelectChapterLevel}
          onOpenStyleSelector={() => setIsStyleModalOpen(true)}
          onOpenRewards={handleOpenRewards}
          onOpenFieldGuide={handleOpenFieldGuide}
          onSelectBonusMode={(m) => setActiveBonusModePreview(m)}
          onOpenBeginnerBots={handleOpenBeginnerBots}
          onToggleUnlockAll={handleToggleUnlockAll}
          onOpenSettings={() => setIsSettingsModalOpen(true)}
          storageAvailable={storageAvailable}
          storageNoticeDismissed={storageNoticeDismissed}
          onDismissStorageNotice={() => setStorageNoticeDismissed(true)}
          onClose={() => setIsChapterMapOpen(false)}
          onAcknowledgeNewUnlock={() => setNewlyUnlockedChapterId(null)}
        />
      )}

      {/* ===================================================================== */}
      {/* ACTIVE BEGINNER BOT MATCH SCREEN (Full 8×8 Chess vs Selected Bot)     */}
      {/* ===================================================================== */}
      {activeBotMatch && spritesRef.current && (
        <BotMatchView
          key={activeBotMatch.sessionKey}
          botId={activeBotMatch.botId}
          initialPlayerColor={activeBotMatch.playerColor}
          botStats={getBotStats(progress, activeBotMatch.botId)}
          pieceSet={pieceSet}
          boardPalette={boardPalette}
          backdropId={backdropId}
          assets={assets}
          sprites={spritesRef.current}
          isAudioMuted={isAllAudioMuted}
          botQuipsEnabled={botQuipsEnabled}
          onToggleBotQuips={handleToggleBotQuips}
          isBlockingOverlayOpen={
            isStyleModalOpen ||
            isRewardsModalOpen ||
            isSettingsModalOpen ||
            isFieldGuideOpen ||
            isBeginnerBotsModalOpen ||
            activeBonusModePreview !== null ||
            isHowToPlayOpen
          }
          onToggleAudio={handleToggleAllAudio}
          onOpenStyleSelector={() => setIsStyleModalOpen(true)}
          onOpenSettings={() => setIsSettingsModalOpen(true)}
          storageAvailable={storageAvailable}
          storageNoticeDismissed={storageNoticeDismissed}
          onDismissStorageNotice={() => setStorageNoticeDismissed(true)}
          onOpenFieldGuide={handleOpenFieldGuide}
          onRecordResult={handleRecordBotResult}
          onOpenBotsMenu={() => setIsBeginnerBotsModalOpen(true)}
          onExitToBotsMenu={handleExitBotMatchToBotsMenu}
          onBackToMap={handleCloseBotMatch}
        />
      )}

      {/* ===================================================================== */}
      {/* BEGINNER BOTS SELECTION DRAWER (Desktop) / BOTTOM SHEET (Mobile)      */}
      {/* ===================================================================== */}
      {isBeginnerBotsModalOpen && (
        <BeginnerBotsModal
          botStatsMap={getAllBotStats(progress)}
          initialBotId={lastSelectedBotId}
          totalEarnedStars={realTotalStars}
          requiredStars={BEGINNER_BOTS_REQUIRED_STARS}
          unlockAll={unlockAll}
          onStartMatch={(botId, chosenColor) =>
            handleStartBotMatch(botId, chosenColor)
          }
          onClose={() => setIsBeginnerBotsModalOpen(false)}
          onBackToMap={handleCloseBotMatch}
        />
      )}

      {/* ===================================================================== */}
      {/* CHESS SET, BOARD PALETTE & BACKDROP SELECTOR MODAL                    */}
      {/* ===================================================================== */}
      {isStyleModalOpen && (
        <AppearanceModal
          pieceSet={pieceSet}
          boardPalette={boardPalette}
          backdropId={backdropId}
          totalEarnedStars={realTotalStars}
          unlockAll={unlockAll}
          onSelectPieceSet={handleSelectPieceSet}
          onSelectBoardPalette={handleSelectBoardPalette}
          onSelectBackdrop={handleSelectBackdrop}
          onOpenRewards={() => {
            setIsStyleModalOpen(false);
            handleOpenRewards();
          }}
          onClose={() => setIsStyleModalOpen(false)}
        />
      )}

      {/* ===================================================================== */}
      {/* STAR REWARDS & MILESTONES MODAL                                       */}
      {/* ===================================================================== */}
      {isRewardsModalOpen && (
        <RewardsModal
          totalEarnedStars={realTotalStars}
          advancedEndgamesStars={aeSummary.subStarsEarned}
          beginnerBotsStats={getTotalBotStats(progress)}
          unlockAll={unlockAll}
          pieceSet={pieceSet}
          boardPalette={boardPalette}
          backdropId={backdropId}
          onSelectPieceSet={handleSelectPieceSet}
          onSelectBoardPalette={handleSelectBoardPalette}
          onSelectBackdrop={handleSelectBackdrop}
          onSelectBonusMode={(m) => setActiveBonusModePreview(m)}
          onJumpToChapter12={handleJumpToChapter12}
          onOpenAdvancedEndgames={handleOpenAdvancedEndgames}
          onOpenBeginnerBots={handleOpenBeginnerBots}
          onClose={() => setIsRewardsModalOpen(false)}
        />
      )}

      {/* ===================================================================== */}
      {/* BONUS MODE PREVIEW MODAL                                              */}
      {/* ===================================================================== */}
      {activeBonusModePreview && (
        <BonusModePreviewModal
          mode={activeBonusModePreview}
          totalEarnedStars={realTotalStars}
          unlockAll={unlockAll}
          onClose={() => setActiveBonusModePreview(null)}
          onOpenRewards={handleOpenRewards}
          onOpenAdvancedEndgames={handleOpenAdvancedEndgames}
          onOpenBeginnerBots={handleOpenBeginnerBots}
        />
      )}

      {/* ===================================================================== */}
      {/* SETTINGS & SAVE DATA MODAL (Export, Copy Code, Import, Reset)         */}
      {/* ===================================================================== */}
      {isSettingsModalOpen && (
        <SettingsModal
          progress={progress}
          pieceSet={pieceSet}
          boardPalette={boardPalette}
          backdropId={backdropId}
          sfxMuted={sfxMuted}
          musicMuted={musicMuted}
          botQuipsEnabled={botQuipsEnabled}
          storageAvailable={storageAvailable}
          storageMode={storageMode}
          unlockAll={unlockAll}
          onToggleUnlockAll={handleToggleUnlockAll}
          onOpenHowToPlay={() => {
            setIsSettingsModalOpen(false);
            setIsHowToPlayOpen(true);
          }}
          onToggleSfx={handleToggleSfx}
          onToggleMusic={handleToggleMusic}
          onToggleBotQuips={handleToggleBotQuips}
          onOpenStyleSelector={() => {
            setIsSettingsModalOpen(false);
            setIsStyleModalOpen(true);
          }}
          onHydrateSave={handleHydrateSave}
          onStorageStatusChange={syncStorageStatus}
          onClose={() => setIsSettingsModalOpen(false)}
        />
      )}

      {/* ===================================================================== */}
      {/* CHESS FIELD GUIDE SLIDE-OVER DRAWER (Glossary + Notation Cheat Sheet) */}
      {/* ===================================================================== */}
      <ChessFieldGuideDrawer
        isOpen={isFieldGuideOpen}
        initialTab={fieldGuideInitialTab}
        completedChapterIds={completedChapterIds}
        unlockAll={unlockAll}
        onClose={() => setIsFieldGuideOpen(false)}
      />

      {/* ===================================================================== */}
      {/* HOW TO PLAY OVERLAY (zIndex 50 — heavily dims Game Menu behind it)    */}
      {/* ===================================================================== */}
      {isHowToPlayOpen && (
        <MenuOverlay
          tone="neutral"
          zIndex={50}
          backdropClassName="bg-black/90 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[min(90dvh,calc(100dvh-16px))] overflow-y-auto touch-auto flex flex-col bg-[#232C32] border border-[#C9C4B6]/35 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <h2 className="font-editorial text-2xl [@media(max-height:450px)]:text-xl font-bold text-[#F5F2EB]">
                How to Play
              </h2>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsHowToPlayOpen(false);
                }}
                aria-label="Close How to Play"
                className="min-w-[44px] min-h-[44px] rounded-lg bg-[#2D3840] hover:bg-[#384650] border border-white/15 flex items-center justify-center text-[#F5F2EB]">
                <X size={18} />
              </button>
            </div>

            <div className="flex flex-col gap-2.5 text-xs sm:text-sm text-[#D4DCE0]">
              <div className="p-2.5 rounded-xl bg-[#1C2429] border border-white/10">
                <div className="font-bold text-[#4AB3A6] mb-0.5">
                  Objective &amp; Stars
                </div>
                <p>
                  Capture every dark target piece (or reach the Goal Ring in
                  Pawn stages) within the move limit. Match Par to earn 3 Stars.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-[#1C2429] border border-white/10">
                <div className="font-bold text-[#E6B85C] mb-0.5">Controls</div>
                <p>
                  {isMobile
                    ? 'Tap any highlighted destination square or drag your piece directly onto it. Use the corner Undo, Reset, and Hint buttons anytime.'
                    : 'Click or drag your piece onto any highlighted square. Keyboard shortcuts: Arrows/WASD + Enter, Undo (Z), Reset (R), Hint (H), Menu (Esc).'}
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-[#1C2429] border border-white/10">
                <div className="font-bold text-[#D46552] mb-0.5">
                  Openings, Checkmates, Tactics, Endgames &amp; Middlegame
                </div>
                <p>
                  Master King threat zones, Castling (O-O / O-O-O), En Passant,
                  Pawn Promotion, Opening Principles (Ch. 7), Checkmate Patterns
                  (Ch. 8), Basic Tactics (Ch. 9), Practical Endgames (Ch. 10),
                  Middlegame Strategy &amp; Complex Tactics (Ch. 11), Club
                  Readiness Final Exam (Ch. 12: 8 untagged positions), plus the
                  Bonus Vault (Opening Repertoire: 20 drills, Advanced Endgames:
                  Lucena &amp; Philidor, and 5 playable Bots)!
                </p>
              </div>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playCrispClick();
                setIsHowToPlayOpen(false);
              }}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#2E7D73] hover:bg-[#39958A] text-white font-bold text-sm sm:text-base transition-colors">
              Close
            </button>
          </div>
        </MenuOverlay>
      )}

      {/* ===================================================================== */}
      {/* LEVEL COMPLETE MODAL (Stages 1..18 + Chapter Completion Summary)      */}
      {/* ===================================================================== */}
      {gameState.status === 'LEVEL_COMPLETE' && clearSummary && (
        <MenuOverlay
          tone="victory"
          zIndex={42}
          backdropClassName="bg-[#112420]/85 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[min(90dvh,calc(100dvh-16px))] overflow-y-auto touch-auto flex flex-col items-center bg-[#1F2B2A] border border-[#4AB3A6]/45 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <div className="text-xs font-mono-num font-bold tracking-widest uppercase text-[#4AB3A6]">
              {clearSummary.chapterId === OPENING_REPERTOIRE_CHAPTER_ID
                ? clearSummary.allChapterCleared &&
                  clearSummary.isChapterCompletion
                  ? `Opening Repertoire Complete • ${clearSummary.levelCode}`
                  : `Bonus Vault • ${clearSummary.levelCode} Cleared`
                : clearSummary.chapterId === ADVANCED_ENDGAMES_CHAPTER_ID
                  ? clearSummary.allChapterCleared &&
                    clearSummary.isChapterCompletion
                    ? `Advanced Endgames · Wing 1 Complete • ${clearSummary.levelCode}`
                    : `Bonus Drill ${clearSummary.levelCode} Cleared`
                  : clearSummary.isChapterCompletion &&
                      clearSummary.allChapterCleared
                    ? clearSummary.chapterStars === 3
                      ? `Chapter ${clearSummary.chapterId === CLUB_READINESS_CHAPTER_ID ? 12 : clearSummary.chapterId} Mastered • Stage ${clearSummary.levelCode}`
                      : `Chapter ${clearSummary.chapterId === CLUB_READINESS_CHAPTER_ID ? 12 : clearSummary.chapterId} Complete • Stage ${clearSummary.levelCode}`
                    : `Stage ${clearSummary.levelCode} Cleared`}
            </div>

            <h2 className="font-editorial text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-bold text-[#F5F2EB] text-center leading-tight">
              {clearSummary.levelTitle}
            </h2>

            {(clearSummary.isStalemateDraw ||
              clearSummary.isInsufficientDraw ||
              clearSummary.isPositionDraw) && (
              <div className="px-3 py-1 rounded-full bg-[#2E7D73]/30 border border-[#6ED4AD]/60 text-xs font-mono-num font-bold tracking-wide text-[#C4F7E2] flex items-center gap-1.5">
                <Sparkles size={13} className="text-[#E6B85C] shrink-0" />
                <span>
                  {clearSummary.isStalemateDraw
                    ? '½–½ Stalemate — Draw Saved!'
                    : clearSummary.isInsufficientDraw
                      ? (clearSummary.drawBadgeLabel ??
                          '½–½ Draw — Insufficient Material')
                      : clearSummary.isPositionDraw
                        ? (clearSummary.drawBadgeLabel ??
                            '½–½ Draw — Theory Held!')
                        : '½–½ Draw — Bare Kings!'}
                </span>
              </div>
            )}

            <div className="flex items-center gap-2 text-3xl [@media(max-height:450px)]:text-2xl text-[#E6B85C]">
              {[1, 2, 3].map((idx) => (
                <Star
                  key={idx}
                  size={28}
                  className={
                    idx <= clearSummary.stars
                      ? 'fill-[#E6B85C] text-[#E6B85C]'
                      : 'text-[#4E5E5C]'
                  }
                />
              ))}
            </div>

            <div className="w-full grid grid-cols-3 gap-2 text-center bg-[#182221] rounded-xl p-2 border border-white/10">
              <div>
                <div className="text-[10px] uppercase text-[#9AB0AC]">
                  {clearSummary.isOpening ? 'Steps' : 'Moves'}
                </div>
                <div className="font-mono-num font-bold text-sm sm:text-base text-[#F5F2EB]">
                  {clearSummary.movesUsed}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[#9AB0AC]">
                  {clearSummary.isOpening ? 'Mistakes' : 'Par'}
                </div>
                <div className="font-mono-num font-bold text-sm sm:text-base text-[#4AB3A6]">
                  {clearSummary.isOpening
                    ? (clearSummary.mistakes ?? 0)
                    : clearSummary.par}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[#9AB0AC]">Bonus</div>
                <div className="font-mono-num font-bold text-sm sm:text-base text-[#E6B85C]">
                  +{clearSummary.pointsEarned}
                </div>
              </div>
            </div>

            {/* Multi-Variation Mastery Status (12-1 / 12-2) */}
            {clearSummary.isMultiVariation &&
              clearSummary.variations &&
              clearSummary.variations.length > 1 && (() => {
                const doneIds = clearSummary.completedVariationIds ?? [];
                const doneCount = clearSummary.variations.filter((v) =>
                  doneIds.includes(v.id),
                ).length;
                const totalVars = clearSummary.variations.length;
                const allDone = doneCount >= totalVars;
                return (
                  <div
                    className={`w-full rounded-xl px-3 py-2 border flex flex-col gap-1.5 [@media(max-height:450px)]:py-1.5 ${
                      allDone
                        ? 'bg-[#19332F] border-[#4AB3A6]/55'
                        : 'bg-[#2B251D] border-[#E09B4A]/50'
                    }`}>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num font-bold">
                      <span
                        className={
                          allDone ? 'text-[#A6F3E5]' : 'text-[#FCE2BA]'
                        }>
                        {allDone
                          ? clearSummary.lessonId === '12-2'
                            ? `${doneCount}/${totalVars} Mastered • 50/50 Random`
                            : `${doneCount}/${totalVars} Variations Mastered`
                          : `${doneCount}/${totalVars} Variations Completed`}
                      </span>
                      {!allDone && (
                        <span className="text-[10px] text-[#E6B85C] whitespace-nowrap">
                          {totalVars - doneCount}{' '}
                          {totalVars - doneCount === 1 ? 'line' : 'lines'} left
                        </span>
                      )}
                    </div>
                    <div
                      className={
                        clearSummary.variations.length > 4
                          ? 'flex flex-wrap justify-center gap-1.5'
                          : 'grid grid-cols-2 gap-1.5'
                      }>
                      {clearSummary.variations.map((v) => {
                        const vDone = doneIds.includes(v.id);
                        return (
                          <div
                            key={v.id}
                            className={`${
                              clearSummary.variations!.length > 4
                                ? 'px-2 py-1 text-[10.5px] flex-auto min-w-[calc(31%-4px)]'
                                : 'px-2 py-1 text-[11px]'
                            } rounded-lg font-semibold flex items-center justify-center gap-1 border truncate ${
                              vDone
                                ? 'bg-[#2E7D73]/30 border-[#4AB3A6]/55 text-[#CCF7EF]'
                                : 'bg-black/25 border-white/12 text-[#B8C4C8]'
                            }`}>
                            <span
                              className={
                                vDone ? 'text-[#6BE3D0]' : 'text-[#7F8E95]'
                              }>
                              {vDone ? '✓' : '○'}
                            </span>
                            <span className="truncate">
                              {v.shortLabel ?? v.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

            {/* Post-Solve Concept Reveal (Club Readiness Untagged Final Exam) */}
            {clearSummary.isExam && clearSummary.revealTag && (
              <div
                data-testid="exam-concept-revealed"
                className="w-full rounded-xl bg-[#2D2719] border border-[#E6B85C]/65 px-3 py-2.5 flex flex-col gap-1 text-left">
                <div className="flex items-center gap-1.5 text-[10px] font-mono-num font-bold uppercase tracking-wider text-[#F5D689]">
                  <Sparkles size={13} className="text-[#E6B85C] shrink-0" />
                  <span>Concept Revealed</span>
                </div>
                <p className="text-xs sm:text-[13px] font-semibold text-[#FAF3E3] leading-snug">
                  {clearSummary.revealTag}
                </p>
              </div>
            )}

            {/* Concise Opening Lesson Summary Callout */}
            {clearSummary.isOpening &&
              !clearSummary.isExam &&
              clearSummary.openingSummary && (
                <div className="w-full rounded-xl bg-[#182927] border border-[#4AB3A6]/40 px-3 py-2 text-xs text-[#D8F3EE] text-center leading-snug [@media(max-height:450px)]:hidden">
                  {clearSummary.openingSummary}
                </div>
              )}

            {/* Lightweight Post-Level Notation Breakdown & Contextual Practical Habit */}
            <PostLevelStudyNotes
              featuredMove={clearSummary.featuredMove}
              decodedMoves={clearSummary.decodedMoves}
              practicalTip={clearSummary.practicalTip}
              expanded={isNotationExpanded}
              onToggleExpand={() => setIsNotationExpanded((prev) => !prev)}
              onOpenNotationGuide={() => handleOpenFieldGuide('notation')}
            />

            {/* Newly Unlocked Star Reward Celebration Banner */}
            {clearSummary.newlyUnlockedRewards &&
              clearSummary.newlyUnlockedRewards.length > 0 && (
                <div className="w-full rounded-xl bg-[#2E271B] border border-[#E6B85C]/65 p-2.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F8DA90]">
                      <Sparkles size={14} className="text-[#E6B85C] shrink-0" />
                      <span>
                        {clearSummary.newlyUnlockedRewards.length === 1
                          ? 'New Unlock!'
                          : `${clearSummary.newlyUnlockedRewards.length} New Unlocks!`}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        handleOpenRewards();
                      }}
                      className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#E6B85C] hover:bg-[#F0C86F] text-[#1D1912] text-[11px] font-bold flex items-center gap-1 transition-colors whitespace-nowrap">
                      <Trophy size={11} />
                      <span>Rewards</span>
                    </button>
                  </div>

                  <div className="flex flex-col gap-1">
                    {clearSummary.newlyUnlockedRewards.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-black/25 text-xs">
                        <span className="font-semibold text-[#FAF3E3] truncate">
                          {item.name}
                          <span className="text-[#CFC09C] font-normal ml-1.5 text-[10.5px]">
                            ({getRewardCategoryLabel(item.category)}
                            {item.comingSoon ? ' • Coming Soon' : ''})
                          </span>
                        </span>
                        <span className="font-mono-num text-[10px] font-bold text-[#E6B85C] shrink-0">
                          {item.requiredStars}★
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {/* Subtle Field Guide Term Unlock Note when beating a chapter */}
            {(clearSummary.newlyUnlockedGlossaryCount ?? 0) > 0 && (
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  handleOpenFieldGuide();
                }}
                className="w-full rounded-xl bg-[#1A2E2B] hover:bg-[#223B38] border border-[#4AB3A6]/45 px-3 py-1.5 text-xs text-[#C7F2EB] flex items-center justify-between gap-2 transition-colors">
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <BookOpenIcon
                    size={13}
                    className="text-[#72DCD0] shrink-0"
                  />
                  <span className="truncate">
                    <strong>+{clearSummary.newlyUnlockedGlossaryCount}</strong>{' '}
                    Field Guide{' '}
                    {clearSummary.newlyUnlockedGlossaryCount === 1
                      ? 'term'
                      : 'terms'}{' '}
                    unlocked
                  </span>
                </span>
                <span className="text-[10.5px] font-bold text-[#72DCD0] shrink-0">
                  Open
                </span>
              </button>
            )}

            {/* Chapter Completion & 2-Star Unlock Callout */}
            {clearSummary.isChapterCompletion && (
              <div
                className={`w-full rounded-xl p-2.5 border flex flex-col gap-1.5 ${
                  clearSummary.nextChapterUnlocked
                    ? 'bg-[#19302D] border-[#4AB3A6]/55'
                    : 'bg-[#2C2720] border-[#E6B85C]/50'
                }`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#F5F2EB]">
                    {clearSummary.chapterId === OPENING_REPERTOIRE_CHAPTER_ID
                      ? 'Bonus Vault · Opening Repertoire'
                      : clearSummary.chapterId === ADVANCED_ENDGAMES_CHAPTER_ID
                        ? 'Advanced Endgames · Wing 1'
                        : `Ch. ${clearSummary.chapterId === CLUB_READINESS_CHAPTER_ID ? 12 : clearSummary.chapterId}: ${clearSummary.chapterName}`}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3].map((idx) => (
                        <Star
                          key={idx}
                          size={13}
                          className={
                            idx <= clearSummary.chapterStars
                              ? 'fill-[#E6B85C] text-[#E6B85C]'
                              : 'text-[#4E5E5C]'
                          }
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-mono-num text-[#6BD1C3] font-semibold">
                      {clearSummary.chapterScore.toLocaleString()} pts
                    </span>
                  </div>
                </div>

                {clearSummary.chapterId === OPENING_REPERTOIRE_CHAPTER_ID ? (
                  <div className="text-xs text-[#FCE2B8] flex items-center gap-1.5">
                    <Sparkles
                      size={13}
                      className="text-[#E6B85C] shrink-0"
                    />
                    <span>
                      {clearSummary.allChapterCleared
                        ? `Opening Repertoire complete (${clearSummary.subStarsEarned}/${clearSummary.subStarsMax} ★)! All 20 drills mastered.`
                        : `Opening Repertoire progress: ${clearSummary.subStarsEarned}/${clearSummary.subStarsMax} ★ — explore remaining drills in the Bonus Vault!`}
                    </span>
                  </div>
                ) : clearSummary.chapterId === ADVANCED_ENDGAMES_CHAPTER_ID ? (
                  <div className="text-xs text-[#BCEEE6] flex items-center gap-1.5">
                    <Sparkles
                      size={13}
                      className="text-[#E6B85C] shrink-0"
                    />
                    <span>
                      {clearSummary.allChapterCleared
                        ? `Wing 1 complete (${clearSummary.subStarsEarned}/${clearSummary.subStarsMax} ★)! Wings 2 & 3 coming soon.`
                        : `Wing 1 progress: ${clearSummary.subStarsEarned}/${clearSummary.subStarsMax} ★ — finish remaining Rook Endgame drills!`}
                    </span>
                  </div>
                ) : clearSummary.nextChapterUnlocked &&
                  clearSummary.nextChapterName ? (
                  <div className="text-xs text-[#BCEEE6] flex items-center gap-1.5">
                    <Sparkles
                      size={13}
                      className="text-[#E6B85C] shrink-0"
                    />
                    <span>
                      <strong>Next Chapter Available:</strong>{' '}
                      {clearSummary.nextChapterName}!
                    </span>
                  </div>
                ) : clearSummary.allChapterCleared ? (
                  <div className="text-xs text-[#F4DEBC]">
                    Finished with a <strong>1★ chapter rating</strong> (
                    {clearSummary.subStarsEarned}/{clearSummary.subStarsMax} ★).
                    Earn{' '}
                    <strong>
                      {clearSummary.starsNeededForTwoStar} more ★
                    </strong>{' '}
                    in {clearSummary.chapterName} to unlock{' '}
                    <strong>{clearSummary.nextChapterName}</strong>.
                  </div>
                ) : (
                  <div className="text-xs text-[#C7D6D4]">
                    Chapter Progress: {clearSummary.subStarsEarned}/
                    {clearSummary.subStarsMax} ★ — clear remaining stages in{' '}
                    {clearSummary.chapterName} to unlock{' '}
                    <strong>{clearSummary.nextChapterName}</strong>.
                  </div>
                )}
              </div>
            )}

            {/* Primary & Secondary CTAs: Chapter Completion routes back to Chapter Map */}
            {clearSummary.isChapterCompletion ? (
              <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
                {clearSummary.otherVariation && (
                  <button
                    type="button"
                    onClick={() =>
                      handlePlayOtherVariation(clearSummary.otherVariation!.id)
                    }
                    className="w-full min-h-[48px] px-3 py-2 [@media(max-height:450px)]:py-1.5 rounded-xl bg-[#E09B4A] hover:bg-[#EAAD63] text-[#1A140D] font-bold text-[13px] sm:text-sm [@media(max-height:450px)]:text-xs leading-tight text-center flex items-center justify-center gap-1.5 border border-[#F8D39E]/70 shadow-lg transition-colors">
                    <Sparkles size={15} className="shrink-0" />
                    <span>
                      {(clearSummary.totalVariations ?? 0) > 2
                        ? 'Play Next Variation'
                        : 'Play Other Variation'}{' '}
                      (
                      {clearSummary.otherVariation.shortLabel ??
                        clearSummary.otherVariation.label}
                      )
                    </span>
                  </button>
                )}
                <button
                  ref={nextLvlBtnRef}
                  type="button"
                  onClick={handleReturnToChapterMap}
                  data-testid="start-button"
                  className="w-full min-h-[48px] px-5 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-[#2E7D73] hover:bg-[#389488] text-white font-bold text-base sm:text-lg [@media(max-height:450px)]:text-sm flex items-center justify-center gap-2 border border-white/20 shadow-lg transition-colors">
                  <Trophy size={18} className="text-[#E6B85C] shrink-0" />
                  <span>Continue to Chapter Map</span>
                </button>
                <button
                  type="button"
                  onClick={handleReplayFromComplete}
                  className="w-full min-h-[48px] px-3 py-2 rounded-xl bg-[#293836] hover:bg-[#334644] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors">
                  <RotateCw size={15} />
                  <span>Replay</span>
                </button>
              </div>
            ) : (
              <>
                {clearSummary.otherVariation ? (
                  <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
                    <button
                      ref={nextLvlBtnRef}
                      type="button"
                      onClick={() =>
                        handlePlayOtherVariation(
                          clearSummary.otherVariation!.id,
                        )
                      }
                      data-testid="start-button"
                      className="w-full min-h-[48px] px-3 py-2 [@media(max-height:450px)]:py-1.5 rounded-xl bg-[#E09B4A] hover:bg-[#EAAD63] text-[#1A140D] font-bold text-[13px] sm:text-sm [@media(max-height:450px)]:text-xs leading-tight text-center flex items-center justify-center gap-1.5 border border-[#F8D39E]/70 shadow-lg transition-colors">
                      <Sparkles size={15} className="shrink-0" />
                      <span>
                        {(clearSummary.totalVariations ?? 0) > 2
                          ? 'Play Next Variation'
                          : 'Play Other Variation'}{' '}
                        (
                        {clearSummary.otherVariation.shortLabel ??
                          clearSummary.otherVariation.label}
                        )
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleNextLevel}
                      className="w-full min-h-[48px] px-5 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-[#2E7D73] hover:bg-[#389488] text-white font-bold text-base sm:text-lg [@media(max-height:450px)]:text-sm flex items-center justify-center gap-2 border border-white/15 transition-colors">
                      <Play size={18} className="fill-white" />
                      <span>Next Level</span>
                    </button>
                  </div>
                ) : (
                  <button
                    ref={nextLvlBtnRef}
                    type="button"
                    onClick={handleNextLevel}
                    data-testid="start-button"
                    className="w-full min-h-[48px] px-5 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-[#2E7D73] hover:bg-[#389488] text-white font-bold text-base sm:text-lg [@media(max-height:450px)]:text-sm flex items-center justify-center gap-2 border border-white/15 transition-colors">
                    <Play size={18} className="fill-white" />
                    <span>Next Level</span>
                  </button>
                )}

                <div className="w-full grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleReplayFromComplete}
                    className="min-h-[48px] px-3 py-2 rounded-xl bg-[#293836] hover:bg-[#334644] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5">
                    <RotateCw size={15} />
                    <span>Replay</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsChapterMapOpen(true);
                    }}
                    className="min-h-[48px] px-3 py-2 rounded-xl bg-[#293836] hover:bg-[#334644] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5">
                    <Trophy size={15} className="text-[#E6B85C]" />
                    <span>Chapter Map</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </MenuOverlay>
      )}

      {/* ===================================================================== */}
      {/* OUT OF MOVES / DEADLOCK MODAL (GAME_OVER)                             */}
      {/* ===================================================================== */}
      {gameState.status === 'GAME_OVER' && (
        <MenuOverlay
          tone="danger"
          zIndex={42}
          backdropClassName="bg-[#241615]/85 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[min(90dvh,calc(100dvh-16px))] overflow-y-auto touch-auto flex flex-col items-center bg-[#2A2222] border border-[#D46552]/50 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <div className="text-[11px] font-mono-num font-bold tracking-widest uppercase text-[#E69A8D] [@media(max-height:450px)]:hidden">
              Stage {activeLevelObj.code} • {activeLevelObj.title}
            </div>

            <h2 className="font-editorial text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-bold text-[#F5E6E3] text-center leading-tight">
              Out of Moves
            </h2>

            <p className="text-xs sm:text-sm text-[#D8BDBA] text-center">
              {failReason}
            </p>

            <button
              ref={retryBtnRef}
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                handleRetryCurrentLevel();
              }}
              data-testid="start-button"
              className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#D46552] hover:bg-[#E17360] text-white font-bold text-base sm:text-lg flex items-center justify-center gap-2 border border-white/15 transition-colors">
              <RotateCw size={18} />
              <span>Try Again</span>
            </button>

            <div className="w-full grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleUndo}
                disabled={!canUndo}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#382E2E] hover:bg-[#463A3A] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40">
                <ArrowLeft size={15} />
                <span>Undo Move</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsChapterMapOpen(true);
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#382E2E] hover:bg-[#463A3A] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5">
                <Trophy size={15} className="text-[#E6B85C]" />
                <span>Chapters</span>
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* ===================================================================== */}
      {/* CAMPAIGN VICTORY MODAL (Club Readiness 12-8 Cleared -> VICTORY)       */}
      {/* ===================================================================== */}
      {gameState.status === 'VICTORY' && (
        <MenuOverlay
          tone="victory"
          zIndex={42}
          backdropClassName="bg-[#122320]/90 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[min(90dvh,calc(100dvh-16px))] overflow-y-auto touch-auto flex flex-col items-center bg-[#1E2B2A] border border-[#E6B85C]/55 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6B85C]/20 border border-[#E6B85C]/50 text-xs font-bold uppercase tracking-widest text-[#E6B85C] [@media(max-height:450px)]:hidden">
              <Trophy size={14} />
              <span>Chapter 12 Complete • Club Readiness Passed</span>
            </div>

            <h2 className="font-editorial text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl font-bold text-[#F5F2EB] text-center leading-tight">
              Chess Craft Mastered
            </h2>

            <p className="text-xs sm:text-sm text-[#C3D3D0] text-center">
              Final Score:{' '}
              <span className="font-mono-num font-bold text-[#E6B85C]">
                {gameState.score}
              </span>{' '}
              • Stars:{' '}
              <span className="font-mono-num font-bold text-[#E6B85C]">
                {totalStarsEarned}/{TOTAL_LEVELS * 3}
              </span>
            </p>

            {/* Post-Solve Concept Reveal for the Final Boss (12-8) */}
            {clearSummary?.isExam && clearSummary.revealTag && (
              <div
                data-testid="exam-concept-revealed"
                className="w-full rounded-xl bg-[#2D2719] border border-[#E6B85C]/65 px-3 py-2.5 flex flex-col gap-1 text-left">
                <div className="flex items-center gap-1.5 text-[10px] font-mono-num font-bold uppercase tracking-wider text-[#F5D689]">
                  <Sparkles size={13} className="text-[#E6B85C] shrink-0" />
                  <span>Concept Revealed</span>
                </div>
                <p className="text-xs sm:text-[13px] font-semibold text-[#FAF3E3] leading-snug">
                  {clearSummary.revealTag}
                </p>
              </div>
            )}

            <div className="w-full rounded-xl bg-[#19302D] border border-[#E6B85C]/50 px-3 py-2 text-xs text-[#E8F6F3] text-center flex items-center justify-center gap-1.5">
              <Sparkles size={14} className="text-[#E6B85C] shrink-0" />
              <span>
                You conquered all 12 Chapters ({MAIN_CAMPAIGN_LEVEL_COUNT}{' '}
                sub-levels) including the untagged{' '}
                <strong>Club Readiness</strong> Final Exam — explore the{' '}
                <strong>Bonus Vault</strong> (Opening Repertoire, Advanced
                Endgames &amp; Bots) anytime!
              </span>
            </div>

            {clearSummary && (
              <PostLevelStudyNotes
                featuredMove={clearSummary.featuredMove}
                decodedMoves={clearSummary.decodedMoves}
                practicalTip={clearSummary.practicalTip}
                expanded={isNotationExpanded}
                onToggleExpand={() => setIsNotationExpanded((prev) => !prev)}
                onOpenNotationGuide={() => handleOpenFieldGuide('notation')}
              />
            )}

            {clearSummary?.newlyUnlockedRewards &&
              clearSummary.newlyUnlockedRewards.length > 0 && (
                <div className="w-full rounded-xl bg-[#2E271B] border border-[#E6B85C]/65 p-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 text-xs text-[#F8DA90] flex items-center gap-1.5">
                    <Sparkles size={14} className="text-[#E6B85C] shrink-0" />
                    <span className="truncate font-semibold">
                      New Unlock:{' '}
                      {clearSummary.newlyUnlockedRewards
                        .map((r) => r.name)
                        .join(', ')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      handleOpenRewards();
                    }}
                    className="shrink-0 min-h-[32px] px-2.5 py-1 rounded-lg bg-[#E6B85C] hover:bg-[#F0C86F] text-[#1D1912] text-[11px] font-bold">
                    Rewards
                  </button>
                </div>
              )}

            {(clearSummary?.newlyUnlockedGlossaryCount ?? 0) > 0 && (
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  handleOpenFieldGuide();
                }}
                className="w-full rounded-xl bg-[#1A2E2B] hover:bg-[#223B38] border border-[#4AB3A6]/45 px-3 py-1.5 text-xs text-[#C7F2EB] flex items-center justify-between gap-2 transition-colors">
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <BookOpenIcon
                    size={13}
                    className="text-[#72DCD0] shrink-0"
                  />
                  <span className="truncate">
                    <strong>+{clearSummary?.newlyUnlockedGlossaryCount}</strong>{' '}
                    Field Guide{' '}
                    {clearSummary?.newlyUnlockedGlossaryCount === 1
                      ? 'term'
                      : 'terms'}{' '}
                    unlocked
                  </span>
                </span>
                <span className="text-[10.5px] font-bold text-[#72DCD0] shrink-0">
                  Open
                </span>
              </button>
            )}

            <button
              ref={victoryBtnRef}
              type="button"
              onClick={handleReturnToChapterMap}
              data-testid="start-button"
              className="w-full min-h-[48px] px-5 py-2.5 [@media(max-height:450px)]:py-2 rounded-xl bg-[#2E7D73] hover:bg-[#389488] text-white font-bold text-base sm:text-lg [@media(max-height:450px)]:text-sm flex items-center justify-center gap-2 border border-white/20 shadow-lg transition-colors">
              <Trophy size={18} className="text-[#E6B85C] shrink-0" />
              <span>Continue to Chapter Map</span>
            </button>

            <div className="w-full grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleResetLevel}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#293836] hover:bg-[#334644] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5">
                <RotateCw size={15} />
                <span>Replay</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  resetGame();
                }}
                className="min-h-[48px] px-3 py-2 rounded-xl bg-[#293836] hover:bg-[#334644] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5">
                <Play size={15} className="text-[#4AB3A6]" />
                <span>Play Again</span>
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}
    </div>
  );
}
