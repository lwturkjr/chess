import {
  ArrowLeft,
  Menu,
  Play,
  RotateCw,
  Settings,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {ChessPieceIcon, StyleTriggerIcon} from './AppearanceModal';
import {
  BoardRenderContext,
  DragVisualState,
  getBoardMetrics,
  MOBILE_BOARD_CANVAS_SIZE,
  OpeningPieceAnim,
  OpeningSnapBackAnim,
  ParticleVfx,
  renderBoardScene,
  RippleVfx,
  tileCenter,
} from './boardRenderer';
import {
  evaluatePosition,
  getBotProfile,
  isDeadDrawLike,
  pickBotMove,
} from './beginnerBot';
import {BotQuipEvent, pickBotQuip} from './botDialogue';
import {lookupOpeningBookMove, OPENING_BOOK_MAX_PLY} from './openingBook';
import {
  evaluateForBlunderNudge,
  isRichardTimeScramble,
  isUnstoppableMateInOneForOpponent,
  pickStrongestMoveAsync,
} from './strongestEngine';
import {
  BotId,
  BotMatchRecord,
  formatBotWdlBadge,
} from './chapterProgression';
import {BookOpenIcon} from './ChessFieldGuideDrawer';
import {LEVELS} from './chessLevels';
import {PieceSetId} from './chessPieceSets';
import {
  applyMove,
  buildBotMatchPgnFilename,
  ChessGameState,
  ChessMove,
  Color,
  computeMaterialBalance,
  computePositionKey,
  createStandardGame,
  detectGameOver,
  findKingCoord,
  GameOverInfo,
  generateBotMatchPgn,
  getLegalMovesForState,
  getPgnResultToken,
  hasSufficientMatingMaterial,
  isColorInCheck,
  isInsufficientMaterial,
  opposite,
  PromoPiece,
} from './chessRules';
import {
  BACKDROP_THEMES,
  BackdropId,
  BOARD_PALETTES,
  BoardPaletteId,
  getConfig,
} from './constants';
import {BLOCKED_STORAGE_NOTICE_TEXT} from './saveManager';
import {
  buildDecodedNotationList,
  DecodedNotationEntry,
  getBotMatchMindsetTip,
  pickFeaturedDecodedMove,
} from './glossary';
import {
  boardToView,
  OpeningBoardState,
  OpeningHintRecommendation,
  OpeningLegalMove,
  OpeningLessonSpec,
  OpeningPiece,
  viewToBoard,
} from './openingEngine';
import {BonusModeEmblem} from './RewardsModal';
import {AssetMap} from './assetOptimizer';
import {SpriteRegistry} from './spriteConfigs';
import {createTouchState, useTouchMode, useTouchReset} from './TouchControls';
import {
  createFixedStepper,
  gameAudio,
  MenuOverlay,
  prepareCanvas,
  usePageVisibility,
} from './utils/helper';

export interface BotMatchViewProps {
  botId: BotId;
  initialPlayerColor: Color;
  botStats: BotMatchRecord;
  pieceSet: PieceSetId;
  boardPalette: BoardPaletteId;
  backdropId: BackdropId;
  assets: AssetMap;
  sprites: SpriteRegistry;
  isAudioMuted: boolean;
  botQuipsEnabled?: boolean;
  onToggleBotQuips?: () => void;
  isBlockingOverlayOpen: boolean;
  onToggleAudio: () => void;
  onOpenStyleSelector: () => void;
  onOpenSettings?: () => void;
  storageAvailable?: boolean;
  storageNoticeDismissed?: boolean;
  onDismissStorageNotice?: () => void;
  onOpenFieldGuide: (tab?: 'glossary' | 'notation') => void;
  onRecordResult: (botId: BotId, outcome: 'win' | 'draw' | 'loss') => void;
  onOpenBotsMenu: () => void;
  onExitToBotsMenu: () => void;
  onBackToMap: () => void;
}

function makeBotDummyLesson(botId: BotId, name: string, ratingLabel: string): OpeningLessonSpec {
  return {
    id: `bot_${botId}`,
    code: 'BOT',
    title: `${name} (${ratingLabel})`,
    category: 'Traditional',
    playerSide: 'white',
    motto: `Full 8×8 chess match against ${name} (${ratingLabel}).`,
    objective: `Checkmate ${name}!`,
    totalSteps: 1,
    checklist: [],
    initialMoves: [],
    evaluateMove: () => ({accepted: true}),
    getHint: () => null,
  };
}

const PROMO_OPTIONS: ReadonlyArray<{
  type: PromoPiece;
  label: string;
  desc: string;
  keyNum: string;
}> = [
  {type: 'queen', label: 'Queen', desc: 'All 8 rays', keyNum: '1'},
  {type: 'rook', label: 'Rook', desc: 'Ranks & files', keyNum: '2'},
  {type: 'bishop', label: 'Bishop', desc: 'Diagonals', keyNum: '3'},
  {type: 'knight', label: 'Knight', desc: 'L-leaps', keyNum: '4'},
];

// --- RICHARD (1950) ONLY: Club-Night Digital Chess Clock (12:00 + 3s Simple Delay) ---
const RICHARD_INITIAL_CLOCK_SEC = 720.0;
const RICHARD_DELAY_SEC = 3.0;
const RICHARD_LOW_CLOCK_SEC = 120.0;
const RICHARD_CRITICAL_CLOCK_SEC = 30.0;
const RICHARD_TENTHS_THRESHOLD_SEC = 20.0;

interface RichardClockSnapshot {
  ply: number;
  playerClock: number;
  botClock: number;
}

function clampClockSec(sec: number): number {
  if (!Number.isFinite(sec)) return RICHARD_INITIAL_CLOCK_SEC;
  return Math.max(0, Math.min(RICHARD_INITIAL_CLOCK_SEC, sec));
}

function formatClockDisplay(seconds: number): string {
  const s = Math.max(0, seconds);
  if (s <= 0) return '0:00';
  if (s < RICHARD_TENTHS_THRESHOLD_SEC) {
    const whole = Math.floor(s);
    const tenths = Math.floor((s - whole) * 10);
    return `0:${String(whole).padStart(2, '0')}.${tenths}`;
  }
  const roundedUp = Math.ceil(s - 1e-6);
  const mins = Math.floor(roundedUp / 60);
  const secs = roundedUp % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function computeRichardSimulatedThinkSec(
  preMovePly: number,
  richardClockSec: number,
): number {
  if (richardClockSec < RICHARD_LOW_CLOCK_SEC) {
    return 2 + Math.random() * 4; // Time scramble: 2–6s total think
  }
  if (preMovePly < 16) {
    return 2 + Math.random() * 5; // Opening (moves 1–8): 2–7s total think
  }
  if (preMovePly < 56) {
    return 18 + Math.random() * 20; // Middlegame (moves 9–28): 18–38s total think
  }
  return 12 + Math.random() * 14; // Late game >= 2:00: 12–26s total think
}

function computeRichardVisualDelayMs(richardClockSec: number): number {
  if (richardClockSec < RICHARD_LOW_CLOCK_SEC) {
    return 300 + Math.floor(Math.random() * 300); // ~0.3–0.6s blitzing feel
  }
  return 700 + Math.floor(Math.random() * 700); // ~0.7–1.4s snappy normal
}

function getBaseSan(san: string): string {
  return san.replace(/[+#!?]+$/g, '');
}

// --- BOT MATCH HINT SYSTEM (Per-Game Budget, 2-Step Reveal, FEN Cache & Tony Lock) ---
const DEFAULT_MATCH_HINTS = 3;
const HINT_SEARCH_BUDGET_MS = 550;
const HINT_SEARCH_MAX_DEPTH = 5;
const TONY_HINT_LOCK_TOOLTIP = "Tony doesn't allow hints on the boardwalk";
const HINT_STEP2_TOOLTIP = 'Reveal destination & move (no extra hint used)';
const HINT_SHOWN_TOOLTIP =
  'Move already shown for this position (no extra hint used)';

interface CachedBotHint {
  cacheKey: string;
  move: ChessMove;
  evalScore: number | null;
  cue: string;
  revealText: string;
}

interface ActiveBotHintState {
  cacheKey: string;
  step: 1 | 2;
  move: ChessMove;
  cue: string;
  revealText: string;
}

function buildHintCacheKey(state: ChessGameState): string {
  const fenKey = computePositionKey(state);
  const currentCount = state.positionCounts[fenKey] ?? 1;
  let repeatedEntries = 0;
  const values = Object.values(state.positionCounts);
  for (let i = 0; i < values.length; i++) {
    if (values[i] >= 2) repeatedEntries += 1;
  }
  return `${fenKey}|c${currentCount}|r${repeatedEntries}`;
}

function classifyBotHintCue(
  state: ChessGameState,
  move: ChessMove,
  evalScore: number | null,
): string {
  if (move.isCheckmate || (evalScore !== null && evalScore >= 19800)) {
    return 'Look for a forcing check or mate';
  }
  if (move.isCheck) {
    return 'King safety — check';
  }
  if (move.isCastle) {
    return 'Consider King safety';
  }
  if (isColorInCheck(state.board, state.turn) && move.pieceType === 'king') {
    return 'Get your King to safety';
  }
  if (move.promotion) {
    return 'Look for a pawn breakthrough';
  }
  if (move.isCapture) {
    return 'Look for a tactical capture';
  }
  const backRow = state.turn === 'white' ? 7 : 0;
  if (
    state.history.length < 16 &&
    (move.pieceType === 'knight' || move.pieceType === 'bishop') &&
    move.fromRow === backRow
  ) {
    return 'Develop & centralize';
  }
  if (move.pieceType === 'pawn') {
    return 'Active pawn play';
  }
  return 'Improve this piece';
}

function formatBotHintReveal(
  move: ChessMove,
  evalScore: number | null,
): string {
  if (move.isCheckmate) {
    return `Hint: ${move.san} (Mate in 1)`;
  }
  if (evalScore !== null && evalScore >= 19800) {
    return `Hint: ${move.san} (Forced mate)`;
  }
  return `Hint: ${move.san}`;
}

function allowsImmediateMateInOne(
  state: ChessGameState,
  move: ChessMove,
): boolean {
  const after = applyMove(state, move);
  const oppMoves = getLegalMovesForState(after, after.turn);
  for (let i = 0; i < oppMoves.length; i++) {
    if (oppMoves[i].isCheckmate) return true;
  }
  return false;
}

async function evaluateBotMatchHintAsync(
  state: ChessGameState,
  isCancelled: () => boolean,
): Promise<{move: ChessMove; evalScore: number | null} | null> {
  if (isCancelled()) return null;
  const legal = getLegalMovesForState(state, state.turn);
  if (legal.length === 0) return null;
  if (legal.length === 1) {
    return {move: legal[0], evalScore: null};
  }
  const mateIn1 = legal.find((m) => m.isCheckmate);
  if (mateIn1) {
    return {move: mateIn1, evalScore: 20000};
  }

  let latestScore: number | null = null;
  const candidate = await pickStrongestMoveAsync(state, state.positionCounts, {
    isCancelled,
    onDepthComplete: (_depth, _best, score) => {
      latestScore = score;
    },
    timeBudgetMs: HINT_SEARCH_BUDGET_MS,
    maxDepth: HINT_SEARCH_MAX_DEPTH,
    candidateWindowCp: 0,
  });
  if (isCancelled() || !candidate) return null;

  const verifiedLegal = legal.find((m) => m.uci === candidate.uci) ?? null;
  if (!verifiedLegal) return null;

  // Extra sanity guard: avoid recommending an immediate mate-in-1 blunder
  // when at least one safer legal alternative exists.
  if (
    !verifiedLegal.isCheckmate &&
    !verifiedLegal.isStalemate &&
    allowsImmediateMateInOne(state, verifiedLegal)
  ) {
    const safer = legal.filter(
      (m) =>
        m.uci !== verifiedLegal.uci &&
        (m.isCheckmate || m.isStalemate || !allowsImmediateMateInOne(state, m)),
    );
    if (safer.length > 0) {
      safer.sort((a, b) => {
        const scoreA =
          (a.isCheckmate ? 1000 : 0) +
          (a.isCheck ? 40 : 0) +
          (a.isCapture ? 25 : 0) +
          (a.isCastle ? 15 : 0);
        const scoreB =
          (b.isCheckmate ? 1000 : 0) +
          (b.isCheck ? 40 : 0) +
          (b.isCapture ? 25 : 0) +
          (b.isCastle ? 15 : 0);
        return scoreB - scoreA;
      });
      return {move: safer[0], evalScore: latestScore};
    }
  }

  return {move: verifiedLegal, evalScore: latestScore};
}

function DigitalClockBadge({
  seconds,
  delayRemaining,
  isActive,
  showDelay,
  compact = false,
  testId,
}: {
  seconds: number;
  delayRemaining: number;
  isActive: boolean;
  showDelay: boolean;
  compact?: boolean;
  testId?: string;
}) {
  const isCritical = seconds < RICHARD_CRITICAL_CLOCK_SEC;
  const isLow = !isCritical && seconds < RICHARD_LOW_CLOCK_SEC;

  const toneClasses = isCritical
    ? isActive
      ? 'bg-[#3C1B19] border-[#E56C5C]/85 text-[#FFD7D1]'
      : 'bg-[#2B1716] border-[#E56C5C]/45 text-[#E8ABA3]'
    : isLow
      ? isActive
        ? 'bg-[#3A2B16] border-[#E6B85C]/80 text-[#FCE5AA]'
        : 'bg-[#292014] border-[#E6B85C]/42 text-[#DFC07D]'
      : isActive
        ? 'bg-[#1E2A33] border-[#6E9CE8]/60 text-[#F4F7FA]'
        : 'bg-[#141B21] border-white/12 text-[#9EB0BE]';

  const delayPillClasses = isCritical
    ? 'text-[#FFB5AA]'
    : isLow
      ? 'text-[#F6D585]'
      : 'text-[#8FE6DA]';

  const delayLabel =
    showDelay && delayRemaining > 0
      ? `d ${Math.max(1, Math.min(3, Math.ceil(delayRemaining)))}s`
      : 'd 3s';

  return (
    <div
      data-testid={testId}
      aria-label={`Clock ${formatClockDisplay(seconds)}${
        showDelay && delayRemaining > 0
          ? `, ${Math.max(1, Math.ceil(delayRemaining))} second delay`
          : ''
      }`}
      className={`shrink-0 inline-flex items-center justify-end gap-1 rounded-lg border font-mono-num tabular-nums leading-none transition-colors ${
        compact ? 'px-1 py-0.5 text-[10px]' : 'px-1.5 py-1 text-[11.5px]'
      } ${toneClasses}`}>
      <span
        aria-hidden={!showDelay || delayRemaining <= 0}
        className={`inline-block text-center rounded bg-black/30 py-0.5 text-[8.5px] font-bold tracking-tight whitespace-nowrap transition-opacity ${
          compact ? 'w-[28px]' : 'w-[32px]'
        } ${
          showDelay && delayRemaining > 0
            ? `opacity-100 ${delayPillClasses}`
            : 'opacity-0'
        }`}>
        {delayLabel}
      </span>
      <span
        className={`inline-block text-right font-bold tracking-tight whitespace-nowrap ${
          compact ? 'w-[42px]' : 'w-[48px]'
        }`}>
        {formatClockDisplay(seconds)}
      </span>
    </div>
  );
}

function DownloadIcon({size = 14, className = ''}: {size?: number; className?: string}) {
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
      aria-hidden="true"
      className={className}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function CopyIcon({size = 14, className = ''}: {size?: number; className?: string}) {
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
      aria-hidden="true"
      className={className}>
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon({size = 14, className = ''}: {size?: number; className?: string}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function ChevronDownIcon({size = 14, className = ''}: {size?: number; className?: string}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function SpeechBubbleIcon({
  size = 15,
  muted = false,
  className = '',
}: {
  size?: number;
  muted?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}>
      <path d="M21 12a8 8 0 0 1-8 8H7l-4 2 1.2-3.6A8 8 0 1 1 21 12Z" />
      {muted ? (
        <line x1="4" y1="4" x2="20" y2="20" />
      ) : (
        <>
          <circle cx="9" cy="12" r="0.85" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="0.85" fill="currentColor" stroke="none" />
          <circle cx="15" cy="12" r="0.85" fill="currentColor" stroke="none" />
        </>
      )}
    </svg>
  );
}

function LockIcon({size = 13, className = ''}: {size?: number; className?: string}) {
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
      aria-hidden="true"
      className={`shrink-0 ${className}`}>
      <rect x="4" y="11" width="16" height="10" rx="2.5" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

/** Copies text to the clipboard with a safe hidden-textarea fallback for mobile browsers. */
async function copyTextToClipboard(text: string): Promise<boolean> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }
  if (typeof document === 'undefined') return false;
  let textarea: HTMLTextAreaElement | null = null;
  try {
    textarea = document.createElement('textarea');
    textarea.value = text;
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
    textarea.setSelectionRange(0, text.length);
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    if (textarea && textarea.parentNode) {
      textarea.parentNode.removeChild(textarea);
    }
  }
}

/** Triggers a clean Blob file download for a `.pgn` file and revokes the object URL afterwards. */
function downloadPgnFile(pgnText: string, filename: string): boolean {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') return false;
  try {
    const blob = new Blob([pgnText], {
      type: 'application/x-chess-pgn;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  } catch {
    return false;
  }
}

function stateToOpeningBoard(state: ChessGameState): OpeningBoardState {
  const pieces: OpeningPiece[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      pieces.push({
        id: p.id,
        color: p.color,
        type: p.type,
        row: r,
        col: c,
        hasMoved: true,
      });
    }
  }
  return {
    pieces,
    turn: state.turn,
    enPassantTarget: state.enPassant ? {...state.enPassant} : null,
    moveLog: state.history.map((h) => ({
      color: h.color,
      san: h.san,
      uci: h.uci,
    })),
  };
}

function chessMoveToOpeningLegal(m: ChessMove): OpeningLegalMove {
  return {
    fromRow: m.fromRow,
    fromCol: m.fromCol,
    toRow: m.toRow,
    toCol: m.toCol,
    uci: m.uci,
    san: m.san,
    pieceType: m.pieceType,
    isCapture: m.isCapture,
    capturedPieceId: null,
    isCastle: m.isCastle,
    rookFrom: m.rookFrom ? {...m.rookFrom} : undefined,
    rookTo: m.rookTo ? {...m.rookTo} : undefined,
    isEnPassant: m.isEnPassant,
    enPassantCapturedCoord: m.epCapturedCoord ? {...m.epCapturedCoord} : undefined,
    promotesTo: m.promotion,
    isCheck: m.isCheck,
    isCheckmate: m.isCheckmate,
    isStalemate: m.isStalemate,
  };
}

function getGameOverHeading(
  info: GameOverInfo,
  playerColor: Color,
  botName: string,
): {title: string; badge: string; outcome: 'win' | 'draw' | 'loss'} {
  if (info.reason === 'timeout') {
    if (info.winner === null) {
      return {
        title: 'Draw · Timeout vs. Insufficient Material',
        badge: '½–½ Draw',
        outcome: 'draw',
      };
    }
    const playerWon = info.winner === playerColor;
    return playerWon
      ? {
          title: 'Victory!',
          badge: 'Win on time!',
          outcome: 'win',
        }
      : {
          title: 'Out of time',
          badge: 'Time forfeit',
          outcome: 'loss',
        };
  }
  if (info.reason === 'resignation') {
    const playerWon = info.winner === playerColor;
    return playerWon
      ? {
          title: 'Victory!',
          badge: `${botName} Resigned`,
          outcome: 'win',
        }
      : {
          title: 'Resigned',
          badge: 'Match Over',
          outcome: 'loss',
        };
  }
  if (info.reason === 'checkmate') {
    const won = info.winner === playerColor;
    return won
      ? {title: 'Victory!', badge: 'Checkmate (#)', outcome: 'win'}
      : {title: 'Checkmate', badge: `${botName} Wins`, outcome: 'loss'};
  }
  switch (info.reason) {
    case 'stalemate':
      return {
        title: 'Draw · Stalemate',
        badge: '½–½ Draw',
        outcome: 'draw',
      };
    case 'insufficient_material':
      return {
        title: 'Draw · Insufficient Material',
        badge: '½–½ Draw',
        outcome: 'draw',
      };
    case 'threefold_repetition':
      return {
        title: 'Draw · Repetition',
        badge: '½–½ Draw',
        outcome: 'draw',
      };
    case 'fifty_move_rule':
      return {
        title: 'Draw · 50-Move Rule',
        badge: '½–½ Draw',
        outcome: 'draw',
      };
    case 'agreement':
      return {
        title: 'Draw · By Agreement',
        badge: '½–½ Draw',
        outcome: 'draw',
      };
  }
}

export default function BotMatchView({
  botId,
  initialPlayerColor,
  botStats,
  pieceSet,
  boardPalette,
  backdropId,
  assets,
  sprites,
  isAudioMuted,
  botQuipsEnabled = true,
  onToggleBotQuips,
  isBlockingOverlayOpen,
  onToggleAudio,
  onOpenStyleSelector,
  onOpenSettings,
  storageAvailable = true,
  storageNoticeDismissed = false,
  onDismissStorageNotice,
  onOpenFieldGuide,
  onRecordResult,
  onOpenBotsMenu,
  onExitToBotsMenu,
  onBackToMap,
}: BotMatchViewProps) {
  const botProfile = useMemo(() => getBotProfile(botId), [botId]);
  const isTony = botId === 'strongest';
  const isRichard = botId === 'richard';
  const botDummyLesson = useMemo(
    () =>
      makeBotDummyLesson(
        botProfile.id,
        botProfile.name,
        botProfile.ratingLabel,
      ),
    [botProfile.id, botProfile.name, botProfile.ratingLabel],
  );
  const botIdRef = useRef<BotId>(botId);
  botIdRef.current = botId;
  const botProfileRef = useRef(botProfile);
  botProfileRef.current = botProfile;
  const botDummyLessonRef = useRef(botDummyLesson);
  botDummyLessonRef.current = botDummyLesson;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boardWrapRef = useRef<HTMLDivElement>(null);
  const moveLogDesktopRef = useRef<HTMLDivElement>(null);
  const moveLogMobileRef = useRef<HTMLDivElement>(null);
  const stepperRef = useRef<ReturnType<typeof createFixedStepper>>();
  const isPageVisible = usePageVisibility();

  const touchRef = useRef(createTouchState());
  const showTouchControls = useTouchMode(touchRef);

  const [playerColor, setPlayerColor] = useState<Color>(initialPlayerColor);
  const [chessState, setChessState] = useState<ChessGameState>(() =>
    createStandardGame(),
  );
  const [isBotThinking, setIsBotThinking] = useState(false);
  const [thinkingDepth, setThinkingDepth] = useState<number | null>(null);
  const [hintBudget, setHintBudget] = useState<number>(DEFAULT_MATCH_HINTS);
  const [hintsUsed, setHintsUsed] = useState<number>(0);
  const [isHintComputing, setIsHintComputing] = useState<boolean>(false);
  const [activeHint, setActiveHint] = useState<ActiveBotHintState | null>(null);
  const [gameOver, setGameOver] = useState<GameOverInfo | null>(null);
  const [showResignConfirm, setShowResignConfirm] = useState(false);
  const [pendingBotDrawOffer, setPendingBotDrawOffer] = useState(false);
  const [drawDeclineToast, setDrawDeclineToast] = useState<string | null>(null);
  const [playerDrawCooldownUntilPly, setPlayerDrawCooldownUntilPly] = useState(0);
  const [showNotationExpanded, setShowNotationExpanded] = useState(false);
  const [showPgnPreview, setShowPgnPreview] = useState(false);
  const [showMobilePgnDrawer, setShowMobilePgnDrawer] = useState(false);
  const [showMobilePgnPreview, setShowMobilePgnPreview] = useState(false);
  const [pgnCopyStatus, setPgnCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  const [pgnDownloadSaved, setPgnDownloadSaved] = useState(false);
  const [matchCounter, setMatchCounter] = useState(0);
  const [matchDate, setMatchDate] = useState<Date>(() => new Date());
  const [boardPx, setBoardPx] = useState<number>(360);
  const [pendingPromo, setPendingPromo] = useState<{
    fromRow: number;
    fromCol: number;
    toRow: number;
    toCol: number;
    candidates: ChessMove[];
  } | null>(null);
  const [matchTip, setMatchTip] = useState<string>('');
  const [activeQuip, setActiveQuip] = useState<{
    text: string;
    tone: 'normal' | 'blocked' | 'end';
    visible: boolean;
  } | null>(null);
  const [matchEndQuip, setMatchEndQuip] = useState<string | null>(null);
  const [diegoPendingNudge, setDiegoPendingNudge] = useState<{
    ply: number;
    text: string;
  } | null>(null);
  const [diegoResumeSeq, setDiegoResumeSeq] = useState(0);
  const [richardInTimeScramble, setRichardInTimeScramble] = useState(false);
  const [clockDisplay, setClockDisplay] = useState<{
    playerClock: number;
    botClock: number;
    delayRemaining: number;
  }>({
    playerClock: RICHARD_INITIAL_CLOCK_SEC,
    botClock: RICHARD_INITIAL_CLOCK_SEC,
    delayRemaining: RICHARD_DELAY_SEC,
  });

  const lastTipRef = useRef<string | undefined>(undefined);
  const copyFeedbackTimerRef = useRef<number | null>(null);
  const downloadFeedbackTimerRef = useRef<number | null>(null);
  const drawToastTimerRef = useRef<number | null>(null);
  const quipFadeTimerRef = useRef<number | null>(null);
  const lastQuipPlyRef = useRef<number>(-99);
  const lastQuipLineRef = useRef<string | null>(null);
  const initialStartQuipFiredRef = useRef(false);
  const botQuipsEnabledRef = useRef<boolean>(botQuipsEnabled);
  botQuipsEnabledRef.current = botQuipsEnabled;

  // Diego "Blunder Nudge" refs
  const diegoPendingNudgeRef = useRef(diegoPendingNudge);
  diegoPendingNudgeRef.current = diegoPendingNudge;
  const lastNudgePlyRef = useRef<number>(-1);
  const diegoNudgeCooldownUntilPlyRef = useRef<number>(0);
  const diegoNudgeCooldownSetAtPlyRef = useRef<number | null>(null);
  const diegoPlayOnApprovedPlyRef = useRef<number>(-1);
  const diegoNudgeCheckedPlyRef = useRef<number>(-1);

  // Per-match personality quirks, draw offer & easter-egg tracking refs
  const richardEndgameDrawOfferedRef = useRef<boolean>(false);
  const richardEndgameDrawDeclinedRef = useRef<boolean>(false);
  const richardSidelineEggFiredRef = useRef<boolean>(false);
  const richardLongEndgameEggFiredRef = useRef<boolean>(false);
  const tonySwindleCountRef = useRef<number>(0);
  const tonyH4EggFiredRef = useRef<boolean>(false);
  const diegoMorraEggFiredRef = useRef<boolean>(false);
  const diegoMiddlegameEggFiredRef = useRef<boolean>(false);
  const lloydBirdEggFiredRef = useRef<boolean>(false);
  const lloydDutchEggFiredRef = useRef<boolean>(false);
  const lloydThreePawnsEggFiredRef = useRef<boolean>(false);
  const lloydKingsGambitEggFiredRef = useRef<boolean>(false);
  const lloydMuzioEggFiredRef = useRef<boolean>(false);
  const lloydBdgRasaEggFiredRef = useRef<boolean>(false);
  const lloydLembergerEggFiredRef = useRef<boolean>(false);

  // Richard (1950) ONLY: clock-based time scramble & simple delay clock refs
  const richardTimeScrambleFiredRef = useRef<boolean>(false);
  const richardClockRef = useRef<{
    playerClock: number;
    botClock: number;
    delayRemaining: number;
    delayOwner: Color | null;
    lastTickMs: number | null;
  }>({
    playerClock: RICHARD_INITIAL_CLOCK_SEC,
    botClock: RICHARD_INITIAL_CLOCK_SEC,
    delayRemaining: RICHARD_DELAY_SEC,
    delayOwner: null,
    lastTickMs: null,
  });
  const clockSnapshotsRef = useRef<RichardClockSnapshot[]>([
    {
      ply: 0,
      playerClock: RICHARD_INITIAL_CLOCK_SEC,
      botClock: RICHARD_INITIAL_CLOCK_SEC,
    },
  ]);

  const botTimerRef = useRef<number | null>(null);
  const searchGenRef = useRef(0);
  const resultRecordedRef = useRef(false);

  // Per-game hint system refs (read-only engine reuse + cancellation + FEN cache)
  const hintBudgetRef = useRef<number>(hintBudget);
  hintBudgetRef.current = hintBudget;
  const hintsUsedRef = useRef<number>(hintsUsed);
  hintsUsedRef.current = hintsUsed;
  const activeHintRef = useRef<ActiveBotHintState | null>(activeHint);
  activeHintRef.current = activeHint;
  const isHintComputingRef = useRef<boolean>(isHintComputing);
  isHintComputingRef.current = isHintComputing;
  const hintCacheRef = useRef<Map<string, CachedBotHint>>(new Map());
  const hintGenRef = useRef(0);
  const hintStartTimerRef = useRef<number | null>(null);

  // Per-ply clean evaluation history (bot's perspective) & draw offer tracking
  const evalHistoryRef = useRef<number[]>([
    evaluatePosition(chessState, opposite(initialPlayerColor)),
  ]);
  const botOfferedInQuietStreakRef = useRef(false);
  const botOfferedAtPlyRef = useRef<number | null>(null);
  const botDrawCooldownUntilPlyRef = useRef(0);
  const botDrawCooldownSetAtPlyRef = useRef<number | null>(null);
  const playerDrawCooldownUntilPlyRef = useRef(0);
  const playerDrawCooldownSetAtPlyRef = useRef<number | null>(null);

  const playerColorRef = useRef<Color>(playerColor);
  playerColorRef.current = playerColor;
  const chessStateRef = useRef<ChessGameState>(chessState);
  chessStateRef.current = chessState;
  const gameOverRef = useRef<GameOverInfo | null>(gameOver);
  gameOverRef.current = gameOver;
  const pendingBotDrawOfferRef = useRef<boolean>(pendingBotDrawOffer);
  pendingBotDrawOfferRef.current = pendingBotDrawOffer;
  const isBlockingRef = useRef<boolean>(false);
  isBlockingRef.current =
    isBlockingOverlayOpen || showMobilePgnDrawer || pendingPromo !== null;

  const cosmeticsRef = useRef({pieceSet, boardPalette, backdropId});
  cosmeticsRef.current = {pieceSet, boardPalette, backdropId};
  const assetsRef = useRef(assets);
  assetsRef.current = assets;

  useTouchReset(touchRef, gameOver?.reason ?? 'playing', showTouchControls, isBlockingOverlayOpen);

  const backdropTheme = BACKDROP_THEMES[backdropId] ?? BACKDROP_THEMES.warm_studio;
  const playfieldBackdropStyle: React.CSSProperties = {
    backgroundColor: backdropTheme.outerBg,
    backgroundImage: backdropTheme.cssOverlayPattern
      ? `${backdropTheme.cssOverlayPattern}, ${backdropTheme.cssBackground}`
      : backdropTheme.cssBackground,
  };

  // Mutable 60fps board render/animation state
  const simRef = useRef<{
    board: OpeningBoardState;
    allLegal: ChessMove[];
    selectedSquare: {row: number; col: number} | null;
    selectedMoves: ChessMove[];
    moveAnim: OpeningPieceAnim | null;
    pendingAfterMove: (() => void) | null;
    snapBack: OpeningSnapBackAnim | null;
    drag: DragVisualState;
    hoverTile: {row: number; col: number} | null;
    activePointerId: number | null;
    pointerDownOnPiece: boolean;
    pointerStartX: number;
    pointerStartY: number;
    cursor: {row: number; col: number; visible: boolean};
    hintRec: OpeningHintRecommendation | null;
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
    matedKingCoord: {row: number; col: number} | null;
    stalemateKingCoord: {row: number; col: number} | null;
    checkedKingCoord: {row: number; col: number} | null;
    ripples: RippleVfx[];
    particles: ParticleVfx[];
    time: number;
  }>({
    board: stateToOpeningBoard(chessState),
    allLegal: getLegalMovesForState(chessState, chessState.turn),
    selectedSquare: null,
    selectedMoves: [],
    moveAnim: null,
    pendingAfterMove: null,
    snapBack: null,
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
    activePointerId: null,
    pointerDownOnPiece: false,
    pointerStartX: 0,
    pointerStartY: 0,
    cursor: {row: initialPlayerColor === 'black' ? 1 : 6, col: 4, visible: false},
    hintRec: null,
    errorTile: null,
    lastMove: null,
    lastTrail: null,
    matedKingCoord: null,
    stalemateKingCoord: null,
    checkedKingCoord: null,
    ripples: [],
    particles: [],
    time: 0,
  });

  const cancelHintSearch = useCallback(() => {
    hintGenRef.current += 1;
    if (hintStartTimerRef.current !== null) {
      window.clearTimeout(hintStartTimerRef.current);
      hintStartTimerRef.current = null;
    }
    isHintComputingRef.current = false;
    setIsHintComputing(false);
  }, []);

  const clearActiveHintOverlay = useCallback(() => {
    cancelHintSearch();
    simRef.current.hintRec = null;
    activeHintRef.current = null;
    setActiveHint(null);
  }, [cancelHintSearch]);

  const cancelBotTimer = useCallback(() => {
    searchGenRef.current += 1;
    if (botTimerRef.current !== null) {
      window.clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
    setIsBotThinking(false);
    setThinkingDepth(null);
  }, []);

  useEffect(() => cancelBotTimer, [cancelBotTimer]);
  useEffect(() => cancelHintSearch, [cancelHintSearch]);

  const clearQuipTimer = useCallback(() => {
    if (quipFadeTimerRef.current !== null) {
      window.clearTimeout(quipFadeTimerRef.current);
      quipFadeTimerRef.current = null;
    }
  }, []);

  const clearBotQuip = useCallback(() => {
    clearQuipTimer();
    setActiveQuip(null);
    setMatchEndQuip(null);
  }, [clearQuipTimer]);

  const triggerBotQuip = useCallback(
    (
      event: BotQuipEvent,
      options?: {ply?: number; forcedLine?: string},
    ): boolean => {
      const currentBotId = botIdRef.current;
      const enabled = botQuipsEnabledRef.current;

      if (event === 'undoBlocked') {
        if (currentBotId !== 'strongest') return false;
        const line =
          options?.forcedLine ??
          pickBotQuip(currentBotId, 'undoBlocked', lastQuipLineRef.current);
        if (!line) return false;
        lastQuipLineRef.current = line;
        clearQuipTimer();
        setActiveQuip({text: line, tone: 'blocked', visible: true});
        quipFadeTimerRef.current = window.setTimeout(() => {
          quipFadeTimerRef.current = null;
          setActiveQuip((prev) =>
            prev && prev.tone === 'blocked' ? {...prev, visible: false} : prev,
          );
        }, 4500);
        return true;
      }

      if (event === 'hintBlocked') {
        if (currentBotId !== 'strongest') return false;
        if (!enabled) return false;
        const line =
          options?.forcedLine ??
          pickBotQuip(currentBotId, 'hintBlocked', lastQuipLineRef.current);
        if (!line) return false;
        lastQuipLineRef.current = line;
        clearQuipTimer();
        setActiveQuip({text: line, tone: 'blocked', visible: true});
        quipFadeTimerRef.current = window.setTimeout(() => {
          quipFadeTimerRef.current = null;
          setActiveQuip((prev) =>
            prev && prev.tone === 'blocked' ? {...prev, visible: false} : prev,
          );
        }, 4500);
        return true;
      }

      if (
        event === 'botWin' ||
        event === 'playerWin' ||
        event === 'draw' ||
        event === 'resignMate' ||
        event === 'flagWin' ||
        event === 'flagLoss'
      ) {
        const line =
          options?.forcedLine ??
          pickBotQuip(currentBotId, event, lastQuipLineRef.current);
        if (!line) return false;
        lastQuipLineRef.current = line;
        clearQuipTimer();
        if (enabled) {
          setMatchEndQuip(line);
          setActiveQuip({text: line, tone: 'end', visible: true});
          return true;
        }
        setMatchEndQuip(null);
        return false;
      }

      if (event === 'matchStart') {
        lastQuipPlyRef.current = -99;
        clearQuipTimer();
        setMatchEndQuip(null);
        if (!enabled) {
          setActiveQuip(null);
          return false;
        }
        const line =
          options?.forcedLine ??
          pickBotQuip(currentBotId, 'matchStart', lastQuipLineRef.current);
        if (!line) return false;
        lastQuipLineRef.current = line;
        setActiveQuip({text: line, tone: 'normal', visible: true});
        quipFadeTimerRef.current = window.setTimeout(() => {
          quipFadeTimerRef.current = null;
          setActiveQuip((prev) =>
            prev && prev.tone === 'normal' ? {...prev, visible: false} : prev,
          );
        }, 5500);
        return true;
      }

      // Priority table-mechanic & signature easter-egg overrides (always bypass 4-ply mid-game cooldown!)
      if (
        event === 'blunderNudge' ||
        event === 'playOn' ||
        event === 'timeTrouble' ||
        event === 'endgameDrawOffer' ||
        event === 'endgameDrawDeclined' ||
        event === 'easterEggSideline' ||
        event === 'easterEggLongEndgame' ||
        event === 'easterEggFlankPawn' ||
        event === 'easterEggSmithMorra' ||
        event === 'easterEggMiddlegameCalc' ||
        event === 'easterEggLloydBird' ||
        event === 'easterEggLloydDutch' ||
        event === 'easterEggLloydThreePawns' ||
        event === 'easterEggLloydKingsGambit' ||
        event === 'easterEggLloydMuzio' ||
        event === 'easterEggLloydBdgRasa' ||
        event === 'easterEggLloydLemberger'
      ) {
        if (!enabled) return false;
        const line =
          options?.forcedLine ??
          pickBotQuip(currentBotId, event, lastQuipLineRef.current);
        if (!line) return false;
        lastQuipLineRef.current = line;
        if (
          event === 'endgameDrawOffer' ||
          event === 'endgameDrawDeclined' ||
          event === 'easterEggSideline' ||
          event === 'easterEggLongEndgame' ||
          event === 'easterEggFlankPawn' ||
          event === 'easterEggSmithMorra' ||
          event === 'easterEggMiddlegameCalc' ||
          event === 'easterEggLloydBird' ||
          event === 'easterEggLloydDutch' ||
          event === 'easterEggLloydThreePawns' ||
          event === 'easterEggLloydKingsGambit' ||
          event === 'easterEggLloydMuzio' ||
          event === 'easterEggLloydBdgRasa' ||
          event === 'easterEggLloydLemberger'
        ) {
          lastQuipPlyRef.current =
            options?.ply ?? chessStateRef.current.history.length;
        }
        clearQuipTimer();
        setActiveQuip({text: line, tone: 'normal', visible: true});
        if (event !== 'blunderNudge') {
          quipFadeTimerRef.current = window.setTimeout(() => {
            quipFadeTimerRef.current = null;
            setActiveQuip((prev) =>
              prev && prev.tone === 'normal' ? {...prev, visible: false} : prev,
            );
          }, 5500);
        }
        return true;
      }

      // Mid-game events: botCapture, playerBigCapture, botCheck, botDownMaterial
      if (!enabled) return false;
      const ply = options?.ply ?? chessStateRef.current.history.length;
      if (ply - lastQuipPlyRef.current < 4) return false;
      const line =
        options?.forcedLine ??
        pickBotQuip(currentBotId, event, lastQuipLineRef.current);
      if (!line) return false;
      lastQuipPlyRef.current = ply;
      lastQuipLineRef.current = line;
      clearQuipTimer();
      setActiveQuip({text: line, tone: 'normal', visible: true});
      quipFadeTimerRef.current = window.setTimeout(() => {
        quipFadeTimerRef.current = null;
        setActiveQuip((prev) =>
          prev && prev.tone === 'normal' ? {...prev, visible: false} : prev,
        );
      }, 5500);
      return true;
    },
    [clearQuipTimer],
  );

  const resetPersonalityRefs = useCallback(() => {
    richardEndgameDrawOfferedRef.current = false;
    richardEndgameDrawDeclinedRef.current = false;
    richardSidelineEggFiredRef.current = false;
    richardLongEndgameEggFiredRef.current = false;
    tonySwindleCountRef.current = 0;
    tonyH4EggFiredRef.current = false;
    diegoMorraEggFiredRef.current = false;
    diegoMiddlegameEggFiredRef.current = false;
    lloydBirdEggFiredRef.current = false;
    lloydDutchEggFiredRef.current = false;
    lloydThreePawnsEggFiredRef.current = false;
    lloydKingsGambitEggFiredRef.current = false;
    lloydMuzioEggFiredRef.current = false;
    lloydBdgRasaEggFiredRef.current = false;
    lloydLembergerEggFiredRef.current = false;
  }, []);

  // Ensure per-match personality flags and hint budget/cache also reset cleanly if botId switches without remounting
  useEffect(() => {
    resetPersonalityRefs();
    clearActiveHintOverlay();
    hintCacheRef.current.clear();
    hintsUsedRef.current = 0;
    setHintsUsed(0);
  }, [botId, resetPersonalityRefs, clearActiveHintOverlay]);

  // Fire initial matchStart quip once when Bot Match mounts
  useEffect(() => {
    if (!initialStartQuipFiredRef.current) {
      initialStartQuipFiredRef.current = true;
      triggerBotQuip('matchStart');
    }
  }, [triggerBotQuip]);

  // Fade out non-forced quips cleanly whenever the player mutes speech bubbles
  useEffect(() => {
    if (!botQuipsEnabled) {
      setMatchEndQuip(null);
      setActiveQuip((prev) => {
        if (!prev || prev.tone === 'blocked') return prev;
        clearQuipTimer();
        return {...prev, visible: false};
      });
    }
  }, [botQuipsEnabled, clearQuipTimer]);

  const clearDrawDeclineToast = useCallback(() => {
    if (drawToastTimerRef.current !== null) {
      window.clearTimeout(drawToastTimerRef.current);
      drawToastTimerRef.current = null;
    }
    setDrawDeclineToast(null);
  }, []);

  const showDrawDeclineToastMessage = useCallback(
    (botName: string) => {
      if (drawToastTimerRef.current !== null) {
        window.clearTimeout(drawToastTimerRef.current);
        drawToastTimerRef.current = null;
      }
      setDrawDeclineToast(
        `${botName} declines the draw—still plenty of chess left!`,
      );
      drawToastTimerRef.current = window.setTimeout(() => {
        drawToastTimerRef.current = null;
        setDrawDeclineToast(null);
      }, 3500);
    },
    [],
  );

  const dismissBotDrawOffer = useCallback(() => {
    pendingBotDrawOfferRef.current = false;
    setPendingBotDrawOffer(false);
  }, []);

  const dismissDiegoNudge = useCallback(() => {
    if (diegoPendingNudgeRef.current !== null) {
      diegoPendingNudgeRef.current = null;
      setDiegoPendingNudge(null);
    }
  }, []);

  const declineBotDrawOffer = useCallback(
    (atPly: number) => {
      pendingBotDrawOfferRef.current = false;
      setPendingBotDrawOffer(false);
      botDrawCooldownUntilPlyRef.current = atPly + 24;
      botDrawCooldownSetAtPlyRef.current = atPly;
      if (botIdRef.current === 'richard') {
        richardEndgameDrawDeclinedRef.current = true;
        triggerBotQuip('endgameDrawDeclined', {ply: atPly});
      }
    },
    [triggerBotQuip],
  );

  const resetDrawTracking = useCallback(
    (freshState: ChessGameState, nextPlayerColor: Color) => {
      clearDrawDeclineToast();
      pendingBotDrawOfferRef.current = false;
      setPendingBotDrawOffer(false);
      botOfferedInQuietStreakRef.current = false;
      botOfferedAtPlyRef.current = null;
      botDrawCooldownUntilPlyRef.current = 0;
      botDrawCooldownSetAtPlyRef.current = null;
      playerDrawCooldownUntilPlyRef.current = 0;
      playerDrawCooldownSetAtPlyRef.current = null;
      setPlayerDrawCooldownUntilPly(0);
      evalHistoryRef.current = [
        evaluatePosition(freshState, opposite(nextPlayerColor)),
      ];
    },
    [clearDrawDeclineToast],
  );

  useEffect(() => {
    return () => {
      if (copyFeedbackTimerRef.current !== null) {
        window.clearTimeout(copyFeedbackTimerRef.current);
      }
      if (downloadFeedbackTimerRef.current !== null) {
        window.clearTimeout(downloadFeedbackTimerRef.current);
      }
      if (drawToastTimerRef.current !== null) {
        window.clearTimeout(drawToastTimerRef.current);
      }
      if (quipFadeTimerRef.current !== null) {
        window.clearTimeout(quipFadeTimerRef.current);
      }
    };
  }, []);

  const syncVisualsFromState = useCallback(
    (nextState: ChessGameState, keepLastMove = true) => {
      const sim = simRef.current;
      const legal = getLegalMovesForState(nextState, nextState.turn);
      sim.board = stateToOpeningBoard(nextState);
      sim.allLegal = legal;
      sim.selectedSquare = null;
      sim.selectedMoves = [];
      sim.hintRec = null;
      sim.snapBack = null;

      if (keepLastMove && nextState.history.length > 0) {
        const last = nextState.history[nextState.history.length - 1].move;
        sim.lastMove = {
          fromRow: last.fromRow,
          fromCol: last.fromCol,
          toRow: last.toRow,
          toCol: last.toCol,
        };
      } else {
        sim.lastMove = null;
        sim.lastTrail = null;
      }

      const inCheck = isColorInCheck(nextState.board, nextState.turn);
      const kingCoord = inCheck ? findKingCoord(nextState.board, nextState.turn) : null;
      sim.checkedKingCoord = kingCoord;

      const over = detectGameOver(nextState, legal);
      if (over?.reason === 'checkmate') {
        sim.matedKingCoord = findKingCoord(nextState.board, nextState.turn);
        sim.stalemateKingCoord = null;
      } else if (over && over.winner === null) {
        sim.matedKingCoord = null;
        sim.stalemateKingCoord = findKingCoord(nextState.board, nextState.turn);
      } else {
        sim.matedKingCoord = null;
        sim.stalemateKingCoord = null;
      }
      return {legal, over};
    },
    [],
  );

  const spawnVfx = useCallback(
    (row: number, col: number, color: string, isBig = false) => {
      const metrics = getBoardMetrics(8, true);
      const flipped = playerColorRef.current === 'black';
      const v = boardToView(row, col, flipped);
      const c = tileCenter(metrics, v.vRow, v.vCol);
      simRef.current.ripples.push({
        x: c.x,
        y: c.y,
        radius: metrics.tileSize * 0.14,
        maxRadius: metrics.tileSize * 0.72,
        color,
        alpha: 0.85,
        ttl: 0.42,
        maxTtl: 0.42,
      });
      const count = isBig ? 16 : 10;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.35;
        const speed = 55 + Math.random() * 90;
        simRef.current.particles.push({
          x: c.x,
          y: c.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: isBig ? 4.5 : 3.5,
          color: i % 2 === 0 ? color : '#F5F2EB',
          ttl: 0.38 + Math.random() * 0.15,
          maxTtl: 0.53,
        });
      }
    },
    [],
  );

  const finishMatch = useCallback(
    (info: GameOverInfo, options?: {endQuipEvent?: BotQuipEvent}) => {
      cancelBotTimer();
      clearActiveHintOverlay();
      dismissBotDrawOffer();
      dismissDiegoNudge();
      clearDrawDeclineToast();
      setPendingPromo(null);
      setShowResignConfirm(false);
      setShowNotationExpanded(false);
      setShowPgnPreview(false);
      setShowMobilePgnDrawer(false);
      setShowMobilePgnPreview(false);
      richardClockRef.current.lastTickMs = null;
      setGameOver(info);

      if (!resultRecordedRef.current) {
        resultRecordedRef.current = true;
        const meta = getGameOverHeading(
          info,
          playerColorRef.current,
          botProfileRef.current.name,
        );
        onRecordResult(botIdRef.current, meta.outcome);
        const tip = getBotMatchMindsetTip(
          matchCounter + botStats.wins + botStats.draws + botStats.losses,
          lastTipRef.current,
        );
        lastTipRef.current = tip;
        setMatchTip(tip);
        if (meta.outcome === 'win') {
          triggerBotQuip(options?.endQuipEvent ?? 'playerWin');
          gameAudio.playVictoryFanfare();
        } else if (meta.outcome === 'loss') {
          triggerBotQuip(options?.endQuipEvent ?? 'botWin');
          gameAudio.playDefeatMotif();
        } else {
          triggerBotQuip(options?.endQuipEvent ?? 'draw');
          gameAudio.playConfirmSelect();
        }
      }
    },
    [
      botStats.draws,
      botStats.losses,
      botStats.wins,
      cancelBotTimer,
      clearActiveHintOverlay,
      clearDrawDeclineToast,
      dismissBotDrawOffer,
      dismissDiegoNudge,
      matchCounter,
      onRecordResult,
      triggerBotQuip,
    ],
  );

  const syncClockDisplay = useCallback(() => {
    const c = richardClockRef.current;
    setClockDisplay({
      playerClock: c.playerClock,
      botClock: c.botClock,
      delayRemaining: c.delayRemaining,
    });
  }, []);

  const recordClockSnapshot = useCallback((ply: number) => {
    const c = richardClockRef.current;
    const snap: RichardClockSnapshot = {
      ply,
      playerClock: clampClockSec(c.playerClock),
      botClock: clampClockSec(c.botClock),
    };
    const list = clockSnapshotsRef.current;
    if (list.length > 0 && list[list.length - 1].ply === ply) {
      list[list.length - 1] = snap;
    } else if (list.length > 0 && list[list.length - 1].ply > ply) {
      clockSnapshotsRef.current = list.filter((s) => s.ply < ply).concat(snap);
    } else {
      list.push(snap);
    }
  }, []);

  const handleTimeForfeit = useCallback(
    (flaggedColor: Color) => {
      if (gameOverRef.current || botIdRef.current !== 'richard') return;
      cancelBotTimer();
      simRef.current.moveAnim = null;
      simRef.current.pendingAfterMove = null;
      const stateNow = chessStateRef.current;
      const opponentColor = opposite(flaggedColor);
      const insufficient =
        !hasSufficientMatingMaterial(stateNow, opponentColor) ||
        isInsufficientMaterial(stateNow.board);
      if (insufficient) {
        finishMatch(
          {reason: 'timeout', winner: null},
          {endQuipEvent: 'draw'},
        );
      } else {
        const richardFlagged = flaggedColor === opposite(playerColorRef.current);
        finishMatch(
          {reason: 'timeout', winner: opponentColor},
          {endQuipEvent: richardFlagged ? 'flagLoss' : 'flagWin'},
        );
      }
    },
    [cancelBotTimer, finishMatch],
  );

  // Richard-only 100ms simple-delay ticking loop for the Player's clock
  // (Auto-pauses on blocking modals/drawers, promotions, tab hidden, or game over.)
  useEffect(() => {
    if (
      !isRichard ||
      Boolean(gameOver) ||
      isBlockingOverlayOpen ||
      showMobilePgnDrawer ||
      Boolean(pendingPromo) ||
      !isPageVisible
    ) {
      richardClockRef.current.lastTickMs = null;
      return;
    }

    const nowMs = () =>
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();

    richardClockRef.current.lastTickMs = nowMs();

    const intervalId = window.setInterval(() => {
      if (
        gameOverRef.current ||
        isBlockingRef.current ||
        botIdRef.current !== 'richard'
      ) {
        richardClockRef.current.lastTickMs = null;
        return;
      }

      const now = nowMs();
      const c = richardClockRef.current;
      const prev = c.lastTickMs ?? now;
      c.lastTickMs = now;

      const curTurn = chessStateRef.current.turn;
      const pColor = playerColorRef.current;

      // Only tick the Player's real-time clock on the Player's turn (once move anim finishes).
      // Richard's clock uses realistic simulated think-burn after selecting each move!
      if (curTurn !== pColor || simRef.current.moveAnim) {
        return;
      }

      if (c.delayOwner !== pColor) {
        c.delayOwner = pColor;
        c.delayRemaining = RICHARD_DELAY_SEC;
      }

      const dt = Math.min(0.25, Math.max(0, (now - prev) / 1000));
      if (dt <= 0) return;

      if (c.delayRemaining > 0) {
        const consumed = Math.min(c.delayRemaining, dt);
        c.delayRemaining = Math.max(0, c.delayRemaining - consumed);
        const overflow = dt - consumed;
        if (overflow > 0) {
          c.playerClock = Math.max(0, c.playerClock - overflow);
        }
      } else {
        c.playerClock = Math.max(0, c.playerClock - dt);
      }

      syncClockDisplay();

      if (c.playerClock <= 0) {
        handleTimeForfeit(pColor);
      }
    }, 100);

    return () => {
      window.clearInterval(intervalId);
      richardClockRef.current.lastTickMs = null;
    };
  }, [
    isRichard,
    gameOver,
    isBlockingOverlayOpen,
    showMobilePgnDrawer,
    pendingPromo,
    isPageVisible,
    handleTimeForfeit,
    syncClockDisplay,
  ]);

  const commitAnimatedMove = useCallback(
    (
      move: ChessMove,
      dropFrom?: {x: number; y: number; startLiftY: number},
    ) => {
      const sim = simRef.current;
      const prevState = chessStateRef.current;
      const movingPiece = prevState.board[move.fromRow][move.fromCol];
      if (!movingPiece) return;

      sim.drag.active = false;
      sim.drag.pressed = false;
      sim.activePointerId = null;
      sim.pointerDownOnPiece = false;
      sim.selectedSquare = null;
      sim.selectedMoves = [];
      clearActiveHintOverlay();
      setShowResignConfirm(false);

      // If the player plays a move while a bot draw offer is open, treat as implicit decline
      if (
        move.color === playerColorRef.current &&
        pendingBotDrawOfferRef.current
      ) {
        declineBotDrawOffer(prevState.history.length);
      }

      const isKnight = move.pieceType === 'knight';
      const durMs = dropFrom
        ? 95
        : move.isCastle
          ? 230
          : isKnight
            ? (getConfig('knightArcDurationMs') as number)
            : (getConfig('slideDurationMs') as number);

      if (move.isCapture) {
        gameAudio.playCoinPickup();
      } else if (move.isCastle || move.promotion) {
        gameAudio.playConfirmSelect();
      } else if (isKnight) {
        gameAudio.playFootstepStone();
      } else {
        gameAudio.playFootstepWood();
      }

      let castleRook: OpeningPieceAnim['castleRook'] = undefined;
      if (move.isCastle && move.rookFrom && move.rookTo) {
        const rook = prevState.board[move.rookFrom.row][move.rookFrom.col];
        if (rook) {
          castleRook = {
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
        ttl: 0.42,
      };

      sim.moveAnim = {
        pieceId: movingPiece.id,
        color: movingPiece.color,
        piece: movingPiece.type,
        fromRow: move.fromRow,
        fromCol: move.fromCol,
        toRow: move.toRow,
        toCol: move.toCol,
        elapsed: 0,
        duration: durMs / 1000,
        isKnight,
        isCapture: move.isCapture,
        fromX: dropFrom?.x,
        fromY: dropFrom?.y,
        startLiftY: dropFrom?.startLiftY,
        castleRook,
      };

      sim.pendingAfterMove = () => {
        const nextState = applyMove(prevState, move);
        chessStateRef.current = nextState;
        setChessState(nextState);
        const {over} = syncVisualsFromState(nextState, true);
        if (move.isCapture) {
          const capRow =
            move.isEnPassant && move.epCapturedCoord
              ? move.epCapturedCoord.row
              : move.toRow;
          const capCol =
            move.isEnPassant && move.epCapturedCoord
              ? move.epCapturedCoord.col
              : move.toCol;
          spawnVfx(
            capRow,
            capCol,
            BOARD_PALETTES[cosmeticsRef.current.boardPalette].captureRing,
          );
        } else if (move.isCastle || move.promotion) {
          spawnVfx(
            move.toRow,
            move.toCol,
            BOARD_PALETTES[cosmeticsRef.current.boardPalette].accentGold,
            true,
          );
        }
        if (move.isCheckmate) {
          const mated = findKingCoord(nextState.board, nextState.turn);
          if (mated) spawnVfx(mated.row, mated.col, '#E85E4A', true);
        } else if (move.isCheck) {
          gameAudio.playConfirmSelect();
        }

        // Track clean, blunder-free eval (bot's perspective) aligned 1:1 with ply index
        const activeBotColor = opposite(playerColorRef.current);
        const nextPly = nextState.history.length;
        const cleanBotEval = evaluatePosition(nextState, activeBotColor);
        if (evalHistoryRef.current.length > nextPly) {
          evalHistoryRef.current = evalHistoryRef.current.slice(0, nextPly);
        }
        evalHistoryRef.current.push(cleanBotEval);

        // Reset per-streak offer flag on any capture or pawn move
        const quietPlies = nextState.halfMoveClock;
        if (quietPlies === 0) {
          botOfferedInQuietStreakRef.current = false;
          botOfferedAtPlyRef.current = null;
        }

        if (over) {
          finishMatch(over);
          return;
        }

        // Richard-only simple delay clock turn handoff + Undo snapshot alignment
        if (botIdRef.current === 'richard') {
          const c = richardClockRef.current;
          c.delayOwner = nextState.turn;
          c.delayRemaining = RICHARD_DELAY_SEC;
          c.lastTickMs =
            typeof performance !== 'undefined' &&
            typeof performance.now === 'function'
              ? performance.now()
              : Date.now();
          recordClockSnapshot(nextPly);
          syncClockDisplay();
        }

        // Evaluate bot-specific quirks, draw offers & signature easter eggs
        const currentBotId = botIdRef.current;
        const prevPly = prevState.history.length;
        const moveBaseSan = getBaseSan(move.san);
        const priorBaseHistory = prevState.history.map((h) => getBaseSan(h.san));
        let priorityQuipFired = false;

        // 1. Richard (1950): Polite Endgame Draw Offer (STRICTLY once per match)
        if (
          currentBotId === 'richard' &&
          move.color === activeBotColor &&
          nextState.turn === playerColorRef.current &&
          nextPly >= 70 &&
          !richardEndgameDrawOfferedRef.current &&
          !richardEndgameDrawDeclinedRef.current &&
          !pendingBotDrawOfferRef.current &&
          quietPlies >= 10
        ) {
          const lastTenEvals = evalHistoryRef.current.slice(-10);
          const evalNearEqual =
            lastTenEvals.length === 10 &&
            lastTenEvals.every((val) => Math.abs(val) <= 40);
          if (evalNearEqual) {
            pendingBotDrawOfferRef.current = true;
            setPendingBotDrawOffer(true);
            richardEndgameDrawOfferedRef.current = true;
            botOfferedInQuietStreakRef.current = true;
            botOfferedAtPlyRef.current = nextPly;
            triggerBotQuip('endgameDrawOffer', {ply: nextPly});
            priorityQuipFired = true;
            if (!move.isCheck) {
              gameAudio.playConfirmSelect();
            }
          }
        }

        // 2. Signature once-per-match Easter Eggs (bypass 4-ply cooldown)
        if (!priorityQuipFired && move.color === activeBotColor) {
          if (currentBotId === 'richard') {
            // Sideline Easter Egg: Qd3 in Sicilian (ply <= 10) OR a4 in Grand Prix (ply <= 12)
            if (!richardSidelineEggFiredRef.current) {
              const e4Idx = priorBaseHistory.findIndex(
                (s, i) => i % 2 === 0 && s === 'e4',
              );
              const blackPlayedC5AfterE4 =
                e4Idx !== -1 &&
                priorBaseHistory.some(
                  (s, i) => i > e4Idx && i % 2 === 1 && s === 'c5',
                );
              const isSicilianQd3 =
                nextPly <= 10 && moveBaseSan === 'Qd3' && blackPlayedC5AfterE4;

              const whiteMoves = priorBaseHistory.filter((_, i) => i % 2 === 0);
              const blackMoves = priorBaseHistory.filter((_, i) => i % 2 === 1);
              const isGrandPrixA4 =
                nextPly <= 12 &&
                moveBaseSan === 'a4' &&
                whiteMoves.includes('e4') &&
                blackMoves.includes('c5') &&
                whiteMoves.includes('Nc3') &&
                whiteMoves.includes('f4');

              if (isSicilianQd3 || isGrandPrixA4) {
                richardSidelineEggFiredRef.current = true;
                triggerBotQuip('easterEggSideline', {ply: nextPly});
                priorityQuipFired = true;
              }
            }

            // Long Endgame Easter Egg: entering ply 70 (works whether Richard is White or Black)
            if (
              !priorityQuipFired &&
              !richardLongEndgameEggFiredRef.current &&
              !richardEndgameDrawOfferedRef.current &&
              (prevPly === 70 || nextPly === 70)
            ) {
              richardLongEndgameEggFiredRef.current = true;
              triggerBotQuip('easterEggLongEndgame', {ply: nextPly});
              priorityQuipFired = true;
            }
          } else if (currentBotId === 'strongest') {
            // Tony Flank-Pawn Swagger Easter Egg: h4 pawn push before move 15 (ply < 30)
            if (
              !tonyH4EggFiredRef.current &&
              nextPly < 30 &&
              move.pieceType === 'pawn' &&
              !move.isCapture &&
              moveBaseSan === 'h4'
            ) {
              tonyH4EggFiredRef.current = true;
              triggerBotQuip('easterEggFlankPawn', {ply: nextPly});
              priorityQuipFired = true;
            }
          } else if (currentBotId === 'diego') {
            // Diego Smith-Morra Gambit Easter Egg: exact 1. e4 c5 2. d4 cxd4 3. c3
            const isSmithMorra =
              !diegoMorraEggFiredRef.current &&
              priorBaseHistory.length === 4 &&
              priorBaseHistory[0] === 'e4' &&
              priorBaseHistory[1] === 'c5' &&
              priorBaseHistory[2] === 'd4' &&
              priorBaseHistory[3] === 'cxd4' &&
              moveBaseSan === 'c3';

            if (isSmithMorra) {
              diegoMorraEggFiredRef.current = true;
              triggerBotQuip('easterEggSmithMorra', {ply: nextPly});
              priorityQuipFired = true;
            } else if (
              !diegoMiddlegameEggFiredRef.current &&
              nextPly >= 20 &&
              nextPly <= 30 &&
              !move.isCapture
            ) {
              diegoMiddlegameEggFiredRef.current = true;
              triggerBotQuip('easterEggMiddlegameCalc', {ply: nextPly});
              priorityQuipFired = true;
            }
          } else if (currentBotId === 'lloyd') {
            // Lloyd Bird Opening Easter Egg: post-move ply === 1, White plays 1. f4
            if (
              !lloydBirdEggFiredRef.current &&
              nextPly === 1 &&
              move.color === 'white' &&
              moveBaseSan === 'f4'
            ) {
              lloydBirdEggFiredRef.current = true;
              triggerBotQuip('easterEggLloydBird', {ply: nextPly});
              priorityQuipFired = true;
            } else if (
              // Lloyd Classical Dutch Easter Egg: post-move ply === 2, Black plays 1... f5 vs non-1. e4
              !lloydDutchEggFiredRef.current &&
              nextPly === 2 &&
              move.color === 'black' &&
              moveBaseSan === 'f5' &&
              priorBaseHistory[0] !== 'e4'
            ) {
              lloydDutchEggFiredRef.current = true;
              triggerBotQuip('easterEggLloydDutch', {ply: nextPly});
              priorityQuipFired = true;
            } else if (!lloydThreePawnsEggFiredRef.current && nextPly <= 8) {
              // Lloyd Three Pawns Attack Easter Egg: pawns on f4, e4, and d4 simultaneously at post-move ply <= 8
              const pd4 = nextState.board[4][3];
              const pe4 = nextState.board[4][4];
              const pf4 = nextState.board[4][5];
              if (
                pd4 &&
                pd4.color === activeBotColor &&
                pd4.type === 'pawn' &&
                pe4 &&
                pe4.color === activeBotColor &&
                pe4.type === 'pawn' &&
                pf4 &&
                pf4.color === activeBotColor &&
                pf4.type === 'pawn'
              ) {
                lloydThreePawnsEggFiredRef.current = true;
                triggerBotQuip('easterEggLloydThreePawns', {ply: nextPly});
                priorityQuipFired = true;
              }
            }
            // Lloyd King's Gambit transposition vs. From's Gambit: 1. f4 e5 2. e4
            if (
              !priorityQuipFired &&
              !lloydKingsGambitEggFiredRef.current &&
              move.color === 'white' &&
              moveBaseSan === 'e4' &&
              priorBaseHistory.length === 2 &&
              priorBaseHistory[0] === 'f4' &&
              priorBaseHistory[1] === 'e5'
            ) {
              lloydKingsGambitEggFiredRef.current = true;
              triggerBotQuip('easterEggLloydKingsGambit', {ply: nextPly});
              priorityQuipFired = true;
            }
            // Lloyd Muzio Gambit castling: 1. f4 e5 2. e4 exf4 3. Bc4 g5 4. Nf3 g4 5. O-O
            if (
              !priorityQuipFired &&
              !lloydMuzioEggFiredRef.current &&
              move.color === 'white' &&
              moveBaseSan === 'O-O' &&
              priorBaseHistory.length === 8 &&
              priorBaseHistory[0] === 'f4' &&
              priorBaseHistory[1] === 'e5' &&
              priorBaseHistory[2] === 'e4' &&
              priorBaseHistory[3] === 'exf4' &&
              priorBaseHistory[4] === 'Bc4' &&
              priorBaseHistory[5] === 'g5' &&
              priorBaseHistory[6] === 'Nf3' &&
              priorBaseHistory[7] === 'g4'
            ) {
              lloydMuzioEggFiredRef.current = true;
              triggerBotQuip('easterEggLloydMuzio', {ply: nextPly});
              priorityQuipFired = true;
            }
            // Lloyd Blackmar-Diemer Fritz Attack 5. f3 OR Rasa-Studier Caro-Kann 4. f3
            if (
              !priorityQuipFired &&
              !lloydBdgRasaEggFiredRef.current &&
              move.color === 'white' &&
              moveBaseSan === 'f3'
            ) {
              const isFritzAttack5f3 =
                priorBaseHistory.length === 8 &&
                priorBaseHistory[0] === 'e4' &&
                priorBaseHistory[1] === 'd5' &&
                priorBaseHistory[2] === 'd4' &&
                priorBaseHistory[3] === 'dxe4' &&
                priorBaseHistory[4] === 'Nc3' &&
                priorBaseHistory[5] === 'Nf6' &&
                priorBaseHistory[6] === 'Bc4';
              const isRasaStudier4f3 =
                priorBaseHistory.length === 6 &&
                priorBaseHistory[0] === 'e4' &&
                priorBaseHistory[1] === 'c6' &&
                priorBaseHistory[2] === 'd4' &&
                priorBaseHistory[3] === 'd5' &&
                priorBaseHistory[4] === 'Nc3' &&
                priorBaseHistory[5] === 'dxe4';

              if (isFritzAttack5f3 || isRasaStudier4f3) {
                lloydBdgRasaEggFiredRef.current = true;
                triggerBotQuip('easterEggLloydBdgRasa', {ply: nextPly});
                priorityQuipFired = true;
              }
            }
            // Lloyd Lemberger Countergambit: 1. e4 d5 2. d4 dxe4 3. Nc3/f3 e5
            if (
              !priorityQuipFired &&
              !lloydLembergerEggFiredRef.current &&
              move.color === 'black' &&
              moveBaseSan === 'e5' &&
              priorBaseHistory.length === 5 &&
              priorBaseHistory[0] === 'e4' &&
              priorBaseHistory[1] === 'd5' &&
              priorBaseHistory[2] === 'd4' &&
              priorBaseHistory[3] === 'dxe4' &&
              (priorBaseHistory[4] === 'Nc3' ||
                priorBaseHistory[4] === 'f3')
            ) {
              lloydLembergerEggFiredRef.current = true;
              triggerBotQuip('easterEggLloydLemberger', {ply: nextPly});
              priorityQuipFired = true;
            }
          }
        }

        // 3. Trigger lightweight event-based bot personality quips (4-ply cooldown)
        if (!priorityQuipFired) {
          const isNonPawnCapture =
            move.isCapture &&
            Boolean(move.capturedType && move.capturedType !== 'pawn');
          if (move.color === activeBotColor) {
            let tonySwindleEligible = false;
            if (
              currentBotId === 'strongest' &&
              tonySwindleCountRef.current < 2
            ) {
              const bal = computeMaterialBalance(nextState);
              const botMat =
                activeBotColor === 'white' ? bal.whitePoints : bal.blackPoints;
              const playerMat =
                playerColorRef.current === 'white'
                  ? bal.whitePoints
                  : bal.blackPoints;
              tonySwindleEligible = playerMat - botMat >= 3;
            }

            if (tonySwindleEligible) {
              if (triggerBotQuip('botDownMaterial', {ply: nextPly})) {
                tonySwindleCountRef.current += 1;
              }
            } else if (move.isCheck) {
              triggerBotQuip('botCheck', {ply: nextPly});
            } else if (isNonPawnCapture) {
              triggerBotQuip('botCapture', {ply: nextPly});
            }
          } else if (isNonPawnCapture) {
            triggerBotQuip('playerBigCapture', {ply: nextPly});
          }
        }

        // 4. Generic Bot-Initiated Draw Offer (skipped for Richard, who uses his once-per-match polite endgame offer)
        if (
          currentBotId !== 'richard' &&
          move.color === activeBotColor &&
          nextState.turn === playerColorRef.current &&
          (nextState.fullMoveNumber > 20 || nextPly >= 40) &&
          nextPly >= botDrawCooldownUntilPlyRef.current &&
          !pendingBotDrawOfferRef.current &&
          !botOfferedInQuietStreakRef.current &&
          quietPlies >= 24
        ) {
          const windowStart = Math.max(0, evalHistoryRef.current.length - 25);
          const recentQuietEvals = evalHistoryRef.current.slice(windowStart);
          const evalIsFlat =
            recentQuietEvals.length >= 24 &&
            recentQuietEvals.every((val) => Math.abs(val) <= 35);
          if (evalIsFlat || isDeadDrawLike(nextState)) {
            pendingBotDrawOfferRef.current = true;
            setPendingBotDrawOffer(true);
            botOfferedInQuietStreakRef.current = true;
            botOfferedAtPlyRef.current = nextPly;
            if (!move.isCheck) {
              gameAudio.playConfirmSelect();
            }
          }
        }
      };
    },
    [
      clearActiveHintOverlay,
      declineBotDrawOffer,
      finishMatch,
      recordClockSnapshot,
      spawnVfx,
      syncClockDisplay,
      syncVisualsFromState,
      triggerBotQuip,
    ],
  );

  // Schedule bot move cleanly when it is the bot's turn so "Thinking..." paints immediately
  // and Undo/Reset/Resign/Draw/Back can always cancel cleanly without freezing the UI.
  useEffect(() => {
    if (gameOver || pendingPromo || isBlockingOverlayOpen) return;
    if (chessState.turn === playerColor) return;
    if (simRef.current.moveAnim) return;

    const botTurnState = chessState;
    const activeBotId = botId;
    const currentPly = botTurnState.history.length;

    // Hold Diego's reply while waiting for player's Blunder Nudge decision!
    if (
      activeBotId === 'diego' &&
      diegoPendingNudgeRef.current !== null &&
      diegoPendingNudgeRef.current.ply === currentPly
    ) {
      setIsBotThinking(false);
      setThinkingDepth(null);
      return;
    }

    const gen = ++searchGenRef.current;
    const isStale = () =>
      gen !== searchGenRef.current ||
      Boolean(gameOverRef.current) ||
      chessStateRef.current !== botTurnState ||
      chessStateRef.current.turn === playerColorRef.current;

    // --- DIEGO (1950): Non-blocking Blunder Nudge check before replying ---
    const shouldCheckDiegoNudge =
      activeBotId === 'diego' &&
      currentPly >= 1 &&
      diegoPlayOnApprovedPlyRef.current !== currentPly &&
      diegoNudgeCheckedPlyRef.current !== currentPly &&
      lastNudgePlyRef.current !== currentPly &&
      currentPly >= diegoNudgeCooldownUntilPlyRef.current;

    if (shouldCheckDiegoNudge) {
      setIsBotThinking(true);
      setThinkingDepth(null);
      botTimerRef.current = window.setTimeout(() => {
        botTimerRef.current = null;
        if (isStale()) return;

        // Rebuild position immediately before player's move
        let preMoveState = createStandardGame();
        for (let i = 0; i < currentPly - 1; i++) {
          preMoveState = applyMove(preMoveState, botTurnState.history[i].move);
        }
        const preEval = evaluateForBlunderNudge(
          preMoveState,
          playerColorRef.current,
          preMoveState.positionCounts,
        );

        botTimerRef.current = window.setTimeout(() => {
          botTimerRef.current = null;
          if (isStale()) return;

          const postEval = evaluateForBlunderNudge(
            botTurnState,
            playerColorRef.current,
            botTurnState.positionCounts,
          );
          diegoNudgeCheckedPlyRef.current = currentPly;

          const droppedHard = postEval <= preEval - 250;
          const notAlreadyLost = preEval > -600;
          const eligible =
            droppedHard &&
            notAlreadyLost &&
            lastNudgePlyRef.current !== currentPly &&
            currentPly >= diegoNudgeCooldownUntilPlyRef.current;

          if (eligible) {
            lastNudgePlyRef.current = currentPly;
            const nudgeLine =
              pickBotQuip('diego', 'blunderNudge', lastQuipLineRef.current) ??
              'Whoa, hold on—you sure about that one? Take it back if you want.';
            diegoPendingNudgeRef.current = {ply: currentPly, text: nudgeLine};
            setDiegoPendingNudge({ply: currentPly, text: nudgeLine});
            setIsBotThinking(false);
            setThinkingDepth(null);
            triggerBotQuip('blunderNudge', {forcedLine: nudgeLine});
            return;
          }

          // Re-run bot turn effect so Diego uses the existing Opening Book path (ply < 12) before falling back to search
          setDiegoResumeSeq((n) => n + 1);
        }, 0);
      }, 24);

      return () => {
        if (gen === searchGenRef.current) {
          searchGenRef.current += 1;
        }
        if (botTimerRef.current !== null) {
          window.clearTimeout(botTimerRef.current);
          botTimerRef.current = null;
        }
        setIsBotThinking(false);
        setThinkingDepth(null);
      };
    }

    // --- RICHARD (1950): Clock-driven 3-tier strength + simulated think burn + polite mate resign ---
    if (activeBotId === 'richard') {
      const richardClock = richardClockRef.current.botClock;
      const inLightTrouble = isRichardTimeScramble(richardClock);
      const inHeavyScramble = richardClock < RICHARD_CRITICAL_CLOCK_SEC;
      setRichardInTimeScramble(inLightTrouble);
      setIsBotThinking(true);
      setThinkingDepth(null);

      // Pause real-time player clock & show Richard's active 3s delay while he thinks
      richardClockRef.current.delayOwner = opposite(playerColorRef.current);
      richardClockRef.current.delayRemaining = RICHARD_DELAY_SEC;
      syncClockDisplay();

      const nowMs = () =>
        typeof performance !== 'undefined' && typeof performance.now === 'function'
          ? performance.now()
          : Date.now();
      const targetVisualDelayMs = computeRichardVisualDelayMs(richardClock);
      const searchStartMs = nowMs();

      botTimerRef.current = window.setTimeout(() => {
        botTimerRef.current = null;
        if (isStale()) return;

        // Always check unstoppable mate-in-1 for opponent BEFORE playing a hopeless move (all 3 tiers)
        if (isUnstoppableMateInOneForOpponent(botTurnState)) {
          botTimerRef.current = window.setTimeout(() => {
            botTimerRef.current = null;
            if (isStale()) return;
            finishMatch(
              {reason: 'resignation', winner: playerColorRef.current},
              {endQuipEvent: 'resignMate'},
            );
          }, 220);
          return;
        }

        // Fire one-time timeTrouble line if clock is already below 2:00
        if (inLightTrouble && !richardTimeScrambleFiredRef.current) {
          richardTimeScrambleFiredRef.current = true;
          lastQuipPlyRef.current = currentPly + 1;
          triggerBotQuip('timeTrouble');
        }

        const applyBurnAndMove = (chosen: ChessMove | null, isBookMove = false) => {
          if (isStale()) return;
          setIsBotThinking(false);
          setThinkingDepth(null);

          if (!chosen) {
            const over = detectGameOver(botTurnState);
            if (over) finishMatch(over);
            return;
          }

          // Opening book moves deduct only 0–1s (pure muscle memory); out-of-book uses strict 3.0s Simple Delay math
          const curBotClock = richardClockRef.current.botClock;
          const mainBurn = isBookMove
            ? Math.random() < 0.5
              ? 0
              : 1
            : Math.max(
                0,
                computeRichardSimulatedThinkSec(currentPly, curBotClock) -
                  RICHARD_DELAY_SEC,
              );
          const nextBotClock = Math.max(0, curBotClock - mainBurn);
          richardClockRef.current.botClock = nextBotClock;

          const droppedLowNow = nextBotClock < RICHARD_LOW_CLOCK_SEC;
          setRichardInTimeScramble(droppedLowNow);
          if (droppedLowNow && !richardTimeScrambleFiredRef.current) {
            richardTimeScrambleFiredRef.current = true;
            lastQuipPlyRef.current = currentPly + 1;
            triggerBotQuip('timeTrouble');
          }

          if (nextBotClock <= 0) {
            richardClockRef.current.delayRemaining = 0;
            syncClockDisplay();
            handleTimeForfeit(opposite(playerColorRef.current));
            return;
          }

          syncClockDisplay();
          commitAnimatedMove(chosen);
        };

        // --- WEIGHTED OPENING BOOK (ply < 12; zero engine search on book hit) ---
        if (currentPly < OPENING_BOOK_MAX_PLY) {
          const bookMove = lookupOpeningBookMove(
            activeBotId,
            botTurnState,
            currentPly,
            simRef.current.allLegal,
          );
          if (bookMove) {
            const targetBookDelayMs = 250 + Math.random() * 100; // "Instant Book" 250–350ms
            const elapsedMs = nowMs() - searchStartMs;
            const remainingBookWaitMs = Math.max(
              0,
              targetBookDelayMs - elapsedMs,
            );
            botTimerRef.current = window.setTimeout(() => {
              botTimerRef.current = null;
              applyBurnAndMove(bookMove, true);
            }, remainingBookWaitMs);
            return;
          }
        }

        const searchOpts = inHeavyScramble
          ? {
              timeBudgetMs: 1400,
              maxDepth: 6,
              candidateWindowCp: 30,
              onePlyShallowerChance: 0.08,
              enableBlunderGuard: true,
            }
          : inLightTrouble
            ? {
                timeBudgetMs: 1400,
                maxDepth: 6,
                candidateWindowCp: 20,
                onePlyShallowerChance: 0,
                enableBlunderGuard: true,
              }
            : {
                timeBudgetMs: 1400,
                maxDepth: 6,
                candidateWindowCp: 0,
                onePlyShallowerChance: 0,
                enableBlunderGuard: false,
              };

        void pickStrongestMoveAsync(botTurnState, botTurnState.positionCounts, {
          isCancelled: isStale,
          onDepthComplete: (depth) => {
            if (!isStale()) {
              setThinkingDepth(depth);
            }
          },
          ...searchOpts,
        }).then((chosen) => {
          if (isStale()) return;
          const elapsedMs = nowMs() - searchStartMs;
          const remainingWaitMs = Math.max(0, targetVisualDelayMs - elapsedMs);

          if (remainingWaitMs > 12) {
            botTimerRef.current = window.setTimeout(() => {
              botTimerRef.current = null;
              applyBurnAndMove(chosen);
            }, remainingWaitMs);
          } else {
            applyBurnAndMove(chosen);
          }
        });
      }, inLightTrouble ? 20 : 35);

      return () => {
        if (gen === searchGenRef.current) {
          searchGenRef.current += 1;
        }
        if (botTimerRef.current !== null) {
          window.clearTimeout(botTimerRef.current);
          botTimerRef.current = null;
        }
        setIsBotThinking(false);
        setThinkingDepth(null);
      };
    }

    // --- WEIGHTED OPENING BOOK (ply < 12; zero engine search on book hit) ---
    if (currentPly < OPENING_BOOK_MAX_PLY) {
      const moveSans =
        activeBotId === 'lloyd'
          ? botTurnState.history.map((h) => getBaseSan(h.san))
          : undefined;
      const bookMove = lookupOpeningBookMove(
        activeBotId,
        botTurnState,
        currentPly,
        simRef.current.allLegal,
        moveSans,
      );
      if (bookMove) {
        const bookDelayMs =
          activeBotId === 'strongest'
            ? 450 + Math.random() * 250 // Tony brisk table tempo: 450–700ms
            : activeBotId === 'diego'
              ? 500 + Math.random() * 200 // Diego opening book: 500–700ms
              : activeBotId === 'lloyd'
                ? 550 + Math.random() * 300 // Lloyd natural brisk tempo: 550–850ms
                : 500 + Math.random() * 400;
        setIsBotThinking(true);
        setThinkingDepth(null);
        botTimerRef.current = window.setTimeout(() => {
          botTimerRef.current = null;
          if (isStale()) {
            if (gen === searchGenRef.current) {
              setIsBotThinking(false);
              setThinkingDepth(null);
            }
            return;
          }
          setIsBotThinking(false);
          setThinkingDepth(null);
          commitAnimatedMove(bookMove);
        }, bookDelayMs);

        return () => {
          if (gen === searchGenRef.current) {
            searchGenRef.current += 1;
          }
          if (botTimerRef.current !== null) {
            window.clearTimeout(botTimerRef.current);
            botTimerRef.current = null;
          }
          setIsBotThinking(false);
          setThinkingDepth(null);
        };
      }
    }

    const delayMs =
      activeBotId === 'strongest' ||
      activeBotId === 'diego' ||
      activeBotId === 'lloyd'
        ? 40
        : activeBotId === 'tournament_tactician'
          ? 140 + Math.floor(Math.random() * 80)
          : activeBotId === 'club_challenger'
            ? 150 + Math.floor(Math.random() * 80)
            : activeBotId === 'tactical_learner'
              ? 380 + Math.floor(Math.random() * 160)
              : 450 + Math.floor(Math.random() * 200);
    setIsBotThinking(true);
    setThinkingDepth(null);

    const nowMs = () =>
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    const moveCycleStartMs = nowMs();

    botTimerRef.current = window.setTimeout(() => {
      botTimerRef.current = null;
      if (isStale()) {
        if (gen === searchGenRef.current) {
          setIsBotThinking(false);
          setThinkingDepth(null);
        }
        return;
      }

      if (activeBotId === 'strongest' || activeBotId === 'diego') {
        const prevRec =
          botTurnState.history.length > 0
            ? botTurnState.history[botTurnState.history.length - 1]
            : null;
        const respondingToCaptureOrCheck = Boolean(
          prevRec && (prevRec.move.isCapture || prevRec.move.isCheck),
        );
        const tonyTargetDelayMs = 450 + Math.random() * 250; // 450–700ms

        setIsBotThinking(true);
        setThinkingDepth(null);
        void pickStrongestMoveAsync(botTurnState, botTurnState.positionCounts, {
          isCancelled: isStale,
          onDepthComplete: (depth) => {
            if (!isStale()) {
              setThinkingDepth(depth);
            }
          },
          timeBudgetMs: 1400,
          maxDepth: 6,
        }).then((chosen) => {
          if (isStale()) return;

          const finishWithMove = () => {
            if (isStale()) return;
            setIsBotThinking(false);
            setThinkingDepth(null);
            if (chosen) {
              commitAnimatedMove(chosen);
            } else {
              const over = detectGameOver(botTurnState);
              if (over) finishMatch(over);
            }
          };

          const elapsedMs = nowMs() - moveCycleStartMs;
          let targetDelayMs = 0;
          if (activeBotId === 'strongest') {
            targetDelayMs = tonyTargetDelayMs;
          } else if (
            activeBotId === 'diego' &&
            currentPly >= 10 &&
            chosen &&
            (chosen.isCapture || chosen.isCheck || respondingToCaptureOrCheck)
          ) {
            targetDelayMs = 1300 + Math.random() * 700; // 1300–2000ms deep think
          }

          const remainingWaitMs = Math.max(0, targetDelayMs - elapsedMs);
          if (remainingWaitMs > 12) {
            botTimerRef.current = window.setTimeout(() => {
              botTimerRef.current = null;
              finishWithMove();
            }, remainingWaitMs);
          } else {
            finishWithMove();
          }
        });
        return;
      }

      const chosen = pickBotMove(
        botTurnState,
        activeBotId,
        botTurnState.positionCounts,
      );
      if (isStale()) return;

      const finishSyncMove = () => {
        if (isStale()) return;
        setIsBotThinking(false);
        setThinkingDepth(null);
        if (chosen) {
          commitAnimatedMove(chosen);
        } else {
          const over = detectGameOver(botTurnState);
          if (over) finishMatch(over);
        }
      };

      if (activeBotId === 'lloyd') {
        const lloydTargetDelayMs = 550 + Math.random() * 300; // 550–850ms natural brisk pacing
        const elapsedMs = nowMs() - moveCycleStartMs;
        const remainingWaitMs = Math.max(0, lloydTargetDelayMs - elapsedMs);
        if (remainingWaitMs > 12) {
          botTimerRef.current = window.setTimeout(() => {
            botTimerRef.current = null;
            finishSyncMove();
          }, remainingWaitMs);
          return;
        }
      }

      finishSyncMove();
    }, delayMs);

    return () => {
      if (gen === searchGenRef.current) {
        searchGenRef.current += 1;
      }
      if (botTimerRef.current !== null) {
        window.clearTimeout(botTimerRef.current);
        botTimerRef.current = null;
      }
      setIsBotThinking(false);
      setThinkingDepth(null);
    };
  }, [
    botId,
    chessState,
    playerColor,
    gameOver,
    pendingPromo,
    isBlockingOverlayOpen,
    diegoResumeSeq,
    commitAnimatedMove,
    finishMatch,
    handleTimeForfeit,
    syncClockDisplay,
    triggerBotQuip,
  ]);

  // Also ensure Undo / Reset cleanly handles animation cancellation
  const startNewGame = useCallback(
    (nextColor: Color) => {
      cancelBotTimer();
      resultRecordedRef.current = false;
      setMatchDate(new Date());
      const fresh = createStandardGame();
      chessStateRef.current = fresh;
      playerColorRef.current = nextColor;
      setPlayerColor(nextColor);
      setChessState(fresh);
      setGameOver(null);
      setPendingPromo(null);
      setShowResignConfirm(false);
      setShowNotationExpanded(false);
      setShowPgnPreview(false);
      setShowMobilePgnDrawer(false);
      setShowMobilePgnPreview(false);
      setPgnCopyStatus('idle');
      setPgnDownloadSaved(false);
      clearActiveHintOverlay();
      hintCacheRef.current.clear();
      hintsUsedRef.current = 0;
      setHintsUsed(0);
      resetDrawTracking(fresh, nextColor);
      resetPersonalityRefs();
      dismissDiegoNudge();
      lastNudgePlyRef.current = -1;
      diegoNudgeCooldownUntilPlyRef.current = 0;
      diegoNudgeCooldownSetAtPlyRef.current = null;
      diegoPlayOnApprovedPlyRef.current = -1;
      diegoNudgeCheckedPlyRef.current = -1;
      richardTimeScrambleFiredRef.current = false;
      setRichardInTimeScramble(false);
      richardClockRef.current = {
        playerClock: RICHARD_INITIAL_CLOCK_SEC,
        botClock: RICHARD_INITIAL_CLOCK_SEC,
        delayRemaining: RICHARD_DELAY_SEC,
        delayOwner: null,
        lastTickMs: null,
      };
      clockSnapshotsRef.current = [
        {
          ply: 0,
          playerClock: RICHARD_INITIAL_CLOCK_SEC,
          botClock: RICHARD_INITIAL_CLOCK_SEC,
        },
      ];
      setClockDisplay({
        playerClock: RICHARD_INITIAL_CLOCK_SEC,
        botClock: RICHARD_INITIAL_CLOCK_SEC,
        delayRemaining: RICHARD_DELAY_SEC,
      });
      setMatchCounter((n) => n + 1);

      const sim = simRef.current;
      sim.moveAnim = null;
      sim.pendingAfterMove = null;
      sim.ripples = [];
      sim.particles = [];
      sim.cursor = {row: nextColor === 'black' ? 1 : 6, col: 4, visible: false};
      syncVisualsFromState(fresh, false);
      triggerBotQuip('matchStart');
    },
    [
      cancelBotTimer,
      clearActiveHintOverlay,
      dismissDiegoNudge,
      resetDrawTracking,
      resetPersonalityRefs,
      syncVisualsFromState,
      triggerBotQuip,
    ],
  );

  // Undo reverts a full move pair back to the player's turn (cancels any active bot thinking!)
  // Special Boss Rule: Tony (strongest, 1950) enforces "No Takebacks" — never reverts moves or cancels thinking!
  const handleUndo = useCallback(() => {
    if (gameOverRef.current) return;
    if (botIdRef.current === 'strongest') {
      gameAudio.playErrorBuzz();
      triggerBotQuip('undoBlocked');
      return;
    }
    cancelBotTimer();
    const sim = simRef.current;
    sim.moveAnim = null;
    sim.pendingAfterMove = null;
    setPendingPromo(null);
    clearActiveHintOverlay();
    setShowResignConfirm(false);
    dismissBotDrawOffer();
    dismissDiegoNudge();
    clearDrawDeclineToast();

    const cur = chessStateRef.current;
    const pColor = playerColorRef.current;
    if (cur.history.length === 0) {
      gameAudio.playErrorBuzz();
      return;
    }

    // Rewind to the player's previous turn
    let keepCount = cur.history.length;
    if (cur.turn === pColor) {
      // Player moved, bot replied -> rewind 2 plies if possible
      if (keepCount >= 2) {
        keepCount -= 2;
      } else {
        // Playing Black after bot's White move 1 -> cannot undo before White's opening
        gameAudio.playErrorBuzz();
        return;
      }
    } else {
      // Player just moved and bot is thinking -> rewind 1 ply
      keepCount -= 1;
    }

    const activeBotColor = opposite(pColor);
    let rebuilt = createStandardGame();
    const rebuiltEvals: number[] = [evaluatePosition(rebuilt, activeBotColor)];
    for (let i = 0; i < keepCount; i++) {
      rebuilt = applyMove(rebuilt, cur.history[i].move);
      rebuiltEvals.push(evaluatePosition(rebuilt, activeBotColor));
    }

    // Restore aligned clean eval history & unwind draw-offer streak/cooldown flags
    evalHistoryRef.current = rebuiltEvals;
    if (
      rebuilt.halfMoveClock === 0 ||
      (botOfferedAtPlyRef.current !== null && keepCount < botOfferedAtPlyRef.current)
    ) {
      botOfferedInQuietStreakRef.current = false;
      botOfferedAtPlyRef.current = null;
    }
    if (
      botDrawCooldownSetAtPlyRef.current !== null &&
      keepCount < botDrawCooldownSetAtPlyRef.current
    ) {
      botDrawCooldownUntilPlyRef.current = 0;
      botDrawCooldownSetAtPlyRef.current = null;
    }
    if (
      playerDrawCooldownSetAtPlyRef.current !== null &&
      keepCount < playerDrawCooldownSetAtPlyRef.current
    ) {
      playerDrawCooldownUntilPlyRef.current = 0;
      playerDrawCooldownSetAtPlyRef.current = null;
      setPlayerDrawCooldownUntilPly(0);
    }

    // Keep Diego blunder-nudge state consistent across Undo
    diegoNudgeCheckedPlyRef.current = -1;
    diegoPlayOnApprovedPlyRef.current = -1;
    if (lastNudgePlyRef.current > keepCount) {
      lastNudgePlyRef.current = -1;
    }
    if (
      diegoNudgeCooldownSetAtPlyRef.current !== null &&
      keepCount < diegoNudgeCooldownSetAtPlyRef.current
    ) {
      diegoNudgeCooldownUntilPlyRef.current = 0;
      diegoNudgeCooldownSetAtPlyRef.current = null;
    }

    // Restore Richard clock snapshot aligned cleanly with rewound ply count (clamped to [0, 720])
    if (botIdRef.current === 'richard') {
      const snaps = clockSnapshotsRef.current;
      let restored: RichardClockSnapshot = {
        ply: 0,
        playerClock: RICHARD_INITIAL_CLOCK_SEC,
        botClock: RICHARD_INITIAL_CLOCK_SEC,
      };
      for (let i = snaps.length - 1; i >= 0; i--) {
        if (snaps[i].ply <= keepCount) {
          restored = snaps[i];
          break;
        }
      }
      clockSnapshotsRef.current = snaps.filter((s) => s.ply <= keepCount);
      if (
        clockSnapshotsRef.current.length === 0 ||
        clockSnapshotsRef.current[clockSnapshotsRef.current.length - 1].ply !==
          keepCount
      ) {
        clockSnapshotsRef.current.push({
          ply: keepCount,
          playerClock: clampClockSec(restored.playerClock),
          botClock: clampClockSec(restored.botClock),
        });
      }
      const nextPClock = clampClockSec(restored.playerClock);
      const nextBClock = clampClockSec(restored.botClock);
      richardClockRef.current = {
        playerClock: nextPClock,
        botClock: nextBClock,
        delayRemaining: RICHARD_DELAY_SEC,
        delayOwner: rebuilt.turn,
        lastTickMs:
          typeof performance !== 'undefined' &&
          typeof performance.now === 'function'
            ? performance.now()
            : Date.now(),
      };
      setClockDisplay({
        playerClock: nextPClock,
        botClock: nextBClock,
        delayRemaining: RICHARD_DELAY_SEC,
      });
      const stillLow = isRichardTimeScramble(nextBClock);
      setRichardInTimeScramble(stillLow);
      if (!stillLow) {
        richardTimeScrambleFiredRef.current = false;
      }
    }

    chessStateRef.current = rebuilt;
    setChessState(rebuilt);
    syncVisualsFromState(rebuilt, true);
    gameAudio.playConfirmSelect();
  }, [
    cancelBotTimer,
    clearActiveHintOverlay,
    clearDrawDeclineToast,
    dismissBotDrawOffer,
    dismissDiegoNudge,
    syncVisualsFromState,
    triggerBotQuip,
  ]);

  // Diego "Take it back": reverts ONLY the player's single half-move so they immediately choose again
  const handleDiegoTakeItBack = useCallback(() => {
    if (gameOverRef.current || !diegoPendingNudgeRef.current) return;
    cancelBotTimer();
    const cur = chessStateRef.current;
    if (cur.history.length < 1) {
      dismissDiegoNudge();
      return;
    }

    const keepCount = cur.history.length - 1;
    const activeBotColor = opposite(playerColorRef.current);
    let rebuilt = createStandardGame();
    const rebuiltEvals: number[] = [evaluatePosition(rebuilt, activeBotColor)];
    for (let i = 0; i < keepCount; i++) {
      rebuilt = applyMove(rebuilt, cur.history[i].move);
      rebuiltEvals.push(evaluatePosition(rebuilt, activeBotColor));
    }

    evalHistoryRef.current = rebuiltEvals;
    if (
      rebuilt.halfMoveClock === 0 ||
      (botOfferedAtPlyRef.current !== null &&
        keepCount < botOfferedAtPlyRef.current)
    ) {
      botOfferedInQuietStreakRef.current = false;
      botOfferedAtPlyRef.current = null;
    }
    if (
      botDrawCooldownSetAtPlyRef.current !== null &&
      keepCount < botDrawCooldownSetAtPlyRef.current
    ) {
      botDrawCooldownUntilPlyRef.current = 0;
      botDrawCooldownSetAtPlyRef.current = null;
    }
    if (
      playerDrawCooldownSetAtPlyRef.current !== null &&
      keepCount < playerDrawCooldownSetAtPlyRef.current
    ) {
      playerDrawCooldownUntilPlyRef.current = 0;
      playerDrawCooldownSetAtPlyRef.current = null;
      setPlayerDrawCooldownUntilPly(0);
    }

    const sim = simRef.current;
    sim.moveAnim = null;
    sim.pendingAfterMove = null;
    setPendingPromo(null);
    clearActiveHintOverlay();
    dismissDiegoNudge();
    diegoNudgeCheckedPlyRef.current = -1;
    diegoPlayOnApprovedPlyRef.current = -1;

    chessStateRef.current = rebuilt;
    setChessState(rebuilt);
    syncVisualsFromState(rebuilt, true);
    gameAudio.playConfirmSelect();
  }, [cancelBotTimer, clearActiveHintOverlay, dismissDiegoNudge, syncVisualsFromState]);

  // Diego "Play on": dismisses nudge, starts 4-ply cooldown, and launches Diego's 1950 reply
  const handleDiegoPlayOn = useCallback(() => {
    const pending = diegoPendingNudgeRef.current;
    if (gameOverRef.current || !pending) return;
    gameAudio.playCrispClick();
    diegoNudgeCooldownUntilPlyRef.current = pending.ply + 4;
    diegoNudgeCooldownSetAtPlyRef.current = pending.ply;
    diegoPlayOnApprovedPlyRef.current = pending.ply;
    dismissDiegoNudge();
    triggerBotQuip('playOn');
    setDiegoResumeSeq((n) => n + 1);
  }, [dismissDiegoNudge, triggerBotQuip]);

  const handleToggleHintBudget = useCallback(() => {
    if (botIdRef.current === 'strongest') return;
    gameAudio.playCrispClick();
    cancelHintSearch();
    const nextBudget =
      hintBudgetRef.current === 0 ? DEFAULT_MATCH_HINTS : 0;
    hintBudgetRef.current = nextBudget;
    setHintBudget(nextBudget);
    if (nextBudget === 0) {
      simRef.current.hintRec = null;
      activeHintRef.current = null;
      setActiveHint(null);
    }
  }, [cancelHintSearch]);

  const handleHint = useCallback(() => {
    // Tony (1950) Boardwalk Lock: clicking the muted "No Hints" button triggers a quip (respecting mute toggle)
    if (botIdRef.current === 'strongest') {
      gameAudio.playErrorBuzz();
      triggerBotQuip('hintBlocked');
      return;
    }
    if (
      gameOverRef.current ||
      isBotThinking ||
      pendingPromo ||
      isBlockingRef.current ||
      isHintComputingRef.current ||
      chessStateRef.current.turn !== playerColorRef.current
    ) {
      return;
    }

    const curState = chessStateRef.current;
    const cacheKey = buildHintCacheKey(curState);
    const cached = hintCacheRef.current.get(cacheKey);
    const sim = simRef.current;

    // 1. Per-FEN Cache hit: toggle Step 1 -> Step 2 (or stay on Step 2) with NO extra charge & NO re-search
    if (cached) {
      const currentShowing = activeHintRef.current;
      if (currentShowing && currentShowing.cacheKey === cacheKey) {
        // Step 1 -> Step 2 (or stay on Step 2)
        const revealState: ActiveBotHintState = {
          cacheKey,
          step: 2,
          move: cached.move,
          cue: cached.cue,
          revealText: cached.revealText,
        };
        sim.hintRec = {
          fromRow: cached.move.fromRow,
          fromCol: cached.move.fromCol,
          toRow: cached.move.toRow,
          toCol: cached.move.toCol,
          uci: cached.move.uci,
          san: cached.move.san,
          message: cached.revealText,
          originOnly: false,
        };
        sim.selectedSquare = {
          row: cached.move.fromRow,
          col: cached.move.fromCol,
        };
        sim.selectedMoves = sim.allLegal.filter(
          (m) =>
            m.fromRow === cached.move.fromRow &&
            m.fromCol === cached.move.fromCol,
        );
        activeHintRef.current = revealState;
        setActiveHint(revealState);
        if (currentShowing.step === 1) {
          gameAudio.playConfirmSelect();
        }
        return;
      }

      // Previously cached for this FEN in this match (e.g., returned via Undo): re-show Step 1 cleanly with zero extra charge
      const nudgeState: ActiveBotHintState = {
        cacheKey,
        step: 1,
        move: cached.move,
        cue: cached.cue,
        revealText: cached.revealText,
      };
      sim.selectedSquare = null;
      sim.selectedMoves = [];
      sim.hintRec = {
        fromRow: cached.move.fromRow,
        fromCol: cached.move.fromCol,
        toRow: cached.move.toRow,
        toCol: cached.move.toCol,
        uci: cached.move.uci,
        san: cached.move.san,
        message: cached.cue,
        originOnly: true,
      };
      activeHintRef.current = nudgeState;
      setActiveHint(nudgeState);
      gameAudio.playConfirmSelect();
      return;
    }

    // 2. Enforce per-game hint budget before running a new tactical search
    if (Math.max(0, hintBudgetRef.current - hintsUsedRef.current) <= 0) {
      return;
    }

    // 3. Async hints-only tactical evaluation reusing strongestEngine.ts (read-only)
    const gen = ++hintGenRef.current;
    if (hintStartTimerRef.current !== null) {
      window.clearTimeout(hintStartTimerRef.current);
      hintStartTimerRef.current = null;
    }
    const isStale = () =>
      gen !== hintGenRef.current ||
      Boolean(gameOverRef.current) ||
      chessStateRef.current !== curState ||
      chessStateRef.current.turn !== playerColorRef.current ||
      botIdRef.current === 'strongest' ||
      hintBudgetRef.current <= 0;

    isHintComputingRef.current = true;
    setIsHintComputing(true);

    hintStartTimerRef.current = window.setTimeout(() => {
      hintStartTimerRef.current = null;
      if (isStale()) {
        if (gen === hintGenRef.current) {
          isHintComputingRef.current = false;
          setIsHintComputing(false);
        }
        return;
      }

      void evaluateBotMatchHintAsync(curState, isStale).then((res) => {
        if (isStale()) {
          if (gen === hintGenRef.current) {
            isHintComputingRef.current = false;
            setIsHintComputing(false);
          }
          return;
        }
        isHintComputingRef.current = false;
        setIsHintComputing(false);

        if (!res) {
          gameAudio.playErrorBuzz();
          return;
        }

        const cue = classifyBotHintCue(curState, res.move, res.evalScore);
        const revealText = formatBotHintReveal(res.move, res.evalScore);
        const entry: CachedBotHint = {
          cacheKey,
          move: res.move,
          evalScore: res.evalScore,
          cue,
          revealText,
        };
        hintCacheRef.current.set(cacheKey, entry);

        // Deduct 1 hint strictly AFTER a valid move is returned and cached
        const nextUsed = hintsUsedRef.current + 1;
        hintsUsedRef.current = nextUsed;
        setHintsUsed(nextUsed);

        // Enter Step 1 (Nudge): highlight ONLY the origin square/piece (NO destination highlight & NO arrow!)
        const nudgeState: ActiveBotHintState = {
          cacheKey,
          step: 1,
          move: res.move,
          cue,
          revealText,
        };
        simRef.current.selectedSquare = null;
        simRef.current.selectedMoves = [];
        simRef.current.hintRec = {
          fromRow: res.move.fromRow,
          fromCol: res.move.fromCol,
          toRow: res.move.toRow,
          toCol: res.move.toCol,
          uci: res.move.uci,
          san: res.move.san,
          message: cue,
          originOnly: true,
        };
        activeHintRef.current = nudgeState;
        setActiveHint(nudgeState);
        gameAudio.playConfirmSelect();
      });
    }, 0);
  }, [isBotThinking, pendingPromo, triggerBotQuip]);

  const executePlayerAttempt = useCallback(
    (
      fromRow: number,
      fromCol: number,
      toRow: number,
      toCol: number,
      dropFrom?: {x: number; y: number; startLiftY: number},
    ) => {
      const sim = simRef.current;
      const matching = sim.allLegal.filter(
        (m) =>
          m.fromRow === fromRow &&
          m.fromCol === fromCol &&
          m.toRow === toRow &&
          m.toCol === toCol,
      );
      if (matching.length === 0) return false;

      if (matching.length > 1 && matching.some((m) => m.promotion)) {
        // Pawn promotion! Open crisp Q / R / B / N picker
        sim.drag.active = false;
        sim.drag.pressed = false;
        sim.activePointerId = null;
        sim.pointerDownOnPiece = false;
        setPendingPromo({
          fromRow,
          fromCol,
          toRow,
          toCol,
          candidates: matching,
        });
        gameAudio.playConfirmSelect();
        return true;
      }

      commitAnimatedMove(matching[0], dropFrom);
      return true;
    },
    [commitAnimatedMove],
  );

  const handleChoosePromotion = useCallback(
    (choice: PromoPiece) => {
      if (!pendingPromo) return;
      const picked = pendingPromo.candidates.find((m) => m.promotion === choice);
      setPendingPromo(null);
      if (picked) {
        commitAnimatedMove(picked);
      }
    },
    [commitAnimatedMove, pendingPromo],
  );

  const handleAcceptBotDraw = useCallback(() => {
    if (gameOverRef.current) return;
    gameAudio.playConfirmSelect();
    finishMatch({
      reason: 'agreement',
      winner: null,
    });
  }, [finishMatch]);

  const handleDeclineBotDraw = useCallback(() => {
    if (!pendingBotDrawOfferRef.current) return;
    gameAudio.playCrispClick();
    declineBotDrawOffer(chessStateRef.current.history.length);
  }, [declineBotDrawOffer]);

  const handleOfferDraw = useCallback(() => {
    if (gameOverRef.current || isBotThinking || pendingPromo) return;
    setShowResignConfirm(false);
    dismissDiegoNudge();

    // If bot already has a pending draw offer banner open, accept mutual draw immediately!
    if (pendingBotDrawOfferRef.current) {
      gameAudio.playConfirmSelect();
      finishMatch({
        reason: 'agreement',
        winner: null,
      });
      return;
    }

    const curState = chessStateRef.current;
    const currentPly = curState.history.length;
    if (currentPly < playerDrawCooldownUntilPlyRef.current) {
      return;
    }

    const activeBotColor = opposite(playerColorRef.current);
    const evalCp = evaluatePosition(curState, activeBotColor);
    const pastMove10 = curState.fullMoveNumber > 10 || currentPly >= 20;
    const pastMove20 = curState.fullMoveNumber > 20 || currentPly >= 40;

    const shouldAccept =
      (evalCp <= -100 && pastMove10) ||
      (pastMove20 && Math.abs(evalCp) <= 50) ||
      botOfferedInQuietStreakRef.current;

    if (shouldAccept) {
      gameAudio.playConfirmSelect();
      finishMatch({
        reason: 'agreement',
        winner: null,
      });
    } else {
      const cooldownUntil = currentPly + 6;
      playerDrawCooldownUntilPlyRef.current = cooldownUntil;
      playerDrawCooldownSetAtPlyRef.current = currentPly;
      setPlayerDrawCooldownUntilPly(cooldownUntil);
      showDrawDeclineToastMessage(botProfileRef.current.name);
      gameAudio.playCrispClick();
    }
  }, [
    dismissDiegoNudge,
    finishMatch,
    isBotThinking,
    pendingPromo,
    showDrawDeclineToastMessage,
  ]);

  const handleConfirmResign = useCallback(() => {
    setShowResignConfirm(false);
    dismissBotDrawOffer();
    dismissDiegoNudge();
    clearDrawDeclineToast();
    finishMatch({
      reason: 'resignation',
      winner: opposite(playerColorRef.current),
    });
  }, [
    clearDrawDeclineToast,
    dismissBotDrawOffer,
    dismissDiegoNudge,
    finishMatch,
  ]);

  const handleBackToMap = useCallback(() => {
    cancelBotTimer();
    dismissBotDrawOffer();
    dismissDiegoNudge();
    clearDrawDeclineToast();
    clearBotQuip();
    onBackToMap();
  }, [
    cancelBotTimer,
    clearBotQuip,
    clearDrawDeclineToast,
    dismissBotDrawOffer,
    dismissDiegoNudge,
    onBackToMap,
  ]);

  const handleExitToBotsMenu = useCallback(() => {
    cancelBotTimer();
    dismissBotDrawOffer();
    dismissDiegoNudge();
    clearDrawDeclineToast();
    clearBotQuip();
    onExitToBotsMenu();
  }, [
    cancelBotTimer,
    clearBotQuip,
    clearDrawDeclineToast,
    dismissBotDrawOffer,
    dismissDiegoNudge,
    onExitToBotsMenu,
  ]);

  // Measure responsive square board cleanly on both desktop & mobile viewports
  useEffect(() => {
    const measure = () => {
      const el = boardWrapRef.current;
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
      const side = Math.floor(Math.max(180, Math.min(innerW, innerH, 680)));
      setBoardPx((prev) => (prev === side ? prev : side));
    };
    measure();
    const raf = requestAnimationFrame(measure);
    const el = boardWrapRef.current;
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
  }, [gameOver]);

  // Auto-scroll move logs to latest move
  useEffect(() => {
    if (moveLogDesktopRef.current) {
      moveLogDesktopRef.current.scrollTop =
        moveLogDesktopRef.current.scrollHeight;
    }
    if (moveLogMobileRef.current) {
      moveLogMobileRef.current.scrollLeft =
        moveLogMobileRef.current.scrollWidth;
    }
  }, [chessState.history.length]);

  // Pointer coordinate mapping
  const getLogicalCoords = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * MOBILE_BOARD_CANVAS_SIZE,
      y: ((clientY - rect.top) / rect.height) * MOBILE_BOARD_CANVAS_SIZE,
    };
  }, []);

  const hitTestTile = useCallback(
    (
      px: number,
      py: number,
      allowForgivingSnap: boolean,
    ): {row: number; col: number} | null => {
      const sim = simRef.current;
      const flipped = playerColorRef.current === 'black';
      const metrics = getBoardMetrics(8, true);
      const vCol = Math.floor((px - metrics.gridX) / metrics.tileSize);
      const vRow = Math.floor((py - metrics.gridY) / metrics.tileSize);
      const inB = vRow >= 0 && vRow < 8 && vCol >= 0 && vCol < 8;
      const exact = inB ? viewToBoard(vRow, vCol, flipped) : null;
      if (!allowForgivingSnap) return exact;
      if (exact) {
        if (
          sim.selectedSquare &&
          exact.row === sim.selectedSquare.row &&
          exact.col === sim.selectedSquare.col
        ) {
          return exact;
        }
        if (
          sim.selectedMoves.some(
            (m) => m.toRow === exact.row && m.toCol === exact.col,
          )
        ) {
          return exact;
        }
      }
      const marginRatio = touchRef.current.usingTouch
        ? (getConfig('touchSnapMarginRatio') as number)
        : (getConfig('desktopSnapMarginRatio') as number);
      const maxDist = metrics.tileSize * (0.5 + marginRatio);
      let best: {row: number; col: number} | null = null;
      let bestDist = maxDist;
      for (const m of sim.selectedMoves) {
        const v = boardToView(m.toRow, m.toCol, flipped);
        const c = tileCenter(metrics, v.vRow, v.vCol);
        const d = Math.hypot(px - c.x, py - c.y);
        if (d < bestDist) {
          bestDist = d;
          best = {row: m.toRow, col: m.toCol};
        }
      }
      return best ?? exact;
    },
    [],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const sim = simRef.current;
      if (
        gameOverRef.current ||
        isBlockingRef.current ||
        sim.moveAnim ||
        chessStateRef.current.turn !== playerColorRef.current
      ) {
        return;
      }
      const pt = getLogicalCoords(e.clientX, e.clientY);
      if (!pt) return;
      sim.cursor.visible = false;
      sim.snapBack = null;

      const exact = hitTestTile(pt.x, pt.y, false);

      // 1. Clicking a legal destination of the selected piece
      if (exact && sim.selectedSquare) {
        if (
          executePlayerAttempt(
            sim.selectedSquare.row,
            sim.selectedSquare.col,
            exact.row,
            exact.col,
          )
        ) {
          return;
        }
      }

      // 2. Pressing on player's own piece selects it & initiates drag
      if (exact) {
        const p = chessStateRef.current.board[exact.row][exact.col];
        if (p && p.color === playerColorRef.current) {
          const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
          sim.selectedSquare = {row: exact.row, col: exact.col};
          sim.selectedMoves = sim.allLegal.filter(
            (m) => m.fromRow === exact.row && m.fromCol === exact.col,
          );
          sim.activePointerId = e.pointerId;
          sim.pointerDownOnPiece = true;
          sim.pointerStartX = pt.x;
          sim.pointerStartY = pt.y;
          sim.drag = {
            active: false,
            pressed: true,
            isTouch,
            pointerX: pt.x,
            pointerY: pt.y,
            hoverRow: exact.row,
            hoverCol: exact.col,
          };
          if (e.currentTarget.isConnected) {
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore
            }
          }
          if (e.pointerType !== 'touch') {
            e.currentTarget.style.cursor = 'grabbing';
          }
          gameAudio.playCrispClick();
          return;
        }
      }

      // 3. Forgiving touch tap on legal destination
      if (
        (e.pointerType === 'touch' || e.pointerType === 'pen') &&
        sim.selectedSquare
      ) {
        const forgiving = hitTestTile(pt.x, pt.y, true);
        if (
          forgiving &&
          executePlayerAttempt(
            sim.selectedSquare.row,
            sim.selectedSquare.col,
            forgiving.row,
            forgiving.col,
          )
        ) {
          return;
        }
      }

      if (sim.selectedSquare && exact) {
        sim.selectedSquare = null;
        sim.selectedMoves = [];
        sim.errorTile = {row: exact.row, col: exact.col, ttl: 0.2};
        gameAudio.playCrispClick();
      }
    },
    [executePlayerAttempt, getLogicalCoords, hitTestTile],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const pt = getLogicalCoords(e.clientX, e.clientY);
      if (!pt) return;
      const sim = simRef.current;

      if (
        sim.pointerDownOnPiece &&
        sim.activePointerId === e.pointerId &&
        !gameOverRef.current &&
        !isBlockingRef.current &&
        !sim.moveAnim
      ) {
        const dist = Math.hypot(pt.x - sim.pointerStartX, pt.y - sim.pointerStartY);
        if (dist >= 8 || sim.drag.active) {
          sim.drag.active = true;
          sim.drag.pointerX = pt.x;
          sim.drag.pointerY = pt.y;
          const exact = hitTestTile(pt.x, pt.y, false);
          const isLegalExact = Boolean(
            exact &&
              sim.selectedMoves.some(
                (m) => m.toRow === exact.row && m.toCol === exact.col,
              ),
          );
          const hover = isLegalExact ? exact : hitTestTile(pt.x, pt.y, true) ?? exact;
          sim.drag.hoverRow = hover?.row ?? -1;
          sim.drag.hoverCol = hover?.col ?? -1;
        }
        return;
      }

      if (e.pointerType !== 'touch') {
        const exact = hitTestTile(pt.x, pt.y, false);
        sim.hoverTile = exact;
        if (canvasRef.current) {
          if (
            gameOverRef.current ||
            isBlockingRef.current ||
            sim.moveAnim ||
            chessStateRef.current.turn !== playerColorRef.current
          ) {
            canvasRef.current.style.cursor = 'default';
          } else if (
            exact &&
            chessStateRef.current.board[exact.row][exact.col]?.color ===
              playerColorRef.current
          ) {
            canvasRef.current.style.cursor = 'grab';
          } else if (
            exact &&
            sim.selectedMoves.some(
              (m) => m.toRow === exact.row && m.toCol === exact.col,
            )
          ) {
            canvasRef.current.style.cursor = 'pointer';
          } else {
            canvasRef.current.style.cursor = 'default';
          }
        }
      }
    },
    [getLogicalCoords, hitTestTile],
  );

  const finishDrag = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>, cancelled: boolean) => {
      const sim = simRef.current;
      if (sim.activePointerId !== e.pointerId) return;
      if (
        typeof e.currentTarget.hasPointerCapture === 'function' &&
        e.currentTarget.hasPointerCapture(e.pointerId)
      ) {
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      }
      const wasDragging = sim.drag.active;
      const wasTouch = sim.drag.isTouch;
      const pt = getLogicalCoords(e.clientX, e.clientY);
      const releaseX = pt ? pt.x : sim.drag.pointerX;
      const releaseY = pt ? pt.y : sim.drag.pointerY;
      const startLiftY = wasTouch ? (getConfig('dragLiftPx') as number) + 34 : 4;

      sim.activePointerId = null;
      sim.pointerDownOnPiece = false;
      sim.drag.active = false;
      sim.drag.pressed = false;
      sim.drag.hoverRow = -1;
      sim.drag.hoverCol = -1;
      if (e.pointerType !== 'touch' && canvasRef.current) {
        canvasRef.current.style.cursor = 'default';
      }

      if (
        wasDragging &&
        !cancelled &&
        !gameOverRef.current &&
        !isBlockingRef.current &&
        !sim.moveAnim &&
        sim.selectedSquare
      ) {
        const exact = hitTestTile(releaseX, releaseY, false);
        const dropTile =
          exact &&
          sim.selectedMoves.some(
            (m) => m.toRow === exact.row && m.toCol === exact.col,
          )
            ? exact
            : hitTestTile(releaseX, releaseY, true) ?? exact;
        if (
          dropTile &&
          executePlayerAttempt(
            sim.selectedSquare.row,
            sim.selectedSquare.col,
            dropTile.row,
            dropTile.col,
            {x: releaseX, y: releaseY, startLiftY},
          )
        ) {
          return;
        }
        const piece =
          chessStateRef.current.board[sim.selectedSquare.row][
            sim.selectedSquare.col
          ];
        if (piece) {
          sim.snapBack = {
            pieceId: piece.id,
            fromX: releaseX,
            fromY: releaseY,
            toRow: sim.selectedSquare.row,
            toCol: sim.selectedSquare.col,
            elapsed: 0,
            duration: 0.16,
            startLiftY,
          };
        }
      }
    },
    [executePlayerAttempt, getLogicalCoords, hitTestTile],
  );

  // Keyboard Controls (WASD / Arrows + Enter/Space, Z Undo, R Reset, H Hint, Esc Back/Close)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isBlockingOverlayOpen) return;

      if (pendingPromo) {
        if (e.key === '1') {
          e.preventDefault();
          handleChoosePromotion('queen');
        } else if (e.key === '2') {
          e.preventDefault();
          handleChoosePromotion('rook');
        } else if (e.key === '3') {
          e.preventDefault();
          handleChoosePromotion('bishop');
        } else if (e.key === '4') {
          e.preventDefault();
          handleChoosePromotion('knight');
        }
        return;
      }

      if ((e.key === 'Escape' || e.code === 'Escape') && !e.repeat) {
        if (showResignConfirm) {
          e.preventDefault();
          setShowResignConfirm(false);
          return;
        }
        if (showMobilePgnDrawer) {
          e.preventDefault();
          setShowMobilePgnDrawer(false);
          return;
        }
        e.preventDefault();
        handleBackToMap();
        return;
      }

      if (gameOver) return;

      const key = e.key.toLowerCase();
      if (key === 'z' || e.key === 'Backspace') {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (key === 'r') {
        e.preventDefault();
        gameAudio.playCrispClick();
        startNewGame(playerColorRef.current);
        return;
      }
      if (key === 'h') {
        e.preventDefault();
        if (
          botIdRef.current === 'strongest' ||
          isBlockingRef.current ||
          chessStateRef.current.turn !== playerColorRef.current
        ) {
          return;
        }
        handleHint();
        return;
      }

      const sim = simRef.current;
      let dr = 0;
      let dc = 0;
      if (e.key === 'ArrowUp' || key === 'w') dr = -1;
      else if (e.key === 'ArrowDown' || key === 's') dr = 1;
      else if (e.key === 'ArrowLeft' || key === 'a') dc = -1;
      else if (e.key === 'ArrowRight' || key === 'd') dc = 1;

      if (dr !== 0 || dc !== 0) {
        e.preventDefault();
        sim.cursor.visible = true;
        const flipSign = playerColorRef.current === 'black' ? -1 : 1;
        sim.cursor.row = Math.max(0, Math.min(7, sim.cursor.row + dr * flipSign));
        sim.cursor.col = Math.max(0, Math.min(7, sim.cursor.col + dc * flipSign));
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
        if (
          sim.moveAnim ||
          chessStateRef.current.turn !== playerColorRef.current
        ) {
          return;
        }
        if (!sim.cursor.visible) {
          sim.cursor.visible = true;
          return;
        }
        if (
          sim.selectedSquare &&
          executePlayerAttempt(
            sim.selectedSquare.row,
            sim.selectedSquare.col,
            sim.cursor.row,
            sim.cursor.col,
          )
        ) {
          return;
        }
        const p = chessStateRef.current.board[sim.cursor.row][sim.cursor.col];
        if (p && p.color === playerColorRef.current) {
          sim.selectedSquare = {row: sim.cursor.row, col: sim.cursor.col};
          sim.selectedMoves = sim.allLegal.filter(
            (m) => m.fromRow === sim.cursor.row && m.fromCol === sim.cursor.col,
          );
          gameAudio.playCrispClick();
        } else {
          sim.errorTile = {row: sim.cursor.row, col: sim.cursor.col, ttl: 0.22};
          gameAudio.playErrorBuzz();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    executePlayerAttempt,
    gameOver,
    handleChoosePromotion,
    handleBackToMap,
    handleHint,
    handleUndo,
    isBlockingOverlayOpen,
    pendingPromo,
    showMobilePgnDrawer,
    showResignConfirm,
    startNewGame,
  ]);

  // Ref-cached 60fps canvas animation loop
  const updateRef = useRef<(dt: number) => void>(() => {});
  const drawRef = useRef<(ctx: CanvasRenderingContext2D) => void>(() => {});

  updateRef.current = (dt: number) => {
    const sim = simRef.current;
    sim.time += dt;

    if (sim.moveAnim) {
      sim.moveAnim.elapsed += dt;
      if (sim.moveAnim.elapsed >= sim.moveAnim.duration) {
        const done = sim.pendingAfterMove;
        sim.moveAnim = null;
        sim.pendingAfterMove = null;
        done?.();
      }
    }
    if (sim.snapBack) {
      sim.snapBack.elapsed += dt;
      if (sim.snapBack.elapsed >= sim.snapBack.duration) sim.snapBack = null;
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

  drawRef.current = (ctx: CanvasRenderingContext2D) => {
    prepareCanvas(ctx, MOBILE_BOARD_CANVAS_SIZE, MOBILE_BOARD_CANVAS_SIZE);
    const sim = simRef.current;
    const eff = cosmeticsRef.current;
    const flipped = playerColorRef.current === 'black';
    const awaiting =
      !gameOverRef.current &&
      chessStateRef.current.turn !== playerColorRef.current;

    // Deduplicate promotion moves on the same destination square so we show 1 crisp badge
    const seenDest = new Set<string>();
    const visualSelected: OpeningLegalMove[] = [];
    for (const m of sim.selectedMoves) {
      const k = `${m.toRow},${m.toCol}`;
      if (seenDest.has(k)) continue;
      seenDest.add(k);
      visualSelected.push(chessMoveToOpeningLegal(m));
    }

    const rc: BoardRenderContext = {
      level: LEVELS[0],
      boardState: {
        playerRow: 0,
        playerCol: 0,
        playerPiece: 'king',
        canDoubleStep: false,
        enPassant: null,
        aliveMask: 0,
      },
      legalMoves: [],
      verifiedPar: 1,
      movesUsed: 0,
      moveLimit: 1,
      palette: BOARD_PALETTES[eff.boardPalette],
      boardPalette: eff.boardPalette,
      backdropId: eff.backdropId,
      pieceSet: eff.pieceSet,
      assets: assetsRef.current,
      sprites,
      goalAnim: {currentAction: 'idle', currentFrame: 0, timer: 0},
      moveAnim: null,
      snapBack: null,
      introAnim: null,
      drag: sim.drag,
      hoverTile: sim.hoverTile,
      selectPulse: 0,
      cursor: sim.cursor,
      hintMove: null,
      hintBanner: null,
      errorTile: sim.errorTile,
      lastMove: sim.lastMove,
      lastTrail: sim.lastTrail,
      ripples: sim.ripples,
      particles: sim.particles,
      time: sim.time,
      assistOn: false,
      boardOnly: true,
      opening: {
        lesson: botDummyLessonRef.current,
        board: sim.board,
        flipped,
        selectedSquare: sim.selectedSquare,
        selectedLegalMoves: visualSelected,
        stepIndex: 0,
        mistakes: 0,
        playerHistoryUci: [],
        moveAnim: sim.moveAnim,
        snapBack: sim.snapBack,
        coachFeedback: null,
        hintRec: sim.hintRec,
        awaitingOpponent: awaiting,
        matedKingCoord: sim.matedKingCoord,
        stalemateKingCoord: sim.stalemateKingCoord,
        checkedKingCoord: sim.checkedKingCoord,
        isFreePlayPromotion: true,
      },
    };
    renderBoardScene(ctx, MOBILE_BOARD_CANVAS_SIZE, MOBILE_BOARD_CANVAS_SIZE, rc);
  };

  useEffect(() => {
    if (!isPageVisible) return;
    stepperRef.current = createFixedStepper(
      getConfig('stepMs') as number,
      getConfig('maxSubSteps') as number,
    );
    let raf = 0;
    const loop = (t: number) => {
      stepperRef.current?.(t, (dt) => updateRef.current(dt));
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) drawRef.current(ctx);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isPageVisible]);

  const material = useMemo(
    () => computeMaterialBalance(chessState),
    [chessState],
  );
  const botColor = opposite(playerColor);
  const playerCaptured =
    playerColor === 'white'
      ? material.capturedByWhite
      : material.capturedByBlack;
  const botCaptured =
    botColor === 'white' ? material.capturedByWhite : material.capturedByBlack;
  const playerAdv =
    playerColor === 'white' ? material.advantage : -material.advantage;

  const movePairs = useMemo(() => {
    const pairs: Array<{num: number; white: string; black?: string}> = [];
    for (let i = 0; i < chessState.history.length; i += 2) {
      pairs.push({
        num: Math.floor(i / 2) + 1,
        white: chessState.history[i].san,
        black: chessState.history[i + 1]?.san,
      });
    }
    return pairs;
  }, [chessState.history]);

  const canUndoMove =
    !gameOver &&
    (chessState.turn === playerColor
      ? chessState.history.length >= 2
      : chessState.history.length >= 1);

  const hintsAllowed = !isTony;
  const hintsRemaining = hintsAllowed
    ? Math.max(0, hintBudget - hintsUsed)
    : 0;
  const currentHintCacheKey = useMemo(
    () => buildHintCacheKey(chessState),
    [chessState],
  );
  const currentActiveHint =
    hintsAllowed &&
    activeHint &&
    activeHint.cacheKey === currentHintCacheKey
      ? activeHint
      : null;
  const isHintStep1 = currentActiveHint?.step === 1;
  const isHintStep2 = currentActiveHint?.step === 2;
  const isHintExhausted =
    hintsAllowed && hintsRemaining <= 0 && !isHintStep1 && !isHintStep2;
  const isHintButtonDisabled = isTony
    ? false
    : isHintComputing ||
      isBotThinking ||
      Boolean(gameOver) ||
      Boolean(pendingPromo) ||
      chessState.turn !== playerColor ||
      isHintExhausted;
  const hintButtonLabel = isTony
    ? 'No Hints'
    : isHintComputing
      ? 'Thinking…'
      : isHintStep1
        ? 'Show Move'
        : isHintStep2
          ? `Shown (${hintsRemaining})`
          : `Hint (${hintsRemaining})`;
  const hintButtonTooltip = isTony
    ? TONY_HINT_LOCK_TOOLTIP
    : isHintStep1
      ? HINT_STEP2_TOOLTIP
      : isHintStep2
        ? HINT_SHOWN_TOOLTIP
        : isHintExhausted
          ? hintBudget === 0
            ? '0-hint challenge active'
            : 'No hints remaining for this match'
          : `Show hint (${hintsRemaining} left)`;
  const hintLineText = isTony
    ? "Tony doesn't allow hints on the boardwalk"
    : isHintComputing
      ? 'Analyzing position…'
      : isHintStep1 && currentActiveHint
        ? currentActiveHint.cue
        : isHintStep2 && currentActiveHint
          ? currentActiveHint.revealText
          : hintBudget === 0
            ? '0-hint challenge'
            : hintsRemaining === 0
              ? 'No hints left'
              : `${hintsRemaining}/${hintBudget} hints left`;

  const playerDrawCooldownPliesLeft = Math.max(
    0,
    playerDrawCooldownUntilPly - chessState.history.length,
  );
  const playerDrawCooldownMovesLeft = Math.ceil(playerDrawCooldownPliesLeft / 2);
  const isOfferDrawOnCooldown =
    !pendingBotDrawOffer && playerDrawCooldownPliesLeft > 0;
  const isOfferDrawDisabled =
    Boolean(gameOver) ||
    isBotThinking ||
    Boolean(pendingPromo) ||
    isOfferDrawOnCooldown;

  const gameOverMeta = gameOver
    ? getGameOverHeading(gameOver, playerColor, botProfile.name)
    : null;

  const pgnResultToken = useMemo(
    () => getPgnResultToken(gameOver),
    [gameOver],
  );

  const currentPgn = useMemo(
    () =>
      generateBotMatchPgn(chessState.history, {
        playerColor,
        botName: botProfile.name,
        botElo: botProfile.eloTag,
        gameOver,
        date: matchDate,
      }),
    [chessState.history, playerColor, botProfile.name, botProfile.eloTag, gameOver, matchDate],
  );

  const currentPgnFilename = useMemo(
    () => buildBotMatchPgnFilename(botProfile.name, matchDate),
    [botProfile.name, matchDate],
  );

  const handleCopyPgn = useCallback(async () => {
    const ok = await copyTextToClipboard(currentPgn);
    if (copyFeedbackTimerRef.current !== null) {
      window.clearTimeout(copyFeedbackTimerRef.current);
    }
    if (ok) {
      gameAudio.playConfirmSelect();
      setPgnCopyStatus('copied');
    } else {
      gameAudio.playErrorBuzz();
      setPgnCopyStatus('error');
    }
    copyFeedbackTimerRef.current = window.setTimeout(() => {
      setPgnCopyStatus('idle');
      copyFeedbackTimerRef.current = null;
    }, 2200);
  }, [currentPgn]);

  const handleDownloadPgn = useCallback(() => {
    const ok = downloadPgnFile(currentPgn, currentPgnFilename);
    if (downloadFeedbackTimerRef.current !== null) {
      window.clearTimeout(downloadFeedbackTimerRef.current);
    }
    if (ok) {
      gameAudio.playConfirmSelect();
      setPgnDownloadSaved(true);
      downloadFeedbackTimerRef.current = window.setTimeout(() => {
        setPgnDownloadSaved(false);
        downloadFeedbackTimerRef.current = null;
      }, 2200);
    } else {
      gameAudio.playErrorBuzz();
    }
  }, [currentPgn, currentPgnFilename]);

  const decodedMatchMoves = useMemo<DecodedNotationEntry[]>(() => {
    if (!gameOver) return [];
    const lastSix = chessState.history.slice(-6).map((h, i, arr) => {
      const globalIdx = chessState.history.length - arr.length + i;
      const moveNum = Math.floor(globalIdx / 2) + 1;
      const prefix = h.color === 'white' ? `${moveNum}.` : `${moveNum}...`;
      return {
        san: h.san,
        displayLabel: `${prefix} ${h.san}`,
      };
    });
    return buildDecodedNotationList(lastSix);
  }, [chessState.history, gameOver]);

  const featuredMatchMove = useMemo(
    () => pickFeaturedDecodedMove(decodedMatchMoves),
    [decodedMatchMoves],
  );

  const thinkingLabel =
    thinkingDepth !== null ? `Thinking… (d${thinkingDepth})` : 'Thinking…';

  const statusLabel = gameOver
    ? gameOverMeta?.badge ?? 'Match Over'
    : diegoPendingNudge
      ? 'Your call'
      : isBotThinking
        ? thinkingLabel
        : chessState.turn === playerColor
          ? isColorInCheck(chessState.board, playerColor)
            ? 'Your turn · Check!'
            : 'Your turn'
          : 'Bot moving...';

  const isQuipVisible = Boolean(activeQuip?.visible);
  const isBlockedQuip = activeQuip?.tone === 'blocked';
  const quipBorderColor = isBlockedQuip
    ? 'rgba(230, 184, 92, 0.72)'
    : botProfile.borderTint;
  const quipTextColor = isBlockedQuip ? '#FCE4A6' : '#EEF2F6';
  const showMutedPlaceholder = !botQuipsEnabled && !isQuipVisible;

  return (
    <div
      className="fixed inset-0 z-[44] w-screen h-[100dvh] overflow-hidden touch-none flex flex-col text-[#F5F2EB] select-none"
      style={playfieldBackdropStyle}>
      {/* ================================================================= */}
      {/* SINGLE COMPACT TOP HEADER (360px safe, <= 56px landscape)         */}
      {/* ================================================================= */}
      <header className="w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-2 sm:px-3 py-1.5 bg-[#1B2329] border-b border-white/10 z-20 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              handleBackToMap();
            }}
            aria-label="Back to Chapter Map"
            className="shrink-0 h-9 px-2.5 rounded-xl bg-[#253038] hover:bg-[#303E48] border border-white/15 text-xs font-semibold text-[#F5F2EB] flex items-center gap-1.5 whitespace-nowrap transition-colors">
            <ArrowLeft size={14} />
            <span className="max-[400px]:hidden">Map</span>
          </button>

          <div
            className="h-9 px-2.5 rounded-xl border text-[11px] sm:text-xs font-bold text-[#F0F4F8] flex items-center gap-1.5 whitespace-nowrap min-w-0"
            style={{
              backgroundColor: botProfile.badgeBg,
              borderColor: botProfile.borderTint,
            }}>
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{backgroundColor: botProfile.accent}}
            />
            <span className="truncate max-w-[112px] sm:max-w-none">{botProfile.name}</span>
            <span
              className="font-mono-num max-[440px]:hidden"
              style={{color: botProfile.textAccent}}>
              {botProfile.ratingLabel}
            </span>
          </div>

          {onToggleBotQuips && (
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onToggleBotQuips();
              }}
              aria-label={botQuipsEnabled ? 'Mute bot quips' : 'Unmute bot quips'}
              aria-pressed={botQuipsEnabled}
              title={botQuipsEnabled ? 'Mute bot quips' : 'Unmute bot quips'}
              data-testid="bot-quip-mute-toggle"
              className={`lg:hidden relative shrink-0 h-9 min-w-[40px] px-2 rounded-xl border flex items-center justify-center transition-colors before:absolute before:-inset-1 before:content-[''] ${
                botQuipsEnabled
                  ? 'bg-[#213331] hover:bg-[#2A423F] border-[#4AB3A6]/50 text-[#86E6DA]'
                  : 'bg-[#253038] hover:bg-[#303E48] border-white/15 text-[#9AA8B0]'
              }`}>
              <SpeechBubbleIcon size={15} muted={!botQuipsEnabled} />
            </button>
          )}

          <div className="h-9 px-2 rounded-xl bg-[#232C33] border border-white/10 text-[10.5px] sm:text-xs font-mono-num text-[#E6B85C] whitespace-nowrap flex items-center">
            {formatBotWdlBadge(botStats)}
          </div>

          <div
            className={`max-[520px]:hidden h-9 px-2.5 min-w-[116px] justify-center rounded-xl border text-[11px] sm:text-xs font-semibold font-mono-num whitespace-nowrap flex items-center ${
              isBotThinking
                ? 'bg-[#253042] border-[#6E9CE8]/55 text-[#B4D0FA]'
                : gameOver
                  ? 'bg-[#2A261E] border-[#E6B85C]/50 text-[#F7DA94]'
                  : 'bg-[#1D302D] border-[#4AB3A6]/45 text-[#9FEBE0]'
            }`}>
            {statusLabel}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              onOpenFieldGuide('glossary');
            }}
            aria-label="Open Chess Field Guide"
            className="shrink-0 h-9 px-2.5 rounded-xl bg-[#213331] hover:bg-[#2A423F] border border-[#4AB3A6]/45 text-xs font-semibold text-[#CCF5EE] flex items-center gap-1.5 whitespace-nowrap transition-colors">
            <BookOpenIcon size={14} className="text-[#72DCD0]" />
            <span className="hidden sm:inline">Guide</span>
          </button>

          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              onOpenStyleSelector();
            }}
            aria-label="Open Style selector"
            className="shrink-0 h-9 px-2.5 rounded-xl bg-[#253038] hover:bg-[#303E48] border border-white/15 text-xs font-semibold text-[#F5F2EB] flex items-center gap-1.5 whitespace-nowrap transition-colors">
            <StyleTriggerIcon boardPalette={boardPalette} size={14} />
            <span className="hidden sm:inline">Style</span>
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={isAudioMuted ? 'Unmute audio' : 'Mute audio'}
            className="hidden sm:flex shrink-0 h-9 w-9 rounded-xl bg-[#253038] hover:bg-[#303E48] border border-white/15 items-center justify-center transition-colors">
            {isAudioMuted ? (
              <VolumeX size={14} className="text-[#D46552]" />
            ) : (
              <Volume2 size={14} className="text-[#4AB3A6]" />
            )}
          </button>

          {onOpenSettings && (
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onOpenSettings();
              }}
              aria-label="Open Settings and Save Data"
              title="Settings & Save Data"
              className="shrink-0 h-9 w-9 rounded-xl bg-[#253038] hover:bg-[#303E48] border border-white/15 flex items-center justify-center transition-colors">
              <Settings size={14} className="text-[#CBD7DC]" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              dismissBotDrawOffer();
              dismissDiegoNudge();
              clearDrawDeclineToast();
              clearBotQuip();
              onOpenBotsMenu();
            }}
            aria-label="Open Bots"
            className="shrink-0 h-9 px-3 rounded-xl bg-[#2E7D73] hover:bg-[#389488] text-white text-xs font-bold flex items-center gap-1.5 border border-[#96DCD2]/35 whitespace-nowrap transition-colors">
            <Menu size={14} />
            <span>Bots</span>
          </button>
        </div>
      </header>

      {/* Subtle Dismissible Blocked-Storage Notice (Bot Match Header Area) */}
      {!storageAvailable && !storageNoticeDismissed && (
        <div
          role="status"
          aria-live="polite"
          className="w-full max-w-full bg-[#2B251D] border-b border-[#E6B85C]/50 px-2.5 py-1.5 text-[11px] text-[#F9E4B4] flex items-center justify-between gap-2 z-20 shrink-0">
          <span className="flex-1 min-w-0 leading-snug">
            {BLOCKED_STORAGE_NOTICE_TEXT}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {onOpenSettings && (
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  onOpenSettings();
                }}
                className="min-h-[28px] px-2 py-0.5 rounded-md bg-[#E6B85C]/22 border border-[#E6B85C]/55 text-[10px] font-bold text-[#FCE3A6] whitespace-nowrap">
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
                className="min-w-[28px] min-h-[28px] rounded-md hover:bg-white/10 text-[#E6CFA0] flex items-center justify-center font-bold">
                ×
              </button>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MAIN BODY: DESKTOP BOARD + RIGHT SIDEBAR / MOBILE STACKED LAYOUT  */}
      {/* ================================================================= */}
      <div className="flex-1 min-h-0 w-full flex flex-col lg:flex-row [@media(max-height:450px)_and_(min-width:580px)_and_(max-width:1023px)]:flex-row items-stretch justify-center gap-1.5 lg:gap-4 px-2 lg:px-5 py-1.5 lg:py-3 overflow-hidden">
        {/* Mobile Portrait Opponent + Material + Zero-Shift Speech Bubble */}
        <div className="lg:hidden [@media(max-height:450px)]:hidden shrink-0 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-xl bg-[#1A2229] border border-white/10 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[11px] font-bold text-[#DCE8FA] truncate">
                {botProfile.name} ({botColor === 'white' ? 'W' : 'B'})
              </span>
              {isRichard && richardInTimeScramble && !gameOver && (
                <span
                  data-testid="richard-low-clock-badge-mobile"
                  className="max-[420px]:hidden text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#3A2719] border border-[#E6B85C]/60 text-[#F7D78C] whitespace-nowrap shrink-0">
                  Low clock
                </span>
              )}
              {!isRichard && isBotThinking && (
                <span
                  className="font-mono-num text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-[#253042] border border-[#6E9CE8]/50 text-[#B4D0FA] whitespace-nowrap shrink-0"
                  aria-live="polite">
                  {thinkingDepth !== null ? `d${thinkingDepth}` : '…'}
                </span>
              )}
              {!isRichard && (
                <div className="flex items-center -space-x-1 overflow-hidden">
                  {botCaptured.slice(0, 8).map((pt, idx) => (
                    <ChessPieceIcon
                      key={`${pt}-${idx}`}
                      piece={pt}
                      side={playerColor}
                      pieceSet={pieceSet}
                      size={16}
                    />
                  ))}
                </div>
              )}
              {!isRichard && playerAdv < 0 && (
                <span className="font-mono-num text-[10px] font-bold text-[#F2B5A7]">
                  +{Math.abs(playerAdv)}
                </span>
              )}
              {isRichard && (
                <DigitalClockBadge
                  seconds={clockDisplay.botClock}
                  delayRemaining={RICHARD_DELAY_SEC}
                  isActive={!gameOver && chessState.turn === botColor}
                  showDelay={!gameOver && chessState.turn === botColor}
                  compact
                  testId="richard-clock-mobile"
                />
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {isRichard && (
                <DigitalClockBadge
                  seconds={clockDisplay.playerClock}
                  delayRemaining={clockDisplay.delayRemaining}
                  isActive={!gameOver && chessState.turn === playerColor}
                  showDelay={!gameOver && chessState.turn === playerColor}
                  compact
                  testId="player-clock-mobile"
                />
              )}
              <span className="text-[11px] font-bold text-[#9FEBE0] whitespace-nowrap">
                You ({playerColor === 'white' ? 'W' : 'B'})
              </span>
              {!isRichard && playerAdv > 0 && (
                <span className="font-mono-num text-[10px] font-bold text-[#A8F0D2]">
                  +{playerAdv}
                </span>
              )}
            </div>
          </div>

          {/* Fixed-height zero-layout-shift speech bubble slot (mobile portrait) */}
          <div
            aria-live="polite"
            aria-atomic="true"
            className="relative h-[42px] w-full shrink-0 px-2.5 py-1 rounded-xl border flex items-center transition-opacity duration-300"
            data-testid="bot-speech-bubble-mobile"
            style={{
              backgroundColor: isBlockedQuip ? '#282116' : '#161E24',
              borderColor: isQuipVisible
                ? quipBorderColor
                : 'rgba(255, 255, 255, 0.08)',
              opacity: isQuipVisible ? 1 : showMutedPlaceholder ? 0.55 : 0,
            }}>
            <span
              aria-hidden="true"
              className="absolute -top-[4px] left-5 w-2 h-2 rotate-45 border-l border-t"
              style={{
                backgroundColor: isBlockedQuip ? '#282116' : '#161E24',
                borderColor: isQuipVisible
                  ? quipBorderColor
                  : 'rgba(255, 255, 255, 0.08)',
              }}
            />
            <p
              className="text-[11px] leading-[1.28] font-medium italic line-clamp-2 w-full min-w-0"
              style={{
                color: isQuipVisible ? quipTextColor : '#7F8F9C',
              }}>
              {isQuipVisible
                ? `“${activeQuip!.text}”`
                : showMutedPlaceholder
                  ? 'Bot quips muted'
                  : '\u00A0'}
            </p>
          </div>
        </div>

        {/* Maximized Responsive 8×8 Square Chessboard */}
        <div
          ref={boardWrapRef}
          className="flex-1 min-h-0 min-w-0 flex items-center justify-center relative">
          <canvas
            ref={canvasRef}
            width={MOBILE_BOARD_CANVAS_SIZE}
            height={MOBILE_BOARD_CANVAS_SIZE}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => finishDrag(e, false)}
            onPointerCancel={(e) => finishDrag(e, true)}
            onLostPointerCapture={(e) => finishDrag(e, true)}
            onPointerLeave={() => {
              if (!simRef.current.drag.active) simRef.current.hoverTile = null;
            }}
            onContextMenu={(e) => e.preventDefault()}
            style={{
              width: `${boardPx}px`,
              height: `${boardPx}px`,
              WebkitTouchCallout: 'none',
            }}
            className="max-w-full max-h-full aspect-square select-none touch-none"
          />
        </div>

        {/* Short-Height Landscape Side Panel (non-shifting speech bubble next to board) */}
        <div className="hidden [@media(max-height:450px)_and_(min-width:580px)_and_(max-width:1023px)]:flex w-[205px] shrink-0 flex-col justify-center gap-2 overflow-hidden">
          <div
            className="rounded-xl border p-2.5 flex flex-col gap-2 shrink-0"
            style={{
              backgroundColor: botProfile.badgeBg,
              borderColor: botProfile.borderTint,
            }}>
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#F5F2EB] truncate">
                  {botProfile.name}
                </div>
                <div
                  className="flex items-center gap-1 flex-wrap text-[10px] font-mono-num"
                  style={{color: botProfile.textAccent}}>
                  <span>
                    {botProfile.ratingLabel} • {botColor === 'white' ? 'W' : 'B'}
                  </span>
                  {isRichard && richardInTimeScramble && !gameOver && (
                    <span className="text-[8.5px] font-bold px-1 py-0.5 rounded bg-[#3A2719] border border-[#E6B85C]/60 text-[#F7D78C] whitespace-nowrap">
                      Low clock
                    </span>
                  )}
                </div>
              </div>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[9px] font-mono-num font-bold whitespace-nowrap border shrink-0 ${
                  isBotThinking
                    ? 'animate-pulse text-[#F5F8FC]'
                    : 'bg-white/6 border-white/12 text-[#9EB0BE]'
                }`}
                style={
                  isBotThinking
                    ? {
                        backgroundColor: botProfile.bgTint,
                        borderColor: botProfile.accent,
                      }
                    : undefined
                }>
                {isBotThinking ? (thinkingDepth !== null ? `d${thinkingDepth}` : '…') : 'Ready'}
              </span>
            </div>

            {isRichard && (
              <div className="flex items-center justify-between gap-1.5 pt-0.5">
                <span className="text-[9.5px] font-semibold text-[#9EB0BE]">
                  12:00 + 3s
                </span>
                <DigitalClockBadge
                  seconds={clockDisplay.botClock}
                  delayRemaining={RICHARD_DELAY_SEC}
                  isActive={!gameOver && chessState.turn === botColor}
                  showDelay={!gameOver && chessState.turn === botColor}
                  compact
                  testId="richard-clock-landscape"
                />
              </div>
            )}

            <div
              aria-live="polite"
              aria-atomic="true"
              className="relative h-[62px] w-full shrink-0 px-2 py-1.5 rounded-lg border flex items-center transition-opacity duration-300"
              data-testid="bot-speech-bubble-landscape"
              style={{
                backgroundColor: isBlockedQuip ? '#282116' : '#131A20',
                borderColor: isQuipVisible
                  ? quipBorderColor
                  : 'rgba(255, 255, 255, 0.08)',
                opacity: isQuipVisible ? 1 : showMutedPlaceholder ? 0.55 : 0,
              }}>
              <p
                className="text-[10.5px] leading-[1.3] font-medium italic line-clamp-3 w-full min-w-0"
                style={{
                  color: isQuipVisible ? quipTextColor : '#7F8F9C',
                }}>
                {isQuipVisible
                  ? `“${activeQuip!.text}”`
                  : showMutedPlaceholder
                    ? 'Bot quips muted'
                    : '\u00A0'}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#161E24] border border-white/10 px-2.5 py-1.5 flex items-center justify-between gap-1.5 text-[10.5px] font-mono-num">
            <span className="text-[#9FEBE0] font-bold whitespace-nowrap">
              You ({playerColor === 'white' ? 'W' : 'B'})
            </span>
            {isRichard ? (
              <DigitalClockBadge
                seconds={clockDisplay.playerClock}
                delayRemaining={clockDisplay.delayRemaining}
                isActive={!gameOver && chessState.turn === playerColor}
                showDelay={!gameOver && chessState.turn === playerColor}
                compact
                testId="player-clock-landscape"
              />
            ) : playerAdv !== 0 ? (
              <span
                className={
                  playerAdv > 0
                    ? 'text-[#A8F0D2] font-bold'
                    : 'text-[#F2B5A7] font-bold'
                }>
                {playerAdv > 0 ? `+${playerAdv}` : `Bot +${Math.abs(playerAdv)}`}
              </span>
            ) : (
              <span className="text-[#7E8F9B]">Even</span>
            )}
          </div>
        </div>

        {/* DESKTOP RIGHT SIDEBAR (Opponent Card + Fixed-Height Speech Bubble, Material, Move Log, Actions) */}
        <aside className="hidden lg:flex w-[320px] xl:w-[340px] shrink-0 flex-col gap-2.5 bg-[#1C252C]/95 border border-white/12 rounded-2xl p-3.5 shadow-2xl overflow-hidden">
          {/* Opponent Card */}
          <div
            className="rounded-xl border p-2.5 flex flex-col gap-2 shrink-0"
            style={{
              backgroundColor: botProfile.badgeBg,
              borderColor: botProfile.borderTint,
            }}>
            <div className="flex items-center justify-between gap-2 min-w-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: botProfile.avatarBg,
                    borderColor: botProfile.borderTint,
                    color: botProfile.textAccent,
                  }}>
                  <BonusModeEmblem modeId="beginner_bots" size={22} />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-sm text-[#F5F2EB] leading-tight truncate">
                    {botProfile.name}
                  </div>
                  <div
                    className="flex items-center gap-1.5 flex-wrap text-[11px] font-mono-num"
                    style={{color: botProfile.textAccent}}>
                    <span>{botProfile.ratingLabel}</span>
                    <span>•</span>
                    <span className="capitalize">{botColor}</span>
                    {isRichard && richardInTimeScramble && !gameOver && (
                      <span
                        data-testid="richard-low-clock-badge"
                        className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#3A2719] border border-[#E6B85C]/60 text-[#F7D78C] whitespace-nowrap">
                        Low clock
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {onToggleBotQuips && (
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      onToggleBotQuips();
                    }}
                    aria-label={
                      botQuipsEnabled ? 'Mute bot quips' : 'Unmute bot quips'
                    }
                    aria-pressed={botQuipsEnabled}
                    title={
                      botQuipsEnabled ? 'Mute bot quips' : 'Unmute bot quips'
                    }
                    data-testid="bot-quip-mute-toggle-desktop"
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors shrink-0 ${
                      botQuipsEnabled
                        ? 'bg-[#213331] hover:bg-[#2A423F] border-[#4AB3A6]/50 text-[#86E6DA]'
                        : 'bg-[#253038] hover:bg-[#303E48] border-white/15 text-[#9AA8B0]'
                    }`}>
                    <SpeechBubbleIcon size={14} muted={!botQuipsEnabled} />
                  </button>
                )}
                <span
                  className={`px-2 py-0.5 min-w-[76px] text-center rounded-full text-[10px] font-mono-num font-bold whitespace-nowrap border ${
                    isBotThinking
                      ? 'animate-pulse text-[#F5F8FC]'
                      : 'bg-white/6 border-white/12 text-[#9EB0BE]'
                  }`}
                  style={
                    isBotThinking
                      ? {
                          backgroundColor: botProfile.bgTint,
                          borderColor: botProfile.accent,
                        }
                      : undefined
                  }>
                  {isBotThinking ? thinkingLabel : 'Ready'}
                </span>
              </div>
            </div>

            {/* Fixed-height zero-layout-shift speech bubble slot (desktop) */}
            <div
              aria-live="polite"
              aria-atomic="true"
              data-testid="bot-speech-bubble"
              className="relative h-[46px] w-full shrink-0 px-2.5 py-1.5 rounded-lg border flex items-center transition-opacity duration-300"
              style={{
                backgroundColor: isBlockedQuip ? '#282116' : '#131A20',
                borderColor: isQuipVisible
                  ? quipBorderColor
                  : 'rgba(255, 255, 255, 0.08)',
                opacity: isQuipVisible ? 1 : showMutedPlaceholder ? 0.55 : 0,
              }}>
              <span
                aria-hidden="true"
                className="absolute -top-[4px] left-4 w-2 h-2 rotate-45 border-l border-t"
                style={{
                  backgroundColor: isBlockedQuip ? '#282116' : '#131A20',
                  borderColor: isQuipVisible
                    ? quipBorderColor
                    : 'rgba(255, 255, 255, 0.08)',
                }}
              />
              <p
                className="text-[11.5px] leading-[1.32] font-medium italic line-clamp-2 w-full min-w-0"
                style={{
                  color: isQuipVisible ? quipTextColor : '#7F8F9C',
                }}>
                {isQuipVisible
                  ? `“${activeQuip!.text}”`
                  : showMutedPlaceholder
                    ? 'Speech bubbles muted'
                    : '\u00A0'}
              </p>
            </div>
          </div>

          {/* Richard-only Digital Chess Clock (12:00 + 3s Simple Delay, Zero Layout Shift) */}
          {isRichard && (
            <div
              data-testid="richard-clock-panel"
              className="rounded-xl bg-[#161E24] border border-white/10 px-3 py-2 flex flex-col gap-1.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#9BC0FA] truncate">
                    Richard ({botColor === 'white' ? 'W' : 'B'})
                  </span>
                </div>
                <DigitalClockBadge
                  seconds={clockDisplay.botClock}
                  delayRemaining={RICHARD_DELAY_SEC}
                  isActive={!gameOver && chessState.turn === botColor}
                  showDelay={!gameOver && chessState.turn === botColor}
                  testId="richard-clock-desktop"
                />
              </div>
              <div className="h-px bg-white/8" />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#72DCD0] truncate">
                    You ({playerColor === 'white' ? 'W' : 'B'})
                  </span>
                </div>
                <DigitalClockBadge
                  seconds={clockDisplay.playerClock}
                  delayRemaining={clockDisplay.delayRemaining}
                  isActive={!gameOver && chessState.turn === playerColor}
                  showDelay={!gameOver && chessState.turn === playerColor}
                  testId="player-clock-desktop"
                />
              </div>
            </div>
          )}

          {/* Material & Captured Pieces */}
          <div className="rounded-xl bg-[#161E24] border border-white/10 px-3 py-2 flex flex-col gap-1.5 shrink-0">
            <div className="flex items-center justify-between gap-2 min-h-[20px]">
              <div className="flex items-center gap-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#90A4B6] shrink-0">
                  Bot
                </span>
                <div className="flex items-center -space-x-1 overflow-hidden">
                  {botCaptured.map((pt, idx) => (
                    <ChessPieceIcon
                      key={`bc-${pt}-${idx}`}
                      piece={pt}
                      side={playerColor}
                      pieceSet={pieceSet}
                      size={18}
                    />
                  ))}
                </div>
              </div>
              {playerAdv < 0 && (
                <span className="font-mono-num text-xs font-bold text-[#F2B5A7] shrink-0">
                  +{Math.abs(playerAdv)}
                </span>
              )}
            </div>
            <div className="h-px bg-white/8" />
            <div className="flex items-center justify-between gap-2 min-h-[20px]">
              <div className="flex items-center gap-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#72DCD0] shrink-0">
                  You
                </span>
                <div className="flex items-center -space-x-1 overflow-hidden">
                  {playerCaptured.map((pt, idx) => (
                    <ChessPieceIcon
                      key={`pc-${pt}-${idx}`}
                      piece={pt}
                      side={botColor}
                      pieceSet={pieceSet}
                      size={18}
                    />
                  ))}
                </div>
              </div>
              {playerAdv > 0 && (
                <span className="font-mono-num text-xs font-bold text-[#A8F0D2] shrink-0">
                  +{playerAdv}
                </span>
              )}
            </div>
          </div>

          {/* Fixed-Height Hint Status Line + Optional 0-Hint Challenge Toggle (zero layout shift) */}
          <div
            data-testid="bot-hint-status-bar"
            className={`h-[40px] rounded-xl border px-2.5 flex items-center justify-between gap-2 shrink-0 min-w-0 transition-colors ${
              isHintStep1
                ? 'bg-[#302A1D] border-[#E6B85C]/60 text-[#FCE8BA]'
                : isHintStep2
                  ? 'bg-[#1B332F] border-[#4AB3A6]/60 text-[#D4F8F2]'
                  : isHintComputing
                    ? 'bg-[#253042] border-[#6E9CE8]/50 text-[#CFE2FC]'
                    : 'bg-[#161E24] border-white/10 text-[#9EB0BE]'
            }`}>
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              {isHintStep1 && (
                <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#E6B85C]/25 border border-[#E6B85C]/50 text-[9px] font-bold uppercase tracking-wider text-[#FCE6B0]">
                  1/2
                </span>
              )}
              {isHintStep2 && (
                <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#4AB3A6]/25 border border-[#4AB3A6]/50 text-[9px] font-bold uppercase tracking-wider text-[#9CF2E6]">
                  2/2
                </span>
              )}
              {isTony && <LockIcon size={12} className="text-[#E6B85C] shrink-0" />}
              <span
                className={`text-[11px] leading-none truncate ${
                  isHintStep1 || isHintStep2
                    ? 'font-semibold'
                    : 'font-medium'
                }`}>
                {hintLineText}
              </span>
            </div>
            {hintsAllowed && (
              <button
                type="button"
                onClick={handleToggleHintBudget}
                aria-pressed={hintBudget === 0}
                aria-label={
                  hintBudget === 0
                    ? 'Switch back to 3 hints per game'
                    : 'Enable 0-hint challenge mode'
                }
                title={
                  hintBudget === 0
                    ? '0-hint challenge ON — click for 3 Hints'
                    : 'Switch to 0-hint challenge mode'
                }
                data-testid="bot-hint-budget-toggle"
                className={`relative shrink-0 h-7 px-2 rounded-lg border text-[10px] font-mono-num font-bold whitespace-nowrap flex items-center transition-colors before:absolute before:-inset-2 before:content-[''] ${
                  hintBudget === 0
                    ? 'bg-[#3B2A1E] border-[#E6B85C]/60 text-[#FCE2A6]'
                    : 'bg-[#202B33] hover:bg-[#2A3842] border-white/15 text-[#CBD8E2]'
                }`}>
                {hintBudget === 0 ? '0 Hints' : '3 Hints'}
              </button>
            )}
          </div>

          {/* Scrollable Move Log */}
          <div className="flex-1 min-h-0 rounded-xl bg-[#151C22] border border-white/10 p-2.5 flex flex-col gap-1.5 overflow-hidden">
            <div className="flex items-center justify-between gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8FA2AF] shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="truncate">Move Log</span>
                <span className="font-mono-num text-[#6BD1C3] shrink-0">
                  {movePairs.length}
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyPgn}
                  title="Copy full PGN (standard PGN ready for any chess analysis tool)"
                  aria-label="Copy PGN"
                  className={`min-h-[28px] px-2 py-0.5 rounded-md border text-[10px] font-bold normal-case tracking-normal flex items-center gap-1 transition-colors whitespace-nowrap ${
                    pgnCopyStatus === 'copied'
                      ? 'bg-[#1D3E37] border-[#4AB3A6]/70 text-[#A8F3E4]'
                      : 'bg-[#202B33] hover:bg-[#2A3842] border-white/15 text-[#D8E2E8]'
                  }`}>
                  {pgnCopyStatus === 'copied' ? (
                    <>
                      <CheckIcon size={11} />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <CopyIcon size={11} />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPgn}
                  title="Download full .pgn file (standard PGN ready for any chess analysis tool)"
                  aria-label="Download .pgn"
                  className={`min-h-[28px] px-2 py-0.5 rounded-md border text-[10px] font-bold normal-case tracking-normal flex items-center gap-1 transition-colors whitespace-nowrap ${
                    pgnDownloadSaved
                      ? 'bg-[#1D3E37] border-[#4AB3A6]/70 text-[#A8F3E4]'
                      : 'bg-[#1F3444] hover:bg-[#284256] border-[#6E9CE8]/45 text-[#CFE2FA]'
                  }`}>
                  {pgnDownloadSaved ? (
                    <>
                      <CheckIcon size={11} />
                      <span>Saved</span>
                    </>
                  ) : (
                    <>
                      <DownloadIcon size={11} />
                      <span>.pgn</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <div
              ref={moveLogDesktopRef}
              className="flex-1 min-h-0 overflow-y-auto touch-auto flex flex-col gap-0.5 pr-1 font-mono-num text-xs">
              {movePairs.length === 0 ? (
                <div className="text-[#7E8F9B] italic text-[11px] py-2">
                  {playerColor === 'black'
                    ? `${botProfile.name} is playing White’s opening move...`
                    : 'Make your opening move!'}
                </div>
              ) : (
                movePairs.map((pair, idx) => {
                  const isLatest = idx === movePairs.length - 1;
                  return (
                    <div
                      key={pair.num}
                      className={`grid grid-cols-[32px_1fr_1fr] items-center px-2 py-1 rounded ${
                        isLatest
                          ? 'bg-[#2E7D73]/25 border border-[#4AB3A6]/40 text-[#EAF9F6] font-bold'
                          : 'text-[#CFD9DF] hover:bg-white/5'
                      }`}>
                      <span className="text-[#7F93A0]">{pair.num}.</span>
                      <span>{pair.white}</span>
                      <span className="text-[#E6D9BE]">{pair.black ?? ''}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Friendly Draw Decline Toast (Desktop) */}
          {drawDeclineToast && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl bg-[#273138] border border-[#E6B85C]/55 px-3 py-2 text-xs font-medium text-[#F7EAD0] leading-snug shrink-0">
              {drawDeclineToast}
            </div>
          )}

          {/* Diego Blunder Nudge Inline Callout (Desktop — always shown even if quips muted) */}
          {diegoPendingNudge && !gameOver && (
            <div
              role="region"
              aria-label="Blunder nudge"
              data-testid="diego-blunder-nudge"
              className="rounded-xl bg-[#182C2A] border border-[#4AB3A6]/75 p-2.5 flex flex-col gap-2 shrink-0">
              <p className="text-xs font-medium text-[#DCF8F3] leading-snug">
                {diegoPendingNudge.text}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleDiegoTakeItBack}
                  data-testid="diego-take-back-btn"
                  className="min-h-[44px] px-2 rounded-lg bg-[#2E7D73] hover:bg-[#389488] text-xs font-bold text-white border border-[#96DCD2]/45 transition-colors whitespace-nowrap">
                  Take it back
                </button>
                <button
                  type="button"
                  onClick={handleDiegoPlayOn}
                  data-testid="diego-play-on-btn"
                  className="min-h-[44px] px-2 rounded-lg bg-[#2B3840] hover:bg-[#384852] text-xs font-bold text-[#F5F2EB] border border-white/18 transition-colors whitespace-nowrap">
                  Play on
                </button>
              </div>
            </div>
          )}

          {/* Non-Blocking Inline Bot Draw Offer Banner (Desktop) */}
          {pendingBotDrawOffer && !gameOver && (
            <div
              role="region"
              aria-label="Draw offer"
              className="rounded-xl bg-[#1F2D2B] border border-[#4AB3A6]/70 p-2.5 flex flex-col gap-2 shrink-0">
              <div className="text-xs font-bold text-[#E6F7F4] leading-snug">
                {botProfile.name} offers a draw.
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={handleAcceptBotDraw}
                  className="min-h-[44px] px-2 rounded-lg bg-[#2E7D73] hover:bg-[#389488] text-xs font-bold text-white border border-[#96DCD2]/40 transition-colors">
                  Accept
                </button>
                <button
                  type="button"
                  onClick={handleDeclineBotDraw}
                  className="min-h-[44px] px-2 rounded-lg bg-[#323E47] hover:bg-[#3E4C57] text-xs font-bold text-[#F5F2EB] border border-white/15 transition-colors">
                  Decline
                </button>
              </div>
            </div>
          )}

          {/* Inline Resign Confirmation */}
          {showResignConfirm && (
            <div className="rounded-xl bg-[#2E1E1D] border border-[#E57F6C]/60 p-2.5 flex flex-col gap-2 shrink-0">
              <div className="text-xs font-semibold text-[#FFE0DA]">
                Resign this match against {botProfile.name}?
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowResignConfirm(false)}
                  className="min-h-[38px] rounded-lg bg-[#3A434B] hover:bg-[#46515B] text-xs font-bold text-[#F5F2EB]">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmResign}
                  className="min-h-[38px] rounded-lg bg-[#D46552] hover:bg-[#E17360] text-xs font-bold text-white">
                  Confirm Resign
                </button>
              </div>
            </div>
          )}

          {/* Action Controls */}
          <div className="grid grid-cols-2 gap-2 shrink-0">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!isTony && !canUndoMove}
              aria-label={
                isTony
                  ? 'Undo locked — No takebacks against Tony'
                  : 'Undo last move'
              }
              title={isTony ? 'No takebacks against Tony' : 'Undo last move'}
              data-testid="bot-undo-button"
              className={`min-h-[44px] px-1.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 transition-all overflow-hidden ${
                isTony
                  ? 'bg-[#20262B] hover:bg-[#283037] text-[#A9B4BD] border-[#E6B85C]/35 cursor-pointer'
                  : canUndoMove
                    ? 'bg-[#263138] hover:bg-[#32414A] text-[#F5F2EB] border-white/20'
                    : 'bg-[#1F272C]/70 text-[#7E8D96] border-white/10 cursor-not-allowed'
              }`}>
              {isTony ? (
                <>
                  <LockIcon size={12} className="text-[#E6B85C]" />
                  <span className="shrink-0">Undo</span>
                  <span className="text-[8.5px] font-semibold px-1 py-0.5 rounded bg-[#E6B85C]/15 text-[#F0D18A] whitespace-nowrap leading-none">
                    No takebacks
                  </span>
                </>
              ) : (
                <>
                  <ArrowLeft size={14} />
                  <span>Undo {!showTouchControls && '[Z]'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleHint}
              disabled={isHintButtonDisabled}
              aria-disabled={isTony ? 'true' : undefined}
              aria-label={hintButtonTooltip}
              title={hintButtonTooltip}
              data-testid="bot-hint-button"
              className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-all ${
                isTony
                  ? 'bg-[#20262B] hover:bg-[#283037] text-[#A9B4BD] border-[#E6B85C]/35 cursor-pointer'
                  : isHintStep1
                    ? 'bg-[#E0A43B] hover:bg-[#EBB24C] text-[#18130B] border-[#FCE2A8]/70'
                    : isHintStep2
                      ? 'bg-[#233230] hover:bg-[#2B3E3B] text-[#B7DDD6] border-[#4AB3A6]/40'
                      : isHintExhausted
                        ? 'bg-[#1F272C]/70 text-[#7E8D96] border-white/10 cursor-not-allowed'
                        : 'bg-[#2E7D73] hover:bg-[#389488] disabled:opacity-50 text-white border-[#96DCD2]/40'
              }`}>
              {isTony ? (
                <LockIcon size={13} className="text-[#E6B85C]" />
              ) : (
                <Sparkles size={14} className="shrink-0" />
              )}
              <span>
                {hintButtonLabel}
                {!isTony && !isHintComputing && !showTouchControls ? ' [H]' : ''}
              </span>
            </button>

            <button
              type="button"
              disabled={isOfferDrawDisabled}
              onClick={handleOfferDraw}
              aria-label={
                pendingBotDrawOffer
                  ? 'Accept bot draw offer'
                  : isOfferDrawOnCooldown
                    ? `Offer Draw available in ${playerDrawCooldownMovesLeft} moves`
                    : 'Offer Draw'
              }
              className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1 transition-all whitespace-nowrap ${
                pendingBotDrawOffer
                  ? 'bg-[#2E7D73] hover:bg-[#389488] text-white border-[#96DCD2]/50'
                  : isOfferDrawDisabled
                    ? 'bg-[#1F272C]/70 text-[#7E8D96] border-white/10 cursor-not-allowed'
                    : 'bg-[#253238] hover:bg-[#30424A] text-[#CFEBE6] border-[#4AB3A6]/40'
              }`}>
              <span>
                {pendingBotDrawOffer
                  ? 'Accept Draw'
                  : isOfferDrawOnCooldown
                    ? `Offer Draw · ${playerDrawCooldownMovesLeft}m`
                    : 'Offer Draw'}
              </span>
            </button>

            <button
              type="button"
              disabled={Boolean(gameOver)}
              onClick={() => {
                gameAudio.playCrispClick();
                setShowResignConfirm((prev) => !prev);
              }}
              className="min-h-[44px] px-3 rounded-xl bg-[#2C2424] hover:bg-[#3B2B2A] disabled:opacity-45 text-[#F4B4AA] border border-[#E57F6C]/35 text-xs font-bold flex items-center justify-center gap-1.5">
              <span>Resign</span>
            </button>

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                startNewGame(playerColor);
              }}
              className="col-span-2 min-h-[40px] px-3 rounded-xl bg-[#263138] hover:bg-[#32414A] text-[#F5F2EB] border border-white/15 text-xs font-bold flex items-center justify-center gap-1.5">
              <RotateCw size={14} />
              <span>New Game</span>
            </button>
          </div>
        </aside>
      </div>

      {/* MOBILE HINT BANNER + SINGLE-LINE MOVE STRIP + ACTION BAR */}
      <div className="lg:hidden shrink-0 flex flex-col bg-[#192025]/95 border-t border-white/10">
        {drawDeclineToast && (
          <div
            role="status"
            aria-live="polite"
            className="px-2.5 py-1.5 bg-[#273138] border-b border-[#E6B85C]/55 text-[11px] font-medium text-[#F7EAD0] leading-snug">
            {drawDeclineToast}
          </div>
        )}
        {/* Diego Blunder Nudge Inline Callout (Mobile — opaque matte, >= 44px targets, always shown even if muted) */}
        {diegoPendingNudge && !gameOver && (
          <div
            role="region"
            aria-label="Blunder nudge"
            data-testid="diego-blunder-nudge-mobile"
            className="px-2.5 py-2 bg-[#182C2A] border-b border-[#4AB3A6]/75 flex flex-col gap-1.5">
            <p className="text-[11.5px] font-medium text-[#DCF8F3] leading-snug">
              {diegoPendingNudge.text}
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleDiegoTakeItBack}
                data-testid="diego-take-back-btn-mobile"
                className="min-h-[44px] px-2.5 rounded-lg bg-[#2E7D73] active:bg-[#389488] text-xs font-bold text-white border border-[#96DCD2]/45 whitespace-nowrap">
                Take it back
              </button>
              <button
                type="button"
                onClick={handleDiegoPlayOn}
                data-testid="diego-play-on-btn-mobile"
                className="min-h-[44px] px-2.5 rounded-lg bg-[#2B3840] active:bg-[#384852] text-xs font-bold text-[#F5F2EB] border border-white/18 whitespace-nowrap">
                Play on
              </button>
            </div>
          </div>
        )}
        {pendingBotDrawOffer && !gameOver && (
          <div
            role="region"
            aria-label="Draw offer"
            className="px-2.5 py-1.5 bg-[#1F2D2B] border-b border-[#4AB3A6]/70 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11.5px] font-bold text-[#E6F7F4] leading-tight min-w-0">
              {botProfile.name} offers a draw
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleAcceptBotDraw}
                className="min-h-[44px] min-w-[68px] px-3 rounded-lg bg-[#2E7D73] active:bg-[#389488] text-[11.5px] font-bold text-white border border-[#96DCD2]/40">
                Accept
              </button>
              <button
                type="button"
                onClick={handleDeclineBotDraw}
                className="min-h-[44px] min-w-[68px] px-3 rounded-lg bg-[#323E47] active:bg-[#3E4C57] text-[11.5px] font-bold text-[#F5F2EB] border border-white/15">
                Decline
              </button>
            </div>
          </div>
        )}
        {/* Fixed-Height Mobile Hint Status Line + Optional 0-Hint Challenge Toggle (zero layout shift) */}
        <div
          data-testid="bot-hint-status-bar-mobile"
          className={`h-[34px] [@media(max-height:450px)]:h-[28px] px-2.5 border-b flex items-center justify-between gap-2 shrink-0 min-w-0 transition-colors ${
            isHintStep1
              ? 'bg-[#302A1D] border-[#E6B85C]/50 text-[#FCE8BA]'
              : isHintStep2
                ? 'bg-[#1B332F] border-[#4AB3A6]/50 text-[#D4F8F2]'
                : isHintComputing
                  ? 'bg-[#253042] border-[#6E9CE8]/45 text-[#CFE2FC]'
                  : 'bg-[#151C22] border-white/8 text-[#9EB0BE]'
          }`}>
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {isHintStep1 && (
              <span className="shrink-0 px-1 py-0.5 rounded bg-[#E6B85C]/25 border border-[#E6B85C]/50 text-[8.5px] font-bold uppercase tracking-wider text-[#FCE6B0]">
                1/2
              </span>
            )}
            {isHintStep2 && (
              <span className="shrink-0 px-1 py-0.5 rounded bg-[#4AB3A6]/25 border border-[#4AB3A6]/50 text-[8.5px] font-bold uppercase tracking-wider text-[#9CF2E6]">
                2/2
              </span>
            )}
            {isTony && <LockIcon size={11} className="text-[#E6B85C] shrink-0" />}
            <span
              className={`text-[10.5px] leading-none truncate ${
                isHintStep1 || isHintStep2 ? 'font-semibold' : 'font-medium'
              }`}>
              {hintLineText}
            </span>
          </div>
          {hintsAllowed && (
            <button
              type="button"
              onClick={handleToggleHintBudget}
              aria-pressed={hintBudget === 0}
              aria-label={
                hintBudget === 0
                  ? 'Switch back to 3 hints per game'
                  : 'Enable 0-hint challenge mode'
              }
              title={
                hintBudget === 0
                  ? '0-hint challenge ON — tap for 3 Hints'
                  : 'Switch to 0-hint challenge mode'
              }
              data-testid="bot-hint-budget-toggle-mobile"
              className={`relative shrink-0 min-h-[26px] px-2 rounded-md border text-[10px] font-mono-num font-bold whitespace-nowrap flex items-center transition-colors before:absolute before:-inset-y-2.5 before:-inset-x-1.5 before:content-[''] ${
                hintBudget === 0
                  ? 'bg-[#3B2A1E] border-[#E6B85C]/60 text-[#FCE2A6]'
                  : 'bg-[#202B33] active:bg-[#2A3842] border-white/15 text-[#CBD8E2]'
              }`}>
              {hintBudget === 0 ? '0 Hints' : '3 Hints'}
            </button>
          )}
        </div>
        {showResignConfirm && (
          <div className="px-2.5 py-1.5 bg-[#2E1E1D] border-b border-[#E57F6C]/55 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#FFE0DA] truncate">
              Resign match?
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowResignConfirm(false)}
                className="min-h-[34px] px-2.5 rounded-lg bg-[#3A434B] text-[11px] font-bold text-[#F5F2EB]">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmResign}
                className="min-h-[34px] px-2.5 rounded-lg bg-[#D46552] text-[11px] font-bold text-white">
                Resign
              </button>
            </div>
          </div>
        )}

        {showMobilePgnDrawer && (
          <div className="w-full px-2.5 py-2 bg-[#141D24] border-b border-[#6E9CE8]/40 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-[#24485E] border border-[#6E9CE8]/50 font-mono-num text-[9.5px] font-bold text-[#DCEAFE] shrink-0">
                  PGN {pgnResultToken}
                </span>
                <span className="text-[10.5px] text-[#B8C7D1] truncate">
                  Standard PGN ready for any chess analysis tool
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setShowMobilePgnDrawer(false);
                }}
                aria-label="Close PGN export bar"
                className="shrink-0 min-w-[32px] min-h-[32px] rounded-lg bg-[#253038] border border-white/15 text-[#E8EEF2] text-xs font-bold flex items-center justify-center">
                ×
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleDownloadPgn}
                className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  pgnDownloadSaved
                    ? 'bg-[#1D3E37] border-[#4AB3A6]/70 text-[#B4F7EA]'
                    : 'bg-[#24485E] active:bg-[#2D5873] border-[#6E9CE8]/55 text-white'
                }`}>
                {pgnDownloadSaved ? (
                  <>
                    <CheckIcon size={14} />
                    <span>Saved .pgn</span>
                  </>
                ) : (
                  <>
                    <DownloadIcon size={14} />
                    <span>Download .pgn</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleCopyPgn}
                className={`min-h-[44px] px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  pgnCopyStatus === 'copied'
                    ? 'bg-[#1D3E37] border-[#4AB3A6]/70 text-[#B4F7EA]'
                    : pgnCopyStatus === 'error'
                      ? 'bg-[#3A2220] border-[#E57F6C]/65 text-[#FFD7D1]'
                      : 'bg-[#2B363E] active:bg-[#35434D] border-white/18 text-[#F5F2EB]'
                }`}>
                {pgnCopyStatus === 'copied' ? (
                  <>
                    <CheckIcon size={14} />
                    <span>Copied!</span>
                  </>
                ) : pgnCopyStatus === 'error' ? (
                  <span>Copy Failed</span>
                ) : (
                  <>
                    <CopyIcon size={14} />
                    <span>Copy PGN</span>
                  </>
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setShowMobilePgnPreview((p) => !p);
              }}
              aria-expanded={showMobilePgnPreview}
              className="w-full min-h-[34px] px-2.5 rounded-lg bg-[#1C262E] border border-white/12 text-[11px] font-semibold text-[#C8D7E2] flex items-center justify-between gap-2">
              <span>{showMobilePgnPreview ? 'Hide PGN' : 'Show PGN'}</span>
              <ChevronDownIcon
                size={13}
                className={`transition-transform ${showMobilePgnPreview ? 'rotate-180' : ''}`}
              />
            </button>
            {showMobilePgnPreview && (
              <pre
                aria-label="Full ASCII PGN preview"
                className="w-full max-h-28 overflow-y-auto touch-auto rounded-lg bg-[#0F161B] border border-white/10 p-2 font-mono-num text-[10px] leading-relaxed text-[#DCE8EC] whitespace-pre-wrap break-words select-text">
                {currentPgn}
              </pre>
            )}
          </div>
        )}

        <div className="w-full px-2.5 py-1 flex items-center gap-2 border-b border-white/8">
          <span className="text-[9px] font-bold uppercase tracking-wider text-[#9AA8B0] shrink-0">
            Moves
          </span>
          <div
            ref={moveLogMobileRef}
            className="flex-1 min-w-0 overflow-x-auto touch-auto whitespace-nowrap flex items-center gap-1 font-mono-num text-[10.5px]">
            {movePairs.length === 0 ? (
              <span className="text-[#7F8C94] italic text-[10px]">
                Starting position
              </span>
            ) : (
              movePairs.map((pair, idx) => (
                <span
                  key={pair.num}
                  className={`px-1.5 py-0.5 rounded shrink-0 ${
                    idx === movePairs.length - 1
                      ? 'bg-[#2E7D73]/30 text-[#E9FAF7] border border-[#4AB3A6]/45 font-bold'
                      : 'bg-[#242E35] text-[#CFD8DC]'
                  }`}>
                  <span className="text-[#8DA0A8] mr-0.5">{pair.num}.</span>
                  {pair.white}
                  {pair.black ? ` ${pair.black}` : ''}
                </span>
              ))
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              setShowMobilePgnDrawer((p) => !p);
            }}
            aria-expanded={showMobilePgnDrawer}
            aria-label="Export full PGN"
            title="Export full PGN"
            className={`shrink-0 min-h-[30px] px-2 rounded-md border text-[10px] font-bold flex items-center gap-1 whitespace-nowrap transition-colors ${
              showMobilePgnDrawer
                ? 'bg-[#24485E] border-[#6E9CE8]/70 text-white'
                : 'bg-[#202C35] active:bg-[#2A3A46] border-[#6E9CE8]/40 text-[#BBD7FA]'
            }`}>
            <DownloadIcon size={11} />
            <span>PGN</span>
          </button>
        </div>

        <div
          className="w-full px-2 pt-1.5 grid grid-cols-6 [@media(max-height:450px)]:grid-cols-5 gap-1.5"
          style={{
            paddingBottom: 'calc(10px + env(safe-area-inset-bottom, 0px))',
          }}>
          <button
            type="button"
            onClick={handleUndo}
            disabled={!isTony && !canUndoMove}
            aria-label={
              isTony
                ? 'Undo locked — No takebacks against Tony'
                : 'Undo last move'
            }
            title={isTony ? 'No takebacks against Tony' : 'Undo last move'}
            data-testid="bot-undo-button-mobile"
            className={`col-span-2 [@media(max-height:450px)]:col-span-1 min-h-[44px] px-1.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 whitespace-nowrap ${
              isTony
                ? 'bg-[#20262B] active:bg-[#283037] text-[#A9B4BD] border-[#E6B85C]/35 cursor-pointer'
                : canUndoMove
                  ? 'bg-[#263138] text-[#F5F2EB] border-white/20'
                  : 'bg-[#1F272C]/70 text-[#7F8C94] border-white/10'
            }`}>
            {isTony ? (
              <>
                <LockIcon size={12} className="text-[#E6B85C]" />
                <span>Undo</span>
              </>
            ) : (
              <>
                <ArrowLeft size={14} />
                <span>Undo</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleHint}
            disabled={isHintButtonDisabled}
            aria-disabled={isTony ? 'true' : undefined}
            aria-label={hintButtonTooltip}
            title={hintButtonTooltip}
            data-testid="bot-hint-button-mobile"
            className={`col-span-2 [@media(max-height:450px)]:col-span-1 min-h-[44px] px-1.5 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1 whitespace-nowrap transition-all ${
              isTony
                ? 'bg-[#20262B] active:bg-[#283037] text-[#A9B4BD] border-[#E6B85C]/35 cursor-pointer'
                : isHintStep1
                  ? 'bg-[#E0A43B] active:bg-[#EBB24C] text-[#18130B] border-[#FCE2A8]/70'
                  : isHintStep2
                    ? 'bg-[#233230] active:bg-[#2B3E3B] text-[#B7DDD6] border-[#4AB3A6]/40'
                    : isHintExhausted
                      ? 'bg-[#1F272C]/70 text-[#7E8D96] border-white/10'
                      : 'bg-[#2E7D73] disabled:opacity-50 text-white border-[#96DCD2]/40'
            }`}>
            {isTony ? (
              <LockIcon size={12} className="text-[#E6B85C]" />
            ) : (
              <Sparkles size={13} className="shrink-0" />
            )}
            <span>{hintButtonLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              startNewGame(playerColor);
            }}
            className="col-span-2 [@media(max-height:450px)]:col-span-1 min-h-[44px] px-1.5 rounded-xl bg-[#263138] text-[#F5F2EB] border border-white/15 text-[11px] font-bold flex items-center justify-center gap-1 whitespace-nowrap">
            <RotateCw size={13} />
            <span>New</span>
          </button>

          <button
            type="button"
            disabled={isOfferDrawDisabled}
            onClick={handleOfferDraw}
            aria-label={
              pendingBotDrawOffer
                ? 'Accept bot draw offer'
                : isOfferDrawOnCooldown
                  ? `Offer Draw available in ${playerDrawCooldownMovesLeft} moves`
                  : 'Offer Draw'
            }
            className={`col-span-3 [@media(max-height:450px)]:col-span-1 min-h-[44px] px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center whitespace-nowrap transition-colors ${
              pendingBotDrawOffer
                ? 'bg-[#2E7D73] active:bg-[#389488] text-white border-[#96DCD2]/50'
                : isOfferDrawDisabled
                  ? 'bg-[#1F272C]/70 text-[#7F8C94] border-white/10'
                  : 'bg-[#253238] active:bg-[#30424A] text-[#CFEBE6] border-[#4AB3A6]/40'
            }`}>
            <span>
              {pendingBotDrawOffer
                ? 'Accept Draw'
                : isOfferDrawOnCooldown
                  ? `Draw (${playerDrawCooldownMovesLeft})`
                  : 'Offer Draw'}
            </span>
          </button>

          <button
            type="button"
            disabled={Boolean(gameOver)}
            onClick={() => {
              gameAudio.playCrispClick();
              setShowResignConfirm((prev) => !prev);
            }}
            className="col-span-3 [@media(max-height:450px)]:col-span-1 min-h-[44px] px-2 rounded-xl bg-[#2C2424] disabled:opacity-45 text-[#F4B4AA] border border-[#E57F6C]/35 text-[11px] font-bold flex items-center justify-center whitespace-nowrap">
            <span>Resign</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* FULL 4-PIECE PROMOTION PICKER (Q / R / B / N)                     */}
      {/* ================================================================= */}
      {pendingPromo && (
        <MenuOverlay
          tone="neutral"
          zIndex={58}
          backdropClassName="bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[min(90dvh,calc(100dvh-16px))] overflow-y-auto touch-auto flex flex-col items-center bg-[#232C32] border border-[#E6B85C]/50 rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 shadow-2xl">
            <div className="text-center">
              <div className="text-[11px] font-bold uppercase tracking-widest text-[#E6B85C]">
                Pawn Promotion
              </div>
              <h2 className="font-editorial text-2xl [@media(max-height:450px)]:text-xl font-bold text-[#F5F2EB]">
                Choose Promotion Piece
              </h2>
            </div>

            <div className="w-full grid grid-cols-2 gap-2.5">
              {PROMO_OPTIONS.map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  autoFocus={opt.type === 'queen'}
                  onClick={() => handleChoosePromotion(opt.type)}
                  className="min-h-[58px] px-3 py-2 rounded-xl bg-[#2D3840] hover:bg-[#384650] border border-white/15 text-[#F5F2EB] text-left flex items-center gap-2.5 active:scale-95 transition-all">
                  <div className="w-10 h-10 rounded-lg bg-[#1A2328] border border-white/12 flex items-center justify-center shrink-0">
                    <ChessPieceIcon
                      piece={opt.type}
                      side={playerColor}
                      pieceSet={pieceSet}
                      size={32}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-sm">{opt.label}</span>
                      {!showTouchControls && (
                        <span className="text-[10px] font-mono-num text-[#9AA8B0]">
                          [{opt.keyNum}]
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#B9C4C8]">{opt.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </MenuOverlay>
      )}

      {/* ================================================================= */}
      {/* MATCH OVER MODAL (Notation Breakdown + Mindset Tip + W/D/L)       */}
      {/* ================================================================= */}
      {gameOver && gameOverMeta && (
        <MenuOverlay
          tone={
            gameOverMeta.outcome === 'win'
              ? 'victory'
              : gameOverMeta.outcome === 'loss'
                ? 'danger'
                : 'neutral'
          }
          zIndex={52}
          backdropClassName="bg-black/80 backdrop-blur-sm">
          <div
            className="w-full max-w-md max-h-[min(90dvh,calc(100dvh-16px))] overflow-y-auto touch-auto flex flex-col items-center bg-[#1E272D] border rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5 shadow-2xl"
            style={{borderColor: botProfile.borderTint}}>
            <div
              className="text-[11px] font-mono-num font-bold uppercase tracking-widest"
              style={{color: botProfile.textAccent}}>
              {botProfile.name} ({botProfile.ratingLabel}) • {gameOverMeta.badge}
            </div>

            <h2 className="font-editorial text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl font-bold text-[#F5F2EB] text-center leading-tight">
              {gameOverMeta.title}
            </h2>

            {matchEndQuip && botQuipsEnabled && (
              <p
                className="w-full rounded-xl bg-[#151D23] border px-3 py-1.5 text-xs italic text-[#E1E8EE] text-center leading-snug line-clamp-2 [@media(max-height:450px)]:hidden"
                style={{borderColor: botProfile.borderTint}}>
                “{matchEndQuip}”
              </p>
            )}

            <div className="w-full grid grid-cols-2 gap-2 text-center bg-[#151D23] rounded-xl p-2.5 border border-white/10">
              <div>
                <div className="text-[10px] uppercase text-[#94A6B4]">
                  Total Moves
                </div>
                <div className="font-mono-num font-bold text-base text-[#F5F2EB]">
                  {movePairs.length}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[#94A6B4]">
                  Bot Record
                </div>
                <div className="font-mono-num font-bold text-base text-[#E6B85C]">
                  {formatBotWdlBadge(botStats)}
                </div>
              </div>
            </div>

            {/* Full PGN Export Row (Standard Seven Tag Roster + Both Sides + Result) */}
            <div className="w-full rounded-xl bg-[#162028] border border-[#6E9CE8]/30 p-2.5 [@media(max-height:450px)]:p-2 flex flex-col gap-2 [@media(max-height:450px)]:gap-1.5">
              <div className="flex items-center justify-between gap-2 min-w-0 [@media(max-height:450px)]:hidden">
                <span className="text-[10.5px] text-[#B8C7D1] truncate">
                  Standard PGN ready for any chess analysis tool
                </span>
                <span className="shrink-0 px-1.5 py-0.5 rounded bg-[#24485E]/80 border border-[#6E9CE8]/45 font-mono-num text-[10px] font-bold text-[#DCEAFE]">
                  {pgnResultToken}
                </span>
              </div>

              <div className="w-full grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPgn}
                  aria-label="Download .pgn"
                  title={`Download ${currentPgnFilename}`}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    pgnDownloadSaved
                      ? 'bg-[#1D3E37] border-[#4AB3A6]/75 text-[#B4F7EA]'
                      : 'bg-[#24485E] hover:bg-[#2D5873] border-[#6E9CE8]/55 text-white'
                  }`}>
                  {pgnDownloadSaved ? (
                    <>
                      <CheckIcon size={15} />
                      <span>Saved .pgn</span>
                    </>
                  ) : (
                    <>
                      <DownloadIcon size={15} />
                      <span>Download .pgn</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleCopyPgn}
                  aria-label="Copy PGN"
                  title="Copy full ASCII PGN to clipboard"
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    pgnCopyStatus === 'copied'
                      ? 'bg-[#1D3E37] border-[#4AB3A6]/75 text-[#B4F7EA]'
                      : pgnCopyStatus === 'error'
                        ? 'bg-[#3A2220] border-[#E57F6C]/65 text-[#FFD7D1]'
                        : 'bg-[#2B363E] hover:bg-[#35434D] border-white/18 text-[#F5F2EB]'
                  }`}>
                  {pgnCopyStatus === 'copied' ? (
                    <>
                      <CheckIcon size={15} />
                      <span>Copied!</span>
                    </>
                  ) : pgnCopyStatus === 'error' ? (
                    <span>Copy Failed</span>
                  ) : (
                    <>
                      <CopyIcon size={15} />
                      <span>Copy PGN</span>
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setShowPgnPreview((p) => !p);
                }}
                aria-expanded={showPgnPreview}
                className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg bg-[#1D2832] hover:bg-[#24323E] border border-white/10 text-[11px] font-semibold text-[#C8D7E2] flex items-center justify-between gap-2 transition-colors">
                <span>
                  {showPgnPreview ? 'Hide PGN' : 'Show PGN'} ({chessState.history.length}{' '}
                  {chessState.history.length === 1 ? 'ply' : 'plies'})
                </span>
                <ChevronDownIcon
                  size={14}
                  className={`text-[#93A8B7] transition-transform ${
                    showPgnPreview ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {showPgnPreview && (
                <pre
                  aria-label="Full ASCII PGN preview"
                  className="w-full max-h-36 overflow-y-auto touch-auto rounded-lg bg-[#0F161B] border border-white/10 p-2.5 font-mono-num text-[10.5px] leading-relaxed text-[#DCE8EC] whitespace-pre-wrap break-words select-text">
                  {currentPgn}
                </pre>
              )}
            </div>

            {/* Post-Match Notation Breakdown Strip + Field Guide link */}
            {featuredMatchMove && (
              <div className="w-full rounded-xl bg-[#182221] border border-white/10 overflow-hidden">
                <div className="w-full px-2.5 py-2 flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (decodedMatchMoves.length > 1) {
                        gameAudio.playCrispClick();
                        setShowNotationExpanded((p) => !p);
                      }
                    }}
                    className="flex-1 min-w-0 flex items-center gap-2 text-left">
                    <span className="shrink-0 px-1.5 py-0.5 rounded-md bg-[#2E7D73]/30 border border-[#4AB3A6]/45 font-mono-num text-[11px] font-bold text-[#F5F2EB] whitespace-nowrap">
                      {featuredMatchMove.san}
                    </span>
                    <span className="flex-1 min-w-0 text-[11px] text-[#CBE0DC] truncate">
                      {featuredMatchMove.explanation}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      onOpenFieldGuide('notation');
                    }}
                    className="shrink-0 min-h-[28px] px-2 py-0.5 rounded-md bg-[#213331] hover:bg-[#2B4340] border border-[#4AB3A6]/40 text-[10px] font-bold text-[#7FE2D6] whitespace-nowrap">
                    Full Guide →
                  </button>
                </div>
                {showNotationExpanded && decodedMatchMoves.length > 1 && (
                  <div className="border-t border-white/10 bg-[#131B1A] px-2.5 py-1.5 max-h-[100px] overflow-y-auto flex flex-col gap-1">
                    {decodedMatchMoves.map((entry, idx) => (
                      <div
                        key={`${entry.displayLabel}-${idx}`}
                        className="flex items-baseline gap-2 text-[11px]">
                        <span className="shrink-0 font-mono-num font-bold text-[#F2CF83] min-w-[54px]">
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

            {/* Rotating Mindset & Practical Tip */}
            {matchTip && (
              <div className="w-full rounded-xl bg-[#1A2422] border border-[#E6B85C]/25 px-2.5 py-1.5 text-[11px] text-[#DCE6E3] leading-snug text-center [@media(max-height:450px)]:hidden">
                {matchTip}
              </div>
            )}

            {/* Actions: Balanced 2×2 grid (360px safe, >= 48px tap targets) */}
            <div className="w-full grid grid-cols-2 gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  startNewGame(playerColor);
                }}
                className="min-h-[48px] px-2.5 sm:px-3 py-2 rounded-xl bg-[#2E7D73] hover:bg-[#389488] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-white/15 whitespace-nowrap">
                <Play size={14} className="fill-white shrink-0" />
                <span>Rematch</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playConfirmSelect();
                  startNewGame(opposite(playerColor));
                }}
                className="min-h-[48px] px-2.5 sm:px-3 py-2 rounded-xl bg-[#2B363E] hover:bg-[#35434D] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap">
                <RotateCw size={14} className="text-[#9BC0FA] shrink-0" />
                <span>Swap Sides</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  handleExitToBotsMenu();
                }}
                className="min-h-[48px] px-2.5 sm:px-3 py-2 rounded-xl bg-[#2B363E] hover:bg-[#35434D] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap">
                <Trophy size={14} className="text-[#E6B85C] shrink-0" />
                <span>Bots</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  handleBackToMap();
                }}
                data-testid="bot-match-over-level-map"
                className="min-h-[48px] px-2.5 sm:px-3 py-2 rounded-xl bg-[#2B363E] hover:bg-[#35434D] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap">
                <ArrowLeft size={14} className="text-[#4AB3A6] shrink-0" />
                <span>Level Map</span>
              </button>
            </div>
          </div>
        </MenuOverlay>
      )}
    </div>
  );
}
