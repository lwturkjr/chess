import {
  HelpCircle,
  Play,
  Settings,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {ChessPieceIcon, StyleTriggerIcon} from './AppearanceModal';
import {BookOpenIcon} from './ChessFieldGuideDrawer';
import {
  ADVANCED_ENDGAMES_CHAPTER_ID,
  BASIC_TACTICS_CHAPTER_ID,
  ChapterProgressSummary,
  CHECKMATE_PATTERNS_CHAPTER_ID,
  CLUB_READINESS_CHAPTER_ID,
  computeAdvancedEndgamesSummary,
  computeAllChapterSummaries,
  computeOpeningRepertoireSummary,
  formatBotWdlBadge,
  getCompletedVariations,
  getTotalBotStats,
  getLevelBestScore,
  LAST_CHAPTER_ID,
  MIDDLEGAME_CHAPTER_ID,
  OPENING_PRINCIPLES_CHAPTER_ID,
  OPENING_REPERTOIRE_CHAPTER_ID,
  PRACTICAL_ENDGAMES_CHAPTER_ID,
  REQUIRED_STARS_TO_UNLOCK,
  SavedProgress,
} from './chapterProgression';
import {PieceType, PuzzleLevel} from './chessLevels';
import {PieceSetId} from './chessPieceSets';
import {BACKDROP_THEMES, BackdropId, BoardPaletteId} from './constants';
import {BLOCKED_STORAGE_NOTICE_TEXT} from './saveManager';
import {getOpeningLesson} from './openingEngine';
import {BonusModeEmblem} from './RewardsModal';
import {
  BONUS_MODE_PLACEHOLDERS,
  BonusModePlaceholder,
  CHAPTER_12_REQUIRED_STARS,
  isRewardUnlocked,
} from './starRewards';
import {gameAudio, MenuOverlay} from './utils/helper';

interface NodeRect {
  left: number;
  top: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

interface ConnectorGeometry {
  fromId: number;
  toId: number;
  pathD: string;
  length: number;
  midX: number;
  midY: number;
  isLit: boolean;
  isDebugUnlocked: boolean;
  isMastered: boolean;
  isNewlyLit: boolean;
}

export interface ChapterRevealBanner {
  chapterId: number;
  chapterName: string;
  chapterStars: 0 | 1 | 2 | 3;
  allChapterCleared: boolean;
  nextChapterUnlocked: boolean;
  didJustUnlockNext: boolean;
  nextChapterName: string | null;
  starsNeededForTwoStar: number;
}

export interface ChapterMapHubProps {
  mode: 'start' | 'modal';
  progress: SavedProgress;
  verifiedPars: Record<number, number>;
  currentLevelNumber: number;
  isPlaying: boolean;
  pieceSet: PieceSetId;
  boardPalette: BoardPaletteId;
  backdropId: BackdropId;
  unseenRewardsCount?: number;
  unseenGlossaryCount?: number;
  newlyUnlockedChapterId: number | null;
  focusedChapterId?: number | null;
  openOpeningRepertoireNonce?: number;
  openAdvancedEndgamesNonce?: number;
  revealNonce?: number;
  revealBanner?: ChapterRevealBanner | null;
  primaryCtaLevel: PuzzleLevel;
  primaryCtaLabel: string;
  startBtnRef?: React.RefObject<HTMLButtonElement>;
  onPrimaryStart?: () => void;
  isAudioMuted?: boolean;
  onToggleAudio?: () => void;
  onSelectLevel: (levelNumber: number, preferredBranchId?: string) => void;
  onOpenStyleSelector: () => void;
  onOpenRewards: () => void;
  onOpenFieldGuide?: () => void;
  onSelectBonusMode?: (mode: BonusModePlaceholder) => void;
  onOpenBeginnerBots?: () => void;
  onToggleUnlockAll: () => void;
  onOpenHowToPlay?: () => void;
  onOpenSettings?: () => void;
  storageAvailable?: boolean;
  storageNoticeDismissed?: boolean;
  onDismissStorageNotice?: () => void;
  onClose?: () => void;
  onAcknowledgeNewUnlock?: () => void;
  onDismissRevealBanner?: () => void;
}

/**
 * Symmetrical 3x4 zero-crossing serpentine placement for desktop (>= 768px, 12 nodes, zero orphans):
 * Row 1 (L→R): 1. Bishop -> 2. Rook -> 3. Queen -> 4. Knight
 * Row 2 (R→L): 8. Checkmate Patterns <- 7. Opening Principles <- 6. Pawn <- 5. King
 * Row 3 (L→R): 9. Basic Tactics -> 10. Practical Endgames -> 11. Middlegame & Tactics -> 12. Opening Repertoire (Coming Soon)
 */
const NODE_GRID_CLASSES: Record<number, string> = {
  1: 'col-start-1 row-start-1',
  2: 'col-start-2 row-start-1',
  3: 'col-start-3 row-start-1',
  4: 'col-start-4 row-start-1',
  5: 'col-start-4 row-start-2',
  6: 'col-start-3 row-start-2',
  7: 'col-start-2 row-start-2',
  8: 'col-start-1 row-start-2',
  9: 'col-start-1 row-start-3',
  10: 'col-start-2 row-start-3',
  11: 'col-start-3 row-start-3',
  12: 'col-start-4 row-start-3',
};

/** 2-column serpentine placement for compact landscape / wide mobile (540px..767px, 12 nodes, zero orphans) */
const MOBILE_2COL_GRID_CLASSES: Record<number, string> = {
  1: 'col-start-1 row-start-1',
  2: 'col-start-2 row-start-1',
  3: 'col-start-2 row-start-2',
  4: 'col-start-1 row-start-2',
  5: 'col-start-1 row-start-3',
  6: 'col-start-2 row-start-3',
  7: 'col-start-2 row-start-4',
  8: 'col-start-1 row-start-4',
  9: 'col-start-1 row-start-5',
  10: 'col-start-2 row-start-5',
  11: 'col-start-2 row-start-6',
  12: 'col-start-1 row-start-6',
};

function BrandEmblemSvg({size = 22}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0">
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#182026" stroke="rgba(230,184,92,0.55)" strokeWidth="1.5" />
      <rect x="5" y="5" width="7" height="7" rx="1.5" fill="#F1EEE6" />
      <rect x="12" y="5" width="7" height="7" rx="1.5" fill="#4AB3A6" />
      <rect x="5" y="12" width="7" height="7" rx="1.5" fill="#4AB3A6" fillOpacity="0.82" />
      <rect x="12" y="12" width="7" height="7" rx="1.5" fill="#E6B85C" />
    </svg>
  );
}

function LockSvg({size = 13, className = ''}: {size?: number; className?: string}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2.5" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

function UnlockSvg({size = 13, className = ''}: {size?: number; className?: string}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2.5" />
      <path d="M8 11V7a4 4 0 0 1 7.4-2.1" />
    </svg>
  );
}

function CheckSvg({size = 13, className = ''}: {size?: number; className?: string}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function OpeningBookSvg({
  size = 28,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      {/* Open vector folio + central chess opening grid motif */}
      <path d="M4 8.5C4 7.4 4.9 6.5 6 6.5H12.5C14.4 6.5 16 8.1 16 10V25.5C16 24.1 14.9 23 13.5 23H6C4.9 23 4 22.1 4 21V8.5Z" />
      <path d="M28 8.5C28 7.4 27.1 6.5 26 6.5H19.5C17.6 6.5 16 8.1 16 10V25.5C16 24.1 17.1 23 18.5 23H26C27.1 23 28 22.1 28 21V8.5Z" />
      <rect x="7.5" y="10.5" width="4.5" height="4.5" rx="0.8" fill="currentColor" fillOpacity="0.22" />
      <path d="M20 11.5H24.5" />
      <path d="M20 15.5H24.5" />
      <path d="M7.5 18.5H12" />
      <circle cx="22.2" cy="19.2" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

function CheckmateCrownSvg({
  size = 26,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      {/* Crisp geometric checkmate crown + finial cross */}
      <path d="M16 4.5V9.5" />
      <path d="M13.5 6.8H18.5" />
      <path
        d="M5.5 22.5L7.5 12.2L12.6 16.5L16 10.5L19.4 16.5L24.5 12.2L26.5 22.5H5.5Z"
        fill="currentColor"
        fillOpacity="0.20"
      />
      <rect x="6.5" y="24.2" width="19" height="2.8" rx="1.2" fill="currentColor" fillOpacity="0.35" />
      <circle cx="7.5" cy="11.2" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="24.5" cy="11.2" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}

function TacticsEmblemSvg({
  size = 25,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      {/* Crisp geometric crossed tactical blades + central target diamond */}
      <path d="M7 25L25.5 6.5" />
      <path d="M25 25L6.5 6.5" />
      <path d="M19.5 6.5H25.5V12.5" />
      <path d="M12.5 6.5H6.5V12.5" />
      <path d="M6.5 21L11 25.5" />
      <path d="M25.5 21L21 25.5" />
      <polygon
        points="16,11.2 20.8,16 16,20.8 11.2,16"
        fill="currentColor"
        fillOpacity="0.22"
      />
      <circle cx="16" cy="16" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

function EndgameEmblemSvg({
  size = 25,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      {/* Crisp promoted pawn-to-crown endgame emblem */}
      <path
        d="M9.5 11.5L11.5 6.8L16 9.6L20.5 6.8L22.5 11.5H9.5Z"
        fill="currentColor"
        fillOpacity="0.22"
      />
      <circle
        cx="16"
        cy="15.4"
        r="2.7"
        fill="currentColor"
        fillOpacity="0.24"
      />
      <path
        d="M12.2 24.5C12.7 20.8 14 18.8 16 18.8C18 18.8 19.3 20.8 19.8 24.5H12.2Z"
        fill="currentColor"
        fillOpacity="0.20"
      />
      <rect
        x="8.5"
        y="24.5"
        width="15"
        height="2.6"
        rx="1.1"
        fill="currentColor"
        fillOpacity="0.34"
      />
      <path d="M16 4.2V5.4" />
    </svg>
  );
}

function MiddlegameEmblemSvg({
  size = 24,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      {/* Strategic chess compass + layered target rings */}
      <circle cx="16" cy="16" r="10.5" fill="currentColor" fillOpacity="0.16" />
      <circle cx="16" cy="16" r="5.2" strokeDasharray="3 2.5" />
      <polygon
        points="16,7.2 18.6,13.4 24.8,16 18.6,18.6 16,24.8 13.4,18.6 7.2,16 13.4,13.4"
        fill="currentColor"
        fillOpacity="0.26"
      />
      <circle cx="16" cy="16" r="1.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

function RepertoireEmblemSvg({
  size = 24,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      {/* Minimalist opening repertoire branching tree folio */}
      <path d="M5 7.5C5 6.4 5.9 5.5 7 5.5H23.5C24.6 5.5 25.5 6.4 25.5 7.5V24.5C25.5 25.6 24.6 26.5 23.5 26.5H7C5.9 26.5 5 25.6 5 24.5V7.5Z" fill="currentColor" fillOpacity="0.14" />
      <path d="M10.5 26.5V5.5" />
      <path d="M14.5 11.5L18.2 15L22 10.5" />
      <circle cx="14.5" cy="11.5" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="18.2" cy="15" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="22" cy="10.5" r="1.5" fill="currentColor" stroke="none" />
      <path d="M14.5 20H21.5" />
    </svg>
  );
}

function ClubReadinessEmblemSvg({
  size = 24,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      {/* Graduation mastery shield with crisp compass star */}
      <path
        d="M16 4.5L26 8.5V15.8C26 21.6 21.7 25.8 16 27.6C10.3 25.8 6 21.6 6 15.8V8.5L16 4.5Z"
        fill="currentColor"
        fillOpacity="0.16"
      />
      <polygon
        points="16,10.5 17.8,14.2 21.8,14.8 18.9,17.6 19.6,21.5 16,19.6 12.4,21.5 13.1,17.6 10.2,14.8 14.2,14.2"
        fill="currentColor"
        fillOpacity="0.32"
      />
    </svg>
  );
}

function PieceBadge({
  piece,
  pieceSet,
  locked,
  accent,
}: {
  piece: PieceType;
  pieceSet: PieceSetId;
  locked: boolean;
  accent: string;
}) {
  return (
    <div
      className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 border transition-all ${
        locked
          ? 'bg-[#1D2429] border-white/10 opacity-50 grayscale'
          : 'bg-[#1A2328] border-white/15 shadow-inner'
      }`}
      style={
        !locked
          ? {
              boxShadow: `inset 0 0 0 1px ${accent}33`,
            }
          : undefined
      }>
      <ChessPieceIcon
        piece={piece}
        side="white"
        pieceSet={pieceSet}
        size={34}
      />
    </div>
  );
}

function StarRow({
  rating,
  size = 13,
  muted = false,
}: {
  rating: number;
  size?: number;
  muted?: boolean;
}) {
  return (
    <div
      className="flex items-center gap-0.5"
      aria-label={`${rating} of 3 stars`}>
      {[1, 2, 3].map((idx) => {
        const filled = idx <= rating;
        return (
          <Star
            key={idx}
            size={size}
            className={
              filled
                ? 'fill-[#E6B85C] text-[#E6B85C]'
                : muted
                  ? 'text-[#3F4B52]'
                  : 'text-[#4E5C63]'
            }
          />
        );
      })}
    </div>
  );
}

export default function ChapterMapHub({
  mode,
  progress,
  verifiedPars,
  currentLevelNumber,
  isPlaying,
  pieceSet,
  boardPalette,
  backdropId,
  unseenRewardsCount = 0,
  unseenGlossaryCount = 0,
  newlyUnlockedChapterId,
  focusedChapterId = null,
  openOpeningRepertoireNonce = 0,
  openAdvancedEndgamesNonce = 0,
  revealNonce = 0,
  revealBanner = null,
  primaryCtaLevel,
  primaryCtaLabel,
  startBtnRef,
  onPrimaryStart,
  onSelectLevel,
  onOpenStyleSelector,
  onOpenRewards,
  onOpenFieldGuide,
  onSelectBonusMode,
  onOpenBeginnerBots,
  onToggleUnlockAll,
  onOpenHowToPlay,
  onOpenSettings,
  storageAvailable = true,
  storageNoticeDismissed = false,
  onDismissStorageNotice,
  onClose,
  onAcknowledgeNewUnlock,
  onDismissRevealBanner,
}: ChapterMapHubProps) {
  const unlockAll = Boolean(progress.unlockAll);
  const activeBackdrop = BACKDROP_THEMES[backdropId] ?? BACKDROP_THEMES.warm_studio;

  // Track narrow/mobile viewport width so desktop (>= 768px) stays 100% untouched
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280,
  );
  useEffect(() => {
    const syncWidth = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', syncWidth);
    window.addEventListener('orientationchange', syncWidth);
    return () => {
      window.removeEventListener('resize', syncWidth);
      window.removeEventListener('orientationchange', syncWidth);
    };
  }, []);

  const isMobileMap = viewportWidth < 768;
  const isSingleColMobile = viewportWidth < 540;
  const [isMobileSheetOpen, setIsMobileSheetOpen] = useState(false);
  const [repertoireWingFilter, setRepertoireWingFilter] = useState<
    'all' | 1 | 2 | 3
  >('all');
  const [endgameGroupFilter, setEndgameGroupFilter] = useState<
    'all' | 'essentials' | 'pawn' | 'rook'
  >('all');
  const [aeWingFilter, setAeWingFilter] = useState<'all' | 1 | 2 | 3>('all');

  // Close mobile bottom sheet automatically if viewport expands to desktop or Escape is pressed
  useEffect(() => {
    if (!isMobileMap && isMobileSheetOpen) {
      setIsMobileSheetOpen(false);
    }
  }, [isMobileMap, isMobileSheetOpen]);

  useEffect(() => {
    if (!isMobileSheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setIsMobileSheetOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isMobileSheetOpen]);
  const summary = useMemo(
    () => computeAllChapterSummaries(progress),
    [progress],
  );
  const orSummary = useMemo(
    () => computeOpeningRepertoireSummary(progress),
    [progress],
  );
  const aeSummary = useMemo(
    () => computeAdvancedEndgamesSummary(progress),
    [progress],
  );
  const aeBonusMeta = useMemo(
    () => BONUS_MODE_PLACEHOLDERS.find((b) => b.id === 'advanced_endgames'),
    [],
  );

  // Pick initial focused chapter: explicit return focus -> newly unlocked -> current chapter -> recommended chapter
  const defaultSelectedChapter = useMemo(() => {
    if (
      focusedChapterId === OPENING_REPERTOIRE_CHAPTER_ID &&
      orSummary.isUnlocked
    ) {
      return OPENING_REPERTOIRE_CHAPTER_ID;
    }
    if (
      focusedChapterId === ADVANCED_ENDGAMES_CHAPTER_ID &&
      aeSummary.isUnlocked
    ) {
      return ADVANCED_ENDGAMES_CHAPTER_ID;
    }
    if (focusedChapterId !== null) {
      const explicit = summary.chapters.find(
        (c) => c.chapter.id === focusedChapterId,
      );
      if (explicit?.isUnlocked) {
        return explicit.chapter.id;
      }
    }
    if (newlyUnlockedChapterId !== null) {
      const newly = summary.chapters.find(
        (c) => c.chapter.id === newlyUnlockedChapterId,
      );
      if (newly?.isUnlocked) {
        return newly.chapter.id;
      }
    }
    if (isPlaying) {
      if (orSummary.subLevels.some((l) => l.levelNumber === currentLevelNumber) && orSummary.isUnlocked) {
        return OPENING_REPERTOIRE_CHAPTER_ID;
      }
      if (aeSummary.subLevels.some((l) => l.levelNumber === currentLevelNumber) && aeSummary.isUnlocked) {
        return ADVANCED_ENDGAMES_CHAPTER_ID;
      }
      const foundCurrent = summary.chapters.find((c) =>
        c.subLevels.some((l) => l.levelNumber === currentLevelNumber),
      );
      if (foundCurrent && foundCurrent.isUnlocked) {
        return foundCurrent.chapter.id;
      }
    }
    return primaryCtaLevel.chapterId;
  }, [
    focusedChapterId,
    newlyUnlockedChapterId,
    summary.chapters,
    orSummary.isUnlocked,
    orSummary.subLevels,
    aeSummary.isUnlocked,
    aeSummary.subLevels,
    currentLevelNumber,
    isPlaying,
    primaryCtaLevel.chapterId,
  ]);

  const [selectedChapterId, setSelectedChapterId] = useState<number>(
    defaultSelectedChapter,
  );
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);

  // If Unlock All is toggled OFF while viewing a chapter or bonus module that is now locked, return focus cleanly to an unlocked chapter
  useEffect(() => {
    if (selectedChapterId === OPENING_REPERTOIRE_CHAPTER_ID) {
      if (!orSummary.isUnlocked) {
        setSelectedChapterId(primaryCtaLevel.chapterId);
        setIsMobileSheetOpen(false);
        setLockedNotice(null);
      }
      return;
    }
    if (selectedChapterId === ADVANCED_ENDGAMES_CHAPTER_ID) {
      if (!aeSummary.isUnlocked) {
        setSelectedChapterId(primaryCtaLevel.chapterId);
        setIsMobileSheetOpen(false);
        setLockedNotice(null);
      }
      return;
    }
    const cur = summary.chapters.find((c) => c.chapter.id === selectedChapterId);
    if (cur && !cur.isUnlocked) {
      setSelectedChapterId(primaryCtaLevel.chapterId);
      setLockedNotice(null);
    } else if (unlockAll && lockedNotice) {
      setLockedNotice(null);
    }
  }, [
    unlockAll,
    summary.chapters,
    orSummary.isUnlocked,
    aeSummary.isUnlocked,
    selectedChapterId,
    primaryCtaLevel.chapterId,
    lockedNotice,
  ]);

  // Sync selected chapter when returning from chapter completion or when newlyUnlockedChapterId updates
  useEffect(() => {
    if (
      focusedChapterId === OPENING_REPERTOIRE_CHAPTER_ID &&
      orSummary.isUnlocked
    ) {
      setSelectedChapterId(OPENING_REPERTOIRE_CHAPTER_ID);
      setLockedNotice(null);
      return;
    }
    if (
      focusedChapterId === ADVANCED_ENDGAMES_CHAPTER_ID &&
      aeSummary.isUnlocked
    ) {
      setSelectedChapterId(ADVANCED_ENDGAMES_CHAPTER_ID);
      setLockedNotice(null);
      return;
    }
    if (focusedChapterId !== null) {
      const explicit = summary.chapters.find(
        (c) => c.chapter.id === focusedChapterId,
      );
      if (explicit?.isUnlocked) {
        setSelectedChapterId(explicit.chapter.id);
        setLockedNotice(null);
        return;
      }
    }
    if (newlyUnlockedChapterId !== null) {
      const newly = summary.chapters.find(
        (c) => c.chapter.id === newlyUnlockedChapterId,
      );
      if (newly?.isUnlocked) {
        setSelectedChapterId(newly.chapter.id);
        setLockedNotice(null);
      }
    }
  }, [
    focusedChapterId,
    newlyUnlockedChapterId,
    revealNonce,
    summary.chapters,
    orSummary.isUnlocked,
    aeSummary.isUnlocked,
  ]);

  // Explicitly open the Opening Repertoire 3-Wing drawer/sheet when requested (e.g. from Rewards modal or returning from 12-20)
  useEffect(() => {
    if (openOpeningRepertoireNonce <= 0 || !orSummary.isUnlocked) return;
    setSelectedChapterId(OPENING_REPERTOIRE_CHAPTER_ID);
    setLockedNotice(null);
    if (isMobileMap) {
      setIsMobileSheetOpen(true);
    } else {
      requestAnimationFrame(() => {
        subPanelRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      });
    }
  }, [openOpeningRepertoireNonce, orSummary.isUnlocked, isMobileMap]);

  // Explicitly open the Advanced Endgames drawer/sheet when requested (e.g. from Rewards modal or returning from AE-1..AE-2)
  useEffect(() => {
    if (openAdvancedEndgamesNonce <= 0 || !aeSummary.isUnlocked) return;
    setSelectedChapterId(ADVANCED_ENDGAMES_CHAPTER_ID);
    setLockedNotice(null);
    if (isMobileMap) {
      setIsMobileSheetOpen(true);
    } else {
      requestAnimationFrame(() => {
        subPanelRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      });
    }
  }, [openAdvancedEndgamesNonce, aeSummary.isUnlocked, isMobileMap]);

  // Measure node positions so SVG linking lines align with 100% precision on every viewport
  const mapWrapperRef = useRef<HTMLDivElement>(null);
  const subPanelRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const [connectors, setConnectors] = useState<ConnectorGeometry[]>([]);
  const [svgSize, setSvgSize] = useState<{w: number; h: number}>({w: 0, h: 0});

  const recomputeConnectors = useCallback(() => {
    const container = mapWrapperRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    if (cRect.width <= 0 || cRect.height <= 0) return;

    const rects: Record<number, NodeRect> = {};
    for (let slot = 1; slot <= summary.chapters.length; slot++) {
      const el = nodeRefs.current[slot];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      rects[slot] = {
        left: r.left - cRect.left,
        top: r.top - cRect.top,
        width: r.width,
        height: r.height,
        cx: r.left - cRect.left + r.width / 2,
        cy: r.top - cRect.top + r.height / 2,
      };
    }

    const nextLines: ConnectorGeometry[] = [];
    for (let i = 0; i < summary.chapters.length - 1; i++) {
      const slot = i + 1;
      const a = rects[slot];
      const b = rects[slot + 1];
      if (!a || !b) continue;

      const sourceSummary = summary.chapters[i];
      const targetSummary = summary.chapters[i + 1];
      const isLit = Boolean(targetSummary?.isUnlocked);
      const isDebugUnlocked = Boolean(targetSummary?.unlockedByDebug);
      const isMastered = (sourceSummary?.chapterStars ?? 0) === 3;
      const isNewlyLit =
        newlyUnlockedChapterId === targetSummary.chapter.id &&
        isLit &&
        !isDebugUnlocked;

      const dx = b.cx - a.cx;
      const dy = b.cy - a.cy;

      let x1: number;
      let y1: number;
      let x2: number;
      let y2: number;
      let pathD: string;
      let midX: number;
      let midY: number;
      let length: number;

      if (Math.abs(dy) < 24) {
        // Horizontal neighbor (left-to-right or right-to-left)
        const dir = dx >= 0 ? 1 : -1;
        x1 = dir > 0 ? a.left + a.width : a.left;
        y1 = a.cy;
        x2 = dir > 0 ? b.left : b.left + b.width;
        y2 = b.cy;
        pathD = `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
        midX = (x1 + x2) / 2;
        midY = (y1 + y2) / 2;
        length = Math.max(1, Math.hypot(x2 - x1, y2 - y1));
      } else if (Math.abs(dx) < 24) {
        // Vertical neighbor (serpentine drop)
        const dir = dy >= 0 ? 1 : -1;
        x1 = a.cx;
        y1 = dir > 0 ? a.top + a.height : a.top;
        x2 = b.cx;
        y2 = dir > 0 ? b.top : b.top + b.height;
        pathD = `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
        midX = (x1 + x2) / 2;
        midY = (y1 + y2) / 2;
        length = Math.max(1, Math.hypot(x2 - x1, y2 - y1));
      } else {
        // Fallback smooth curve if a custom viewport wraps diagonally
        x1 = a.cx;
        y1 = a.top + a.height;
        x2 = b.cx;
        y2 = b.top;
        const cMidY = (y1 + y2) / 2;
        pathD = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${cMidY.toFixed(1)}, ${x2.toFixed(1)} ${cMidY.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
        midX = (x1 + x2) / 2;
        midY = cMidY;
        length = Math.max(1, Math.hypot(x2 - x1, y2 - y1) * 1.25);
      }

      nextLines.push({
        fromId: slot,
        toId: slot + 1,
        pathD,
        length,
        midX,
        midY,
        isLit,
        isDebugUnlocked,
        isMastered,
        isNewlyLit,
      });
    }

    setSvgSize({w: cRect.width, h: cRect.height});
    setConnectors(nextLines);
  }, [summary, newlyUnlockedChapterId, unlockAll]);

  useLayoutEffect(() => {
    recomputeConnectors();
    const container = mapWrapperRef.current;
    if (!container) return;

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => recomputeConnectors())
        : null;
    ro?.observe(container);
    window.addEventListener('resize', recomputeConnectors);
    window.addEventListener('orientationchange', recomputeConnectors);
    const raf = requestAnimationFrame(recomputeConnectors);

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', recomputeConnectors);
      window.removeEventListener('orientationchange', recomputeConnectors);
      cancelAnimationFrame(raf);
    };
  }, [recomputeConnectors, isMobileMap, isSingleColMobile]);

  const selectedSummary: ChapterProgressSummary =
    selectedChapterId === OPENING_REPERTOIRE_CHAPTER_ID && orSummary.isUnlocked
      ? orSummary
      : selectedChapterId === ADVANCED_ENDGAMES_CHAPTER_ID && aeSummary.isUnlocked
        ? aeSummary
        : (summary.chapters.find((c) => c.chapter.id === selectedChapterId) ??
          summary.chapters[0]);
  const selectedSlotIndex = summary.chapters.findIndex(
    (c) => c.chapter.id === selectedSummary.chapter.id,
  );
  const selectedDisplayChapterNum =
    selectedSlotIndex >= 0 ? selectedSlotIndex + 1 : selectedSummary.chapter.id;
  const nextChapterAfterSelected =
    selectedSummary.chapter.id === OPENING_REPERTOIRE_CHAPTER_ID ||
    selectedSummary.chapter.id === ADVANCED_ENDGAMES_CHAPTER_ID ||
    selectedSlotIndex < 0
      ? undefined
      : summary.chapters[selectedSlotIndex + 1];

  const handleClickChapterNode = (ch: ChapterProgressSummary, slotNum: number) => {
    if (!ch.isUnlocked) {
      gameAudio.playErrorBuzz();
      const prev = slotNum >= 2 ? summary.chapters[slotNum - 2] : undefined;
      if (prev) {
        const needed = prev.starsNeededForTwoStar;
        setLockedNotice(
          prev.allCleared
            ? `Chapter ${slotNum} (${ch.chapter.name}) requires a 2★ rating in Chapter ${slotNum - 1}: ${prev.chapter.name} (earn ${needed} more ★).`
            : `Clear all sub-levels in Chapter ${slotNum - 1}: ${prev.chapter.name} with at least a 2★ chapter rating to unlock ${ch.chapter.name}.`,
        );
      }
      return;
    }

    gameAudio.playCrispClick();
    setLockedNotice(null);
    const wasAlreadySelected = selectedChapterId === ch.chapter.id;
    setSelectedChapterId(ch.chapter.id);
    if (newlyUnlockedChapterId === ch.chapter.id && !wasAlreadySelected) {
      onAcknowledgeNewUnlock?.();
    }
    if (isMobileMap) {
      setIsMobileSheetOpen(true);
      return;
    }

    // Smoothly bring the sub-level selector into comfortable view on cramped viewports
    requestAnimationFrame(() => {
      subPanelRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    });
  };

  const totalChaptersCount = summary.chapters.length;

  return (
    <MenuOverlay
      tone="neutral"
      zIndex={mode === 'start' ? 40 : 46}
      layout="fill"
      backdropClassName="bg-transparent">
      <div
        className="min-h-full w-full flex flex-col"
        style={{
          backgroundColor: activeBackdrop.outerBg,
          backgroundImage: activeBackdrop.cssOverlayPattern
            ? `${activeBackdrop.cssOverlayPattern}, ${activeBackdrop.cssBackground}`
            : activeBackdrop.cssBackground,
        }}>
      <style>{`
        @keyframes chessPathDraw {
          0% { stroke-dashoffset: var(--path-len, 120); opacity: 0.25; }
          100% { stroke-dashoffset: 0; opacity: 1; }
        }
        @keyframes chessMidDotFade {
          0%, 40% { opacity: 0; }
          100% { opacity: 1; }
        }
        @keyframes calmBeaconPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(74, 179, 166, 0.38); }
          50% { box-shadow: 0 0 0 6px rgba(74, 179, 166, 0.06); }
        }
        @keyframes goldBeaconPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(230, 184, 92, 0.38); }
          50% { box-shadow: 0 0 0 6px rgba(230, 184, 92, 0.06); }
        }
        .animate-path-draw {
          animation: chessPathDraw 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .animate-mid-dot {
          animation: chessMidDotFade 0.9s ease-out forwards;
        }
        .animate-calm-beacon {
          animation: calmBeaconPulse 2.6s ease-in-out infinite;
        }
        .animate-gold-beacon {
          animation: goldBeaconPulse 2.8s ease-in-out infinite;
        }
      `}</style>

      {/* ================================================================== */}
      {/* STICKY OPAQUE STUDIO TITLE HEADER (Calm, Single-Row Desktop /      */}
      {/* Crisp 2-Row 360px Mobile / Slim Short-Landscape)                   */}
      {/* ================================================================== */}
      <header
        className="sticky top-0 z-30 w-full max-w-full overflow-x-hidden border-b border-white/10 shadow-md shrink-0"
        style={{backgroundColor: activeBackdrop.outerBg}}>
        <div
          className={`w-full mx-auto flex flex-col gap-2 [@media(max-height:450px)]:gap-1 ${
            isMobileMap
              ? 'max-w-2xl px-2.5 py-2'
              : 'max-w-5xl px-3 sm:px-5 py-2.5 [@media(max-height:450px)]:py-1.5'
          }`}>
          {isMobileMap ? (
            <>
              {/* Mobile Row 1: Title Lockup + Earned Stars Pill (+ Close in modal mode) */}
              <div className="w-full flex flex-wrap items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <BrandEmblemSvg size={26} />
                  <div className="min-w-0 flex flex-col">
                    <h1 className="font-editorial text-[16px] font-bold tracking-tight text-[#F5F2EB] leading-none truncate">
                      {mode === 'start' ? 'Square One' : 'Chapter Map'}
                    </h1>
                    <span className="text-[9.5px] font-bold tracking-[0.2em] uppercase text-[#E6B85C]/90 leading-none mt-1 truncate">
                      Chess Craft
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0 min-w-0">
                  <div
                    aria-label={`${summary.totalStarsEarned} of ${summary.totalMaxStars} stars earned`}
                    className="h-9 px-2.5 rounded-xl bg-[#27231B] border border-[#E6B85C]/40 text-xs font-mono-num font-bold text-[#F5D689] flex items-center gap-1 whitespace-nowrap">
                    <Star size={12} className="fill-[#E6B85C] text-[#E6B85C] shrink-0" />
                    <span>
                      {summary.totalStarsEarned}
                      <span className="text-[#C7B489] font-medium">
                        /{summary.totalMaxStars}
                      </span>
                    </span>
                  </div>

                  {mode === 'modal' && onClose && (
                    <button
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        onClose();
                      }}
                      aria-label="Close Chapter Map"
                      className="min-w-[44px] min-h-[44px] rounded-xl bg-[#253038] hover:bg-[#303E48] border border-white/15 flex items-center justify-center text-[#F5F2EB] active:scale-95 transition-all shrink-0">
                      <X size={16} />
                    </button>
                  )}
                </div>
              </div>

              {/* Mobile Row 2: Uniform 4-Column Single-Line Action Bar (fits 360px, >= 44px tap targets) */}
              <nav
                aria-label="Main studio actions"
                className="w-full grid grid-cols-4 gap-1.5">
                {onOpenFieldGuide && (
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      onOpenFieldGuide();
                    }}
                    aria-label={
                      unseenGlossaryCount > 0
                        ? `Open Chess Field Guide (${unseenGlossaryCount} new terms)`
                        : 'Open Chess Field Guide'
                    }
                    className="relative min-h-[44px] px-1.5 rounded-xl bg-[#213331] active:bg-[#2A423F] border border-[#4AB3A6]/45 text-[11px] font-semibold text-[#D6F6F0] flex items-center justify-center gap-1 whitespace-nowrap active:scale-[0.98] transition-all">
                    <BookOpenIcon size={13} className="text-[#72DCD0] shrink-0" />
                    <span>Guide</span>
                    {unseenGlossaryCount > 0 && (
                      <span
                        aria-label={`${unseenGlossaryCount} new Field Guide terms unlocked`}
                        className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#E6B85C] ring-2 ring-[#213331]"
                      />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onOpenRewards();
                  }}
                  aria-label={
                    unseenRewardsCount > 0
                      ? `Open Star Rewards (${unseenRewardsCount} new unlocks)`
                      : 'Open Star Rewards'
                  }
                  className="relative min-h-[44px] px-1.5 rounded-xl bg-[#2A261E] active:bg-[#363126] border border-[#E6B85C]/45 text-[11px] font-semibold text-[#F7DC9B] flex items-center justify-center gap-1 whitespace-nowrap active:scale-[0.98] transition-all">
                  <Trophy size={13} className="text-[#E6B85C] shrink-0" />
                  <span>Rewards</span>
                  {unseenRewardsCount > 0 && (
                    <span
                      aria-label={`${unseenRewardsCount} new rewards unlocked`}
                      className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#E6B85C] ring-2 ring-[#2A261E]"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onOpenStyleSelector();
                  }}
                  aria-label="Open Style selector"
                  className="min-h-[44px] px-1.5 rounded-xl bg-[#253038] active:bg-[#303E48] border border-white/15 text-[11px] font-semibold text-[#F5F2EB] flex items-center justify-center gap-1 whitespace-nowrap active:scale-[0.98] transition-all">
                  <StyleTriggerIcon boardPalette={boardPalette} size={13} />
                  <span>Style</span>
                </button>

                {onOpenSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      onOpenSettings();
                    }}
                    aria-label="Open Settings and Save Data"
                    className="min-h-[44px] px-1.5 rounded-xl bg-[#253038] active:bg-[#303E48] border border-white/15 text-[11px] font-semibold text-[#F5F2EB] flex items-center justify-center gap-1 whitespace-nowrap active:scale-[0.98] transition-all">
                    <Settings size={13} className="text-[#CBD7DC] shrink-0" />
                    <span>Settings</span>
                  </button>
                )}
              </nav>
            </>
          ) : (
            /* Desktop & Tablet: Single Crisp Balanced Horizontal Title Header Row */
            <div className="w-full flex flex-wrap items-center justify-between gap-x-4 gap-y-2 min-w-0">
              {/* Left: Clean Brand Title Lockup (Single-Line, Never Jagged) */}
              <div className="flex items-center gap-2.5 min-w-0 shrink-0">
                <BrandEmblemSvg size={28} />
                <div className="flex items-baseline gap-2 min-w-0 whitespace-nowrap">
                  <h1 className="font-editorial text-xl sm:text-2xl [@media(max-height:450px)]:text-lg font-bold tracking-tight text-[#F5F2EB] leading-none">
                    {mode === 'start' ? 'Square One' : 'Chapter Map'}
                  </h1>
                  <span
                    aria-hidden="true"
                    className="text-white/25 text-xs select-none">
                    ·
                  </span>
                  <span className="text-[10.5px] font-bold tracking-[0.22em] uppercase text-[#E6B85C]/90 leading-none">
                    Chess Craft
                  </span>
                </div>
              </div>

              {/* Right: Unified Height, Radius, Matte Surface Action Controls */}
              <nav
                aria-label="Main studio actions"
                className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0 shrink-0">
                {/* Stars Pill (subtle tabular-nums, never duplicated inside buttons) */}
                <div
                  aria-label={`${summary.totalStarsEarned} of ${summary.totalMaxStars} stars earned`}
                  className="h-9 px-2.5 rounded-xl bg-[#27231B] border border-[#E6B85C]/35 text-xs font-mono-num font-bold text-[#F5D689] flex items-center gap-1.5 whitespace-nowrap">
                  <Star size={13} className="fill-[#E6B85C] text-[#E6B85C] shrink-0" />
                  <span>
                    {summary.totalStarsEarned}{' '}
                    <span className="text-[#BDAE88] font-medium">
                      / {summary.totalMaxStars}
                    </span>
                  </span>
                </div>

                {onOpenFieldGuide && (
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      onOpenFieldGuide();
                    }}
                    aria-label={
                      unseenGlossaryCount > 0
                        ? `Open Chess Field Guide (${unseenGlossaryCount} new terms)`
                        : 'Open Chess Field Guide'
                    }
                    title="Chess Field Guide"
                    className="relative h-9 px-3 rounded-xl bg-[#213331] hover:bg-[#2A423F] border border-[#4AB3A6]/45 text-xs font-semibold text-[#D6F6F0] flex items-center gap-1.5 transition-colors whitespace-nowrap">
                    <BookOpenIcon size={14} className="text-[#72DCD0] shrink-0" />
                    <span>Guide</span>
                    {unseenGlossaryCount > 0 && (
                      <span
                        aria-label={`${unseenGlossaryCount} new Field Guide terms unlocked`}
                        className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#E6B85C] ring-2 ring-[#213331]"
                      />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onOpenRewards();
                  }}
                  aria-label={
                    unseenRewardsCount > 0
                      ? `Open Star Rewards (${unseenRewardsCount} new unlocks)`
                      : 'Open Star Rewards'
                  }
                  title="Star Rewards & Milestones"
                  className="relative h-9 px-3 rounded-xl bg-[#2A261E] hover:bg-[#363126] border border-[#E6B85C]/45 text-xs font-semibold text-[#F7DC9B] flex items-center gap-1.5 transition-colors whitespace-nowrap">
                  <Trophy size={14} className="text-[#E6B85C] shrink-0" />
                  <span>Rewards</span>
                  {unseenRewardsCount > 0 && (
                    <span
                      aria-label={`${unseenRewardsCount} new rewards unlocked`}
                      className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#E6B85C] ring-2 ring-[#2A261E]"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onOpenStyleSelector();
                  }}
                  aria-label="Open Style selector"
                  title="Pieces, Board Palette & Backdrop"
                  className="h-9 px-2.5 lg:px-3 rounded-xl bg-[#253038] hover:bg-[#303E48] border border-white/15 text-xs font-semibold text-[#F5F2EB] flex items-center gap-1.5 transition-colors whitespace-nowrap">
                  <StyleTriggerIcon boardPalette={boardPalette} size={14} />
                  <span className="hidden lg:inline">Style</span>
                </button>

                {onOpenSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      onOpenSettings();
                    }}
                    aria-label="Open Settings and Save Data"
                    title="Settings, Audio, Unlock All & Save Data"
                    className="h-9 px-2.5 lg:px-3 rounded-xl bg-[#253038] hover:bg-[#303E48] border border-white/15 text-xs font-semibold text-[#F5F2EB] flex items-center gap-1.5 transition-colors whitespace-nowrap">
                    <Settings size={14} className="text-[#CBD7DC] shrink-0" />
                    <span className="hidden lg:inline">Settings</span>
                  </button>
                )}

                {mode === 'modal' && onClose && (
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      onClose();
                    }}
                    aria-label="Close Chapter Map"
                    title="Close Chapter Map"
                    className="h-9 px-2.5 rounded-xl bg-[#2B363E] hover:bg-[#36444E] border border-white/15 flex items-center justify-center gap-1 text-xs font-semibold text-[#F5F2EB] transition-colors shrink-0">
                    <X size={15} />
                    <span className="hidden lg:inline">Close</span>
                  </button>
                )}
              </nav>
            </div>
          )}
        </div>
      </header>

      <div
        className={`w-full mx-auto flex flex-col ${
          isMobileMap
            ? 'max-w-2xl px-2.5 pt-2.5 gap-2.5'
            : 'max-w-5xl px-3 sm:px-5 py-3 [@media(max-height:450px)]:py-2 gap-3 [@media(max-height:450px)]:gap-2'
        }`}
        style={
          isMobileMap
            ? {paddingBottom: 'calc(20px + env(safe-area-inset-bottom, 0px))'}
            : undefined
        }>
        {/* Dismissible Blocked-Storage Notice (Always cleanly BELOW the header bar!) */}
        {!storageAvailable && !storageNoticeDismissed && (
          <div
            role="status"
            aria-live="polite"
            className="w-full rounded-xl bg-[#2B251D] border border-[#E6B85C]/50 px-3 py-2 text-[11px] sm:text-xs text-[#F9E4B4] flex items-center justify-between gap-2.5 shadow-md min-w-0">
            <span className="flex-1 min-w-0 leading-snug">
              {BLOCKED_STORAGE_NOTICE_TEXT}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {onOpenSettings && (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onOpenSettings();
                  }}
                  className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#E6B85C]/22 hover:bg-[#E6B85C]/32 border border-[#E6B85C]/55 text-[10.5px] font-bold text-[#FCE3A6] whitespace-nowrap transition-colors">
                  Export Save
                </button>
              )}
              {onDismissStorageNotice && (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onDismissStorageNotice();
                  }}
                  aria-label="Dismiss storage notice"
                  className="min-w-[30px] min-h-[30px] rounded-lg hover:bg-white/10 text-[#E6CFA0] flex items-center justify-center">
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Calm Campaign Action Strip (Primary Continue CTA + Quiet Progress Summary) */}
        {(mode === 'start' || unlockAll || !isMobileMap) && (
          <div className="w-full rounded-2xl bg-[#1E262C]/90 border border-[#C9C4B6]/18 px-3 sm:px-4 py-2.5 [@media(max-height:450px)]:py-1.5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 [@media(max-height:450px)]:gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sm:text-xs text-[#B6C2C7] min-w-0">
              <span className="font-mono-num text-[#6BD1C3] font-semibold whitespace-nowrap">
                {summary.totalCampaignScore.toLocaleString()} pts
              </span>
              <span aria-hidden="true" className="text-white/20">
                •
              </span>
              <span className="font-mono-num text-[#D5E0E4] font-semibold whitespace-nowrap">
                {summary.completedChaptersCount}/{totalChaptersCount} Chapters
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-white/20">
                •
              </span>
              <span className="hidden sm:inline text-[#98A8B0] whitespace-nowrap">
                Earn 2★ to unlock next chapter
              </span>
              {unlockAll && (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onToggleUnlockAll();
                  }}
                  title="Click to turn Unlock All OFF"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6B85C]/18 hover:bg-[#E6B85C]/28 border border-[#E6B85C]/55 text-[10px] font-bold tracking-wide text-[#F7D994] whitespace-nowrap transition-colors">
                  <UnlockSvg size={11} className="text-[#E6B85C]" />
                  <span>Unlock All ON</span>
                </button>
              )}
            </div>

            {mode === 'start' && onPrimaryStart && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  ref={startBtnRef}
                  type="button"
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    onPrimaryStart();
                  }}
                  data-testid="start-button"
                  className="flex-1 sm:flex-initial min-h-[44px] px-4 sm:px-5 rounded-xl bg-[#2E7D73] hover:bg-[#389488] text-white font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-sm border border-[#96DCD2]/35 active:scale-[0.99] transition-all whitespace-nowrap">
                  <Play size={15} className="fill-white shrink-0" />
                  <span>{primaryCtaLabel}</span>
                </button>
                {onOpenHowToPlay && (
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      onOpenHowToPlay();
                    }}
                    aria-label="How to Play"
                    title="How to Play"
                    className="min-w-[44px] min-h-[44px] px-2.5 sm:px-3 rounded-xl bg-[#253038] hover:bg-[#303E48] border border-white/15 text-xs font-semibold text-[#E5ECEF] flex items-center justify-center gap-1.5 active:scale-95 transition-all shrink-0 whitespace-nowrap">
                    <HelpCircle size={15} className="text-[#4AB3A6] shrink-0" />
                    <span className="hidden sm:inline">How to Play</span>
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* VISUAL CONNECTED CHAPTER PROGRESSION PATH (12 Nodes • 3x4 Grid)  */}
        {/* ================================================================ */}
        <div className="w-full rounded-2xl bg-[#1E262C]/92 border border-[#C9C4B6]/20 p-2.5 sm:p-3.5 [@media(max-height:450px)]:p-2.5 shadow-xl flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="w-2 h-2 rounded-full bg-[#4AB3A6]" />
              <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-[#D7E0E3]">
                Progression Path
              </h2>
              {unlockAll && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6B85C]/18 border border-[#E6B85C]/50 text-[10px] font-bold tracking-wide text-[#F7D994] whitespace-nowrap">
                  <UnlockSvg size={11} className="text-[#E6B85C]" />
                  <span>All {totalChaptersCount} Chapters Unlocked</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#9BAAB1]">
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-0.5 rounded-full bg-[#4AB3A6] inline-block" />
                Unlocked
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 border-t border-dashed border-[#697880] inline-block" />
                2★ to unlock
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full border border-[#E6B85C] bg-[#E6B85C]/25 inline-block" />
                3★ Mastered
              </span>
            </div>
          </div>

          {/* Post-Chapter Completion Progression Reveal Callout */}
          {revealBanner && (
            <div
              className={`rounded-xl px-3 py-2 border text-xs flex items-center justify-between gap-2 ${
                revealBanner.nextChapterUnlocked ||
                revealBanner.chapterId === ADVANCED_ENDGAMES_CHAPTER_ID
                  ? 'bg-[#19302D] border-[#4AB3A6]/55 text-[#D8F6F0]'
                  : 'bg-[#2C2720] border-[#E6B85C]/50 text-[#F4DEBC]'
              }`}>
              <div className="flex items-center gap-2 min-w-0">
                {revealBanner.nextChapterUnlocked ||
                revealBanner.chapterId === OPENING_REPERTOIRE_CHAPTER_ID ||
                revealBanner.chapterId === ADVANCED_ENDGAMES_CHAPTER_ID ? (
                  <Sparkles size={15} className="text-[#E6B85C] shrink-0" />
                ) : (
                  <Trophy size={15} className="text-[#E6B85C] shrink-0" />
                )}
                <span className="leading-snug">
                  {revealBanner.chapterId === OPENING_REPERTOIRE_CHAPTER_ID ? (
                    <>
                      <strong>Bonus Vault · Opening Repertoire</strong>{' '}
                      {revealBanner.allChapterCleared
                        ? `complete (${revealBanner.chapterStars}★) — all 20 repertoire drills mastered!`
                        : 'progress saved — open Opening Repertoire below to continue!'}
                    </>
                  ) : revealBanner.chapterId === ADVANCED_ENDGAMES_CHAPTER_ID ? (
                    <>
                      <strong>Advanced Endgames · Wing 1</strong>{' '}
                      {revealBanner.allChapterCleared
                        ? `complete (${revealBanner.chapterStars}★) — Lucena & Philidor mastered!`
                        : 'progress saved — open Wing 1 below to continue Rook Endgames!'}
                    </>
                  ) : revealBanner.chapterId === CLUB_READINESS_CHAPTER_ID &&
                    revealBanner.allChapterCleared ? (
                    <>
                      <strong>
                        Ch. 12: {revealBanner.chapterName}
                      </strong>{' '}
                      complete ({revealBanner.chapterStars}★) —{' '}
                      {revealBanner.chapterStars === 3
                        ? 'Full 3★ Club Readiness mastery achieved!'
                        : `All ${totalChaptersCount} playable chapters complete!`}
                    </>
                  ) : revealBanner.nextChapterUnlocked &&
                    revealBanner.nextChapterName ? (
                    <>
                      <strong>
                        Ch. {revealBanner.chapterId === CLUB_READINESS_CHAPTER_ID ? 12 : revealBanner.chapterId}: {revealBanner.chapterName}
                      </strong>{' '}
                      complete ({revealBanner.chapterStars}★) —{' '}
                      <strong>{revealBanner.nextChapterName}</strong> is now
                      available!
                    </>
                  ) : revealBanner.allChapterCleared ? (
                    <>
                      <strong>
                        Ch. {revealBanner.chapterId === CLUB_READINESS_CHAPTER_ID ? 12 : revealBanner.chapterId}: {revealBanner.chapterName}
                      </strong>{' '}
                      finished at <strong>1★</strong> — earn{' '}
                      <strong>
                        {revealBanner.starsNeededForTwoStar} more ★
                      </strong>{' '}
                      across its stages to unlock{' '}
                      <strong>{revealBanner.nextChapterName}</strong>.
                    </>
                  ) : (
                    <>
                      Review remaining stages in{' '}
                      <strong>
                        Ch. {revealBanner.chapterId === CLUB_READINESS_CHAPTER_ID ? 12 : revealBanner.chapterId}: {revealBanner.chapterName}
                      </strong>{' '}
                      to earn a <strong>2★ chapter rating</strong> and unlock{' '}
                      <strong>{revealBanner.nextChapterName}</strong>.
                    </>
                  )}
                </span>
              </div>
              {onDismissRevealBanner && (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onDismissRevealBanner();
                  }}
                  aria-label="Dismiss progression notice"
                  className="text-[#B6C5C2] hover:text-white p-1 shrink-0">
                  <X size={14} />
                </button>
              )}
            </div>
          )}

          {/* Relative Map Canvas with Measured SVG Connector Layer Behind Nodes */}
          <div ref={mapWrapperRef} className="relative w-full py-1">
            {svgSize.w > 0 && svgSize.h > 0 && (
              <svg
                width={svgSize.w}
                height={svgSize.h}
                viewBox={`0 0 ${svgSize.w} ${svgSize.h}`}
                className="absolute inset-0 pointer-events-none z-0 overflow-visible"
                aria-hidden="true">
                <defs>
                  <filter
                    id="litLinkGlow"
                    x="-30%"
                    y="-30%"
                    width="160%"
                    height="160%">
                    <feGaussianBlur stdDeviation="3.2" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {connectors.map((c) => {
                  const strokeColor = c.isLit
                    ? c.isDebugUnlocked
                      ? '#E6B85C'
                      : c.isMastered
                        ? '#E6B85C'
                        : '#4AB3A6'
                    : '#5A6870';
                  const animStyle = c.isNewlyLit
                    ? ({'--path-len': `${c.length}`} as React.CSSProperties)
                    : undefined;
                  return (
                    <g
                      key={`${c.fromId}-${c.toId}-${c.isNewlyLit ? revealNonce : 'steady'}`}>
                      {c.isLit && c.isDebugUnlocked ? (
                        <>
                          {/* Subtle amber dashed connector when unlocked via Unlock All debug mode */}
                          <path
                            d={c.pathD}
                            fill="none"
                            stroke={strokeColor}
                            strokeWidth={2.4}
                            strokeDasharray="6 5"
                            strokeLinecap="round"
                            strokeOpacity={0.62}
                          />
                          <circle
                            cx={c.midX}
                            cy={c.midY}
                            r={3.5}
                            fill="#1E262C"
                            stroke={strokeColor}
                            strokeWidth={1.6}
                          />
                        </>
                      ) : c.isLit ? (
                        <>
                          {/* Soft atmospheric under-glow */}
                          <path
                            d={c.pathD}
                            fill="none"
                            stroke={strokeColor}
                            strokeWidth={6}
                            strokeOpacity={0.28}
                            strokeLinecap="round"
                            filter="url(#litLinkGlow)"
                            strokeDasharray={c.isNewlyLit ? c.length : undefined}
                            className={c.isNewlyLit ? 'animate-path-draw' : ''}
                            style={animStyle}
                          />
                          {/* Crisp vector lit track */}
                          <path
                            d={c.pathD}
                            fill="none"
                            stroke={strokeColor}
                            strokeWidth={3}
                            strokeLinecap="round"
                            strokeDasharray={c.isNewlyLit ? c.length : undefined}
                            className={c.isNewlyLit ? 'animate-path-draw' : ''}
                            style={animStyle}
                          />
                          {/* Midpoint lit node dot */}
                          <g className={c.isNewlyLit ? 'animate-mid-dot' : ''}>
                            <circle
                              cx={c.midX}
                              cy={c.midY}
                              r={4.5}
                              fill="#1E262C"
                              stroke={strokeColor}
                              strokeWidth={2}
                            />
                            <circle
                              cx={c.midX}
                              cy={c.midY}
                              r={2}
                              fill={strokeColor}
                            />
                          </g>
                        </>
                      ) : (
                        <>
                          {/* Muted dashed locked connector */}
                          <path
                            d={c.pathD}
                            fill="none"
                            stroke={strokeColor}
                            strokeWidth={2}
                            strokeDasharray="5 5"
                            strokeLinecap="round"
                            strokeOpacity={0.7}
                          />
                          {/* Subtle lock requirement pill centered on link (2★ for all 12 main chapters) */}
                          <g
                            transform={`translate(${c.midX.toFixed(1)}, ${c.midY.toFixed(1)})`}>
                            <rect
                              x={-17}
                              y={-9.5}
                              width={34}
                              height={19}
                              rx={9.5}
                              fill="#212A30"
                              stroke="#526068"
                              strokeWidth={1.1}
                            />
                            <text
                              x={0}
                              y={3.4}
                              textAnchor="middle"
                              fill="#9AA9B1"
                              fontSize="9.5"
                              fontWeight="700"
                              fontFamily="JetBrains Mono, monospace">
                              {`${REQUIRED_STARS_TO_UNLOCK}★`}
                            </text>
                          </g>
                        </>
                      )}
                    </g>
                  );
                })}
              </svg>
            )}

            {/* Connected Chapter Nodes (1-col vertical < 540px, 2-col serpentine 540..767px, symmetrical 3x4 serpentine desktop >= 768px) */}
            <div
              className={`relative z-10 ${
                isSingleColMobile
                  ? 'flex flex-col gap-7'
                  : isMobileMap
                    ? 'grid grid-cols-2 gap-x-7 gap-y-6'
                    : 'grid grid-cols-4 gap-x-5 lg:gap-x-6 gap-y-5'
              }`}>
              {summary.chapters.map((ch, chIdx) => {
                const slotNum = chIdx + 1;
                const isSelected = selectedChapterId === ch.chapter.id;
                const isLocked = !ch.isUnlocked;
                const isMastered = ch.status === 'mastered';
                const isCompleted = ch.status === 'completed';
                const isOpeningChapter =
                  ch.chapter.id === OPENING_PRINCIPLES_CHAPTER_ID;
                const isCheckmateChapter =
                  ch.chapter.id === CHECKMATE_PATTERNS_CHAPTER_ID;
                const isTacticsChapter =
                  ch.chapter.id === BASIC_TACTICS_CHAPTER_ID;
                const isEndgameChapter =
                  ch.chapter.id === PRACTICAL_ENDGAMES_CHAPTER_ID;
                const isMiddlegameChapter =
                  ch.chapter.id === MIDDLEGAME_CHAPTER_ID;
                const isClubReadinessChapter =
                  ch.chapter.id === CLUB_READINESS_CHAPTER_ID;
                const isLessonChapter =
                  isOpeningChapter ||
                  isCheckmateChapter ||
                  isTacticsChapter ||
                  isEndgameChapter ||
                  isMiddlegameChapter ||
                  isClubReadinessChapter;
                const isNewlyAvailable =
                  !ch.unlockedByDebug &&
                  ((ch.status === 'available' && slotNum > 1) ||
                    newlyUnlockedChapterId === ch.chapter.id);
                const isCurrentActiveChapter =
                  isPlaying &&
                  ch.subLevels.some((l) => l.levelNumber === currentLevelNumber);

                const borderClass = isLocked
                  ? 'border-[#435058]/60 bg-[#20282E]/85 opacity-80 hover:border-[#5D6D76]'
                  : isMastered
                    ? isSelected
                      ? 'border-[#E6B85C] bg-[#292F2B] ring-2 ring-[#E6B85C]/40'
                      : 'border-[#E6B85C]/75 bg-[#262D2A] hover:border-[#E6B85C]'
                    : isSelected
                      ? isNewlyAvailable
                        ? isLessonChapter
                          ? 'border-[#E6B85C] bg-[#2B2E28] ring-2 ring-[#E6B85C]/50 animate-gold-beacon'
                          : 'border-[#4AB3A6] bg-[#253437] ring-2 ring-[#4AB3A6]/50 animate-calm-beacon'
                        : isClubReadinessChapter
                          ? 'border-[#E6B85C] bg-[#2D281D] ring-2 ring-[#E6B85C]/50'
                          : isMiddlegameChapter
                            ? 'border-[#A987E0] bg-[#292338] ring-2 ring-[#A987E0]/45'
                            : isEndgameChapter
                              ? 'border-[#57B894] bg-[#21322D] ring-2 ring-[#57B894]/45'
                              : isTacticsChapter
                                ? 'border-[#6E9CE8] bg-[#232D3B] ring-2 ring-[#6E9CE8]/45'
                                : isCheckmateChapter
                                  ? 'border-[#E27B63] bg-[#2E2728] ring-2 ring-[#E27B63]/40'
                                  : isOpeningChapter
                                    ? 'border-[#E6B85C] bg-[#2A2D28] ring-2 ring-[#E6B85C]/40'
                                    : 'border-[#4AB3A6] bg-[#253437] ring-2 ring-[#4AB3A6]/40'
                      : isNewlyAvailable
                        ? isLessonChapter
                          ? 'border-[#E6B85C]/80 bg-[#2A2C27] hover:border-[#F0C873] animate-gold-beacon'
                          : 'border-[#4AB3A6]/80 bg-[#223034] hover:border-[#6BD1C3] animate-calm-beacon'
                        : isClubReadinessChapter
                          ? 'border-[#E6B85C]/55 bg-[#2A251C] hover:border-[#F5CF7A]/90'
                          : isMiddlegameChapter
                            ? 'border-[#A987E0]/55 bg-[#252132] hover:border-[#C5A8F2]/85'
                            : isEndgameChapter
                              ? 'border-[#57B894]/50 bg-[#202F2B] hover:border-[#74D4B0]/85'
                              : isTacticsChapter
                                ? 'border-[#6E9CE8]/50 bg-[#222B37] hover:border-[#8EB4F2]/85'
                                : isCheckmateChapter
                                  ? 'border-[#D96B52]/50 bg-[#292426] hover:border-[#E27B63]/85'
                                  : isOpeningChapter
                                    ? 'border-[#E6B85C]/45 bg-[#262B28] hover:border-[#E6B85C]/85'
                                    : 'border-white/18 bg-[#242F36] hover:border-[#4AB3A6]/65';

                const gridPlacement = isSingleColMobile
                  ? 'w-full'
                  : isMobileMap
                    ? MOBILE_2COL_GRID_CLASSES[slotNum]
                    : NODE_GRID_CLASSES[slotNum];

                return (
                  <button
                    key={ch.chapter.id}
                    ref={(el) => {
                      nodeRefs.current[slotNum] = el;
                    }}
                    type="button"
                    onClick={() => handleClickChapterNode(ch, slotNum)}
                    aria-label={`Chapter ${slotNum}: ${ch.chapter.name}${isLocked ? ' (Locked)' : ''}`}
                    className={`${gridPlacement} relative ${
                      isSingleColMobile
                        ? 'min-h-[82px] p-3 gap-2'
                        : isMobileMap
                          ? 'min-h-[92px] p-2.5 gap-1.5'
                          : 'min-h-[88px] p-2 lg:p-2.5 gap-1'
                    } rounded-2xl border text-left flex flex-col justify-between transition-all active:scale-[0.98] shadow-md ${borderClass}`}>
                    {/* Top floating status beacon / completion badge */}
                    {isNewlyAvailable && !isLocked && (
                      <span
                        className={`absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-bold tracking-wide whitespace-nowrap shadow border ${
                          isLessonChapter
                            ? 'bg-[#E6B85C] text-[#1C2327] border-[#F7D791]'
                            : 'bg-[#2E7D73] text-white border-[#8CE0D4]/60'
                        }`}>
                        Next Chapter Available
                      </span>
                    )}
                    {ch.status === 'available' &&
                      slotNum === 1 &&
                      !isNewlyAvailable && (
                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#2E7D73] border border-[#8CE0D4]/50 text-[9px] sm:text-[10px] font-bold tracking-wide text-white whitespace-nowrap shadow">
                          Available
                        </span>
                      )}

                    {/* Node Header */}
                    <div className="flex items-start justify-between gap-1.5 w-full">
                      <div className="flex items-center gap-2 min-w-0">
                        {isOpeningChapter ? (
                          <div
                            className={`w-9 h-9 lg:w-10 lg:h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                              isLocked
                                ? 'bg-[#1D2429] border-white/10 text-[#6F7E86] opacity-60'
                                : 'bg-[#343025] border-[#E6B85C]/50 text-[#E6B85C]'
                            }`}>
                            <OpeningBookSvg size={22} />
                          </div>
                        ) : isCheckmateChapter ? (
                          <div
                            className={`w-9 h-9 lg:w-10 lg:h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                              isLocked
                                ? 'bg-[#1D2429] border-white/10 text-[#6F7E86] opacity-60'
                                : 'bg-[#362624] border-[#E27B63]/55 text-[#F4A08A]'
                            }`}>
                            <CheckmateCrownSvg size={23} />
                          </div>
                        ) : isTacticsChapter ? (
                          <div
                            className={`w-9 h-9 lg:w-10 lg:h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                              isLocked
                                ? 'bg-[#1D2429] border-white/10 text-[#6F7E86] opacity-60'
                                : 'bg-[#243043] border-[#6E9CE8]/55 text-[#9BC0FA]'
                            }`}>
                            <TacticsEmblemSvg size={22} />
                          </div>
                        ) : isEndgameChapter ? (
                          <div
                            className={`w-9 h-9 lg:w-10 lg:h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                              isLocked
                                ? 'bg-[#1D2429] border-white/10 text-[#6F7E86] opacity-60'
                                : 'bg-[#20362F] border-[#57B894]/55 text-[#8CE8C3]'
                            }`}>
                            <EndgameEmblemSvg size={23} />
                          </div>
                        ) : isMiddlegameChapter ? (
                          <div
                            className={`w-9 h-9 lg:w-10 lg:h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                              isLocked
                                ? 'bg-[#1D2429] border-white/10 text-[#6F7E86] opacity-60'
                                : 'bg-[#302446] border-[#A987E0]/60 text-[#DFCFFA]'
                            }`}>
                            <MiddlegameEmblemSvg size={22} />
                          </div>
                        ) : isClubReadinessChapter ? (
                          <div
                            className={`w-9 h-9 lg:w-10 lg:h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                              isLocked
                                ? 'bg-[#1D2429] border-white/10 text-[#6F7E86] opacity-60'
                                : 'bg-[#38301E] border-[#E6B85C]/65 text-[#F6D585]'
                            }`}>
                            <ClubReadinessEmblemSvg size={22} />
                          </div>
                        ) : (
                          <PieceBadge
                            piece={ch.chapter.piece}
                            pieceSet={pieceSet}
                            locked={isLocked}
                            accent={ch.chapter.accent}
                          />
                        )}
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono-num uppercase tracking-wider text-[#90A1A9]">
                            Ch. {slotNum}
                          </div>
                          <div
                            className={`font-bold ${
                              isSingleColMobile
                                ? 'text-sm leading-snug'
                                : isLessonChapter
                                  ? 'text-[11px] lg:text-[13px] leading-tight'
                                  : 'text-xs lg:text-sm leading-tight truncate'
                            } ${
                              isLocked ? 'text-[#96A4AC]' : 'text-[#F5F2EB]'
                            }`}>
                            {isMiddlegameChapter && !isSingleColMobile
                              ? 'Middlegame & Tactics'
                              : ch.chapter.name}
                          </div>
                          {isSingleColMobile && (
                            <div className="text-[11px] text-[#9EB0B8] truncate">
                              {ch.chapter.subtitle}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Corner Status Emblem */}
                      {isLocked ? (
                        <span
                          className="w-6 h-6 rounded-full bg-[#1B2227] border border-white/10 flex items-center justify-center text-[#7E8E96] shrink-0"
                          title="Locked — 2★ needed in previous chapter">
                          <LockSvg size={12} />
                        </span>
                      ) : isMastered ? (
                        <span
                          className="w-6 h-6 rounded-full bg-[#E6B85C] text-[#1C2327] flex items-center justify-center shrink-0 shadow-sm"
                          title="Chapter Mastered (3★)">
                          <CheckSvg size={13} />
                        </span>
                      ) : isCompleted ? (
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                            ch.unlocksNext || ch.chapter.id === LAST_CHAPTER_ID
                              ? 'bg-[#4AB3A6] text-[#152422]'
                              : 'bg-[#D99B38]/30 border border-[#E6B85C]/60 text-[#E6B85C]'
                          }`}
                          title={
                            ch.unlocksNext || ch.chapter.id === LAST_CHAPTER_ID
                              ? 'Chapter Completed'
                              : 'Completed (1★ — earn 2★ to unlock next)'
                          }>
                          <CheckSvg size={13} />
                        </span>
                      ) : isCurrentActiveChapter ? (
                        <span
                          className="w-2.5 h-2.5 rounded-full bg-[#4AB3A6] mt-1 shrink-0"
                          title="Currently playing"
                        />
                      ) : null}
                    </div>

                    {/* Node Footer: Chapter Star Rating, Sub-Level Tally, & Score */}
                    <div
                      className={`w-full pt-1.5 border-t border-white/10 flex ${
                        isSingleColMobile
                          ? 'items-center justify-between gap-2'
                          : 'flex-col gap-1'
                      }`}>
                      <div className="flex items-center justify-between gap-2">
                        <StarRow
                          rating={ch.chapterStars}
                          size={13}
                          muted={isLocked}
                        />
                        <span
                          className={`text-[10px] font-mono-num font-semibold ${
                            isLocked
                              ? 'text-[#77868E]'
                              : isMastered
                                ? 'text-[#E6B85C]'
                                : 'text-[#B5C4C9]'
                          }`}>
                          {ch.subStarsEarned}/{ch.subStarsMax} ★
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num">
                        {isLocked ? (
                          <span className="text-[#7E8D95] truncate">
                            Needs 2★ in Ch. {slotNum - 1}
                          </span>
                        ) : ch.clearedCount > 0 ? (
                          <>
                            <span className="text-[#6BD1C3] font-semibold">
                              {ch.chapterScore.toLocaleString()} pts
                            </span>
                            <span className="text-[#94A5AD]">
                              {ch.clearedCount}/{ch.totalSubLevels}{' '}
                              {isClubReadinessChapter
                                ? 'exams'
                                : isMiddlegameChapter
                                  ? 'drills'
                                  : isEndgameChapter
                                    ? 'endgames'
                                    : isTacticsChapter
                                      ? 'tactics'
                                      : isCheckmateChapter
                                        ? 'mates'
                                        : isOpeningChapter
                                          ? 'lessons'
                                          : 'stages'}
                            </span>
                          </>
                        ) : (
                          <span className="text-[#9EB0B7]">
                            {isMobileMap ? 'Tap to open • ' : ''}
                            {ch.totalSubLevels}{' '}
                            {isClubReadinessChapter
                              ? 'exams'
                              : isMiddlegameChapter
                                ? 'drills'
                                : isEndgameChapter
                                  ? 'endgames'
                                  : isTacticsChapter
                                    ? 'tactics'
                                    : isCheckmateChapter
                                      ? 'mates'
                                      : isOpeningChapter
                                        ? 'lessons'
                                        : 'puzzles'}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {lockedNotice && (
            <div className="rounded-xl bg-[#2B2622] border border-[#E6B85C]/40 px-3 py-2 text-xs text-[#F2DEC0] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <LockSvg size={14} className="text-[#E6B85C] shrink-0" />
                <span>{lockedNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setLockedNotice(null)}
                aria-label="Dismiss notice"
                className="text-[#C8B9A3] hover:text-white p-1">
                <X size={14} />
              </button>
            </div>
          )}
        </div>

        {/* ================================================================ */}
        {/* BONUS VAULT (3 LIVE Modules + 2 Coming-Soon Placeholders)        */}
        {/* ================================================================ */}
        <div className="w-full rounded-2xl bg-[#1E262C]/92 border border-[#C9C4B6]/20 p-2.5 sm:p-3.5 shadow-xl flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#E09B4A]" />
              <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.14em] text-[#D7E0E3]">
                Bonus Vault
              </h2>
              <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-[#20362F] border border-[#57B894]/45 text-[#A8F0D2] font-semibold">
                3 Live · 2 Soon
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onOpenRewards();
              }}
              className="text-[11px] font-semibold text-[#E6B85C] hover:text-[#F8DC98] flex items-center gap-1 whitespace-nowrap">
              <Trophy size={12} />
              <span>View Rewards</span>
            </button>
          </div>

          {/* Row 1: 3 LIVE Bonus Vault Modules (Opening Repertoire, Advanced Endgames, Bots) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {/* Opening Repertoire (80★ · LIVE · 20 Drills · 3 Wing tabs preserved) */}
            {(() => {
              const unlocked = orSummary.isUnlocked;
              const isSelectedOr =
                selectedChapterId === OPENING_REPERTOIRE_CHAPTER_ID &&
                !isMobileMap;
              const pct = unlocked
                ? Math.min(
                    100,
                    Math.round(
                      (orSummary.subStarsEarned /
                        Math.max(1, orSummary.subStarsMax)) *
                        100,
                    ),
                  )
                : Math.min(
                    100,
                    Math.round(
                      (summary.totalStarsEarned / CHAPTER_12_REQUIRED_STARS) *
                        100,
                    ),
                  );
              return (
                <button
                  key="opening_repertoire"
                  type="button"
                  onClick={() => {
                    if (!unlocked) {
                      gameAudio.playErrorBuzz();
                      const neededTotal = Math.max(
                        0,
                        CHAPTER_12_REQUIRED_STARS - summary.totalStarsEarned,
                      );
                      setLockedNotice(
                        `Opening Repertoire (Bonus Vault) unlocks at ${CHAPTER_12_REQUIRED_STARS} total earned stars (★ ${summary.totalStarsEarned}/${CHAPTER_12_REQUIRED_STARS} — earn ${neededTotal} more ★ to unlock all 20 repertoire drills, or enable Unlock All in Settings).`,
                      );
                      return;
                    }
                    gameAudio.playConfirmSelect();
                    setLockedNotice(null);
                    setSelectedChapterId(OPENING_REPERTOIRE_CHAPTER_ID);
                    if (isMobileMap) {
                      setIsMobileSheetOpen(true);
                    } else {
                      requestAnimationFrame(() => {
                        subPanelRef.current?.scrollIntoView({
                          behavior: 'smooth',
                          block: 'nearest',
                        });
                      });
                    }
                  }}
                  className={`rounded-xl border p-2.5 sm:p-3 text-left flex flex-col justify-between gap-2 transition-all active:scale-[0.99] hover:border-white/30 ${
                    isSelectedOr ? 'ring-2 ring-[#E09B4A]/60' : ''
                  }`}
                  style={{
                    backgroundColor: unlocked
                      ? 'rgba(224, 155, 74, 0.14)'
                      : 'rgba(26, 34, 40, 0.90)',
                    borderColor: unlocked
                      ? 'rgba(224, 155, 74, 0.48)'
                      : 'rgba(255, 255, 255, 0.12)',
                  }}>
                  <div className="flex items-start justify-between gap-2 w-full">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: unlocked
                            ? 'rgba(224, 155, 74, 0.18)'
                            : 'rgba(18, 24, 29, 0.9)',
                          borderColor: unlocked
                            ? 'rgba(224, 155, 74, 0.55)'
                            : 'rgba(255,255,255,0.1)',
                          color: unlocked ? '#F7CF9A' : '#84959E',
                        }}>
                        <RepertoireEmblemSvg size={20} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs sm:text-sm text-[#F5F2EB] leading-tight truncate">
                          Opening Repertoire
                        </div>
                        <div className="text-[10px] text-[#9FB0B8] leading-tight truncate mt-0.5">
                          Traps, White &amp; Black · 3 Wings
                        </div>
                      </div>
                    </div>

                    <span
                      className="shrink-0 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border whitespace-nowrap"
                      style={{
                        borderColor: 'rgba(224, 155, 74, 0.65)',
                        color: '#FCE2B8',
                        backgroundColor: 'rgba(54, 40, 24, 0.85)',
                      }}>
                      LIVE
                    </span>
                  </div>

                  <div className="w-full flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono-num">
                      <span
                        className={
                          unlocked
                            ? 'font-bold text-[#F5F2EB]'
                            : 'text-[#E6B85C] font-semibold'
                        }>
                        {unlocked
                          ? `${orSummary.subStarsEarned} / ${orSummary.subStarsMax}★`
                          : `★ ${Math.min(summary.totalStarsEarned, CHAPTER_12_REQUIRED_STARS)}/${CHAPTER_12_REQUIRED_STARS}`}
                      </span>
                      <span className="text-[#F7CF9A] font-semibold whitespace-nowrap">
                        20 Drills
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-black/35 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: unlocked ? '#E09B4A' : '#E6B85C',
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })()}

            {/* Live Cards: Advanced Endgames (95★) & Bots (135★) */}
            {BONUS_MODE_PLACEHOLDERS.filter((b) => b.isPlayable).map((bonus) => {
              const unlocked = isRewardUnlocked(
                bonus.requiredStars,
                summary.totalStarsEarned,
                unlockAll,
              );
              const isBotsMode = bonus.id === 'beginner_bots';
              const isAeMode = bonus.id === 'advanced_endgames';
              const isAeSelected =
                isAeMode &&
                selectedChapterId === ADVANCED_ENDGAMES_CHAPTER_ID &&
                !isMobileMap;
              const aeMaxStars = aeSummary.subStarsMax;
              const botStats = isBotsMode ? getTotalBotStats(progress) : null;
              const totalBotGames = botStats
                ? botStats.wins + botStats.draws + botStats.losses
                : 0;
              const pct =
                isAeMode && unlocked
                  ? Math.min(
                      100,
                      Math.round(
                        (aeSummary.subStarsEarned / Math.max(1, aeMaxStars)) *
                          100,
                      ),
                    )
                  : unlocked
                    ? 100
                    : Math.min(
                        100,
                        Math.round(
                          (summary.totalStarsEarned / bonus.requiredStars) *
                            100,
                        ),
                      );
              return (
                <button
                  key={bonus.id}
                  type="button"
                  onClick={() => {
                    if (isBotsMode && unlocked && onOpenBeginnerBots) {
                      gameAudio.playConfirmSelect();
                      setLockedNotice(null);
                      onOpenBeginnerBots();
                      return;
                    }
                    if (isAeMode && unlocked) {
                      gameAudio.playConfirmSelect();
                      setLockedNotice(null);
                      setSelectedChapterId(ADVANCED_ENDGAMES_CHAPTER_ID);
                      if (isMobileMap) {
                        setIsMobileSheetOpen(true);
                      } else {
                        requestAnimationFrame(() => {
                          subPanelRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'nearest',
                          });
                        });
                      }
                      return;
                    }
                    gameAudio.playCrispClick();
                    onSelectBonusMode?.(bonus);
                  }}
                  className={`rounded-xl border p-2.5 sm:p-3 text-left flex flex-col justify-between gap-2 transition-all active:scale-[0.99] hover:border-white/30 ${
                    isAeSelected ? 'ring-2 ring-[#57B894]/55' : ''
                  }`}
                  style={{
                    backgroundColor: unlocked
                      ? bonus.bgTint
                      : 'rgba(26, 34, 40, 0.90)',
                    borderColor: unlocked
                      ? bonus.borderTint
                      : 'rgba(255, 255, 255, 0.12)',
                  }}>
                  <div className="flex items-start justify-between gap-2 w-full">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: unlocked
                            ? bonus.bgTint
                            : 'rgba(18, 24, 29, 0.9)',
                          borderColor: unlocked
                            ? bonus.borderTint
                            : 'rgba(255,255,255,0.1)',
                          color: unlocked ? bonus.accent : '#84959E',
                        }}>
                        <BonusModeEmblem modeId={bonus.id} size={20} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs sm:text-sm text-[#F5F2EB] leading-tight truncate">
                          {bonus.name}
                        </div>
                        <div className="text-[10px] text-[#9FB0B8] leading-tight truncate mt-0.5">
                          {bonus.shortTeaser}
                        </div>
                      </div>
                    </div>

                    <span
                      className="shrink-0 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border whitespace-nowrap"
                      style={{
                        borderColor: isBotsMode
                          ? 'rgba(110, 156, 232, 0.65)'
                          : 'rgba(87, 184, 148, 0.6)',
                        color: isBotsMode ? '#C2DAFF' : '#A8F0D2',
                        backgroundColor: isBotsMode
                          ? 'rgba(26, 40, 62, 0.85)'
                          : 'rgba(32, 54, 47, 0.85)',
                      }}>
                      LIVE
                    </span>
                  </div>

                  <div className="w-full flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono-num">
                      <span
                        className={
                          unlocked
                            ? 'font-bold text-[#F5F2EB]'
                            : 'text-[#E6B85C] font-semibold'
                        }>
                        {isBotsMode
                          ? unlocked
                            ? totalBotGames > 0 && botStats
                              ? formatBotWdlBadge(botStats)
                              : 'Ready to play'
                            : `★ ${Math.min(summary.totalStarsEarned, bonus.requiredStars)}/${bonus.requiredStars}`
                          : unlocked
                            ? `${aeSummary.subStarsEarned} / ${aeMaxStars}★`
                            : `★ ${Math.min(summary.totalStarsEarned, bonus.requiredStars)}/${bonus.requiredStars}`}
                      </span>
                      <span
                        className={
                          isBotsMode
                            ? 'text-[#B4D0FA] font-semibold whitespace-nowrap'
                            : 'text-[#A8F0D2] font-semibold whitespace-nowrap'
                        }>
                        {isBotsMode
                          ? `${bonus.playableBotsCount ?? 5} Bots`
                          : `${bonus.playableDrillsCount ?? 2} Drills`}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-black/35 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: unlocked ? bonus.accent : '#E6B85C',
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Row 2: 2 Calm Coming-Soon Placeholders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {BONUS_MODE_PLACEHOLDERS.filter((b) => !b.isPlayable).map((bonus) => {
              const unlocked = isRewardUnlocked(
                bonus.requiredStars,
                summary.totalStarsEarned,
                unlockAll,
              );
              const pct = unlocked
                ? 100
                : Math.min(
                    100,
                    Math.round(
                      (summary.totalStarsEarned / bonus.requiredStars) * 100,
                    ),
                  );
              return (
                <button
                  key={bonus.id}
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onSelectBonusMode?.(bonus);
                  }}
                  className="rounded-xl border p-2.5 sm:p-3 text-left flex flex-col justify-between gap-2 transition-all active:scale-[0.99] hover:border-white/30"
                  style={{
                    backgroundColor: unlocked
                      ? bonus.bgTint
                      : 'rgba(26, 34, 40, 0.90)',
                    borderColor: unlocked
                      ? bonus.borderTint
                      : 'rgba(255, 255, 255, 0.12)',
                  }}>
                  <div className="flex items-start justify-between gap-2 w-full">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: unlocked
                            ? bonus.bgTint
                            : 'rgba(18, 24, 29, 0.9)',
                          borderColor: unlocked
                            ? bonus.borderTint
                            : 'rgba(255,255,255,0.1)',
                          color: unlocked ? bonus.accent : '#84959E',
                        }}>
                        <BonusModeEmblem modeId={bonus.id} size={20} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs sm:text-sm text-[#F5F2EB] leading-tight truncate">
                          {bonus.name}
                        </div>
                        <div className="text-[10px] text-[#9FB0B8] leading-tight truncate mt-0.5">
                          {bonus.shortTeaser}
                        </div>
                      </div>
                    </div>

                    <span
                      className="shrink-0 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border whitespace-nowrap"
                      style={
                        unlocked
                          ? {
                              borderColor: bonus.borderTint,
                              color: bonus.accent,
                              backgroundColor: 'rgba(0,0,0,0.2)',
                            }
                          : {
                              borderColor: 'rgba(255,255,255,0.14)',
                              color: '#B6C6CC',
                              backgroundColor: 'rgba(0,0,0,0.22)',
                            }
                      }>
                      {unlocked ? 'Soon!' : 'Coming Soon'}
                    </span>
                  </div>

                  <div className="w-full flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-1 text-[10px] font-mono-num">
                      <span
                        className={
                          unlocked
                            ? 'font-bold text-[#F5F2EB]'
                            : 'text-[#E6B85C] font-semibold'
                        }>
                        {unlocked
                          ? 'Unlocked — Coming Soon!'
                          : `★ ${Math.min(summary.totalStarsEarned, bonus.requiredStars)}/${bonus.requiredStars}`}
                      </span>
                      <span className="text-[#8DA0A8] whitespace-nowrap">
                        {!unlocked ? 'Tap to preview' : ''}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-black/35 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: unlocked ? bonus.accent : '#E6B85C',
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ================================================================ */}
        {/* DESKTOP INLINE SUB-LEVEL DRAWER (Unchanged on >= 768px desktop)  */}
        {/* ================================================================ */}
        {!isMobileMap && (
        <div
          ref={subPanelRef}
          className="w-full rounded-2xl bg-[#222B31]/95 border border-[#C9C4B6]/25 p-3.5 sm:p-4 shadow-xl flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {selectedSummary.chapter.id === OPENING_PRINCIPLES_CHAPTER_ID ? (
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 border bg-[#343025] border-[#E6B85C]/50 text-[#E6B85C]">
                  <OpeningBookSvg size={24} />
                </div>
              ) : selectedSummary.chapter.id === CHECKMATE_PATTERNS_CHAPTER_ID ? (
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 border bg-[#362624] border-[#E27B63]/55 text-[#F4A08A]">
                  <CheckmateCrownSvg size={25} />
                </div>
              ) : selectedSummary.chapter.id === BASIC_TACTICS_CHAPTER_ID ? (
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 border bg-[#243043] border-[#6E9CE8]/55 text-[#9BC0FA]">
                  <TacticsEmblemSvg size={24} />
                </div>
              ) : selectedSummary.chapter.id ===
                PRACTICAL_ENDGAMES_CHAPTER_ID ? (
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 border bg-[#20362F] border-[#57B894]/55 text-[#8CE8C3]">
                  <EndgameEmblemSvg size={24} />
                </div>
              ) : selectedSummary.chapter.id === MIDDLEGAME_CHAPTER_ID ? (
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 border bg-[#302446] border-[#A987E0]/60 text-[#DFCFFA]">
                  <MiddlegameEmblemSvg size={24} />
                </div>
              ) : selectedSummary.chapter.id === OPENING_REPERTOIRE_CHAPTER_ID ? (
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 border bg-[#3A2E20] border-[#E09B4A]/60 text-[#F7CF9A]">
                  <RepertoireEmblemSvg size={24} />
                </div>
              ) : selectedSummary.chapter.id === CLUB_READINESS_CHAPTER_ID ? (
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 border bg-[#38301E] border-[#E6B85C]/65 text-[#F6D585]">
                  <ClubReadinessEmblemSvg size={24} />
                </div>
              ) : selectedSummary.chapter.id === ADVANCED_ENDGAMES_CHAPTER_ID ? (
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 border bg-[#20362F] border-[#57B894]/60 text-[#8CE8C3]">
                  <BonusModeEmblem modeId="advanced_endgames" size={24} />
                </div>
              ) : (
                <PieceBadge
                  piece={selectedSummary.chapter.piece}
                  pieceSet={pieceSet}
                  locked={false}
                  accent={selectedSummary.chapter.accent}
                />
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-editorial text-lg sm:text-xl font-bold text-[#F5F2EB] leading-tight">
                    {selectedSummary.chapter.id === OPENING_REPERTOIRE_CHAPTER_ID
                      ? 'Opening Repertoire'
                      : selectedSummary.chapter.id === ADVANCED_ENDGAMES_CHAPTER_ID
                        ? 'Advanced Endgames'
                        : `Chapter ${selectedDisplayChapterNum}: ${selectedSummary.chapter.name}`}
                  </h3>
                  {selectedSummary.chapter.id === OPENING_REPERTOIRE_CHAPTER_ID && (
                    <span className="text-[10px] font-mono-num font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#3A2E20] border border-[#E09B4A]/60 text-[#FCE2B8] whitespace-nowrap">
                      Bonus Vault · 80★
                    </span>
                  )}
                  {selectedSummary.chapter.id === ADVANCED_ENDGAMES_CHAPTER_ID && (
                    <span className="text-[10px] font-mono-num font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#20362F] border border-[#57B894]/60 text-[#A8F0D2] whitespace-nowrap">
                      Bonus Vault · 95★
                    </span>
                  )}
                  <StarRow rating={selectedSummary.chapterStars} size={15} />
                </div>
                <p className="text-xs text-[#A9B8BE] truncate">
                  {selectedSummary.chapter.subtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num">
              <span className="px-2.5 py-1 rounded-lg bg-[#1A2227] border border-white/10 text-[#E6B85C]">
                {selectedSummary.subStarsEarned}/{selectedSummary.subStarsMax} ★
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[#1A2227] border border-white/10 text-[#6BD1C3]">
                {selectedSummary.chapterScore.toLocaleString()} pts
              </span>
            </div>
          </div>

          {/* Helpful 2-Star Chapter Unlock Requirement Banner when at 1★ (Main Chapters 1-11) */}
          {selectedSummary.allCleared &&
            !selectedSummary.unlocksNext &&
            Boolean(nextChapterAfterSelected) && (
              <div className="rounded-xl bg-[#2B2720] border border-[#E6B85C]/45 px-3 py-2 text-xs text-[#F4DFBE] flex items-center gap-2">
                <Trophy size={15} className="text-[#E6B85C] shrink-0" />
                <span>
                  Chapter cleared at <strong>1★</strong> — earn{' '}
                  <strong>{selectedSummary.starsNeededForTwoStar} more ★</strong>{' '}
                  across these sub-levels to reach a{' '}
                  <strong>2★ Chapter Rating</strong> and unlock{' '}
                  <strong>
                    {`Chapter ${selectedDisplayChapterNum + 1}: ${nextChapterAfterSelected!.chapter.name}`}
                  </strong>
                  .
                </span>
              </div>
            )}

          {/* Advanced Endgames (Bonus Module · 3 Wings) */}
          {selectedSummary.chapter.id === ADVANCED_ENDGAMES_CHAPTER_ID ? (
            <div className="flex flex-col gap-3">
              <div
                role="tablist"
                aria-label="Advanced Endgames wings"
                className="w-full overflow-x-auto touch-auto flex items-center gap-2 pb-1">
                {(
                  [
                    {id: 'all' as const, label: 'All Wings', count: '2 Live'},
                    {id: 1 as const, label: 'Wing 1 · Theoretical Rook Endgames', count: '2'},
                    {id: 2 as const, label: 'Wing 2 · Tournament Technique', count: 'Soon'},
                    {id: 3 as const, label: 'Wing 3 · Fortresses & Master Motifs', count: 'Soon'},
                  ] as const
                ).map((tab) => {
                  const active = aeWingFilter === tab.id;
                  return (
                    <button
                      key={String(tab.id)}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setAeWingFilter(tab.id);
                      }}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors active:scale-95 ${
                        active
                          ? 'bg-[#57B894]/25 border-[#57B894]/70 text-[#DDF9EC]'
                          : 'bg-[#1A2227] hover:bg-[#27323A] border-white/12 text-[#B8C6CC]'
                      }`}>
                      <span>{tab.label}</span>
                      <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded-full bg-black/25">
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="max-h-[min(58dvh,500px)] overflow-y-auto touch-auto pr-1 flex flex-col gap-4">
                {(aeWingFilter === 'all' || aeWingFilter === 1) && (
                  <section aria-label="Wing 1 · Theoretical Rook Endgames" className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 px-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-[#57B894]" />
                        <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-[#E6ECEF] truncate">
                          Wing 1 · Theoretical Rook Endgames
                        </h4>
                        <span className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#20362F] border border-[#57B894]/55 text-[#A8F0D2] whitespace-nowrap">
                          PLAYABLE · 2 Drills
                        </span>
                      </div>
                      <span className="text-[10px] font-mono-num font-semibold text-[#E6B85C] whitespace-nowrap">
                        {aeSummary.subStarsEarned}/{aeSummary.subStarsMax} ★
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {aeSummary.subLevels.map((lvl) => {
                        const rec = progress.completed[lvl.levelNumber];
                        const stars = rec?.stars ?? 0;
                        const parVal = verifiedPars[lvl.levelNumber] ?? lvl.par;
                        const bestPts = getLevelBestScore(lvl, rec);
                        const isCurrent =
                          isPlaying && currentLevelNumber === lvl.levelNumber;
                        const isBlackSide = lvl.openingSide === 'black';
                        const ideaText = lvl.coreIdea ?? lvl.ruleTip;
                        return (
                          <div
                            key={lvl.levelNumber}
                            title={ideaText}
                            className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                              isCurrent
                                ? 'bg-[#253639] border-[#57B894]'
                                : stars === 3
                                  ? 'bg-[#262E2B] border-[#E6B85C]/40'
                                  : 'bg-[#1C2429] border-white/10'
                            }`}>
                            <div className="flex flex-col gap-1.5">
                              <div className="flex items-center justify-between gap-1.5">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-mono-num text-xs font-bold text-[#6BD1C3]">
                                    {lvl.code}
                                  </span>
                                  <span
                                    className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                                      isBlackSide
                                        ? 'bg-[#141A1F] text-[#DCE8F4] border-[#8CB4DC]/50'
                                        : 'bg-[#F2EDE2]/15 text-[#FAF2DF] border-[#E6C78B]/55'
                                    }`}>
                                    {isBlackSide ? 'Black' : 'White'}
                                  </span>
                                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border bg-[#57B894]/20 text-[#A9F0D4] border-[#57B894]/50">
                                    Rook Endgame
                                  </span>
                                </div>
                                <StarRow rating={stars} size={13} />
                              </div>

                              <div className="font-bold text-sm text-[#F5F2EB] leading-snug">
                                {lvl.title}
                              </div>

                              <p className="text-[11px] text-[#A8B8C0] leading-snug line-clamp-2">
                                {ideaText}
                              </p>

                              <div className="text-[10px] font-mono-num text-[#8EA0A8] flex items-center justify-between gap-1">
                                <span>{lvl.openingStepsLabel ?? `${parVal} moves`}</span>
                                {bestPts > 0 && (
                                  <span className="text-[#E6B85C]">{bestPts} pts</span>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => onSelectLevel(lvl.levelNumber)}
                              className={`w-full min-h-[44px] px-3 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors active:scale-95 ${
                                isCurrent || stars === 0
                                  ? 'bg-[#2E7D73] hover:bg-[#389488] text-white border border-white/15'
                                  : 'bg-[#2C3840] hover:bg-[#374650] text-[#F5F2EB] border border-white/15'
                              }`}>
                              <Play size={13} className="fill-current" />
                              <span>
                                {isCurrent
                                  ? 'Continue'
                                  : stars > 0
                                    ? stars < 3
                                      ? 'Improve ★'
                                      : 'Replay'
                                    : 'Play'}
                              </span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {aeBonusMeta?.roadmapSections
                  ?.filter((sec) => !sec.isLive)
                  .filter(
                    (sec) =>
                      aeWingFilter === 'all' || aeWingFilter === sec.wingNum,
                  )
                  .map((sec) => (
                    <section
                      key={sec.title}
                      aria-label={sec.title}
                      className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0 bg-[#5C6D75]" />
                          <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-[#B8C6CC] truncate">
                            {sec.title}
                          </h4>
                        </div>
                        <span className="text-[9.5px] font-mono-num font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/6 border border-white/12 text-[#9FB0B8] whitespace-nowrap">
                          Coming Soon
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {sec.topics.map((topic) => (
                          <div
                            key={topic.title}
                            className="rounded-xl border border-white/10 bg-[#182026]/85 p-3 flex flex-col gap-1 opacity-80">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-xs text-[#DCE4E8] leading-snug">
                                {topic.title}
                              </span>
                              <LockSvg size={11} className="text-[#7E9098] shrink-0" />
                            </div>
                            <p className="text-[11px] text-[#95A6AE] leading-snug">
                              {topic.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </section>
                  ))}
              </div>
            </div>
          ) : selectedSummary.chapter.id === OPENING_REPERTOIRE_CHAPTER_ID ? (
            <div className="flex flex-col gap-3">
              <div
                role="tablist"
                aria-label="Opening Repertoire wings"
                className="w-full overflow-x-auto touch-auto flex items-center gap-2 pb-1">
                {(
                  [
                    {id: 'all' as const, label: 'All Drills', count: 20},
                    {id: 1 as const, label: 'Wing 1 · Traps & Attacks', count: 4},
                    {id: 2 as const, label: 'Wing 2 · White Repertoire', count: 8},
                    {id: 3 as const, label: 'Wing 3 · Black Repertoire', count: 8},
                  ] as const
                ).map((tab) => {
                  const active = repertoireWingFilter === tab.id;
                  return (
                    <button
                      key={String(tab.id)}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setRepertoireWingFilter(tab.id);
                      }}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors active:scale-95 ${
                        active
                          ? tab.id === 1
                            ? 'bg-[#D96B52]/25 border-[#E57F6C]/70 text-[#FFE2DC]'
                            : tab.id === 3
                              ? 'bg-[#5B86AE]/25 border-[#8CB4DC]/70 text-[#E4F0FC]'
                              : 'bg-[#E09B4A]/25 border-[#E09B4A]/75 text-[#FCE6C4]'
                          : 'bg-[#1A2227] hover:bg-[#27323A] border-white/12 text-[#B8C6CC]'
                      }`}>
                      <span>{tab.label}</span>
                      <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded-full bg-black/25">
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="max-h-[min(58dvh,500px)] overflow-y-auto touch-auto pr-1 flex flex-col gap-4">
                {(
                  [
                    {
                      wing: 1 as const,
                      title: 'Wing 1 · Beginner Traps & Attacks',
                      range: '12-1 to 12-4',
                      accent: '#E57F6C',
                    },
                    {
                      wing: 2 as const,
                      title: 'Wing 2 · White Repertoire',
                      range: '12-5 to 12-12',
                      accent: '#E09B4A',
                    },
                    {
                      wing: 3 as const,
                      title: 'Wing 3 · Black Repertoire',
                      range: '12-13 to 12-20',
                      accent: '#8CB4DC',
                    },
                  ] as const
                )
                  .filter(
                    (w) =>
                      repertoireWingFilter === 'all' ||
                      repertoireWingFilter === w.wing,
                  )
                  .map((wingMeta) => {
                    const wingLevels = selectedSummary.subLevels.filter(
                      (l) => l.repertoireWing === wingMeta.wing,
                    );
                    const wingStars = wingLevels.reduce(
                      (acc, l) =>
                        acc + Math.min(3, progress.completed[l.levelNumber]?.stars ?? 0),
                      0,
                    );
                    return (
                      <section
                        key={wingMeta.wing}
                        aria-label={wingMeta.title}
                        className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2 px-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{backgroundColor: wingMeta.accent}}
                            />
                            <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-[#E6ECEF] truncate">
                              {wingMeta.title}
                            </h4>
                            <span className="text-[10px] font-mono-num text-[#8FA1A9] whitespace-nowrap">
                              {wingMeta.range}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono-num font-semibold text-[#E6B85C] whitespace-nowrap">
                            {wingStars}/{wingLevels.length * 3} ★
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                          {wingLevels.map((lvl) => {
                            const rec = progress.completed[lvl.levelNumber];
                            const stars = rec?.stars ?? 0;
                            const parVal = verifiedPars[lvl.levelNumber] ?? lvl.par;
                            const bestPts = getLevelBestScore(lvl, rec);
                            const isCurrent =
                              isPlaying && currentLevelNumber === lvl.levelNumber;
                            const isBlackSide = lvl.openingSide === 'black';
                            const ideaText = lvl.coreIdea ?? lvl.ruleTip;
                            const lessonSpec = lvl.openingLessonId
                              ? getOpeningLesson(lvl.openingLessonId)
                              : null;
                            const variations =
                              lessonSpec?.variations &&
                              lessonSpec.variations.length > 1
                                ? lessonSpec.variations
                                : null;
                            const completedVarIds = variations
                              ? getCompletedVariations(progress, lessonSpec!.id)
                              : [];
                            const doneVarCount = variations
                              ? variations.filter((v) =>
                                  completedVarIds.includes(v.id),
                                ).length
                              : 0;
                            const allVarsDone =
                              variations !== null &&
                              doneVarCount >= variations.length;

                            return (
                              <div
                                key={lvl.levelNumber}
                                title={ideaText}
                                className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                                  isCurrent
                                    ? 'bg-[#253639] border-[#4AB3A6]'
                                    : stars === 3
                                      ? 'bg-[#262E2B] border-[#E6B85C]/40'
                                      : 'bg-[#1C2429] border-white/10'
                                }`}>
                                <div className="flex flex-col gap-1.5">
                                  <div className="flex items-center justify-between gap-1.5">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-mono-num text-xs font-bold text-[#6BD1C3]">
                                        {lvl.code}
                                      </span>
                                      <span
                                        className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                                          isBlackSide
                                            ? 'bg-[#141A1F] text-[#DCE8F4] border-[#8CB4DC]/50'
                                            : 'bg-[#F2EDE2]/15 text-[#FAF2DF] border-[#E6C78B]/55'
                                        }`}>
                                        {isBlackSide ? 'Black' : 'White'}
                                      </span>
                                      {variations && (
                                        <span
                                          className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border whitespace-nowrap ${
                                            allVarsDone
                                              ? 'bg-[#2E7D73]/28 text-[#B4F5E9] border-[#4AB3A6]/60'
                                              : 'bg-[#E09B4A]/20 text-[#FCE6C4] border-[#E09B4A]/55'
                                          }`}>
                                          {allVarsDone
                                            ? `${doneVarCount}/${variations.length} ✓`
                                            : doneVarCount === 0 &&
                                                variations.length > 2
                                              ? `${variations.length} Variations`
                                              : `${doneVarCount}/${variations.length} Vars`}
                                        </span>
                                      )}
                                    </div>
                                    <StarRow rating={stars} size={13} />
                                  </div>

                                  <div className="font-bold text-sm text-[#F5F2EB] leading-snug">
                                    {lvl.title}
                                  </div>

                                  <p className="text-[11px] text-[#A8B8C0] leading-snug line-clamp-2">
                                    {ideaText}
                                  </p>

                                  {variations && (
                                    <div className="grid grid-cols-2 gap-1 pt-0.5">
                                      {variations.map((v, vIdx) => {
                                        const vDone = completedVarIds.includes(
                                          v.id,
                                        );
                                        const spanLastOdd =
                                          variations.length % 2 === 1 &&
                                          vIdx === variations.length - 1;
                                        return (
                                          <button
                                            key={v.id}
                                            type="button"
                                            title={v.subtitle ?? v.label}
                                            onClick={() =>
                                              onSelectLevel(
                                                lvl.levelNumber,
                                                v.id,
                                              )
                                            }
                                            className={`${spanLastOdd ? 'col-span-2 ' : ''}min-h-[30px] px-1.5 py-1 rounded-md border text-[10px] font-bold flex items-center justify-center gap-1 whitespace-nowrap truncate transition-colors active:scale-95 ${
                                              vDone
                                                ? 'bg-[#2E7D73]/24 hover:bg-[#2E7D73]/38 border-[#4AB3A6]/55 text-[#CCF7EF]'
                                                : 'bg-[#141B20] hover:bg-[#27333B] border-white/15 text-[#DCE4E8]'
                                            }`}>
                                            {vDone && (
                                              <span className="text-[#6EE2CF] shrink-0">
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
                                  )}

                                  <div className="text-[10px] font-mono-num text-[#8EA0A8] flex items-center justify-between gap-1">
                                    <span>{lvl.openingStepsLabel ?? `${parVal} moves`}</span>
                                    {bestPts > 0 && (
                                      <span className="text-[#E6B85C]">{bestPts} pts</span>
                                    )}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  title={
                                    lvl.code === '12-2'
                                      ? allVarsDone
                                        ? 'Both mastered — picks 50/50 randomly'
                                        : doneVarCount === 1
                                          ? 'Starts uncompleted variation next'
                                          : 'Starts Full Mate (4... d5)'
                                      : lvl.code === '12-12'
                                        ? allVarsDone
                                          ? 'All 4 mastered — picks randomly (25% each)'
                                          : doneVarCount > 0
                                            ? 'Starts next uncompleted variation'
                                            : 'Starts Solid Setup (4. d3)'
                                        : lvl.code === '12-17'
                                          ? allVarsDone
                                            ? 'All 5 mastered — picks randomly (20% each)'
                                            : doneVarCount > 0
                                              ? 'Starts next uncompleted variation'
                                              : 'Starts 3. Nc3 Main Line'
                                          : undefined
                                  }
                                  onClick={() => onSelectLevel(lvl.levelNumber)}
                                  className={`w-full min-h-[44px] px-3 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition-colors active:scale-95 ${
                                    isCurrent || stars === 0
                                      ? 'bg-[#2E7D73] hover:bg-[#389488] text-white border border-white/15'
                                      : 'bg-[#2C3840] hover:bg-[#374650] text-[#F5F2EB] border border-white/15'
                                  }`}>
                                  <Play size={13} className="fill-current" />
                                  <span>
                                    {isCurrent
                                      ? 'Continue'
                                      : stars > 0
                                        ? stars < 3
                                          ? 'Improve ★'
                                          : 'Replay'
                                        : 'Play'}
                                  </span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    );
                  })}
              </div>
            </div>
          ) : selectedSummary.chapter.id === PRACTICAL_ENDGAMES_CHAPTER_ID ? (
            <div className="flex flex-col gap-3">
              <div
                role="tablist"
                aria-label="Practical Endgames subsections"
                className="w-full flex flex-wrap items-center gap-2 pb-1">
                {(
                  [
                    {id: 'all' as const, label: 'All', count: 21},
                    {id: 'essentials' as const, label: 'Essentials', count: 4},
                    {id: 'pawn' as const, label: 'Pawn', count: 12},
                    {id: 'rook' as const, label: 'Rook', count: 5},
                  ] as const
                ).map((tab) => {
                  const active = endgameGroupFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setEndgameGroupFilter(tab.id);
                      }}
                      className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors active:scale-95 ${
                        active
                          ? 'bg-[#57B894]/25 border-[#57B894]/70 text-[#DDF9EC]'
                          : 'bg-[#1A2227] hover:bg-[#27323A] border-white/12 text-[#B8C6CC]'
                      }`}>
                      <span>{tab.label}</span>
                      <span className="font-mono-num text-[10px] px-1.5 py-0.5 rounded-full bg-black/25">
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="max-h-[min(58dvh,500px)] overflow-y-auto touch-auto pr-1 flex flex-col gap-4">
                {(
                  [
                    {
                      group: 'essentials' as const,
                      title: 'Essentials',
                      subtitle: 'Draws, stalemate & minor pieces',
                      range: '10-1 to 10-4',
                      accent: '#E6B85C',
                    },
                    {
                      group: 'pawn' as const,
                      title: 'Pawn Endgames',
                      subtitle: 'Basic conversion & key squares',
                      range: '10-5 to 10-16',
                      accent: '#57B894',
                    },
                    {
                      group: 'rook' as const,
                      title: 'Rook Endgames',
                      subtitle: 'Core habits',
                      range: '10-17 to 10-21',
                      accent: '#6E9CE8',
                    },
                  ] as const
                )
                  .filter(
                    (g) =>
                      endgameGroupFilter === 'all' ||
                      endgameGroupFilter === g.group,
                  )
                  .map((groupMeta) => {
                    const groupLevels = selectedSummary.subLevels.filter(
                      (l) => (l.endgameGroup ?? 'pawn') === groupMeta.group,
                    );
                    const groupStars = groupLevels.reduce(
                      (acc, l) =>
                        acc + Math.min(3, progress.completed[l.levelNumber]?.stars ?? 0),
                      0,
                    );
                    return (
                      <section
                        key={groupMeta.group}
                        aria-label={groupMeta.title}
                        className="flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2 px-1">
                          <div className="flex items-center gap-2 min-w-0 flex-wrap">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{backgroundColor: groupMeta.accent}}
                            />
                            <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-[#E6ECEF] whitespace-nowrap">
                              {groupMeta.title}
                            </h4>
                            <span className="text-[11px] text-[#9FB2B8] whitespace-nowrap">
                              {groupMeta.subtitle}
                            </span>
                            <span className="text-[10px] font-mono-num text-[#8FA1A9] whitespace-nowrap">
                              {groupMeta.range}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono-num font-semibold text-[#E6B85C] whitespace-nowrap">
                            {groupStars}/{groupLevels.length * 3} ★
                          </span>
                        </div>

                        <div
                          className={`grid gap-2.5 ${
                            groupLevels.length === 4
                              ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                          }`}>
                          {groupLevels.map((lvl) => {
                            const rec = progress.completed[lvl.levelNumber];
                            const stars = rec?.stars ?? 0;
                            const parVal = verifiedPars[lvl.levelNumber] ?? lvl.par;
                            const bestPts = getLevelBestScore(lvl, rec);
                            const isCurrent =
                              isPlaying && currentLevelNumber === lvl.levelNumber;
                            const isBlackSide = lvl.openingSide === 'black';
                            return (
                              <div
                                key={lvl.levelNumber}
                                className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                                  isCurrent
                                    ? 'bg-[#253639] border-[#57B894]'
                                    : stars === 3
                                      ? 'bg-[#262E2B] border-[#E6B85C]/40'
                                      : 'bg-[#1C2429] border-white/10'
                                }`}>
                                <div className="flex flex-col gap-1">
                                  <div className="flex items-center justify-between gap-1.5">
                                    <div className="flex items-center gap-1 flex-wrap min-w-0">
                                      <span className="font-mono-num text-xs font-bold text-[#6BD1C3]">
                                        {lvl.code}
                                      </span>
                                      <span
                                        className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                                          isBlackSide
                                            ? 'bg-[#141A1F] text-[#DCE8F4] border-[#8CB4DC]/50'
                                            : 'bg-[#F2EDE2]/15 text-[#FAF2DF] border-[#E6C78B]/55'
                                        }`}>
                                        {isBlackSide ? 'Black' : 'White'}
                                      </span>
                                      {lvl.endgameTier && (
                                        <span
                                          className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap ${
                                            lvl.endgameTier === 'Foundations'
                                              ? 'bg-[#20362F]/80 text-[#9CE3C8] border-[#57B894]/35'
                                              : 'bg-[#252E38] text-[#B8C6D4] border-white/15'
                                          }`}>
                                          {lvl.endgameTier}
                                        </span>
                                      )}
                                    </div>
                                    <StarRow rating={stars} size={13} />
                                  </div>
                                  <div className="font-bold text-sm text-[#F5F2EB] leading-snug">
                                    {lvl.title}
                                  </div>
                                  {lvl.openingCategory && (
                                    <span className="self-start text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border bg-[#57B894]/18 text-[#A9F0D4] border-[#57B894]/45">
                                      {lvl.openingCategory}
                                    </span>
                                  )}
                                  <div className="text-[11px] font-mono-num text-[#97A8B0] flex items-center justify-between gap-1">
                                    <span>
                                      {lvl.openingStepsLabel ?? `${parVal} steps`}
                                    </span>
                                    {bestPts > 0 && (
                                      <span className="text-[#E6B85C]">{bestPts} pts</span>
                                    )}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => onSelectLevel(lvl.levelNumber)}
                                  className={`w-full min-h-[44px] px-3 py-2 rounded-lg font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors active:scale-95 ${
                                    isCurrent || stars === 0
                                      ? 'bg-[#2E7D73] hover:bg-[#389488] text-white border border-white/15'
                                      : 'bg-[#2C3840] hover:bg-[#374650] text-[#F5F2EB] border border-white/15'
                                  }`}>
                                  <Play size={13} className="fill-current" />
                                  <span>
                                    {isCurrent
                                      ? 'Continue'
                                      : stars > 0
                                        ? stars < 3
                                          ? 'Improve ★'
                                          : 'Replay'
                                        : 'Play'}
                                  </span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </section>
                    );
                  })}
              </div>
            </div>
          ) : (
          /* Sub-Level Cards (Chapters 1–9, 11 preserved untouched) */
          <div
            className={`grid gap-2.5 ${
              selectedSummary.subLevels.length > 6
                ? 'max-h-[min(56dvh,460px)] overflow-y-auto touch-auto pr-1 '
                : ''
            }${
              selectedSummary.subLevels.length >= 9
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5'
                : selectedSummary.subLevels.length === 4 ||
                    selectedSummary.subLevels.length === 8
                  ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                  : selectedSummary.subLevels.length >= 5
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                    : 'grid-cols-1 sm:grid-cols-3'
            }`}>
            {selectedSummary.subLevels.map((lvl) => {
              const rec = progress.completed[lvl.levelNumber];
              const stars = rec?.stars ?? 0;
              const parVal = verifiedPars[lvl.levelNumber] ?? lvl.par;
              const bestPts = getLevelBestScore(lvl, rec);
              const isCurrent =
                isPlaying && currentLevelNumber === lvl.levelNumber;
              const isOpening = lvl.mode === 'OPENING';

              return (
                <div
                  key={lvl.levelNumber}
                  className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                    isCurrent
                      ? 'bg-[#253639] border-[#4AB3A6]'
                      : stars === 3
                        ? 'bg-[#262E2B] border-[#E6B85C]/40'
                        : 'bg-[#1C2429] border-white/10'
                  }`}>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono-num text-xs font-bold text-[#6BD1C3]">
                          Stage {lvl.code}
                        </span>
                        {(lvl.chapterId === BASIC_TACTICS_CHAPTER_ID ||
                          lvl.chapterId === PRACTICAL_ENDGAMES_CHAPTER_ID ||
                          lvl.chapterId === CLUB_READINESS_CHAPTER_ID) && (
                          <span
                            className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                              lvl.openingSide === 'black'
                                ? 'bg-[#141A1F] text-[#DCE8F4] border-[#8CB4DC]/50'
                                : 'bg-[#F2EDE2]/15 text-[#FAF2DF] border-[#E6C78B]/55'
                            }`}>
                            {lvl.openingSide === 'black' ? 'Black' : 'White'}
                          </span>
                        )}
                        {!lvl.isExamLesson && lvl.openingCategory && (
                          <span
                            className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                              lvl.openingCategory === 'Hypermodern' ||
                              lvl.openingCategory === 'Capstone'
                                ? 'bg-[#D8A23A]/18 text-[#F2CB78] border-[#D8A23A]/45'
                                : lvl.openingCategory === 'Complex Tactic'
                                  ? 'bg-[#D96B52]/20 text-[#F7B7AB] border-[#D96B52]/50'
                                  : lvl.openingCategory === 'Positional'
                                    ? 'bg-[#A987E0]/22 text-[#DFCFFA] border-[#A987E0]/55'
                                    : lvl.chapterId ===
                                        PRACTICAL_ENDGAMES_CHAPTER_ID
                                      ? 'bg-[#57B894]/20 text-[#A9F0D4] border-[#57B894]/50'
                                      : lvl.chapterId ===
                                          BASIC_TACTICS_CHAPTER_ID
                                        ? 'bg-[#6E9CE8]/20 text-[#B7D1FA] border-[#6E9CE8]/50'
                                        : lvl.openingCategory === 'Castling' ||
                                            lvl.chapterId ===
                                              CHECKMATE_PATTERNS_CHAPTER_ID
                                          ? 'bg-[#D96B52]/20 text-[#F7B7AB] border-[#D96B52]/50'
                                          : 'bg-[#4AB3A6]/16 text-[#8CE0D4] border-[#4AB3A6]/40'
                            }`}>
                            {lvl.openingCategory}
                          </span>
                        )}
                      </div>
                      <StarRow rating={stars} size={13} />
                    </div>
                    <div className="font-bold text-sm text-[#F5F2EB] leading-snug">
                      {lvl.title}
                    </div>
                    {lvl.isExamLesson && stars > 0 && lvl.revealTag && (
                      <div className="text-[10.5px] text-[#DCE6D0] bg-[#1A2D28]/80 border border-[#4AB3A6]/35 rounded-md px-2 py-1 leading-snug">
                        {lvl.revealTag}
                      </div>
                    )}
                    <div className="text-[11px] font-mono-num text-[#97A8B0] flex items-center justify-between gap-1">
                      <span>
                        {lvl.isExamLesson
                          ? `${lvl.openingStepsLabel ?? `${parVal} moves`}`
                          : isOpening
                            ? `${lvl.openingStepsLabel ?? `${parVal} steps`} • ${lvl.openingSide === 'black' ? 'Black' : 'White'}`
                            : `Par ${parVal}${rec ? ` • Best ${rec.bestMoves}` : ''}`}
                      </span>
                      {bestPts > 0 && (
                        <span className="text-[#E6B85C]">{bestPts} pts</span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectLevel(lvl.levelNumber)}
                    className={`w-full min-h-[44px] px-3 py-2 rounded-lg font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors active:scale-95 ${
                      isCurrent
                        ? 'bg-[#2E7D73] hover:bg-[#389488] text-white border border-white/15'
                        : stars > 0
                          ? 'bg-[#2C3840] hover:bg-[#374650] text-[#F5F2EB] border border-white/15'
                          : 'bg-[#2E7D73] hover:bg-[#389488] text-white border border-white/15'
                    }`}>
                    <Play size={13} className="fill-current" />
                    <span>
                      {isCurrent
                        ? 'Continue'
                        : stars > 0
                          ? stars < 3
                            ? 'Improve ★'
                            : 'Replay'
                          : 'Play'}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>
          )}
        </div>
        )}
      </div>

      {/* ================================================================== */}
      {/* MOBILE SUB-LEVEL BOTTOM SHEET (< 768px — tap any unlocked chapter) */}
      {/* ================================================================== */}
      {isMobileMap && isMobileSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            selectedSummary.chapter.id === OPENING_REPERTOIRE_CHAPTER_ID
              ? 'Opening Repertoire drills'
              : selectedSummary.chapter.id === ADVANCED_ENDGAMES_CHAPTER_ID
                ? 'Advanced Endgames drills'
                : `Chapter ${selectedDisplayChapterNum}: ${selectedSummary.chapter.name} sub-levels`
          }
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              gameAudio.playCrispClick();
              setIsMobileSheetOpen(false);
            }
          }}
          className="fixed inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-[2px]">
          <div
            className="w-full max-w-xl mx-auto max-h-[82dvh] rounded-t-3xl bg-[#20292F] border-t border-x border-[#C9C4B6]/30 shadow-2xl flex flex-col overflow-hidden"
            style={{
              paddingBottom: 'calc(14px + env(safe-area-inset-bottom, 0px))',
            }}>
            {/* Grab Handle */}
            <div className="w-full flex justify-center pt-2.5 pb-1 shrink-0">
              <div className="w-10 h-1 rounded-full bg-white/20" />
            </div>

            {/* Bottom Sheet Header */}
            <div className="flex items-center justify-between gap-2.5 px-4 pb-3 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                {selectedSummary.chapter.id === OPENING_PRINCIPLES_CHAPTER_ID ? (
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border bg-[#343025] border-[#E6B85C]/50 text-[#E6B85C]">
                    <OpeningBookSvg size={22} />
                  </div>
                ) : selectedSummary.chapter.id ===
                  CHECKMATE_PATTERNS_CHAPTER_ID ? (
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border bg-[#362624] border-[#E27B63]/55 text-[#F4A08A]">
                    <CheckmateCrownSvg size={23} />
                  </div>
                ) : selectedSummary.chapter.id === BASIC_TACTICS_CHAPTER_ID ? (
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border bg-[#243043] border-[#6E9CE8]/55 text-[#9BC0FA]">
                    <TacticsEmblemSvg size={22} />
                  </div>
                ) : selectedSummary.chapter.id ===
                  PRACTICAL_ENDGAMES_CHAPTER_ID ? (
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border bg-[#20362F] border-[#57B894]/55 text-[#8CE8C3]">
                    <EndgameEmblemSvg size={22} />
                  </div>
                ) : selectedSummary.chapter.id === MIDDLEGAME_CHAPTER_ID ? (
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border bg-[#302446] border-[#A987E0]/60 text-[#DFCFFA]">
                    <MiddlegameEmblemSvg size={22} />
                  </div>
                ) : selectedSummary.chapter.id ===
                  OPENING_REPERTOIRE_CHAPTER_ID ? (
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border bg-[#3A2E20] border-[#E09B4A]/60 text-[#F7CF9A]">
                    <RepertoireEmblemSvg size={22} />
                  </div>
                ) : selectedSummary.chapter.id === CLUB_READINESS_CHAPTER_ID ? (
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border bg-[#38301E] border-[#E6B85C]/65 text-[#F6D585]">
                    <ClubReadinessEmblemSvg size={22} />
                  </div>
                ) : selectedSummary.chapter.id ===
                  ADVANCED_ENDGAMES_CHAPTER_ID ? (
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border bg-[#20362F] border-[#57B894]/60 text-[#8CE8C3]">
                    <BonusModeEmblem modeId="advanced_endgames" size={22} />
                  </div>
                ) : (
                  <PieceBadge
                    piece={selectedSummary.chapter.piece}
                    pieceSet={pieceSet}
                    locked={false}
                    accent={selectedSummary.chapter.accent}
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-editorial text-base font-bold text-[#F5F2EB] leading-tight truncate">
                      {selectedSummary.chapter.id === OPENING_REPERTOIRE_CHAPTER_ID
                        ? 'Opening Repertoire'
                        : selectedSummary.chapter.id === ADVANCED_ENDGAMES_CHAPTER_ID
                          ? 'Advanced Endgames'
                          : `Ch. ${selectedDisplayChapterNum}: ${selectedSummary.chapter.name}`}
                    </h3>
                    <StarRow rating={selectedSummary.chapterStars} size={13} />
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-mono-num text-[#9FB0B8] mt-0.5">
                    <span className="text-[#E6B85C]">
                      {selectedSummary.subStarsEarned}/
                      {selectedSummary.subStarsMax} ★
                    </span>
                    <span>•</span>
                    <span className="text-[#6BD1C3]">
                      {selectedSummary.chapterScore.toLocaleString()} pts
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setIsMobileSheetOpen(false);
                }}
                aria-label="Close chapter drawer"
                className="min-w-[44px] min-h-[44px] rounded-xl bg-[#2B363E] hover:bg-[#35434D] border border-white/15 flex items-center justify-center text-[#F5F2EB] shrink-0 active:scale-95 transition-all">
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Sub-Level Rows (>= 56px tall tap-friendly rows, immediate launch) */}
            <div className="flex-1 min-h-0 overflow-y-auto touch-auto px-3.5 pt-3 pb-3 flex flex-col gap-2">
              {selectedSummary.allCleared &&
                !selectedSummary.unlocksNext &&
                Boolean(nextChapterAfterSelected) && (
                  <div className="rounded-xl bg-[#2B2720] border border-[#E6B85C]/45 px-3 py-2 text-xs text-[#F4DFBE] flex items-center gap-2">
                    <Trophy size={14} className="text-[#E6B85C] shrink-0" />
                    <span>
                      Earn{' '}
                      <strong>
                        {selectedSummary.starsNeededForTwoStar} more ★
                      </strong>{' '}
                      to reach a <strong>2★ rating</strong> and unlock{' '}
                      <strong>
                        {nextChapterAfterSelected!.chapter.name}
                      </strong>
                      .
                    </span>
                  </div>
                )}

              {selectedSummary.chapter.id === ADVANCED_ENDGAMES_CHAPTER_ID ? (
                <div className="flex flex-col gap-3">
                  <div
                    role="tablist"
                    aria-label="Advanced Endgames wings"
                    className="w-full overflow-x-auto touch-auto flex items-center gap-1.5 pb-1">
                    {(
                      [
                        {id: 'all' as const, label: 'All Wings'},
                        {id: 1 as const, label: 'Wing 1 · Rook (2)'},
                        {id: 2 as const, label: 'Wing 2 · Technique'},
                        {id: 3 as const, label: 'Wing 3 · Fortresses'},
                      ] as const
                    ).map((tab) => {
                      const active = aeWingFilter === tab.id;
                      return (
                        <button
                          key={String(tab.id)}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setAeWingFilter(tab.id);
                          }}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-colors active:scale-95 ${
                            active
                              ? 'bg-[#57B894]/25 border-[#57B894]/70 text-[#DDF9EC]'
                              : 'bg-[#1A2227] border-white/12 text-[#B8C6CC]'
                          }`}>
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  {(aeWingFilter === 'all' || aeWingFilter === 1) && (
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2 h-2 rounded-full shrink-0 bg-[#57B894]" />
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#DCE4E8] truncate">
                            Wing 1 · Theoretical Rook Endgames
                          </span>
                        </div>
                        <span className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#20362F] border border-[#57B894]/55 text-[#A8F0D2] whitespace-nowrap">
                          PLAYABLE · 2 Drills
                        </span>
                      </div>

                      {aeSummary.subLevels.map((lvl) => {
                        const rec = progress.completed[lvl.levelNumber];
                        const stars = rec?.stars ?? 0;
                        const parVal = verifiedPars[lvl.levelNumber] ?? lvl.par;
                        const bestPts = getLevelBestScore(lvl, rec);
                        const isCurrent =
                          isPlaying && currentLevelNumber === lvl.levelNumber;
                        const isBlackSide = lvl.openingSide === 'black';
                        const ideaText = lvl.coreIdea ?? lvl.ruleTip;
                        return (
                          <button
                            key={lvl.levelNumber}
                            type="button"
                            onClick={() => {
                              setIsMobileSheetOpen(false);
                              onSelectLevel(lvl.levelNumber);
                            }}
                            className={`w-full min-h-[72px] rounded-2xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-3 active:scale-[0.98] transition-all ${
                              isCurrent
                                ? 'bg-[#253639] border-[#57B894]'
                                : stars === 3
                                  ? 'bg-[#262E2B] border-[#E6B85C]/40'
                                  : 'bg-[#1A2227] border-white/12 hover:border-[#57B894]/50'
                            }`}>
                            <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-mono-num text-xs font-bold text-[#6BD1C3]">
                                  {lvl.code}
                                </span>
                                <span
                                  className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                                    isBlackSide
                                      ? 'bg-[#141A1F] text-[#DCE8F4] border-[#8CB4DC]/50'
                                      : 'bg-[#F2EDE2]/15 text-[#FAF2DF] border-[#E6C78B]/55'
                                  }`}>
                                  {isBlackSide ? 'Black' : 'White'}
                                </span>
                                <StarRow rating={stars} size={12} />
                              </div>
                              <div className="font-bold text-sm text-[#F5F2EB] leading-snug truncate">
                                {lvl.title}
                              </div>
                              <div className="text-[11px] text-[#A8B8C0] leading-snug line-clamp-2">
                                {ideaText}
                              </div>
                              <div className="text-[10px] font-mono-num text-[#8FA0A8] flex items-center gap-2">
                                <span>{lvl.openingStepsLabel ?? `${parVal} moves`}</span>
                                {bestPts > 0 && (
                                  <span className="text-[#E6B85C]">{bestPts} pts</span>
                                )}
                              </div>
                            </div>
                            <div
                              className={`shrink-0 min-h-[44px] px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1 border ${
                                isCurrent || stars === 0
                                  ? 'bg-[#2E7D73] text-white border-white/15'
                                  : 'bg-[#2C3840] text-[#F5F2EB] border-white/15'
                              }`}>
                              <Play size={12} className="fill-current" />
                              <span>
                                {isCurrent ? 'Resume' : stars > 0 ? 'Replay' : 'Play'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {aeBonusMeta?.roadmapSections
                    ?.filter((sec) => !sec.isLive)
                    .filter(
                      (sec) =>
                        aeWingFilter === 'all' || aeWingFilter === sec.wingNum,
                    )
                    .map((sec) => (
                      <div key={sec.title} className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2 px-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2 h-2 rounded-full shrink-0 bg-[#5C6D75]" />
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#B8C6CC]">
                              {sec.title}
                            </span>
                          </div>
                          <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/6 border border-white/12 text-[#9FB0B8] whitespace-nowrap">
                            Coming Soon
                          </span>
                        </div>
                        {sec.topics.map((topic) => (
                          <div
                            key={topic.title}
                            className="rounded-xl border border-white/10 bg-[#171E24] px-3 py-2 flex flex-col gap-0.5 opacity-80">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-xs text-[#DCE4E8]">
                                {topic.title}
                              </span>
                              <LockSvg size={11} className="text-[#7E9098] shrink-0" />
                            </div>
                            <p className="text-[11px] text-[#94A5AD] leading-snug">
                              {topic.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    ))}
                </div>
              ) : selectedSummary.chapter.id === OPENING_REPERTOIRE_CHAPTER_ID ? (
                <div className="flex flex-col gap-3">
                  <div
                    role="tablist"
                    aria-label="Opening Repertoire wings"
                    className="w-full overflow-x-auto touch-auto flex items-center gap-1.5 pb-1">
                    {(
                      [
                        {id: 'all' as const, label: 'All (20)'},
                        {id: 1 as const, label: 'Wing 1 · Traps (4)'},
                        {id: 2 as const, label: 'Wing 2 · White (8)'},
                        {id: 3 as const, label: 'Wing 3 · Black (8)'},
                      ] as const
                    ).map((tab) => {
                      const active = repertoireWingFilter === tab.id;
                      return (
                        <button
                          key={String(tab.id)}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setRepertoireWingFilter(tab.id);
                          }}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-colors active:scale-95 ${
                            active
                              ? tab.id === 1
                                ? 'bg-[#D96B52]/25 border-[#E57F6C]/70 text-[#FFE2DC]'
                                : tab.id === 3
                                  ? 'bg-[#5B86AE]/25 border-[#8CB4DC]/70 text-[#E4F0FC]'
                                  : 'bg-[#E09B4A]/25 border-[#E09B4A]/75 text-[#FCE6C4]'
                              : 'bg-[#1A2227] border-white/12 text-[#B8C6CC]'
                          }`}>
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  {(
                    [
                      {
                        wing: 1 as const,
                        title: 'Wing 1 · Beginner Traps & Attacks',
                        accent: '#E57F6C',
                      },
                      {
                        wing: 2 as const,
                        title: 'Wing 2 · White Repertoire',
                        accent: '#E09B4A',
                      },
                      {
                        wing: 3 as const,
                        title: 'Wing 3 · Black Repertoire',
                        accent: '#8CB4DC',
                      },
                    ] as const
                  )
                    .filter(
                      (w) =>
                        repertoireWingFilter === 'all' ||
                        repertoireWingFilter === w.wing,
                    )
                    .map((wingMeta) => {
                      const wingLevels = selectedSummary.subLevels.filter(
                        (l) => l.repertoireWing === wingMeta.wing,
                      );
                      return (
                        <div key={wingMeta.wing} className="flex flex-col gap-2">
                          <div className="flex items-center gap-2 px-1">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{backgroundColor: wingMeta.accent}}
                            />
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#DCE4E8]">
                              {wingMeta.title}
                            </span>
                          </div>
                          {wingLevels.map((lvl) => {
                            const rec = progress.completed[lvl.levelNumber];
                            const stars = rec?.stars ?? 0;
                            const parVal = verifiedPars[lvl.levelNumber] ?? lvl.par;
                            const bestPts = getLevelBestScore(lvl, rec);
                            const isCurrent =
                              isPlaying && currentLevelNumber === lvl.levelNumber;
                            const isBlackSide = lvl.openingSide === 'black';
                            const ideaText = lvl.coreIdea ?? lvl.ruleTip;
                            const lessonSpec = lvl.openingLessonId
                              ? getOpeningLesson(lvl.openingLessonId)
                              : null;
                            const variations =
                              lessonSpec?.variations &&
                              lessonSpec.variations.length > 1
                                ? lessonSpec.variations
                                : null;
                            const completedVarIds = variations
                              ? getCompletedVariations(progress, lessonSpec!.id)
                              : [];
                            const doneVarCount = variations
                              ? variations.filter((v) =>
                                  completedVarIds.includes(v.id),
                                ).length
                              : 0;
                            const allVarsDone =
                              variations !== null &&
                              doneVarCount >= variations.length;

                            if (variations) {
                              return (
                                <div
                                  key={lvl.levelNumber}
                                  className={`w-full rounded-2xl border px-3 py-2.5 flex flex-col gap-2 transition-all ${
                                    isCurrent
                                      ? 'bg-[#253639] border-[#4AB3A6]'
                                      : stars === 3
                                        ? 'bg-[#262E2B] border-[#E6B85C]/40'
                                        : 'bg-[#1A2227] border-white/12'
                                  }`}>
                                  <div className="flex items-center justify-between gap-2.5 min-w-0">
                                    <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className="font-mono-num text-xs font-bold text-[#6BD1C3]">
                                          {lvl.code}
                                        </span>
                                        <span
                                          className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                                            isBlackSide
                                              ? 'bg-[#141A1F] text-[#DCE8F4] border-[#8CB4DC]/50'
                                              : 'bg-[#F2EDE2]/15 text-[#FAF2DF] border-[#E6C78B]/55'
                                          }`}>
                                          {isBlackSide ? 'Black' : 'White'}
                                        </span>
                                        <span
                                          className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border whitespace-nowrap ${
                                            allVarsDone
                                              ? 'bg-[#2E7D73]/28 text-[#B4F5E9] border-[#4AB3A6]/60'
                                              : 'bg-[#E09B4A]/20 text-[#FCE6C4] border-[#E09B4A]/55'
                                          }`}>
                                          {allVarsDone
                                            ? `${doneVarCount}/${variations.length} ✓`
                                            : doneVarCount === 0 &&
                                                variations.length > 2
                                              ? `${variations.length} Variations`
                                              : `${doneVarCount}/${variations.length} Vars`}
                                        </span>
                                        <StarRow rating={stars} size={12} />
                                      </div>
                                      <div className="font-bold text-sm text-[#F5F2EB] leading-snug truncate">
                                        {lvl.title}
                                      </div>
                                      <div className="text-[11px] text-[#A8B8C0] leading-snug line-clamp-2">
                                        {ideaText}
                                      </div>
                                      <div className="text-[10px] font-mono-num text-[#8FA0A8] flex items-center gap-2">
                                        <span>{lvl.openingStepsLabel ?? `${parVal} moves`}</span>
                                        {bestPts > 0 && (
                                          <span className="text-[#E6B85C]">{bestPts} pts</span>
                                        )}
                                      </div>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setIsMobileSheetOpen(false);
                                        onSelectLevel(lvl.levelNumber);
                                      }}
                                      className={`shrink-0 min-h-[44px] px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1 border active:scale-95 transition-all ${
                                        isCurrent || stars === 0
                                          ? 'bg-[#2E7D73] text-white border-white/15'
                                          : 'bg-[#2C3840] text-[#F5F2EB] border-white/15'
                                      }`}>
                                      <Play size={12} className="fill-current" />
                                      <span>
                                        {isCurrent ? 'Resume' : stars > 0 ? 'Replay' : 'Play'}
                                      </span>
                                    </button>
                                  </div>

                                  <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/10">
                                    {variations.map((v, vIdx) => {
                                      const vDone = completedVarIds.includes(v.id);
                                      const spanLastOdd =
                                        variations.length % 2 === 1 &&
                                        vIdx === variations.length - 1;
                                      return (
                                        <button
                                          key={v.id}
                                          type="button"
                                          onClick={() => {
                                            setIsMobileSheetOpen(false);
                                            onSelectLevel(lvl.levelNumber, v.id);
                                          }}
                                          className={`${spanLastOdd ? 'col-span-2 ' : ''}min-h-[38px] px-2 py-1.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 whitespace-nowrap truncate active:scale-[0.98] transition-all ${
                                            vDone
                                              ? 'bg-[#2E7D73]/25 border-[#4AB3A6]/55 text-[#CCF7EF]'
                                              : 'bg-[#141B20] border-white/15 text-[#DCE4E8]'
                                          }`}>
                                          {vDone && (
                                            <span className="text-[#6EE2CF] shrink-0">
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
                                </div>
                              );
                            }

                            return (
                              <button
                                key={lvl.levelNumber}
                                type="button"
                                onClick={() => {
                                  setIsMobileSheetOpen(false);
                                  onSelectLevel(lvl.levelNumber);
                                }}
                                className={`w-full min-h-[72px] rounded-2xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-3 active:scale-[0.98] transition-all ${
                                  isCurrent
                                    ? 'bg-[#253639] border-[#4AB3A6]'
                                    : stars === 3
                                      ? 'bg-[#262E2B] border-[#E6B85C]/40'
                                      : 'bg-[#1A2227] border-white/12 hover:border-[#4AB3A6]/50'
                                }`}>
                                <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="font-mono-num text-xs font-bold text-[#6BD1C3]">
                                      {lvl.code}
                                    </span>
                                    <span
                                      className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                                        isBlackSide
                                          ? 'bg-[#141A1F] text-[#DCE8F4] border-[#8CB4DC]/50'
                                          : 'bg-[#F2EDE2]/15 text-[#FAF2DF] border-[#E6C78B]/55'
                                      }`}>
                                      {isBlackSide ? 'Black' : 'White'}
                                    </span>
                                    <StarRow rating={stars} size={12} />
                                  </div>
                                  <div className="font-bold text-sm text-[#F5F2EB] leading-snug truncate">
                                    {lvl.title}
                                  </div>
                                  <div className="text-[11px] text-[#A8B8C0] leading-snug line-clamp-2">
                                    {ideaText}
                                  </div>
                                  <div className="text-[10px] font-mono-num text-[#8FA0A8] flex items-center gap-2">
                                    <span>{lvl.openingStepsLabel ?? `${parVal} moves`}</span>
                                    {bestPts > 0 && (
                                      <span className="text-[#E6B85C]">{bestPts} pts</span>
                                    )}
                                  </div>
                                </div>

                                <div
                                  className={`shrink-0 min-h-[44px] px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1 border ${
                                    isCurrent || stars === 0
                                      ? 'bg-[#2E7D73] text-white border-white/15'
                                      : 'bg-[#2C3840] text-[#F5F2EB] border-white/15'
                                  }`}>
                                  <Play size={12} className="fill-current" />
                                  <span>
                                    {isCurrent ? 'Resume' : stars > 0 ? 'Replay' : 'Play'}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                </div>
              ) : selectedSummary.chapter.id === PRACTICAL_ENDGAMES_CHAPTER_ID ? (
                <div className="flex flex-col gap-3">
                  <div
                    role="tablist"
                    aria-label="Practical Endgames subsections"
                    className="w-full flex flex-wrap items-center gap-1.5 pb-1">
                    {(
                      [
                        {id: 'all' as const, label: 'All (21)'},
                        {id: 'essentials' as const, label: 'Essentials (4)'},
                        {id: 'pawn' as const, label: 'Pawn (12)'},
                        {id: 'rook' as const, label: 'Rook (5)'},
                      ] as const
                    ).map((tab) => {
                      const active = endgameGroupFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setEndgameGroupFilter(tab.id);
                          }}
                          className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-colors active:scale-95 ${
                            active
                              ? 'bg-[#57B894]/25 border-[#57B894]/70 text-[#DDF9EC]'
                              : 'bg-[#1A2227] border-white/12 text-[#B8C6CC]'
                          }`}>
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  {(
                    [
                      {
                        group: 'essentials' as const,
                        title: 'Essentials',
                        subtitle: 'Draws & minor pieces',
                        accent: '#E6B85C',
                      },
                      {
                        group: 'pawn' as const,
                        title: 'Pawn Endgames',
                        subtitle: 'Conversion & key squares',
                        accent: '#57B894',
                      },
                      {
                        group: 'rook' as const,
                        title: 'Rook Endgames',
                        subtitle: 'Core habits',
                        accent: '#6E9CE8',
                      },
                    ] as const
                  )
                    .filter(
                      (g) =>
                        endgameGroupFilter === 'all' ||
                        endgameGroupFilter === g.group,
                    )
                    .map((groupMeta) => {
                      const groupLevels = selectedSummary.subLevels.filter(
                        (l) => (l.endgameGroup ?? 'pawn') === groupMeta.group,
                      );
                      return (
                        <div key={groupMeta.group} className="flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2 px-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{backgroundColor: groupMeta.accent}}
                              />
                              <span className="text-[11px] font-bold uppercase tracking-wider text-[#DCE4E8] truncate">
                                {groupMeta.title}
                              </span>
                              <span className="text-[10.5px] text-[#9FB2B8] whitespace-nowrap truncate">
                                {groupMeta.subtitle}
                              </span>
                            </div>
                          </div>

                          {groupLevels.map((lvl) => {
                            const rec = progress.completed[lvl.levelNumber];
                            const stars = rec?.stars ?? 0;
                            const parVal = verifiedPars[lvl.levelNumber] ?? lvl.par;
                            const bestPts = getLevelBestScore(lvl, rec);
                            const isCurrent =
                              isPlaying && currentLevelNumber === lvl.levelNumber;
                            const isBlackSide = lvl.openingSide === 'black';
                            return (
                              <button
                                key={lvl.levelNumber}
                                type="button"
                                onClick={() => {
                                  setIsMobileSheetOpen(false);
                                  onSelectLevel(lvl.levelNumber);
                                }}
                                className={`w-full min-h-[60px] rounded-2xl border px-3 py-2.5 text-left flex items-center justify-between gap-2.5 active:scale-[0.98] transition-all ${
                                  isCurrent
                                    ? 'bg-[#253639] border-[#57B894]'
                                    : stars === 3
                                      ? 'bg-[#262E2B] border-[#E6B85C]/40'
                                      : 'bg-[#1A2227] border-white/12 hover:border-[#57B894]/50'
                                }`}>
                                <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                                  <div className="flex items-center gap-1 flex-wrap">
                                    <span className="font-mono-num text-xs font-bold text-[#6BD1C3]">
                                      {lvl.code}
                                    </span>
                                    <span
                                      className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                                        isBlackSide
                                          ? 'bg-[#141A1F] text-[#DCE8F4] border-[#8CB4DC]/50'
                                          : 'bg-[#F2EDE2]/15 text-[#FAF2DF] border-[#E6C78B]/55'
                                      }`}>
                                      {isBlackSide ? 'Black' : 'White'}
                                    </span>
                                    {lvl.endgameTier && (
                                      <span
                                        className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap ${
                                          lvl.endgameTier === 'Foundations'
                                            ? 'bg-[#20362F]/80 text-[#9CE3C8] border-[#57B894]/35'
                                            : 'bg-[#252E38] text-[#B8C6D4] border-white/15'
                                        }`}>
                                        {lvl.endgameTier}
                                      </span>
                                    )}
                                    <StarRow rating={stars} size={12} />
                                  </div>
                                  <div className="font-bold text-sm text-[#F5F2EB] leading-snug truncate">
                                    {lvl.title}
                                  </div>
                                  <div className="text-[11px] font-mono-num text-[#97A8B0] flex items-center gap-2">
                                    <span>
                                      {lvl.openingStepsLabel ?? `${parVal} steps`} •{' '}
                                      {isBlackSide ? 'Black' : 'White'}
                                    </span>
                                    {bestPts > 0 && (
                                      <span className="text-[#E6B85C]">{bestPts} pts</span>
                                    )}
                                  </div>
                                </div>

                                <div
                                  className={`shrink-0 min-h-[44px] px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1 border ${
                                    isCurrent || stars === 0
                                      ? 'bg-[#2E7D73] text-white border-white/15'
                                      : 'bg-[#2C3840] text-[#F5F2EB] border-white/15'
                                  }`}>
                                  <Play size={12} className="fill-current" />
                                  <span>
                                    {isCurrent ? 'Resume' : stars > 0 ? 'Replay' : 'Play'}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                </div>
              ) : (
              selectedSummary.subLevels.map((lvl) => {
                const rec = progress.completed[lvl.levelNumber];
                const stars = rec?.stars ?? 0;
                const parVal = verifiedPars[lvl.levelNumber] ?? lvl.par;
                const bestPts = getLevelBestScore(lvl, rec);
                const isCurrent =
                  isPlaying && currentLevelNumber === lvl.levelNumber;
                const isOpening = lvl.mode === 'OPENING';

                return (
                  <button
                    key={lvl.levelNumber}
                    type="button"
                    onClick={() => {
                      setIsMobileSheetOpen(false);
                      onSelectLevel(lvl.levelNumber);
                    }}
                    className={`w-full min-h-[60px] rounded-2xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-3 active:scale-[0.98] transition-all ${
                      isCurrent
                        ? 'bg-[#253639] border-[#4AB3A6]'
                        : stars === 3
                          ? 'bg-[#262E2B] border-[#E6B85C]/40'
                          : 'bg-[#1A2227] border-white/12 hover:border-[#4AB3A6]/50'
                    }`}>
                    <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono-num text-xs font-bold text-[#6BD1C3]">
                          {lvl.code}
                        </span>
                        {(lvl.chapterId === BASIC_TACTICS_CHAPTER_ID ||
                          lvl.chapterId === PRACTICAL_ENDGAMES_CHAPTER_ID ||
                          lvl.chapterId === CLUB_READINESS_CHAPTER_ID) && (
                          <span
                            className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                              lvl.openingSide === 'black'
                                ? 'bg-[#141A1F] text-[#DCE8F4] border-[#8CB4DC]/50'
                                : 'bg-[#F2EDE2]/15 text-[#FAF2DF] border-[#E6C78B]/55'
                            }`}>
                            {lvl.openingSide === 'black' ? 'Black' : 'White'}
                          </span>
                        )}
                        {!lvl.isExamLesson && lvl.openingCategory && (
                          <span
                            className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                              lvl.openingCategory === 'Hypermodern' ||
                              lvl.openingCategory === 'Capstone'
                                ? 'bg-[#D8A23A]/18 text-[#F2CB78] border-[#D8A23A]/45'
                                : lvl.openingCategory === 'Complex Tactic'
                                  ? 'bg-[#D96B52]/20 text-[#F7B7AB] border-[#D96B52]/50'
                                  : lvl.openingCategory === 'Positional'
                                    ? 'bg-[#A987E0]/22 text-[#DFCFFA] border-[#A987E0]/55'
                                    : lvl.chapterId ===
                                        PRACTICAL_ENDGAMES_CHAPTER_ID
                                      ? 'bg-[#57B894]/20 text-[#A9F0D4] border-[#57B894]/50'
                                      : lvl.chapterId ===
                                          BASIC_TACTICS_CHAPTER_ID
                                        ? 'bg-[#6E9CE8]/20 text-[#B7D1FA] border-[#6E9CE8]/50'
                                        : lvl.openingCategory === 'Castling' ||
                                            lvl.chapterId ===
                                              CHECKMATE_PATTERNS_CHAPTER_ID
                                          ? 'bg-[#D96B52]/20 text-[#F7B7AB] border-[#D96B52]/50'
                                          : 'bg-[#4AB3A6]/16 text-[#8CE0D4] border-[#4AB3A6]/40'
                            }`}>
                            {lvl.openingCategory}
                          </span>
                        )}
                        <StarRow rating={stars} size={12} />
                      </div>
                      <div className="font-bold text-sm text-[#F5F2EB] leading-snug truncate">
                        {lvl.title}
                      </div>
                      {lvl.isExamLesson && stars > 0 && lvl.revealTag && (
                        <div className="text-[10.5px] text-[#DCE6D0] bg-[#1A2D28]/80 border border-[#4AB3A6]/35 rounded-md px-2 py-0.5 leading-snug mt-0.5">
                          {lvl.revealTag}
                        </div>
                      )}
                      <div className="text-[11px] font-mono-num text-[#97A8B0] flex items-center gap-2">
                        <span>
                          {lvl.isExamLesson
                            ? `${lvl.openingStepsLabel ?? `${parVal} moves`}`
                            : isOpening
                              ? `${lvl.openingStepsLabel ?? `${parVal} steps`} • ${lvl.openingSide === 'black' ? 'Black' : 'White'}`
                              : `Par ${parVal}${rec ? ` • Best ${rec.bestMoves}` : ''}`}
                        </span>
                        {bestPts > 0 && (
                          <span className="text-[#E6B85C]">{bestPts} pts</span>
                        )}
                      </div>
                    </div>

                    <div
                      className={`shrink-0 min-h-[40px] px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1 border ${
                        isCurrent || stars === 0
                          ? 'bg-[#2E7D73] text-white border-white/15'
                          : 'bg-[#2C3840] text-[#F5F2EB] border-white/15'
                      }`}>
                      <Play size={12} className="fill-current" />
                      <span>
                        {isCurrent ? 'Resume' : stars > 0 ? 'Replay' : 'Play'}
                      </span>
                    </div>
                  </button>
                );
              })
              )}
            </div>
          </div>
        </div>
      )}
      </div>
    </MenuOverlay>
  );
}
