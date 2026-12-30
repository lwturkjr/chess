/**
 * Tuned ~400-500 Strength Principled Beginner Bot AI ("Curious Novice")
 * + Clean Blunder-Free Hint Advisor.
 *
 * Design goals:
 * - Plays recognizable, principled beginner chess grounded in Chapter 7
 *   Opening Principles: control the center, Knights before Bishops,
 *   avoid aimless edge pawns / moving the same minor piece twice, castle
 *   early, and protect King safety — while naturally allowing occasional
 *   early Queen moves (e.g., Qh5, Qf3, Qd4, Qh4) like a real beginner.
 * - Includes deterministic human "Last Stand" defense when facing unavoidable
 *   or forced short checkmate (mate-in-1 scan + bounded mate-in-2 scan under
 *   a strict ms/node budget): turns blunder noise OFF, prolongs mate as long
 *   as possible (including spite checks), and tie-breaks on highest-value
 *   enemy piece captured, then check (+), then positional evaluation.
 * - Keeps authentic ~400-500 difficulty: tight natural noise (±45-60 cp in
 *   calm positions), misses undefended enemy pieces ~35-40% of the time
 *   (falling back to normal developing moves), occasionally leaves its own
 *   piece hanging (~25-30% in middlegame, lower in first 4 plies and never
 *   hanging the Queen trivially on moves 1-3), and recaptures ~73% of the time.
 * - Coherent middlegame & endgame: open/semi-open rook files, 7th-rank rooks,
 *   passed pawns, and King centralization once Queens leave the board.
 * - Executes well under 25ms worst case on desktop & mobile (zero worker overhead).
 * - Exports `suggestHintMove(state)` with clean deterministic 2-ply alpha-beta
 *   search and ZERO novice blindness or noise.
 */

import type {BotId} from './chapterProgression';
import {
  applyMove,
  BoardPiece,
  ChessCoord,
  ChessGameState,
  ChessMove,
  Color,
  computePositionKey,
  findKingCoord,
  getLegalMovesForState,
  isColorInCheck,
  isSquareAttacked,
  opposite,
  PIECE_VALUE_CP,
} from './chessRules';

export type BotTier = 'beginner' | 'advanced' | 'unorthodox';

export interface BeginnerBotProfile {
  id: BotId;
  name: string;
  tier: BotTier;
  rating: number | null;
  ratingLabel: string;
  eloTag: number | '?';
  accent: string;
  bgTint: string;
  borderTint: string;
  badgeBg: string;
  avatarBg: string;
  textAccent: string;
  tagline: string;
  description: string;
}

export const BEGINNER_BOT_PROFILES: ReadonlyArray<BeginnerBotProfile> = [
  {
    id: 'curious_novice',
    name: 'Curious Novice',
    tier: 'beginner',
    rating: 450,
    ratingLabel: '450',
    eloTag: 450,
    accent: '#6E9CE8',
    bgTint: 'rgba(110, 156, 232, 0.14)',
    borderTint: 'rgba(110, 156, 232, 0.52)',
    badgeBg: '#1A2533',
    avatarBg: '#24364E',
    textAccent: '#9BC0FA',
    tagline: 'Principled novice · natural mistakes',
    description:
      "Just happy to be at the board. Still double-checking how the knight moves and wondering why everyone says 'Carl' is bad—will grab an obvious free piece, but leaves plenty of chances to punish.",
  },
  {
    id: 'tactical_learner',
    name: 'Tactical Learner',
    tier: 'beginner',
    rating: 850,
    ratingLabel: '850',
    eloTag: 850,
    accent: '#57B894',
    bgTint: 'rgba(87, 184, 148, 0.14)',
    borderTint: 'rgba(87, 184, 148, 0.52)',
    badgeBg: '#162823',
    avatarBg: '#1E3C34',
    textAccent: '#9BE8C8',
    tagline: '2-ply tactics · spots hanging pieces',
    description:
      'High-energy and hungry for forks. Plays solid fundamentals and snaps up hanging pieces fast, though an eager streak can still walk straight into a deeper trap.',
  },
  {
    id: 'club_challenger',
    name: 'Club Challenger',
    tier: 'beginner',
    rating: 1200,
    ratingLabel: '1200',
    eloTag: 1200,
    accent: '#E09B4A',
    bgTint: 'rgba(224, 155, 74, 0.14)',
    borderTint: 'rgba(224, 155, 74, 0.54)',
    badgeBg: '#292118',
    avatarBg: '#3E2F1E',
    textAccent: '#F7C98E',
    tagline: 'Principled club player · human pacing',
    description:
      "Your classic Tuesday-night club regular. Opens cleanly, brings a little tabletop banter, and won't let sloppy blunders slide—expect a scrappy fight from move one to the endgame.",
  },
];

export const ADVANCED_BOT_PROFILES: ReadonlyArray<BeginnerBotProfile> = [
  {
    id: 'tournament_tactician',
    name: 'Tournament Tactician',
    tier: 'advanced',
    rating: 1650,
    ratingLabel: '1650',
    eloTag: 1650,
    accent: '#D97B66',
    bgTint: 'rgba(217, 123, 102, 0.14)',
    borderTint: 'rgba(217, 123, 102, 0.55)',
    badgeBg: '#2B1F1D',
    avatarBg: '#422B27',
    textAccent: '#F8B9AB',
    tagline: '3-ply + quiescence · zero blunder noise',
    description:
      'Calm, clinical, and brought a scoresheet. No gimmicks—just disciplined calculation, relentless pressure on weak squares, and zero patience for loose pieces.',
  },
  {
    id: 'strongest',
    name: 'Tony',
    tier: 'advanced',
    rating: 1950,
    ratingLabel: '1950',
    eloTag: 1950,
    accent: '#A987E0',
    bgTint: 'rgba(169, 135, 224, 0.16)',
    borderTint: 'rgba(169, 135, 224, 0.6)',
    badgeBg: '#241D33',
    avatarBg: '#352752',
    textAccent: '#DFCFFA',
    tagline: 'Zobrist TT · iterative depth 5–6',
    description:
      'The boardwalk shark. Slick-talking, razor-sharp, and plays for keeps—no takebacks at his table, so leave your blunders at home.',
  },
  {
    id: 'diego',
    name: 'Diego',
    tier: 'advanced',
    rating: 1950,
    ratingLabel: '1950',
    eloTag: 1950,
    accent: '#4AB3A6',
    bgTint: 'rgba(74, 179, 166, 0.16)',
    borderTint: 'rgba(74, 179, 166, 0.6)',
    badgeBg: '#182C2A',
    avatarBg: '#21403D',
    textAccent: '#9EF0E5',
    tagline: 'Friendly club sparring · blunder nudge',
    description:
      'Your friendly club sparring partner. Plays sharp chess, skips the ego, and taps the brakes if you hang something big—takebacks are always on the table.',
  },
  {
    id: 'richard',
    name: 'Richard',
    tier: 'advanced',
    rating: 1950,
    ratingLabel: '1950',
    eloTag: 1950,
    accent: '#6E9CE8',
    bgTint: 'rgba(110, 156, 232, 0.16)',
    borderTint: 'rgba(110, 156, 232, 0.6)',
    badgeBg: '#192638',
    avatarBg: '#233852',
    textAccent: '#B8D4FC',
    tagline: 'Practical club regular · clock scramble',
    description:
      'The polite, practical club regular. Keeps it crisp early, watches the clock tick down in the endgame, and always knows when to tip his King with grace.',
  },
];

export const UNORTHODOX_BOT_PROFILES: ReadonlyArray<BeginnerBotProfile> = [
  {
    id: 'lloyd',
    name: 'Lloyd',
    tier: 'unorthodox',
    rating: 1500,
    ratingLabel: '1500',
    eloTag: 1500,
    accent: '#E0844E',
    bgTint: 'rgba(224, 132, 78, 0.16)',
    borderTint: 'rgba(224, 132, 78, 0.58)',
    badgeBg: '#2B1F19',
    avatarBg: '#422D21',
    textAccent: '#FBC6A2',
    tagline: 'Offbeat f-pawn specialist · app creator',
    description:
      'Offbeat f-pawn specialist & app creator — Bird, Classical Dutch, Marshall Scandinavian, and zero respect for mainstream theory.',
  },
];

export const CLUB_REGULAR_BOT_IDS: ReadonlyArray<BotId> = [
  'strongest',
  'diego',
  'richard',
];

export const ALL_BOT_PROFILES: ReadonlyArray<BeginnerBotProfile> = [
  ...BEGINNER_BOT_PROFILES,
  ...ADVANCED_BOT_PROFILES,
  ...UNORTHODOX_BOT_PROFILES,
];

export function getBotProfile(botId: BotId): BeginnerBotProfile {
  return ALL_BOT_PROFILES.find((b) => b.id === botId) ?? BEGINNER_BOT_PROFILES[0];
}

const CENTER_SQUARES = new Set([
  '3,3', // d5
  '3,4', // e5
  '4,3', // d4
  '4,4', // e4
]);

const EXTENDED_CENTER = new Set([
  '2,2',
  '2,3',
  '2,4',
  '2,5',
  '3,2',
  '3,5',
  '4,2',
  '4,5',
  '5,2',
  '5,3',
  '5,4',
  '5,5',
]);

const CORE_CENTER_COORDS: ReadonlyArray<ChessCoord> = [
  {row: 3, col: 3}, // d5
  {row: 3, col: 4}, // e5
  {row: 4, col: 3}, // d4
  {row: 4, col: 4}, // e4
];

/** Natural opening pawn moves weighted by central control */
const OPENING_PAWN_BONUS_WHITE: Record<string, number> = {
  e2e4: 96,
  d2d4: 92,
  c2c4: 40,
  d2d3: 32,
  e2e3: 28,
};

const OPENING_PAWN_BONUS_BLACK: Record<string, number> = {
  e7e5: 96,
  d7d5: 92,
  c7c5: 66,
  e7e6: 54,
  d7d6: 52,
};

/** Aimless edge-pawn pushes penalized in the opening unless capturing/forced */
const EDGE_PAWN_MOVES_WHITE = new Set(['a2a3', 'a2a4', 'h2h3', 'h2h4']);
const EDGE_PAWN_MOVES_BLACK = new Set(['a7a6', 'a7a5', 'h7h6', 'h7h5']);

/** Natural Knight development squares */
const GOOD_KNIGHT_DEV_WHITE = new Set(['g1f3', 'b1c3']);
const OK_KNIGHT_DEV_WHITE = new Set(['g1e2', 'b1d2']);
const RIM_KNIGHT_DEV_WHITE = new Set(['b1a3', 'g1h3']);

const GOOD_KNIGHT_DEV_BLACK = new Set(['g8f6', 'b8c6']);
const OK_KNIGHT_DEV_BLACK = new Set(['g8e7', 'b8d7']);
const RIM_KNIGHT_DEV_BLACK = new Set(['b8a6', 'g8h6']);

/** Natural Bishop development squares */
const GOOD_BISHOP_DEV_WHITE = new Set([
  'f1c4',
  'f1b5',
  'f1e2',
  'f1d3',
  'c1f4',
  'c1e3',
  'c1g5',
  'c1d2',
]);
const GOOD_BISHOP_DEV_BLACK = new Set([
  'f8c5',
  'f8e7',
  'f8b4',
  'f8d6',
  'c8f5',
  'c8e6',
  'c8g4',
  'c8d7',
]);

/** Slight weakening pushes before castling */
const F_PAWN_MOVES_WHITE = new Set(['f2f3', 'f2f4']);
const F_PAWN_MOVES_BLACK = new Set(['f7f6', 'f7f5']);

const KNIGHT_DELTAS: ReadonlyArray<readonly [number, number]> = [
  [-2, -1],
  [-2, 1],
  [-1, -2],
  [-1, 2],
  [1, -2],
  [1, 2],
  [2, -1],
  [2, 1],
];

const KING_DELTAS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

const BISHOP_DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

const ROOK_DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

const QUEEN_DIRS: ReadonlyArray<readonly [number, number]> = [
  ...ROOK_DIRS,
  ...BISHOP_DIRS,
];

function pieceValue(type: BoardPiece['type']): number {
  return PIECE_VALUE_CP[type];
}

function inBoard(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

// ============================================================================
// FAST BOUNDED MATE-DEFENSE HELPERS (Strict < 25ms CPU Budget)
// Skips SAN formatting & only tests defender legality when a move gives check!
// ============================================================================

const MATE_SCAN_BUDGET_MS = 18;
const MATE2_START_THRESHOLD_MS = 13;
const MAX_MATE2_NODES = 1200;

interface LiteMove {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  pieceType: BoardPiece['type'];
  color: Color;
  isCapture: boolean;
  isEnPassant?: boolean;
  epRow?: number;
  epCol?: number;
  isCastle?: 'kingside' | 'queenside';
  rookFromCol?: number;
  rookToCol?: number;
  promotion?: 'queen' | 'knight';
}

interface MateScanBudget {
  deadlineMs: number;
  nodesRemaining: number;
  timedOut: boolean;
}

function copyBoardFast(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
): Array<Array<BoardPiece | null>> {
  const out = new Array<Array<BoardPiece | null>>(8);
  for (let r = 0; r < 8; r++) {
    out[r] = board[r].slice();
  }
  return out;
}

function applyLiteMove(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  m: LiteMove,
): Array<Array<BoardPiece | null>> {
  const next = copyBoardFast(board);
  const moving = next[m.fromRow][m.fromCol];
  if (!moving) return next;
  next[m.fromRow][m.fromCol] = null;
  if (m.isEnPassant && m.epRow !== undefined && m.epCol !== undefined) {
    next[m.epRow][m.epCol] = null;
  }
  next[m.toRow][m.toCol] = m.promotion
    ? {id: moving.id, color: moving.color, type: m.promotion}
    : moving;
  if (m.isCastle && m.rookFromCol !== undefined && m.rookToCol !== undefined) {
    const rook = next[m.fromRow][m.rookFromCol];
    next[m.fromRow][m.rookFromCol] = null;
    next[m.fromRow][m.rookToCol] = rook;
  }
  return next;
}

function updateCastlingRightsFast(
  prev: ChessGameState['castling'],
  m: Pick<LiteMove, 'fromRow' | 'fromCol' | 'toRow' | 'toCol' | 'pieceType' | 'color'>,
): ChessGameState['castling'] {
  if (!prev.wK && !prev.wQ && !prev.bK && !prev.bQ) return prev;
  let {wK, wQ, bK, bQ} = prev;
  if (m.pieceType === 'king') {
    if (m.color === 'white') {
      wK = false;
      wQ = false;
    } else {
      bK = false;
      bQ = false;
    }
  }
  if (m.fromRow === 7 && m.fromCol === 0) wQ = false;
  if (m.fromRow === 7 && m.fromCol === 7) wK = false;
  if (m.fromRow === 0 && m.fromCol === 0) bQ = false;
  if (m.fromRow === 0 && m.fromCol === 7) bK = false;
  if (m.toRow === 7 && m.toCol === 0) wQ = false;
  if (m.toRow === 7 && m.toCol === 7) wK = false;
  if (m.toRow === 0 && m.toCol === 0) bQ = false;
  if (m.toRow === 0 && m.toCol === 7) bK = false;
  return {wK, wQ, bK, bQ};
}

function computeNextEpFast(m: Pick<LiteMove, 'fromRow' | 'fromCol' | 'toRow' | 'pieceType'>): ChessCoord | null {
  return m.pieceType === 'pawn' && Math.abs(m.toRow - m.fromRow) === 2
    ? {row: (m.fromRow + m.toRow) / 2, col: m.fromCol}
    : null;
}

function generateLitePseudoMoves(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  side: Color,
  castling: ChessGameState['castling'],
  enPassant: ChessCoord | null,
  includeKnightPromo: boolean,
): LiteMove[] {
  const moves: LiteMove[] = [];
  const enemy = opposite(side);

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.color !== side) continue;

      if (p.type === 'pawn') {
        const dir = side === 'white' ? -1 : 1;
        const startRow = side === 'white' ? 6 : 1;
        const promoRow = side === 'white' ? 0 : 7;

        const r1 = r + dir;
        if (inBoard(r1, c) && !board[r1][c]) {
          if (r1 === promoRow) {
            moves.push({
              fromRow: r,
              fromCol: c,
              toRow: r1,
              toCol: c,
              pieceType: 'pawn',
              color: side,
              isCapture: false,
              promotion: 'queen',
            });
            if (includeKnightPromo) {
              moves.push({
                fromRow: r,
                fromCol: c,
                toRow: r1,
                toCol: c,
                pieceType: 'pawn',
                color: side,
                isCapture: false,
                promotion: 'knight',
              });
            }
          } else {
            moves.push({
              fromRow: r,
              fromCol: c,
              toRow: r1,
              toCol: c,
              pieceType: 'pawn',
              color: side,
              isCapture: false,
            });
            const r2 = r + dir * 2;
            if (r === startRow && inBoard(r2, c) && !board[r2][c]) {
              moves.push({
                fromRow: r,
                fromCol: c,
                toRow: r2,
                toCol: c,
                pieceType: 'pawn',
                color: side,
                isCapture: false,
              });
            }
          }
        }

        for (let di = -1; di <= 1; di += 2) {
          const cc = c + di;
          if (!inBoard(r1, cc)) continue;
          const target = board[r1][cc];
          if (target && target.color === enemy) {
            if (r1 === promoRow) {
              moves.push({
                fromRow: r,
                fromCol: c,
                toRow: r1,
                toCol: cc,
                pieceType: 'pawn',
                color: side,
                isCapture: true,
                promotion: 'queen',
              });
              if (includeKnightPromo) {
                moves.push({
                  fromRow: r,
                  fromCol: c,
                  toRow: r1,
                  toCol: cc,
                  pieceType: 'pawn',
                  color: side,
                  isCapture: true,
                  promotion: 'knight',
                });
              }
            } else {
              moves.push({
                fromRow: r,
                fromCol: c,
                toRow: r1,
                toCol: cc,
                pieceType: 'pawn',
                color: side,
                isCapture: true,
              });
            }
          } else if (enPassant && enPassant.row === r1 && enPassant.col === cc) {
            const epVictim = board[r][cc];
            if (epVictim && epVictim.color === enemy && epVictim.type === 'pawn') {
              moves.push({
                fromRow: r,
                fromCol: c,
                toRow: r1,
                toCol: cc,
                pieceType: 'pawn',
                color: side,
                isCapture: true,
                isEnPassant: true,
                epRow: r,
                epCol: cc,
              });
            }
          }
        }
      } else if (p.type === 'knight') {
        for (let i = 0; i < KNIGHT_DELTAS.length; i++) {
          const nr = r + KNIGHT_DELTAS[i][0];
          const nc = c + KNIGHT_DELTAS[i][1];
          if (!inBoard(nr, nc)) continue;
          const target = board[nr][nc];
          if (target && target.color === side) continue;
          moves.push({
            fromRow: r,
            fromCol: c,
            toRow: nr,
            toCol: nc,
            pieceType: 'knight',
            color: side,
            isCapture: Boolean(target),
          });
        }
      } else if (p.type === 'king') {
        for (let i = 0; i < KING_DELTAS.length; i++) {
          const nr = r + KING_DELTAS[i][0];
          const nc = c + KING_DELTAS[i][1];
          if (!inBoard(nr, nc)) continue;
          const target = board[nr][nc];
          if (target && target.color === side) continue;
          moves.push({
            fromRow: r,
            fromCol: c,
            toRow: nr,
            toCol: nc,
            pieceType: 'king',
            color: side,
            isCapture: Boolean(target),
          });
        }
        const homeRow = side === 'white' ? 7 : 0;
        const canKS = side === 'white' ? castling.wK : castling.bK;
        const canQS = side === 'white' ? castling.wQ : castling.bQ;
        if (
          r === homeRow &&
          c === 4 &&
          (canKS || canQS) &&
          !isSquareAttacked(board, homeRow, 4, enemy)
        ) {
          if (canKS) {
            const ksRook = board[homeRow][7];
            if (
              ksRook &&
              ksRook.color === side &&
              ksRook.type === 'rook' &&
              !board[homeRow][5] &&
              !board[homeRow][6] &&
              !isSquareAttacked(board, homeRow, 5, enemy) &&
              !isSquareAttacked(board, homeRow, 6, enemy)
            ) {
              moves.push({
                fromRow: homeRow,
                fromCol: 4,
                toRow: homeRow,
                toCol: 6,
                pieceType: 'king',
                color: side,
                isCapture: false,
                isCastle: 'kingside',
                rookFromCol: 7,
                rookToCol: 5,
              });
            }
          }
          if (canQS) {
            const qsRook = board[homeRow][0];
            if (
              qsRook &&
              qsRook.color === side &&
              qsRook.type === 'rook' &&
              !board[homeRow][1] &&
              !board[homeRow][2] &&
              !board[homeRow][3] &&
              !isSquareAttacked(board, homeRow, 3, enemy) &&
              !isSquareAttacked(board, homeRow, 2, enemy)
            ) {
              moves.push({
                fromRow: homeRow,
                fromCol: 4,
                toRow: homeRow,
                toCol: 2,
                pieceType: 'king',
                color: side,
                isCapture: false,
                isCastle: 'queenside',
                rookFromCol: 0,
                rookToCol: 3,
              });
            }
          }
        }
      } else {
        const dirs =
          p.type === 'bishop'
            ? BISHOP_DIRS
            : p.type === 'rook'
              ? ROOK_DIRS
              : QUEEN_DIRS;
        for (let d = 0; d < dirs.length; d++) {
          const dr = dirs[d][0];
          const dc = dirs[d][1];
          let nr = r + dr;
          let nc = c + dc;
          while (inBoard(nr, nc)) {
            const target = board[nr][nc];
            if (target) {
              if (target.color === enemy) {
                moves.push({
                  fromRow: r,
                  fromCol: c,
                  toRow: nr,
                  toCol: nc,
                  pieceType: p.type,
                  color: side,
                  isCapture: true,
                });
              }
              break;
            }
            moves.push({
              fromRow: r,
              fromCol: c,
              toRow: nr,
              toCol: nc,
              pieceType: p.type,
              color: side,
              isCapture: false,
            });
            nr += dr;
            nc += dc;
          }
        }
      }
    }
  }

  return moves;
}

function hasAnyLegalMoveFast(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  side: Color,
  castling: ChessGameState['castling'],
  enPassant: ChessCoord | null,
): boolean {
  const pseudo = generateLitePseudoMoves(board, side, castling, enPassant, false);
  for (let i = 0; i < pseudo.length; i++) {
    const next = applyLiteMove(board, pseudo[i]);
    if (!isColorInCheck(next, side)) return true;
  }
  return false;
}

/**
 * Ultra-fast 1-ply mate-in-1 detector: checks whether `attacker` has any legal
 * move delivering checkmate immediately. Returns true on the first mate found.
 */
function hasMateInOneFast(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  attacker: Color,
  castling: ChessGameState['castling'],
  enPassant: ChessCoord | null,
): boolean {
  const defender = opposite(attacker);
  const pseudo = generateLitePseudoMoves(board, attacker, castling, enPassant, true);
  for (let i = 0; i < pseudo.length; i++) {
    const m = pseudo[i];
    const next = applyLiteMove(board, m);
    if (isColorInCheck(next, attacker)) continue;
    // Fast-path: a move can only be checkmate if it actually gives check
    if (!isColorInCheck(next, defender)) continue;
    const nextCast = updateCastlingRightsFast(castling, m);
    const nextEp = computeNextEpFast(m);
    if (!hasAnyLegalMoveFast(next, defender, nextCast, nextEp)) {
      return true;
    }
  }
  return false;
}

/**
 * Bounded 2-ply forced mate detector: given a position where `attacker` is to
 * move (and does NOT already have mate-in-1), checks whether `attacker` has a
 * forcing move `e1` such that every legal reply by `defender` permits mate-in-1.
 * Respects a strict millisecond + node budget so the UI never stalls.
 */
function hasForcedMateInTwoFast(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  attacker: Color,
  castling: ChessGameState['castling'],
  enPassant: ChessCoord | null,
  budget: MateScanBudget,
): boolean | 'unknown' {
  if (budget.timedOut || budget.nodesRemaining <= 0 || nowMs() >= budget.deadlineMs) {
    budget.timedOut = true;
    return 'unknown';
  }
  const defender = opposite(attacker);
  const oppPseudo = generateLitePseudoMoves(board, attacker, castling, enPassant, true);

  // Order opponent candidates: checks first, then captures, then major pieces
  const oppLegal: Array<{
    m: LiteMove;
    next: Array<Array<BoardPiece | null>>;
    isCheck: boolean;
    priority: number;
  }> = [];

  for (let i = 0; i < oppPseudo.length; i++) {
    const m = oppPseudo[i];
    const next = applyLiteMove(board, m);
    if (isColorInCheck(next, attacker)) continue;
    const isCheck = isColorInCheck(next, defender);
    let priority = 0;
    if (isCheck) priority += 100;
    if (m.isCapture) priority += 30;
    if (m.promotion) priority += 50;
    if (m.pieceType === 'queen' || m.pieceType === 'rook') priority += 12;
    oppLegal.push({m, next, isCheck, priority});
  }

  oppLegal.sort((a, b) => b.priority - a.priority);

  for (let i = 0; i < oppLegal.length; i++) {
    if (budget.nodesRemaining <= 0 || nowMs() >= budget.deadlineMs) {
      budget.timedOut = true;
      return 'unknown';
    }
    const entry = oppLegal[i];
    const eCast = updateCastlingRightsFast(castling, entry.m);
    const eEp = computeNextEpFast(entry.m);
    const defPseudo = generateLitePseudoMoves(entry.next, defender, eCast, eEp, false);

    let defLegalCount = 0;
    let foundSurvivalReply = false;

    for (let j = 0; j < defPseudo.length; j++) {
      if (budget.nodesRemaining <= 0 || nowMs() >= budget.deadlineMs) {
        budget.timedOut = true;
        return 'unknown';
      }
      const dm = defPseudo[j];
      const dNext = applyLiteMove(entry.next, dm);
      if (isColorInCheck(dNext, defender)) continue;
      defLegalCount += 1;
      budget.nodesRemaining -= 1;

      const dCast = updateCastlingRightsFast(eCast, dm);
      const dEp = computeNextEpFast(dm);
      if (!hasMateInOneFast(dNext, attacker, dCast, dEp)) {
        foundSurvivalReply = true;
        break;
      }
    }

    // Immediate stalemate is a draw, NOT a forced mate-in-2
    if (defLegalCount === 0) {
      if (entry.isCheck) return true;
      continue;
    }

    if (!foundSurvivalReply) {
      return true;
    }
  }

  return false;
}

function countNonKingPieces(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
): number {
  let count = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type !== 'king') count += 1;
    }
  }
  return count;
}

/**
 * Returns the centipawn value of the cheapest `attacker` piece attacking (row, col),
 * or Infinity if no piece attacks it.
 */
function getLowestAttackerValue(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  row: number,
  col: number,
  attacker: Color,
): number {
  let lowest = Infinity;

  // Pawn attackers (cheapest: 100)
  const pawnSrcRow = attacker === 'white' ? row + 1 : row - 1;
  if (pawnSrcRow >= 0 && pawnSrcRow < 8) {
    if (col - 1 >= 0) {
      const p = board[pawnSrcRow][col - 1];
      if (p && p.color === attacker && p.type === 'pawn') return PIECE_VALUE_CP.pawn;
    }
    if (col + 1 < 8) {
      const p = board[pawnSrcRow][col + 1];
      if (p && p.color === attacker && p.type === 'pawn') return PIECE_VALUE_CP.pawn;
    }
  }

  // Knight attackers (320)
  for (const [dr, dc] of KNIGHT_DELTAS) {
    const r = row + dr;
    const c = col + dc;
    if (!inBoard(r, c)) continue;
    const p = board[r][c];
    if (p && p.color === attacker && p.type === 'knight') {
      lowest = Math.min(lowest, PIECE_VALUE_CP.knight);
    }
  }

  // Bishop / Queen diagonal rays
  for (const [dr, dc] of BISHOP_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (inBoard(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === attacker && (p.type === 'bishop' || p.type === 'queen')) {
          lowest = Math.min(lowest, PIECE_VALUE_CP[p.type]);
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Rook / Queen orthogonal rays
  for (const [dr, dc] of ROOK_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (inBoard(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === attacker && (p.type === 'rook' || p.type === 'queen')) {
          lowest = Math.min(lowest, PIECE_VALUE_CP[p.type]);
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // King attacker (only relevant if no cheaper attacker)
  for (const [dr, dc] of KING_DELTAS) {
    const r = row + dr;
    const c = col + dc;
    if (!inBoard(r, c)) continue;
    const p = board[r][c];
    if (p && p.color === attacker && p.type === 'king') {
      lowest = Math.min(lowest, PIECE_VALUE_CP.king);
    }
  }

  return lowest;
}

function isPassedPawn(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  row: number,
  col: number,
  color: Color,
): boolean {
  const enemy = opposite(color);
  const dir = color === 'white' ? -1 : 1;
  const minFile = Math.max(0, col - 1);
  const maxFile = Math.min(7, col + 1);
  for (let r = row + dir; r >= 0 && r < 8; r += dir) {
    for (let c = minFile; c <= maxFile; c++) {
      const p = board[r][c];
      if (p && p.color === enemy && p.type === 'pawn') {
        return false;
      }
    }
  }
  return true;
}

function getRookFileStatus(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  col: number,
  color: Color,
): 'open' | 'semi_open' | 'closed' {
  let hasFriendlyPawn = false;
  let hasEnemyPawn = false;
  for (let r = 0; r < 8; r++) {
    const p = board[r][col];
    if (p && p.type === 'pawn') {
      if (p.color === color) hasFriendlyPawn = true;
      else hasEnemyPawn = true;
    }
  }
  if (!hasFriendlyPawn && !hasEnemyPawn) return 'open';
  if (!hasFriendlyPawn && hasEnemyPawn) return 'semi_open';
  return 'closed';
}

interface DevelopmentCounts {
  developedKnights: number;
  undevelopedKnights: number;
  developedBishops: number;
  undevelopedBishops: number;
  undevelopedMinors: number;
}

function countDevelopment(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  color: Color,
): DevelopmentCounts {
  const backRow = color === 'white' ? 7 : 0;
  let developedKnights = 0;
  let undevelopedKnights = 0;
  let developedBishops = 0;
  let undevelopedBishops = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.color !== color) continue;
      if (p.type === 'knight') {
        if (r === backRow && (c === 1 || c === 6)) {
          undevelopedKnights += 1;
        } else {
          developedKnights += 1;
        }
      } else if (p.type === 'bishop') {
        if (r === backRow && (c === 2 || c === 5)) {
          undevelopedBishops += 1;
        } else {
          developedBishops += 1;
        }
      }
    }
  }

  return {
    developedKnights,
    undevelopedKnights,
    developedBishops,
    undevelopedBishops,
    undevelopedMinors: undevelopedKnights + undevelopedBishops,
  };
}

function hasSideCastled(state: ChessGameState, color: Color): boolean {
  for (let i = 0; i < state.history.length; i++) {
    const h = state.history[i];
    if (h.color === color && h.move.isCastle) return true;
  }
  return false;
}

function canSideStillCastle(state: ChessGameState, color: Color): boolean {
  return color === 'white'
    ? state.castling.wK || state.castling.wQ
    : state.castling.bK || state.castling.bQ;
}

function hasQueensOnBoard(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
): boolean {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type === 'queen') return true;
    }
  }
  return false;
}

/**
 * Clean, deterministic positional evaluation from `perspective`'s point of view
 * (in centipawns). Zero randomness or novice blindness — safe for both the bot's
 * base evaluation and `suggestHintMove`.
 */
export function evaluatePosition(
  state: ChessGameState,
  perspective: Color,
): number {
  const enemy = opposite(perspective);
  let score = 0;
  const ply = state.history.length;
  const isEndgame = !hasQueensOnBoard(state.board);

  let whiteDevKnights = 0;
  let blackDevKnights = 0;
  let whiteDevBishops = 0;
  let blackDevBishops = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      const sign = p.color === perspective ? 1 : -1;
      const backRow = p.color === 'white' ? 7 : 0;
      let val = pieceValue(p.type);

      // Center occupation bonus
      const key = `${r},${c}`;
      if (CENTER_SQUARES.has(key)) {
        val +=
          p.type === 'pawn'
            ? 32
            : p.type === 'knight'
              ? 28
              : p.type === 'bishop'
                ? 20
                : p.type === 'queen' && ply >= 14
                  ? 10
                  : 8;
      } else if (EXTENDED_CENTER.has(key)) {
        val +=
          p.type === 'pawn'
            ? 12
            : p.type === 'knight'
              ? 16
              : p.type === 'bishop'
                ? 14
                : p.type === 'queen' && ply >= 14
                  ? 6
                  : 4;
      }

      // Opening & middlegame development (knights before bishops, avoid rim knights)
      if (ply < 22) {
        if (p.type === 'knight') {
          if (r !== backRow || (c !== 1 && c !== 6)) {
            if (c === 0 || c === 7) {
              val -= 24;
            } else {
              val += 24;
              if (p.color === 'white') whiteDevKnights += 1;
              else blackDevKnights += 1;
            }
          }
        } else if (p.type === 'bishop') {
          if (r !== backRow || (c !== 2 && c !== 5)) {
            val += 18;
            if (p.color === 'white') whiteDevBishops += 1;
            else blackDevBishops += 1;
          }
        }
      }

      // Pawn advancement & passed pawns
      if (p.type === 'pawn') {
        const advance = p.color === 'white' ? 6 - r : r - 1;
        const isEdgeFile = c === 0 || c === 7;
        const isCenterFile = c >= 2 && c <= 5;
        if (isEndgame || !isEdgeFile || ply >= 20) {
          val += Math.max(0, advance) * (isCenterFile ? 6 : 4);
        }
        if (advance >= 2 && isPassedPawn(state.board, r, c, p.color)) {
          val += isEndgame
            ? 24 + (advance - 1) * 20
            : 12 + (advance - 1) * 9;
        }
      }

      // Rook activity: open / semi-open files & 7th rank
      if (p.type === 'rook') {
        const fileStatus = getRookFileStatus(state.board, c, p.color);
        if (fileStatus === 'open') val += 22;
        else if (fileStatus === 'semi_open') val += 12;
        const seventhRow = p.color === 'white' ? 1 : 6;
        if (r === seventhRow) val += 20;
      }

      // Endgame King centralization once Queens are off
      if (p.type === 'king' && isEndgame) {
        const distCenter = Math.abs(r - 3.5) + Math.abs(c - 3.5);
        val += Math.round((5 - distCenter) * 9);
      }

      score += sign * val;
    }
  }

  // Gentle reward for having at least one Knight developed alongside Bishop(s)
  if (ply < 20) {
    if (whiteDevBishops > 0 && whiteDevKnights > 0) {
      score += perspective === 'white' ? 8 : -8;
    }
    if (blackDevBishops > 0 && blackDevKnights > 0) {
      score += perspective === 'black' ? 8 : -8;
    }
  }

  // Core center control (lightweight tactical signal in opening & early middlegame)
  if (ply < 24) {
    for (let i = 0; i < CORE_CENTER_COORDS.length; i++) {
      const sq = CORE_CENTER_COORDS[i];
      if (isSquareAttacked(state.board, sq.row, sq.col, perspective)) {
        score += 6;
      }
      if (isSquareAttacked(state.board, sq.row, sq.col, enemy)) {
        score -= 6;
      }
    }
  }

  // King safety in opening/middlegame: castling & preserving castling rights
  if (!isEndgame && ply < 34) {
    for (const side of ['white', 'black'] as const) {
      const sign = side === perspective ? 1 : -1;
      const castled = hasSideCastled(state, side);
      const canCastle = canSideStillCastle(state, side);
      if (castled) {
        score += sign * 42;
      } else if (!canCastle && ply < 26) {
        score -= sign * 26;
      } else if (canCastle && ply < 20) {
        // Slightly reward clearing the kingside castling path (f1-g1 / f8-g8)
        const ksAllowed =
          side === 'white' ? state.castling.wK : state.castling.bK;
        if (ksAllowed) {
          const backRow = side === 'white' ? 7 : 0;
          if (!state.board[backRow][5]) score += sign * 6;
          if (!state.board[backRow][6]) score += sign * 6;
        }
      }
    }
  }

  // Mild bonus for keeping pressure via check
  if (
    state.history.length > 0 &&
    state.history[state.history.length - 1].move.isCheck
  ) {
    const lastMover = state.history[state.history.length - 1].color;
    score += lastMover === perspective ? 10 : -10;
  }

  return score;
}

/**
 * Detects obvious dead-drawn quiet positions with low material and no progress:
 * - Opposite-colored bishops with no rooks, queens, or knights and few (<= 2)
 *   or fully mutually blocked pawns
 * - Bare single-minor vs single-minor endgames with no pawns/rooks/queens
 *   (e.g., K+B vs K+B, K+N vs K+N, K+B vs K+N)
 */
export function isDeadDrawLike(state: ChessGameState): boolean {
  let queens = 0;
  let rooks = 0;
  let knights = 0;
  let whiteKnights = 0;
  let blackKnights = 0;
  const whiteBishopColors: number[] = [];
  const blackBishopColors: number[] = [];
  const pawns: Array<{row: number; col: number; color: Color}> = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p || p.type === 'king') continue;
      if (p.type === 'queen') {
        queens += 1;
        return false;
      }
      if (p.type === 'rook') {
        rooks += 1;
        return false;
      }
      if (p.type === 'knight') {
        knights += 1;
        if (p.color === 'white') whiteKnights += 1;
        else blackKnights += 1;
      } else if (p.type === 'bishop') {
        const sqColor = (r + c) % 2;
        if (p.color === 'white') whiteBishopColors.push(sqColor);
        else blackBishopColors.push(sqColor);
      } else if (p.type === 'pawn') {
        pawns.push({row: r, col: c, color: p.color});
      }
    }
  }

  if (queens > 0 || rooks > 0) return false;

  const whiteMinors = whiteKnights + whiteBishopColors.length;
  const blackMinors = blackKnights + blackBishopColors.length;

  // Bare minor-vs-minor with zero pawns (K+B vs K+B, K+N vs K+N, K+B vs K+N)
  if (pawns.length === 0 && whiteMinors <= 1 && blackMinors <= 1) {
    return true;
  }

  // Opposite-colored bishops with no other pieces and few/blocked pawns
  if (
    knights === 0 &&
    whiteBishopColors.length === 1 &&
    blackBishopColors.length === 1 &&
    whiteBishopColors[0] !== blackBishopColors[0]
  ) {
    if (pawns.length <= 2) {
      return true;
    }
    if (pawns.length <= 6) {
      const allBlocked = pawns.every((pawn) => {
        const aheadRow = pawn.color === 'white' ? pawn.row - 1 : pawn.row + 1;
        if (aheadRow < 0 || aheadRow >= 8) return true;
        const aheadPiece = state.board[aheadRow][pawn.col];
        return (
          aheadPiece !== null &&
          aheadPiece.type === 'pawn' &&
          aheadPiece.color !== pawn.color
        );
      });
      if (allBlocked) return true;
    }
  }

  return false;
}

/**
 * Picks a move for **Curious Novice (~450)** from the current legal moves.
 * Plays principled opening chess grounded in Chapter 7 while still making
 * human-like ~400-500 oversights (occasionally missing or hanging a piece).
 */
export function pickCuriousNoviceMove(state: ChessGameState): ChessMove | null {
  const botColor = state.turn;
  const enemy = opposite(botColor);
  const legal = getLegalMovesForState(state, botColor);
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];

  const ply = state.history.length;
  const isOpening = ply < 20;
  const isEarlyOpening = ply < 16; // full move <= 8
  const inCheck = isColorInCheck(state.board, botColor);
  const backRow = botColor === 'white' ? 7 : 0;

  // 1. Mate-in-1: Curious Novice spots and plays it ~88% of the time
  const mateMoves = legal.filter((m) => m.isCheckmate);
  if (mateMoves.length > 0 && Math.random() < 0.88) {
    return mateMoves[Math.floor(Math.random() * mateMoves.length)];
  }

  // 2. Fast Mate-Defense & Human "Last Stand" Scan (Strict < 25ms Budget)
  const scanStart = nowMs();
  const scanBudget: MateScanBudget = {
    deadlineMs: scanStart + MATE_SCAN_BUDGET_MS,
    nodesRemaining: MAX_MATE2_NODES,
    timedOut: false,
  };

  interface EvaluatedMove {
    move: ChessMove;
    next: ChessGameState;
    baseEval: number;
    /** 0 = mated in 1, 1 = forced mate-in-2, 2 = survives beyond mate-in-2 (or stalemate/checkmate) */
    survivalTier: 0 | 1 | 2;
    capturedValue: number;
  }

  const evaluated: EvaluatedMove[] = new Array(legal.length);
  let matedIn1Count = 0;

  for (let i = 0; i < legal.length; i++) {
    const move = legal[i];
    const next = applyMove(state, move);
    const baseEval = evaluatePosition(next, botColor);
    const capturedValue =
      move.isCapture && move.capturedType ? pieceValue(move.capturedType) : 0;

    let survivalTier: 0 | 1 | 2 = 2;
    if (!move.isCheckmate && !move.isStalemate) {
      if (hasMateInOneFast(next.board, enemy, next.castling, next.enPassant)) {
        survivalTier = 0;
        matedIn1Count += 1;
      }
    }

    evaluated[i] = {
      move,
      next,
      baseEval,
      survivalTier,
      capturedValue,
    };
  }

  const nonMatedIn1Count = legal.length - matedIn1Count;
  const nonKingCount = countNonKingPieces(state.board);
  const shouldScanMate2 =
    nonMatedIn1Count > 0 &&
    nowMs() - scanStart < MATE2_START_THRESHOLD_MS &&
    (nonMatedIn1Count <= 18 || inCheck || nonKingCount <= 14 || matedIn1Count > 0);

  let forcedMate2Count = 0;
  if (shouldScanMate2) {
    // Check mate-in-2 for surviving moves (prioritize quiet/weakest captures last or simply scan within budget)
    for (let i = 0; i < evaluated.length; i++) {
      const ev = evaluated[i];
      if (ev.survivalTier !== 2 || ev.move.isCheckmate || ev.move.isStalemate) {
        continue;
      }
      if (scanBudget.timedOut || scanBudget.nodesRemaining <= 0 || nowMs() >= scanBudget.deadlineMs) {
        break;
      }
      const res = hasForcedMateInTwoFast(
        ev.next.board,
        enemy,
        ev.next.castling,
        ev.next.enPassant,
        scanBudget,
      );
      if (res === true) {
        ev.survivalTier = 1;
        forcedMate2Count += 1;
      }
    }
  }

  const totalForcedMateCount = matedIn1Count + forcedMate2Count;
  const survivesPastMate2Count = legal.length - totalForcedMateCount;

  // Trigger deterministic "Last Stand" when facing unavoidable / cornered forced mate:
  // 1. Every legal move leads to mate-in-1 or forced mate-in-2 (or checkmate/stalemate)
  // 2. Cornered with at most 2 moves avoiding immediate mate-in-1
  const allUnavoidableMate =
    totalForcedMateCount > 0 &&
    (survivesPastMate2Count === 0 ||
      (matedIn1Count > 0 && nonMatedIn1Count <= 2));

  if (allUnavoidableMate) {
    // Calm, deterministic human Last Stand (ZERO blunder noise, ZERO safety skip):
    // 1. Checkmate immediately if somehow available
    // 2. Prolong mate as long as possible (survivalTier: 2 > 1 > 0, incl. spite checks!)
    // 3. Highest-value enemy piece captured (Q=900 > R=500 > B=330 > N=320 > P=100)
    // 4. Giving check (+) to force opponent response
    // 5. Higher remaining positional evaluation
    evaluated.sort((a, b) => {
      if (a.move.isCheckmate !== b.move.isCheckmate) {
        return a.move.isCheckmate ? -1 : 1;
      }
      if (a.survivalTier !== b.survivalTier) {
        return b.survivalTier - a.survivalTier;
      }
      if (a.capturedValue !== b.capturedValue) {
        return b.capturedValue - a.capturedValue;
      }
      if (a.move.isCheck !== b.move.isCheck) {
        return a.move.isCheck ? -1 : 1;
      }
      return b.baseEval - a.baseEval;
    });
    return evaluated[0].move;
  }

  // If any legal move allows mate-in-1 or forced mate-in-2 while safer moves exist,
  // strictly prefer the highest survival tier while keeping Curious Novice's normal
  // principled scoring & variety among the surviving candidates.
  const activePool =
    survivesPastMate2Count > 0 && totalForcedMateCount > 0
      ? evaluated.filter((ev) => ev.survivalTier === 2)
      : matedIn1Count > 0 && nonMatedIn1Count > 0
        ? evaluated.filter((ev) => ev.survivalTier > 0)
        : evaluated;

  const lastHistory = ply > 0 ? state.history[ply - 1] : null;
  const lastMove = lastHistory?.move ?? null;
  const devBefore = countDevelopment(state.board, botColor);
  const hasCastledBefore = hasSideCastled(state, botColor);
  const canCastleBefore = canSideStillCastle(state, botColor);
  const ksCastleRight =
    botColor === 'white' ? state.castling.wK : state.castling.bK;

  // Occasional natural beginner curiosity for safe early Queen outings (e.g. Qh5, Qf3, Qd4, Qh4)
  const earlyQueenCuriosity =
    isEarlyOpening && ply >= 2 && ply < 14 && !inCheck && Math.random() < 0.14;

  // Measure tactical sharpness to scale noise subtly (tighter in calm positions)
  const captureOrCheckCount = activePool.filter(
    (ev) => ev.move.isCapture || ev.move.isCheck,
  ).length;
  const isTacticalScramble = inCheck || captureOrCheckCount >= 5;

  const pawnBonuses =
    botColor === 'white' ? OPENING_PAWN_BONUS_WHITE : OPENING_PAWN_BONUS_BLACK;
  const edgePawns =
    botColor === 'white' ? EDGE_PAWN_MOVES_WHITE : EDGE_PAWN_MOVES_BLACK;
  const goodKnights =
    botColor === 'white' ? GOOD_KNIGHT_DEV_WHITE : GOOD_KNIGHT_DEV_BLACK;
  const okKnights =
    botColor === 'white' ? OK_KNIGHT_DEV_WHITE : OK_KNIGHT_DEV_BLACK;
  const rimKnights =
    botColor === 'white' ? RIM_KNIGHT_DEV_WHITE : RIM_KNIGHT_DEV_BLACK;
  const goodBishops =
    botColor === 'white' ? GOOD_BISHOP_DEV_WHITE : GOOD_BISHOP_DEV_BLACK;
  const fPawns =
    botColor === 'white' ? F_PAWN_MOVES_WHITE : F_PAWN_MOVES_BLACK;

  const scored: Array<{move: ChessMove; score: number}> = [];

  for (let i = 0; i < activePool.length; i++) {
    const {move, next, baseEval} = activePool[i];
    let score = baseEval;

    const isRecapture =
      lastMove !== null &&
      lastMove.isCapture &&
      move.toRow === lastMove.toRow &&
      move.toCol === lastMove.toCol;
    const fromAttackedNow = isSquareAttacked(
      state.board,
      move.fromRow,
      move.fromCol,
      enemy,
    );

    // Avoid accidental stalemate when clearly ahead
    if (move.isStalemate && score > 300 && Math.random() < 0.82) {
      score -= 650;
    }

    // --- OPENING PRINCIPLES (Especially Plies 0–20) ---
    if (isOpening) {
      // 1. Control the Center & Avoid Aimless Edge Pawns
      if (move.pieceType === 'pawn' && !move.isCapture && !inCheck) {
        const pawnBonus = pawnBonuses[move.uci];
        if (pawnBonus !== undefined) {
          // Strongest on the first few plies, tapering smoothly after ply 8
          const weight = ply < 6 ? 1.0 : ply < 12 ? 0.55 : 0.25;
          score += pawnBonus * weight;
        } else if (edgePawns.has(move.uci)) {
          // Discourage aimless a3/a4/h3/h4/a6/a5/h6/h5 pushes
          score -= 62;
        } else if (fPawns.has(move.uci) && !hasCastledBefore) {
          // Mildly discourage weakening f2/f3 or f7/f6 early
          score -= 48;
        } else if (
          (move.uci === 'g2g4' || move.uci === 'g7g5') &&
          !hasCastledBefore
        ) {
          score -= 40;
        } else if (
          (move.uci === 'g2g3' || move.uci === 'g7g6') &&
          !hasCastledBefore
        ) {
          score -= 10;
        }
      }

      // 2. Knights Before Bishops
      if (move.pieceType === 'knight' && move.fromRow === backRow) {
        if (goodKnights.has(move.uci)) {
          score += 82;
        } else if (okKnights.has(move.uci)) {
          score += 32;
        } else if (rimKnights.has(move.uci)) {
          score -= 80;
        }
      } else if (move.pieceType === 'bishop' && move.fromRow === backRow) {
        if (goodBishops.has(move.uci)) {
          // Prefer developing Knights first, while allowing natural Bishop moves once a Knight is out
          if (devBefore.developedKnights >= 1 || devBefore.undevelopedKnights === 0) {
            score += 72;
          } else {
            score += 30;
          }
        } else if (move.toCol === 0 || move.toCol === 7) {
          score -= 22;
        } else {
          score += 14;
        }
      }

      // 3. Clearing the Kingside Castling Path
      if (
        ksCastleRight &&
        !hasCastledBefore &&
        move.fromRow === backRow &&
        (move.fromCol === 5 || move.fromCol === 6)
      ) {
        score += 18;
      }

      // 4. Don't Shuffle the Same Minor Piece Twice while Home Minors Wait
      if (
        (move.pieceType === 'knight' || move.pieceType === 'bishop') &&
        move.fromRow !== backRow &&
        devBefore.undevelopedMinors > 0 &&
        !move.isCapture &&
        !fromAttackedNow &&
        !inCheck
      ) {
        score -= 58;
      }

      // 5. Natural Early Queen Outings (sharply softened — no artificial ban!)
      // Center control, Knights before Bishops, and castling stay nicely rewarded
      // so Curious Novice plays principled most of the time, while occasionally
      // bringing out the Queen early (e.g., Qh5, Qf3, Qd4, Qh4) like a real novice.
      if (
        isEarlyOpening &&
        move.pieceType === 'queen' &&
        !move.isCheckmate &&
        !isRecapture &&
        !fromAttackedNow &&
        !inCheck
      ) {
        const destKey = `${move.toRow},${move.toCol}`;
        const lowestAttacker = getLowestAttackerValue(
          next.board,
          move.toRow,
          move.toCol,
          enemy,
        );
        const safeAfter =
          lowestAttacker === Infinity ||
          (lowestAttacker >= pieceValue('queen') &&
            isSquareAttacked(next.board, move.toRow, move.toCol, botColor));
        const activeOuting =
          CENTER_SQUARES.has(destKey) ||
          EXTENDED_CENTER.has(destKey) ||
          (move.toCol >= 5 && (botColor === 'white' ? move.toRow <= 4 : move.toRow >= 3));
        if (safeAfter && earlyQueenCuriosity && activeOuting) {
          score += 105;
        } else if (ply < 4) {
          // Very light nudge only on the first 2 full moves (down from -135/-95)
          score -= 12;
        }
      }
    }

    // 6. Castle Early & Avoid Losing Castling Rights
    if (move.isCastle === 'kingside') {
      score += 125;
    } else if (move.isCastle === 'queenside') {
      score += 88;
    } else if (
      move.pieceType === 'king' &&
      canCastleBefore &&
      !hasCastledBefore &&
      !inCheck &&
      ply < 26
    ) {
      score -= 95;
    }

    // Gentle check bonus (restrained in the very early opening so it prefers development)
    if (move.isCheck) {
      score += ply < 10 ? 12 : 24;
    }

    // --- AUTHENTIC ~400-500 CAPTURE & HANGING-PIECE PERCEPTION ---
    if (move.isCapture && move.capturedType) {
      const capVal = pieceValue(move.capturedType);
      const myVal = pieceValue(move.pieceType);
      const targetDefended = isSquareAttacked(
        state.board,
        move.toRow,
        move.toCol,
        enemy,
      );

      if (isRecapture && (!targetDefended || capVal >= myVal)) {
        // Usually recaptures when clearly winning/even material (~73%)
        if (Math.random() < 0.73) {
          score += 42;
        } else {
          // Occasionally misses a free recapture -> cancel gain so it plays a normal positional move
          score -= capVal;
        }
      } else if (!targetDefended) {
        // Spots undefended/free opponent piece ~63% of the time;
        // when missed, cancel the material gain so it calmly plays a principled developing/positional move
        if (Math.random() < 0.63) {
          score += 36;
        } else {
          score -= capVal;
        }
      }
    }

    // Safety check on own moved piece destination:
    // ~25-30% blindness in middlegame/endgame, lower in opening plies 0..3
    // (keeps Queen from being comically hung on moves 1-3!)
    const skipSafetyProb =
      ply < 4
        ? 0.1
        : ply < 16
          ? 0.22
          : 0.28;
    const protectEarlyQueen = ply < 6 && move.pieceType === 'queen';
    const shouldCheckSafety = protectEarlyQueen || Math.random() >= skipSafetyProb;

    if (shouldCheckSafety && move.pieceType !== 'king') {
      const myVal = pieceValue(move.pieceType);
      const lowestEnemyAttacker = getLowestAttackerValue(
        next.board,
        move.toRow,
        move.toCol,
        enemy,
      );
      if (lowestEnemyAttacker < Infinity) {
        const defendedAfter = isSquareAttacked(
          next.board,
          move.toRow,
          move.toCol,
          botColor,
        );
        if (!defendedAfter) {
          score -= myVal * 0.94;
        } else if (lowestEnemyAttacker < myVal) {
          score -= (myVal - lowestEnemyAttacker) * 0.85;
        }
      }
    }

    // Tight, natural jitter: ±45-60 cp in calm positions, ±60-75 cp in tactical scrambles
    const jitterAmp = isTacticalScramble
      ? 60 + Math.random() * 15
      : 45 + Math.random() * 15;
    score += (Math.random() * 2 - 1) * jitterAmp;

    scored.push({move, score});
  }

  scored.sort((a, b) => b.score - a.score);

  // Tight softmax over top 2-3 sensible candidates within 95 cp of the leader
  // (never lets a wild Nh3/Qa4 beat Nf3/O-O when clearly inferior!)
  const bestScore = scored[0].score;
  const maxPool = Math.min(3, scored.length);
  const candidates = scored
    .slice(0, maxPool)
    .filter((entry) => bestScore - entry.score <= 95);

  if (candidates.length === 1) {
    return candidates[0].move;
  }

  const temperature = isTacticalScramble ? 42 : 34;
  const weights = candidates.map((c) =>
    Math.exp((c.score - bestScore) / temperature),
  );
  const totalW = weights.reduce((acc, w) => acc + w, 0);
  let r = Math.random() * totalW;
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i];
    if (r <= 0) return candidates[i].move;
  }
  return candidates[0].move;
}

/**
 * Clean 2-ply alpha-beta tactical advisor for the player's **Hint** button.
 * ZERO novice blunder noise — always returns genuinely solid tactical advice.
 */
function scoreMoveOrder(m: ChessMove): number {
  let s = 0;
  if (m.isCheckmate) s += 100000;
  if (m.isCapture && m.capturedType) {
    s += 1000 + pieceValue(m.capturedType) - pieceValue(m.pieceType) * 0.1;
  }
  if (m.promotion) s += 800;
  if (m.isCheck) s += 180;
  if (m.isCastle) s += 140;
  return s;
}

function searchHintReplyScore(
  state: ChessGameState,
  perspective: Color,
  alpha: number,
  beta: number,
): number {
  const oppMoves = getLegalMovesForState(state, state.turn);
  if (oppMoves.length === 0) {
    const lastCheck =
      state.history.length > 0 && state.history[state.history.length - 1].move.isCheck;
    if (lastCheck) {
      return 19000;
    }
    return 0;
  }

  oppMoves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  let worst = Infinity;
  for (let i = 0; i < oppMoves.length; i++) {
    const om = oppMoves[i];
    if (om.isCheckmate) {
      return -19000;
    }
    const afterOpp = applyMove(state, om);
    const val = evaluatePosition(afterOpp, perspective);
    if (val < worst) worst = val;
    if (worst < beta) beta = worst;
    if (beta <= alpha) break;
  }
  return worst;
}

export interface HintSuggestion {
  move: ChessMove;
  message: string;
}

export function suggestHintMove(
  state: ChessGameState,
  positionCounts?: Readonly<Record<string, number>> | ReadonlyMap<string, number>,
): HintSuggestion | null {
  const playerColor = state.turn;
  const legal = getLegalMovesForState(state, playerColor);
  if (legal.length === 0) return null;

  // Immediate mate-in-1
  const mate = legal.find((m) => m.isCheckmate);
  if (mate) {
    return {
      move: mate,
      message: `Hint: ${mate.san} — Checkmate in 1!`,
    };
  }

  const repCounts = buildRootRepetitionMap(state, positionCounts);
  legal.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  let bestMove = legal[0];
  let bestScore = -Infinity;

  for (const m of legal) {
    const after = applyMove(state, m);
    const nextKey = computePositionKey(after);
    const nextCount = (repCounts.get(nextKey) ?? 0) + 1;
    let score: number;
    if (m.isStalemate || nextCount >= 2) {
      score = 0;
    } else {
      score = searchHintReplyScore(after, playerColor, bestScore, Infinity);
      // Gentle bonus for developing & castling on equal evaluations
      if (m.isCastle) score += 28;
      if (m.isCheck) score += 14;
      if (
        state.history.length < 10 &&
        m.pieceType === 'pawn' &&
        (m.toCol === 3 || m.toCol === 4)
      ) {
        score += 18;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }

  let note = 'Solid principled move.';
  if (bestMove.isCheck) {
    note = 'Forcing check that puts pressure on the King.';
  } else if (bestMove.isCastle) {
    note = 'Gets your King safe and connects your Rooks.';
  } else if (bestMove.isCapture && bestMove.capturedType) {
    note = `Strong capture winning the ${bestMove.capturedType}.`;
  } else if (bestMove.promotion) {
    note = 'Promotes your pawn for a huge material gain.';
  }

  return {
    move: bestMove,
    message: `Hint: ${bestMove.san} — ${note}`,
  };
}

// ============================================================================
// SHARED FAST LAST-STAND & SEARCH HELPERS (Tactical Learner 850 & Club 1200)
// ============================================================================

const SCORE_MATE = 20000;
const CLUB_DEPTH3_TIME_BUDGET_MS = 500;
const CLUB_DEPTH3_MAX_NODES = 120000;
const CLUB_MAX_Q_DEPTH_MG = 5;
const CLUB_MAX_Q_DEPTH_EG = 6;
const CLUB_MAX_Q_CHECK_EXT = 8;
const CLUB_TIE_WINDOW_CP = 15;
const CLUB_ROOT_WINDOW_MARGIN_CP = 25;
const CLUB_OPENING_GUARDRAIL_PLIES = 8; // First 4 full moves (White 1..4 & Black 1..4)
const CLUB_SOFT_DEPTH2_BLINK_CHANCE = 0.22;
const CLUB_SOFT_TIE_WINDOW_CP = 60;
const CLUB_SOFT_ROOT_WINDOW_MARGIN_CP = 75;
const CLUB_SOFT_PIECE_DROP_GUARD_CP = 250;
const LLOYD_DEPTH2_BLINK_CHANCE = 0.12;
const LLOYD_TIE_WINDOW_CP = 25;
const LLOYD_ROOT_WINDOW_MARGIN_CP = 40;

const PASSED_PAWN_BONUS_MG = [0, 10, 18, 30, 50, 85, 145, 0];
const PASSED_PAWN_BONUS_EG = [0, 18, 34, 62, 108, 175, 280, 0];
const TL_PASSED_PAWN_EXTRA_EG = [0, 12, 22, 36, 56, 82, 120, 0];

interface ClubSearchContext {
  deadlineMs: number;
  nodes: number;
  maxNodes: number;
  enforceLimits: boolean;
  searchAborted: boolean;
  rootPly: number;
  repCounts: Map<string, number>;
}

/**
 * Seeds a mutable repetition-count map from the live game's position history
 * without double-counting the root position.
 */
function buildRootRepetitionMap(
  state: ChessGameState,
  positionCounts?: Readonly<Record<string, number>> | ReadonlyMap<string, number>,
): Map<string, number> {
  const map = new Map<string, number>();
  const source = positionCounts ?? state.positionCounts;
  if (source) {
    if (source instanceof Map) {
      source.forEach((count, key) => {
        if (count > 0) map.set(key, count);
      });
    } else {
      const record = source as Readonly<Record<string, number>>;
      const keys = Object.keys(record);
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        const count = record[key];
        if (count > 0) map.set(key, count);
      }
    }
  }
  // Guarantee root position is counted at least once without double-counting
  const rootKey = computePositionKey(state);
  if (!map.has(rootKey)) {
    map.set(rootKey, 1);
  }
  return map;
}

function isAligned(r1: number, c1: number, r2: number, c2: number): boolean {
  const dr = r1 - r2;
  const dc = c1 - c2;
  return dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc);
}

/**
 * Zero-false-negative filter checking whether `m` could possibly give check to
 * the enemy King at `(kRow, kCol)` (direct check, discovered check, en passant
 * discovered check, castling rook check, or promotion check).
 */
function couldMoveGiveCheck(
  m: LiteMove,
  kRow: number,
  kCol: number,
): boolean {
  // 1. Discovered check from vacated origin square
  if (isAligned(m.fromRow, m.fromCol, kRow, kCol)) return true;

  // 2. En passant discovered check from removed enemy pawn square
  if (
    m.isEnPassant &&
    m.epRow !== undefined &&
    m.epCol !== undefined &&
    isAligned(m.epRow, m.epCol, kRow, kCol)
  ) {
    return true;
  }

  // 3. Castling rook check
  if (m.isCastle && m.rookToCol !== undefined) {
    if (m.fromRow === kRow || m.rookToCol === kCol) return true;
  }

  // 4. Direct attack from landing square by moved/promoted piece
  const landType = m.promotion ?? m.pieceType;
  const dr = m.toRow - kRow;
  const dc = m.toCol - kCol;
  const adr = Math.abs(dr);
  const adc = Math.abs(dc);

  switch (landType) {
    case 'pawn': {
      const attackDir = m.color === 'white' ? -1 : 1;
      return m.toRow + attackDir === kRow && adc === 1;
    }
    case 'knight':
      return (adr === 2 && adc === 1) || (adr === 1 && adc === 2);
    case 'bishop':
      return adr === adc;
    case 'rook':
      return dr === 0 || dc === 0;
    case 'queen':
      return dr === 0 || dc === 0 || adr === adc;
    case 'king':
      return false;
  }
}

function getCapturedValueFast(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  m: LiteMove,
): number {
  if (!m.isCapture) return 0;
  if (m.isEnPassant) return PIECE_VALUE_CP.pawn;
  const target = board[m.toRow][m.toCol];
  return target ? pieceValue(target.type) : 0;
}

function scoreLiteMoveOrder(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  m: LiteMove,
): number {
  let s = 0;
  if (m.isCapture) {
    const victimVal = getCapturedValueFast(board, m);
    const attackerVal = pieceValue(m.pieceType);
    // MVV-LVA: prioritize capturing high-value pieces with low-value attackers
    s += 10000 + victimVal * 10 - attackerVal;
  }
  if (m.promotion === 'queen') s += 9000;
  else if (m.promotion === 'knight') s += 4200;
  if (m.isCastle) s += 500;
  const destKey = `${m.toRow},${m.toCol}`;
  if (CENTER_SQUARES.has(destKey)) s += 160;
  else if (EXTENDED_CENTER.has(destKey)) s += 70;
  if (m.pieceType === 'knight' || m.pieceType === 'bishop') {
    const backRow = m.color === 'white' ? 7 : 0;
    if (m.fromRow === backRow) s += 110;
  }
  return s;
}

/**
 * Shared deterministic "Last Stand" mate-defense check used by Tactical Learner
 * and Club Challenger when facing unavoidable forced mate-in-1 or mate-in-2.
 * Returns the surviving move pool or a forced last-stand move immediately.
 */
function runForcedMateSafetyScan(
  state: ChessGameState,
  legal: ChessMove[],
  botColor: Color,
  evalFn: (s: ChessGameState, perspective: Color) => number,
): {
  forcedMove: ChessMove | null;
  activePool: Array<{
    move: ChessMove;
    next: ChessGameState;
    baseEval: number;
    survivalTier: 0 | 1 | 2;
    capturedValue: number;
  }>;
} {
  const enemy = opposite(botColor);
  const inCheck = isColorInCheck(state.board, botColor);
  const scanStart = nowMs();
  const scanBudget: MateScanBudget = {
    deadlineMs: scanStart + MATE_SCAN_BUDGET_MS,
    nodesRemaining: MAX_MATE2_NODES,
    timedOut: false,
  };

  const evaluated: Array<{
    move: ChessMove;
    next: ChessGameState;
    baseEval: number;
    survivalTier: 0 | 1 | 2;
    capturedValue: number;
  }> = new Array(legal.length);
  let matedIn1Count = 0;

  for (let i = 0; i < legal.length; i++) {
    const move = legal[i];
    const next = applyMove(state, move);
    const baseEval = evalFn(next, botColor);
    const capturedValue =
      move.isCapture && move.capturedType ? pieceValue(move.capturedType) : 0;
    let survivalTier: 0 | 1 | 2 = 2;
    if (!move.isCheckmate && !move.isStalemate) {
      if (hasMateInOneFast(next.board, enemy, next.castling, next.enPassant)) {
        survivalTier = 0;
        matedIn1Count += 1;
      }
    }
    evaluated[i] = {move, next, baseEval, survivalTier, capturedValue};
  }

  const nonMatedIn1Count = legal.length - matedIn1Count;
  const nonKingCount = countNonKingPieces(state.board);
  const shouldScanMate2 =
    nonMatedIn1Count > 0 &&
    nowMs() - scanStart < MATE2_START_THRESHOLD_MS &&
    (nonMatedIn1Count <= 18 || inCheck || nonKingCount <= 14 || matedIn1Count > 0);

  let forcedMate2Count = 0;
  if (shouldScanMate2) {
    for (let i = 0; i < evaluated.length; i++) {
      const ev = evaluated[i];
      if (ev.survivalTier !== 2 || ev.move.isCheckmate || ev.move.isStalemate) {
        continue;
      }
      if (
        scanBudget.timedOut ||
        scanBudget.nodesRemaining <= 0 ||
        nowMs() >= scanBudget.deadlineMs
      ) {
        break;
      }
      const res = hasForcedMateInTwoFast(
        ev.next.board,
        enemy,
        ev.next.castling,
        ev.next.enPassant,
        scanBudget,
      );
      if (res === true) {
        ev.survivalTier = 1;
        forcedMate2Count += 1;
      }
    }
  }

  const totalForcedMateCount = matedIn1Count + forcedMate2Count;
  const survivesPastMate2Count = legal.length - totalForcedMateCount;

  const allUnavoidableMate =
    totalForcedMateCount > 0 &&
    (survivesPastMate2Count === 0 ||
      (matedIn1Count > 0 && nonMatedIn1Count <= 2));

  if (allUnavoidableMate) {
    evaluated.sort((a, b) => {
      if (a.move.isCheckmate !== b.move.isCheckmate) {
        return a.move.isCheckmate ? -1 : 1;
      }
      if (a.survivalTier !== b.survivalTier) {
        return b.survivalTier - a.survivalTier;
      }
      if (a.capturedValue !== b.capturedValue) {
        return b.capturedValue - a.capturedValue;
      }
      if (a.move.isCheck !== b.move.isCheck) {
        return a.move.isCheck ? -1 : 1;
      }
      return b.baseEval - a.baseEval;
    });
    return {forcedMove: evaluated[0].move, activePool: evaluated};
  }

  const activePool =
    survivesPastMate2Count > 0 && totalForcedMateCount > 0
      ? evaluated.filter((ev) => ev.survivalTier === 2)
      : matedIn1Count > 0 && nonMatedIn1Count > 0
        ? evaluated.filter((ev) => ev.survivalTier > 0)
        : evaluated;

  return {forcedMove: null, activePool};
}

// ============================================================================
// TACTICAL LEARNER (850) — 2-ply Alpha-Beta + Light Noise + Endgame Passed Pawns
// ============================================================================

/**
 * Fast board-level evaluation used by Tactical Learner's 2-ply alpha-beta search.
 * Builds directly on the same principled foundation as `evaluatePosition` while
 * adding a clear endgame push for passed pawns & mild King centralization.
 */
function evaluateTacticalLearnerBoard(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  castling: ChessGameState['castling'],
  wCastled: boolean,
  bCastled: boolean,
  ply: number,
  perspective: Color,
  lastMoveGaveCheck: boolean,
): number {
  const enemy = opposite(perspective);
  let score = 0;

  let nonPawnMat = 0;
  let hasQueen = false;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (p.type === 'queen') {
        hasQueen = true;
        nonPawnMat += 9;
      } else if (p.type === 'rook') nonPawnMat += 5;
      else if (p.type === 'bishop' || p.type === 'knight') nonPawnMat += 3;
    }
  }
  const isEndgame = !hasQueen || nonPawnMat <= 18;

  let whiteDevKnights = 0;
  let blackDevKnights = 0;
  let whiteDevBishops = 0;
  let blackDevBishops = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const sign = p.color === perspective ? 1 : -1;
      const backRow = p.color === 'white' ? 7 : 0;
      let val = pieceValue(p.type);

      const key = `${r},${c}`;
      if (CENTER_SQUARES.has(key)) {
        val +=
          p.type === 'pawn'
            ? 32
            : p.type === 'knight'
              ? 28
              : p.type === 'bishop'
                ? 20
                : p.type === 'queen' && ply >= 14
                  ? 10
                  : 8;
      } else if (EXTENDED_CENTER.has(key)) {
        val +=
          p.type === 'pawn'
            ? 12
            : p.type === 'knight'
              ? 16
              : p.type === 'bishop'
                ? 14
                : p.type === 'queen' && ply >= 14
                  ? 6
                  : 4;
      }

      if (ply < 22) {
        if (p.type === 'knight') {
          if (r !== backRow || (c !== 1 && c !== 6)) {
            if (c === 0 || c === 7) {
              val -= 24;
            } else {
              val += 24;
              if (p.color === 'white') whiteDevKnights += 1;
              else blackDevKnights += 1;
            }
          }
        } else if (p.type === 'bishop') {
          if (r !== backRow || (c !== 2 && c !== 5)) {
            val += 18;
            if (p.color === 'white') whiteDevBishops += 1;
            else blackDevBishops += 1;
          }
        }
      }

      if (p.type === 'pawn') {
        const advance = Math.max(0, Math.min(6, p.color === 'white' ? 6 - r : r - 1));
        const isEdgeFile = c === 0 || c === 7;
        const isCenterFile = c >= 2 && c <= 5;
        if (isEndgame || !isEdgeFile || ply >= 20) {
          val += advance * (isCenterFile ? 6 : 4);
        }
        if (advance >= 1 && isPassedPawn(board, r, c, p.color)) {
          val += isEndgame
            ? 24 + Math.max(0, advance - 1) * 20 + TL_PASSED_PAWN_EXTRA_EG[advance]
            : advance >= 2
              ? 12 + (advance - 1) * 9
              : 6;
        }
      }

      if (p.type === 'rook') {
        const fileStatus = getRookFileStatus(board, c, p.color);
        if (fileStatus === 'open') val += 22;
        else if (fileStatus === 'semi_open') val += 12;
        const seventhRow = p.color === 'white' ? 1 : 6;
        if (r === seventhRow) val += 20;
      }

      if (p.type === 'king' && isEndgame) {
        const distCenter = Math.abs(r - 3.5) + Math.abs(c - 3.5);
        val += Math.round((5 - distCenter) * 11);
      }

      score += sign * val;
    }
  }

  if (ply < 20) {
    if (whiteDevBishops > 0 && whiteDevKnights > 0) {
      score += perspective === 'white' ? 8 : -8;
    }
    if (blackDevBishops > 0 && blackDevKnights > 0) {
      score += perspective === 'black' ? 8 : -8;
    }
  }

  if (ply < 24) {
    for (let i = 0; i < CORE_CENTER_COORDS.length; i++) {
      const sq = CORE_CENTER_COORDS[i];
      if (isSquareAttacked(board, sq.row, sq.col, perspective)) score += 6;
      if (isSquareAttacked(board, sq.row, sq.col, enemy)) score -= 6;
    }
  }

  if (!isEndgame && ply < 34) {
    for (const side of ['white', 'black'] as const) {
      const sign = side === perspective ? 1 : -1;
      const castled = side === 'white' ? wCastled : bCastled;
      const canCastle =
        side === 'white'
          ? castling.wK || castling.wQ
          : castling.bK || castling.bQ;
      if (castled) {
        score += sign * 48;
      } else if (!canCastle && ply < 26) {
        score -= sign * 28;
      } else if (canCastle && ply < 20) {
        const ksAllowed = side === 'white' ? castling.wK : castling.bK;
        if (ksAllowed) {
          const backRow = side === 'white' ? 7 : 0;
          if (!board[backRow][5]) score += sign * 7;
          if (!board[backRow][6]) score += sign * 7;
        }
      }
    }
  }

  if (lastMoveGaveCheck) {
    score += 10;
  }

  return score;
}

function evaluateTacticalLearnerState(
  state: ChessGameState,
  perspective: Color,
): number {
  const lastCheck =
    state.history.length > 0 && state.history[state.history.length - 1].move.isCheck;
  return evaluateTacticalLearnerBoard(
    state.board,
    state.castling,
    hasSideCastled(state, 'white'),
    hasSideCastled(state, 'black'),
    state.history.length,
    perspective,
    lastCheck && state.history[state.history.length - 1].color === perspective,
  );
}

/**
 * Picks a move for **Tactical Learner (850)**.
 * - 2-ply alpha-beta search (same foundation as the Hint engine)
 * - Light, controlled blunder noise (much tighter than Curious Novice)
 * - Always spots mate-in-1 and catches 1-move hanging pieces / recaptures
 * - Pushes passed pawns in the endgame + deterministic forced-mate last stand
 */
export function pickTacticalLearnerMove(state: ChessGameState): ChessMove | null {
  const botColor = state.turn;
  const enemy = opposite(botColor);
  const legal = getLegalMovesForState(state, botColor);
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];

  // 1. Almost always spot mate-in-1 (deterministically 100%)
  const mateMoves = legal.filter((m) => m.isCheckmate);
  if (mateMoves.length > 0) {
    return mateMoves[0];
  }

  // 2. Shared deterministic forced-mate Last Stand safety scan
  const {forcedMove, activePool} = runForcedMateSafetyScan(
    state,
    legal,
    botColor,
    evaluateTacticalLearnerState,
  );
  if (forcedMove) return forcedMove;

  const ply = state.history.length;
  const isOpening = ply < 18;
  const inCheck = isColorInCheck(state.board, botColor);
  const backRow = botColor === 'white' ? 7 : 0;
  const wCastledRoot = hasSideCastled(state, 'white');
  const bCastledRoot = hasSideCastled(state, 'black');
  const hasCastledBefore = botColor === 'white' ? wCastledRoot : bCastledRoot;
  const canCastleBefore = canSideStillCastle(state, botColor);
  const devBefore = countDevelopment(state.board, botColor);

  const pawnBonuses =
    botColor === 'white' ? OPENING_PAWN_BONUS_WHITE : OPENING_PAWN_BONUS_BLACK;
  const edgePawns =
    botColor === 'white' ? EDGE_PAWN_MOVES_WHITE : EDGE_PAWN_MOVES_BLACK;
  const goodKnights =
    botColor === 'white' ? GOOD_KNIGHT_DEV_WHITE : GOOD_KNIGHT_DEV_BLACK;
  const rimKnights =
    botColor === 'white' ? RIM_KNIGHT_DEV_WHITE : RIM_KNIGHT_DEV_BLACK;
  const goodBishops =
    botColor === 'white' ? GOOD_BISHOP_DEV_WHITE : GOOD_BISHOP_DEV_BLACK;

  // Order root candidates so alpha-beta prunes tightly
  activePool.sort((a, b) => {
    const scoreA =
      (a.move.isCapture && a.move.capturedType
        ? 1000 + pieceValue(a.move.capturedType) - pieceValue(a.move.pieceType) * 0.1
        : 0) +
      (a.move.promotion ? 800 : 0) +
      (a.move.isCheck ? 180 : 0) +
      (a.move.isCastle ? 140 : 0) +
      a.baseEval * 0.05;
    const scoreB =
      (b.move.isCapture && b.move.capturedType
        ? 1000 + pieceValue(b.move.capturedType) - pieceValue(b.move.pieceType) * 0.1
        : 0) +
      (b.move.promotion ? 800 : 0) +
      (b.move.isCheck ? 180 : 0) +
      (b.move.isCastle ? 140 : 0) +
      b.baseEval * 0.05;
    return scoreB - scoreA;
  });

  let alpha = -Infinity;
  const scored: Array<{move: ChessMove; score: number}> = [];

  for (let i = 0; i < activePool.length; i++) {
    const {move, next} = activePool[i];
    if (move.isCheckmate) return move;

    const wCastledAfter =
      wCastledRoot || (botColor === 'white' && Boolean(move.isCastle));
    const bCastledAfter =
      bCastledRoot || (botColor === 'black' && Boolean(move.isCastle));

    let evalScore: number;
    if (move.isStalemate) {
      evalScore = 0;
    } else {
      // 2-ply alpha-beta reply scan using fast LiteMove generation
      const oppPseudo = generateLitePseudoMoves(
        next.board,
        enemy,
        next.castling,
        next.enPassant,
        true,
      );
      oppPseudo.sort(
        (a, b) =>
          scoreLiteMoveOrder(next.board, b) - scoreLiteMoveOrder(next.board, a),
      );

      let worstReply = Infinity;
      let oppLegalCount = 0;
      for (let j = 0; j < oppPseudo.length; j++) {
        const om = oppPseudo[j];
        const afterOpp = applyLiteMove(next.board, om);
        if (isColorInCheck(afterOpp, enemy)) continue;
        oppLegalCount += 1;

        const oppGaveCheck = isColorInCheck(afterOpp, botColor);
        const oppCast = updateCastlingRightsFast(next.castling, om);
        const oppEp = computeNextEpFast(om);
        if (oppGaveCheck && !hasAnyLegalMoveFast(afterOpp, botColor, oppCast, oppEp)) {
          worstReply = -(SCORE_MATE - 1);
          break;
        }
        const wc2 = wCastledAfter || (enemy === 'white' && Boolean(om.isCastle));
        const bc2 = bCastledAfter || (enemy === 'black' && Boolean(om.isCastle));
        const val = evaluateTacticalLearnerBoard(
          afterOpp,
          oppCast,
          wc2,
          bc2,
          ply + 2,
          botColor,
          false,
        );
        if (val < worstReply) worstReply = val;
        if (worstReply <= alpha - 40) break; // Safe window allowing tight controlled noise
      }

      if (oppLegalCount === 0) {
        evalScore = move.isCheck ? SCORE_MATE : 0;
      } else {
        evalScore = worstReply;
      }
    }

    if (evalScore > alpha) {
      alpha = evalScore;
    }

    // Gentle opening-principle & castling preferences (never overriding big material)
    let shaped = evalScore;
    if (isOpening && !inCheck) {
      if (move.pieceType === 'pawn' && !move.isCapture) {
        const bonus = pawnBonuses[move.uci];
        if (bonus !== undefined) {
          shaped += bonus * (ply < 6 ? 0.36 : 0.16);
        } else if (edgePawns.has(move.uci)) {
          shaped -= 18;
        }
      }
      if (move.pieceType === 'knight' && move.fromRow === backRow) {
        if (goodKnights.has(move.uci)) shaped += 24;
        else if (rimKnights.has(move.uci)) shaped -= 26;
      } else if (move.pieceType === 'bishop' && move.fromRow === backRow) {
        if (goodBishops.has(move.uci)) {
          shaped += devBefore.developedKnights >= 1 || devBefore.undevelopedKnights === 0 ? 22 : 10;
        }
      }
      if (
        (move.pieceType === 'knight' || move.pieceType === 'bishop') &&
        move.fromRow !== backRow &&
        devBefore.undevelopedMinors > 0 &&
        !move.isCapture &&
        !move.isCheck
      ) {
        shaped -= 16;
      }
      // Mild early Queen restraint so it develops minors first unless winning material
      if (ply < 8 && move.pieceType === 'queen' && !move.isCapture && !move.isCheck) {
        shaped -= 22;
      }
    }

    if (move.isCastle === 'kingside') shaped += 32;
    else if (move.isCastle === 'queenside') shaped += 24;
    else if (
      move.pieceType === 'king' &&
      canCastleBefore &&
      !hasCastledBefore &&
      !inCheck &&
      ply < 24
    ) {
      shaped -= 24;
    }

    if (move.isCheck) shaped += 8;

    // Avoid accidental stalemate when clearly ahead
    if (move.isStalemate && activePool.some((ev) => ev.baseEval > 250)) {
      shaped -= 500;
    }

    // Avoid repeating positions when ahead
    const nextKey = computePositionKey(next);
    const seen = state.positionCounts[nextKey] ?? 0;
    if (seen >= 2 && evalScore > 100) {
      shaped -= 120;
    } else if (seen >= 1 && evalScore > 200) {
      shaped -= 32;
    }

    // Light, controlled blunder noise (~±20-30 cp, much tighter than Curious Novice!)
    const noiseAmp = inCheck ? 16 : 20 + Math.random() * 12;
    shaped += (Math.random() * 2 - 1) * noiseAmp;

    scored.push({move, score: shaped});
  }

  scored.sort((a, b) => b.score - a.score);

  const bestScore = scored[0].score;
  const candidates = scored
    .slice(0, Math.min(3, scored.length))
    .filter((entry) => bestScore - entry.score <= 46);

  if (candidates.length === 1) return candidates[0].move;

  const weights = candidates.map((c) => Math.exp((c.score - bestScore) / 18));
  const totalW = weights.reduce((acc, w) => acc + w, 0);
  let r = Math.random() * totalW;
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i];
    if (r <= 0) return candidates[i].move;
  }
  return candidates[0].move;
}

// ============================================================================
// CLUB CHALLENGER (1200) — 3-ply Iterative Deepening Alpha-Beta + Quiescence
// ============================================================================

/**
 * Rich, fast positional evaluation for **Club Challenger (1200)**.
 * Weights:
 * - Material (P=100, N=320, B=330, R=500, Q=900, K=20000)
 * - Center control (d4/d5/e4/e5 + outer center + attacks)
 * - Piece development & bishop pair / rook activity (open/semi-open files & 7th)
 * - King safety & castling (early castling, pawn shield w/ Queens on, exposed King)
 * - Endgame King activity & passed-pawn advancement (scaled cleanly by phase)
 */
function evaluateClubBoard(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  castling: ChessGameState['castling'],
  wCastled: boolean,
  bCastled: boolean,
  ply: number,
  perspective: Color,
): number {
  let whiteMat = 0;
  let blackMat = 0;
  let whiteBishops = 0;
  let blackBishops = 0;
  let whiteDevKnights = 0;
  let blackDevKnights = 0;
  let whiteDevBishops = 0;
  let blackDevBishops = 0;
  let whiteQueens = 0;
  let blackQueens = 0;
  let nonPawnPoints = 0;
  let wKingRow = 7;
  let wKingCol = 4;
  let bKingRow = 0;
  let bKingCol = 4;

  // Quick phase & king-location scan
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      if (p.type === 'queen') {
        nonPawnPoints += 9;
        if (p.color === 'white') whiteQueens += 1;
        else blackQueens += 1;
      } else if (p.type === 'rook') {
        nonPawnPoints += 5;
      } else if (p.type === 'bishop') {
        nonPawnPoints += 3;
        if (p.color === 'white') whiteBishops += 1;
        else blackBishops += 1;
      } else if (p.type === 'knight') {
        nonPawnPoints += 3;
      } else if (p.type === 'king') {
        if (p.color === 'white') {
          wKingRow = r;
          wKingCol = c;
        } else {
          bKingRow = r;
          bKingCol = c;
        }
      }
    }
  }

  const queensOn = whiteQueens > 0 || blackQueens > 0;
  // Smooth endgame factor in [0, 1]
  let endgameFactor = 0;
  if (!queensOn) {
    endgameFactor = Math.min(1, 0.62 + Math.max(0, 18 - nonPawnPoints) * 0.025);
  } else if (nonPawnPoints <= 26) {
    endgameFactor = Math.min(0.45, (26 - nonPawnPoints) * 0.025);
  }
  const mgFactor = 1 - endgameFactor;

  let whitePos = 0;
  let blackPos = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const isW = p.color === 'white';
      const backRow = isW ? 7 : 0;
      const mat = pieceValue(p.type);
      if (isW) whiteMat += mat;
      else blackMat += mat;

      let pos = 0;
      const key = `${r},${c}`;
      const inCoreCenter = CENTER_SQUARES.has(key);
      const inOuterCenter = !inCoreCenter && EXTENDED_CENTER.has(key);

      if (p.type === 'pawn') {
        const adv = Math.max(0, Math.min(6, isW ? 6 - r : r - 1));
        const isCenterFile = c >= 2 && c <= 5;
        const isEdgeFile = c === 0 || c === 7;
        if (inCoreCenter) pos += 36;
        else if (inOuterCenter) pos += 14;

        if (!isEdgeFile || endgameFactor > 0.35 || ply >= 18) {
          pos += adv * (isCenterFile ? 5 + endgameFactor * 4 : 3 + endgameFactor * 3);
        }
        // Passed pawn bonus scaled cleanly with phase
        if (adv >= 1 && isPassedPawn(board, r, c, p.color)) {
          pos +=
            PASSED_PAWN_BONUS_MG[adv] * mgFactor +
            PASSED_PAWN_BONUS_EG[adv] * endgameFactor;
        }
      } else if (p.type === 'knight') {
        if (inCoreCenter) pos += 34;
        else if (inOuterCenter) pos += 18;
        if (c === 0 || c === 7) {
          pos -= Math.round(26 * (0.55 + 0.45 * mgFactor));
        }
        if (mgFactor > 0.2 && (r !== backRow || (c !== 1 && c !== 6))) {
          pos += Math.round(26 * mgFactor);
          if (c !== 0 && c !== 7) {
            if (isW) whiteDevKnights += 1;
            else blackDevKnights += 1;
          }
        }
      } else if (p.type === 'bishop') {
        if (inCoreCenter) pos += 22;
        else if (inOuterCenter) pos += 16;
        if (mgFactor > 0.2 && (r !== backRow || (c !== 2 && c !== 5))) {
          pos += Math.round(22 * mgFactor);
          if (isW) whiteDevBishops += 1;
          else blackDevBishops += 1;
        }
      } else if (p.type === 'rook') {
        const fileStatus = getRookFileStatus(board, c, p.color);
        if (fileStatus === 'open') pos += 26;
        else if (fileStatus === 'semi_open') pos += 14;
        const seventhRow = isW ? 1 : 6;
        if (r === seventhRow) pos += Math.round(24 + 14 * endgameFactor);
      } else if (p.type === 'queen') {
        if (ply >= 14) {
          if (inCoreCenter) pos += 12;
          else if (inOuterCenter) pos += 6;
        } else if (r !== backRow) {
          // Gentle discouragement of premature Queen wandering before minors are out
          const minorsDev = isW
            ? whiteDevKnights + whiteDevBishops
            : blackDevKnights + blackDevBishops;
          if (minorsDev < 2 && ply < 10) {
            pos -= 18;
          }
        }
      } else if (p.type === 'king') {
        // Endgame King activity
        const distCenter = Math.abs(r - 3.5) + Math.abs(c - 3.5);
        pos += Math.round((5.5 - distCenter) * 14 * endgameFactor);

        // Middlegame King safety: discourage walking forward or staying exposed centrally
        if (queensOn && mgFactor > 0.35) {
          const rankOffBack = isW ? 7 - r : r;
          if (rankOffBack >= 2) {
            pos -= Math.round(rankOffBack * 20 * mgFactor);
          } else if (rankOffBack === 1 && ply < 22) {
            pos -= Math.round(24 * mgFactor);
          }
          if (ply >= 12 && c >= 2 && c <= 5) {
            pos -= Math.round(18 * mgFactor);
          }
        }
      }

      if (isW) whitePos += pos;
      else blackPos += pos;
    }
  }

  // Bishop pair bonus
  if (whiteBishops >= 2) whitePos += 28;
  if (blackBishops >= 2) blackPos += 28;

  // Opening harmony: reward developing knights + bishops together
  if (ply < 22) {
    if (whiteDevKnights > 0 && whiteDevBishops > 0) whitePos += 10;
    if (blackDevKnights > 0 && blackDevBishops > 0) blackPos += 10;
  }

  // Center control attacks in opening/middlegame
  if (endgameFactor < 0.7) {
    const atkWeight = Math.round(7 * (1 - endgameFactor * 0.6));
    for (let i = 0; i < CORE_CENTER_COORDS.length; i++) {
      const sq = CORE_CENTER_COORDS[i];
      if (isSquareAttacked(board, sq.row, sq.col, 'white')) whitePos += atkWeight;
      if (isSquareAttacked(board, sq.row, sq.col, 'black')) blackPos += atkWeight;
    }
  }

  // Castling & pawn-shield safety while Queens are on board
  if (queensOn && mgFactor > 0.25) {
    // White King safety
    if (wCastled) {
      whitePos += Math.round(54 * mgFactor);
    } else if (!castling.wK && !castling.wQ && ply < 30) {
      whitePos -= Math.round(32 * mgFactor);
    } else if (ply < 20 && castling.wK) {
      if (!board[7][5]) whitePos += 8;
      if (!board[7][6]) whitePos += 8;
    }
    // Pawn shield for castled White King
    if (wKingRow >= 6 && (wKingCol >= 5 || wKingCol <= 2)) {
      const minC = Math.max(0, wKingCol - 1);
      const maxC = Math.min(7, wKingCol + 1);
      for (let c = minC; c <= maxC; c++) {
        const p2 = board[6][c];
        const p3 = board[5][c];
        if (p2 && p2.color === 'white' && p2.type === 'pawn') {
          whitePos += Math.round(14 * mgFactor);
        } else if (p3 && p3.color === 'white' && p3.type === 'pawn') {
          whitePos += Math.round(7 * mgFactor);
        } else {
          whitePos -= Math.round(8 * mgFactor);
        }
      }
    }

    // Black King safety
    if (bCastled) {
      blackPos += Math.round(54 * mgFactor);
    } else if (!castling.bK && !castling.bQ && ply < 30) {
      blackPos -= Math.round(32 * mgFactor);
    } else if (ply < 20 && castling.bK) {
      if (!board[0][5]) blackPos += 8;
      if (!board[0][6]) blackPos += 8;
    }
    // Pawn shield for castled Black King
    if (bKingRow <= 1 && (bKingCol >= 5 || bKingCol <= 2)) {
      const minC = Math.max(0, bKingCol - 1);
      const maxC = Math.min(7, bKingCol + 1);
      for (let c = minC; c <= maxC; c++) {
        const p2 = board[1][c];
        const p3 = board[2][c];
        if (p2 && p2.color === 'black' && p2.type === 'pawn') {
          blackPos += Math.round(14 * mgFactor);
        } else if (p3 && p3.color === 'black' && p3.type === 'pawn') {
          blackPos += Math.round(7 * mgFactor);
        } else {
          blackPos -= Math.round(8 * mgFactor);
        }
      }
    }
  }

  const whiteTotal = whiteMat + whitePos;
  const blackTotal = blackMat + blackPos;
  return perspective === 'white' ? whiteTotal - blackTotal : blackTotal - whiteTotal;
}

function evaluateClubState(state: ChessGameState, perspective: Color): number {
  return evaluateClubBoard(
    state.board,
    state.castling,
    hasSideCastled(state, 'white'),
    hasSideCastled(state, 'black'),
    state.history.length,
    perspective,
  );
}

function quiescenceClub(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  side: Color,
  castling: ChessGameState['castling'],
  enPassant: ChessCoord | null,
  wCastled: boolean,
  bCastled: boolean,
  qDepth: number,
  qPly: number,
  plyFromRoot: number,
  alpha: number,
  beta: number,
  ctx: ClubSearchContext,
): number {
  if (ctx.enforceLimits) {
    if (
      ((++ctx.nodes & 127) === 0 && nowMs() >= ctx.deadlineMs) ||
      ctx.nodes >= ctx.maxNodes
    ) {
      ctx.searchAborted = true;
      return 0;
    }
  } else {
    ctx.nodes += 1;
  }

  const inCheck = isColorInCheck(board, side);
  let standPat = -Infinity;
  let bestValue = -Infinity;

  if (inCheck) {
    // Never allow stand-pat while in check; search all legal evasions unless
    // we reach the hard check-extension cap.
    if (qPly >= CLUB_MAX_Q_CHECK_EXT) {
      if (!hasAnyLegalMoveFast(board, side, castling, enPassant)) {
        return -(SCORE_MATE - plyFromRoot);
      }
      return evaluateClubBoard(
        board,
        castling,
        wCastled,
        bCastled,
        ctx.rootPly + plyFromRoot,
        side,
      );
    }
  } else {
    standPat = evaluateClubBoard(
      board,
      castling,
      wCastled,
      bCastled,
      ctx.rootPly + plyFromRoot,
      side,
    );
    // Fail-soft beta cutoff
    if (standPat >= beta) return standPat;
    if (standPat > alpha) alpha = standPat;
    bestValue = standPat;
    if (qDepth <= 0) return standPat;
  }

  const enemy = opposite(side);
  const pseudo = generateLitePseudoMoves(board, side, castling, enPassant, false);
  const enemyKing = !inCheck && qPly === 0 ? findKingCoord(board, enemy) : null;
  const allowChecks = enemyKing !== null;

  const tacticalMoves: Array<{
    m: LiteMove;
    next: Array<Array<BoardPiece | null>>;
    order: number;
  }> = [];

  for (let i = 0; i < pseudo.length; i++) {
    const m = pseudo[i];
    const isPromo = Boolean(m.promotion);
    const maybeCheck =
      allowChecks &&
      enemyKing !== null &&
      couldMoveGiveCheck(m, enemyKing.row, enemyKing.col);

    if (!inCheck && !m.isCapture && !isPromo && !maybeCheck) continue;

    const victimVal = m.isCapture ? getCapturedValueFast(board, m) : 0;
    const next = applyLiteMove(board, m);
    if (isColorInCheck(next, side)) continue;

    const givesCheck = maybeCheck ? isColorInCheck(next, enemy) : false;
    if (!inCheck && !m.isCapture && !isPromo && !givesCheck) continue;

    // Conservative delta pruning on non-check, non-promotion captures
    if (
      !inCheck &&
      !isPromo &&
      !givesCheck &&
      m.isCapture &&
      standPat + victimVal + 320 < alpha
    ) {
      continue;
    }

    let order = scoreLiteMoveOrder(board, m);
    if (givesCheck) order += 4000;
    tacticalMoves.push({m, next, order});
  }

  if (tacticalMoves.length === 0) {
    if (inCheck) return -(SCORE_MATE - plyFromRoot);
    return bestValue;
  }

  tacticalMoves.sort((a, b) => b.order - a.order);

  for (let i = 0; i < tacticalMoves.length; i++) {
    const {m, next} = tacticalMoves[i];
    const nextCast = updateCastlingRightsFast(castling, m);
    const nextEp = computeNextEpFast(m);
    const nextWC = wCastled || (side === 'white' && Boolean(m.isCastle));
    const nextBC = bCastled || (side === 'black' && Boolean(m.isCastle));

    const isIrreversible =
      m.isCapture || Boolean(m.promotion) || m.pieceType === 'pawn' || Boolean(m.isCastle);

    let score: number;
    if (!isIrreversible) {
      const nextKey = computePositionKey({
        board: next,
        turn: enemy,
        castling: nextCast,
        enPassant: nextEp,
      });
      const prevCount = ctx.repCounts.get(nextKey) ?? 0;
      const nextCount = prevCount + 1;
      if (nextCount >= 2) {
        // Checkmate takes precedence over repetition
        if (
          isColorInCheck(next, enemy) &&
          !hasAnyLegalMoveFast(next, enemy, nextCast, nextEp)
        ) {
          score = SCORE_MATE - (plyFromRoot + 1);
        } else {
          score = 0;
        }
      } else {
        ctx.repCounts.set(nextKey, nextCount);
        try {
          score = -quiescenceClub(
            next,
            enemy,
            nextCast,
            nextEp,
            nextWC,
            nextBC,
            qDepth - 1,
            qPly + 1,
            plyFromRoot + 1,
            -beta,
            -alpha,
            ctx,
          );
        } finally {
          if (prevCount === 0) ctx.repCounts.delete(nextKey);
          else ctx.repCounts.set(nextKey, prevCount);
        }
      }
    } else {
      score = -quiescenceClub(
        next,
        enemy,
        nextCast,
        nextEp,
        nextWC,
        nextBC,
        qDepth - 1,
        qPly + 1,
        plyFromRoot + 1,
        -beta,
        -alpha,
        ctx,
      );
    }
    if (ctx.searchAborted) return 0;
    if (score > bestValue) bestValue = score;
    // Fail-soft beta cutoff preserves exact bound for root tie-break comparisons
    if (score >= beta) return score;
    if (score > alpha) alpha = score;
  }

  return bestValue;
}

function negamaxClub(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  side: Color,
  castling: ChessGameState['castling'],
  enPassant: ChessCoord | null,
  wCastled: boolean,
  bCastled: boolean,
  depth: number,
  plyFromRoot: number,
  alpha: number,
  beta: number,
  ctx: ClubSearchContext,
  maxQDepth: number,
): number {
  if (ctx.enforceLimits) {
    if (
      ((++ctx.nodes & 127) === 0 && nowMs() >= ctx.deadlineMs) ||
      ctx.nodes >= ctx.maxNodes
    ) {
      ctx.searchAborted = true;
      return 0;
    }
  } else {
    ctx.nodes += 1;
  }

  if (depth <= 0) {
    return quiescenceClub(
      board,
      side,
      castling,
      enPassant,
      wCastled,
      bCastled,
      maxQDepth,
      0,
      plyFromRoot,
      alpha,
      beta,
      ctx,
    );
  }

  const enemy = opposite(side);
  const pseudo = generateLitePseudoMoves(board, side, castling, enPassant, false);
  pseudo.sort((a, b) => scoreLiteMoveOrder(board, b) - scoreLiteMoveOrder(board, a));

  let legalCount = 0;
  let bestValue = -Infinity;

  for (let i = 0; i < pseudo.length; i++) {
    const m = pseudo[i];
    const next = applyLiteMove(board, m);
    if (isColorInCheck(next, side)) continue;
    legalCount += 1;

    const nextCast = updateCastlingRightsFast(castling, m);
    const nextEp = computeNextEpFast(m);
    const nextWC = wCastled || (side === 'white' && Boolean(m.isCastle));
    const nextBC = bCastled || (side === 'black' && Boolean(m.isCastle));

    const nextKey = computePositionKey({
      board: next,
      turn: enemy,
      castling: nextCast,
      enPassant: nextEp,
    });
    const prevCount = ctx.repCounts.get(nextKey) ?? 0;
    const nextCount = prevCount + 1;

    let score: number;
    if (nextCount >= 2) {
      // Standard chess rule: checkmate takes precedence over repetition
      if (
        isColorInCheck(next, enemy) &&
        !hasAnyLegalMoveFast(next, enemy, nextCast, nextEp)
      ) {
        score = SCORE_MATE - (plyFromRoot + 1);
      } else {
        // Treat twofold and threefold repetitions inside the search tree as exact draw (0)
        score = 0;
      }
    } else {
      ctx.repCounts.set(nextKey, nextCount);
      try {
        score = -negamaxClub(
          next,
          enemy,
          nextCast,
          nextEp,
          nextWC,
          nextBC,
          depth - 1,
          plyFromRoot + 1,
          -beta,
          -alpha,
          ctx,
          maxQDepth,
        );
      } finally {
        if (prevCount === 0) ctx.repCounts.delete(nextKey);
        else ctx.repCounts.set(nextKey, prevCount);
      }
    }
    if (ctx.searchAborted) return 0;

    if (score > bestValue) bestValue = score;
    // Fail-soft beta cutoff preserves exact bound for root tie-break comparisons
    if (score >= beta) return score;
    if (score > alpha) alpha = score;
  }

  if (legalCount === 0) {
    return isColorInCheck(board, side) ? -(SCORE_MATE - plyFromRoot) : 0;
  }

  return bestValue;
}

interface ClubEngineOptions {
  /** Softened Club Challenger (1200) / Lloyd (1500) occasionally blink to Depth 2 on quiet middlegame moves. */
  allowDepth2Blink: boolean;
  /** Optional custom blink probability (defaults to 0.22 for Club Challenger). */
  depth2BlinkChance?: number;
  /** When true (Lloyd 1500), disables blink on checks/captures/tactical swings and promotes back to Depth 3. */
  strictQuietBlinkGate?: boolean;
  /** Optional opening guardrail ply limit (ply < limit forces full Depth 3 + tight tie-break window). */
  openingGuardrailPlies?: number;
  /** Tight root tie-breaking window (cp) used while ply < openingGuardrailPlies. */
  openingTieWindowCp?: number;
  /** Fail-soft alpha window margin (cp) used while ply < openingGuardrailPlies. */
  openingRootWindowMarginCp?: number;
  /** Root tie-breaking window in centipawns (15 cp for Tournament Tactician, 25 cp for Lloyd, 60 cp for Club Challenger). */
  tieWindowCp: number;
  /** Fail-soft alpha window margin (strictly wider than tieWindowCp so candidates aren't clamped). */
  rootWindowMarginCp: number;
  /** Enable strict piece-drop, forced-mate, and winning-repetition guards on candidate selection. */
  strictSafetyGuards: boolean;
}

/**
 * Estimates immediate 1-ply material drop of the moved piece landing on `(toRow, toCol)`
 * after `move` is played (0 if safe/well-defended, positive centipawns if hanging).
 */
function getImmediateMovedPieceDropCp(
  afterState: ChessGameState,
  move: ChessMove,
  moverColor: Color,
): number {
  if (move.pieceType === 'king') return 0;
  const enemy = opposite(moverColor);
  const myType = move.promotion ?? move.pieceType;
  const myVal = pieceValue(myType);
  const lowestEnemyAttacker = getLowestAttackerValue(
    afterState.board,
    move.toRow,
    move.toCol,
    enemy,
  );
  if (lowestEnemyAttacker === Infinity) return 0;
  const defended = isSquareAttacked(
    afterState.board,
    move.toRow,
    move.toCol,
    moverColor,
  );
  if (!defended) return myVal;
  if (lowestEnemyAttacker < myVal) return myVal - lowestEnemyAttacker;
  return 0;
}

/**
 * Shared clean fail-soft alpha-beta engine powering:
 * - **Tournament Tactician (1650)** — exact verbatim original search (Depth 3 + 500ms, 15 cp tie-break)
 * - **Club Challenger (1200)** — rebuilt softened clone (22% Depth-2 blink + 60 cp safe candidate window)
 */
function searchClubEngineMove(
  state: ChessGameState,
  positionCounts:
    | Readonly<Record<string, number>>
    | ReadonlyMap<string, number>
    | undefined,
  options: ClubEngineOptions,
): ChessMove | null {
  const botColor = state.turn;
  const enemy = opposite(botColor);
  const legal = getLegalMovesForState(state, botColor);
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];

  // 1. Immediate mate-in-1 (always takes precedence over repetition)
  const mateMoves = legal.filter((m) => m.isCheckmate);
  if (mateMoves.length > 0) {
    return mateMoves[0];
  }

  // 2. Deterministic forced-mate Last Stand safety scan
  const {forcedMove, activePool} = runForcedMateSafetyScan(
    state,
    legal,
    botColor,
    evaluateClubState,
  );
  if (forcedMove) return forcedMove;

  const wCastledRoot = hasSideCastled(state, 'white');
  const bCastledRoot = hasSideCastled(state, 'black');
  const nonKingCount = countNonKingPieces(state.board);
  const maxQDepth = nonKingCount <= 14 ? CLUB_MAX_Q_DEPTH_EG : CLUB_MAX_Q_DEPTH_MG;
  const repCounts = buildRootRepetitionMap(state, positionCounts);

  // Softened Club Challenger (1200) occasional Depth-2 blink on non-forced middlegame moves,
  // disabled inside its opening guardrail (first 4 full moves / ply < 8) so it always searches Depth 3.
  const ply =
    state.history.length > 0
      ? state.history.length
      : (state.fullMoveNumber - 1) * 2 + (state.turn === 'black' ? 1 : 0);
  const inOpeningGuardrail =
    options.openingGuardrailPlies !== undefined &&
    ply < options.openingGuardrailPlies;
  const activeTieWindowCp = inOpeningGuardrail
    ? (options.openingTieWindowCp ?? options.tieWindowCp)
    : options.tieWindowCp;
  const activeRootWindowMarginCp = inOpeningGuardrail
    ? (options.openingRootWindowMarginCp ?? options.rootWindowMarginCp)
    : options.rootWindowMarginCp;

  const inCheck = isColorInCheck(state.board, botColor);
  const lastHistory =
    state.history.length > 0 ? state.history[state.history.length - 1] : null;
  const lastWasCapture = Boolean(lastHistory?.move.isCapture);
  const lastWasCheck = Boolean(lastHistory?.move.isCheck);
  const filteredMateThreat = activePool.length < legal.length;
  const blinkChance = options.depth2BlinkChance ?? CLUB_SOFT_DEPTH2_BLINK_CHANCE;
  const isNonForcedMiddlegame = options.strictQuietBlinkGate
    ? !inCheck &&
      !lastWasCapture &&
      !lastWasCheck &&
      !filteredMateThreat &&
      ply >= 8
    : !inCheck && !lastWasCapture && !filteredMateThreat && ply >= 6;
  const blinkedToDepth2 =
    options.allowDepth2Blink &&
    !inOpeningGuardrail &&
    isNonForcedMiddlegame &&
    Math.random() < blinkChance;
  let maxSearchDepth = blinkedToDepth2 ? 2 : 3;

  // Root entry metadata with position key for exact repetition scoring
  interface RootEntry {
    move: ChessMove;
    next: ChessGameState;
    nextKey: string;
    repeatsPrior: boolean;
    lastCompletedScore: number;
    orderScore: number;
  }

  const rootEntries: RootEntry[] = activePool.map((ev) => {
    const m = ev.move;
    let order = ev.baseEval * 0.1;
    if (m.isCapture && m.capturedType) {
      order += 10000 + pieceValue(m.capturedType) * 10 - pieceValue(m.pieceType);
    }
    if (m.promotion === 'queen') order += 9000;
    if (m.isCheck) order += 400;
    if (m.isCastle) order += 500;
    const nextKey = computePositionKey(ev.next);
    const seenCount = repCounts.get(nextKey) ?? 0;
    const initialScore =
      m.isStalemate || seenCount >= 1 ? 0 : ev.baseEval;
    return {
      move: m,
      next: ev.next,
      nextKey,
      repeatsPrior: seenCount >= 1,
      lastCompletedScore: initialScore,
      orderScore: order,
    };
  });

  rootEntries.sort((a, b) => b.orderScore - a.orderScore);

  const ctx: ClubSearchContext = {
    deadlineMs: Infinity,
    nodes: 0,
    maxNodes: Infinity,
    enforceLimits: false,
    searchAborted: false,
    rootPly: ply,
    repCounts,
  };

  let completedBestMove: ChessMove = rootEntries[0].move;
  let bestCompletedList: Array<{
    move: ChessMove;
    next: ChessGameState;
    repeatsPrior: boolean;
    score: number;
  }> = rootEntries.map((e) => ({
    move: e.move,
    next: e.next,
    repeatsPrior: e.repeatsPrior,
    score: e.lastCompletedScore,
  }));

  // Iterative deepening: depth 1 -> 2 -> maxSearchDepth (2 or 3)
  // Depth 1 & Depth 2 ALWAYS complete cleanly without timeout/node limits.
  // The ~500ms budget and node cap are enforced during Depth 3 only.
  for (let depth = 1; depth <= maxSearchDepth; depth++) {
    if (depth >= 3) {
      ctx.enforceLimits = true;
      ctx.deadlineMs = nowMs() + CLUB_DEPTH3_TIME_BUDGET_MS;
      ctx.maxNodes = ctx.nodes + CLUB_DEPTH3_MAX_NODES;
    } else {
      ctx.enforceLimits = false;
    }

    const currentScores: Array<{
      move: ChessMove;
      next: ChessGameState;
      repeatsPrior: boolean;
      score: number;
    }> = [];
    let alpha = -Infinity;
    const beta = Infinity;
    ctx.searchAborted = false;

    for (let i = 0; i < rootEntries.length; i++) {
      const entry = rootEntries[i];
      const m = entry.move;
      if (m.isCheckmate) return m;

      let score: number;
      if (m.isStalemate) {
        score = 0;
      } else {
        const prevCount = ctx.repCounts.get(entry.nextKey) ?? 0;
        const nextCount = prevCount + 1;
        if (nextCount >= 2) {
          // Exact draw score (0) prevents repeating when winning (+1200 > 0)
          // and naturally invites perpetual/repetition draws when losing (0 > -500)
          score = 0;
        } else {
          const nextWC = wCastledRoot || (botColor === 'white' && Boolean(m.isCastle));
          const nextBC = bCastledRoot || (botColor === 'black' && Boolean(m.isCastle));
          // Search each root move with a fail-soft window strictly wider than the
          // tie-breaking band so every near-tied move gets its exact score and
          // no blunder can ever clamp to alpha and enter the tie-breaking pool.
          const windowAlpha =
            alpha === -Infinity || alpha <= -(SCORE_MATE - 100)
              ? -Infinity
              : alpha >= SCORE_MATE - 100
                ? alpha
                : alpha - activeRootWindowMarginCp;
          ctx.repCounts.set(entry.nextKey, nextCount);
          try {
            score = -negamaxClub(
              entry.next.board,
              enemy,
              entry.next.castling,
              entry.next.enPassant,
              nextWC,
              nextBC,
              depth - 1,
              1,
              -beta,
              -windowAlpha,
              ctx,
              maxQDepth,
            );
          } finally {
            if (prevCount === 0) ctx.repCounts.delete(entry.nextKey);
            else ctx.repCounts.set(entry.nextKey, prevCount);
          }
        }
      }

      if (ctx.searchAborted) break;

      currentScores.push({
        move: m,
        next: entry.next,
        repeatsPrior: entry.repeatsPrior,
        score,
      });
      if (score > alpha) {
        alpha = score;
      }
    }

    // Only commit results if ALL root moves finished cleanly without aborting
    if (!ctx.searchAborted && currentScores.length === rootEntries.length) {
      const scoreByMove = new Map<ChessMove, number>();
      for (let i = 0; i < currentScores.length; i++) {
        scoreByMove.set(currentScores[i].move, currentScores[i].score);
      }
      for (let i = 0; i < rootEntries.length; i++) {
        const s = scoreByMove.get(rootEntries[i].move);
        if (s !== undefined) rootEntries[i].lastCompletedScore = s;
      }
      currentScores.sort((a, b) => b.score - a.score);
      bestCompletedList = currentScores;
      completedBestMove = currentScores[0].move;
      // Re-order root entries for superior pruning at the next depth!
      rootEntries.sort((a, b) => b.lastCompletedScore - a.lastCompletedScore);

      // Lloyd (1500) quiet-blink safety check: promote straight back to Depth 3
      // if Depth 2 uncovers a forced mate, tactical capture/check, or high swing.
      if (
        depth === 2 &&
        blinkedToDepth2 &&
        options.strictQuietBlinkGate &&
        currentScores.length > 0
      ) {
        const d2Top = currentScores[0];
        const d2Second = currentScores[1];
        const isMateLine =
          d2Top.score >= SCORE_MATE - 100 || d2Top.score <= -(SCORE_MATE - 100);
        const isTacticalMove = d2Top.move.isCapture || d2Top.move.isCheck;
        const isHighSwing =
          d2Second !== undefined && d2Top.score - d2Second.score >= 120;
        if (isMateLine || isTacticalMove || isHighSwing) {
          maxSearchDepth = 3;
        }
      }
    } else {
      // Discard the entire incomplete depth and return the previous completed depth
      break;
    }
  }

  if (bestCompletedList.length === 0) return completedBestMove;

  const topEntry = bestCompletedList[0];
  const topScore = topEntry.score;
  if (topScore >= SCORE_MATE - 100 || topScore <= -(SCORE_MATE - 100)) {
    return topEntry.move;
  }

  // Softened Club Challenger (1200): pick randomly from safe candidates within 60 cp
  if (options.strictSafetyGuards) {
    const bestDropCp = getImmediateMovedPieceDropCp(
      topEntry.next,
      topEntry.move,
      botColor,
    );
    const safeCandidates = bestCompletedList.filter((entry) => {
      if (topScore - entry.score > activeTieWindowCp) return false;
      // Guard 1: never walk into a forced mate when best move is not mated
      if (entry.score <= -(SCORE_MATE - 100)) return false;
      // Guard 2: never pick a repetition/stalemate draw when strictly winning
      if (
        topScore > 100 &&
        (entry.repeatsPrior || entry.move.isStalemate || entry.score === 0)
      ) {
        return false;
      }
      // Guard 3: never drop a minor piece, rook, or queen vs bestMove
      const candDropCp = getImmediateMovedPieceDropCp(
        entry.next,
        entry.move,
        botColor,
      );
      if (candDropCp - bestDropCp >= CLUB_SOFT_PIECE_DROP_GUARD_CP) {
        return false;
      }
      return true;
    });

    if (safeCandidates.length === 0) return topEntry.move;
    if (safeCandidates.length === 1) return safeCandidates[0].move;
    // Opening guardrail (ply < 8): use Tournament Tactician's tight weighted tie-break
    if (inOpeningGuardrail) {
      const openingPool = safeCandidates.slice(
        0,
        Math.min(3, safeCandidates.length),
      );
      if (openingPool.length === 1) return openingPool[0].move;
      const weights = openingPool.map((c) => Math.exp((c.score - topScore) / 8));
      const totalW = weights.reduce((acc, w) => acc + w, 0);
      let r = Math.random() * totalW;
      for (let i = 0; i < openingPool.length; i++) {
        r -= weights[i];
        if (r <= 0) return openingPool[i].move;
      }
      return openingPool[0].move;
    }
    return safeCandidates[Math.floor(Math.random() * safeCandidates.length)].move;
  }

  // Tournament Tactician (1650): verbatim zero blunder noise, 15 cp tie-breaking variety
  const nearBest = bestCompletedList
    .slice(0, Math.min(3, bestCompletedList.length))
    .filter((entry) => topScore - entry.score <= options.tieWindowCp);

  if (nearBest.length === 1) {
    return nearBest[0].move;
  }

  const weights = nearBest.map((c) => Math.exp((c.score - topScore) / 8));
  const totalW = weights.reduce((acc, w) => acc + w, 0);
  let r = Math.random() * totalW;
  for (let i = 0; i < nearBest.length; i++) {
    r -= weights[i];
    if (r <= 0) return nearBest[i].move;
  }
  return nearBest[0].move;
}

/**
 * **Tournament Tactician (1650)** — Exact promoted original Club Challenger engine.
 * Preserves verbatim: Depth 3 + 500ms budget (guaranteed Depth 2), quiescence 5–6 plies,
 * exact repetition detection, zero blunder noise with 15 cp tie-break, and last-stand defense.
 */
export function pickTournamentTacticianMove(
  state: ChessGameState,
  positionCounts?: Readonly<Record<string, number>> | ReadonlyMap<string, number>,
): ChessMove | null {
  return searchClubEngineMove(state, positionCounts, {
    allowDepth2Blink: false,
    tieWindowCp: CLUB_TIE_WINDOW_CP,
    rootWindowMarginCp: CLUB_ROOT_WINDOW_MARGIN_CP,
    strictSafetyGuards: false,
  });
}

/**
 * **Club Challenger (1200)** — Rebuilt softened clone from the same clean fail-soft search.
 * Plays principled chess, avoids repetitions when ahead, handles last-stand mate defense,
 * and never randomly hangs pieces in 1 move.
 * Opening guardrail (first 4 full moves, ply < 8):
 * - Runs full Depth 3 + quiescence (Depth-2 blink disabled).
 * - Tight 15 cp tie-break window matching Tournament Tactician for solid opening play.
 * Middlegame & endgame (ply >= 8):
 * 1. ~22% chance to stop at Depth 2 on non-forced middlegame moves (not in check,
 *    last move not a capture, not facing immediate mate-in-1 threat).
 * 2. Wider 60 cp candidate-move window with strict mate, winning-repetition, and piece-drop guards.
 */
export function pickClubChallengerMove(
  state: ChessGameState,
  positionCounts?: Readonly<Record<string, number>> | ReadonlyMap<string, number>,
): ChessMove | null {
  return searchClubEngineMove(state, positionCounts, {
    allowDepth2Blink: true,
    openingGuardrailPlies: CLUB_OPENING_GUARDRAIL_PLIES,
    openingTieWindowCp: CLUB_TIE_WINDOW_CP,
    openingRootWindowMarginCp: CLUB_ROOT_WINDOW_MARGIN_CP,
    tieWindowCp: CLUB_SOFT_TIE_WINDOW_CP,
    rootWindowMarginCp: CLUB_SOFT_ROOT_WINDOW_MARGIN_CP,
    strictSafetyGuards: true,
  });
}

/**
 * **Lloyd (1500)** — Dedicated Unorthodox Creator Bot built on the existing
 * clean fail-soft iterative-deepening 3-ply + quiescence search foundation.
 * - Opening guardrail (ply < 8): full Depth 3 + tight 15 cp window if out of book.
 * - Out of book (ply >= 8): tight-medium 25 cp candidate window with strict
 *   piece-drop, forced-mate, and winning-repetition guards, plus a low ~12%
 *   quiet-middlegame Depth-2 blink disabled on checks, captures, forced mates,
 *   or high tactical swings.
 */
export function pickLloydMove(
  state: ChessGameState,
  positionCounts?: Readonly<Record<string, number>> | ReadonlyMap<string, number>,
): ChessMove | null {
  return searchClubEngineMove(state, positionCounts, {
    allowDepth2Blink: true,
    depth2BlinkChance: LLOYD_DEPTH2_BLINK_CHANCE,
    strictQuietBlinkGate: true,
    openingGuardrailPlies: CLUB_OPENING_GUARDRAIL_PLIES,
    openingTieWindowCp: CLUB_TIE_WINDOW_CP,
    openingRootWindowMarginCp: CLUB_ROOT_WINDOW_MARGIN_CP,
    tieWindowCp: LLOYD_TIE_WINDOW_CP,
    rootWindowMarginCp: LLOYD_ROOT_WINDOW_MARGIN_CP,
    strictSafetyGuards: true,
  });
}

/**
 * Unified synchronous bot dispatcher keeping Curious Novice (450),
 * Tactical Learner (850), Club Challenger (1200), and Tournament Tactician (1650)
 * completely untouched while routing Lloyd (1500). Note: Club Regulars
 * (`strongest`, `diego`, `richard`) run asynchronously via `pickStrongestMoveAsync`.
 */
export function pickBotMove(
  state: ChessGameState,
  botId: BotId,
  positionCounts?: Readonly<Record<string, number>> | ReadonlyMap<string, number>,
): ChessMove | null {
  switch (botId) {
    case 'curious_novice':
      return pickCuriousNoviceMove(state);
    case 'tactical_learner':
      return pickTacticalLearnerMove(state);
    case 'club_challenger':
      return pickClubChallengerMove(state, positionCounts);
    case 'lloyd':
      return pickLloydMove(state, positionCounts);
    case 'tournament_tactician':
      return pickTournamentTacticianMove(state, positionCounts);
    case 'strongest':
    case 'diego':
    case 'richard':
      return null;
  }
}
