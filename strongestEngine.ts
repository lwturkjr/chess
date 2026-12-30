/**
 * Strongest ("Max") Asynchronous Chess Engine for Square One: Chess Craft.
 *
 * Pure, self-contained, zero-dependency search module powered by:
 * - Deterministic 2x32-bit (hi, lo) Zobrist hashing (zero BigInt GC overhead)
 * - Fixed-size 65,536-entry typed-array Transposition Table (~1.25 MB) with
 *   exact mate-distance ply adjustment and repetition-safe probing
 * - Flat Int8Array(64) board with make/unmake for blazing JS speed
 * - Full move ordering: TT hash move -> MVV-LVA captures & promotions ->
 *   two killer moves per ply -> checks -> history heuristic
 * - Fail-soft alpha-beta iterative deepening (Depth 1 -> 6, 1400ms budget,
 *   guaranteed Depth 2 completion, strict incomplete-depth discard on abort)
 * - Full fail-soft quiescence search (captures, promotions, checks, legal
 *   evasions when in check, zero stand-pat in check)
 * - Zero randomness (0 cp window) — always plays the highest-scoring move
 * - Chunked non-blocking async execution via setTimeout(0) so UI never freezes
 *   and cancellation (Undo/Reset/Resign/Draw/Back) takes effect immediately.
 */

import {
  applyMove,
  ChessGameState,
  ChessMove,
  Color,
  computePositionKey,
  createStandardGame,
  getLegalMovesForState,
  isInsufficientMaterial,
  isSquareAttacked,
  opposite,
} from './chessRules';

// ============================================================================
// CONSTANTS & PIECE ENCODING
// ============================================================================

const EMPTY = 0;
const WP = 1;
const WN = 2;
const WB = 3;
const WR = 4;
const WQ = 5;
const WK = 6;
const BP = 7;
const BN = 8;
const BB = 9;
const BR = 10;
const BQ = 11;
const BK = 12;

const COLOR_WHITE = 0;
const COLOR_BLACK = 1;

const CASTLE_WK = 1;
const CASTLE_WQ = 2;
const CASTLE_BK = 4;
const CASTLE_BQ = 8;

const SCORE_INF = 30000;
const SCORE_MATE = 20000;
const MATE_THRESHOLD = SCORE_MATE - 128;

const TT_SIZE = 1 << 16; // 65,536 entries (~1.25 MB total)
const TT_MASK = TT_SIZE - 1;
const TT_EXACT = 0;
const TT_LOWER = 1;
const TT_UPPER = 2;

const DEFAULT_TIME_BUDGET_MS = 1400;
const DEFAULT_MAX_DEPTH = 6;
const MAX_NODES_PER_SEARCH = 1800000;
const SLICE_BUDGET_MS = 14;
const MAX_PLY = 64;
const MAX_Q_DEPTH_MG = 6;
const MAX_Q_DEPTH_EG = 8;
const MAX_Q_CHECK_EXT = 10;
const MAX_HIST = 512;

const PIECE_VALUES = new Int32Array([
  0,
  100, 320, 330, 500, 900, 20000, // white P, N, B, R, Q, K
  100, 320, 330, 500, 900, 20000, // black P, N, B, R, Q, K
]);

// Move flag bits inside encoded 32-bit move:
// bits 0..5:   fromSq (0..63)
// bits 6..11:  toSq (0..63)
// bits 12..14: promoType (0=none, 1=Q, 2=R, 3=B, 4=N)
// bit 15:      isCapture
// bit 16:      isEnPassant
// bit 17:      isCastleKS
// bit 18:      isCastleQS
const FLAG_CAPTURE = 1 << 15;
const FLAG_EP = 1 << 16;
const FLAG_CASTLE_KS = 1 << 17;
const FLAG_CASTLE_QS = 1 << 18;

const PROMO_NONE = 0;
const PROMO_Q = 1;
const PROMO_R = 2;
const PROMO_B = 3;
const PROMO_N = 4;

// Compact TT move key (15 bits): from | (to << 6) | (promo << 12)
const TT_MOVE_MASK = 0x7fff;

// Knight & King offsets
const KNIGHT_DR = [-2, -2, -1, -1, 1, 1, 2, 2];
const KNIGHT_DC = [-1, 1, -2, 2, -2, 2, -1, 1];
const KING_DR = [-1, -1, -1, 0, 0, 1, 1, 1];
const KING_DC = [-1, 0, 1, -1, 1, -1, 0, 1];
const BISHOP_DR = [-1, -1, 1, 1];
const BISHOP_DC = [-1, 1, -1, 1];
const ROOK_DR = [-1, 1, 0, 0];
const ROOK_DC = [0, 0, -1, 1];

// Castling rights decay table per square (0..63)
const CASTLE_MASK_TABLE = new Int8Array(64);
CASTLE_MASK_TABLE.fill(15);
CASTLE_MASK_TABLE[0] = ~CASTLE_BQ; // a8
CASTLE_MASK_TABLE[4] = ~(CASTLE_BK | CASTLE_BQ); // e8
CASTLE_MASK_TABLE[7] = ~CASTLE_BK; // h8
CASTLE_MASK_TABLE[56] = ~CASTLE_WQ; // a1
CASTLE_MASK_TABLE[60] = ~(CASTLE_WK | CASTLE_WQ); // e1
CASTLE_MASK_TABLE[63] = ~CASTLE_WK; // h1

// ============================================================================
// PIECE-SQUARE TABLES (White perspective, row 0 = rank 8, row 7 = rank 1)
// ============================================================================

const PST_PAWN_MG = new Int16Array([
   0,   0,   0,   0,   0,   0,   0,   0,
  50,  50,  50,  50,  50,  50,  50,  50,
  12,  16,  24,  34,  34,  24,  16,  12,
   6,   8,  16,  32,  32,  16,   8,   6,
   2,   4,  12,  34,  34,  12,   4,   2,
   4,  -4,  -6,   2,   2,  -6,  -4,   4,
   4,  10,  10, -18, -18,  10,  10,   4,
   0,   0,   0,   0,   0,   0,   0,   0,
]);

const PST_PAWN_EG = new Int16Array([
   0,   0,   0,   0,   0,   0,   0,   0,
  90,  90,  90,  90,  90,  90,  90,  90,
  48,  48,  48,  52,  52,  48,  48,  48,
  26,  26,  28,  32,  32,  28,  26,  26,
  12,  12,  14,  18,  18,  14,  12,  12,
   4,   4,   4,   8,   8,   4,   4,   4,
   0,   0,   0,   0,   0,   0,   0,   0,
   0,   0,   0,   0,   0,   0,   0,   0,
]);

const PST_KNIGHT = new Int16Array([
  -48, -36, -28, -28, -28, -28, -36, -48,
  -36, -18,   0,   4,   4,   0, -18, -36,
  -28,   4,  14,  20,  20,  14,   4, -28,
  -28,   8,  20,  32,  32,  20,   8, -28,
  -28,   4,  20,  32,  32,  20,   4, -28,
  -28,   6,  16,  20,  20,  16,   6, -28,
  -36, -18,   0,   6,   6,   0, -18, -36,
  -48, -32, -26, -24, -24, -26, -32, -48,
]);

const PST_BISHOP = new Int16Array([
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10,   2,   0,   0,   0,   0,   2, -10,
  -10,   4,   8,  12,  12,   8,   4, -10,
  -10,  10,  10,  18,  18,  10,  10, -10,
  -10,   4,  14,  18,  18,  14,   4, -10,
  -10,  12,  12,  12,  12,  12,  12, -10,
  -10,   8,   2,   2,   2,   2,   8, -10,
  -20, -10, -12, -10, -10, -12, -10, -20,
]);

const PST_ROOK = new Int16Array([
   0,   0,   4,   8,   8,   4,   0,   0,
  18,  24,  24,  24,  24,  24,  24,  18,
  -4,   0,   0,   0,   0,   0,   0,  -4,
  -4,   0,   0,   0,   0,   0,   0,  -4,
  -4,   0,   0,   0,   0,   0,   0,  -4,
  -4,   0,   0,   0,   0,   0,   0,  -4,
  -4,   0,   0,   0,   0,   0,   0,  -4,
  -2,   0,   4,  10,  10,   4,   0,  -2,
]);

const PST_QUEEN = new Int16Array([
  -20, -10, -10,  -5,  -5, -10, -10, -20,
  -10,   0,   0,   0,   0,   0,   0, -10,
  -10,   0,   6,   6,   6,   6,   0, -10,
   -5,   0,   6,  10,  10,   6,   0,  -5,
   -5,   0,   6,  10,  10,   6,   0,  -5,
  -10,   2,   6,   6,   6,   6,   0, -10,
  -10,   0,   2,   0,   0,   0,   0, -10,
  -20, -10, -10,  -4,  -4, -10, -10, -20,
]);

const PST_KING_MG = new Int16Array([
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -12, -20, -20, -24, -24, -20, -20, -12,
   10,  12,  -4, -12, -12,  -4,  12,  10,
   16,  28,   8,  -4,  -4,   8,  28,  16,
]);

const PST_KING_EG = new Int16Array([
  -44, -28, -20, -14, -14, -20, -28, -44,
  -28, -12,   0,   6,   6,   0, -12, -28,
  -20,   0,  14,  22,  22,  14,   0, -20,
  -14,   8,  22,  32,  32,  22,   8, -14,
  -14,   8,  22,  32,  32,  22,   8, -14,
  -20,   0,  14,  22,  22,  14,   0, -20,
  -28, -12,   0,   6,   6,   0, -12, -28,
  -44, -28, -20, -14, -14, -20, -28, -44,
]);

const PASSED_PAWN_MG = new Int16Array([0, 10, 18, 30, 50, 88, 150, 0]);
const PASSED_PAWN_EG = new Int16Array([0, 18, 36, 66, 114, 185, 290, 0]);

// ============================================================================
// DETERMINISTIC 2x32-BIT ZOBRIST HASHING TABLES (Zero BigInt GC Overhead)
// ============================================================================

function makePrng(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) | 0;
  };
}

const nextRand32 = makePrng(0x51a7c39d);

// 12 piece types (0..11) * 64 squares = 768 entries
const Z_PIECE_HI = new Int32Array(12 * 64);
const Z_PIECE_LO = new Int32Array(12 * 64);
for (let i = 0; i < 12 * 64; i++) {
  Z_PIECE_HI[i] = nextRand32();
  Z_PIECE_LO[i] = nextRand32();
}

const Z_SIDE_HI = nextRand32();
const Z_SIDE_LO = nextRand32();

const Z_CASTLE_HI = new Int32Array(16);
const Z_CASTLE_LO = new Int32Array(16);
for (let i = 0; i < 16; i++) {
  Z_CASTLE_HI[i] = nextRand32();
  Z_CASTLE_LO[i] = nextRand32();
}

const Z_EP_HI = new Int32Array(8);
const Z_EP_LO = new Int32Array(8);
for (let i = 0; i < 8; i++) {
  Z_EP_HI[i] = nextRand32();
  Z_EP_LO[i] = nextRand32();
}

// ============================================================================
// BOUNDED TRANSPOSITION TABLE (Fixed-size power-of-2 typed arrays)
// ============================================================================

const ttHi = new Int32Array(TT_SIZE);
const ttLo = new Int32Array(TT_SIZE);
const ttDepth = new Int8Array(TT_SIZE);
const ttScore = new Int32Array(TT_SIZE);
const ttFlag = new Uint8Array(TT_SIZE);
const ttMove = new Int32Array(TT_SIZE);
const ttGen = new Uint8Array(TT_SIZE);
let currentTtGen = 1;

ttDepth.fill(-1);

function bumpTtGeneration(): void {
  currentTtGen = (currentTtGen + 1) & 0xff;
  if (currentTtGen === 0) {
    currentTtGen = 1;
    ttDepth.fill(-1);
  }
}

function scoreToTt(score: number, ply: number): number {
  if (score >= MATE_THRESHOLD) return score + ply;
  if (score <= -MATE_THRESHOLD) return score - ply;
  return score;
}

function scoreFromTt(score: number, ply: number): number {
  if (score >= MATE_THRESHOLD) return score - ply;
  if (score <= -MATE_THRESHOLD) return score + ply;
  return score;
}

function ttStore(
  hi: number,
  lo: number,
  depth: number,
  score: number,
  flag: number,
  bestMoveCode: number,
  ply: number,
): void {
  const idx = (hi >>> 0) & TT_MASK;
  const samePos = ttHi[idx] === hi && ttLo[idx] === lo;
  // Always replace stale generation, empty slot, or strictly shallower entry
  if (
    ttDepth[idx] === -1 ||
    ttGen[idx] !== currentTtGen ||
    depth >= ttDepth[idx] ||
    (samePos && flag === TT_EXACT)
  ) {
    ttHi[idx] = hi;
    ttLo[idx] = lo;
    ttDepth[idx] = depth;
    ttScore[idx] = scoreToTt(score, ply);
    ttFlag[idx] = flag;
    if (bestMoveCode >= 0 || !samePos) {
      ttMove[idx] = bestMoveCode >= 0 ? bestMoveCode & TT_MOVE_MASK : -1;
    }
    ttGen[idx] = currentTtGen;
  }
}

// ============================================================================
// FAST ENGINE BOARD & UNDO STACK
// ============================================================================

function pieceTypeToCode(type: string, color: Color): number {
  const offset = color === 'white' ? 0 : 6;
  switch (type) {
    case 'pawn':
      return WP + offset;
    case 'knight':
      return WN + offset;
    case 'bishop':
      return WB + offset;
    case 'rook':
      return WR + offset;
    case 'queen':
      return WQ + offset;
    case 'king':
      return WK + offset;
    default:
      return EMPTY;
  }
}

function promoTypeToCode(promo?: ChessMove['promotion']): number {
  switch (promo) {
    case 'queen':
      return PROMO_Q;
    case 'rook':
      return PROMO_R;
    case 'bishop':
      return PROMO_B;
    case 'knight':
      return PROMO_N;
    default:
      return PROMO_NONE;
  }
}

function isWhitePiece(p: number): boolean {
  return p >= WP && p <= WK;
}

function pieceMatchesSide(p: number, side: number): boolean {
  return side === COLOR_WHITE ? p >= WP && p <= WK : p >= BP && p <= BK;
}

function pieceTypeOf(p: number): number {
  // Returns 1..6 (P,N,B,R,Q,K)
  return p >= BP ? p - 6 : p;
}

interface SearchPosition {
  board: Int8Array; // length 64
  side: number; // 0 white, 1 black
  castling: number; // bitmask CASTLE_*
  epFile: number; // -1 none, 0..7 file
  wKingSq: number;
  bKingSq: number;
  hashHi: number;
  hashLo: number;
  wCastled: boolean;
  bCastled: boolean;
  // Repetition stack: positions from index `irrev` to `histLen - 1`
  histHi: Int32Array;
  histLo: Int32Array;
  histIrrev: Int32Array;
  histLen: number;
  // Undo stack per ply
  undoCaptured: Int8Array;
  undoCastling: Int8Array;
  undoEpFile: Int8Array;
  undoHashHi: Int32Array;
  undoHashLo: Int32Array;
  undoWCastled: Uint8Array;
  undoBCastled: Uint8Array;
  undoPly: number;
  // Move ordering tables
  killers: Int32Array; // MAX_PLY * 2
  history: Int32Array; // 4096 (from * 64 + to)
  // Pre-allocated move buffers per ply (zero GC during search!)
  moveBufs: Int32Array[];
  scoreBufs: Int32Array[];
}

function createSearchPosition(): SearchPosition {
  const moveBufs: Int32Array[] = [];
  const scoreBufs: Int32Array[] = [];
  for (let i = 0; i < MAX_PLY + 16; i++) {
    moveBufs.push(new Int32Array(256));
    scoreBufs.push(new Int32Array(256));
  }
  return {
    board: new Int8Array(64),
    side: COLOR_WHITE,
    castling: 15,
    epFile: -1,
    wKingSq: 60,
    bKingSq: 4,
    hashHi: 0,
    hashLo: 0,
    wCastled: false,
    bCastled: false,
    histHi: new Int32Array(MAX_HIST),
    histLo: new Int32Array(MAX_HIST),
    histIrrev: new Int32Array(MAX_HIST),
    histLen: 0,
    undoCaptured: new Int8Array(MAX_PLY + 20),
    undoCastling: new Int8Array(MAX_PLY + 20),
    undoEpFile: new Int8Array(MAX_PLY + 20),
    undoHashHi: new Int32Array(MAX_PLY + 20),
    undoHashLo: new Int32Array(MAX_PLY + 20),
    undoWCastled: new Uint8Array(MAX_PLY + 20),
    undoBCastled: new Uint8Array(MAX_PLY + 20),
    undoPly: 0,
    killers: new Int32Array((MAX_PLY + 16) * 2).fill(-1),
    history: new Int32Array(4096),
    moveBufs,
    scoreBufs,
  };
}

function recomputeHash(pos: SearchPosition): void {
  let hi = 0;
  let lo = 0;
  for (let sq = 0; sq < 64; sq++) {
    const p = pos.board[sq];
    if (p !== EMPTY) {
      const zIdx = (p - 1) * 64 + sq;
      hi ^= Z_PIECE_HI[zIdx];
      lo ^= Z_PIECE_LO[zIdx];
    }
  }
  if (pos.side === COLOR_BLACK) {
    hi ^= Z_SIDE_HI;
    lo ^= Z_SIDE_LO;
  }
  hi ^= Z_CASTLE_HI[pos.castling & 15];
  lo ^= Z_CASTLE_LO[pos.castling & 15];
  if (pos.epFile >= 0 && pos.epFile < 8) {
    hi ^= Z_EP_HI[pos.epFile];
    lo ^= Z_EP_LO[pos.epFile];
  }
  pos.hashHi = hi;
  pos.hashLo = lo;
}

function loadStateIntoPos(pos: SearchPosition, state: ChessGameState): void {
  pos.board.fill(EMPTY);
  pos.wKingSq = 60;
  pos.bKingSq = 4;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      const code = pieceTypeToCode(p.type, p.color);
      const sq = r * 8 + c;
      pos.board[sq] = code;
      if (code === WK) pos.wKingSq = sq;
      else if (code === BK) pos.bKingSq = sq;
    }
  }
  pos.side = state.turn === 'white' ? COLOR_WHITE : COLOR_BLACK;
  pos.castling =
    (state.castling.wK ? CASTLE_WK : 0) |
    (state.castling.wQ ? CASTLE_WQ : 0) |
    (state.castling.bK ? CASTLE_BK : 0) |
    (state.castling.bQ ? CASTLE_BQ : 0);
  pos.epFile = state.enPassant ? state.enPassant.col : -1;
  pos.wCastled = state.history.some(
    (h) => h.color === 'white' && Boolean(h.move.isCastle),
  );
  pos.bCastled = state.history.some(
    (h) => h.color === 'black' && Boolean(h.move.isCastle),
  );
  recomputeHash(pos);
}

function makeMove(pos: SearchPosition, move: number): boolean {
  const fromSq = move & 63;
  const toSq = (move >> 6) & 63;
  const promo = (move >> 12) & 7;
  const isEp = (move & FLAG_EP) !== 0;
  const isCKS = (move & FLAG_CASTLE_KS) !== 0;
  const isCQS = (move & FLAG_CASTLE_QS) !== 0;
  const side = pos.side;
  const moving = pos.board[fromSq];
  const captured = isEp ? (side === COLOR_WHITE ? BP : WP) : pos.board[toSq];

  const u = pos.undoPly++;
  pos.undoCaptured[u] = pos.board[toSq];
  pos.undoCastling[u] = pos.castling;
  pos.undoEpFile[u] = pos.epFile;
  pos.undoHashHi[u] = pos.hashHi;
  pos.undoHashLo[u] = pos.hashLo;
  pos.undoWCastled[u] = pos.wCastled ? 1 : 0;
  pos.undoBCastled[u] = pos.bCastled ? 1 : 0;

  let hi = pos.hashHi;
  let lo = pos.hashLo;

  // Clear old EP hash
  if (pos.epFile >= 0) {
    hi ^= Z_EP_HI[pos.epFile];
    lo ^= Z_EP_LO[pos.epFile];
  }
  // Clear old castling hash
  hi ^= Z_CASTLE_HI[pos.castling & 15];
  lo ^= Z_CASTLE_LO[pos.castling & 15];

  // Remove moving piece from origin
  const fromZ = (moving - 1) * 64 + fromSq;
  hi ^= Z_PIECE_HI[fromZ];
  lo ^= Z_PIECE_LO[fromZ];
  pos.board[fromSq] = EMPTY;

  // Remove captured piece
  if (isEp) {
    const epCapSq = side === COLOR_WHITE ? toSq + 8 : toSq - 8;
    const epZ = (captured - 1) * 64 + epCapSq;
    hi ^= Z_PIECE_HI[epZ];
    lo ^= Z_PIECE_LO[epZ];
    pos.board[epCapSq] = EMPTY;
  } else if (pos.undoCaptured[u] !== EMPTY) {
    const capZ = (pos.undoCaptured[u] - 1) * 64 + toSq;
    hi ^= Z_PIECE_HI[capZ];
    lo ^= Z_PIECE_LO[capZ];
  }

  // Place moving (or promoted) piece at destination
  const placed =
    promo !== PROMO_NONE
      ? (side === COLOR_WHITE ? WP : BP) +
        (promo === PROMO_Q ? 4 : promo === PROMO_R ? 3 : promo === PROMO_B ? 2 : 1)
      : moving;
  const toZ = (placed - 1) * 64 + toSq;
  hi ^= Z_PIECE_HI[toZ];
  lo ^= Z_PIECE_LO[toZ];
  pos.board[toSq] = placed;

  // Update king square
  if (moving === WK) pos.wKingSq = toSq;
  else if (moving === BK) pos.bKingSq = toSq;

  // Move rook on castling
  if (isCKS) {
    const rFrom = side === COLOR_WHITE ? 63 : 7;
    const rTo = side === COLOR_WHITE ? 61 : 5;
    const rook = pos.board[rFrom];
    pos.board[rFrom] = EMPTY;
    pos.board[rTo] = rook;
    const rfZ = (rook - 1) * 64 + rFrom;
    const rtZ = (rook - 1) * 64 + rTo;
    hi ^= Z_PIECE_HI[rfZ] ^ Z_PIECE_HI[rtZ];
    lo ^= Z_PIECE_LO[rfZ] ^ Z_PIECE_LO[rtZ];
    if (side === COLOR_WHITE) pos.wCastled = true;
    else pos.bCastled = true;
  } else if (isCQS) {
    const rFrom = side === COLOR_WHITE ? 56 : 0;
    const rTo = side === COLOR_WHITE ? 59 : 3;
    const rook = pos.board[rFrom];
    pos.board[rFrom] = EMPTY;
    pos.board[rTo] = rook;
    const rfZ = (rook - 1) * 64 + rFrom;
    const rtZ = (rook - 1) * 64 + rTo;
    hi ^= Z_PIECE_HI[rfZ] ^ Z_PIECE_HI[rtZ];
    lo ^= Z_PIECE_LO[rfZ] ^ Z_PIECE_LO[rtZ];
    if (side === COLOR_WHITE) pos.wCastled = true;
    else pos.bCastled = true;
  }

  // Update castling rights
  const newCast =
    pos.castling & CASTLE_MASK_TABLE[fromSq] & CASTLE_MASK_TABLE[toSq];
  pos.castling = newCast;
  hi ^= Z_CASTLE_HI[newCast & 15];
  lo ^= Z_CASTLE_LO[newCast & 15];

  // New EP file on double pawn push
  let newEp = -1;
  if ((moving === WP || moving === BP) && Math.abs(toSq - fromSq) === 16) {
    newEp = fromSq & 7;
    hi ^= Z_EP_HI[newEp];
    lo ^= Z_EP_LO[newEp];
  }
  pos.epFile = newEp;

  // Toggle side to move
  pos.side = side ^ 1;
  hi ^= Z_SIDE_HI;
  lo ^= Z_SIDE_LO;
  pos.hashHi = hi;
  pos.hashLo = lo;

  // Check legality: our own king must not be left attacked
  const ourKing = side === COLOR_WHITE ? pos.wKingSq : pos.bKingSq;
  if (isSqAttacked(pos.board, ourKing, pos.side)) {
    unmakeMove(pos, move);
    return false;
  }

  // Push onto repetition history stack
  const isIrrev =
    moving === WP ||
    moving === BP ||
    (move & FLAG_CAPTURE) !== 0 ||
    promo !== PROMO_NONE ||
    isCKS ||
    isCQS;
  const hIdx = pos.histLen;
  if (hIdx < MAX_HIST) {
    pos.histHi[hIdx] = hi;
    pos.histLo[hIdx] = lo;
    pos.histIrrev[hIdx] =
      isIrrev || hIdx === 0 ? hIdx : pos.histIrrev[hIdx - 1];
    pos.histLen = hIdx + 1;
  }
  return true;
}

function unmakeMove(pos: SearchPosition, move: number): void {
  const fromSq = move & 63;
  const toSq = (move >> 6) & 63;
  const promo = (move >> 12) & 7;
  const isEp = (move & FLAG_EP) !== 0;
  const isCKS = (move & FLAG_CASTLE_KS) !== 0;
  const isCQS = (move & FLAG_CASTLE_QS) !== 0;

  // Restore side
  const side = pos.side ^ 1;
  pos.side = side;

  const u = --pos.undoPly;
  const movedPiece =
    promo !== PROMO_NONE ? (side === COLOR_WHITE ? WP : BP) : pos.board[toSq];

  pos.board[fromSq] = movedPiece;
  pos.board[toSq] = pos.undoCaptured[u];

  if (isEp) {
    const epCapSq = side === COLOR_WHITE ? toSq + 8 : toSq - 8;
    pos.board[epCapSq] = side === COLOR_WHITE ? BP : WP;
  } else if (isCKS) {
    const rFrom = side === COLOR_WHITE ? 63 : 7;
    const rTo = side === COLOR_WHITE ? 61 : 5;
    pos.board[rFrom] = pos.board[rTo];
    pos.board[rTo] = EMPTY;
  } else if (isCQS) {
    const rFrom = side === COLOR_WHITE ? 56 : 0;
    const rTo = side === COLOR_WHITE ? 59 : 3;
    pos.board[rFrom] = pos.board[rTo];
    pos.board[rTo] = EMPTY;
  }

  if (movedPiece === WK) pos.wKingSq = fromSq;
  else if (movedPiece === BK) pos.bKingSq = fromSq;

  pos.castling = pos.undoCastling[u];
  pos.epFile = pos.undoEpFile[u];
  pos.hashHi = pos.undoHashHi[u];
  pos.hashLo = pos.undoHashLo[u];
  pos.wCastled = pos.undoWCastled[u] === 1;
  pos.bCastled = pos.undoBCastled[u] === 1;
}

function popHistory(pos: SearchPosition): void {
  if (pos.histLen > 0) pos.histLen -= 1;
}

/**
 * Checks whether the current position (at `histLen - 1`) repeats an earlier
 * reachable position since the last irreversible move.
 */
function isRepetitionInHistory(pos: SearchPosition): boolean {
  const len = pos.histLen;
  if (len < 3) return false;
  const hi = pos.hashHi;
  const lo = pos.hashLo;
  const irrev = pos.histIrrev[len - 1];
  for (let k = len - 3; k >= irrev; k -= 2) {
    if (pos.histHi[k] === hi && pos.histLo[k] === lo) {
      return true;
    }
  }
  return false;
}

/**
 * Seeds the Zobrist repetition history stack cleanly from `state.history`.
 * Returns a fallback FEN-key map if the game started from a non-standard FEN.
 */
function seedPositionHistory(
  pos: SearchPosition,
  state: ChessGameState,
  positionCounts?: Readonly<Record<string, number>> | ReadonlyMap<string, number>,
): Map<string, number> | null {
  pos.histLen = 0;

  // Replay from standard start to gather exact prior Zobrist hashes
  const replay = createStandardGame();
  const tempPos = createSearchPosition();
  loadStateIntoPos(tempPos, replay);
  pos.histHi[0] = tempPos.hashHi;
  pos.histLo[0] = tempPos.hashLo;
  pos.histIrrev[0] = 0;
  pos.histLen = 1;

  let matched = state.history.length === 0;
  let replayOk = true;
  if (state.history.length > 0 && state.history.length < MAX_HIST - 64) {
    for (let i = 0; i < state.history.length; i++) {
      const m = state.history[i].move;
      const fromSq = m.fromRow * 8 + m.fromCol;
      const toSq = m.toRow * 8 + m.toCol;
      const promo = promoTypeToCode(m.promotion);
      let code = fromSq | (toSq << 6) | (promo << 12);
      if (m.isCapture) code |= FLAG_CAPTURE;
      if (m.isEnPassant) code |= FLAG_EP;
      if (m.isCastle === 'kingside') code |= FLAG_CASTLE_KS;
      else if (m.isCastle === 'queenside') code |= FLAG_CASTLE_QS;

      // Verify piece exists before applying
      if (tempPos.board[fromSq] === EMPTY) {
        replayOk = false;
        break;
      }
      if (!makeMove(tempPos, code)) {
        replayOk = false;
        break;
      }
      const hIdx = pos.histLen;
      if (hIdx >= MAX_HIST) {
        replayOk = false;
        break;
      }
      const isIrrev =
        m.pieceType === 'pawn' ||
        m.isCapture ||
        Boolean(m.promotion) ||
        Boolean(m.isCastle);
      pos.histHi[hIdx] = tempPos.hashHi;
      pos.histLo[hIdx] = tempPos.hashLo;
      pos.histIrrev[hIdx] = isIrrev ? hIdx : pos.histIrrev[hIdx - 1];
      pos.histLen = hIdx + 1;
    }
    if (
      replayOk &&
      tempPos.hashHi === pos.hashHi &&
      tempPos.hashLo === pos.hashLo
    ) {
      matched = true;
    }
  }

  if (matched) {
    // Also verify the final hash truly equals `pos`'s hash (handles custom starting FENs)
    if (
      pos.histHi[pos.histLen - 1] === pos.hashHi &&
      pos.histLo[pos.histLen - 1] === pos.hashLo
    ) {
      return null;
    }
  }

  // Fallback for custom-FEN positions: seed stack with just the root position
  pos.histHi[0] = pos.hashHi;
  pos.histLo[0] = pos.hashLo;
  pos.histIrrev[0] = 0;
  pos.histLen = 1;

  const fallback = new Map<string, number>();
  const src = positionCounts ?? state.positionCounts;
  if (src) {
    if (src instanceof Map) {
      src.forEach((c, k) => {
        if (c > 0) fallback.set(k, c);
      });
    } else {
      const rec = src as Readonly<Record<string, number>>;
      const keys = Object.keys(rec);
      for (let i = 0; i < keys.length; i++) {
        if (rec[keys[i]] > 0) fallback.set(keys[i], rec[keys[i]]);
      }
    }
  }
  const rootKey = computePositionKey(state);
  if (!fallback.has(rootKey)) fallback.set(rootKey, 1);
  return fallback;
}

// ============================================================================
// FAST ATTACK DETECTION & PSEUDO-LEGAL MOVE GENERATION
// ============================================================================

function isSqAttacked(
  board: Int8Array,
  sq: number,
  bySide: number,
): boolean {
  const r = sq >> 3;
  const c = sq & 7;

  // Pawn attacks
  if (bySide === COLOR_WHITE) {
    if (r < 7) {
      if (c > 0 && board[sq + 7] === WP) return true;
      if (c < 7 && board[sq + 9] === WP) return true;
    }
  } else {
    if (r > 0) {
      if (c > 0 && board[sq - 9] === BP) return true;
      if (c < 7 && board[sq - 7] === BP) return true;
    }
  }

  // Knight attacks
  const eKnight = bySide === COLOR_WHITE ? WN : BN;
  for (let i = 0; i < 8; i++) {
    const nr = r + KNIGHT_DR[i];
    const nc = c + KNIGHT_DC[i];
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      if (board[nr * 8 + nc] === eKnight) return true;
    }
  }

  // King attacks
  const eKing = bySide === COLOR_WHITE ? WK : BK;
  for (let i = 0; i < 8; i++) {
    const nr = r + KING_DR[i];
    const nc = c + KING_DC[i];
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      if (board[nr * 8 + nc] === eKing) return true;
    }
  }

  // Bishop / Queen diagonal rays
  const eBishop = bySide === COLOR_WHITE ? WB : BB;
  const eQueen = bySide === COLOR_WHITE ? WQ : BQ;
  for (let d = 0; d < 4; d++) {
    const dr = BISHOP_DR[d];
    const dc = BISHOP_DC[d];
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p !== EMPTY) {
        if (p === eBishop || p === eQueen) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  // Rook / Queen orthogonal rays
  const eRook = bySide === COLOR_WHITE ? WR : BR;
  for (let d = 0; d < 4; d++) {
    const dr = ROOK_DR[d];
    const dc = ROOK_DC[d];
    let nr = r + dr;
    let nc = c + dc;
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const p = board[nr * 8 + nc];
      if (p !== EMPTY) {
        if (p === eRook || p === eQueen) return true;
        break;
      }
      nr += dr;
      nc += dc;
    }
  }

  return false;
}

function inCheck(pos: SearchPosition, side: number): boolean {
  const kSq = side === COLOR_WHITE ? pos.wKingSq : pos.bKingSq;
  return isSqAttacked(pos.board, kSq, side ^ 1);
}

function generateMoves(
  pos: SearchPosition,
  out: Int32Array,
  capturesOnly: boolean,
): number {
  const board = pos.board;
  const side = pos.side;
  const enemy = side ^ 1;
  const isWhite = side === COLOR_WHITE;
  let count = 0;

  for (let sq = 0; sq < 64; sq++) {
    const p = board[sq];
    if (p === EMPTY || !pieceMatchesSide(p, side)) continue;
    const r = sq >> 3;
    const c = sq & 7;
    const pt = isWhite ? p : p - 6;

    if (pt === 1) {
      // Pawn
      const dir = isWhite ? -1 : 1;
      const startRow = isWhite ? 6 : 1;
      const promoRow = isWhite ? 0 : 7;
      const nr = r + dir;

      if (nr >= 0 && nr < 8) {
        // Pushes
        const pushSq = nr * 8 + c;
        if (board[pushSq] === EMPTY) {
          if (nr === promoRow) {
            out[count++] = sq | (pushSq << 6) | (PROMO_Q << 12);
            if (!capturesOnly) {
              out[count++] = sq | (pushSq << 6) | (PROMO_N << 12);
            }
          } else if (!capturesOnly) {
            out[count++] = sq | (pushSq << 6);
            if (r === startRow) {
              const push2Sq = (r + dir * 2) * 8 + c;
              if (board[push2Sq] === EMPTY) {
                out[count++] = sq | (push2Sq << 6);
              }
            }
          }
        }
        // Captures & En Passant
        for (let di = -1; di <= 1; di += 2) {
          const nc = c + di;
          if (nc < 0 || nc > 7) continue;
          const capSq = nr * 8 + nc;
          const target = board[capSq];
          if (target !== EMPTY && pieceMatchesSide(target, enemy)) {
            if (nr === promoRow) {
              out[count++] =
                sq | (capSq << 6) | (PROMO_Q << 12) | FLAG_CAPTURE;
              if (!capturesOnly) {
                out[count++] =
                  sq | (capSq << 6) | (PROMO_N << 12) | FLAG_CAPTURE;
              }
            } else {
              out[count++] = sq | (capSq << 6) | FLAG_CAPTURE;
            }
          } else if (
            pos.epFile === nc &&
            nr === (isWhite ? 2 : 5) &&
            board[r * 8 + nc] === (isWhite ? BP : WP)
          ) {
            out[count++] = sq | (capSq << 6) | FLAG_CAPTURE | FLAG_EP;
          }
        }
      }
    } else if (pt === 2) {
      // Knight
      for (let i = 0; i < 8; i++) {
        const nr = r + KNIGHT_DR[i];
        const nc = c + KNIGHT_DC[i];
        if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
        const toSq = nr * 8 + nc;
        const target = board[toSq];
        if (target === EMPTY) {
          if (!capturesOnly) out[count++] = sq | (toSq << 6);
        } else if (pieceMatchesSide(target, enemy)) {
          out[count++] = sq | (toSq << 6) | FLAG_CAPTURE;
        }
      }
    } else if (pt === 6) {
      // King
      for (let i = 0; i < 8; i++) {
        const nr = r + KING_DR[i];
        const nc = c + KING_DC[i];
        if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
        const toSq = nr * 8 + nc;
        const target = board[toSq];
        if (target === EMPTY) {
          if (!capturesOnly) out[count++] = sq | (toSq << 6);
        } else if (pieceMatchesSide(target, enemy)) {
          out[count++] = sq | (toSq << 6) | FLAG_CAPTURE;
        }
      }
      // Castling
      if (!capturesOnly && pos.castling !== 0) {
        const canKS = isWhite
          ? (pos.castling & CASTLE_WK) !== 0
          : (pos.castling & CASTLE_BK) !== 0;
        const canQS = isWhite
          ? (pos.castling & CASTLE_WQ) !== 0
          : (pos.castling & CASTLE_BQ) !== 0;
        const homeRow = isWhite ? 7 : 0;
        const kSq = homeRow * 8 + 4;
        if (
          sq === kSq &&
          (canKS || canQS) &&
          !isSqAttacked(board, kSq, enemy)
        ) {
          const rookCode = isWhite ? WR : BR;
          if (
            canKS &&
            board[kSq + 3] === rookCode &&
            board[kSq + 1] === EMPTY &&
            board[kSq + 2] === EMPTY &&
            !isSqAttacked(board, kSq + 1, enemy) &&
            !isSqAttacked(board, kSq + 2, enemy)
          ) {
            out[count++] = kSq | ((kSq + 2) << 6) | FLAG_CASTLE_KS;
          }
          if (
            canQS &&
            board[kSq - 4] === rookCode &&
            board[kSq - 1] === EMPTY &&
            board[kSq - 2] === EMPTY &&
            board[kSq - 3] === EMPTY &&
            !isSqAttacked(board, kSq - 1, enemy) &&
            !isSqAttacked(board, kSq - 2, enemy)
          ) {
            out[count++] = kSq | ((kSq - 2) << 6) | FLAG_CASTLE_QS;
          }
        }
      }
    } else {
      // Sliding pieces: Bishop (3), Rook (4), Queen (5)
      if (pt === 3 || pt === 5) {
        for (let d = 0; d < 4; d++) {
          const dr = BISHOP_DR[d];
          const dc = BISHOP_DC[d];
          let nr = r + dr;
          let nc = c + dc;
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const toSq = nr * 8 + nc;
            const target = board[toSq];
            if (target === EMPTY) {
              if (!capturesOnly) out[count++] = sq | (toSq << 6);
            } else {
              if (pieceMatchesSide(target, enemy)) {
                out[count++] = sq | (toSq << 6) | FLAG_CAPTURE;
              }
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
      }
      if (pt === 4 || pt === 5) {
        for (let d = 0; d < 4; d++) {
          const dr = ROOK_DR[d];
          const dc = ROOK_DC[d];
          let nr = r + dr;
          let nc = c + dc;
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const toSq = nr * 8 + nc;
            const target = board[toSq];
            if (target === EMPTY) {
              if (!capturesOnly) out[count++] = sq | (toSq << 6);
            } else {
              if (pieceMatchesSide(target, enemy)) {
                out[count++] = sq | (toSq << 6) | FLAG_CAPTURE;
              }
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
      }
    }
  }
  return count;
}

function hasAnyLegalMove(pos: SearchPosition): boolean {
  const buf = pos.moveBufs[pos.undoPly + 1] ?? new Int32Array(256);
  const cnt = generateMoves(pos, buf, false);
  for (let i = 0; i < cnt; i++) {
    const m = buf[i];
    if (makeMove(pos, m)) {
      popHistory(pos);
      unmakeMove(pos, m);
      return true;
    }
  }
  return false;
}

// Fast zero-false-negative check filter
function couldGiveCheckFast(pos: SearchPosition, move: number): boolean {
  const fromSq = move & 63;
  const toSq = (move >> 6) & 63;
  const promo = (move >> 12) & 7;
  const enemyKingSq = pos.side === COLOR_WHITE ? pos.bKingSq : pos.wKingSq;
  const kr = enemyKingSq >> 3;
  const kc = enemyKingSq & 7;
  const fr = fromSq >> 3;
  const fc = fromSq & 7;
  const tr = toSq >> 3;
  const tc = toSq & 7;

  // Discovered check alignment
  if (fr === kr || fc === kc || Math.abs(fr - kr) === Math.abs(fc - kc)) {
    return true;
  }
  if ((move & FLAG_EP) !== 0) {
    const epCapRow = fr;
    const epCapCol = tc;
    if (
      epCapRow === kr ||
      epCapCol === kc ||
      Math.abs(epCapRow - kr) === Math.abs(epCapCol - kc)
    ) {
      return true;
    }
  }
  if ((move & (FLAG_CASTLE_KS | FLAG_CASTLE_QS)) !== 0) {
    return true;
  }

  const moving = pos.board[fromSq];
  const pt =
    promo !== PROMO_NONE
      ? promo === PROMO_Q
        ? 5
        : promo === PROMO_R
          ? 4
          : promo === PROMO_B
            ? 3
            : 2
      : pieceTypeOf(moving);
  const dr = tr - kr;
  const dc = tc - kc;
  const adr = Math.abs(dr);
  const adc = Math.abs(dc);

  switch (pt) {
    case 1: {
      const atkDir = pos.side === COLOR_WHITE ? -1 : 1;
      return tr + atkDir === kr && adc === 1;
    }
    case 2:
      return (adr === 2 && adc === 1) || (adr === 1 && adc === 2);
    case 3:
      return adr === adc;
    case 4:
      return dr === 0 || dc === 0;
    case 5:
      return dr === 0 || dc === 0 || adr === adc;
    default:
      return false;
  }
}

// ============================================================================
// FAST PHASE-SCALED EVALUATION (Zero allocations, pure PST + pawn structure)
// ============================================================================

const WHITE_PAWN_FILES = new Int8Array(8);
const BLACK_PAWN_FILES = new Int8Array(8);
const WHITE_PAWN_MAX_ROW = new Int8Array(8);
const BLACK_PAWN_MIN_ROW = new Int8Array(8);

function evaluatePositionFast(pos: SearchPosition): number {
  const board = pos.board;
  let wMat = 0;
  let bMat = 0;
  let wPosMg = 0;
  let bPosMg = 0;
  let wPosEg = 0;
  let bPosEg = 0;
  let wBishops = 0;
  let bBishops = 0;
  let phase = 0; // 0 = endgame, 24 = full opening

  WHITE_PAWN_FILES.fill(0);
  BLACK_PAWN_FILES.fill(0);
  WHITE_PAWN_MAX_ROW.fill(-1);
  BLACK_PAWN_MIN_ROW.fill(8);

  let wQueens = 0;
  let bQueens = 0;

  for (let sq = 0; sq < 64; sq++) {
    const p = board[sq];
    if (p === EMPTY) continue;
    const isW = isWhitePiece(p);
    const pt = isW ? p : p - 6;
    const pstSq = isW ? sq : sq ^ 56; // mirror vertically for Black
    const r = sq >> 3;
    const c = sq & 7;

    if (pt === 1) {
      if (isW) {
        wMat += 100;
        wPosMg += PST_PAWN_MG[pstSq];
        wPosEg += PST_PAWN_EG[pstSq];
        WHITE_PAWN_FILES[c] += 1;
        if (r > WHITE_PAWN_MAX_ROW[c]) WHITE_PAWN_MAX_ROW[c] = r;
      } else {
        bMat += 100;
        bPosMg += PST_PAWN_MG[pstSq];
        bPosEg += PST_PAWN_EG[pstSq];
        BLACK_PAWN_FILES[c] += 1;
        if (r < BLACK_PAWN_MIN_ROW[c]) BLACK_PAWN_MIN_ROW[c] = r;
      }
    } else if (pt === 2) {
      phase += 1;
      const v = PST_KNIGHT[pstSq];
      if (isW) {
        wMat += 320;
        wPosMg += v;
        wPosEg += v - 6;
      } else {
        bMat += 320;
        bPosMg += v;
        bPosEg += v - 6;
      }
    } else if (pt === 3) {
      phase += 1;
      const v = PST_BISHOP[pstSq];
      if (isW) {
        wMat += 330;
        wBishops += 1;
        wPosMg += v;
        wPosEg += v + 4;
      } else {
        bMat += 330;
        bBishops += 1;
        bPosMg += v;
        bPosEg += v + 4;
      }
    } else if (pt === 4) {
      phase += 2;
      const v = PST_ROOK[pstSq];
      if (isW) {
        wMat += 500;
        wPosMg += v;
        wPosEg += v + (r === 1 ? 14 : 0);
      } else {
        bMat += 500;
        bPosMg += v;
        bPosEg += v + (r === 6 ? 14 : 0);
      }
    } else if (pt === 5) {
      phase += 4;
      const v = PST_QUEEN[pstSq];
      if (isW) {
        wMat += 900;
        wQueens += 1;
        wPosMg += v;
        wPosEg += v;
      } else {
        bMat += 900;
        bQueens += 1;
        bPosMg += v;
        bPosEg += v;
      }
    } else if (pt === 6) {
      if (isW) {
        wPosMg += PST_KING_MG[pstSq];
        wPosEg += PST_KING_EG[pstSq];
      } else {
        bPosMg += PST_KING_MG[pstSq];
        bPosEg += PST_KING_EG[pstSq];
      }
    }
  }

  // Bishop pair bonus
  if (wBishops >= 2) {
    wPosMg += 32;
    wPosEg += 44;
  }
  if (bBishops >= 2) {
    bPosMg += 32;
    bPosEg += 44;
  }

  // Castling & pawn shield bonus in middlegame
  if (phase >= 8) {
    if (pos.wCastled) wPosMg += 36;
    else if ((pos.castling & (CASTLE_WK | CASTLE_WQ)) === 0 && bQueens > 0) {
      wPosMg -= 24;
    }
    if (pos.bCastled) bPosMg += 36;
    else if ((pos.castling & (CASTLE_BK | CASTLE_BQ)) === 0 && wQueens > 0) {
      bPosMg -= 24;
    }

    // Simple king pawn-shield check
    const wkr = pos.wKingSq >> 3;
    const wkc = pos.wKingSq & 7;
    if (wkr >= 6 && (wkc >= 5 || wkc <= 2)) {
      const cMin = Math.max(0, wkc - 1);
      const cMax = Math.min(7, wkc + 1);
      for (let c = cMin; c <= cMax; c++) {
        if (board[48 + c] === WP) wPosMg += 12;
        else if (board[40 + c] === WP) wPosMg += 6;
        else wPosMg -= 10;
      }
    }
    const bkr = pos.bKingSq >> 3;
    const bkc = pos.bKingSq & 7;
    if (bkr <= 1 && (bkc >= 5 || bkc <= 2)) {
      const cMin = Math.max(0, bkc - 1);
      const cMax = Math.min(7, bkc + 1);
      for (let c = cMin; c <= cMax; c++) {
        if (board[8 + c] === BP) bPosMg += 12;
        else if (board[16 + c] === BP) bPosMg += 6;
        else bPosMg -= 10;
      }
    }
  }

  // Pawn structure: doubled, isolated, passed pawns & rook open/semi-open files
  for (let c = 0; c < 8; c++) {
    const wc = WHITE_PAWN_FILES[c];
    const bc = BLACK_PAWN_FILES[c];
    if (wc > 1) {
      wPosMg -= 12 * (wc - 1);
      wPosEg -= 16 * (wc - 1);
    }
    if (bc > 1) {
      bPosMg -= 12 * (bc - 1);
      bPosEg -= 16 * (bc - 1);
    }
    if (wc > 0) {
      const left = c > 0 ? WHITE_PAWN_FILES[c - 1] : 0;
      const right = c < 7 ? WHITE_PAWN_FILES[c + 1] : 0;
      if (left === 0 && right === 0) {
        wPosMg -= 10;
        wPosEg -= 14;
      }
    }
    if (bc > 0) {
      const left = c > 0 ? BLACK_PAWN_FILES[c - 1] : 0;
      const right = c < 7 ? BLACK_PAWN_FILES[c + 1] : 0;
      if (left === 0 && right === 0) {
        bPosMg -= 10;
        bPosEg -= 14;
      }
    }
  }

  // Passed pawns & Rook open/semi-open file bonus
  for (let sq = 0; sq < 64; sq++) {
    const p = board[sq];
    if (p === EMPTY) continue;
    const r = sq >> 3;
    const c = sq & 7;
    if (p === WP) {
      const cMin = Math.max(0, c - 1);
      const cMax = Math.min(7, c + 1);
      let passed = true;
      for (let fc = cMin; fc <= cMax; fc++) {
        // White pawn advancing toward row 0 is blocked if a Black pawn sits strictly ahead (row < r)
        if (BLACK_PAWN_MIN_ROW[fc] < r) {
          passed = false;
          break;
        }
      }
      if (passed) {
        const adv = Math.max(0, Math.min(6, 6 - r));
        wPosMg += PASSED_PAWN_MG[adv];
        wPosEg += PASSED_PAWN_EG[adv];
      }
    } else if (p === BP) {
      const cMin = Math.max(0, c - 1);
      const cMax = Math.min(7, c + 1);
      let passed = true;
      for (let fc = cMin; fc <= cMax; fc++) {
        // Black pawn advancing toward row 7 is blocked if a White pawn sits strictly ahead (row > r)
        if (WHITE_PAWN_MAX_ROW[fc] > r) {
          passed = false;
          break;
        }
      }
      if (passed) {
        const adv = Math.max(0, Math.min(6, r - 1));
        bPosMg += PASSED_PAWN_MG[adv];
        bPosEg += PASSED_PAWN_EG[adv];
      }
    } else if (p === WR) {
      if (WHITE_PAWN_FILES[c] === 0) {
        if (BLACK_PAWN_FILES[c] === 0) {
          wPosMg += 24;
          wPosEg += 14;
        } else {
          wPosMg += 12;
          wPosEg += 8;
        }
      }
    } else if (p === BR) {
      if (BLACK_PAWN_FILES[c] === 0) {
        if (WHITE_PAWN_FILES[c] === 0) {
          bPosMg += 24;
          bPosEg += 14;
        } else {
          bPosMg += 12;
          bPosEg += 8;
        }
      }
    }
  }

  const clampedPhase = Math.min(24, phase);
  const mgScore = wMat + wPosMg - (bMat + bPosMg);
  const egScore = wMat + wPosEg - (bMat + bPosEg);
  const score = Math.round(
    (mgScore * clampedPhase + egScore * (24 - clampedPhase)) / 24,
  );
  return pos.side === COLOR_WHITE ? score : -score;
}

// ============================================================================
// MOVE SCORING & ORDERING (TT -> MVV-LVA -> Killers -> Checks -> History)
// ============================================================================

function scoreMoves(
  pos: SearchPosition,
  moves: Int32Array,
  scores: Int32Array,
  count: number,
  ply: number,
  ttMoveCode: number,
  scoreChecks: boolean,
): void {
  const board = pos.board;
  const kBase = ply < MAX_PLY + 8 ? ply * 2 : 0;
  const killer1 = pos.killers[kBase];
  const killer2 = pos.killers[kBase + 1];

  for (let i = 0; i < count; i++) {
    const m = moves[i];
    const mKey = m & TT_MOVE_MASK;
    if (ttMoveCode >= 0 && mKey === ttMoveCode) {
      scores[i] = 10000000;
      continue;
    }

    const fromSq = m & 63;
    const toSq = (m >> 6) & 63;
    const promo = (m >> 12) & 7;
    const isCap = (m & FLAG_CAPTURE) !== 0;

    if (isCap) {
      const attackerVal = PIECE_VALUES[board[fromSq]];
      const victimVal =
        (m & FLAG_EP) !== 0 ? 100 : PIECE_VALUES[board[toSq]];
      let s = 1000000 + victimVal * 10 - attackerVal;
      if (promo === PROMO_Q) s += 90000;
      else if (promo === PROMO_N) s += 30000;
      scores[i] = s;
      continue;
    }

    if (promo === PROMO_Q) {
      scores[i] = 950000;
      continue;
    }
    if (promo === PROMO_N) {
      scores[i] = 850000;
      continue;
    }

    if (mKey === killer1) {
      scores[i] = 800000;
      continue;
    }
    if (mKey === killer2) {
      scores[i] = 700000;
      continue;
    }

    if (scoreChecks && couldGiveCheckFast(pos, m)) {
      scores[i] = 500000 + pos.history[fromSq * 64 + toSq];
      continue;
    }

    if ((m & (FLAG_CASTLE_KS | FLAG_CASTLE_QS)) !== 0) {
      scores[i] = 350000;
      continue;
    }

    scores[i] = pos.history[fromSq * 64 + toSq];
  }
}

function pickNextMove(
  moves: Int32Array,
  scores: Int32Array,
  start: number,
  count: number,
): number {
  let bestIdx = start;
  let bestScore = scores[start];
  for (let i = start + 1; i < count; i++) {
    if (scores[i] > bestScore) {
      bestScore = scores[i];
      bestIdx = i;
    }
  }
  if (bestIdx !== start) {
    const tm = moves[start];
    moves[start] = moves[bestIdx];
    moves[bestIdx] = tm;
    const ts = scores[start];
    scores[start] = scores[bestIdx];
    scores[bestIdx] = ts;
  }
  return moves[start];
}

// ============================================================================
// SEARCH CONTEXT, QUIESCENCE & FAIL-SOFT NEGAMAX WITH TT
// ============================================================================

interface StrongestSearchCtx {
  deadlineMs: number;
  sliceDeadlineMs: number;
  nodes: number;
  maxNodes: number;
  enforceLimits: boolean;
  aborted: boolean;
  cancelled: boolean;
  isCancelled?: () => boolean;
  maxQDepth: number;
  skipTt?: boolean;
}

function checkLimits(ctx: StrongestSearchCtx): boolean {
  if ((++ctx.nodes & 255) === 0) {
    if (ctx.isCancelled?.()) {
      ctx.cancelled = true;
      ctx.aborted = true;
      return true;
    }
    if (ctx.enforceLimits) {
      const now = nowMs();
      if (now >= ctx.deadlineMs || ctx.nodes >= ctx.maxNodes) {
        ctx.aborted = true;
        return true;
      }
    }
  }
  return false;
}

function nowMs(): number {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

function quiescence(
  pos: SearchPosition,
  alpha: number,
  beta: number,
  qDepth: number,
  qPly: number,
  ply: number,
  ctx: StrongestSearchCtx,
): number {
  if (checkLimits(ctx)) return 0;
  if (ply >= MAX_PLY + 10) return evaluatePositionFast(pos);

  // Repetition safety inside quiescence
  if (ply > 0 && isRepetitionInHistory(pos)) {
    if (inCheck(pos, pos.side) && !hasAnyLegalMove(pos)) {
      return -(SCORE_MATE - ply);
    }
    return 0;
  }

  const sideInCheck = inCheck(pos, pos.side);
  let standPat = -SCORE_INF;
  let bestValue = -SCORE_INF;

  if (sideInCheck) {
    if (qPly >= MAX_Q_CHECK_EXT) {
      if (!hasAnyLegalMove(pos)) return -(SCORE_MATE - ply);
      return evaluatePositionFast(pos);
    }
  } else {
    standPat = evaluatePositionFast(pos);
    if (standPat >= beta) return standPat;
    if (standPat > alpha) alpha = standPat;
    bestValue = standPat;
    if (qDepth <= 0) return standPat;
  }

  const bufIdx = Math.min(ply + 1, pos.moveBufs.length - 1);
  const moves = pos.moveBufs[bufIdx];
  const scores = pos.scoreBufs[bufIdx];

  // When in check, generate all legal evasions; otherwise generate captures/promotions
  // (plus check-giving quiet moves at qPly === 0!)
  const includeQuietChecks = !sideInCheck && qPly === 0;
  const count = generateMoves(pos, moves, !sideInCheck && !includeQuietChecks);
  scoreMoves(pos, moves, scores, count, ply, -1, includeQuietChecks);

  let legalCount = 0;

  for (let i = 0; i < count; i++) {
    const m = pickNextMove(moves, scores, i, count);
    const isCap = (m & FLAG_CAPTURE) !== 0;
    const promo = (m >> 12) & 7;
    const isTactical = isCap || promo !== PROMO_NONE;

    if (!sideInCheck && !isTactical) {
      // Quiet move only allowed at qPly === 0 if it actually delivers check
      if (!includeQuietChecks || !couldGiveCheckFast(pos, m)) continue;
    }

    // Conservative delta pruning on non-check, non-promotion captures
    if (!sideInCheck && isCap && promo === PROMO_NONE && !includeQuietChecks) {
      const toSq = (m >> 6) & 63;
      const vicVal = (m & FLAG_EP) !== 0 ? 100 : PIECE_VALUES[pos.board[toSq]];
      if (standPat + vicVal + 240 < alpha) continue;
    }

    if (!makeMove(pos, m)) continue;

    // If this was a quiet candidate at qPly === 0, verify it truly gives check!
    if (!sideInCheck && !isTactical) {
      if (!inCheck(pos, pos.side)) {
        popHistory(pos);
        unmakeMove(pos, m);
        continue;
      }
    }

    legalCount += 1;
    const score = -quiescence(
      pos,
      -beta,
      -alpha,
      qDepth - 1,
      qPly + 1,
      ply + 1,
      ctx,
    );
    popHistory(pos);
    unmakeMove(pos, m);

    if (ctx.aborted) return 0;
    if (score > bestValue) bestValue = score;
    if (score >= beta) return score;
    if (score > alpha) alpha = score;
  }

  if (sideInCheck && legalCount === 0) {
    return -(SCORE_MATE - ply);
  }
  return bestValue;
}

function negamax(
  pos: SearchPosition,
  depth: number,
  ply: number,
  alpha: number,
  beta: number,
  ctx: StrongestSearchCtx,
): number {
  if (checkLimits(ctx)) return 0;

  // Repetition safety FIRST: check repetition BEFORE probing the TT
  // so winning positions never slip into a repetition draw via cached cutoffs!
  if (ply > 0 && isRepetitionInHistory(pos)) {
    if (inCheck(pos, pos.side) && !hasAnyLegalMove(pos)) {
      return -(SCORE_MATE - ply);
    }
    return 0;
  }

  const origAlpha = alpha;
  const hi = pos.hashHi;
  const lo = pos.hashLo;

  // Probe bounded Transposition Table (skipped during stateless blunder-nudge evals)
  let ttMoveCode = -1;
  const ttIdx = (hi >>> 0) & TT_MASK;
  if (
    !ctx.skipTt &&
    ttDepth[ttIdx] >= 0 &&
    ttHi[ttIdx] === hi &&
    ttLo[ttIdx] === lo
  ) {
    ttMoveCode = ttMove[ttIdx];
    if (ply > 0 && ttDepth[ttIdx] >= depth) {
      const tScore = scoreFromTt(ttScore[ttIdx], ply);
      const flag = ttFlag[ttIdx];
      if (flag === TT_EXACT) return tScore;
      if (flag === TT_LOWER && tScore >= beta) return tScore;
      if (flag === TT_UPPER && tScore <= alpha) return tScore;
    }
  }

  const sideInCheck = inCheck(pos, pos.side);
  // Safe single check extension inside main search (bounded)
  const effectiveDepth =
    sideInCheck && ply < MAX_PLY - 4 ? depth + 1 : depth;

  if (effectiveDepth <= 0) {
    return quiescence(pos, alpha, beta, ctx.maxQDepth, 0, ply, ctx);
  }

  const bufIdx = Math.min(ply + 1, pos.moveBufs.length - 1);
  const moves = pos.moveBufs[bufIdx];
  const scores = pos.scoreBufs[bufIdx];
  const count = generateMoves(pos, moves, false);
  scoreMoves(pos, moves, scores, count, ply, ttMoveCode, true);

  let legalCount = 0;
  let bestValue = -SCORE_INF;
  let bestMoveCode = -1;

  for (let i = 0; i < count; i++) {
    const m = pickNextMove(moves, scores, i, count);
    if (!makeMove(pos, m)) continue;
    legalCount += 1;

    const score = -negamax(
      pos,
      effectiveDepth - 1,
      ply + 1,
      -beta,
      -alpha,
      ctx,
    );
    popHistory(pos);
    unmakeMove(pos, m);

    if (ctx.aborted) return 0;

    if (score > bestValue) {
      bestValue = score;
      bestMoveCode = m & TT_MOVE_MASK;
    }
    if (score > alpha) {
      alpha = score;
    }
    if (score >= beta) {
      // Quiet beta cutoff -> update killers & history heuristic!
      const isCap = (m & FLAG_CAPTURE) !== 0;
      const promo = (m >> 12) & 7;
      if (!isCap && promo === PROMO_NONE) {
        const kBase = ply < MAX_PLY + 8 ? ply * 2 : 0;
        const mKey = m & TT_MOVE_MASK;
        if (pos.killers[kBase] !== mKey) {
          pos.killers[kBase + 1] = pos.killers[kBase];
          pos.killers[kBase] = mKey;
        }
        const hIdx = (m & 63) * 64 + ((m >> 6) & 63);
        const bonus = effectiveDepth * effectiveDepth * 16;
        pos.history[hIdx] = Math.min(250000, pos.history[hIdx] + bonus);
      }
      break;
    }
  }

  if (legalCount === 0) {
    return sideInCheck ? -(SCORE_MATE - ply) : 0;
  }

  // Store bound cleanly in TT (skip storing root, aborted, or stateless nudge searches)
  if (!ctx.skipTt && !ctx.aborted && ply > 0) {
    const flag =
      bestValue <= origAlpha
        ? TT_UPPER
        : bestValue >= beta
          ? TT_LOWER
          : TT_EXACT;
    ttStore(hi, lo, effectiveDepth, bestValue, flag, bestMoveCode, ply);
  }

  return bestValue;
}

// ============================================================================
// PUBLIC ASYNC API FOR "STRONGEST" (MAX) BOT
// ============================================================================

export interface StrongestSearchOptions {
  /** Return true whenever the UI cancelled (Undo/Reset/Resign/Draw/Back). */
  isCancelled?: () => boolean;
  /** Optional progress callback fired strictly when a full depth completes. */
  onDepthComplete?: (depth: number, bestMove: ChessMove, score: number) => void;
  /** Total wall-clock budget in milliseconds (default 1400ms). */
  timeBudgetMs?: number;
  /** Maximum iterative deepening depth (default 6). */
  maxDepth?: number;
  /**
   * Optional candidate-move window in centipawns (default 0 = exact deterministic
   * max-strength play). Used only by Richard during time scramble.
   */
  candidateWindowCp?: number;
  /**
   * Optional probability (0..1) of stopping early after Depth 2 completes when
   * not in check and not facing/holding immediate mate.
   */
  earlyDepth2BlinkChance?: number;
  /**
   * Optional probability (0..1) of capping search 1 ply shallower (always keeping
   * at least Depth 2 + full quiescence) when not in check and not facing/holding
   * forced mate. Used only by Richard in heavy time scramble (< 30s).
   */
  onePlyShallowerChance?: number;
  /**
   * When true, adds an explicit 1-move Queen/Rook blunder guard (loss >= 450 cp
   * or 1-ply undefended Q/R hang) on top of forced-mate and winning-repetition
   * guards. Used only by Richard in clock-based time trouble.
   */
  enableBlunderGuard?: boolean;
}

function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

function encodeChessMove(m: ChessMove): number {
  const fromSq = m.fromRow * 8 + m.fromCol;
  const toSq = m.toRow * 8 + m.toCol;
  const promo = promoTypeToCode(m.promotion);
  let code = fromSq | (toSq << 6) | (promo << 12);
  if (m.isCapture) code |= FLAG_CAPTURE;
  if (m.isEnPassant) code |= FLAG_EP;
  if (m.isCastle === 'kingside') code |= FLAG_CASTLE_KS;
  else if (m.isCastle === 'queenside') code |= FLAG_CASTLE_QS;
  return code;
}

/**
 * Asynchronous iterative-deepening search for **Strongest (Max)**.
 * - Targets Depth 5–6 cleanly inside a 1400ms budget
 * - Strictly guarantees Depth 2 completes before enforcing timeout
 * - Completely discards any incomplete depth on timeout/abort
 * - Zero randomness (0 cp window)
 * - Immediately returns `null` when cancelled via `isCancelled()`
 */
export async function pickStrongestMoveAsync(
  state: ChessGameState,
  positionCounts?: Readonly<Record<string, number>> | ReadonlyMap<string, number>,
  options: StrongestSearchOptions = {},
): Promise<ChessMove | null> {
  const isCancelled = options.isCancelled;
  if (isCancelled?.()) return null;

  const botColor = state.turn;
  const legal = getLegalMovesForState(state, botColor);
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];

  // Immediate mate-in-1 always wins (takes precedence over repetition)
  const mateIn1 = legal.find((m) => m.isCheckmate);
  if (mateIn1) return mateIn1;

  const requestedMaxDepth = Math.max(2, Math.min(8, options.maxDepth ?? DEFAULT_MAX_DEPTH));
  const onePlyShallowerChance = Math.max(
    0,
    Math.min(1, options.onePlyShallowerChance ?? 0),
  );
  const baseTimeBudgetMs = Math.max(200, options.timeBudgetMs ?? DEFAULT_TIME_BUDGET_MS);
  const startTime = nowMs();

  bumpTtGeneration();
  const pos = createSearchPosition();
  loadStateIntoPos(pos, state);
  const fallbackRepMap = seedPositionHistory(pos, state, positionCounts);

  // Determine endgame quiescence depth cap
  let nonKingCount = 0;
  for (let sq = 0; sq < 64; sq++) {
    const p = pos.board[sq];
    if (p !== EMPTY && p !== WK && p !== BK) nonKingCount += 1;
  }
  const maxQDepth = nonKingCount <= 14 ? MAX_Q_DEPTH_EG : MAX_Q_DEPTH_MG;

  // Prepare root move entries with initial static ordering
  interface RootEntry {
    move: ChessMove;
    code: number;
    ttKey: number;
    capturedVal: number;
    repeatsPriorPosition: boolean;
    lastScore: number;
    orderScore: number;
  }

  const rootEntries: RootEntry[] = legal.map((m) => {
    const code = encodeChessMove(m);
    const capVal =
      m.isCapture && m.capturedType
        ? PIECE_VALUES[pieceTypeToCode(m.capturedType, opposite(botColor))]
        : 0;
    let repeatsPriorPosition = false;
    if (fallbackRepMap !== null) {
      const nextKey = computePositionKey(applyMove(state, m));
      repeatsPriorPosition = (fallbackRepMap.get(nextKey) ?? 0) >= 1;
    }
    let order = 0;
    if (m.isCapture) order += 100000 + capVal * 10 - PIECE_VALUES[pieceTypeToCode(m.pieceType, botColor)];
    if (m.promotion === 'queen') order += 90000;
    else if (m.promotion === 'knight') order += 30000;
    if (m.isCheck) order += 20000;
    if (m.isCastle) order += 15000;
    return {
      move: m,
      code,
      ttKey: code & TT_MOVE_MASK,
      capturedVal: capVal,
      repeatsPriorPosition,
      lastScore: 0,
      orderScore: order,
    };
  });

  // Check if root TT hit gives us an immediate ordering boost
  const rootTtIdx = (pos.hashHi >>> 0) & TT_MASK;
  if (
    ttDepth[rootTtIdx] >= 0 &&
    ttHi[rootTtIdx] === pos.hashHi &&
    ttLo[rootTtIdx] === pos.hashLo
  ) {
    const hintKey = ttMove[rootTtIdx];
    for (let i = 0; i < rootEntries.length; i++) {
      if (rootEntries[i].ttKey === hintKey) {
        rootEntries[i].orderScore += 1000000;
        break;
      }
    }
  }

  rootEntries.sort((a, b) => b.orderScore - a.orderScore);

  const ctx: StrongestSearchCtx = {
    deadlineMs: startTime + baseTimeBudgetMs,
    sliceDeadlineMs: startTime + SLICE_BUDGET_MS,
    nodes: 0,
    maxNodes: MAX_NODES_PER_SEARCH,
    enforceLimits: false,
    aborted: false,
    cancelled: false,
    isCancelled,
    maxQDepth,
  };

  const candidateWindowCp = Math.max(0, options.candidateWindowCp ?? 0);
  const earlyDepth2BlinkChance = Math.max(
    0,
    Math.min(1, options.earlyDepth2BlinkChance ?? 0),
  );
  const enableBlunderGuard = Boolean(options.enableBlunderGuard);
  const rootInCheck = inCheck(pos, pos.side);

  // Heavy time scramble (~8% chance): 1-ply shallower search when not in check
  // (always keeping at least Depth 2 + full quiescence).
  const rollShallower =
    onePlyShallowerChance > 0 &&
    !rootInCheck &&
    Math.random() < onePlyShallowerChance;
  const maxDepth = rollShallower
    ? Math.max(2, requestedMaxDepth - 1)
    : requestedMaxDepth;
  const timeBudgetMs = rollShallower
    ? Math.max(200, Math.round(baseTimeBudgetMs * 0.65))
    : baseTimeBudgetMs;
  const deadlineMs = startTime + timeBudgetMs;
  ctx.deadlineMs = deadlineMs;

  let bestMoveOverall: ChessMove = rootEntries[0].move;
  let bestScoreOverall = -SCORE_INF;
  let completedDepth = 0;
  let lastCompletedEntries: Array<{
    move: ChessMove;
    score: number;
    repeatsPriorPosition: boolean;
  }> = [];

  // Iterative deepening: Depth 1 -> maxDepth
  for (let depth = 1; depth <= maxDepth; depth++) {
    if (isCancelled?.()) return null;

    // Guarantee Depth 1 and Depth 2 complete cleanly before enforcing timeout/node limit
    ctx.enforceLimits = depth >= 3;
    ctx.aborted = false;
    ctx.cancelled = false;
    ctx.sliceDeadlineMs = nowMs() + SLICE_BUDGET_MS;

    // Decay history scores gently between iterations
    if (depth >= 3) {
      for (let h = 0; h < 4096; h++) {
        pos.history[h] >>= 1;
      }
    }

    let alpha = -SCORE_INF;
    const beta = SCORE_INF;
    let iterBestMove = rootEntries[0].move;
    let iterBestScore = -SCORE_INF;
    let iterBestEntry: RootEntry | null = null;
    const iterScores = new Map<RootEntry, number>();
    let completedAllRoot = true;

    for (let i = 0; i < rootEntries.length; i++) {
      if (isCancelled?.()) return null;

      // Yield cleanly between root moves during deeper slices so the UI stays 60 FPS!
      if (depth >= 3 && i > 0 && nowMs() >= ctx.sliceDeadlineMs) {
        await yieldToEventLoop();
        if (isCancelled?.()) return null;
        if (ctx.enforceLimits && nowMs() >= ctx.deadlineMs) {
          ctx.aborted = true;
          completedAllRoot = false;
          break;
        }
        ctx.sliceDeadlineMs = nowMs() + SLICE_BUDGET_MS;
      }

      const entry = rootEntries[i];
      const m = entry.move;
      if (m.isCheckmate) {
        return m;
      }

      let score: number;
      if (m.isStalemate) {
        score = 0;
      } else if (!makeMove(pos, entry.code)) {
        continue;
      } else {
        const isRep =
          isRepetitionInHistory(pos) || entry.repeatsPriorPosition;
        if (isRep) {
          score = 0;
        } else {
          score = -negamax(pos, depth - 1, 1, -beta, -alpha, ctx);
        }
        popHistory(pos);
        unmakeMove(pos, entry.code);
      }

      if (ctx.cancelled) return null;
      if (ctx.aborted) {
        completedAllRoot = false;
        break;
      }

      iterScores.set(entry, score);

      // Zero randomness (0 cp window) — deterministic tie-breaking on forced mate last stand:
      // 1. Strictly higher score
      // 2. If tied inside forced-mate loss, prefer higher-value capture, then check (+)
      const isBetter =
        score > iterBestScore ||
        (score === iterBestScore &&
          score <= -MATE_THRESHOLD &&
          iterBestEntry !== null &&
          (entry.capturedVal > iterBestEntry.capturedVal ||
            (entry.capturedVal === iterBestEntry.capturedVal &&
              m.isCheck &&
              !iterBestEntry.move.isCheck)));

      if (isBetter) {
        iterBestScore = score;
        iterBestMove = m;
        iterBestEntry = entry;
      }
      if (score > alpha) {
        alpha = score;
      }
    }

    // ONLY commit results if the ENTIRE root move list completed cleanly
    if (completedAllRoot && !ctx.aborted && iterBestEntry !== null) {
      bestMoveOverall = iterBestMove;
      bestScoreOverall = iterBestScore;
      completedDepth = depth;

      const snapshot: Array<{
        move: ChessMove;
        score: number;
        repeatsPriorPosition: boolean;
      }> = [];
      for (let i = 0; i < rootEntries.length; i++) {
        const entry = rootEntries[i];
        const s = iterScores.get(entry);
        if (s !== undefined) {
          entry.lastScore = s;
          snapshot.push({
            move: entry.move,
            score: s,
            repeatsPriorPosition: entry.repeatsPriorPosition,
          });
        }
      }
      lastCompletedEntries = snapshot;

      rootEntries.sort((a, b) => {
        if (a.lastScore !== b.lastScore) return b.lastScore - a.lastScore;
        if (a.capturedVal !== b.capturedVal) return b.capturedVal - a.capturedVal;
        return (b.move.isCheck ? 1 : 0) - (a.move.isCheck ? 1 : 0);
      });

      // Store PV best move into root TT slot
      ttStore(
        pos.hashHi,
        pos.hashLo,
        depth,
        bestScoreOverall,
        TT_EXACT,
        iterBestEntry.ttKey,
        0,
      );

      options.onDepthComplete?.(depth, bestMoveOverall, bestScoreOverall);

      // Stop early if forced mate is already found
      if (
        bestScoreOverall >= MATE_THRESHOLD ||
        bestScoreOverall <= -MATE_THRESHOLD
      ) {
        break;
      }
      // Optional Depth-2 blink (Richard time scramble only: never when in check or mate!)
      if (
        depth === 2 &&
        earlyDepth2BlinkChance > 0 &&
        !rootInCheck &&
        Math.random() < earlyDepth2BlinkChance
      ) {
        break;
      }
      // Stop cleanly if time budget is nearly exhausted before starting next depth
      if (depth >= 2 && nowMs() >= deadlineMs - 20) {
        break;
      }
      // Yield cleanly between completed depths so thinking indicator paints smoothly!
      if (depth < maxDepth) {
        await yieldToEventLoop();
      }
    } else {
      // Discard incomplete depth completely and keep previous completed depth!
      break;
    }
  }

  void completedDepth;
  if (isCancelled?.()) return null;

  // Richard clock-based time-trouble selection: pick among completed-depth root
  // moves within `candidateWindowCp`, strictly guarding against forced mates,
  // winning repetition/stalemate draws, and (when `enableBlunderGuard` is true)
  // 1-move Queen/Rook hangs or >= 450 cp losses. (0 cp = Tony / Diego / full-clock Richard.)
  if (
    candidateWindowCp > 0 &&
    lastCompletedEntries.length > 1 &&
    bestScoreOverall < MATE_THRESHOLD &&
    bestScoreOverall > -MATE_THRESHOLD
  ) {
    const bestHangsQR = enableBlunderGuard
      ? isOnePlyUndefendedQueenOrRookHang(state, bestMoveOverall, botColor)
      : false;
    const safePool = lastCompletedEntries.filter((cand) => {
      if (bestScoreOverall - cand.score > candidateWindowCp) return false;
      if (cand.score <= -MATE_THRESHOLD) return false;
      if (enableBlunderGuard && bestScoreOverall - cand.score >= 450) {
        return false;
      }
      if (
        enableBlunderGuard &&
        !bestHangsQR &&
        isOnePlyUndefendedQueenOrRookHang(state, cand.move, botColor)
      ) {
        return false;
      }
      if (
        bestScoreOverall > 100 &&
        (cand.repeatsPriorPosition || cand.move.isStalemate || cand.score === 0)
      ) {
        return false;
      }
      if (bestScoreOverall > 50 && cand.repeatsPriorPosition) {
        return false;
      }
      return true;
    });
    if (safePool.length > 1) {
      return safePool[Math.floor(Math.random() * safePool.length)].move;
    }
    if (safePool.length === 1) {
      return safePool[0].move;
    }
  }

  return bestMoveOverall;
}

/**
 * Explicit 1-ply blunder guard checking whether moving a Queen or Rook leaves
 * it hanging undefended to an enemy attacker without capturing equal/higher value.
 */
function isOnePlyUndefendedQueenOrRookHang(
  state: ChessGameState,
  move: ChessMove,
  moverColor: Color,
): boolean {
  const landedType = move.promotion ?? move.pieceType;
  if (landedType !== 'queen' && landedType !== 'rook') return false;
  const myVal = landedType === 'queen' ? 900 : 500;
  const capturedVal =
    move.isCapture && move.capturedType
      ? PIECE_VALUES[pieceTypeToCode(move.capturedType, opposite(moverColor))]
      : 0;
  if (capturedVal >= myVal) return false;

  const after = applyMove(state, move);
  const enemy = opposite(moverColor);
  const attacked = isSquareAttacked(after.board, move.toRow, move.toCol, enemy);
  if (!attacked) return false;
  const defended = isSquareAttacked(
    after.board,
    move.toRow,
    move.toCol,
    moverColor,
  );
  return !defended;
}

// ============================================================================
// CLUB REGULARS HELPERS (Diego Blunder Nudge & Richard Time Scramble / Resign)
// ============================================================================

const BLUNDER_MATE_CLAMP = 10000;
const BLUNDER_MAX_NODES = 160000;
const BLUNDER_DEADLINE_MS = 220;

/**
 * Fast 1-ply checkmate detector on an internal `SearchPosition`: returns true
 * if the side to move has any legal move delivering immediate checkmate.
 */
function hasMateInOnePos(pos: SearchPosition): boolean {
  const buf = pos.moveBufs[Math.min(pos.undoPly + 1, pos.moveBufs.length - 1)];
  const count = generateMoves(pos, buf, false);
  for (let i = 0; i < count; i++) {
    const m = buf[i];
    if (!makeMove(pos, m)) continue;
    const isMate = inCheck(pos, pos.side) && !hasAnyLegalMove(pos);
    popHistory(pos);
    unmakeMove(pos, m);
    if (isMate) return true;
  }
  return false;
}

/**
 * Fast bounded 2-ply forced mate detector on an internal `SearchPosition`:
 * returns true if the side to move has a forcing move `m` (not already
 * mate-in-1) such that every legal reply by the defender permits mate-in-1.
 */
function hasForcedMateInTwoPos(
  pos: SearchPosition,
  deadlineMs: number,
  nodesLeft: {value: number},
): boolean {
  if (nodesLeft.value <= 0 || nowMs() >= deadlineMs) return false;
  const attBuf =
    pos.moveBufs[Math.min(pos.undoPly + 1, pos.moveBufs.length - 1)];
  const attCount = generateMoves(pos, attBuf, false);

  // Copy & lightly prioritize checks/captures/promotions for fast early exit
  const candidates: Array<{m: number; prio: number}> = [];
  for (let i = 0; i < attCount; i++) {
    const m = attBuf[i];
    let prio = 0;
    if (couldGiveCheckFast(pos, m)) prio += 100;
    if ((m & FLAG_CAPTURE) !== 0) prio += 30;
    if (((m >> 12) & 7) !== PROMO_NONE) prio += 45;
    candidates.push({m, prio});
  }
  candidates.sort((a, b) => b.prio - a.prio);

  for (let i = 0; i < candidates.length; i++) {
    if (nodesLeft.value <= 0 || nowMs() >= deadlineMs) return false;
    const m = candidates[i].m;
    if (!makeMove(pos, m)) continue;

    const defInCheck = inCheck(pos, pos.side);
    const defBuf =
      pos.moveBufs[Math.min(pos.undoPly + 1, pos.moveBufs.length - 1)];
    const defCount = generateMoves(pos, defBuf, false);

    let defLegal = 0;
    let foundEscape = false;
    for (let j = 0; j < defCount; j++) {
      if (nodesLeft.value <= 0 || nowMs() >= deadlineMs) {
        foundEscape = true;
        break;
      }
      const dm = defBuf[j];
      if (!makeMove(pos, dm)) continue;
      defLegal += 1;
      nodesLeft.value -= 1;
      const matedNext = hasMateInOnePos(pos);
      popHistory(pos);
      unmakeMove(pos, dm);
      if (!matedNext) {
        foundEscape = true;
        break;
      }
    }

    popHistory(pos);
    unmakeMove(pos, m);

    if (defLegal === 0) {
      // Immediate checkmate counts; stalemate is a draw, NOT forced mate!
      if (defInCheck) return true;
      continue;
    }
    if (!foundEscape) return true;
  }

  return false;
}

function clampBlunderScore(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  if (raw >= MATE_THRESHOLD) return BLUNDER_MATE_CLAMP;
  if (raw <= -MATE_THRESHOLD) return -BLUNDER_MATE_CLAMP;
  return Math.max(-BLUNDER_MATE_CLAMP, Math.min(BLUNDER_MATE_CLAMP, raw));
}

/**
 * Fast, stateless Depth-2 alpha-beta + quiescence evaluation for **Diego's**
 * `"Blunder Nudge"` mechanic, returned strictly from `perspective`'s point of
 * view in centipawns (positive = good for `perspective`, mate clamped to ±10000).
 * Also runs a fast bounded mate-in-1 / forced mate-in-2 scan for the side to
 * move so quiet mate-in-2 blunders are caught reliably without freezing the UI.
 */
export function evaluateForBlunderNudge(
  state: ChessGameState,
  perspective: Color,
  positionCounts?: Readonly<Record<string, number>> | ReadonlyMap<string, number>,
): number {
  const legal = getLegalMovesForState(state, state.turn);
  const turnSign = state.turn === perspective ? 1 : -1;

  if (legal.length === 0) {
    // Checkmate or stalemate
    const posCheck = createSearchPosition();
    loadStateIntoPos(posCheck, state);
    if (inCheck(posCheck, posCheck.side)) {
      return turnSign * -BLUNDER_MATE_CLAMP;
    }
    return 0;
  }
  if (isInsufficientMaterial(state.board) || state.halfMoveClock >= 100) {
    return 0;
  }

  const pos = createSearchPosition();
  loadStateIntoPos(pos, state);
  seedPositionHistory(pos, state, positionCounts);

  // Instant mate-in-1 detection for side to move
  if (hasMateInOnePos(pos)) {
    return turnSign * BLUNDER_MATE_CLAMP;
  }

  // Fast bounded forced mate-in-2 scan (catches quiet mate-in-2 blunders too!)
  const startMs = nowMs();
  const nodesLeft = {value: 900};
  if (hasForcedMateInTwoPos(pos, startMs + 28, nodesLeft)) {
    return turnSign * BLUNDER_MATE_CLAMP;
  }

  let nonKingCount = 0;
  for (let sq = 0; sq < 64; sq++) {
    const p = pos.board[sq];
    if (p !== EMPTY && p !== WK && p !== BK) nonKingCount += 1;
  }
  const maxQDepth = nonKingCount <= 14 ? MAX_Q_DEPTH_EG : MAX_Q_DEPTH_MG;

  const ctx: StrongestSearchCtx = {
    deadlineMs: startMs + BLUNDER_DEADLINE_MS,
    sliceDeadlineMs: startMs + BLUNDER_DEADLINE_MS,
    nodes: 0,
    maxNodes: BLUNDER_MAX_NODES,
    enforceLimits: true,
    aborted: false,
    cancelled: false,
    maxQDepth,
    skipTt: true,
  };

  const scoreForSideToMove = negamax(pos, 2, 0, -SCORE_INF, SCORE_INF, ctx);
  const clamped = clampBlunderScore(
    ctx.aborted ? evaluatePositionFast(pos) : scoreForSideToMove,
  );
  return clamped * turnSign;
}

/**
 * Checks whether **Richard (`1950`)** is in clock-driven time trouble (`< 120s`).
 * Old ply >= 60 and piece-count triggers have been completely removed.
 */
export function isRichardTimeScramble(richardClockSec: number): boolean {
  return richardClockSec < 120;
}

/**
 * Checks whether **every legal move** available to the side to move (`state.turn`)
 * allows the opponent an unavoidable checkmate on the very next move.
 * Returns `false` if:
 * - there are 0 legal moves (already checkmate or stalemate),
 * - any legal move delivers checkmate, stalemate, insufficient material,
 *   threefold repetition, or 50-move draw,
 * - or any legal move survives without allowing opponent mate-in-1.
 */
export function isUnstoppableMateInOneForOpponent(
  state: ChessGameState,
): boolean {
  const defender = state.turn;
  const legal = getLegalMovesForState(state, defender);
  if (legal.length === 0) return false;

  const pos = createSearchPosition();

  for (let i = 0; i < legal.length; i++) {
    const m = legal[i];
    if (m.isCheckmate || m.isStalemate) return false;

    const next = applyMove(state, m);
    if (isInsufficientMaterial(next.board)) return false;
    const nextKey = computePositionKey(next);
    if ((next.positionCounts[nextKey] ?? 0) >= 3 || next.halfMoveClock >= 100) {
      return false;
    }

    loadStateIntoPos(pos, next);
    if (!hasMateInOnePos(pos)) {
      return false;
    }
  }

  return true;
}
