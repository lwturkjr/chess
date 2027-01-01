import {Coord, PieceType} from './chessLevels';

export type ChessColor = 'white' | 'black';
export type OpeningCategory =
  | 'Traditional'
  | 'Hypermodern'
  | 'Castling'
  | 'Back Rank'
  | 'Ladder Mate'
  | 'Protected Staircase'
  | 'King + Rook'
  | 'King + Queen'
  | 'Free Material'
  | 'Fork'
  | 'Pin'
  | 'Skewer'
  | 'Discovered Attack'
  | 'Capstone'
  | 'King Activity'
  | 'Rule of the Square'
  | 'K+P Win'
  | 'K+P Draw'
  | 'Passed Pawn'
  | 'Breakthrough'
  | 'Endgame'
  | 'Positional'
  | 'Complex Tactic'
  | 'Trap & Attack'
  | 'White Repertoire'
  | 'Black Repertoire'
  | 'Rook Endgame'
  | 'Rook-Pawn Draw'
  | 'Key Squares'
  | 'Pawn Freeze'
  | 'Insufficient Material'
  | 'Avoid Stalemate'
  | 'Minor vs. Pawn'
  | 'Exam';

export interface TacticalCue {
  kind:
    | 'fork'
    | 'pin'
    | 'skewer'
    | 'discovery'
    | 'defender'
    | 'attack'
    | 'overload'
    | 'swap'
    | 'shield';
  fromSq: string;
  toSq: string;
  throughSq?: string;
  highlightSqs?: string[];
  label?: string;
}

export interface PositionalCue {
  kind:
    | 'openFile'
    | 'rankHighlight'
    | 'outpost'
    | 'tension'
    | 'swapDiagonal'
    | 'connectedPair'
    | 'chainPath'
    | 'keySquares'
    | 'cornerDraw'
    | 'freezeBracket'
    | 'diagonalRay';
  /** File index 0..7 for openFile */
  fileCol?: number;
  /** Optional rank bounds (1..8) for segment file highlights (defaults to full file 1..8) */
  fromRank?: number;
  toRank?: number;
  /** Chess rank number 1..8 for rankHighlight */
  rankNum?: number;
  /** Primary square for outpost/tension/swap/connectedPair/cornerDraw/diagonalRay */
  sq?: string;
  /** Secondary square for tension/swapDiagonal/connectedPair/cornerDraw/diagonalRay */
  toSq?: string;
  /** Ordered sequence of algebraic squares for chainPath/keySquares/freezeBracket visual guides */
  pathSqs?: string[];
  /** Optional tone for chainPath ('raid' emerald/gold or 'target' warm coral) */
  tone?: 'raid' | 'target' | 'lock';
  /** Pawn defense squares pointing into outpost */
  defendedBySqs?: string[];
  /** Optional subtle pill label */
  label?: string;
}

export interface SquareOfPawnCue {
  pawnSq: string;
  direction: 'right' | 'left';
  label?: string;
}

export interface CustomPiecePlacement {
  color: ChessColor;
  type: PieceType;
  sq: string;
  hasMoved?: boolean;
}

export interface OpeningPiece {
  id: string;
  color: ChessColor;
  type: PieceType;
  row: number; // 0 = Rank 8, 7 = Rank 1
  col: number; // 0 = File a, 7 = File h
  hasMoved: boolean;
}

export interface OpeningLegalMove {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  uci: string; // e.g. 'e2e4', 'e1g1'
  san: string; // e.g. 'e4', 'Nf3', 'O-O'
  pieceType: PieceType;
  isCapture: boolean;
  capturedPieceId: string | null;
  isCastle?: 'kingside' | 'queenside';
  rookFrom?: Coord;
  rookTo?: Coord;
  isEnPassant?: boolean;
  enPassantCapturedCoord?: Coord;
  promotesTo?: PieceType;
  isCheck?: boolean;
  isCheckmate?: boolean;
  isStalemate?: boolean;
}

export interface OpeningBoardState {
  pieces: OpeningPiece[];
  turn: ChessColor;
  enPassantTarget: Coord | null;
  moveLog: Array<{color: ChessColor; san: string; uci: string}>;
}

export interface OpeningStepContext {
  stepIndex: number; // 0-based player turn index
  board: OpeningBoardState;
  playerHistoryUci: string[];
  playerSide: ChessColor;
  /** Optional active branch/node ID for variable-length branching lessons */
  branchId?: string;
}

export interface OpeningMoveEvaluation {
  accepted: boolean;
  praise?: string;
  replyPraise?: string;
  coachTip?: string;
  replyUci?: string;
  /** Optional next branch/node ID when transitioning in a branching lesson */
  nextBranchId?: string;
  /** Optional explicit completion flag for variable-length branching lessons */
  isComplete?: boolean;
  /** If true, play replyUci first and complete the lesson right after the reply lands (e.g. Stalemate Draw) */
  completeAfterReply?: boolean;
}

export interface OpeningHintRecommendation {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  uci: string;
  san: string;
  message: string;
  /** When true, highlight ONLY the origin square/piece (no destination highlight or arrow). */
  originOnly?: boolean;
}

export interface OpeningVariationOption {
  id: string;
  label: string;
  shortLabel?: string;
  subtitle?: string;
  totalSteps: number;
}

export interface OpeningLessonSpec {
  id: string;
  code: string;
  title: string;
  category: OpeningCategory;
  playerSide: ChessColor;
  motto: string;
  objective: string;
  totalSteps: number;
  /** Optional selectable variations (e.g., Scholar's Mate move orders & Fried Liver lines) */
  variations?: OpeningVariationOption[];
  /** Optional initial branch/node ID for branching lessons */
  initialBranchId?: string;
  /** Optional dynamic total step count for variable-length branching lessons */
  getTotalSteps?: (ctx: OpeningStepContext) => number;
  checklist: string[];
  /** Optional dynamic checklist for variable-length branching lessons */
  getChecklist?: (ctx: OpeningStepContext) => string[];
  /** Optional mapper from stepIndex (and optional ctx) to active milestone index in checklist */
  getChecklistIndex?: (stepIndex: number, ctx?: OpeningStepContext) => number;
  /** Optional per-step coaching prompts (indexed by stepIndex) shown in the lesson guide */
  stepPrompts?: string[];
  /** Optional dynamic coaching prompt builder for branching steps */
  getStepPrompt?: (ctx: OpeningStepContext) => string | null;
  /** Optional explicit starting board placement (used for focused tactical/castling setups) */
  initialPosition?: {
    turn: ChessColor;
    pieces: CustomPiecePlacement[];
  };
  /** Moves played automatically before player's first turn (UCI format) */
  initialMoves: string[];
  /** Optional SAN suffix annotations on initialMoves by index (e.g. {3: '?!'} -> "Qg5?!") */
  initialMoveAnnotations?: Record<number, string>;
  /** Smoothly animate the final initial setup move on stage load/reset */
  animateLastInitialMove?: boolean;
  /** Visual cues rendered subtly on the 8x8 board */
  showCenterZone?: boolean;
  showFianchettoDiagonals?: boolean;
  castlingCorridor?: 'kingside' | 'queenside';
  /** Chapter 8 Checkmate Pattern lesson flags & subtle tactical guides */
  isCheckmateLesson?: boolean;
  showProtectedStaircaseLink?: boolean;
  showKingBox?: boolean;
  showKnightDistanceCue?: boolean;
  /** Optional minimum stepIndex before Knight-distance dotted guide activates */
  knightCueMinStep?: number;
  /** Chapter 9 Basic Tactics lesson flags & subtle tactical visual cues */
  isTacticsLesson?: boolean;
  getTacticalCues?: (ctx: OpeningStepContext) => TacticalCue[];
  /** Chapter 10 Practical Endgames flags & visual cues */
  isEndgameLesson?: boolean;
  showOppositionCue?: boolean;
  winByStalemateDraw?: boolean;
  /** Optional explicit draw outcome for theoretical defensive draws (e.g. Philidor AE-3) */
  winByDraw?: boolean;
  drawBadgeText?: string;
  getSquareOfPawn?: (ctx: OpeningStepContext) => SquareOfPawnCue | null;
  /** Chapter 11 Middlegame Strategy & Complex Tactics flags & visual cues */
  isMiddlegameLesson?: boolean;
  getPositionalCues?: (ctx: OpeningStepContext) => PositionalCue[];
  /** Chapter 12 Opening Repertoire flags */
  isRepertoireLesson?: boolean;
  repertoireWing?: 1 | 2 | 3;
  coreIdea?: string;
  /** Optional dynamic Core Idea text per variation */
  getCoreIdea?: (ctx: OpeningStepContext) => string;
  /** Enable uncompleted-first + uniform random-once-mastered rotation on entry/replay */
  smartVariationRotation?: boolean;
  /** Untagged Club Readiness exam mode: hides thematic tags, hints & visual cues while solving */
  isExamLesson?: boolean;
  /** Exact post-solve concept reveal shown inside the completion modal */
  revealTag?: string;
  evaluateMove: (
    ctx: OpeningStepContext,
    move: OpeningLegalMove,
  ) => OpeningMoveEvaluation;
  getHint: (
    ctx: OpeningStepContext,
    legalMoves: OpeningLegalMove[],
  ) => OpeningHintRecommendation | null;
}

// ============================================================================
// COORDINATE HELPERS (row 0 = rank 8, row 7 = rank 1; col 0 = 'a', col 7 = 'h')
// ============================================================================

export function sqToCoord(sq: string): Coord {
  const file = sq.charCodeAt(0) - 97;
  const rank = parseInt(sq[1], 10);
  return {row: 8 - rank, col: file};
}

export function coordToSq(row: number, col: number): string {
  const file = String.fromCharCode(97 + col);
  const rank = 8 - row;
  return `${file}${rank}`;
}

export function uciFromCoords(
  fromRow: number,
  fromCol: number,
  toRow: number,
  toCol: number,
): string {
  return `${coordToSq(fromRow, fromCol)}${coordToSq(toRow, toCol)}`;
}

export function boardToView(
  row: number,
  col: number,
  flipped: boolean,
): {vRow: number; vCol: number} {
  return flipped ? {vRow: 7 - row, vCol: 7 - col} : {vRow: row, vCol: col};
}

export function viewToBoard(
  vRow: number,
  vCol: number,
  flipped: boolean,
): Coord {
  return flipped ? {row: 7 - vRow, col: 7 - vCol} : {row: vRow, col: vCol};
}

export function oppositeColor(color: ChessColor): ChessColor {
  return color === 'white' ? 'black' : 'white';
}

// ============================================================================
// STANDARD 8x8 INITIAL SETUP & CLONING
// ============================================================================

const BACK_RANK: PieceType[] = [
  'rook',
  'knight',
  'bishop',
  'queen',
  'king',
  'bishop',
  'knight',
  'rook',
];

export function createStandardChessBoard(): OpeningBoardState {
  const pieces: OpeningPiece[] = [];
  let seq = 1;
  // Black back rank (row 0 = rank 8) & pawns (row 1 = rank 7)
  for (let col = 0; col < 8; col++) {
    pieces.push({
      id: `b_${BACK_RANK[col]}_${seq++}`,
      color: 'black',
      type: BACK_RANK[col],
      row: 0,
      col,
      hasMoved: false,
    });
    pieces.push({
      id: `b_pawn_${seq++}`,
      color: 'black',
      type: 'pawn',
      row: 1,
      col,
      hasMoved: false,
    });
  }
  // White pawns (row 6 = rank 2) & back rank (row 7 = rank 1)
  for (let col = 0; col < 8; col++) {
    pieces.push({
      id: `w_pawn_${seq++}`,
      color: 'white',
      type: 'pawn',
      row: 6,
      col,
      hasMoved: false,
    });
    pieces.push({
      id: `w_${BACK_RANK[col]}_${seq++}`,
      color: 'white',
      type: BACK_RANK[col],
      row: 7,
      col,
      hasMoved: false,
    });
  }
  return {
    pieces,
    turn: 'white',
    enPassantTarget: null,
    moveLog: [],
  };
}

export function cloneOpeningBoard(board: OpeningBoardState): OpeningBoardState {
  return {
    pieces: board.pieces.map((p) => ({...p})),
    turn: board.turn,
    enPassantTarget: board.enPassantTarget ? {...board.enPassantTarget} : null,
    moveLog: board.moveLog.map((m) => ({...m})),
  };
}

function inBounds8(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

export function pieceAt(
  pieces: OpeningPiece[],
  row: number,
  col: number,
): OpeningPiece | undefined {
  return pieces.find((p) => p.row === row && p.col === col);
}

// ============================================================================
// FULL LEGAL CHESS MOVE GENERATOR (CHECK PREVENTION + CASTLING)
// ============================================================================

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

export function isSquareAttackedBy(
  pieces: OpeningPiece[],
  row: number,
  col: number,
  attackerColor: ChessColor,
): boolean {
  // Pawn attacks
  const pawnSourceRow = attackerColor === 'white' ? row + 1 : row - 1;
  if (inBounds8(pawnSourceRow, col - 1)) {
    const p = pieceAt(pieces, pawnSourceRow, col - 1);
    if (p && p.color === attackerColor && p.type === 'pawn') return true;
  }
  if (inBounds8(pawnSourceRow, col + 1)) {
    const p = pieceAt(pieces, pawnSourceRow, col + 1);
    if (p && p.color === attackerColor && p.type === 'pawn') return true;
  }

  // Knight attacks
  for (const [dr, dc] of KNIGHT_DELTAS) {
    const r = row + dr;
    const c = col + dc;
    if (!inBounds8(r, c)) continue;
    const p = pieceAt(pieces, r, c);
    if (p && p.color === attackerColor && p.type === 'knight') return true;
  }

  // King attacks
  for (const [dr, dc] of KING_DELTAS) {
    const r = row + dr;
    const c = col + dc;
    if (!inBounds8(r, c)) continue;
    const p = pieceAt(pieces, r, c);
    if (p && p.color === attackerColor && p.type === 'king') return true;
  }

  // Sliding attacks (Rook / Queen)
  for (const [dr, dc] of ROOK_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds8(r, c)) {
      const p = pieceAt(pieces, r, c);
      if (p) {
        if (
          p.color === attackerColor &&
          (p.type === 'rook' || p.type === 'queen')
        ) {
          return true;
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Sliding attacks (Bishop / Queen)
  for (const [dr, dc] of BISHOP_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds8(r, c)) {
      const p = pieceAt(pieces, r, c);
      if (p) {
        if (
          p.color === attackerColor &&
          (p.type === 'bishop' || p.type === 'queen')
        ) {
          return true;
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  return false;
}

export function isKingInCheck(
  pieces: OpeningPiece[],
  color: ChessColor,
): boolean {
  const king = pieces.find((p) => p.color === color && p.type === 'king');
  if (!king) return false;
  return isSquareAttackedBy(pieces, king.row, king.col, oppositeColor(color));
}

interface RawMove {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  pieceType: PieceType;
  isCapture: boolean;
  capturedPieceId: string | null;
  isCastle?: 'kingside' | 'queenside';
  rookFrom?: Coord;
  rookTo?: Coord;
  isEnPassant?: boolean;
  enPassantCapturedCoord?: Coord;
  promotesTo?: PieceType;
}

function simulateMovePieces(
  pieces: OpeningPiece[],
  move: RawMove,
): OpeningPiece[] {
  const next: OpeningPiece[] = [];
  for (const p of pieces) {
    if (move.capturedPieceId && p.id === move.capturedPieceId) continue;
    if (p.row === move.fromRow && p.col === move.fromCol) {
      next.push({
        ...p,
        row: move.toRow,
        col: move.toCol,
        type: move.promotesTo ?? p.type,
        hasMoved: true,
      });
    } else if (
      move.isCastle &&
      move.rookFrom &&
      move.rookTo &&
      p.row === move.rookFrom.row &&
      p.col === move.rookFrom.col
    ) {
      next.push({
        ...p,
        row: move.rookTo.row,
        col: move.rookTo.col,
        hasMoved: true,
      });
    } else {
      next.push(p);
    }
  }
  return next;
}

/**
 * Fast non-recursive check for whether `side` has at least one legal chess move
 * from the given piece array. Used to distinguish check (+), checkmate (#), and stalemate.
 */
export function hasAnyLegalMove(
  pieces: OpeningPiece[],
  side: ChessColor,
  enPassantTarget: Coord | null = null,
): boolean {
  const enemy = oppositeColor(side);

  for (const p of pieces) {
    if (p.color !== side) continue;

    if (p.type === 'pawn') {
      const dir = side === 'white' ? -1 : 1;
      const startRow = side === 'white' ? 6 : 1;
      const promoRow = side === 'white' ? 0 : 7;

      const r1 = p.row + dir;
      if (inBounds8(r1, p.col) && !pieceAt(pieces, r1, p.col)) {
        const next1 = simulateMovePieces(pieces, {
          fromRow: p.row,
          fromCol: p.col,
          toRow: r1,
          toCol: p.col,
          pieceType: 'pawn',
          isCapture: false,
          capturedPieceId: null,
          promotesTo: r1 === promoRow ? 'queen' : undefined,
        });
        if (!isKingInCheck(next1, side)) return true;

        const r2 = p.row + dir * 2;
        if (p.row === startRow && inBounds8(r2, p.col) && !pieceAt(pieces, r2, p.col)) {
          const next2 = simulateMovePieces(pieces, {
            fromRow: p.row,
            fromCol: p.col,
            toRow: r2,
            toCol: p.col,
            pieceType: 'pawn',
            isCapture: false,
            capturedPieceId: null,
          });
          if (!isKingInCheck(next2, side)) return true;
        }
      }

      for (const dc of [-1, 1]) {
        const cr = p.row + dir;
        const cc = p.col + dc;
        if (!inBounds8(cr, cc)) continue;
        const target = pieceAt(pieces, cr, cc);
        if (target && target.color === enemy) {
          const nextC = simulateMovePieces(pieces, {
            fromRow: p.row,
            fromCol: p.col,
            toRow: cr,
            toCol: cc,
            pieceType: 'pawn',
            isCapture: true,
            capturedPieceId: target.id,
            promotesTo: cr === promoRow ? 'queen' : undefined,
          });
          if (!isKingInCheck(nextC, side)) return true;
        } else if (
          enPassantTarget &&
          enPassantTarget.row === cr &&
          enPassantTarget.col === cc
        ) {
          const epVictim = pieceAt(pieces, p.row, cc);
          if (epVictim && epVictim.color === enemy && epVictim.type === 'pawn') {
            const nextEp = simulateMovePieces(pieces, {
              fromRow: p.row,
              fromCol: p.col,
              toRow: cr,
              toCol: cc,
              pieceType: 'pawn',
              isCapture: true,
              capturedPieceId: epVictim.id,
              isEnPassant: true,
              enPassantCapturedCoord: {row: p.row, col: cc},
            });
            if (!isKingInCheck(nextEp, side)) return true;
          }
        }
      }
    } else if (p.type === 'knight') {
      for (const [dr, dc] of KNIGHT_DELTAS) {
        const r = p.row + dr;
        const c = p.col + dc;
        if (!inBounds8(r, c)) continue;
        const target = pieceAt(pieces, r, c);
        if (target && target.color === side) continue;
        const nextN = simulateMovePieces(pieces, {
          fromRow: p.row,
          fromCol: p.col,
          toRow: r,
          toCol: c,
          pieceType: 'knight',
          isCapture: Boolean(target),
          capturedPieceId: target?.id ?? null,
        });
        if (!isKingInCheck(nextN, side)) return true;
      }
    } else if (p.type === 'king') {
      for (const [dr, dc] of KING_DELTAS) {
        const r = p.row + dr;
        const c = p.col + dc;
        if (!inBounds8(r, c)) continue;
        const target = pieceAt(pieces, r, c);
        if (target && target.color === side) continue;
        const nextK = simulateMovePieces(pieces, {
          fromRow: p.row,
          fromCol: p.col,
          toRow: r,
          toCol: c,
          pieceType: 'king',
          isCapture: Boolean(target),
          capturedPieceId: target?.id ?? null,
        });
        if (!isKingInCheck(nextK, side)) return true;
      }
    } else {
      const dirs =
        p.type === 'bishop'
          ? BISHOP_DIRS
          : p.type === 'rook'
            ? ROOK_DIRS
            : QUEEN_DIRS;
      for (const [dr, dc] of dirs) {
        let r = p.row + dr;
        let c = p.col + dc;
        while (inBounds8(r, c)) {
          const target = pieceAt(pieces, r, c);
          if (target) {
            if (target.color === enemy) {
              const nextS = simulateMovePieces(pieces, {
                fromRow: p.row,
                fromCol: p.col,
                toRow: r,
                toCol: c,
                pieceType: p.type,
                isCapture: true,
                capturedPieceId: target.id,
              });
              if (!isKingInCheck(nextS, side)) return true;
            }
            break;
          }
          const nextS = simulateMovePieces(pieces, {
            fromRow: p.row,
            fromCol: p.col,
            toRow: r,
            toCol: c,
            pieceType: p.type,
            isCapture: false,
            capturedPieceId: null,
          });
          if (!isKingInCheck(nextS, side)) return true;
          r += dr;
          c += dc;
        }
      }
    }
  }

  return false;
}

export function isCheckmatePosition(board: OpeningBoardState): boolean {
  return (
    isKingInCheck(board.pieces, board.turn) &&
    !hasAnyLegalMove(board.pieces, board.turn, board.enPassantTarget)
  );
}

export function isStalematePosition(board: OpeningBoardState): boolean {
  return (
    !isKingInCheck(board.pieces, board.turn) &&
    !hasAnyLegalMove(board.pieces, board.turn, board.enPassantTarget)
  );
}

/** Returns true when remaining material cannot force checkmate (K vs K, K+B vs K, or K+N vs K). */
export function isInsufficientMaterialDraw(board: OpeningBoardState): boolean {
  if (board.pieces.length === 2) {
    return board.pieces.every((p) => p.type === 'king');
  }
  if (board.pieces.length === 3) {
    const kings = board.pieces.filter((p) => p.type === 'king');
    const minor = board.pieces.filter(
      (p) => p.type === 'bishop' || p.type === 'knight',
    );
    return kings.length === 2 && minor.length === 1;
  }
  return false;
}

function pieceLetter(type: PieceType): string {
  switch (type) {
    case 'king':
      return 'K';
    case 'queen':
      return 'Q';
    case 'rook':
      return 'R';
    case 'bishop':
      return 'B';
    case 'knight':
      return 'N';
    case 'pawn':
      return '';
  }
}

export function getOpeningLegalMoves(
  board: OpeningBoardState,
  side: ChessColor = board.turn,
): OpeningLegalMove[] {
  const pseudo: RawMove[] = [];
  const enemy = oppositeColor(side);
  const {pieces, enPassantTarget} = board;

  for (const p of pieces) {
    if (p.color !== side) continue;

    if (p.type === 'pawn') {
      const dir = side === 'white' ? -1 : 1;
      const startRow = side === 'white' ? 6 : 1;
      const promoRow = side === 'white' ? 0 : 7;

      const r1 = p.row + dir;
      if (inBounds8(r1, p.col) && !pieceAt(pieces, r1, p.col)) {
        pseudo.push({
          fromRow: p.row,
          fromCol: p.col,
          toRow: r1,
          toCol: p.col,
          pieceType: 'pawn',
          isCapture: false,
          capturedPieceId: null,
          promotesTo: r1 === promoRow ? 'queen' : undefined,
        });
        const r2 = p.row + dir * 2;
        if (p.row === startRow && inBounds8(r2, p.col) && !pieceAt(pieces, r2, p.col)) {
          pseudo.push({
            fromRow: p.row,
            fromCol: p.col,
            toRow: r2,
            toCol: p.col,
            pieceType: 'pawn',
            isCapture: false,
            capturedPieceId: null,
          });
        }
      }

      for (const dc of [-1, 1]) {
        const cr = p.row + dir;
        const cc = p.col + dc;
        if (!inBounds8(cr, cc)) continue;
        const target = pieceAt(pieces, cr, cc);
        if (target && target.color === enemy) {
          pseudo.push({
            fromRow: p.row,
            fromCol: p.col,
            toRow: cr,
            toCol: cc,
            pieceType: 'pawn',
            isCapture: true,
            capturedPieceId: target.id,
            promotesTo: cr === promoRow ? 'queen' : undefined,
          });
        } else if (
          enPassantTarget &&
          enPassantTarget.row === cr &&
          enPassantTarget.col === cc
        ) {
          const epVictim = pieceAt(pieces, p.row, cc);
          if (epVictim && epVictim.color === enemy && epVictim.type === 'pawn') {
            pseudo.push({
              fromRow: p.row,
              fromCol: p.col,
              toRow: cr,
              toCol: cc,
              pieceType: 'pawn',
              isCapture: true,
              capturedPieceId: epVictim.id,
              isEnPassant: true,
              enPassantCapturedCoord: {row: p.row, col: cc},
            });
          }
        }
      }
    } else if (p.type === 'knight') {
      for (const [dr, dc] of KNIGHT_DELTAS) {
        const r = p.row + dr;
        const c = p.col + dc;
        if (!inBounds8(r, c)) continue;
        const target = pieceAt(pieces, r, c);
        if (target && target.color === side) continue;
        pseudo.push({
          fromRow: p.row,
          fromCol: p.col,
          toRow: r,
          toCol: c,
          pieceType: 'knight',
          isCapture: Boolean(target),
          capturedPieceId: target?.id ?? null,
        });
      }
    } else if (p.type === 'king') {
      for (const [dr, dc] of KING_DELTAS) {
        const r = p.row + dr;
        const c = p.col + dc;
        if (!inBounds8(r, c)) continue;
        const target = pieceAt(pieces, r, c);
        if (target && target.color === side) continue;
        pseudo.push({
          fromRow: p.row,
          fromCol: p.col,
          toRow: r,
          toCol: c,
          pieceType: 'king',
          isCapture: Boolean(target),
          capturedPieceId: target?.id ?? null,
        });
      }

      // Legal Kingside (O-O) & Queenside (O-O-O) Castling
      const homeRow = side === 'white' ? 7 : 0;
      if (
        !p.hasMoved &&
        p.row === homeRow &&
        p.col === 4 &&
        !isSquareAttackedBy(pieces, homeRow, 4, enemy)
      ) {
        // Kingside (e -> g, rook h -> f)
        const ksRook = pieceAt(pieces, homeRow, 7);
        if (
          ksRook &&
          ksRook.color === side &&
          ksRook.type === 'rook' &&
          !ksRook.hasMoved &&
          !pieceAt(pieces, homeRow, 5) &&
          !pieceAt(pieces, homeRow, 6) &&
          !isSquareAttackedBy(pieces, homeRow, 5, enemy) &&
          !isSquareAttackedBy(pieces, homeRow, 6, enemy)
        ) {
          pseudo.push({
            fromRow: homeRow,
            fromCol: 4,
            toRow: homeRow,
            toCol: 6,
            pieceType: 'king',
            isCapture: false,
            capturedPieceId: null,
            isCastle: 'kingside',
            rookFrom: {row: homeRow, col: 7},
            rookTo: {row: homeRow, col: 5},
          });
        }

        // Queenside (e -> c, rook a -> d)
        const qsRook = pieceAt(pieces, homeRow, 0);
        if (
          qsRook &&
          qsRook.color === side &&
          qsRook.type === 'rook' &&
          !qsRook.hasMoved &&
          !pieceAt(pieces, homeRow, 1) &&
          !pieceAt(pieces, homeRow, 2) &&
          !pieceAt(pieces, homeRow, 3) &&
          !isSquareAttackedBy(pieces, homeRow, 3, enemy) &&
          !isSquareAttackedBy(pieces, homeRow, 2, enemy)
        ) {
          pseudo.push({
            fromRow: homeRow,
            fromCol: 4,
            toRow: homeRow,
            toCol: 2,
            pieceType: 'king',
            isCapture: false,
            capturedPieceId: null,
            isCastle: 'queenside',
            rookFrom: {row: homeRow, col: 0},
            rookTo: {row: homeRow, col: 3},
          });
        }
      }
    } else {
      const dirs =
        p.type === 'bishop'
          ? BISHOP_DIRS
          : p.type === 'rook'
            ? ROOK_DIRS
            : QUEEN_DIRS;
      for (const [dr, dc] of dirs) {
        let r = p.row + dr;
        let c = p.col + dc;
        while (inBounds8(r, c)) {
          const target = pieceAt(pieces, r, c);
          if (target) {
            if (target.color === enemy) {
              pseudo.push({
                fromRow: p.row,
                fromCol: p.col,
                toRow: r,
                toCol: c,
                pieceType: p.type,
                isCapture: true,
                capturedPieceId: target.id,
              });
            }
            break;
          }
          pseudo.push({
            fromRow: p.row,
            fromCol: p.col,
            toRow: r,
            toCol: c,
            pieceType: p.type,
            isCapture: false,
            capturedPieceId: null,
          });
          r += dr;
          c += dc;
        }
      }
    }
  }

  // Filter moves that leave own King in check
  const legalRaw: RawMove[] = [];
  for (const m of pseudo) {
    const nextPieces = simulateMovePieces(pieces, m);
    if (!isKingInCheck(nextPieces, side)) {
      legalRaw.push(m);
    }
  }

  // Format clean algebraic notation (SAN) with disambiguation & check suffix
  return legalRaw.map((m) => {
    const uci = uciFromCoords(m.fromRow, m.fromCol, m.toRow, m.toCol);
    let san: string;
    if (m.isCastle === 'kingside') {
      san = 'O-O';
    } else if (m.isCastle === 'queenside') {
      san = 'O-O-O';
    } else {
      const dest = coordToSq(m.toRow, m.toCol);
      if (m.pieceType === 'pawn') {
        san = m.isCapture
          ? `${String.fromCharCode(97 + m.fromCol)}x${dest}`
          : dest;
      } else {
        const siblings = legalRaw.filter(
          (o) =>
            o !== m &&
            o.pieceType === m.pieceType &&
            o.toRow === m.toRow &&
            o.toCol === m.toCol,
        );
        let disambig = '';
        if (siblings.length > 0) {
          const sameFile = siblings.some((o) => o.fromCol === m.fromCol);
          const sameRank = siblings.some((o) => o.fromRow === m.fromRow);
          if (!sameFile) {
            disambig = String.fromCharCode(97 + m.fromCol);
          } else if (!sameRank) {
            disambig = String(8 - m.fromRow);
          } else {
            disambig = coordToSq(m.fromRow, m.fromCol);
          }
        }
        san = `${pieceLetter(m.pieceType)}${disambig}${m.isCapture ? 'x' : ''}${dest}`;
      }
      if (m.promotesTo) {
        san += `=${pieceLetter(m.promotesTo)}`;
      }
    }
    const nextPieces = simulateMovePieces(pieces, m);
    const nextEp: Coord | null =
      m.pieceType === 'pawn' && Math.abs(m.toRow - m.fromRow) === 2
        ? {row: (m.fromRow + m.toRow) / 2, col: m.fromCol}
        : null;
    const inCheck = isKingInCheck(nextPieces, enemy);
    const enemyHasMoves = hasAnyLegalMove(nextPieces, enemy, nextEp);
    const isCheckmate = inCheck && !enemyHasMoves;
    const isStalemate = !inCheck && !enemyHasMoves;
    if (isCheckmate) {
      san += '#';
    } else if (inCheck) {
      san += '+';
    }
    return {
      ...m,
      uci,
      san,
      isCheck: inCheck,
      isCheckmate,
      isStalemate,
    };
  });
}

export function applyOpeningMove(
  board: OpeningBoardState,
  move: OpeningLegalMove,
): OpeningBoardState {
  const movingColor = board.turn;
  const nextPieces = simulateMovePieces(board.pieces, move);
  let nextEp: Coord | null = null;
  if (move.pieceType === 'pawn' && Math.abs(move.toRow - move.fromRow) === 2) {
    nextEp = {
      row: (move.fromRow + move.toRow) / 2,
      col: move.fromCol,
    };
  }
  return {
    pieces: nextPieces,
    turn: oppositeColor(movingColor),
    enPassantTarget: nextEp,
    moveLog: [
      ...board.moveLog,
      {color: movingColor, san: move.san, uci: move.uci},
    ],
  };
}

export function findLegalMoveByUci(
  board: OpeningBoardState,
  uci: string,
): OpeningLegalMove | undefined {
  const moves = getOpeningLegalMoves(board, board.turn);
  return moves.find((m) => m.uci === uci);
}

export function createCustomChessBoard(
  turn: ChessColor,
  placements: CustomPiecePlacement[],
): OpeningBoardState {
  const pieces: OpeningPiece[] = [];
  let seq = 1;
  for (const spec of placements) {
    const coord = sqToCoord(spec.sq);
    pieces.push({
      id: `${spec.color[0]}_${spec.type}_${seq++}`,
      color: spec.color,
      type: spec.type,
      row: coord.row,
      col: coord.col,
      hasMoved: Boolean(spec.hasMoved),
    });
  }
  return {
    pieces,
    turn,
    enPassantTarget: null,
    moveLog: [],
  };
}

export function createLessonInitialBoard(
  lesson: OpeningLessonSpec,
): OpeningBoardState {
  let state = lesson.initialPosition
    ? createCustomChessBoard(
        lesson.initialPosition.turn,
        lesson.initialPosition.pieces,
      )
    : createStandardChessBoard();
  for (let i = 0; i < lesson.initialMoves.length; i++) {
    const uci = lesson.initialMoves[i];
    const found = findLegalMoveByUci(state, uci);
    if (found) {
      state = applyOpeningMove(state, found);
      const annot = lesson.initialMoveAnnotations?.[i];
      if (annot && state.moveLog.length > 0) {
        const last = state.moveLog[state.moveLog.length - 1];
        last.san = `${last.san}${annot}`;
      }
    }
  }
  return state;
}

/** Formats moveLog into crisp chess notation like "1. e4 e5 · 2. Nc3 Qg5?!" or "1... Kd7 · 2. e5 Ke7" */
export function formatOpeningMoveLog(
  moveLog: Array<{color: ChessColor; san: string}>,
): string {
  if (moveLog.length === 0) return 'Starting position';
  const parts: string[] = [];
  let moveNum = 1;
  let idx = 0;
  if (moveLog[0].color === 'black') {
    parts.push(`1... ${moveLog[0].san}`);
    idx = 1;
    moveNum = 2;
  }
  for (; idx < moveLog.length; idx += 2) {
    const w = moveLog[idx];
    const b = moveLog[idx + 1];
    if (w && b) {
      parts.push(`${moveNum}. ${w.san} ${b.san}`);
    } else if (w) {
      parts.push(`${moveNum}. ${w.san}`);
    }
    moveNum += 1;
  }
  return parts.join(' · ');
}

function pickHintFromPriority(
  legalMoves: OpeningLegalMove[],
  priorityUcis: string[],
  message: string,
): OpeningHintRecommendation | null {
  for (const uci of priorityUcis) {
    const found = legalMoves.find((m) => m.uci === uci);
    if (found) {
      return {
        fromRow: found.fromRow,
        fromCol: found.fromCol,
        toRow: found.toRow,
        toCol: found.toCol,
        uci: found.uci,
        san: found.san,
        message,
      };
    }
  }
  return null;
}

function isRimKnightMove(move: OpeningLegalMove): boolean {
  return move.pieceType === 'knight' && (move.toCol === 0 || move.toCol === 7);
}

export function getLessonTotalSteps(
  lesson: OpeningLessonSpec,
  ctx?: OpeningStepContext,
): number {
  if (ctx && lesson.getTotalSteps) {
    return lesson.getTotalSteps(ctx);
  }
  return lesson.totalSteps;
}

function findWhiteRook(board: OpeningBoardState): OpeningPiece | undefined {
  return board.pieces.find((p) => p.color === 'white' && p.type === 'rook');
}

function fileLetter(col: number): string {
  return String.fromCharCode(97 + col);
}

function formatWaitingRank7Options(currentFile: string): string {
  const safeFiles = ['e', 'f', 'g', 'h'].filter((f) => f !== currentFile);
  return `${safeFiles[0]}7, ${safeFiles[1]}7, or ${safeFiles[2]}7`;
}

// ----------------------------------------------------------------------------
// Stage 8-4 (King + Rook) Shared 6th-Rank Junction & Tail Helpers
// ----------------------------------------------------------------------------

function promptKd6Tail84(offset: number, rf: string): string {
  switch (offset) {
    case 0:
      return rf === 'f'
        ? 'Black’s King on e8 attacks Rf7! Swing your Rook safely to the far queenside (Rf7→a7).'
        : `Black heads toward your Rook (Ke8)! Swing R${rf}7 safely to the far queenside (R${rf}7→a7).`;
    case 1:
      return 'Black retreated to f8. Walk your King across rank 6 (Kd6→e6) to herd Black toward the corner.';
    case 2:
      return 'Black stepped to g8. Keep marching along rank 6 with Ke6→f6!';
    case 3:
      return 'Black is in the corner (Kh8). Step Kf6→g6 to seal h7 and force Black back onto g8!';
    default:
      return 'Black is forced back to g8 in Opposition with Kg6! Slide Ra7→a8# for Checkmate!';
  }
}

function evalKd6Tail84(
  offset: number,
  moveNum: number,
  rf: string,
  move: OpeningLegalMove,
): OpeningMoveEvaluation {
  switch (offset) {
    case 0: {
      const expectedSwingUci = `${rf}7a7`;
      if (move.uci === expectedSwingUci) {
        return {
          accepted: true,
          praise: `${moveNum}. Ra7! Swinging your Rook safely to the far queenside while keeping rank 7 sealed!`,
          replyUci: 'e8f8',
          replyPraise:
            'Black retreats to f8. Walk your King across rank 6 (Kd6→e6) to herd Black toward the corner!',
        };
      }
      if (move.pieceType === 'king') {
        return {
          accepted: false,
          coachTip: `Black’s King on e8 is closing in on R${rf}7! Swing your Rook safely to the far queenside (R${rf}7→a7) while keeping rank 7 sealed.`,
        };
      }
      return {
        accepted: false,
        coachTip: `Swing your Rook safely to the far queenside (R${rf}7→a7) while keeping rank 7 sealed!`,
      };
    }

    case 1:
      if (move.uci === 'd6e6') {
        return {
          accepted: true,
          praise: `${moveNum}. Ke6! Walking your King across rank 6 to herd Black toward the corner.`,
          replyUci: 'f8g8',
          replyPraise:
            'Black retreats to g8. Keep marching along rank 6 with Ke6→f6!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Keep Ra7 sealing rank 7 and walk your King across rank 6 with Kd6→e6!',
      };

    case 2:
      if (move.uci === 'e6f6') {
        return {
          accepted: true,
          praise: `${moveNum}. Kf6! Keeping up the march along rank 6!`,
          replyUci: 'g8h8',
          replyPraise:
            'Black is backed into the h8 corner! Step Kf6→g6 to seal h7 and force Black back onto g8.',
        };
      }
      if (move.uci === 'a7a8') {
        return {
          accepted: false,
          coachTip:
            'Not mate yet—Black escapes to h7! Keep marching along rank 6 with Ke6→f6 first.',
        };
      }
      return {
        accepted: false,
        coachTip: 'Keep marching along rank 6 with Ke6→f6!',
      };

    case 3:
      if (move.uci === 'f6g6') {
        return {
          accepted: true,
          praise: `${moveNum}. Kg6! Sealing h7 and forcing Black’s King back onto g8!`,
          replyUci: 'h8g8',
          replyPraise:
            'Black is forced onto g8 in direct Opposition with Kg6! Slide Ra7→a8# for Checkmate!',
        };
      }
      if (move.uci === 'a7a8') {
        return {
          accepted: false,
          coachTip:
            "Not mate yet—Black's King still slips out if you don't seal h7 first! Step to Kg6.",
        };
      }
      return {
        accepted: false,
        coachTip:
          'Seal h7 and force Black back onto g8! Step your King to g6 (Kf6→g6).',
      };

    default:
      if (move.uci === 'a7a8' || move.isCheckmate) {
        return {
          accepted: true,
          isComplete: true,
          praise: `${moveNum}. Ra8# — Checkmate! Kg6 seals f7, g7, and h7 while Ra8 delivers back-rank mate!`,
        };
      }
      return {
        accepted: false,
        coachTip:
          'Kg6 seals f7, g7, and h7! Deliver Back-Rank Checkmate with Ra7→a8#!',
      };
  }
}

function hintKd6Tail84(
  offset: number,
  moveNum: number,
  rf: string,
  legalMoves: OpeningLegalMove[],
): OpeningHintRecommendation | null {
  switch (offset) {
    case 0:
      return pickHintFromPriority(
        legalMoves,
        [`${rf}7a7`],
        `Hint: Play ${moveNum}. Ra7 (R${rf}7→a7) to swing your Rook safely to the far queenside!`,
      );
    case 1:
      return pickHintFromPriority(
        legalMoves,
        ['d6e6'],
        `Hint: Play ${moveNum}. Ke6 (Kd6→e6) to walk across rank 6!`,
      );
    case 2:
      return pickHintFromPriority(
        legalMoves,
        ['e6f6'],
        `Hint: Play ${moveNum}. Kf6 (Ke6→f6) to keep marching along rank 6!`,
      );
    case 3:
      return pickHintFromPriority(
        legalMoves,
        ['f6g6'],
        `Hint: Play ${moveNum}. Kg6 (Kf6→g6) to seal h7 and force Black back to g8!`,
      );
    default:
      return pickHintFromPriority(
        legalMoves,
        ['a7a8'],
        `Hint: Play ${moveNum}. Ra8# (Ra7→a8#) for Back-Rank Checkmate!`,
      );
  }
}

// Shared Kingside Pursuit Tail (entered with White Kc6, R[f/g/h]7 vs Black Ke8):
// Ra7 Kf8 -> Kd6 Kg8 -> Ke6 Kf8 -> Kf6 Kg8 -> R[b/c/d]7 Kf8 -> R[b/c/d]8#
function promptKingsidePursuitTail84(offset: number, rf: string): string {
  switch (offset) {
    case 0:
      return rf === 'f'
        ? 'Black’s King on e8 attacks Rf7! Swing your Rook safely to the far queenside (Rf7→a7) while keeping rank 7 sealed.'
        : `Black heads toward your Rook (Ke8)! Swing R${rf}7 safely to the far queenside (R${rf}7→a7) while keeping rank 7 sealed.`;
    case 1:
      return 'Black retreated to f8. Walk your King right along rank 6 (Kc6→d6) to pursue Black’s King.';
    case 2:
      return 'Black stepped to g8. Keep marching along rank 6 with Kd6→e6!';
    case 3:
      return 'Black returned to f8! Step into Direct Opposition with Ke6→f6!';
    case 4:
      return 'Black dodged out of Opposition (Kg8)! Burn a safe Rook waiting move on rank 7 (Rb7, Rc7, or Rd7) to force Black back to f8.';
    default:
      return `Direct Opposition (Kf6 vs Kf8)! Slide R${rf}7→${rf}8# for Back-Rank Checkmate!`;
  }
}

function evalKingsidePursuitTail84(
  offset: number,
  moveNum: number,
  rf: string,
  move: OpeningLegalMove,
): OpeningMoveEvaluation {
  switch (offset) {
    case 0: {
      const expectedSwingUci = `${rf}7a7`;
      if (move.uci === expectedSwingUci) {
        return {
          accepted: true,
          praise: `${moveNum}. Ra7! Swinging your Rook safely to the far queenside while keeping rank 7 sealed!`,
          replyUci: 'e8f8',
          replyPraise:
            'Black retreats to f8. Walk your King right along rank 6 (Kc6→d6) to pursue Black’s King!',
        };
      }
      if (move.pieceType === 'king') {
        return {
          accepted: false,
          coachTip: `Swing your Rook safely to the far queenside (R${rf}7→a7) first so Black’s King can’t attack it while rank 7 stays sealed!`,
        };
      }
      return {
        accepted: false,
        coachTip: `Swing your Rook safely to the far queenside (R${rf}7→a7) while keeping rank 7 sealed!`,
      };
    }

    case 1:
      if (move.uci === 'c6d6') {
        return {
          accepted: true,
          praise: `${moveNum}. Kd6! Marching along the 6th rank to pursue Black’s King.`,
          replyUci: 'f8g8',
          replyPraise:
            'Black steps to g8. Keep marching along rank 6 with Kd6→e6!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Keep Ra7 sealing rank 7 and march your King along rank 6 with Kc6→d6!',
      };

    case 2:
      if (move.uci === 'd6e6') {
        return {
          accepted: true,
          praise: `${moveNum}. Ke6! Closing in on Black’s King along the 6th rank!`,
          replyUci: 'g8f8',
          replyPraise:
            'Black returns to f8! Step directly across into Direct Opposition with Ke6→f6!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Keep Ra7 sealing rank 7 and march your King along rank 6 with Kd6→e6!',
      };

    case 3:
      if (move.uci === 'e6f6') {
        return {
          accepted: true,
          praise: `${moveNum}. Kf6! Claiming Direct Opposition—covering e7, f7, and g7!`,
          replyUci: 'f8g8',
          replyPraise:
            'Black dodged out of Opposition to g8! Burn a safe Rook waiting move on rank 7 (Rb7, Rc7, or Rd7) to force Black back into Opposition on f8!',
        };
      }
      if (move.uci === 'a7a8') {
        return {
          accepted: false,
          coachTip:
            'Not mate yet—Black escapes to g7! Claim Direct Opposition first with Ke6→f6.',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Step directly across from Kf8 to claim Direct Opposition: play Ke6→f6!',
      };

    case 4: {
      if (
        move.uci === 'a7b7' ||
        move.uci === 'a7c7' ||
        move.uci === 'a7d7'
      ) {
        const destFile = fileLetter(move.toCol);
        return {
          accepted: true,
          praise: `${moveNum}. ${move.san}! Clean Rook waiting move on rank 7—keeping rank 7 sealed and passing the move to Black!`,
          replyUci: 'g8f8',
          replyPraise: `Black is forced back into Direct Opposition on f8! Slide R${destFile}7→${destFile}8# for Checkmate!`,
        };
      }
      if (move.uci === 'a7a8') {
        return {
          accepted: false,
          coachTip:
            'Not mate yet—Black escapes to h7! Burn a safe Rook waiting move on rank 7 (Rb7, Rc7, or Rd7) first so Black must return to f8.',
        };
      }
      if (move.pieceType === 'king') {
        return {
          accepted: false,
          coachTip:
            'Keep Kf6 covering e7, f7, and g7! Burn a safe Rook waiting move on rank 7 (Rb7, Rc7, or Rd7) to force Black back into Opposition.',
        };
      }
      if (move.pieceType === 'rook' && move.toRow === 1 && move.toCol > 3) {
        return {
          accepted: false,
          coachTip:
            'Keep your Rook safely on the queenside of rank 7 away from Black’s King! Play Rb7, Rc7, or Rd7.',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Keep rank 7 sealed! Burn a safe Rook waiting move with Rb7, Rc7, or Rd7.',
      };
    }

    default: {
      const expectedMateUci = `${rf}7${rf}8`;
      if (move.uci === expectedMateUci || move.isCheckmate) {
        return {
          accepted: true,
          isComplete: true,
          praise: `${moveNum}. ${move.san} — Checkmate! Kf6 covers e7, f7, and g7 while R${rf}8 delivers back-rank mate!`,
        };
      }
      return {
        accepted: false,
        coachTip: `Kf6 covers e7, f7, and g7! Slide your Rook straight up (R${rf}7→${rf}8#) for Back-Rank Checkmate!`,
      };
    }
  }
}

function hintKingsidePursuitTail84(
  offset: number,
  moveNum: number,
  rf: string,
  legalMoves: OpeningLegalMove[],
): OpeningHintRecommendation | null {
  switch (offset) {
    case 0:
      return pickHintFromPriority(
        legalMoves,
        [`${rf}7a7`],
        `Hint: Play ${moveNum}. Ra7 (R${rf}7→a7) to swing safely to the far queenside while keeping rank 7 sealed!`,
      );
    case 1:
      return pickHintFromPriority(
        legalMoves,
        ['c6d6'],
        `Hint: Play ${moveNum}. Kd6 (Kc6→d6) to march along rank 6 toward Black’s King!`,
      );
    case 2:
      return pickHintFromPriority(
        legalMoves,
        ['d6e6'],
        `Hint: Play ${moveNum}. Ke6 (Kd6→e6) to keep closing in along rank 6!`,
      );
    case 3:
      return pickHintFromPriority(
        legalMoves,
        ['e6f6'],
        `Hint: Play ${moveNum}. Kf6 (Ke6→f6) to claim Direct Opposition against Kf8!`,
      );
    case 4:
      return pickHintFromPriority(
        legalMoves,
        ['a7b7', 'a7c7', 'a7d7'],
        `Hint: Burn a safe waiting move on rank 7—play ${moveNum}. Rb7 (Rc7 or Rd7 also work)!`,
      );
    default:
      return pickHintFromPriority(
        legalMoves,
        [`${rf}7${rf}8`],
        `Hint: Play ${moveNum}. R${rf}8# (R${rf}7→${rf}8#) for Back-Rank Checkmate!`,
      );
  }
}

// Shared Queenside Waiting-Move & Corner-Trap Tail (entered with White Kc6, R[f/g/h]7 vs Black Kb8):
// R[e/f/g/h]7 (other file) Ka8 -> Kb6 Kb8 -> R[e/f/g/h]8#
function promptQueensideWaitTail84(offset: number, rf: string): string {
  switch (offset) {
    case 0:
      return `Black dodged out of Opposition (Kb8)! Burn a Rook waiting move on rank 7 (slide R${rf}7 to ${formatWaitingRank7Options(rf)}).`;
    case 1:
      return 'Black fled into the a8 corner! Step Kc6→b6 to seal a7 & b7—leaving b8 as Black’s only legal move (no stalemate!).';
    default:
      return `Black is forced directly across from Kb6! Slide R${rf}7→${rf}8# for Checkmate!`;
  }
}

function evalQueensideWaitTail84(
  offset: number,
  moveNum: number,
  rook: OpeningPiece | undefined,
  rf: string,
  move: OpeningLegalMove,
): OpeningMoveEvaluation {
  switch (offset) {
    case 0: {
      const isValidRank7Wait =
        move.pieceType === 'rook' &&
        move.toRow === 1 &&
        move.toCol >= 4 &&
        move.toCol <= 7 &&
        rook !== undefined &&
        move.toCol !== rook.col;
      if (isValidRank7Wait) {
        return {
          accepted: true,
          praise: `${moveNum}. ${move.san}! Clean Rook waiting move along rank 7—keeping rank 7 sealed and passing the move to Black!`,
          replyUci: 'b8a8',
          replyPraise:
            'Black flees into the a8 corner! Step Kc6→b6 to seal a7 and b7 (leaving b8 as Black’s only legal move—no stalemate!).',
        };
      }
      if (move.uci === 'c6b6') {
        return {
          accepted: false,
          coachTip: `Not yet—if Kb6 now, Black slips back to c8! Burn a Rook waiting move on rank 7 (slide R${rf}7 to ${formatWaitingRank7Options(rf)}) first.`,
        };
      }
      if (move.pieceType === 'king') {
        return {
          accepted: false,
          coachTip: `Black would dodge back to c8! Burn a Rook waiting move along rank 7 (slide R${rf}7 to ${formatWaitingRank7Options(rf)}).`,
        };
      }
      if (move.pieceType === 'rook' && move.toRow === 0) {
        return {
          accepted: false,
          coachTip: `Not mate yet—leaving rank 7 lets Black escape to a7 or c7! Burn a waiting move on rank 7 (${formatWaitingRank7Options(rf)}) instead.`,
        };
      }
      if (move.pieceType === 'rook' && move.toRow === 1 && move.toCol < 4) {
        return {
          accepted: false,
          coachTip: `Stay far from Black's King on b8! Burn a waiting move on the kingside of rank 7 (${formatWaitingRank7Options(rf)}).`,
        };
      }
      return {
        accepted: false,
        coachTip: `Keep rank 7 sealed! Burn a Rook waiting move by sliding R${rf}7 to ${formatWaitingRank7Options(rf)}.`,
      };
    }

    case 1:
      if (move.uci === 'c6b6') {
        return {
          accepted: true,
          praise: `${moveNum}. Kb6! Sealing a7 and b7 while leaving b8 as Black’s ONLY legal move—zero stalemate!`,
          replyUci: 'a8b8',
          replyPraise: `Black is forced directly across from Kb6! Slide R${rf}7→${rf}8# for Checkmate!`,
        };
      }
      if (move.pieceType === 'rook' && move.toRow === 0) {
        return {
          accepted: false,
          coachTip:
            'Not mate yet—leaving rank 7 lets Black escape to a7! Step Kc6→b6 first to seal a7 and force Kb8.',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Step Kc6→b6 to seal a7 and b7 and leave b8 as Black’s only legal move (no stalemate!).',
      };

    default: {
      const expectedMateUci = `${rf}7${rf}8`;
      if (move.uci === expectedMateUci || move.isCheckmate) {
        return {
          accepted: true,
          isComplete: true,
          praise: `${moveNum}. ${move.san} — Checkmate! Kb6 seals a7, b7, and c7 while your Rook delivers mate on the 8th rank!`,
        };
      }
      return {
        accepted: false,
        coachTip: `Kb6 seals a7, b7, and c7! Slide your Rook straight up (R${rf}7→${rf}8#) for Back-Rank Checkmate!`,
      };
    }
  }
}

function hintQueensideWaitTail84(
  offset: number,
  moveNum: number,
  rf: string,
  legalMoves: OpeningLegalMove[],
): OpeningHintRecommendation | null {
  switch (offset) {
    case 0: {
      const waitTarget = rf === 'g' ? 'f' : 'g';
      return pickHintFromPriority(
        legalMoves,
        [`${rf}7${waitTarget}7`, `${rf}7e7`, `${rf}7h7`],
        `Hint: Burn a waiting move on rank 7—play ${moveNum}. R${waitTarget}7 (any other square in e7–h7 works)!`,
      );
    }
    case 1:
      return pickHintFromPriority(
        legalMoves,
        ['c6b6'],
        `Hint: Play ${moveNum}. Kb6 (Kc6→b6) to seal a7 & b7 and force Black onto b8!`,
      );
    default:
      return pickHintFromPriority(
        legalMoves,
        [`${rf}7${rf}8`],
        `Hint: Play ${moveNum}. R${rf}8# (R${rf}7→${rf}8#) for Back-Rank Checkmate!`,
      );
  }
}

// Shared Junction 1 Evaluator (White Kc5, R[f/g/h]7 vs Black Kd8): accepts Kb6, Kc6, Kd6
function evalJunction1Move84(
  parentPrefix: 'branchA' | 'branchB',
  moveNum: number,
  rf: string,
  move: OpeningLegalMove,
): OpeningMoveEvaluation {
  if (move.uci === 'c5d6') {
    return {
      accepted: true,
      praise: `${moveNum}. Kd6! Direct Opposition on the 6th rank—herding Black toward the kingside!`,
      replyUci: 'd8e8',
      replyPraise:
        rf === 'f'
          ? 'Black steps to e8, attacking Rf7! Swing your Rook safely to the far queenside (Rf7→a7).'
          : `Black steps to e8 toward R${rf}7! Swing your Rook safely to the far queenside (R${rf}7→a7).`,
      nextBranchId: `${parentPrefix}_d6`,
    };
  }
  if (move.uci === 'c5c6') {
    return {
      accepted: true,
      praise: `${moveNum}. Kc6! Stepping straight forward to the 6th rank—closing the box cleanly!`,
      replyUci: 'd8e8',
      replyPraise:
        rf === 'f'
          ? 'Black steps to e8, attacking Rf7! Swing your Rook safely to the far queenside (Rf7→a7) while keeping rank 7 sealed.'
          : `Black steps to e8 toward R${rf}7! Swing your Rook safely to the far queenside (R${rf}7→a7) while keeping rank 7 sealed.`,
      nextBranchId: `${parentPrefix}_c6`,
    };
  }
  if (move.uci === 'c5b6') {
    return {
      accepted: true,
      praise: `${moveNum}. Kb6! Stepping up diagonally—the shortest mating route from this junction!`,
      replyUci: 'd8c8',
      replyPraise:
        'Black steps to c8! Step into Direct Opposition against Kc8 with Kb6→c6!',
      nextBranchId: `${parentPrefix}_b6`,
    };
  }
  if (move.pieceType === 'rook' && move.toRow === 0) {
    return {
      accepted: false,
      coachTip:
        'Not mate yet—Black escapes onto rank 7! Step your King up to the 6th rank (Kb6, Kc6, or Kd6) first.',
    };
  }
  if (move.pieceType === 'rook') {
    return {
      accepted: false,
      coachTip:
        'Keep your Rook sealing rank 7! Step your King up to the 6th rank (Kb6, Kc6, or Kd6) to close the box.',
    };
  }
  return {
    accepted: false,
    coachTip:
      'Black is trapped on the back rank! Step your King up to the 6th rank (Kb6, Kc6, or Kd6) to close the box.',
  };
}

// ============================================================================
// CHAPTER 7 — OPENING PRINCIPLES (6 INTERACTIVE SUB-LEVELS)
// First Half: Traditional (7-1 to 7-4) | Second Half: Hypermodern (7-5 to 7-6)
// ============================================================================

export const OPENING_LESSONS: Record<string, OpeningLessonSpec> = {
  // --------------------------------------------------------------------------
  // 5-4 · Kingside Castling (O-O) (King Chapter, Playing White)
  // --------------------------------------------------------------------------
  'king-castle-ks': {
    id: 'king-castle-ks',
    code: '5-4',
    title: 'Kingside Castling (O-O)',
    category: 'Castling',
    playerSide: 'white',
    motto:
      'Clear f1 and g1 without moving King or Rook, then slide Ke1→g1 so Rh1 hops over to f1!',
    objective:
      'Develop your blocking f1 Bishop out of the kingside corridor, then execute O-O castling.',
    totalSteps: 2,
    checklist: [
      'Move f1 Bishop out of the corridor (Bc4, Bb5, or Be2)',
      'Castle kingside: slide King e1→g1 (O-O)',
    ],
    stepPrompts: [
      'Your f1 Bishop still blocks the kingside lane. Develop it to c4, b5, or e2 without moving your King or Rook!',
      'The kingside corridor (f1, g1) is clear! Select your King on e1 and slide two squares right to g1 (O-O).',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        // White pieces (d2 pawn keeps f1->c4/b5/e2 diagonal completely open!)
        {color: 'white', type: 'rook', sq: 'a1', hasMoved: false},
        {color: 'white', type: 'bishop', sq: 'c1', hasMoved: false},
        {color: 'white', type: 'queen', sq: 'd1', hasMoved: false},
        {color: 'white', type: 'king', sq: 'e1', hasMoved: false},
        {color: 'white', type: 'bishop', sq: 'f1', hasMoved: false},
        {color: 'white', type: 'rook', sq: 'h1', hasMoved: false},
        {color: 'white', type: 'knight', sq: 'c3', hasMoved: true},
        {color: 'white', type: 'knight', sq: 'f3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'c2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'd2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'e4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h2', hasMoved: false},
        // Black pieces (safe developed setup; e1, f1, g1 completely unattacked)
        {color: 'black', type: 'rook', sq: 'a8', hasMoved: false},
        {color: 'black', type: 'bishop', sq: 'c8', hasMoved: false},
        {color: 'black', type: 'queen', sq: 'd8', hasMoved: false},
        {color: 'black', type: 'king', sq: 'e8', hasMoved: false},
        {color: 'black', type: 'rook', sq: 'h8', hasMoved: false},
        {color: 'black', type: 'bishop', sq: 'c5', hasMoved: true},
        {color: 'black', type: 'knight', sq: 'c6', hasMoved: true},
        {color: 'black', type: 'knight', sq: 'f6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'c7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'd6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'e5', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
      ],
    },
    initialMoves: [],
    castlingCorridor: 'kingside',
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'f1c4') {
          return {
            accepted: true,
            praise:
              'Great! Bc4 activates your Bishop and clears the kingside corridor (f1, g1).',
            replyUci: 'a7a6',
            replyPraise:
              'The kingside lane is wide open! Select your King on e1 and slide to g1 (O-O).',
          };
        }
        if (move.uci === 'f1b5') {
          return {
            accepted: true,
            praise:
              'Sharp! Bb5 pins the c6 Knight and clears your kingside castling corridor.',
            replyUci: 'c8e6',
            replyPraise:
              'The kingside lane is wide open! Select your King on e1 and slide to g1 (O-O).',
          };
        }
        if (move.uci === 'f1e2' || move.uci === 'f1d3') {
          return {
            accepted: true,
            praise:
              'Solid! Your f1 Bishop is out of the way and the kingside corridor (f1, g1) is clear.',
            replyUci: move.uci === 'f1e2' ? 'a7a6' : 'c8e6',
            replyPraise:
              'The kingside lane is wide open! Select your King on e1 and slide to g1 (O-O).',
          };
        }
        if (move.uci === 'f1a6') {
          return {
            accepted: false,
            coachTip:
              'Watch out—Black’s b7 pawn can capture on a6! Develop your f1 Bishop to c4, b5, or e2 instead.',
          };
        }
        if (move.pieceType === 'king' || move.pieceType === 'rook') {
          return {
            accepted: false,
            coachTip:
              "Don't move your King or Rook yet—that forfeits castling! Move your f1 Bishop out of the way first.",
          };
        }
        return {
          accepted: false,
          coachTip:
            'Move your f1 Bishop out of the castling corridor first (Bc4, Bb5, or Be2)!',
        };
      }

      // Step 2: Execute Kingside Castling (Ke1->g1, O-O)
      if (move.uci === 'e1g1' && move.isCastle === 'kingside') {
        return {
          accepted: true,
          praise:
            'O-O! Kingside Castling complete—your King is tucked behind pawns on g1 and your Rook leaps to f1!',
        };
      }
      if (move.uci === 'e1f1' || move.pieceType === 'king') {
        return {
          accepted: false,
          coachTip:
            'To castle kingside, slide your King two squares right (e1→g1)—your Rook hops over to f1 automatically!',
        };
      }
      if (move.pieceType === 'rook') {
        return {
          accepted: false,
          coachTip:
            'To castle kingside, select your King on e1 and slide two squares right (e1→g1)—your Rook hops over automatically!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Now castle kingside! Select your King on e1 and move two squares right to g1 (O-O).',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['f1c4', 'f1b5', 'f1e2'],
          'Hint: Move your f1 Bishop out of the castling corridor (Bc4, Bb5, or Be2).',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['e1g1'],
        'Hint: Castle kingside! Move your King two squares right from e1 to g1 (O-O).',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 5-5 · Queenside Castling (O-O-O) (King Chapter, Playing White)
  // --------------------------------------------------------------------------
  'king-castle-qs': {
    id: 'king-castle-qs',
    code: '5-5',
    title: 'Queenside Castling (O-O-O)',
    category: 'Castling',
    playerSide: 'white',
    motto:
      'Clear all three queenside squares (b1, c1, d1), then slide Ke1→c1 so Ra1 jumps straight onto the d-file!',
    objective:
      'Clear your d1 Queen off the back rank, then execute Queenside Castling (Ke1→c1, Ra1→d1).',
    totalSteps: 2,
    checklist: [
      'Clear d1 Queen off the back rank (Qd2, Qd3, or Qe2)',
      'Castle queenside: slide King e1→c1 (O-O-O)',
    ],
    stepPrompts: [
      'Your Nc3 and Bf4 are already developed! Clear the d1 Queen off the back rank (Qd2, Qd3, or Qe2) so b1, c1, and d1 are all empty.',
      'All three queenside squares (b1, c1, d1) are empty! Select your King on e1 and move two squares left to c1 (O-O-O).',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        // White pieces: b1 & c1 already empty; only Qd1 blocks the queenside lane; Bb5 keeps Qd2/Qd3/Qe2 all legal!
        {color: 'white', type: 'rook', sq: 'a1', hasMoved: false},
        {color: 'white', type: 'queen', sq: 'd1', hasMoved: false},
        {color: 'white', type: 'king', sq: 'e1', hasMoved: false},
        {color: 'white', type: 'rook', sq: 'h1', hasMoved: false},
        {color: 'white', type: 'knight', sq: 'c3', hasMoved: true},
        {color: 'white', type: 'bishop', sq: 'f4', hasMoved: true},
        {color: 'white', type: 'knight', sq: 'f3', hasMoved: true},
        {color: 'white', type: 'bishop', sq: 'b5', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'c2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'd4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'e3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h2', hasMoved: false},
        // Black pieces (safe developed setup; c1, d1, e1 completely unattacked & Black ready for O-O)
        {color: 'black', type: 'rook', sq: 'a8', hasMoved: false},
        {color: 'black', type: 'bishop', sq: 'c8', hasMoved: false},
        {color: 'black', type: 'queen', sq: 'd8', hasMoved: false},
        {color: 'black', type: 'king', sq: 'e8', hasMoved: false},
        {color: 'black', type: 'rook', sq: 'h8', hasMoved: false},
        {color: 'black', type: 'bishop', sq: 'e7', hasMoved: true},
        {color: 'black', type: 'knight', sq: 'c6', hasMoved: true},
        {color: 'black', type: 'knight', sq: 'f6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'c7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'd5', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'e6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
      ],
    },
    initialMoves: [],
    castlingCorridor: 'queenside',
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (
          move.uci === 'd1d2' ||
          move.uci === 'd1d3' ||
          move.uci === 'd1e2'
        ) {
          return {
            accepted: true,
            praise:
              'Clean! Your Queen steps off the back rank—now b1, c1, and d1 are all empty.',
            replyUci: 'e8g8',
            replyPraise:
              'Black castled kingside (O-O). Now slide your King two squares left (e1→c1) to castle queenside (O-O-O)!',
          };
        }
        if (move.pieceType === 'queen' && move.toRow === 7) {
          return {
            accepted: false,
            coachTip:
              'Your Queen is still blocking the back-rank castling lane! Move her forward to d2, d3, or e2.',
          };
        }
        if (move.pieceType === 'king' || move.pieceType === 'rook') {
          return {
            accepted: false,
            coachTip:
              'Keep your King and a1 Rook unmoved so you can castle! Clear the d1 Queen off the back rank first.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Clear the d1 Queen off the back rank first (Qd2, Qd3, or Qe2) so b1, c1, and d1 are all empty!',
        };
      }

      // Step 2: Execute Queenside Castling (Ke1->c1, O-O-O)
      if (move.uci === 'e1c1' && move.isCastle === 'queenside') {
        return {
          accepted: true,
          praise:
            'O-O-O! Queenside Castling complete—your King tucks onto c1 and your a1 Rook lands right on the active d-file (d1)!',
        };
      }
      if (move.uci === 'e1g1' && move.isCastle === 'kingside') {
        return {
          accepted: false,
          coachTip:
            "That's Kingside Castling (O-O)! For Queenside Castling, slide your King two squares left (e1→c1, O-O-O)!",
        };
      }
      if (move.uci === 'e1d1' || move.pieceType === 'king') {
        return {
          accepted: false,
          coachTip:
            'To castle queenside, move your King two squares left (e1→c1)—your a1 Rook jumps across to d1!',
        };
      }
      if (move.pieceType === 'rook') {
        return {
          accepted: false,
          coachTip:
            'To castle queenside, select your King on e1 and move two squares left (e1→c1)—your a1 Rook jumps across to d1 automatically!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Now castle queenside! Select your King on e1 and move two squares left to c1 (O-O-O).',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['d1d2', 'd1d3', 'd1e2'],
          'Hint: Clear the d1 Queen off the back rank (Qd2, Qd3, or Qe2).',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['e1c1'],
        'Hint: Castle queenside! Move your King two squares left from e1 to c1 (O-O-O).',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 7-1 · Control the Center (Traditional, Playing White)
  // --------------------------------------------------------------------------
  '7-1': {
    id: '7-1',
    code: '7-1',
    title: 'Control the Center',
    category: 'Traditional',
    playerSide: 'white',
    motto: 'Claim the center with pawns first, then bring your pieces into the fight.',
    objective: 'Stake central squares (d4, e4, d5, e5) and develop harmoniously.',
    totalSteps: 3,
    checklist: [
      'Claim center with e4 or d4',
      'Develop or fight for central control',
      'Continue active central development',
    ],
    initialMoves: [],
    showCenterZone: true,
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'e2e4') {
          return {
            accepted: true,
            praise: 'Great! e4 claims the center and opens lines for your Bishop and Queen.',
            replyUci: 'e7e5',
          };
        }
        if (move.uci === 'd2d4') {
          return {
            accepted: true,
            praise: 'Excellent! d4 claims central space and frees your dark-squared Bishop.',
            replyUci: 'd7d5',
          };
        }
        return {
          accepted: false,
          coachTip: 'Claim the center first with e4 or d4!',
        };
      }

      const firstMove = ctx.playerHistoryUci[0];
      if (ctx.stepIndex === 1) {
        if (firstMove === 'e2e4') {
          if (move.uci === 'g1f3') {
            return {
              accepted: true,
              praise: 'Nf3 develops toward the center while pressuring Black’s e5 pawn!',
              replyUci: 'b8c6',
            };
          }
          if (move.uci === 'b1c3') {
            return {
              accepted: true,
              praise: 'Nc3 develops toward the center and defends e4 cleanly.',
              replyUci: 'g8f6',
            };
          }
          if (move.uci === 'd2d4') {
            return {
              accepted: true,
              praise: 'Bold! d4 immediately challenges Black’s central pawn.',
              replyUci: 'e5d4',
            };
          }
        } else {
          // 1. d4 d5 branch
          if (move.uci === 'c2c4') {
            return {
              accepted: true,
              praise: 'Strong! c4 challenges Black’s d5 pawn for central dominance.',
              replyUci: 'e7e6',
            };
          }
          if (move.uci === 'g1f3') {
            return {
              accepted: true,
              praise: 'Nf3 controls e5 and d4 from a strong central square.',
              replyUci: 'g8f6',
            };
          }
          if (move.uci === 'b1c3') {
            return {
              accepted: true,
              praise: 'Nc3 develops smoothly toward the center.',
              replyUci: 'g8f6',
            };
          }
        }
        if (isRimKnightMove(move)) {
          return {
            accepted: false,
            coachTip: 'Knights on the rim are grim! Develop toward the center instead.',
          };
        }
        if (move.pieceType === 'queen') {
          return {
            accepted: false,
            coachTip: 'Keep your Queen safe early—develop a Knight or fight for the center!',
          };
        }
        return {
          accepted: false,
          coachTip:
            firstMove === 'e2e4'
              ? 'Fight for the center with Nf3, Nc3, or d4!'
              : 'Fight for the center with c4, Nf3, or Nc3!',
        };
      }

      // Step 3 (final step)
      const secondMove = ctx.playerHistoryUci[1];
      const acceptedStep3 = new Set(
        firstMove === 'e2e4'
          ? secondMove === 'd2d4'
            ? ['d1d4', 'g1f3', 'f1c4', 'c2c3']
            : ['f1c4', 'f1b5', 'b1c3', 'g1f3', 'd2d4', 'e2e3', 'd2d3']
          : ['b1c3', 'g1f3', 'c1f4', 'c1g5', 'e2e3', 'c2c4'],
      );
      if (acceptedStep3.has(move.uci)) {
        return {
          accepted: true,
          praise: 'Harmonious classical start—strong central presence and active pieces!',
        };
      }
      if (isRimKnightMove(move)) {
        return {
          accepted: false,
          coachTip: 'Knights on the rim are grim! Develop toward the center.',
        };
      }
      return {
        accepted: false,
        coachTip:
          firstMove === 'e2e4'
            ? 'Continue harmonious central development (Bc4, Bb5, Nc3, Nf3, or d4)!'
            : 'Continue harmonious central development (Nc3, Nf3, Bf4, c4, or e3)!',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['e2e4', 'd2d4'],
          'Hint: Play e4 (or d4) to claim the center!',
        );
      }
      const firstMove = ctx.playerHistoryUci[0];
      if (ctx.stepIndex === 1) {
        return firstMove === 'e2e4'
          ? pickHintFromPriority(
              legalMoves,
              ['g1f3', 'b1c3', 'd2d4'],
              'Hint: Develop toward the center with Nf3 (or Nc3 / d4).',
            )
          : pickHintFromPriority(
              legalMoves,
              ['c2c4', 'g1f3', 'b1c3'],
              'Hint: Fight for the center with c4, Nf3, or Nc3.',
            );
      }
      const secondMove = ctx.playerHistoryUci[1];
      if (firstMove === 'e2e4' && secondMove === 'd2d4') {
        return pickHintFromPriority(
          legalMoves,
          ['d1d4', 'g1f3', 'f1c4'],
          'Hint: Recapture in the center with Qxd4 or develop Nf3.',
        );
      }
      return firstMove === 'e2e4'
        ? pickHintFromPriority(
            legalMoves,
            ['f1c4', 'f1b5', 'b1c3', 'g1f3', 'd2d4'],
            'Hint: Continue central development with Bc4, Bb5, Nc3, or Nf3.',
          )
        : pickHintFromPriority(
            legalMoves,
            ['b1c3', 'g1f3', 'c1f4', 'e2e3'],
            'Hint: Develop centrally with Nc3, Nf3, Bf4, or e3.',
          );
    },
  },

  // --------------------------------------------------------------------------
  // 7-2 · Knights Before Bishops (Traditional, Playing White)
  // --------------------------------------------------------------------------
  '7-2': {
    id: '7-2',
    code: '7-2',
    title: 'Knights Before Bishops',
    category: 'Traditional',
    playerSide: 'white',
    motto: 'Knights before bishops — and knights on the rim are grim!',
    objective: 'Develop both Knights toward the center first, then activate a Bishop.',
    totalSteps: 3,
    checklist: [
      'Develop first Knight centrally (Nf3 or Nc3)',
      'Develop second Knight centrally',
      'Activate a Bishop (Bc4, Bb5, or Be2)',
    ],
    initialMoves: ['e2e4', 'e7e5'],
    showCenterZone: true,
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'g1f3') {
          return {
            accepted: true,
            praise: 'Classic! Nf3 puts your Knight on its best central post.',
            replyUci: 'b8c6',
          };
        }
        if (move.uci === 'b1c3') {
          return {
            accepted: true,
            praise: 'Great! Nc3 develops your Knight toward the center first.',
            replyUci: 'g8f6',
          };
        }
        if (isRimKnightMove(move)) {
          return {
            accepted: false,
            coachTip: 'Knights on the rim are grim! Develop toward the center (Nf3 or Nc3).',
          };
        }
        if (move.pieceType === 'bishop') {
          return {
            accepted: false,
            coachTip: 'Traditional rule: develop a Knight before your Bishops!',
          };
        }
        if (move.pieceType === 'queen') {
          return {
            accepted: false,
            coachTip: 'Keep your Queen safe—develop a Knight toward the center first!',
          };
        }
        return {
          accepted: false,
          coachTip: 'Develop a Knight toward the center first (Nf3 or Nc3)!',
        };
      }

      if (ctx.stepIndex === 1) {
        const firstMove = ctx.playerHistoryUci[0];
        if (firstMove === 'g1f3' && move.uci === 'b1c3') {
          return {
            accepted: true,
            praise: 'Both Knights active! Now your Bishops are ready to deploy.',
            replyUci: 'g8f6',
          };
        }
        if (firstMove === 'b1c3' && move.uci === 'g1f3') {
          return {
            accepted: true,
            praise: 'Both Knights active! Now your Bishops are ready to deploy.',
            replyUci: 'b8c6',
          };
        }
        if (isRimKnightMove(move)) {
          return {
            accepted: false,
            coachTip: 'Knights on the rim are grim! Develop toward the center (Nf3 or Nc3).',
          };
        }
        if (move.pieceType === 'bishop') {
          return {
            accepted: false,
            coachTip: 'Traditional rule: develop your second Knight before your Bishops!',
          };
        }
        if (move.pieceType === 'knight') {
          return {
            accepted: false,
            coachTip: 'Develop your other Knight from the back rank toward the center!',
          };
        }
        return {
          accepted: false,
          coachTip:
            firstMove === 'g1f3'
              ? 'Develop your second Knight toward the center with Nc3!'
              : 'Develop your second Knight toward the center with Nf3!',
        };
      }

      // Step 3: Now develop a Bishop!
      if (
        move.uci === 'f1c4' ||
        move.uci === 'f1b5' ||
        move.uci === 'f1e2'
      ) {
        return {
          accepted: true,
          praise: 'Textbook development! Knights first, then an active central Bishop.',
        };
      }
      if (move.pieceType === 'knight') {
        return {
          accepted: false,
          coachTip: 'Both Knights are already out—now develop a Bishop (Bc4, Bb5, or Be2)!',
        };
      }
      return {
        accepted: false,
        coachTip: 'Now develop your light-squared Bishop to an active diagonal (Bc4, Bb5, or Be2)!',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['g1f3', 'b1c3'],
          'Hint: Develop a Knight toward the center with Nf3 (or Nc3).',
        );
      }
      if (ctx.stepIndex === 1) {
        const firstMove = ctx.playerHistoryUci[0];
        return pickHintFromPriority(
          legalMoves,
          firstMove === 'g1f3' ? ['b1c3'] : ['g1f3'],
          firstMove === 'g1f3'
            ? 'Hint: Develop your queenside Knight to c3.'
            : 'Hint: Develop your kingside Knight to f3.',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['f1c4', 'f1b5', 'f1e2'],
        'Hint: Now develop your Bishop to c4, b5, or e2!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 7-3 · Keep the Queen Safe (Traditional, Playing White)
  // --------------------------------------------------------------------------
  '7-3': {
    id: '7-3',
    code: '7-3',
    title: 'Keep the Queen Safe',
    category: 'Traditional',
    playerSide: 'white',
    motto: "Don't bring your Queen out early — develop minor pieces with tempo!",
    objective:
      'Develop with tempo against Black’s early 2...Qg5?!, then bring out your Bishop and castle.',
    totalSteps: 3,
    checklist: [
      'Develop Knight with tempo (Nf3)',
      'Develop kingside Bishop (Bc4, Bb5, or Be2)',
      'Castle early (O-O) or press your lead',
    ],
    stepPrompts: [
      'Black brought their Queen out early (2...Qg5?!). Develop your kingside Knight with tempo to attack the Queen!',
      'Now continue developing smoothly—bring out your kingside Bishop to prepare castling.',
      'Your kingside lane is clear! Castle your King to safety (O-O) or press your development lead.',
    ],
    initialMoves: ['e2e4', 'e7e5', 'b1c3', 'd8g5'],
    initialMoveAnnotations: {3: '?!'},
    animateLastInitialMove: true,
    showCenterZone: false,
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'g1f3') {
          return {
            accepted: true,
            praise:
              "Great tempo! Developing Nf3 attacks Black's early Queen directly...",
            replyUci: 'g5f6',
            replyPraise:
              "Great tempo! Black's Queen retreats to f6—losing time and blocking their own g8 Knight from its natural square.",
          };
        }
        if (move.pieceType === 'queen') {
          return {
            accepted: false,
            coachTip:
              "Don't copy Black's mistake—keep your Queen safe and chase theirs by developing a Knight (Nf3)!",
          };
        }
        if (move.uci === 'g1h3' || isRimKnightMove(move)) {
          return {
            accepted: false,
            coachTip:
              'Knights on the rim are grim! Develop toward the center with Nf3 to attack the Queen.',
          };
        }
        if (move.uci === 'd2d3' || move.uci === 'd2d4') {
          return {
            accepted: false,
            coachTip:
              'Good eye uncovering the c1 Bishop, and Nf3 develops your Knight cleanly while driving the Queen away!',
          };
        }
        return {
          accepted: false,
          coachTip:
            "Develop your kingside Knight toward the center with Nf3 to attack Black's early Queen!",
        };
      }

      if (ctx.stepIndex === 1) {
        if (move.uci === 'f1c4') {
          return {
            accepted: true,
            praise:
              'Smooth development! Bc4 takes an active diagonal and opens your kingside castling lane.',
            replyUci: 'b8c6',
          };
        }
        if (move.uci === 'f1b5') {
          return {
            accepted: true,
            praise:
              'Active development! Bb5 eyes the queenside and clears your kingside castling lane.',
            replyUci: 'b8c6',
          };
        }
        if (move.uci === 'f1e2') {
          return {
            accepted: true,
            praise:
              'Solid development! Be2 keeps everything guarded and opens your kingside castling lane.',
            replyUci: 'b8c6',
          };
        }
        if (move.pieceType === 'queen') {
          return {
            accepted: false,
            coachTip:
              'Keep your Queen safely at home—develop your kingside Bishop (Bc4, Bb5, or Be2) instead!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Bring out your kingside Bishop (Bc4, Bb5, or Be2) to prepare castling!',
        };
      }

      // Step 3 (final step): Castle early (O-O) or press your development lead (Nd5 / d3)
      if (move.uci === 'e1g1' && move.isCastle === 'kingside') {
        return {
          accepted: true,
          praise:
            "O-O! Your King is tucked safely away while Black's misplaced Queen still blocks their own Knight!",
        };
      }
      if (move.uci === 'c3d5') {
        return {
          accepted: true,
          praise:
            "Nd5! Pressing your development lead and attacking Black's Queen with tempo again!",
        };
      }
      if (move.uci === 'd2d3') {
        return {
          accepted: true,
          praise:
            'Solid! d3 supports your center and frees your c1 Bishop with a commanding development lead.',
        };
      }
      if (move.pieceType === 'queen') {
        return {
          accepted: false,
          coachTip:
            'No need to rush your Queen out—tuck your King away with O-O!',
        };
      }
      if (move.pieceType === 'rook' && move.fromCol === 7) {
        return {
          accepted: false,
          coachTip:
            'To castle, select your King on e1 and move 2 squares to g1 (O-O)!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Castle your King to safety (Ke1→g1, O-O), or press your lead with Nd5 or d3!',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['g1f3'],
          "Hint: Develop your kingside Knight to f3 (Ng1→f3) to attack Black's Queen with tempo!",
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['f1c4', 'f1b5', 'f1e2'],
          'Hint: Develop your kingside Bishop to c4 (Bf1→c4) to prepare castling!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['e1g1', 'c3d5', 'd2d3'],
        'Hint: Castle your King to safety with Ke1→g1 (O-O)!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 7-4 · Castle Early, Castle Often (Traditional, Playing White)
  // --------------------------------------------------------------------------
  '7-4': {
    id: '7-4',
    code: '7-4',
    title: 'Castle Early, Castle Often',
    category: 'Traditional',
    playerSide: 'white',
    motto: 'Castle early, castle often — tuck your King away safely!',
    objective: 'Clear your kingside Bishop, castle (O-O), and fortify the center.',
    totalSteps: 3,
    checklist: [
      'Develop f1 Bishop to clear castling lane',
      'Castle kingside (move Ke1 → g1)',
      'Support center behind your safe King',
    ],
    initialMoves: ['e2e4', 'e7e5', 'g1f3', 'b8c6'],
    showCenterZone: false,
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'f1c4') {
          return {
            accepted: true,
            praise: 'Lane clear! Now nothing stands between your King and Rook.',
            replyUci: 'd7d6',
          };
        }
        if (move.uci === 'f1b5') {
          return {
            accepted: true,
            praise: 'Lane clear! Developing Bb5 opens your kingside castling path.',
            replyUci: 'd7d6',
          };
        }
        if (move.uci === 'f1e2') {
          return {
            accepted: true,
            praise: 'Solid! Your kingside castling lane is now wide open.',
            replyUci: 'd7d6',
          };
        }
        if (move.pieceType === 'king' || move.pieceType === 'rook') {
          return {
            accepted: false,
            coachTip:
              "Don't move your King or Rook yet—clear your f1 Bishop first so you can castle!",
          };
        }
        return {
          accepted: false,
          coachTip: 'Develop your kingside Bishop (Bc4, Bb5, or Be2) to open the castling lane!',
        };
      }

      if (ctx.stepIndex === 1) {
        if (move.uci === 'e1g1' && move.isCastle === 'kingside') {
          return {
            accepted: true,
            praise: 'O-O! Your King is safe behind pawns and your Rook enters play!',
            replyUci: 'f8e7',
          };
        }
        if (move.pieceType === 'rook' && move.fromCol === 7) {
          return {
            accepted: false,
            coachTip:
              'To castle, select your King on e1 and move 2 squares to g1 (O-O)!',
          };
        }
        if (move.pieceType === 'king') {
          return {
            accepted: false,
            coachTip: 'Move your King TWO squares to g1 to castle (O-O)!',
          };
        }
        return {
          accepted: false,
          coachTip: 'Time to castle! Select your King on e1 and move to g1 (O-O).',
        };
      }

      // Step 3: Support the center or activate another piece behind your castled King
      const acceptedStep3 = new Set([
        'd2d3',
        'c2c3',
        'b1c3',
        'f1e1',
        'd2d4',
      ]);
      if (acceptedStep3.has(move.uci)) {
        return {
          accepted: true,
          praise: 'King safe, center supported, pieces connected—textbook opening!',
        };
      }
      if (
        move.pieceType === 'pawn' &&
        (move.fromCol === 5 || move.fromCol === 6 || move.fromCol === 7)
      ) {
        return {
          accepted: false,
          coachTip:
            'Keep the pawn shield in front of your castled King intact! Play d3, c3, Nc3, Re1, or d4.',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Support the center or activate a piece (d3, c3, Nc3, Re1, or d4) behind your safe King!',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['f1c4', 'f1b5', 'f1e2'],
          'Hint: Move your f1 Bishop (Bc4, Bb5, or Be2) to clear the castling lane.',
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['e1g1'],
          'Hint: Castle kingside! Move your King from e1 to g1 (O-O).',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['f1e1', 'd2d3', 'c2c3', 'b1c3', 'd2d4'],
        'Hint: Activate Re1 or support the center with d3, c3, Nc3, or d4.',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 7-5 · Hypermodern White: King's Indian Attack
  // (1. g3 d5 2. Bg2 Nf6 3. Nf3 c6 4. O-O Bf5 5. d3)
  // --------------------------------------------------------------------------
  '7-5': {
    id: '7-5',
    code: '7-5',
    title: "Hypermodern White: King's Indian Attack",
    category: 'Hypermodern',
    playerSide: 'white',
    motto:
      "Classic King's Indian Attack: play g3 → Bg2 → Nf3 → O-O → d3, aiming down the long diagonal to mirror Black's Pirc Defense!",
    objective:
      "Build the classic King's Indian Attack shell (1. g3 d5 2. Bg2 Nf6 3. Nf3 c6 4. O-O Bf5 5. d3), ready for Nbd2 and e4 next.",
    totalSteps: 5,
    checklist: [
      'Prepare fianchetto (1. g3)',
      'Fianchetto Bishop first (2. Bg2)',
      'Develop Knight cleanly (3. Nf3)',
      'Castle into shelter (4. O-O)',
      'Complete KIA shell (5. d3)',
    ],
    stepPrompts: [
      "Start the King's Indian Attack: push g2→g3 to prepare the kingside fianchetto (Bg2) and control the center from afar.",
      'Black claimed d5! Fianchetto your Bishop to g2 (Bf1→g2) BEFORE your Knight so it aims across the center at d5.',
      'Black developed 2... Nf6. Develop your Knight cleanly to f3 (Ng1→f3) behind your fianchettoed Bishop and clear the castling lane.',
      'Black reinforced d5 solidly with 3... c6. Castle early into your fianchetto shelter: slide Ke1→g1 (O-O)!',
      "Black developed 4... Bf5 outside the pawn chain. Play d2→d3 to complete the classic King's Indian Attack shell, ready for Nbd2 and e4 next!",
    ],
    initialMoves: [],
    showCenterZone: true,
    showFianchettoDiagonals: true,
    evaluateMove: (ctx, move) => {
      // Step 1: 1. g3 (reply 1... d5)
      if (ctx.stepIndex === 0) {
        if (move.uci === 'g2g3') {
          return {
            accepted: true,
            praise:
              '1. g3! Preparing the kingside fianchetto (Bg2) to control the center from afar.',
            replyUci: 'd7d5',
            replyPraise:
              'Black claims the center with 1... d5. Now fianchetto your Bishop to g2 (Bf1→g2) before bringing out your Knight!',
          };
        }
        if (move.uci === 'e2e4' || move.uci === 'd2d4') {
          return {
            accepted: false,
            coachTip:
              "Try the King's Indian Attack fianchetto: start with g2→g3 to prepare Bg2!",
          };
        }
        return {
          accepted: false,
          coachTip:
            "Start the King's Indian Attack with g2→g3 to prepare the kingside fianchetto (Bg2)!",
        };
      }

      // Step 2: 2. Bg2 (reply 2... Nf6)
      if (ctx.stepIndex === 1) {
        if (move.uci === 'f1g2') {
          return {
            accepted: true,
            praise:
              '2. Bg2! Fianchettoing your Bishop before your Knight so it aims straight across the center at d5.',
            replyUci: 'g8f6',
            replyPraise:
              'Black develops 2... Nf6. Now bring out your Knight cleanly to f3 (Ng1→f3) behind your fianchettoed Bishop!',
          };
        }
        if (move.uci === 'g1f3' || move.pieceType === 'knight') {
          return {
            accepted: false,
            coachTip:
              'Modern move order: develop your Bishop to g2 first before bringing out the Knight!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Fianchetto your Bishop to g2 (Bf1→g2) before developing your Knight so it aims across the center at d5!',
        };
      }

      // Step 3: 3. Nf3 (reply 3... c6)
      if (ctx.stepIndex === 2) {
        if (move.uci === 'g1f3') {
          return {
            accepted: true,
            praise:
              '3. Nf3! Developing your Knight behind the fianchettoed Bishop and clearing the kingside castling lane.',
            replyUci: 'c7c6',
            replyPraise:
              'Black reinforces d5 solidly with 3... c6. Now castle early into your fianchetto shelter (Ke1→g1, O-O)!',
          };
        }
        if (move.uci === 'g1h3' || isRimKnightMove(move)) {
          return {
            accepted: false,
            coachTip: 'Knights on the rim are grim! Develop cleanly to f3.',
          };
        }
        if (move.pieceType === 'king' || move.pieceType === 'rook') {
          return {
            accepted: false,
            coachTip:
              'Keep your King and h1 Rook unmoved so you can castle! Develop Ng1→f3 first.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Develop your kingside Knight cleanly to f3 (Ng1→f3) to clear your castling lane!',
        };
      }

      // Step 4: 4. O-O (reply 4... Bf5)
      if (ctx.stepIndex === 3) {
        if (move.uci === 'e1g1' && move.isCastle === 'kingside') {
          return {
            accepted: true,
            praise:
              '4. O-O! Castling early into your fianchetto shelter—your King is safe on g1 and Rf1 enters play!',
            replyUci: 'c8f5',
            replyPraise:
              "Black develops 4... Bf5 outside the pawn chain. Now play d2→d3 to complete the classic King's Indian Attack shell!",
          };
        }
        if (move.pieceType === 'rook') {
          return {
            accepted: false,
            coachTip:
              'To castle kingside, select your King on e1 and slide two squares right to g1 (O-O)—your h1 Rook hops over to f1 automatically!',
          };
        }
        if (move.pieceType === 'king') {
          return {
            accepted: false,
            coachTip:
              'Slide your King TWO squares right (e1→g1) to castle kingside (O-O)!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Castle early into your fianchetto shelter! Select your King on e1 and slide two squares right to g1 (O-O).',
        };
      }

      // Step 5: 5. d3 (complete!)
      if (move.uci === 'd2d3') {
        return {
          accepted: true,
          praise:
            "5. d3! Classic King's Indian Attack shell complete (g3, Bg2, Nf3, O-O, d3)—ready for Nbd2 and e4 next, mirroring Black's Pirc Defense!",
        };
      }
      if (move.uci === 'd2d4') {
        return {
          accepted: false,
          coachTip:
            "Stay flexible first! Play d2→d3 to complete the classic King's Indian Attack shell, preparing Nbd2 and e4 next.",
        };
      }
      if (move.uci === 'e2e4') {
        return {
          accepted: false,
          coachTip:
            "Support e4 first! Play d2→d3 to lock in the King's Indian Attack shell before launching Nbd2 and e4.",
        };
      }
      return {
        accepted: false,
        coachTip:
          "Complete the classic King's Indian Attack shell with d2→d3—preparing Nbd2 and e4 next!",
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['g2g3'],
          'Hint: Play 1. g3 (g2→g3) to prepare the kingside fianchetto (Bg2).',
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['f1g2'],
          'Hint: Play 2. Bg2 (Bf1→g2) first—fianchettoing your Bishop before the Knight to aim at d5!',
        );
      }
      if (ctx.stepIndex === 2) {
        return pickHintFromPriority(
          legalMoves,
          ['g1f3'],
          'Hint: Play 3. Nf3 (Ng1→f3) behind your fianchettoed Bishop and clear the castling lane.',
        );
      }
      if (ctx.stepIndex === 3) {
        return pickHintFromPriority(
          legalMoves,
          ['e1g1'],
          'Hint: Castle early into your fianchetto shelter with 4. O-O (slide Ke1→g1)!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['d2d3'],
        "Hint: Play 5. d3 (d2→d3) to complete the classic King's Indian Attack shell!",
      );
    },
  },

  // --------------------------------------------------------------------------
  // 7-6 · Hypermodern Black: Pirc Defense
  // (1. e4 d6 2. d4 g6 3. Nc3 Bg7 4. Be3 Nf6 5. Qd2 O-O 6. O-O-O c6)
  // --------------------------------------------------------------------------
  '7-6': {
    id: '7-6',
    code: '7-6',
    title: 'Hypermodern Black: Pirc Defense',
    category: 'Hypermodern',
    playerSide: 'black',
    motto:
      'Textbook Pirc Defense: mirror with d6, g6, Bg7, Nf6, and O-O, then play c6 to blunt Nd5 and launch ...b5 counterplay!',
    objective:
      'Play Black’s textbook Pirc Defense setup (d6 → g6 → Bg7 → Nf6 → O-O → c6) against White’s Be3 + Qd2 + O-O-O attack.',
    totalSteps: 6,
    checklist: [
      'Restrained Pirc start (1... d6)',
      'Prepare fianchetto (2... g6)',
      'Bishop before Knight (3... Bg7)',
      'Develop & pressure e4 (4... Nf6)',
      'Castle kingside safe (5... O-O)',
      'Blunt Nd5 & prep ...b5 (6... c6)',
    ],
    stepPrompts: [
      'White opened 1. e4. Start the Pirc Defense solidly with d7→d6, letting White build a center to target later!',
      'White built a big center with 2. d4. Push g7→g6 to prepare your kingside fianchetto!',
      'White defended e4 with 3. Nc3. Fianchetto your Bishop to g7 (Bf8→g7) BEFORE developing your Knight!',
      'White played 4. Be3. Now develop Ng8→f6 to pressure e4 and clear your kingside castling lane.',
      'White formed the Be3 + Qd2 battery! Castle kingside right away: slide Ke8→g8 (O-O).',
      'White castled queenside (6. O-O-O)! Play c7→c6 to blunt Nc3–d5 and prepare ...b5 counterplay!',
    ],
    initialMoves: ['e2e4'],
    showCenterZone: true,
    showFianchettoDiagonals: true,
    evaluateMove: (ctx, move) => {
      // Step 1: 1... d6 (reply 2. d4)
      if (ctx.stepIndex === 0) {
        if (move.uci === 'd7d6') {
          return {
            accepted: true,
            praise:
              '1... d6! The signature restrained Pirc first move, inviting White to build a center you’ll counter later.',
            replyUci: 'd2d4',
            replyPraise:
              'White grabs space with 2. d4. Now push g7→g6 to prepare your kingside fianchetto (Bg7)!',
          };
        }
        if (move.uci === 'e7e5') {
          return {
            accepted: false,
            coachTip:
              "Try the Pirc Defense approach: start solidly with d6, letting White build a center you'll target later!",
          };
        }
        if (move.uci === 'g7g6') {
          return {
            accepted: false,
            coachTip:
              'Good fianchetto idea—in this textbook Pirc Defense move order, start solidly with d7→d6 first, then play g6 next!',
          };
        }
        return {
          accepted: false,
          coachTip:
            "Try the Pirc Defense approach: start solidly with d7→d6, letting White build a center you'll target later!",
        };
      }

      // Step 2: 2... g6 (reply 3. Nc3)
      if (ctx.stepIndex === 1) {
        if (move.uci === 'g7g6') {
          return {
            accepted: true,
            praise:
              '2... g6! Opening the long diagonal for your dark-squared Bishop.',
            replyUci: 'b1c3',
            replyPraise:
              'White defends e4 with 3. Nc3. Now fianchetto your Bishop to g7 before developing your Knight!',
          };
        }
        if (move.uci === 'g8f6') {
          return {
            accepted: false,
            coachTip:
              'Prepare your kingside fianchetto first with g7→g6 so your Bishop can take the g7 diagonal!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Now push g7→g6 to prepare your kingside fianchetto (Bg7)!',
        };
      }

      // Step 3: 3... Bg7 (reply 4. Be3)
      if (ctx.stepIndex === 2) {
        if (move.uci === 'f8g7') {
          return {
            accepted: true,
            praise:
              '3... Bg7! Bishop before Knight—aiming straight across the center at White’s d4 pawn.',
            replyUci: 'c1e3',
            replyPraise:
              'White develops 4. Be3. Now bring out Ng8→f6 to pressure e4 and clear your kingside castling lane!',
          };
        }
        if (move.uci === 'g8f6' || move.pieceType === 'knight') {
          return {
            accepted: false,
            coachTip:
              'Modern move order: fianchetto your Bishop to g7 first before developing Nf6!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Fianchetto your dark-squared Bishop to g7 (Bf8→g7) to aim straight at d4!',
        };
      }

      // Step 4: 4... Nf6 (reply 5. Qd2)
      if (ctx.stepIndex === 3) {
        if (move.uci === 'g8f6') {
          return {
            accepted: true,
            praise:
              '4... Nf6! Developing toward the center, pressuring e4, and clearing your kingside castling lane.',
            replyUci: 'd1d2',
            replyPraise:
              'White plays 5. Qd2, building the Be3 + Qd2 battery and preparing O-O-O. Castle kingside now (Ke8→g8, O-O)!',
          };
        }
        if (move.uci === 'g8h6' || isRimKnightMove(move)) {
          return {
            accepted: false,
            coachTip:
              'Knights on the rim are grim! Develop to f6 to pressure e4 and clear castling.',
          };
        }
        if (move.pieceType === 'king' || move.pieceType === 'rook') {
          return {
            accepted: false,
            coachTip:
              'Keep your King and h8 Rook unmoved so you can castle! Develop Ng8→f6 first.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Develop your kingside Knight to f6 (Ng8→f6) to pressure e4 and clear the castling lane!',
        };
      }

      // Step 5: 5... O-O (reply 6. O-O-O)
      if (ctx.stepIndex === 4) {
        if (move.uci === 'e8g8' && move.isCastle === 'kingside') {
          return {
            accepted: true,
            praise:
              '5... O-O! Your King tucks safely behind the g6/Bg7 fortress while Rh8 swings to f8...',
            replyUci: 'e1c1',
            replyPraise:
              'White castles queenside (6. O-O-O)! Complete the Pirc setup with c7→c6 to blunt Nd5 and prepare ...b5 counterplay.',
          };
        }
        if (move.pieceType === 'rook') {
          return {
            accepted: false,
            coachTip:
              'To castle kingside, select your King on e8 and slide two squares to g8 (O-O)—your h8 Rook hops over to f8 automatically!',
          };
        }
        if (move.pieceType === 'king') {
          return {
            accepted: false,
            coachTip:
              'Slide your King TWO squares to g8 (e8→g8) to castle kingside (O-O)!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Castle kingside now! Select your King on e8 and slide two squares to g8 (O-O).',
        };
      }

      // Step 6: 6... c6 (complete!)
      if (move.uci === 'c7c6') {
        return {
          accepted: true,
          praise:
            '6... c6! Textbook Pirc Defense complete—solid kingside fortress, Nc3–d5 blunted, and ...b5 counterplay ready against White’s castled King!',
        };
      }
      if (move.uci === 'c7c5') {
        return {
          accepted: false,
          coachTip:
            'Stay solid first—play c7→c6 to blunt Nc3–d5 and support a ...b5 counterattack against White’s queenside King!',
        };
      }
      if (move.uci === 'b7b5') {
        return {
          accepted: false,
          coachTip:
            'Support ...b5 first! Play c7→c6 to blunt Nd5 and prepare a backed-up queenside counterplay.',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Complete your textbook Pirc Defense setup with c7→c6—blunting Nc3–d5 and preparing ...b5 counterplay!',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['d7d6'],
          'Hint: Play 1... d6 (d7→d6) to begin the Pirc Defense solidly.',
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['g7g6'],
          'Hint: Play 2... g6 (g7→g6) to prepare the kingside fianchetto Bg7.',
        );
      }
      if (ctx.stepIndex === 2) {
        return pickHintFromPriority(
          legalMoves,
          ['f8g7'],
          'Hint: Play 3... Bg7 (Bf8→g7) first—fianchettoing your Bishop before Nf6!',
        );
      }
      if (ctx.stepIndex === 3) {
        return pickHintFromPriority(
          legalMoves,
          ['g8f6'],
          'Hint: Play 4... Nf6 (Ng8→f6) to pressure e4 and clear the castling lane.',
        );
      }
      if (ctx.stepIndex === 4) {
        return pickHintFromPriority(
          legalMoves,
          ['e8g8'],
          'Hint: Castle kingside with 5... O-O (slide Ke8→g8)!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['c7c6'],
        'Hint: Play 6... c6 (c7→c6) to blunt Nd5 and prepare ...b5 counterplay!',
      );
    },
  },

  // ==========================================================================
  // CHAPTER 8 — CHECKMATE PATTERNS (6 INTERACTIVE 8x8 SUB-LEVELS)
  // ==========================================================================

  // --------------------------------------------------------------------------
  // 8-1 · Back Rank Mate (Tag: Back Rank)
  // --------------------------------------------------------------------------
  '8-1': {
    id: '8-1',
    code: '8-1',
    title: 'Back Rank Mate',
    category: 'Back Rank',
    playerSide: 'white',
    motto:
      'A castled King trapped behind its own f7, g7, h7 pawns with no "luft" (escape square) is vulnerable to a back-rank Rook strike!',
    objective:
      'Deflect Black’s defending c8 Rook with 1. Re8+ and deliver Back Rank Checkmate with 2. Rxe8#.',
    totalSteps: 2,
    checklist: [
      'Strike the 8th rank (1. Re8+)',
      'Recapture for Checkmate (2. Rxe8#)',
    ],
    stepPrompts: [
      'Black’s King is boxed behind f7, g7, h7 with no escape square! Invade the back rank with Re2→e8+ to overload Black’s Rook.',
      'Black was forced to capture 1... Rxe8! Recapture with Re1×e8# for Back Rank Checkmate!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'e1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'e2', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h2', hasMoved: false},
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'c8', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
      ],
    },
    initialMoves: [],
    isCheckmateLesson: true,
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'e2e8') {
          return {
            accepted: true,
            praise:
              '1. Re8+! Forcing Black’s only legal defense—and your second Rook on e1 backs it up!',
            replyUci: 'c8e8',
            replyPraise:
              'Black had to play 1... Rxe8. Now recapture on e8 with your back Rook for Checkmate!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Strike the back rank right away with Re2→e8+ (1. Re8+)! Your doubled Rooks overwhelm Black’s lone c8 defender.',
        };
      }

      if (move.uci === 'e1e8') {
        return {
          accepted: true,
          praise:
            '2. Rxe8# — Checkmate! Black’s own pawns on f7, g7, h7 trapped the King on the back rank with no escape square!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Finish the Back Rank Mate! Recapture on e8 with Re1×e8# (2. Rxe8#).',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['e2e8'],
          'Hint: Invade the 8th rank with Re2→e8+ (1. Re8+)!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['e1e8'],
        'Hint: Recapture with Re1×e8# for Back Rank Checkmate!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 8-2 · Ladder Mate: Rook + Rook (Tag: Ladder Mate)
  // --------------------------------------------------------------------------
  '8-2': {
    id: '8-2',
    code: '8-2',
    title: 'Ladder Mate: Rook + Rook',
    category: 'Ladder Mate',
    playerSide: 'white',
    motto:
      'Alternate your two Rooks like a rolling ladder: one Rook seals the escape rank while the other leaps past to check!',
    objective:
      'Walk Black’s King rank by rank to the 8th rank using the classic two-Rook ladder (Rh5+ → Ra6+ → Rh7+ → Ra8#).',
    totalSteps: 4,
    checklist: [
      'Check rank 5 while Ra4 seals rank 4 (Rh5+)',
      'Leap Ra4 past Rh5 to check rank 6 (Ra6+)',
      'Check rank 7 while Ra6 seals rank 6 (Rh7+)',
      'Deliver ladder checkmate on rank 8 (Ra8#)',
    ],
    stepPrompts: [
      'Ra4 already seals the 4th rank! Swing your other Rook up to h5 (Rh3→h5+) to force Black’s King back to rank 6.',
      'Now Rh5 seals the 5th rank! Leap your a4 Rook past it to a6 (Ra4→a6+) to push Black to rank 7.',
      'Ra6 seals the 6th rank! Push your h5 Rook to h7 (Rh5→h7+) to drive Black’s King onto the back rank.',
      'Rh7 seals the 7th rank! Slide Ra6→a8# to complete the two-Rook Ladder Mate!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'a4', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'h3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'e5', hasMoved: true},
      ],
    },
    initialMoves: [],
    isCheckmateLesson: true,
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'h3h5') {
          return {
            accepted: true,
            praise: '1. Rh5+! Checking rank 5 while Ra4 seals the 4th rank!',
            replyUci: 'e5d6',
            replyPraise:
              'Black retreats to d6. Now leap Ra4 past Rh5 to check on rank 6 (Ra6+)!',
          };
        }
        if (move.fromCol === 0) {
          return {
            accepted: false,
            coachTip:
              'Leave Ra4 sealing the 4th rank! Check with your h3 Rook instead (Rh3→h5+).',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Roll the ladder! Swing Rh3→h5+ to check Black’s King while Ra4 blocks the 4th rank.',
        };
      }

      if (ctx.stepIndex === 1) {
        if (move.uci === 'a4a6') {
          return {
            accepted: true,
            praise:
              '2. Ra6+! Leaping past Rh5 to push the King onto the 7th rank!',
            replyUci: 'd6e7',
            replyPraise:
              'Black steps back to e7. Keep rolling—push Rh5→h7+ while Ra6 seals rank 6!',
          };
        }
        if (move.fromCol === 7) {
          return {
            accepted: false,
            coachTip:
              'Keep Rh5 sealing the 5th rank! Leap your a4 Rook up to a6 (Ra4→a6+).',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Alternate your Rooks! Slide Ra4→a6+ to check on the 6th rank.',
        };
      }

      if (ctx.stepIndex === 2) {
        if (move.uci === 'h5h7') {
          return {
            accepted: true,
            praise:
              '3. Rh7+! Checking rank 7 while Ra6 seals rank 6—Black is forced to the edge!',
            replyUci: 'e7f8',
            replyPraise:
              'Black is trapped on the back rank (Kf8). Deliver Checkmate with Ra6→a8#!',
          };
        }
        if (move.fromCol === 0) {
          return {
            accepted: false,
            coachTip:
              'Keep Ra6 sealing the 6th rank! Check with your h5 Rook (Rh5→h7+).',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Drive Black to the back rank with Rh5→h7+ while Ra6 seals rank 6!',
        };
      }

      if (move.uci === 'a6a8') {
        return {
          accepted: true,
          praise:
            '4. Ra8# — Checkmate! Rh7 seals the 7th rank while Ra8 finishes the rolling Rook + Rook Ladder Mate!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Deliver Ladder Mate on the back rank! Slide Ra6→a8# while Rh7 seals the 7th rank.',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['h3h5'],
          'Hint: Play Rh3→h5+ to check rank 5 while Ra4 seals rank 4!',
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['a4a6'],
          'Hint: Play Ra4→a6+ to leap past Rh5 and check rank 6!',
        );
      }
      if (ctx.stepIndex === 2) {
        return pickHintFromPriority(
          legalMoves,
          ['h5h7'],
          'Hint: Play Rh5→h7+ to push Black onto the back rank!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['a6a8'],
        'Hint: Play Ra6→a8# for Ladder Checkmate!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 8-3 · Ladder Mate: Rook + Queen (Optimal 3-Move Protected Staircase)
  // --------------------------------------------------------------------------
  '8-3': {
    id: '8-3',
    code: '8-3',
    title: 'Ladder Mate: Rook + Queen',
    category: 'Protected Staircase',
    playerSide: 'white',
    motto:
      'Put the Rook ahead of the Queen on an adjacent file: the Queen defends the Rook diagonally while they leapfrog up to premove-safe checkmate!',
    objective:
      'Execute the optimal 3-move Protected Staircase (1. Rb6+ Kd7 2. Qa7+ Kc8 3. Rb8#) with diagonal Queen-to-Rook defense.',
    totalSteps: 3,
    checklist: [
      'Rook ahead with diagonal defense (Rb6+)',
      'Queen leaps past Rook to check (Qa7+)',
      'Protected back-rank mate (Rb8#)',
    ],
    stepPrompts: [
      'Put your Rook ahead of Qa5 on the adjacent b-file (Rb3→b6+): Qa5 seals rank 5 AND defends Rb6 diagonally!',
      'Leap your Queen straight ahead of Rb6 to check on rank 7 (Qa5→a7+) while Rb6 seals rank 6!',
      'Black walked right next to b8 (Kc8) to test your Rook—push Rb6→b8# anyway! Qa7 seals rank 7 and defends b8 diagonally!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'queen', sq: 'a5', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'b3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'e6', hasMoved: true},
      ],
    },
    initialMoves: [],
    isCheckmateLesson: true,
    showProtectedStaircaseLink: true,
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'b3b6') {
          return {
            accepted: true,
            praise:
              '1. Rb6+! Protected Staircase formed—Qa5 seals rank 5 and defends Rb6 diagonally!',
            replyUci: 'e6d7',
            replyPraise:
              'Black retreats to d7. Now leap your Queen straight ahead of Rb6 to check on rank 7 (Qa5→a7+)!',
          };
        }
        if (move.pieceType === 'queen') {
          return {
            accepted: false,
            coachTip:
              'Put the Rook ahead of the Queen first (Rb3→b6+) so Qa5 seals rank 5 and defends Rb6 diagonally!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Form the Protected Staircase! Play Rb3→b6+ so Qa5 defends your Rook diagonally while sealing rank 5.',
        };
      }

      if (ctx.stepIndex === 1) {
        if (move.uci === 'a5a7') {
          return {
            accepted: true,
            praise:
              '2. Qa7+! Your Queen leaps straight ahead of Rb6 to check rank 7 while Rb6 seals rank 6!',
            replyUci: 'd7c8',
            replyPraise:
              'Black steps to c8—right beside b8! Push Rb6→b8# anyway: Qa7 defends b8 diagonally for premove-safe Checkmate!',
          };
        }
        if (move.uci === 'a5a6') {
          return {
            accepted: false,
            coachTip:
              'No need to stop on a6—Rb6 already seals rank 6! Leap your Queen straight past to Qa5→a7+!',
          };
        }
        if (move.pieceType === 'rook') {
          return {
            accepted: false,
            coachTip:
              'Keep Rb6 sealing the 6th rank! Leap your Queen straight ahead to check on rank 7 (Qa5→a7+).',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Leap your Queen past Rb6 to deliver check on the 7th rank: Qa5→a7+!',
        };
      }

      if (move.uci === 'b6b8') {
        return {
          accepted: true,
          praise:
            '3. Rb8# — Checkmate! Qa7 seals rank 7 AND defends Rb8 diagonally (a7–b8), so Kc8 cannot capture—a 100% risk-free, premove-safe staircase!',
        };
      }
      if (move.pieceType === 'queen') {
        return {
          accepted: false,
          coachTip:
            'Keep Qa7 sealing rank 7 and defending b8 diagonally! Finish with Rb6→b8#—Kc8 cannot capture a defended Rook!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Deliver the protected Checkmate! Push Rb6→b8#—Qa7 defends b8 diagonally so Kc8 cannot take it!',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['b3b6'],
          'Hint: Play Rb3→b6+—putting your Rook ahead of Qa5 with diagonal defense!',
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['a5a7'],
          'Hint: Leap Qa5→a7+ past Rb6 to check rank 7 while Rb6 seals rank 6!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['b6b8'],
        'Hint: Deliver Checkmate with Rb6→b8# (defended diagonally by Qa7)!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 8-4 · King + Rook: Box, Opposition & Waiting Move (FEN: 8/8/3k4/8/R2K4/8/8/8)
  // Full 3x3 Branching Checkmate Lesson ({Ke5, Kd5, Kc5} x {Kb6, Kc6, Kd6}):
  //   Branch A (2. Ke5): Junction 1 at move 8 -> Kd6 (13), Kc6 (14), Kb6 (12)
  //   Branch B (2. Kd5): Junction 1 at move 6 -> Kd6 (11), Kc6 (12), Kb6 (10)
  //   Branch C (2. Kc5): Junction 2 at move 5 -> Kc6 (8), Kd6 (8), Kb6 (12)
  // --------------------------------------------------------------------------
  '8-4': {
    id: '8-4',
    code: '8-4',
    title: 'King + Rook: Box & Waiting Move',
    category: 'King + Rook',
    playerSide: 'white',
    motto:
      'Cut off ranks with your Rook, bring your King up to claim Opposition, swing your Rook safely away when attacked, and burn waiting moves to force Checkmate!',
    objective:
      'Master King + Rook mate from Kd4/Ra4 vs Kd6—all 3 forward King steps on rank 5 (Ke5/Kd5/Kc5) and rank 6 (Kb6/Kc6/Kd6) lead cleanly to back-rank mate!',
    totalSteps: 8,
    initialBranchId: 'root',
    getTotalSteps: (ctx) => {
      switch (ctx.branchId) {
        case 'branchA':
        case 'branchA_d6':
          return 13;
        case 'branchA_c6':
          return 14;
        case 'branchA_b6':
          return 12;
        case 'branchB':
        case 'branchB_d6':
          return 11;
        case 'branchB_c6':
          return 12;
        case 'branchB_b6':
          return 10;
        case 'branchC_b6':
          return 12;
        case 'branchC':
        case 'branchC_c6':
        case 'branchC_d6':
        default:
          return 8;
      }
    },
    checklist: [
      'Cut off rank 6 with check (1. Ra6+)',
      'Advance King to rank 5 (Ke5/Kd5/Kc5)',
      'Claim Opposition & force rank 8',
      'Step King to rank 6 (Kb6/Kc6/Kd6)',
      'Corner King & deliver Checkmate (#)',
    ],
    getChecklist: (ctx) => {
      switch (ctx.branchId) {
        case 'branchA':
        case 'branchA_d6':
          return [
            'Cut off rank 6 & herd King (1–3)',
            'Swing Rook safe & close in (4–5)',
            'Waiting move & force rank 8 (6–7)',
            'Step to rank 6 & swing Ra7 (8–9)',
            'March to g6 & mate on a8 (10–13)',
          ];
        case 'branchA_c6':
          return [
            'Cut off rank 6 & herd King (1–3)',
            'Swing Rook safe & close in (4–5)',
            'Waiting move & force rank 8 (6–7)',
            'Step Kc6 & swing Ra7 (8–9)',
            'March Kf6, wait & mate (10–14)',
          ];
        case 'branchA_b6':
          return [
            'Cut off rank 6 & herd King (1–3)',
            'Swing Rook safe & close in (4–5)',
            'Waiting move & force rank 8 (6–7)',
            'Step Kb6→c6 & wait rank 7 (8–10)',
            'Corner trap Kb6 & mate (11–12)',
          ];
        case 'branchB':
        case 'branchB_d6':
          return [
            'Cut off rank 6 & follow (1–3)',
            'Swing Rook safe on rank 6 (4)',
            'Opposition check to rank 8 (5)',
            'Step to rank 6 & swing Ra7 (6–7)',
            'March to g6 & mate on a8 (8–11)',
          ];
        case 'branchB_c6':
          return [
            'Cut off rank 6 & follow (1–3)',
            'Swing Rook safe on rank 6 (4)',
            'Opposition check to rank 8 (5)',
            'Step Kc6 & swing Ra7 (6–7)',
            'March Kf6, wait & mate (8–12)',
          ];
        case 'branchB_b6':
          return [
            'Cut off rank 6 & follow (1–3)',
            'Swing Rook safe on rank 6 (4)',
            'Opposition check to rank 8 (5)',
            'Step Kb6→c6 & wait rank 7 (6–8)',
            'Corner trap Kb6 & mate (9–10)',
          ];
        case 'branchC':
        case 'branchC_c6':
          return [
            'Cut off rank 6 & claim c5 (1–2)',
            'Immediate Opposition check (3. Ra7+)',
            'Swing Rook to far rank 7 (4)',
            'Step to rank 6 & waiting move (5–6)',
            'Corner trap Kb6 & mate (7–8)',
          ];
        case 'branchC_d6':
          return [
            'Cut off rank 6 & claim c5 (1–2)',
            'Immediate Opposition check (3. Ra7+)',
            'Swing Rook to far rank 7 (4)',
            'Fast squeeze Kd6 → Kc6 (5–6)',
            'Corner trap Kb6 & mate (7–8)',
          ];
        case 'branchC_b6':
          return [
            'Cut off rank 6 & claim c5 (1–2)',
            'Opposition check & swing R7 (3–4)',
            'Pursue Kb6 → Kc6 & Ra7 (5–7)',
            'March Kd6 → Ke6 → Kf6 (8–10)',
            'Wait R[b-d]7 & mate (11–12)',
          ];
        default:
          return [
            'Cut off rank 6 with check (1. Ra6+)',
            'Advance King to rank 5 (Ke5/Kd5/Kc5)',
            'Claim Opposition & force rank 8',
            'Step King to rank 6 (Kb6/Kc6/Kd6)',
            'Corner King & deliver Checkmate (#)',
          ];
      }
    },
    getChecklistIndex: (stepIndex, ctx) => {
      const branch = ctx?.branchId ?? 'root';
      if (branch === 'branchA' || branch === 'branchA_d6') {
        if (stepIndex <= 2) return 0;
        if (stepIndex <= 4) return 1;
        if (stepIndex <= 6) return 2;
        if (stepIndex <= 8) return 3;
        if (stepIndex <= 12) return 4;
        return 5;
      }
      if (branch === 'branchA_c6') {
        if (stepIndex <= 2) return 0;
        if (stepIndex <= 4) return 1;
        if (stepIndex <= 6) return 2;
        if (stepIndex <= 8) return 3;
        if (stepIndex <= 13) return 4;
        return 5;
      }
      if (branch === 'branchA_b6') {
        if (stepIndex <= 2) return 0;
        if (stepIndex <= 4) return 1;
        if (stepIndex <= 6) return 2;
        if (stepIndex <= 9) return 3;
        if (stepIndex <= 11) return 4;
        return 5;
      }
      if (branch === 'branchB' || branch === 'branchB_d6') {
        if (stepIndex <= 2) return 0;
        if (stepIndex === 3) return 1;
        if (stepIndex === 4) return 2;
        if (stepIndex <= 6) return 3;
        if (stepIndex <= 10) return 4;
        return 5;
      }
      if (branch === 'branchB_c6') {
        if (stepIndex <= 2) return 0;
        if (stepIndex === 3) return 1;
        if (stepIndex === 4) return 2;
        if (stepIndex <= 6) return 3;
        if (stepIndex <= 11) return 4;
        return 5;
      }
      if (branch === 'branchB_b6') {
        if (stepIndex <= 2) return 0;
        if (stepIndex === 3) return 1;
        if (stepIndex === 4) return 2;
        if (stepIndex <= 7) return 3;
        if (stepIndex <= 9) return 4;
        return 5;
      }
      if (branch === 'branchC_b6') {
        if (stepIndex <= 1) return 0;
        if (stepIndex <= 3) return 1;
        if (stepIndex <= 6) return 2;
        if (stepIndex <= 9) return 3;
        if (stepIndex <= 11) return 4;
        return 5;
      }
      if (
        branch === 'branchC' ||
        branch === 'branchC_c6' ||
        branch === 'branchC_d6'
      ) {
        if (stepIndex <= 1) return 0;
        if (stepIndex === 2) return 1;
        if (stepIndex === 3) return 2;
        if (stepIndex <= 5) return 3;
        if (stepIndex <= 7) return 4;
        return 5;
      }
      return Math.min(stepIndex, 1);
    },
    getStepPrompt: (ctx) => {
      const branch = ctx.branchId ?? 'root';
      const rook = findWhiteRook(ctx.board);
      const rf = rook ? fileLetter(rook.col) : 'g';

      if (ctx.stepIndex === 0) {
        return 'Cut off the 6th rank with check! Slide Ra4→a6+ to shrink Black’s King Box.';
      }
      if (ctx.stepIndex === 1) {
        return 'Cut off rank 6! Now bring your King up to the 5th rank (Ke5, Kd5, or Kc5) to squeeze Black’s box.';
      }

      // Branch A family (2. Ke5 -> Junction 1 at stepIndex 7)
      if (branch.startsWith('branchA')) {
        if (ctx.stepIndex <= 6) {
          const promptsA: Record<number, string> = {
            2: 'Black heads toward your Rook (Kc7). Follow with Ke5→d5 to keep control of the 5th rank.',
            3: 'Black’s King on b7 attacks Ra6! Swing your Rook safely to the far side of rank 6 (Ra6→g6).',
            4: 'Black stepped to a7. Close in on Black’s King with Kd5→c5!',
            5: 'Black returned to b7. Burn a waiting move on rank 6 (Rg6→f6) so Black must step into Opposition!',
            6: 'Direct Opposition (Kc5 vs Kc7)! Push Rf6→f7+ to force Black onto the 8th rank!',
          };
          return promptsA[ctx.stepIndex];
        }
        if (ctx.stepIndex === 7) {
          return 'Black is trapped on the back rank! Step your King up to the 6th rank (Kb6, Kc6, or Kd6) to close the box.';
        }
        if (branch === 'branchA_c6') {
          return promptKingsidePursuitTail84(ctx.stepIndex - 8, rf);
        }
        if (branch === 'branchA_b6') {
          if (ctx.stepIndex === 8) {
            return 'Black stepped to c8! Step into Direct Opposition against Kc8 with Kb6→c6!';
          }
          return promptQueensideWaitTail84(ctx.stepIndex - 9, rf);
        }
        return promptKd6Tail84(ctx.stepIndex - 8, rf);
      }

      // Branch B family (2. Kd5 -> Junction 1 at stepIndex 5)
      if (branch.startsWith('branchB')) {
        if (ctx.stepIndex <= 4) {
          switch (ctx.stepIndex) {
            case 2:
              return 'Black sidestepped toward your Rook (Kc7). Follow with Kd5→c5 to claim direct Opposition!';
            case 3:
              return 'Black’s King on b7 attacks Ra6! Swing your Rook safely to the far side of rank 6 (Rf6, Rg6, or Rh6).';
            default:
              return `Direct Opposition (Kc5 vs Kc7)! Slide R${rf}6→${rf}7+ straight up to force Black onto the 8th rank!`;
          }
        }
        if (ctx.stepIndex === 5) {
          return 'Black is trapped on the back rank! Step your King up to the 6th rank (Kb6, Kc6, or Kd6) to close the box.';
        }
        if (branch === 'branchB_c6') {
          return promptKingsidePursuitTail84(ctx.stepIndex - 6, rf);
        }
        if (branch === 'branchB_b6') {
          if (ctx.stepIndex === 6) {
            return 'Black stepped to c8! Step into Direct Opposition against Kc8 with Kb6→c6!';
          }
          return promptQueensideWaitTail84(ctx.stepIndex - 7, rf);
        }
        return promptKd6Tail84(ctx.stepIndex - 6, rf);
      }

      // Branch C family (2. Kc5 -> Junction 2 at stepIndex 4)
      if (ctx.stepIndex === 2) {
        return 'Black stepped straight into Opposition (Kc7 vs Kc5)! Push Ra6→a7+ to force Black onto the 8th rank!';
      }
      if (ctx.stepIndex === 3) {
        return 'Black’s King on b8 attacks Ra7! Swing your Rook safely to the far side of rank 7 (Rf7, Rg7, or Rh7).';
      }
      if (ctx.stepIndex === 4) {
        return 'Your Rook is safe on rank 7! Step your King up to the 6th rank (Kb6, Kc6, or Kd6) to close in on Black’s King.';
      }
      if (branch === 'branchC_d6') {
        if (ctx.stepIndex === 5) {
          return 'Black retreated to b8! Herd Black straight into the a8 corner with Kd6→c6—no waiting move needed!';
        }
        if (ctx.stepIndex === 6) {
          return 'Black is cornered on a8! Step Kc6→b6 to seal a7 & b7—leaving b8 as Black’s only legal move (no stalemate!).';
        }
        return `Black is forced directly across from Kb6! Slide R${rf}7→${rf}8# for Checkmate!`;
      }
      if (branch === 'branchC_b6') {
        if (ctx.stepIndex === 5) {
          return 'Black fled right to d8! Pursue Black’s King along the 6th rank with Kb6→c6!';
        }
        return promptKingsidePursuitTail84(ctx.stepIndex - 6, rf);
      }
      return promptQueensideWaitTail84(ctx.stepIndex - 5, rf);
    },
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'd4', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'a4', hasMoved: true},
        {color: 'black', type: 'king', sq: 'd6', hasMoved: true},
      ],
    },
    initialMoves: [],
    isCheckmateLesson: true,
    showKingBox: true,
    showOppositionCue: true,
    evaluateMove: (ctx, move) => {
      const branch = ctx.branchId ?? 'root';
      const rook = findWhiteRook(ctx.board);
      const rf = rook ? fileLetter(rook.col) : 'g';
      const moveNum = ctx.stepIndex + 1;

      // --- Move 1 (Shared Root): 1. Ra6+ ---
      if (ctx.stepIndex === 0) {
        if (move.uci === 'a4a6') {
          return {
            accepted: true,
            praise:
              '1. Ra6+! Cut off the 6th rank with check—Black’s King Box shrinks down to ranks 7–8!',
            replyUci: 'd6d7',
            replyPraise:
              'Cut off rank 6! Now bring your King up to the 5th rank (Ke5, Kd5, or Kc5) to squeeze Black’s box.',
            nextBranchId: 'root',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Cut off the 6th rank with check first! Slide Ra4→a6+ to push Black back and shrink the box.',
        };
      }

      // --- Move 2 (3-Way 5th-Rank Branch): 2. Ke5 | 2. Kd5 | 2. Kc5 ---
      if (ctx.stepIndex === 1) {
        if (move.uci === 'd4e5') {
          return {
            accepted: true,
            praise:
              '2. Ke5! Advancing your King—entering the Classical Resistance line!',
            replyUci: 'd7c7',
            replyPraise:
              'Black heads toward your Rook (Kc7)! Follow Black’s King with Ke5→d5 to keep control of the 5th rank.',
            nextBranchId: 'branchA',
          };
        }
        if (move.uci === 'd4d5') {
          return {
            accepted: true,
            praise:
              '2. Kd5! Stepping straight ahead—entering the Direct Follow line!',
            replyUci: 'd7c7',
            replyPraise:
              'Black sidesteps toward your Rook (Kc7). Follow with Kd5→c5 to claim direct Opposition!',
            nextBranchId: 'branchB',
          };
        }
        if (move.uci === 'd4c5') {
          return {
            accepted: true,
            praise:
              '2. Kc5! Fastest squeeze—entering the Immediate Opposition line!',
            replyUci: 'd7c7',
            replyPraise:
              'Black steps straight into Opposition (Kc7 vs Kc5)! Push Ra6→a7+ to force Black onto the 8th rank!',
            nextBranchId: 'branchC',
          };
        }
        if (move.pieceType === 'rook') {
          return {
            accepted: false,
            coachTip:
              'Keep Ra6 sealing the 6th rank! Bring your King up to the 5th rank (Ke5, Kd5, or Kc5) to squeeze Black’s box.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Bring your King up to the 5th rank (Ke5, Kd5, or Kc5) to squeeze Black’s box!',
        };
      }

      // ======================================================================
      // BRANCH A FAMILY — 2. Ke5 (Junction 1 at stepIndex 7 -> Kd6 / Kc6 / Kb6)
      // ======================================================================
      if (branch.startsWith('branchA')) {
        if (ctx.stepIndex <= 6) {
          switch (ctx.stepIndex) {
            case 2:
              if (move.uci === 'e5d5') {
                return {
                  accepted: true,
                  praise:
                    '3. Kd5! Following Black’s King to keep firm control of the 5th rank.',
                  replyUci: 'c7b7',
                  replyPraise:
                    'Black steps to b7, attacking Ra6! Swing your Rook safely to the far side of rank 6 (Ra6→g6).',
                };
              }
              if (move.pieceType === 'rook') {
                return {
                  accepted: false,
                  coachTip:
                    'Ra6 isn’t attacked yet—follow Black’s King with Ke5→d5 to keep control of the 5th rank!',
                };
              }
              return {
                accepted: false,
                coachTip:
                  'Follow Black’s King to keep control of the 5th rank: play Ke5→d5!',
              };

            case 3:
              if (move.uci === 'a6g6') {
                return {
                  accepted: true,
                  praise:
                    '4. Rg6! Swinging the Rook to the far side of the 6th rank keeps it safe while keeping rank 6 sealed!',
                  replyUci: 'b7a7',
                  replyPraise:
                    'Black retreats to a7. Now close in on Black’s King with Kd5→c5!',
                };
              }
              return {
                accepted: false,
                coachTip:
                  "Your Rook on a6 is attacked by Black's King! Swing it safely to the far side of rank 6 (Rg6).",
              };

            case 4:
              if (move.uci === 'd5c5') {
                return {
                  accepted: true,
                  praise: '5. Kc5! Closing in on Black’s King along the 5th rank.',
                  replyUci: 'a7b7',
                  replyPraise:
                    'Black steps back to b7. Burn a waiting move on rank 6 (Rg6→f6) so Black must step across from your King!',
                };
              }
              return {
                accepted: false,
                coachTip:
                  'Keep Rg6 sealing rank 6 and close in on Black’s King with Kd5→c5!',
              };

            case 5:
              if (move.uci === 'g6f6') {
                return {
                  accepted: true,
                  praise:
                    '6. Rf6! Burning a waiting move along the 6th rank—now Black has to step right into Opposition!',
                  replyUci: 'b7c7',
                  replyPraise:
                    'Black stepped right into direct Opposition (Kc7 vs Kc5)! Push Rf6→f7+ to force Black onto the 8th rank!',
                };
              }
              if (move.pieceType === 'king') {
                return {
                  accepted: false,
                  coachTip:
                    'Black would keep sidestepping! Burn a waiting move on rank 6 (Rf6) so Black must step across from your King.',
                };
              }
              return {
                accepted: false,
                coachTip:
                  'Burn a waiting move along rank 6 with Rg6→f6 so Black must step across from your King!',
              };

            default:
              if (move.uci === 'f6f7') {
                return {
                  accepted: true,
                  praise:
                    '7. Rf7+! Direct Opposition check—Kc5 seals b6, c6, and d6, forcing Black onto the 8th rank!',
                  replyUci: 'c7d8',
                  replyPraise:
                    'Black is trapped on the back rank! Step your King up to the 6th rank (Kb6, Kc6, or Kd6) to close the box.',
                };
              }
              return {
                accepted: false,
                coachTip:
                  'You have direct Opposition (Kc5 vs Kc7)! Push Rf6→f7+ to force Black onto the 8th rank!',
              };
          }
        }

        // Shared 6th-Rank Junction 1 (Move 8: Kb6 | Kc6 | Kd6)
        if (ctx.stepIndex === 7) {
          return evalJunction1Move84('branchA', moveNum, rf, move);
        }

        if (branch === 'branchA_c6') {
          return evalKingsidePursuitTail84(ctx.stepIndex - 8, moveNum, rf, move);
        }

        if (branch === 'branchA_b6') {
          if (ctx.stepIndex === 8) {
            if (move.uci === 'b6c6') {
              return {
                accepted: true,
                praise:
                  '9. Kc6! Stepping into Direct Opposition against Kc8 on the 6th rank!',
                replyUci: 'c8b8',
                replyPraise: `Black dodges out of Opposition to b8! Burn a Rook waiting move on rank 7 (slide R${rf}7 to ${formatWaitingRank7Options(rf)}).`,
              };
            }
            if (move.pieceType === 'rook' && move.toRow === 0) {
              return {
                accepted: false,
                coachTip:
                  'Not mate yet—leaving rank 7 lets Black escape to b7 or d7! Step into Direct Opposition with Kb6→c6 first.',
              };
            }
            return {
              accepted: false,
              coachTip:
                'Step directly across from Kc8 into Direct Opposition with Kb6→c6!',
            };
          }
          return evalQueensideWaitTail84(
            ctx.stepIndex - 9,
            moveNum,
            rook,
            rf,
            move,
          );
        }

        return evalKd6Tail84(ctx.stepIndex - 8, moveNum, rf, move);
      }

      // ======================================================================
      // BRANCH B FAMILY — 2. Kd5 (Junction 1 at stepIndex 5 -> Kd6 / Kc6 / Kb6)
      // ======================================================================
      if (branch.startsWith('branchB')) {
        if (ctx.stepIndex <= 4) {
          switch (ctx.stepIndex) {
            case 2:
              if (move.uci === 'd5c5') {
                return {
                  accepted: true,
                  praise:
                    '3. Kc5! Following Black’s King to claim direct Opposition on the 5th rank!',
                  replyUci: 'c7b7',
                  replyPraise:
                    'Black steps to b7, attacking Ra6! Swing your Rook safely to the far side of rank 6 (Rf6, Rg6, or Rh6).',
                };
              }
              if (move.pieceType === 'rook') {
                return {
                  accepted: false,
                  coachTip:
                    'Ra6 isn’t attacked yet—keep rank 6 sealed and follow Black’s King with Kd5→c5!',
                };
              }
              return {
                accepted: false,
                coachTip:
                  'Follow Black’s King along the 5th rank with Kd5→c5 to claim Opposition!',
              };

            case 3: {
              if (
                move.uci === 'a6f6' ||
                move.uci === 'a6g6' ||
                move.uci === 'a6h6'
              ) {
                const destFile = fileLetter(move.toCol);
                return {
                  accepted: true,
                  praise: `4. ${move.san}! Swinging safely away from Kb7 while keeping the 6th rank sealed!`,
                  replyUci: 'b7c7',
                  replyPraise: `Black stepped right into Opposition against Kc5! Slide your Rook straight up (R${destFile}6→${destFile}7+) for Opposition check!`,
                };
              }
              if (move.pieceType === 'king') {
                return {
                  accepted: false,
                  coachTip:
                    "Your Rook on a6 is attacked by Black's King on b7! Swing it safely to the far side of rank 6 (Rf6, Rg6, or Rh6).",
                };
              }
              if (move.uci === 'a6a7') {
                return {
                  accepted: false,
                  coachTip:
                    "Careful—Black's King on b7 would capture an undefended Rook on a7! Swing safely to Rf6, Rg6, or Rh6.",
                };
              }
              if (move.uci === 'a6b6' || move.uci === 'a6c6') {
                return {
                  accepted: false,
                  coachTip:
                    "Too close—Black's King on b7 can capture your Rook there! Swing safely to Rf6, Rg6, or Rh6.",
                };
              }
              if (move.uci === 'a6d6' || move.uci === 'a6e6') {
                return {
                  accepted: false,
                  coachTip:
                    'Give yourself more room away from Kb7! Swing your Rook to the far side of rank 6 (Rf6, Rg6, or Rh6).',
                };
              }
              return {
                accepted: false,
                coachTip:
                  'Keep rank 6 sealed and swing your Rook safely away from Kb7—play Rf6, Rg6, or Rh6!',
              };
            }

            default: {
              const expectedCheckUci = `${rf}6${rf}7`;
              if (move.uci === expectedCheckUci) {
                return {
                  accepted: true,
                  praise: `5. ${move.san}! Direct Opposition check—Kc5 seals b6, c6, and d6, forcing Black onto the 8th rank!`,
                  replyUci: 'c7d8',
                  replyPraise:
                    'Black is trapped on the back rank! Step your King up to the 6th rank (Kb6, Kc6, or Kd6) to close the box.',
                };
              }
              return {
                accepted: false,
                coachTip: `You have direct Opposition (Kc5 vs Kc7)! Slide your Rook straight up (R${rf}6→${rf}7+) to force Black onto the 8th rank!`,
              };
            }
          }
        }

        // Shared 6th-Rank Junction 1 (Move 6: Kb6 | Kc6 | Kd6)
        if (ctx.stepIndex === 5) {
          return evalJunction1Move84('branchB', moveNum, rf, move);
        }

        if (branch === 'branchB_c6') {
          return evalKingsidePursuitTail84(ctx.stepIndex - 6, moveNum, rf, move);
        }

        if (branch === 'branchB_b6') {
          if (ctx.stepIndex === 6) {
            if (move.uci === 'b6c6') {
              return {
                accepted: true,
                praise:
                  '7. Kc6! Stepping into Direct Opposition against Kc8 on the 6th rank!',
                replyUci: 'c8b8',
                replyPraise: `Black dodges out of Opposition to b8! Burn a Rook waiting move on rank 7 (slide R${rf}7 to ${formatWaitingRank7Options(rf)}).`,
              };
            }
            if (move.pieceType === 'rook' && move.toRow === 0) {
              return {
                accepted: false,
                coachTip:
                  'Not mate yet—leaving rank 7 lets Black escape to b7 or d7! Step into Direct Opposition with Kb6→c6 first.',
              };
            }
            return {
              accepted: false,
              coachTip:
                'Step directly across from Kc8 into Direct Opposition with Kb6→c6!',
            };
          }
          return evalQueensideWaitTail84(
            ctx.stepIndex - 7,
            moveNum,
            rook,
            rf,
            move,
          );
        }

        return evalKd6Tail84(ctx.stepIndex - 6, moveNum, rf, move);
      }

      // ======================================================================
      // BRANCH C FAMILY — 2. Kc5 (Junction 2 at stepIndex 4 -> Kc6 / Kd6 / Kb6)
      // ======================================================================
      if (ctx.stepIndex === 2) {
        if (move.uci === 'a6a7') {
          return {
            accepted: true,
            praise:
              '3. Ra7+! Immediate Opposition Check—Kc5 seals b6, c6, and d6, forcing Black straight onto the 8th rank!',
            replyUci: 'c7b8',
            replyPraise:
              'Black attacks Ra7 from b8! Swing your Rook safely to the far side of rank 7 (Rf7, Rg7, or Rh7).',
          };
        }
        if (move.pieceType === 'king') {
          return {
            accepted: false,
            coachTip:
              'You already have direct Opposition (Kc5 vs Kc7)! Push Ra6→a7+ right away to force Black onto the 8th rank.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Deliver the Immediate Opposition Check with Ra6→a7+! Kc5 seals b6, c6, and d6.',
        };
      }

      if (ctx.stepIndex === 3) {
        if (
          move.uci === 'a7f7' ||
          move.uci === 'a7g7' ||
          move.uci === 'a7h7'
        ) {
          return {
            accepted: true,
            praise: `4. ${move.san}! Swinging safely to the far side of rank 7 while keeping Black trapped on rank 8!`,
            replyUci: 'b8c8',
            replyPraise:
              'Your Rook is safe on rank 7! Step your King up to the 6th rank (Kb6, Kc6, or Kd6) to close in on Black’s King.',
          };
        }
        if (move.pieceType === 'king') {
          return {
            accepted: false,
            coachTip:
              "Watch out—Black's King on b8 is attacking your Rook on a7! Swing your Rook safely to the far side of rank 7 (Rf7, Rg7, or Rh7).",
          };
        }
        if (move.uci === 'a7a8') {
          return {
            accepted: false,
            coachTip:
              "Careful—Black's King on b8 would capture an undefended Rook on a8! Swing safely to Rf7, Rg7, or Rh7 instead.",
          };
        }
        if (move.uci === 'a7b7' || move.uci === 'a7c7') {
          return {
            accepted: false,
            coachTip:
              "Too close—Black's King on b8 can capture your Rook there! Swing all the way to the far side of rank 7 (Rf7, Rg7, or Rh7).",
          };
        }
        if (move.uci === 'a7d7' || move.uci === 'a7e7') {
          return {
            accepted: false,
            coachTip:
              "Too close to Black's King on b8—keep maximum room on the far side of rank 7! Play Rf7, Rg7, or Rh7.",
          };
        }
        return {
          accepted: false,
          coachTip:
            'Keep rank 7 sealed and swing your Rook safely away from Kb8—play Rf7, Rg7, or Rh7!',
        };
      }

      // Shared 6th-Rank Junction 2 (Move 5: Kb6 | Kc6 | Kd6 vs Black Kc8)
      if (ctx.stepIndex === 4) {
        if (move.uci === 'c5c6') {
          return {
            accepted: true,
            praise:
              '5. Kc6! Stepping directly across into Opposition against Kc8 on the 6th rank!',
            replyUci: 'c8b8',
            replyPraise: `Black dodges out of Opposition to b8! Burn a Rook waiting move on rank 7 (slide R${rf}7 to ${formatWaitingRank7Options(rf)}).`,
            nextBranchId: 'branchC_c6',
          };
        }
        if (move.uci === 'c5d6') {
          return {
            accepted: true,
            praise:
              '5. Kd6! Fast queenside squeeze—Black avoids Kd8 (which allows instant mate!) and retreats to b8.',
            replyUci: 'c8b8',
            replyPraise:
              'Black retreated to b8! Herd Black straight into the a8 corner with Kd6→c6—no waiting move needed!',
            nextBranchId: 'branchC_d6',
          };
        }
        if (move.uci === 'c5b6') {
          return {
            accepted: true,
            praise:
              '5. Kb6! Stepping up diagonally—Black flees right away from the a8 corner to d8!',
            replyUci: 'c8d8',
            replyPraise:
              'Black fled right to d8! Pursue Black’s King along the 6th rank with Kb6→c6!',
            nextBranchId: 'branchC_b6',
          };
        }
        if (move.pieceType === 'rook' && move.toRow === 0) {
          return {
            accepted: false,
            coachTip:
              'Not mate yet—leaving rank 7 lets Black escape to c7! Step your King up to the 6th rank (Kb6, Kc6, or Kd6) first.',
          };
        }
        if (move.pieceType === 'rook') {
          return {
            accepted: false,
            coachTip:
              'Your Rook is already safe sealing rank 7! Step your King up to the 6th rank (Kb6, Kc6, or Kd6) to close in on Black’s King.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Your Rook is safe on rank 7! Step your King up to the 6th rank (Kb6, Kc6, or Kd6) to close in on Black’s King.',
        };
      }

      // Branch C -> Kd6 (Fast 8-Move Queenside Squeeze)
      if (branch === 'branchC_d6') {
        if (ctx.stepIndex === 5) {
          if (move.uci === 'd6c6') {
            return {
              accepted: true,
              praise:
                '6. Kc6! Driving Black straight into the a8 corner—no waiting move needed!',
              replyUci: 'b8a8',
              replyPraise:
                'Black is cornered on a8! Step Kc6→b6 to seal a7 and b7 (leaving b8 as Black’s only legal move—no stalemate!).',
            };
          }
          if (move.pieceType === 'rook' && move.toRow === 0) {
            return {
              accepted: false,
              coachTip:
                'Not mate yet—leaving rank 7 lets Black escape to a7 or c7! Drive Black into the corner with Kd6→c6 first.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Keep your Rook sealing rank 7 and step Kd6→c6 to drive Black into the a8 corner!',
          };
        }
        if (ctx.stepIndex === 6) {
          if (move.uci === 'c6b6') {
            return {
              accepted: true,
              praise:
                '7. Kb6! Sealing a7 and b7 while leaving b8 as Black’s ONLY legal move—zero stalemate!',
              replyUci: 'a8b8',
              replyPraise: `Black is forced directly across from Kb6! Slide R${rf}7→${rf}8# for Checkmate!`,
            };
          }
          if (move.pieceType === 'rook' && move.toRow === 0) {
            return {
              accepted: false,
              coachTip:
                'Not mate yet—leaving rank 7 lets Black escape to a7! Step Kc6→b6 first to seal a7 and force Kb8.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Step Kc6→b6 to seal a7 and b7 and leave b8 as Black’s only legal move (no stalemate!).',
          };
        }
        const expectedMateUci = `${rf}7${rf}8`;
        if (move.uci === expectedMateUci || move.isCheckmate) {
          return {
            accepted: true,
            isComplete: true,
            praise: `8. ${move.san} — Checkmate! Fast 8-move queenside squeeze—Kb6 seals a7, b7, and c7 while R${rf}8 finishes on the 8th rank!`,
          };
        }
        return {
          accepted: false,
          coachTip: `Kb6 seals a7, b7, and c7! Slide your Rook straight up (R${rf}7→${rf}8#) for Back-Rank Checkmate!`,
        };
      }

      // Branch C -> Kb6 (Pursuit Across the Board -> merges cleanly into Kingside Pursuit Tail!)
      if (branch === 'branchC_b6') {
        if (ctx.stepIndex === 5) {
          if (move.uci === 'b6c6') {
            return {
              accepted: true,
              praise:
                '6. Kc6! Pursuing Black’s King along the 6th rank—herding Black toward the kingside!',
              replyUci: 'd8e8',
              replyPraise:
                rf === 'f'
                  ? 'Black steps to e8, attacking Rf7! Swing your Rook safely to the far queenside (Rf7→a7) while keeping rank 7 sealed.'
                  : `Black steps to e8 toward R${rf}7! Swing your Rook safely to the far queenside (R${rf}7→a7) while keeping rank 7 sealed.`,
            };
          }
          if (move.pieceType === 'rook' && move.toRow === 0) {
            return {
              accepted: false,
              coachTip:
                'Not mate yet—leaving rank 7 lets Black escape to c7 or e7! Pursue along rank 6 with Kb6→c6 first.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Keep your Rook sealing rank 7 and pursue Black’s King along rank 6 with Kb6→c6!',
          };
        }
        return evalKingsidePursuitTail84(ctx.stepIndex - 6, moveNum, rf, move);
      }

      // Branch C -> Kc6 (Existing 8-Move Direct Opposition + Waiting Move)
      return evalQueensideWaitTail84(
        ctx.stepIndex - 5,
        moveNum,
        rook,
        rf,
        move,
      );
    },
    getHint: (ctx, legalMoves) => {
      const branch = ctx.branchId ?? 'root';
      const rook = findWhiteRook(ctx.board);
      const rf = rook ? fileLetter(rook.col) : 'g';
      const moveNum = ctx.stepIndex + 1;

      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['a4a6'],
          'Hint: Play 1. Ra6+ (Ra4→a6+) to cut off the 6th rank with check!',
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['d4c5', 'd4d5', 'd4e5'],
          'Hint: Play 2. Kc5 (Kd4→c5) for the shortest 8-move Opposition line—Kd5 and Ke5 are also accepted!',
        );
      }

      // Branch A family
      if (branch.startsWith('branchA')) {
        if (ctx.stepIndex <= 6) {
          const hintsA: Record<number, {uci: string; msg: string}> = {
            2: {
              uci: 'e5d5',
              msg: 'Hint: Play 3. Kd5 (Ke5→d5) to follow Black’s King along rank 5!',
            },
            3: {
              uci: 'a6g6',
              msg: 'Hint: Play 4. Rg6 (Ra6→g6) to swing your attacked Rook safely across rank 6!',
            },
            4: {
              uci: 'd5c5',
              msg: 'Hint: Play 5. Kc5 (Kd5→c5) to close in on Black’s King!',
            },
            5: {
              uci: 'g6f6',
              msg: 'Hint: Play 6. Rf6 (Rg6→f6) to burn a waiting move on rank 6!',
            },
            6: {
              uci: 'f6f7',
              msg: 'Hint: Play 7. Rf7+ (Rf6→f7+) to force Black onto the 8th rank!',
            },
          };
          const h = hintsA[ctx.stepIndex];
          return pickHintFromPriority(legalMoves, [h.uci], h.msg);
        }
        if (ctx.stepIndex === 7) {
          return pickHintFromPriority(
            legalMoves,
            ['c5b6', 'c5d6', 'c5c6'],
            'Hint: Play 8. Kb6 (Kc5→b6) for the shortest finish—Kd6 (Direct Opposition) and Kc6 are also accepted!',
          );
        }
        if (branch === 'branchA_c6') {
          return hintKingsidePursuitTail84(
            ctx.stepIndex - 8,
            moveNum,
            rf,
            legalMoves,
          );
        }
        if (branch === 'branchA_b6') {
          if (ctx.stepIndex === 8) {
            return pickHintFromPriority(
              legalMoves,
              ['b6c6'],
              'Hint: Play 9. Kc6 (Kb6→c6) to step into Direct Opposition against Kc8!',
            );
          }
          return hintQueensideWaitTail84(
            ctx.stepIndex - 9,
            moveNum,
            rf,
            legalMoves,
          );
        }
        return hintKd6Tail84(ctx.stepIndex - 8, moveNum, rf, legalMoves);
      }

      // Branch B family
      if (branch.startsWith('branchB')) {
        if (ctx.stepIndex <= 4) {
          switch (ctx.stepIndex) {
            case 2:
              return pickHintFromPriority(
                legalMoves,
                ['d5c5'],
                'Hint: Play 3. Kc5 (Kd5→c5) to follow Black’s King and claim Opposition!',
              );
            case 3:
              return pickHintFromPriority(
                legalMoves,
                ['a6g6', 'a6f6', 'a6h6'],
                'Hint: Play 4. Rg6 (Ra6→g6) to swing safely away from Kb7—Rf6 and Rh6 also work!',
              );
            default:
              return pickHintFromPriority(
                legalMoves,
                [`${rf}6${rf}7`],
                `Hint: Play 5. R${rf}7+ (R${rf}6→${rf}7+) to force Black onto the 8th rank!`,
              );
          }
        }
        if (ctx.stepIndex === 5) {
          return pickHintFromPriority(
            legalMoves,
            ['c5b6', 'c5d6', 'c5c6'],
            'Hint: Play 6. Kb6 (Kc5→b6) for the shortest finish—Kd6 (Direct Opposition) and Kc6 are also accepted!',
          );
        }
        if (branch === 'branchB_c6') {
          return hintKingsidePursuitTail84(
            ctx.stepIndex - 6,
            moveNum,
            rf,
            legalMoves,
          );
        }
        if (branch === 'branchB_b6') {
          if (ctx.stepIndex === 6) {
            return pickHintFromPriority(
              legalMoves,
              ['b6c6'],
              'Hint: Play 7. Kc6 (Kb6→c6) to step into Direct Opposition against Kc8!',
            );
          }
          return hintQueensideWaitTail84(
            ctx.stepIndex - 7,
            moveNum,
            rf,
            legalMoves,
          );
        }
        return hintKd6Tail84(ctx.stepIndex - 6, moveNum, rf, legalMoves);
      }

      // Branch C family
      if (ctx.stepIndex === 2) {
        return pickHintFromPriority(
          legalMoves,
          ['a6a7'],
          'Hint: Play 3. Ra7+ (Ra6→a7+) for an immediate Opposition check!',
        );
      }
      if (ctx.stepIndex === 3) {
        return pickHintFromPriority(
          legalMoves,
          ['a7g7', 'a7f7', 'a7h7'],
          'Hint: Play 4. Rg7 (Ra7→g7) to swing safely away from Kb8—Rf7 and Rh7 also work!',
        );
      }
      if (ctx.stepIndex === 4) {
        return pickHintFromPriority(
          legalMoves,
          ['c5c6', 'c5d6', 'c5b6'],
          'Hint: Play 5. Kc6 (Kc5→c6) for Direct Opposition—Kd6 (fast 8-move squeeze) and Kb6 are also accepted!',
        );
      }
      if (branch === 'branchC_d6') {
        if (ctx.stepIndex === 5) {
          return pickHintFromPriority(
            legalMoves,
            ['d6c6'],
            'Hint: Play 6. Kc6 (Kd6→c6) to drive Black into the a8 corner!',
          );
        }
        if (ctx.stepIndex === 6) {
          return pickHintFromPriority(
            legalMoves,
            ['c6b6'],
            'Hint: Play 7. Kb6 (Kc6→b6) to seal a7 & b7 and force Black onto b8!',
          );
        }
        return pickHintFromPriority(
          legalMoves,
          [`${rf}7${rf}8`],
          `Hint: Play 8. R${rf}8# (R${rf}7→${rf}8#) for Back-Rank Checkmate!`,
        );
      }
      if (branch === 'branchC_b6') {
        if (ctx.stepIndex === 5) {
          return pickHintFromPriority(
            legalMoves,
            ['b6c6'],
            'Hint: Play 6. Kc6 (Kb6→c6) to pursue Black’s King along the 6th rank!',
          );
        }
        return hintKingsidePursuitTail84(
          ctx.stepIndex - 6,
          moveNum,
          rf,
          legalMoves,
        );
      }
      return hintQueensideWaitTail84(
        ctx.stepIndex - 5,
        moveNum,
        rf,
        legalMoves,
      );
    },
  },

  // --------------------------------------------------------------------------
  // 8-5 · King + Queen: Box to Knight's-Move Setup (FEN: 8/8/3k4/8/Q2K4/8/8/8)
  // Exact 8-move sequence mirroring 8-4's starting squares
  // --------------------------------------------------------------------------
  '8-5': {
    id: '8-5',
    code: '8-5',
    title: "King + Queen: Box to Knight's Move",
    category: 'King + Queen',
    playerSide: 'white',
    motto:
      'Same starting squares as 8-4—feel the Queen’s extra power! Skip waiting moves with diagonal Qe6+, trap with Qd7 a Knight’s jump away, and finish Qg7#!',
    objective:
      'Start like 8-4 (1. Qa6+), squeeze with Kc5–Kd5, use diagonal Qe6+ and the Qd7 Knight’s-move trap, walk Ke6–Kf6, and mate with 8. Qg7#.',
    totalSteps: 8,
    checklist: [
      'Cut off rank 6 with check (1. Qa6+)',
      'Squeeze box with King (2–3. Kc5, Kd5)',
      'Queen diagonal check (4. Qe6+)',
      'Knight’s-move trap (5. Qd7)',
      'Walk King & mate (6–8. Ke6–Kf6–Qg7#)',
    ],
    getChecklistIndex: (stepIndex) => {
      if (stepIndex === 0) return 0;
      if (stepIndex <= 2) return 1;
      if (stepIndex === 3) return 2;
      if (stepIndex === 4) return 3;
      if (stepIndex <= 7) return 4;
      return 5;
    },
    stepPrompts: [
      'Exact same starting squares as 8-4! Cut off the 6th rank with check (Qa4→a6+), just like King + Rook.',
      'Black stepped to c7. Advance your King to c5 (Kd4→c5) to squeeze Black’s box!',
      'Black stepped to d7. Keep your King closely aligned with Kc5→d5!',
      'Black dodged to e7! Use your Queen’s diagonal support from Kd5 to jump straight to Qe6+!',
      'Black retreated to f8! Place your Queen a Knight’s jump away (Qe6→d7) to seal rank 7 with zero stalemate risk.',
      'Black stepped to g8. Leave Qd7 in place (avoiding stalemate!) and walk your King in with Kd5→e6.',
      'Black backed into the corner (Kh8). Step Ke6→f6 to defend g7 while leaving g8 open (no stalemate!).',
      'Black is forced back to g8 and Kf6 defends g7! Slide Qd7→g7# for Checkmate!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'd4', hasMoved: true},
        {color: 'white', type: 'queen', sq: 'a4', hasMoved: true},
        {color: 'black', type: 'king', sq: 'd6', hasMoved: true},
      ],
    },
    initialMoves: [],
    isCheckmateLesson: true,
    showKingBox: true,
    showKnightDistanceCue: true,
    knightCueMinStep: 4,
    evaluateMove: (ctx, move) => {
      switch (ctx.stepIndex) {
        case 0:
          if (move.uci === 'a4a6') {
            return {
              accepted: true,
              praise:
                '1. Qa6+! Cutting off the 6th rank with check—just like King + Rook in 8-4!',
              replyUci: 'd6c7',
              replyPraise:
                'Black retreats to c7. Advance your King with Kd4→c5 to squeeze Black’s box!',
            };
          }
          if (move.isStalemate) {
            return {
              accepted: false,
              coachTip:
                'Stalemate trap! Slide Qa4→a6+ instead to cut off the 6th rank cleanly with check.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Start just like King + Rook! Slide Qa4→a6+ to cut off the 6th rank with check.',
          };

        case 1:
          if (move.uci === 'd4c5') {
            return {
              accepted: true,
              praise:
                '2. Kc5! Advancing your King to squeeze Black’s box along the 5th rank.',
              replyUci: 'c7d7',
              replyPraise:
                'Black steps to d7. Keep your King closely aligned with Kc5→d5!',
            };
          }
          if (move.pieceType === 'queen') {
            return {
              accepted: false,
              coachTip:
                'Keep Qa6 sealing rank 6! Advance your King with Kd4→c5 to squeeze Black’s box.',
            };
          }
          return {
            accepted: false,
            coachTip: 'Advance your King to c5 (Kd4→c5) to squeeze Black’s box!',
          };

        case 2:
          if (move.uci === 'c5d5') {
            return {
              accepted: true,
              praise:
                '3. Kd5! Keeping your King closely aligned with Black’s King.',
              replyUci: 'd7e7',
              replyPraise:
                'Black dodges away to e7! Feel the Queen Advantage—use diagonal support from Kd5 and jump straight to Qa6→e6+!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Keep your King closely aligned with Black’s King—play Kc5→d5!',
          };

        case 3:
          if (move.uci === 'a6e6') {
            return {
              accepted: true,
              praise:
                '4. Qe6+! Queen Advantage—unlike the Rook (which had to burn waiting moves), your Queen uses diagonal support from Kd5 to check straight on e6!',
              replyUci: 'e7f8',
              replyPraise:
                'Black is forced onto the back rank (Kf8)! Set the Knight’s-Move Trap with Qe6→d7 to seal rank 7 with zero stalemate risk.',
            };
          }
          if (move.pieceType === 'king') {
            return {
              accepted: false,
              coachTip:
                'No need to chase or burn waiting moves! Use your Queen’s diagonal support from Kd5 and jump straight to Qa6→e6+!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Use the Queen Advantage! Jump Qa6→e6+ with check, defended diagonally by Kd5!',
          };

        case 4:
          if (move.uci === 'e6d7') {
            return {
              accepted: true,
              praise:
                '5. Qd7! Knight’s-Move Trap—a Knight’s jump from Kf8, sealing the entire 7th rank with zero stalemate risk!',
              replyUci: 'f8g8',
              replyPraise:
                'Black steps to g8. Leave Qd7 in place (avoiding stalemate!) and walk your King in with Kd5→e6.',
            };
          }
          if (move.isStalemate) {
            return {
              accepted: false,
              coachTip: `Stalemate trap! Playing ${move.san} leaves Black with no legal moves and no check (a draw)! Play Qe6→d7 to set the Knight’s-Move Trap safely.`,
            };
          }
          if (move.uci === 'e6f7') {
            return {
              accepted: false,
              coachTip:
                'Your King on d5 doesn’t defend f7 yet! Play Qe6→d7 (a Knight’s jump from Kf8) to seal rank 7 safely.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Set the Knight’s-Move Trap! Slide Qe6→d7 to stand a Knight’s jump from Kf8 and seal the 7th rank.',
          };

        case 5:
          if (move.uci === 'd5e6') {
            return {
              accepted: true,
              praise:
                '6. Ke6! Leaving Qd7 in place avoids stalemate while your King walks in!',
              replyUci: 'g8h8',
              replyPraise:
                'Black retreats to h8. Step Ke6→f6 to defend g7 while leaving g8 open (no stalemate!).',
            };
          }
          if (move.isStalemate) {
            return {
              accepted: false,
              coachTip: `Stalemate trap! Playing ${move.san} leaves Black with no legal moves and no check (a draw)! Leave Qd7 still and walk your King up (Kd5→e6).`,
            };
          }
          if (move.pieceType === 'queen') {
            return {
              accepted: false,
              coachTip:
                'Leave your Queen on d7 to avoid stalemate—walk your King in with Kd5→e6!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Leave the Queen on d7 (avoiding stalemate!) and walk your King in with Kd5→e6!',
          };

        case 6:
          if (move.uci === 'e6f6') {
            return {
              accepted: true,
              praise:
                '7. Kf6! Defending g7 while leaving g8 open—zero stalemate!',
              replyUci: 'h8g8',
              replyPraise:
                'Black is forced onto g8 and Kf6 guards g7! Slide Qd7→g7# for Checkmate!',
            };
          }
          if (move.isStalemate) {
            return {
              accepted: false,
              coachTip: `Stalemate trap! Playing ${move.san} leaves Black on h8 with no legal moves and no check (a draw)! Step Ke6→f6 instead.`,
            };
          }
          if (move.uci === 'd7g7') {
            return {
              accepted: false,
              coachTip:
                'Your King on e6 isn’t defending g7 yet—Black would capture your Queen! Step Ke6→f6 first.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Step up to defend g7 while leaving g8 open (no stalemate!): play Ke6→f6!',
          };

        default:
          if (move.uci === 'd7g7' || move.isCheckmate) {
            return {
              accepted: true,
              praise:
                '8. Qg7# — Checkmate! Supported by Kf6—5 moves faster than King + Rook thanks to Qe6+ and the Qd7 Knight’s-Move setup you’ll master next in 8-6!',
            };
          }
          if (move.isStalemate) {
            return {
              accepted: false,
              coachTip: `Stalemate trap! Playing ${move.san} leaves Black with no legal moves and no check (a draw)! Deliver Checkmate with Qd7→g7# instead.`,
            };
          }
          return {
            accepted: false,
            coachTip:
              'Deliver Checkmate smoothly! Slide Qd7→g7#—supported directly by your King on f6!',
          };
      }
    },
    getHint: (ctx, legalMoves) => {
      const hints: Array<{uci: string; msg: string}> = [
        {
          uci: 'a4a6',
          msg: 'Hint: Play 1. Qa6+ (Qa4→a6+) to cut off the 6th rank with check!',
        },
        {
          uci: 'd4c5',
          msg: 'Hint: Play 2. Kc5 (Kd4→c5) to advance your King and squeeze the box!',
        },
        {
          uci: 'c5d5',
          msg: 'Hint: Play 3. Kd5 (Kc5→d5) to keep your King aligned with Black’s King!',
        },
        {
          uci: 'a6e6',
          msg: 'Hint: Play 4. Qe6+ (Qa6→e6+) using diagonal support from Kd5!',
        },
        {
          uci: 'e6d7',
          msg: 'Hint: Play 5. Qd7 (Qe6→d7) to stand a Knight’s jump from Kf8 and seal rank 7!',
        },
        {
          uci: 'd5e6',
          msg: 'Hint: Play 6. Ke6 (Kd5→e6) while leaving Qd7 still to avoid stalemate!',
        },
        {
          uci: 'e6f6',
          msg: 'Hint: Play 7. Kf6 (Ke6→f6) to defend g7 while leaving g8 open!',
        },
        {
          uci: 'd7g7',
          msg: 'Hint: Play 8. Qg7# (Qd7→g7#) for Checkmate supported by Kf6!',
        },
      ];
      const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
      return pickHintFromPriority(legalMoves, [h.uci], h.msg);
    },
  },

  // --------------------------------------------------------------------------
  // 8-6 · King + Queen: Knight's Move Method (Tag: King + Queen)
  // --------------------------------------------------------------------------
  '8-6': {
    id: '8-6',
    code: '8-6',
    title: "King + Queen: Knight's Move Method",
    category: 'King + Queen',
    playerSide: 'white',
    motto:
      'Keep your Queen a Knight’s jump away to herd the enemy King fast—then STOP moving the Queen before stalemate and walk your King in!',
    objective:
      'Herd Black to the edge via Knight’s-move distance (Qc6 → Qd6 → Qe7), stop to avoid stalemate, march Ke6 → Kf6, and deliver Qg7#.',
    totalSteps: 6,
    checklist: [
      'Set Knight’s-move distance (Qc6)',
      'Mirror a Knight’s jump away (Qd6)',
      'Trap on edge—leave h8 open (Qe7)',
      'STOP Queen! Walk King in (Ke6)',
      'Support g7 without stalemate (Kf6)',
      'Deliver Checkmate (Qg7#)',
    ],
    stepPrompts: [
      'Place your Queen a Knight’s jump from Ke7 (Qb5→c6) to shrink Black’s space quickly!',
      'Black stepped right to f7. Mirror them 1 square right (Qc6→d6) to stay a Knight’s jump away!',
      'Black retreated to g8! Step Qd6→e7 (a Knight’s jump from Kg8) to trap Black on rank 8 while leaving h8 open.',
      'STOP moving the Queen—Qf7 or Qg6 would be Stalemate! Leave Qe7 pinned in place and walk your King up (Kd5→e6).',
      'Almost there! Step your King to f6 (Ke6→f6) to defend g7 while leaving h8 open (no stalemate!).',
      'Now g7 is safely defended by Kf6! Slide Qe7→g7# for Checkmate!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'd5', hasMoved: true},
        {color: 'white', type: 'queen', sq: 'b5', hasMoved: true},
        {color: 'black', type: 'king', sq: 'e7', hasMoved: true},
      ],
    },
    initialMoves: [],
    isCheckmateLesson: true,
    showKnightDistanceCue: true,
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'b5c6') {
          return {
            accepted: true,
            praise:
              '1. Qc6! A Knight’s jump away from Ke7—shrinking Black’s escape space rapidly!',
            replyUci: 'e7f7',
            replyPraise:
              'Black stepped right to f7. Copy their step with Qc6→d6 to stay a Knight’s jump away!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Set Knight’s-move distance from Ke7! Slide Qb5→c6 to shrink the box fast.',
        };
      }

      if (ctx.stepIndex === 1) {
        if (move.uci === 'c6d6') {
          return {
            accepted: true,
            praise:
              '2. Qd6! Mirroring Black’s step to stay exactly a Knight’s jump from Kf7!',
            replyUci: 'f7g8',
            replyPraise:
              'Black backed onto the edge (Kg8). Move Qd6→e7 to trap Black on rank 8 while leaving h8 open!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Mirror Black’s move! Slide Qc6→d6 to keep a Knight’s jump from Kf7.',
        };
      }

      if (ctx.stepIndex === 2) {
        if (move.uci === 'd6e7') {
          return {
            accepted: true,
            praise:
              '3. Qe7! Trapped on the 8th rank with h8 left open—NOT stalemate!',
            replyUci: 'g8h8',
            replyPraise:
              'STOP moving the Queen now to avoid stalemate! March your King up with Kd5→e6.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Keep the Knight’s jump! Play Qd6→e7 to seal rank 7 while leaving h8 open (no stalemate).',
        };
      }

      if (ctx.stepIndex === 3) {
        if (move.uci === 'd5e6') {
          return {
            accepted: true,
            praise:
              '4. Ke6! Smart—leaving Qe7 still while your King marches in avoids stalemate!',
            replyUci: 'h8g8',
            replyPraise:
              'Black toggles back to g8. Step Ke6→f6 to cover g7 while still leaving h8 open!',
          };
        }
        if (move.isStalemate || move.uci === 'e7f7') {
          return {
            accepted: false,
            coachTip:
              'Stalemate trap! Moving the Queen there leaves Black with no legal moves and no check (a draw)! Leave the Queen on e7 and march your King up (Ke6).',
          };
        }
        if (move.pieceType === 'queen') {
          return {
            accepted: false,
            coachTip:
              'STOP moving the Queen once Black is trapped on the edge—march your King in with Kd5→e6!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Leave the Queen on e7 and march your King closer with Kd5→e6!',
        };
      }

      if (ctx.stepIndex === 4) {
        if (move.uci === 'e6f6') {
          return {
            accepted: true,
            praise:
              '5. Kf6! Defending g7 while leaving h8 open—zero stalemate!',
            replyUci: 'g8h8',
            replyPraise:
              'Black is cornered on h8 and Kf6 guards g7. Deliver Checkmate with Qe7→g7#!',
          };
        }
        if (move.uci === 'e7g7') {
          return {
            accepted: false,
            coachTip:
              'Your King isn’t defending g7 yet—Black would capture your Queen! Step Ke6→f6 first.',
          };
        }
        if (move.isStalemate) {
          return {
            accepted: false,
            coachTip:
              'Stalemate trap! That leaves Black with no legal moves and no check (a draw). Step Ke6→f6 instead!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Step your King in to support g7 (Ke6→f6) while leaving h8 open!',
        };
      }

      if (move.uci === 'e7g7') {
        return {
          accepted: true,
          praise:
            '6. Qg7# — Checkmate! Defended by Kf6! While Knight’s Move is slightly faster, the Safe Box Method (8-5) is easier to remember and harder to accidentally stalemate!',
        };
      }
      if (move.isStalemate) {
        return {
          accepted: false,
          coachTip:
            'Stalemate trap! That leaves Black with 0 legal moves and no check (a draw)! Deliver Checkmate with Qe7→g7# instead!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Deliver Checkmate! Slide Qe7→g7#—supported directly by your King on f6.',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['b5c6'],
          'Hint: Play Qb5→c6 to stand a Knight’s jump away from Ke7!',
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['c6d6'],
          'Hint: Mirror Black right with Qc6→d6 (Knight’s jump from Kf7)!',
        );
      }
      if (ctx.stepIndex === 2) {
        return pickHintFromPriority(
          legalMoves,
          ['d6e7'],
          'Hint: Trap Black on rank 8 with Qd6→e7 (leaving h8 open)!',
        );
      }
      if (ctx.stepIndex === 3) {
        return pickHintFromPriority(
          legalMoves,
          ['d5e6'],
          'Hint: Leave Qe7 still to avoid stalemate—walk your King up with Kd5→e6!',
        );
      }
      if (ctx.stepIndex === 4) {
        return pickHintFromPriority(
          legalMoves,
          ['e6f6'],
          'Hint: Step Ke6→f6 to defend g7 while leaving h8 open!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['e7g7'],
        'Hint: Deliver Checkmate with Qe7→g7# (defended by Kf6)!',
      );
    },
  },

  // ==========================================================================
  // CHAPTER 9 — BASIC TACTICS (8 INTERACTIVE 8x8 SUB-LEVELS)
  // ==========================================================================

  // --------------------------------------------------------------------------
  // 9-1 · Hanging Pieces (Free Material & 2-vs-1) (Tag: Free Material)
  // --------------------------------------------------------------------------
  '9-1': {
    id: '9-1',
    code: '9-1',
    title: 'Hanging Pieces (Free Material & 2-vs-1)',
    category: 'Free Material',
    playerSide: 'white',
    motto:
      'Spot completely undefended pieces first—then in a 2-vs-1 capture, always lead with your lower-value piece!',
    objective:
      'Grab the undefended b5 Bishop first (Bxb5), then win e5 in a 2-vs-1 starting with your Knight (Nxe5 → Rxe5).',
    totalSteps: 3,
    checklist: [
      'Spot the undefended Bishop (1. Bxb5)',
      'Lead 2-vs-1 with lower-value piece (2. Nxe5)',
      'Recapture to win a clean piece (3. Rxe5)',
    ],
    stepPrompts: [
      'Scan both Black Bishops! One is completely undefended and eyeing your c4 Bishop—grab the free piece first!',
      'Now count attackers vs. defenders on Be5: 2 attackers (Nf3 + Re1) vs. 1 defender (Nc6). Capture with your lower-value piece first!',
      'Black recaptured 2... Nxe5! Cash in with your Rook (Re1×e5) to finish up two clean pieces!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'e1', hasMoved: true},
        {color: 'white', type: 'knight', sq: 'f3', hasMoved: true},
        {color: 'white', type: 'bishop', sq: 'c4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'c3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h2', hasMoved: false},
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'f8', hasMoved: true},
        {color: 'black', type: 'knight', sq: 'c6', hasMoved: true},
        {color: 'black', type: 'bishop', sq: 'b5', hasMoved: true},
        {color: 'black', type: 'bishop', sq: 'e5', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
      ],
    },
    initialMoves: [],
    isTacticsLesson: true,
    getTacticalCues: (ctx) => {
      if (ctx.stepIndex === 1) {
        return [
          {
            kind: 'defender',
            fromSq: 'c6',
            toSq: 'e5',
            highlightSqs: ['e5'],
            label: '1 DEF',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'c4b5') {
          return {
            accepted: true,
            praise:
              '1. Bxb5! Sharp eye—you grabbed the completely undefended Bishop while saving your own c4 Bishop!',
            replyUci: 'h7h6',
            replyPraise:
              'Black plays 1... h6. Now win Be5 (2 attackers vs. 1 defender): capture with your lower-value piece first!',
          };
        }
        if (move.uci === 'f3e5') {
          return {
            accepted: false,
            coachTip:
              'Spot the completely undefended Bishop on b5 first (Bxb5)—otherwise Black captures your c4 Bishop!',
          };
        }
        if (move.uci === 'e1e5') {
          return {
            accepted: false,
            coachTip:
              'Spot the completely undefended Bishop on b5 first (Bxb5)—otherwise Black captures your c4 Bishop!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Look for free material first! Black’s Bishop on b5 is completely undefended—capture it with Bc4×b5!',
        };
      }

      if (ctx.stepIndex === 1) {
        if (move.uci === 'f3e5') {
          return {
            accepted: true,
            praise:
              '2. Nxe5! Leading the 2-vs-1 capture with your lower-value Knight so your Rook stays safe for the recapture!',
            replyUci: 'c6e5',
            replyPraise:
              'Black recaptures 2... Nxe5. Now cash in with Re1×e5 to win a clean piece!',
          };
        }
        if (move.uci === 'e1e5') {
          return {
            accepted: false,
            coachTip:
              'Capture with your lower-value Knight first (Nxe5) so you win a full piece cleanly!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Count attackers vs. defenders on e5 (2 vs. 1)! Capture with your lower-value Knight first (Nf3×e5).',
        };
      }

      if (move.uci === 'e1e5') {
        return {
          accepted: true,
          praise:
            '3. Rxe5! Clean material win—first spotting the undefended hanging Bishop on b5, then winning the 2-vs-1 on e5 by leading with your Knight!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Cash in on the 2-vs-1! Recapture Black’s Knight on e5 with your Rook (Re1×e5).',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['c4b5'],
          'Hint: Capture the completely undefended Bishop on b5 first (Bc4×b5)!',
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['f3e5'],
          'Hint: In a 2-vs-1, lead with your lower-value piece—play Nf3×e5!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['e1e5'],
        'Hint: Cash in cleanly with Re1×e5!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 9-2 · Knight Fork (King + Queen) (Tag: Fork · Playing Black)
  // --------------------------------------------------------------------------
  '9-2': {
    id: '9-2',
    code: '9-2',
    title: 'Knight Fork (King + Queen)',
    category: 'Fork',
    playerSide: 'black',
    motto:
      'A Royal Knight Fork attacks King and Queen at the exact same moment—the King must step away, leaving the Queen behind!',
    objective:
      'As Black, leap Nf4→e2+ to fork White’s King and Queen simultaneously, then capture White’s Queen with Nxc3.',
    totalSteps: 2,
    checklist: [
      'Deliver the Royal Fork (1... Ne2+)',
      'Scoop up White’s Queen (2... Nxc3)',
    ],
    stepPrompts: [
      'You are playing Black (board flipped)! Find the safe L-shaped square where your f4 Knight attacks both Kg1 and Qc3 at the exact same time!',
      'Check forced White’s King to f1! Now scoop up White’s Queen with Ne2×c3!',
    ],
    initialPosition: {
      turn: 'black',
      pieces: [
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'knight', sq: 'f4', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'd8', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'queen', sq: 'c3', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'b1', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h2', hasMoved: false},
      ],
    },
    initialMoves: [],
    isTacticsLesson: true,
    getTacticalCues: (ctx) => {
      if (ctx.stepIndex >= 1) {
        return [
          {
            kind: 'fork',
            fromSq: 'e2',
            toSq: 'g1',
            highlightSqs: ['g1', 'c3'],
          },
          {
            kind: 'fork',
            fromSq: 'e2',
            toSq: 'c3',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'f4e2') {
          return {
            accepted: true,
            praise:
              '1... Ne2+! Classic Royal Knight Fork—attacking Kg1 and Qc3 at the exact same time!',
            replyUci: 'g1f1',
            replyPraise:
              'White’s King is forced out of check (2. Kf1). Now scoop up the Queen with Ne2×c3!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Look for a Royal Knight Fork! Jump Nf4→e2+ to check Kg1 and attack Qc3 at the same time.',
        };
      }

      if (move.uci === 'e2c3') {
        return {
          accepted: true,
          praise:
            '2... Nxc3! Winning White’s Queen cleanly with a textbook Royal Knight Fork!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Cash in on your Royal Fork! Capture White’s Queen with Ne2×c3.',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['f4e2'],
          'Hint: Deliver the Royal Fork with Nf4→e2+ (attacking Kg1 and Qc3)!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['e2c3'],
        'Hint: Scoop up White’s Queen cleanly with Ne2×c3!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 9-3 · Pawn Fork (Double Attack) (Tag: Fork)
  // --------------------------------------------------------------------------
  '9-3': {
    id: '9-3',
    code: '9-3',
    title: 'Pawn Fork (Double Attack)',
    category: 'Fork',
    playerSide: 'white',
    motto:
      'Even a humble Pawn can deliver a devastating Double Attack—forking two pieces so only one can escape!',
    objective:
      'Push your supported center pawn (1. e5) to fork Black’s Bd6 and Nf6, then capture the trapped Knight (2. exf6).',
    totalSteps: 2,
    checklist: [
      'Push center Pawn Fork (1. e5)',
      'Capture the trapped Knight (2. exf6)',
    ],
    stepPrompts: [
      'Your e4 pawn is safely backed up by d4 and Re1! Advance it one square to attack two Black pieces at once.',
      'Black rescued the Bishop with 1... Be7—now capture the trapped Knight on f6 with your e5 pawn!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'e1', hasMoved: true},
        {color: 'white', type: 'knight', sq: 'c3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'c2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'd4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'e4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h2', hasMoved: false},
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'f8', hasMoved: true},
        {color: 'black', type: 'knight', sq: 'f6', hasMoved: true},
        {color: 'black', type: 'bishop', sq: 'd6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'c7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
      ],
    },
    initialMoves: [],
    isTacticsLesson: true,
    getTacticalCues: (ctx) => {
      if (ctx.stepIndex >= 1) {
        return [
          {
            kind: 'fork',
            fromSq: 'e5',
            toSq: 'd6',
            highlightSqs: ['d6', 'f6'],
          },
          {
            kind: 'fork',
            fromSq: 'e5',
            toSq: 'f6',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'e4e5') {
          return {
            accepted: true,
            praise:
              '1. e5! Classic center Pawn Fork—safely supported by d4 and Re1 while attacking Bd6 and Nf6 at once!',
            replyUci: 'd6e7',
            replyPraise:
              'Black rescues the Bishop (1... Be7), leaving Nf6 behind! Capture the Knight with e5×f6!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Look for a Pawn Fork! Push e4→e5 (supported by d4 & Re1) to attack both Bd6 and Nf6 at the same time.',
        };
      }

      if (move.uci === 'e5f6') {
        return {
          accepted: true,
          praise:
            '2. exf6! Winning a clean minor piece with a humble Pawn thanks to the Double Attack!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Finish the Pawn Fork! Capture Black’s trapped Knight with e5×f6.',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['e4e5'],
          'Hint: Push e4→e5 to fork both Bd6 and Nf6 at once!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['e5f6'],
        'Hint: Capture the trapped Knight cleanly with e5×f6!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 9-4 · Absolute Pin & Pile Up (Tag: Pin · Playing Black)
  // --------------------------------------------------------------------------
  '9-4': {
    id: '9-4',
    code: '9-4',
    title: 'Absolute Pin & Pile Up',
    category: 'Pin',
    playerSide: 'black',
    motto:
      'An Absolute Pin freezes a piece directly to the King—pile up on the pinned piece with a lowly pawn to win material!',
    objective:
      'As Black, pin Nd2 to Ke1 with 1... Ba5, pile up with your pawn (2... c3), and cash in with 3... cxd2+!',
    totalSteps: 3,
    checklist: [
      'Create the Absolute Pin (1... Ba5)',
      'Pile up with a pawn (2... c3)',
      'Cash in with check (3... cxd2+)',
    ],
    stepPrompts: [
      'You are playing Black (board flipped)! White’s King on e1 is boxed in—slide your b6 Bishop to pin Nd2 directly to Ke1 so the Knight is legally frozen.',
      'The Knight is frozen! Instead of trading your Bishop, pile up on Nd2 with your lowly c4 pawn!',
      'White couldn’t save the pinned Knight! Cash in with c3×d2+ to win a full Knight for a Pawn with check!',
    ],
    initialPosition: {
      turn: 'black',
      pieces: [
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'bishop', sq: 'b6', hasMoved: true},
        {color: 'black', type: 'knight', sq: 'f6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'c4', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
        {color: 'white', type: 'king', sq: 'e1', hasMoved: false},
        {color: 'white', type: 'rook', sq: 'd1', hasMoved: true},
        {color: 'white', type: 'bishop', sq: 'f1', hasMoved: false},
        {color: 'white', type: 'knight', sq: 'd2', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'e2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h2', hasMoved: false},
      ],
    },
    initialMoves: [],
    isTacticsLesson: true,
    getTacticalCues: (ctx) => {
      if (ctx.stepIndex >= 1) {
        return [
          {
            kind: 'pin',
            fromSq: 'a5',
            throughSq: 'd2',
            toSq: 'e1',
            highlightSqs: ['d2', 'e1'],
            label: 'PIN',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'b6a5') {
          return {
            accepted: true,
            praise:
              '1... Ba5! Absolute Pin—Nd2 is pinned directly to Ke1 and legally frozen in place!',
            replyUci: 'g2g3',
            replyPraise:
              'White plays 2. g3. Now pile up on the frozen pinned Knight with your lowly pawn (c4→c3)!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Create an Absolute Pin! Slide Bb6→a5 to pin Nd2 directly to White’s boxed-in King on e1.',
        };
      }

      if (ctx.stepIndex === 1) {
        if (move.uci === 'c4c3') {
          return {
            accepted: true,
            praise:
              '2... c3! Textbook "PP on the PP"—piling up pressure on the pinned piece with a pawn!',
            replyUci: 'h2h3',
            replyPraise:
              'White plays 3. h3, unable to rescue the Knight. Cash in cleanly with c3×d2+!',
          };
        }
        if (move.uci === 'a5d2') {
          return {
            accepted: false,
            coachTip:
              "Don't trade your Bishop yet—the Knight is frozen! Pile up on it with your pawn (c3) to win a piece for a pawn.",
          };
        }
        return {
          accepted: false,
          coachTip:
            'Pile up on the pinned Knight with your lowly pawn! Push c4→c3.',
        };
      }

      if (move.uci === 'c3d2') {
        return {
          accepted: true,
          praise:
            '3... cxd2+! Cashing in on the Absolute Pin—winning a full Knight for a Pawn with check!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Cash in on the pin! Capture White’s Knight with your pawn (c3×d2+).',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['b6a5'],
          'Hint: Pin Nd2 directly to Ke1 with Bb6→a5 (1... Ba5)!',
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['c4c3'],
          'Hint: Pile up on the pinned Knight with your pawn—push c4→c3!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['c3d2'],
        'Hint: Cash in with check—play c3×d2+!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 9-5 · Relative Pin (Pin to the Queen) (Tag: Pin)
  // --------------------------------------------------------------------------
  '9-5': {
    id: '9-5',
    code: '9-5',
    title: 'Relative Pin (Pin to the Queen)',
    category: 'Pin',
    playerSide: 'white',
    motto:
      'A Relative Pin pins a piece to the Queen—moving it is legal, but exposes the Queen behind it!',
    objective:
      'Pin Nf6 to Qd8 with 1. Bg5, pile up with 2. Nd5, and punish 2... Nxd5 by capturing Black’s Queen (3. Bxd8)!',
    totalSteps: 3,
    checklist: [
      'Pin Knight to the Queen (1. Bg5)',
      'Pile a second attacker on f6 (2. Nd5)',
      'Punish & win the Queen (3. Bxd8)',
    ],
    stepPrompts: [
      'Develop your c1 Bishop to pin Black’s f6 Knight directly against the Queen on d8!',
      'Now pile a second attacker onto the pinned f6 Knight with your c3 Knight (Nc3→d5)!',
      'Black took the bait with 2... Nxd5, exposing their Queen! Scoop up Qd8 with Bg5×d8!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'f1', hasMoved: true},
        {color: 'white', type: 'bishop', sq: 'c1', hasMoved: false},
        {color: 'white', type: 'knight', sq: 'c3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'c2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'd4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'queen', sq: 'd8', hasMoved: false},
        {color: 'black', type: 'knight', sq: 'f6', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'f8', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'c7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'd6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
      ],
    },
    initialMoves: [],
    isTacticsLesson: true,
    getTacticalCues: (ctx) => {
      if (ctx.stepIndex >= 1) {
        return [
          {
            kind: 'pin',
            fromSq: 'g5',
            throughSq: 'f6',
            toSq: 'd8',
            highlightSqs: ['f6', 'd8'],
            label: 'PIN',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'c1g5') {
          return {
            accepted: true,
            praise:
              '1. Bg5! Relative Pin along the g5–d8 diagonal—Nf6 shields Black’s Queen on d8!',
            replyUci: 'f8e8',
            replyPraise:
              'Black plays 1... Re8. Now pile a second attacker onto the pinned f6 Knight with Nc3→d5!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Create a Relative Pin! Slide Bc1→g5 to pin Nf6 against Black’s Queen on d8.',
        };
      }

      if (ctx.stepIndex === 1) {
        if (move.uci === 'c3d5') {
          return {
            accepted: true,
            praise:
              '2. Nd5! Piling pressure onto the pinned f6 Knight—Black cannot safely capture Nxd5 without exposing Qd8!',
            replyUci: 'f6d5',
            replyPraise:
              'Black fell for the trap with 2... Nxd5! Punish the broken pin by capturing Black’s Queen (Bg5×d8)!',
          };
        }
        if (move.uci === 'g5f6') {
          return {
            accepted: false,
            coachTip:
              'Keep the pin alive! Instead of trading on f6, pile a second attacker onto Nf6 with Nc3→d5.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Pile a second attacker onto the pinned f6 Knight! Leap Nc3→d5.',
        };
      }

      if (move.uci === 'g5d8') {
        return {
          accepted: true,
          praise:
            '3. Bxd8! Scooping up Black’s exposed Queen—the hallmark punishment of a Relative Pin!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Black’s Queen on d8 is wide open! Capture it immediately with Bg5×d8!',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['c1g5'],
          'Hint: Pin Nf6 to Qd8 along the diagonal with Bc1→g5!',
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['c3d5'],
          'Hint: Pile a second attacker onto f6 with Nc3→d5!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['g5d8'],
        'Hint: Scoop up Black’s exposed Queen with Bg5×d8!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 9-6 · Skewer (Reverse Pin) (Tag: Skewer · Playing Black)
  // --------------------------------------------------------------------------
  '9-6': {
    id: '9-6',
    code: '9-6',
    title: 'Skewer (Reverse Pin)',
    category: 'Skewer',
    playerSide: 'black',
    motto:
      'A Skewer is a Reverse Pin: attack the higher-value piece in front so it must step aside and expose the prize behind!',
    objective:
      'As Black, deliver check along the long diagonal (1... Bb7+) skewering Kf3 and Rh1, then capture the Rook behind it (2... Bxh1).',
    totalSteps: 2,
    checklist: [
      'Deliver the diagonal Skewer (1... Bb7+)',
      'Scoop up the Rook behind it (2... Bxh1)',
    ],
    stepPrompts: [
      'You are playing Black (board flipped)! White’s King on f3 and Rook on h1 sit on the exact same long diagonal—step your c8 Bishop onto that diagonal with check.',
      'Check forced White’s King aside (2. Ke3)! Now scoop up the undefended Rook on h1!',
    ],
    initialPosition: {
      turn: 'black',
      pieces: [
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'bishop', sq: 'c8', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
        {color: 'white', type: 'king', sq: 'f3', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'h1', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g3', hasMoved: true},
      ],
    },
    initialMoves: [],
    isTacticsLesson: true,
    getTacticalCues: (ctx) => {
      if (ctx.stepIndex >= 1) {
        return [
          {
            kind: 'skewer',
            fromSq: 'b7',
            throughSq: 'f3',
            toSq: 'h1',
            highlightSqs: ['f3', 'h1'],
            label: 'SKEWER',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'c8b7') {
          return {
            accepted: true,
            praise:
              '1... Bb7+! Classic diagonal Skewer—checking Kf3 in front while eyeing Rh1 directly behind it!',
            replyUci: 'f3e3',
            replyPraise:
              'White’s King must step out of check (2. Ke3). Now scoop up the Rook behind it with Bb7×h1!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Look along the b7–h1 diagonal! Play Bc8→b7+ to skewer White’s King in front of the h1 Rook.',
        };
      }

      if (move.uci === 'b7h1') {
        return {
          accepted: true,
          praise:
            '2... Bxh1! Capturing the undefended Rook cleanly—a textbook Reverse Pin (Skewer)!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Complete the Skewer! Slide Bb7×h1 to scoop up White’s exposed Rook.',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['c8b7'],
          'Hint: Deliver the Skewer with Bc8→b7+ along the b7–h1 diagonal!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['b7h1'],
        'Hint: Scoop up White’s Rook with Bb7×h1!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 9-7 · Discovered Check (Win the Queen!) (Tag: Discovered Attack)
  // --------------------------------------------------------------------------
  '9-7': {
    id: '9-7',
    code: '9-7',
    title: 'Discovered Check (Win the Queen!)',
    category: 'Discovered Attack',
    playerSide: 'white',
    motto:
      'Move the front piece to unleash a Discovered Check from the Rook behind—giving your Bishop a free move to attack the Queen!',
    objective:
      'Unleash a Discovered Check while simultaneously attacking Black’s Queen (1. Bd4+), then capture the trapped Queen (2. Bxb6)!',
    totalSteps: 2,
    checklist: [
      'Discovered Check + attack Queen (1. Bd4+)',
      'Capture the trapped Queen (2. Bxb6)',
    ],
    stepPrompts: [
      "Your e5 Bishop blocks your e1 Rook from checking Black's King. Move the Bishop to unleash a Discovered Check while simultaneously attacking Black's Queen!",
      'Black had to deal with the check from your Rook—now scoop up the trapped Queen!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'e1', hasMoved: true},
        {color: 'white', type: 'bishop', sq: 'e5', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'c3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'e8', hasMoved: false},
        {color: 'black', type: 'queen', sq: 'b6', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'a8', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'a6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'c6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'd6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
      ],
    },
    initialMoves: [],
    isTacticsLesson: true,
    getTacticalCues: (ctx) => {
      if (ctx.stepIndex >= 1) {
        return [
          {
            kind: 'discovery',
            fromSq: 'e1',
            toSq: 'e8',
            highlightSqs: ['e8'],
            label: 'CHECK!',
          },
          {
            kind: 'attack',
            fromSq: 'd4',
            toSq: 'b6',
            highlightSqs: ['b6'],
            label: 'ATTACK!',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'e5d4') {
          return {
            accepted: true,
            praise:
              "1. Bd4+! Moving off the e-file unleashes Discovered Check from Re1 onto Ke8 while attacking Black's Queen on b6!",
            replyUci: 'e8f8',
            replyPraise:
              'Black had to deal with the check from your Rook (1... Kf8), leaving their Queen helpless—now scoop up the trapped Queen with Bd4×b6!',
          };
        }
        if (move.uci === 'e5d6') {
          return {
            accepted: false,
            coachTip:
              "That discovers check for a pawn, but you can win much more—find the discovered check square (Bd4+) that attacks Black's Queen!",
          };
        }
        if (move.pieceType === 'bishop') {
          return {
            accepted: false,
            coachTip:
              "Good discovered check! Now choose the square (Bd4+) that ALSO attacks Black's Queen at the same time.",
          };
        }
        return {
          accepted: false,
          coachTip:
            "Your e5 Bishop blocks your e1 Rook from checking Black's King! Move Be5→d4+ to unleash Discovered Check while attacking Black's Queen.",
        };
      }

      if (move.uci === 'd4b6') {
        return {
          accepted: true,
          praise:
            'Textbook Discovered Check! Moving Bd4+ unleashed your e1 Rook onto Black’s King so Black had no time to save their Queen.',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Black had to deal with the check from your Rook—now scoop up the trapped Queen with Bd4×b6!',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['e5d4'],
          "Hint: Play Be5→d4+ (1. Bd4+) to unleash Discovered Check from Re1 while attacking Black's Queen!",
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['d4b6'],
        "Hint: Scoop up Black's trapped Queen cleanly with Bd4×b6 (2. Bxb6)!",
      );
    },
  },

  // --------------------------------------------------------------------------
  // 9-8 · Removing the Defender (Capstone) (Tag: Capstone · Playing Black)
  // --------------------------------------------------------------------------
  '9-8': {
    id: '9-8',
    code: '9-8',
    title: 'Removing the Defender (Capstone)',
    category: 'Capstone',
    playerSide: 'black',
    motto:
      'Spot the lone defender guarding a checkmate square, eliminate it first, then deliver the decisive mate!',
    objective:
      'As Black, remove the lone d3 Knight guarding e1 (1... Bxd3), then deliver Back-Rank Checkmate on move 2 (2... Re1#)!',
    totalSteps: 2,
    checklist: [
      'Remove the e1 defender (1... Bxd3)',
      'Deliver Back-Rank Mate (2... Re1#)',
    ],
    stepPrompts: [
      'You are playing Black (board flipped)! White’s King is trapped behind f2, g2, h2—and ONLY the d3 Knight guards e1! Remove that defender first.',
      'White recaptured 2. cxd3, leaving e1 completely undefended! Slide Re8→e1# for Checkmate!',
    ],
    initialPosition: {
      turn: 'black',
      pieces: [
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'e8', hasMoved: true},
        {color: 'black', type: 'bishop', sq: 'f5', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'b3', hasMoved: true},
        {color: 'white', type: 'knight', sq: 'd3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'c2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h2', hasMoved: false},
      ],
    },
    initialMoves: [],
    isTacticsLesson: true,
    getTacticalCues: (ctx) => {
      if (ctx.stepIndex === 0) {
        return [
          {
            kind: 'defender',
            fromSq: 'd3',
            toSq: 'e1',
            highlightSqs: ['d3', 'e1'],
            label: 'DEFENDS e1',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'f5d3') {
          return {
            accepted: true,
            praise:
              '1... Bxd3! Removing the lone defender of e1—now nothing can stop your Rook on the back rank!',
            replyUci: 'c2d3',
            replyPraise:
              'White recaptured 2. cxd3, leaving e1 completely unguarded! Deliver Back-Rank Checkmate with Re8→e1#!',
          };
        }
        if (move.uci === 'e8e1') {
          return {
            accepted: false,
            coachTip:
              "White's d3 Knight defends e1! Remove that defender first with Bxd3.",
          };
        }
        return {
          accepted: false,
          coachTip:
            'Look at what guards the e1 checkmate square: White’s d3 Knight! Eliminate that defender first with Bf5×d3.',
        };
      }

      if (move.uci === 'e8e1' || move.isCheckmate) {
        return {
          accepted: true,
          praise:
            '2... Re1# — Checkmate! With the d3 Knight removed, White’s King has nowhere to run—Basic Tactics mastered!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'The defender is gone! Deliver Back-Rank Checkmate right away with Re8→e1#!',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['f5d3'],
          'Hint: Remove the lone defender of e1 first with Bf5×d3!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['e8e1'],
        'Hint: Deliver Back-Rank Checkmate with Re8→e1#!',
      );
    },
  },

  // ==========================================================================
  // CHAPTER 10 — PRACTICAL ENDGAMES (6 INTERACTIVE 8x8 SUB-LEVELS)
  // ==========================================================================

  // --------------------------------------------------------------------------
  // 10-5 · Activate the King (Tag: King Activity)
  // --------------------------------------------------------------------------
  '10-1': {
    id: '10-1',
    code: '10-5',
    title: 'Activate the King',
    category: 'King Activity',
    playerSide: 'white',
    motto:
      'In the endgame, your King stops hiding and becomes a fighter—march diagonally straight to the center to win material!',
    objective:
      'Stride diagonally toward the center (1. Kf2 2. Ke3 3. Kd4) and win Black’s isolated d5 pawn (4. Kxd5)!',
    totalSteps: 4,
    checklist: [
      'Stride diagonally toward center (1. Kf2)',
      'Keep advancing centrally (2. Ke3)',
      'Dominate center & attack d5 (3. Kd4)',
      'Win Black’s center pawn (4. Kxd5)',
    ],
    stepPrompts: [
      'The pieces are off the board—activate your King! Take the fastest diagonal step toward the center (Kg1→f2).',
      'Black is slow from the corner (1... Kg8). Keep striding diagonally toward the center with Kf2→e3!',
      'March right into the center (Ke3→d4) to dominate the board and attack Black’s isolated d5 pawn!',
      'Black’s King on e7 arrived too late to defend d5! Capture Black’s center pawn cleanly with Kd4×d5!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h2', hasMoved: false},
        {color: 'black', type: 'king', sq: 'h8', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'd5', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
      ],
    },
    initialMoves: [],
    isEndgameLesson: true,
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'g1f2') {
          return {
            accepted: true,
            praise:
              '1. Kf2! Taking the fast diagonal highway straight toward the center!',
            replyUci: 'h8g8',
            replyPraise:
              'Black starts moving (1... Kg8), but your King already has a head start—keep marching with Kf2→e3!',
          };
        }
        if (move.uci === 'g1f1') {
          return {
            accepted: false,
            coachTip:
              'Take the faster diagonal route toward the center with Kf2!',
          };
        }
        if (move.uci === 'g1h1' || move.pieceType === 'pawn') {
          return {
            accepted: false,
            coachTip:
              'In the endgame, your King stops hiding and becomes a fighter! March diagonally toward the center with Kf2.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'In the endgame, your King stops hiding and becomes a fighter! March diagonally toward the center with Kf2.',
        };
      }

      if (ctx.stepIndex === 1) {
        if (move.uci === 'f2e3') {
          return {
            accepted: true,
            praise:
              '2. Ke3! Advancing smoothly toward the center and Black’s d5 pawn!',
            replyUci: 'g8f8',
            replyPraise:
              'Black plays 2... Kf8. Now dominate the center and attack d5 with Ke3→d4!',
          };
        }
        if (move.pieceType === 'pawn') {
          return {
            accepted: false,
            coachTip:
              'Keep racing your King to the center before Black catches up! Step Kf2→e3.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Take the direct diagonal toward Black’s d5 pawn! Play Kf2→e3.',
        };
      }

      if (ctx.stepIndex === 2) {
        if (move.uci === 'e3d4') {
          return {
            accepted: true,
            praise:
              '3. Kd4! Dominating the center and attacking Black’s isolated d5 pawn!',
            replyUci: 'f8e7',
            replyPraise:
              'Black tries 3... Ke7, too late to defend d5! Capture Black’s center pawn with Kd4×d5!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Step right into the center to attack Black’s d5 pawn! Play Ke3→d4.',
        };
      }

      if (move.uci === 'd4d5') {
        return {
          accepted: true,
          praise:
            '4. Kxd5! Winning Black’s center pawn cleanly—an active endgame King decides the game!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Black’s King arrived too late to guard d5! Capture the pawn with Kd4×d5.',
      };
    },
    getHint: (ctx, legalMoves) => {
      const hints: Array<{uci: string; msg: string}> = [
        {
          uci: 'g1f2',
          msg: 'Hint: Stride diagonally toward the center with 1. Kf2 (Kg1→f2)!',
        },
        {
          uci: 'f2e3',
          msg: 'Hint: Keep advancing toward d5 with 2. Ke3 (Kf2→e3)!',
        },
        {
          uci: 'e3d4',
          msg: 'Hint: Dominate the center and attack d5 with 3. Kd4 (Ke3→d4)!',
        },
        {
          uci: 'd4d5',
          msg: 'Hint: Win Black’s center pawn cleanly with 4. Kxd5 (Kd4×d5)!',
        },
      ];
      const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
      return pickHintFromPriority(legalMoves, [h.uci], h.msg);
    },
  },

  // --------------------------------------------------------------------------
  // 10-6 · The Rule of the Square (Tag: Rule of the Square)
  // --------------------------------------------------------------------------
  '10-2': {
    id: '10-2',
    code: '10-6',
    title: 'The Rule of the Square',
    category: 'Rule of the Square',
    playerSide: 'white',
    motto:
      'Draw a square from your passed pawn to the promotion rank: if the enemy King cannot step inside, run immediately!',
    objective:
      'Use the Rule of the Square to see Black’s King is outside—race your a-pawn straight to promotion (a5 → a6 → a7 → a8=Q)!',
    totalSteps: 4,
    checklist: [
      'Shrink the square (1. a5)',
      'Keep racing (2. a6)',
      'One step from promotion (3. a7)',
      'Promote to Queen (4. a8=Q)',
    ],
    stepPrompts: [
      'Look at the Rule of the Square (a4–e8): Black’s King on f4 is outside! Push a4→a5 right away so it stays trapped outside.',
      'The square shrank to a5–d8 and Ke5 is still outside! Push a5→a6 to shrink it again.',
      'The square is now a6–c8 and Kd6 cannot catch up! Push a6→a7!',
      'Black’s King on c7 is one square too slow! Advance a7→a8=Q to promote to a Queen!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'c2', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a4', hasMoved: true},
        {color: 'black', type: 'king', sq: 'f4', hasMoved: true},
      ],
    },
    initialMoves: [],
    isEndgameLesson: true,
    getSquareOfPawn: (ctx) => {
      const aPawn = ctx.board.pieces.find(
        (p) => p.color === 'white' && p.type === 'pawn' && p.col === 0 && p.row > 0,
      );
      if (!aPawn) return null;
      return {
        pawnSq: coordToSq(aPawn.row, aPawn.col),
        direction: 'right',
        label: 'RULE OF SQUARE',
      };
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'a4a5') {
          return {
            accepted: true,
            praise:
              '1. a5! The square shrinks to a5–d8—Black’s King on f4 is trapped outside!',
            replyUci: 'f4e5',
            replyPraise:
              'Black chases with 1... Ke5, still strictly outside the a5–d8 square! Push a5→a6!',
          };
        }
        if (move.pieceType === 'king') {
          return {
            accepted: false,
            coachTip:
              "Check the Rule of the Square! Black's King is outside the square—if you waste a move with your King, Black steps inside and catches the pawn. Push a5 now!",
          };
        }
        return {
          accepted: false,
          coachTip:
            'Black’s King is outside the a4–e8 square! Push a4→a5 immediately!',
        };
      }

      if (ctx.stepIndex === 1) {
        if (move.uci === 'a5a6') {
          return {
            accepted: true,
            praise:
              '2. a6! The square shrinks to a6–c8—Black still cannot step inside!',
            replyUci: 'e5d6',
            replyPraise:
              'Black chases (2... Kd6), still outside a6–c8! Keep sprinting with a6→a7!',
          };
        }
        if (move.pieceType === 'king') {
          return {
            accepted: false,
            coachTip:
              'Don’t waste a tempo with your King—Black would step inside the square! Push a5→a6!',
          };
        }
        return {
          accepted: false,
          coachTip: 'Keep sprinting to promotion! Push a5→a6.',
        };
      }

      if (ctx.stepIndex === 2) {
        if (move.uci === 'a6a7') {
          return {
            accepted: true,
            praise:
              '3. a7! The square shrinks to a7–b8—only one step left!',
            replyUci: 'd6c7',
            replyPraise:
              'Black reaches c7—still one square outside! Promote your pawn on a8 (a7→a8=Q)!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Keep racing—don’t let Black catch up! Push a6→a7.',
        };
      }

      if (move.uci === 'a7a8') {
        return {
          accepted: true,
          praise:
            '4. a8=Q! Promoted to Queen—by checking the Rule of the Square, you knew the pawn couldn’t be caught!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Finish the race! Push a7→a8=Q to promote to a Queen!',
      };
    },
    getHint: (ctx, legalMoves) => {
      const hints: Array<{uci: string; msg: string}> = [
        {
          uci: 'a4a5',
          msg: 'Hint: Black’s King is outside the square—push 1. a5 (a4→a5) right away!',
        },
        {
          uci: 'a5a6',
          msg: 'Hint: Keep shrinking the square with 2. a6 (a5→a6)!',
        },
        {
          uci: 'a6a7',
          msg: 'Hint: Push 3. a7 (a6→a7)—Black’s King stays outside a7–b8!',
        },
        {
          uci: 'a7a8',
          msg: 'Hint: Promote to a Queen with 4. a8=Q (a7→a8)!',
        },
      ];
      const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
      return pickHintFromPriority(legalMoves, [h.uci], h.msg);
    },
  },

  // --------------------------------------------------------------------------
  // 10-7 · King Opposition: Win (Lead with the King) (Tag: K+P Win)
  // --------------------------------------------------------------------------
  '10-3': {
    id: '10-3',
    code: '10-7',
    title: 'King Opposition: Win',
    category: 'K+P Win',
    playerSide: 'white',
    motto:
      'Lead with your King in front of the pawn, claim Direct Opposition to outflank to the 6th rank, reach the 7th WITHOUT check, and promote!',
    objective:
      'Take Direct Opposition (1. Ke5), outflank to f6 (2. Kf6), march the pawn to e7 without check, secure e8 (6. Kf7), and promote (7. e8=Q)!',
    totalSteps: 7,
    checklist: [
      'Take Direct Opposition (1. Ke5)',
      'Outflank to the 6th rank (2. Kf6)',
      'Advance pawn behind King (3–4. e5, e6)',
      'Reach 7th WITHOUT check (5. e7)',
      'Control e8 & promote (6. Kf7, 7. e8=Q)',
    ],
    getChecklistIndex: (stepIndex) => {
      if (stepIndex === 0) return 0;
      if (stepIndex === 1) return 1;
      if (stepIndex <= 3) return 2;
      if (stepIndex === 4) return 3;
      if (stepIndex <= 6) return 4;
      return 5;
    },
    stepPrompts: [
      'Lead with your King! Step directly in front of your pawn (Kd5→e5) to claim Direct Opposition against Ke7.',
      'Opposition forced Black aside (1... Kd7)! Outflank onto the key 6th-rank square with Ke5→f6!',
      'Your King controls the key squares ahead! Now advance your pawn behind your King (e4→e5).',
      'Black stepped to f8. Keep marching your pawn up to the 6th rank (e5→e6)!',
      'Black returned to e8. Push e6→e7—reaching the 7th rank WITHOUT check forces Black off the promotion square!',
      'Black’s only legal move was 5... Kd7! Secure the e8 promotion square with Kf6→f7!',
      'Your King guards e8 cleanly! Advance e7→e8=Q to promote to a Queen!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'd5', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'e4', hasMoved: true},
        {color: 'black', type: 'king', sq: 'e7', hasMoved: true},
      ],
    },
    initialMoves: [],
    isEndgameLesson: true,
    showOppositionCue: true,
    evaluateMove: (ctx, move) => {
      switch (ctx.stepIndex) {
        case 0:
          if (move.uci === 'd5e5') {
            return {
              accepted: true,
              praise:
                '1. Ke5! Stepping in front of your pawn and claiming Direct Opposition—Black must yield!',
              replyUci: 'e7d7',
              replyPraise:
                'Black had to step aside (1... Kd7)! Now outflank onto the key 6th-rank square with Ke5→f6!',
            };
          }
          if (move.uci === 'e4e5') {
            return {
              accepted: false,
              coachTip:
                "Don't push the pawn ahead of your King yet—that lets Black hold Opposition and draw! Step to Ke5 to take Opposition first.",
            };
          }
          return {
            accepted: false,
            coachTip:
              'Lead with your King! Step Kd5→e5 to take Direct Opposition directly across from Ke7.',
          };

        case 1:
          if (move.uci === 'e5f6') {
            return {
              accepted: true,
              praise:
                '2. Kf6! Outflanking onto the 6th rank—seizing the key squares ahead of your pawn!',
              replyUci: 'd7e8',
              replyPraise:
                'Black tries to block with 2... Ke8. Now advance your pawn behind your King (e4→e5)!',
            };
          }
          if (move.uci === 'e4e5') {
            return {
              accepted: false,
              coachTip:
                'Outflank with your King first! Seize the key 6th-rank square with Ke5→f6.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Black stepped to d7—outflank on the opposite side onto the 6th rank with Ke5→f6!',
          };

        case 2:
          if (move.uci === 'e4e5') {
            return {
              accepted: true,
              praise: '3. e5! Advancing cleanly behind your active King.',
              replyUci: 'e8f8',
              replyPraise:
                'Black steps to f8. Keep marching your pawn up with e5→e6!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Your King already controls the key 6th-rank squares! Advance your pawn behind your King with e4→e5.',
          };

        case 3:
          if (move.uci === 'e5e6') {
            return {
              accepted: true,
              praise: '4. e6! Marching up beside your King on the 6th rank!',
              replyUci: 'f8e8',
              replyPraise:
                'Black blocks on e8. Push e6→e7—reaching the 7th rank WITHOUT check forces Black off e8!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Keep marching your pawn up beside your King! Play e5→e6.',
          };

        case 4:
          if (move.uci === 'e6e7') {
            return {
              accepted: true,
              praise:
                '5. e7! Reaching the 7th rank WITHOUT check—now Black is forced off the e8 promotion square!',
              replyUci: 'e8d7',
              replyPraise:
                'Black’s only legal move was 5... Kd7! Step Kf6→f7 to lock down the e8 promotion square!',
            };
          }
          if (move.isStalemate) {
            return {
              accepted: false,
              coachTip:
                'Stalemate trap! Push e6→e7 instead—reaching the 7th rank without check forces Black to Kd7!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Push e6→e7! Reaching the 7th rank without check leaves Black with Kd7 as the only legal move.',
          };

        case 5:
          if (move.uci === 'f6f7') {
            return {
              accepted: true,
              praise:
                '6. Kf7! Securing the e8 promotion square—nothing can stop your pawn now!',
              replyUci: 'd7d6',
              replyPraise:
                'Black plays 6... Kd6. Promote to a Queen with e7→e8=Q!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Control the promotion square first! Step Kf6→f7 to guard e8.',
          };

        default:
          if (move.uci === 'e7e8') {
            return {
              accepted: true,
              praise:
                '7. e8=Q! Promoted to Queen—textbook King + Pawn win by leading with the King and claiming Opposition!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Finish the win! Advance e7→e8=Q to promote to a Queen!',
          };
      }
    },
    getHint: (ctx, legalMoves) => {
      const hints: Array<{uci: string; msg: string}> = [
        {
          uci: 'd5e5',
          msg: 'Hint: Step in front of your pawn and claim Direct Opposition with 1. Ke5 (Kd5→e5)!',
        },
        {
          uci: 'e5f6',
          msg: 'Hint: Outflank onto the key 6th-rank square with 2. Kf6 (Ke5→f6)!',
        },
        {
          uci: 'e4e5',
          msg: 'Hint: Advance your pawn behind your King with 3. e5 (e4→e5)!',
        },
        {
          uci: 'e5e6',
          msg: 'Hint: Keep marching your pawn up with 4. e6 (e5→e6)!',
        },
        {
          uci: 'e6e7',
          msg: 'Hint: Push 5. e7 (e6→e7) to reach the 7th rank WITHOUT check!',
        },
        {
          uci: 'f6f7',
          msg: 'Hint: Secure the e8 promotion square with 6. Kf7 (Kf6→f7)!',
        },
        {
          uci: 'e7e8',
          msg: 'Hint: Promote to a Queen with 7. e8=Q (e7→e8)!',
        },
      ];
      const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
      return pickHintFromPriority(legalMoves, [h.uci], h.msg);
    },
  },

  // --------------------------------------------------------------------------
  // 10-8 · King Opposition: Draw (Hold Opposition as Black) (Tag: K+P Draw)
  // --------------------------------------------------------------------------
  '10-4': {
    id: '10-4',
    code: '10-8',
    title: 'King Opposition: Draw',
    category: 'K+P Draw',
    playerSide: 'black',
    motto:
      'Defending a pawn down? Stay directly in front of the pawn, retreat straight back, and mirror White’s King for Opposition to force Stalemate!',
    objective:
      'Hold Opposition as Black (1... Kd7 → 2... Ke7 → 3... Ke8 → 4... Kd8 → 5... Ke8) and force a ½–½ Stalemate Draw after 6. Ke6!',
    totalSteps: 5,
    checklist: [
      'Claim Direct Opposition (1... Kd7)',
      'Block in front of pawn (2... Ke7)',
      'Retreat straight back (3... Ke8)',
      'Take Final Opposition (4... Kd8)',
      'Force ½–½ Stalemate (5... Ke8)',
    ],
    stepPrompts: [
      'You are playing Black (board flipped) a pawn down! Step directly across from Kd5 (Ke7→d7) to claim Direct Opposition!',
      'White pushed 2. e5. Step right back onto the pawn’s file (Kd7→e7) to blockade it!',
      'White pushed 3. e6. Retreat STRAIGHT back to e8 (Ke7→e8) so whichever way White steps, you take Opposition!',
      'White stepped up with 4. Kd6! Mirror White’s King immediately (Ke8→d8) to claim Final Opposition!',
      'White checked with 5. e7+! Step directly in front of the pawn (Kd8→e8) to force a ½–½ Stalemate Draw!',
    ],
    initialPosition: {
      turn: 'black',
      pieces: [
        {color: 'white', type: 'king', sq: 'd5', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'e4', hasMoved: true},
        {color: 'black', type: 'king', sq: 'e7', hasMoved: true},
      ],
    },
    initialMoves: [],
    isEndgameLesson: true,
    showOppositionCue: true,
    winByStalemateDraw: true,
    evaluateMove: (ctx, move) => {
      switch (ctx.stepIndex) {
        case 0:
          if (move.uci === 'e7d7') {
            return {
              accepted: true,
              praise:
                '1... Kd7! Claiming Direct Opposition directly across from Kd5—White cannot outflank you!',
              replyUci: 'e4e5',
              replyPraise:
                'White pushes 2. e5 instead. Step right back onto the pawn’s file with Kd7→e7!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Claim Direct Opposition! Step Ke7→d7 directly across from White’s King on d5 so White cannot outflank.',
          };

        case 1:
          if (move.uci === 'd7e7') {
            return {
              accepted: true,
              praise:
                '2... Ke7! Never abandon the pawn’s file—standing directly in front of it blocks White’s progress.',
              replyUci: 'e5e6',
              replyPraise:
                'White pushes 3. e6. Now retreat STRAIGHT back to e8 (Ke7→e8)!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Stay directly in front of the pawn! Step Kd7→e7 to keep blocking the e-file.',
          };

        case 2:
          if (move.uci === 'e7e8') {
            return {
              accepted: true,
              praise:
                '3... Ke8! Retreating straight back keeps you ready to take Opposition whichever side White chooses!',
              replyUci: 'd5d6',
              replyPraise:
                'White steps up with 4. Kd6! Step directly across from Kd6 (Ke8→d8) to take Final Opposition!',
            };
          }
          if (move.uci === 'e7f8' || move.uci === 'e7d8') {
            return {
              accepted: false,
              coachTip:
                'Retreat straight back to e8! Stepping sideways lets White take Opposition and win.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Retreat straight back to e8 (Ke7→e8) so you stay directly in front of the pawn!',
          };

        case 3:
          if (move.uci === 'e8d8') {
            return {
              accepted: true,
              praise:
                '4... Kd8! Final Opposition held—now White can only push e7+ with check!',
              replyUci: 'e6e7',
              replyPraise:
                'White checks with 5. e7+! Step onto e8 (Kd8→e8) to force Stalemate!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Take Final Opposition! Step Ke8→d8 directly across from White’s King on d6.',
          };

        default:
          if (move.uci === 'd8e8') {
            return {
              accepted: true,
              praise:
                '5... Ke8! Blocking the promotion square—White must defend e7 with 6. Ke6...',
              replyUci: 'd6e6',
              replyPraise:
                '6. Ke6 — ½–½ Stalemate! Draw Saved! By holding Opposition and retreating straight back, you forced a textbook endgame draw!',
              completeAfterReply: true,
            };
          }
          if (move.uci === 'd8c8') {
            return {
              accepted: false,
              coachTip:
                'Don’t abandon the promotion square! Step onto e8 (Kd8→e8) so 6. Ke6 is Stalemate!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Force the draw! Step Kd8→e8 directly in front of the e7 pawn.',
          };
      }
    },
    getHint: (ctx, legalMoves) => {
      const hints: Array<{uci: string; msg: string}> = [
        {
          uci: 'e7d7',
          msg: 'Hint: Step directly across from Kd5 to claim Opposition (1... Kd7)!',
        },
        {
          uci: 'd7e7',
          msg: 'Hint: Stay directly in front of the pawn (2... Ke7)!',
        },
        {
          uci: 'e7e8',
          msg: 'Hint: Retreat straight back to e8 (3... Ke8)—never step sideways!',
        },
        {
          uci: 'e8d8',
          msg: 'Hint: Mirror White’s King to claim Final Opposition (4... Kd8)!',
        },
        {
          uci: 'd8e8',
          msg: 'Hint: Step onto e8 (5... Ke8) to force ½–½ Stalemate after 6. Ke6!',
        },
      ];
      const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
      return pickHintFromPriority(legalMoves, [h.uci], h.msg);
    },
  },

  // --------------------------------------------------------------------------
  // 10-9 · Rook-Pawn Draw (Wrong-Color Bishop vs. h-pawn · Black, Flipped)
  // Start: White Kf6, Bf5 (light-sq), h6 | Black Kg8
  // 1... Kh8! 2. Kg6 Kg8 3. h7+ Kh8! 4. Kh6 (½–½ Stalemate!)
  // --------------------------------------------------------------------------
  '10-rook-pawn-draw': {
    id: '10-rook-pawn-draw',
    code: '10-9',
    title: 'Rook-Pawn Draw',
    category: 'Rook-Pawn Draw',
    playerSide: 'black',
    motto:
      'An a- or h-pawn draw! White’s light-squared Bishop can never control the dark h8 corner—tuck your King into h8 to hold a stalemate draw!',
    coreIdea:
      'Because White’s light-squared Bishop cannot control the dark h8 corner, tuck your King into h8 and hold stalemate.',
    objective:
      'Play as Black (flipped board)! Tuck into h8 (1... Kh8!), step back to g8, return to h8, and force Stalemate after 4. Kh6!',
    totalSteps: 3,
    checklist: [
      'Tuck into dark corner (1... Kh8!)',
      'Stay glued near h8 (2... Kg8)',
      'Hold h8 for stalemate (3... Kh8!)',
    ],
    stepPrompts: [
      'You are playing Black (board flipped)! White’s light-squared Bishop (Bf5) can never control the dark h8 corner—tuck straight into h8!',
      'White steps up with 2. Kg6. Stay glued to the corner—only g8 is safe!',
      'White checks with 3. h7+! Tuck right back into h8 to force stalemate after 4. Kh6!',
    ],
    initialPosition: {
      turn: 'black',
      pieces: [
        {color: 'white', type: 'king', sq: 'f6', hasMoved: true},
        {color: 'white', type: 'bishop', sq: 'f5', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'h6', hasMoved: true},
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
      ],
    },
    initialMoves: [],
    isEndgameLesson: true,
    winByStalemateDraw: true,
    getPositionalCues: () => [
      {
        kind: 'cornerDraw',
        sq: 'h8',
        toSq: 'f5',
        label: 'DARK CORNER',
      },
    ],
    evaluateMove: (ctx, move) => {
      switch (ctx.stepIndex) {
        case 0:
          if (move.uci === 'g8h8') {
            return {
              accepted: true,
              praise:
                '1... Kh8! Tucking right into the dark corner—White’s light-squared Bishop can never control h8!',
              replyUci: 'f6g6',
              replyPraise:
                'White closes in with 2. Kg6. Stay glued to the corner with Kh8→g8!',
            };
          }
          if (move.uci === 'g8f8') {
            return {
              accepted: false,
              coachTip:
                'Leaving the corner lets White push 2. h7! and promote! Tuck into h8—White’s light-squared Bishop can never control that dark corner!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Tuck your King straight into the dark h8 corner (Kg8→h8)—White’s light-squared Bishop can never control it!',
          };

        case 1:
          if (move.uci === 'h8g8') {
            return {
              accepted: true,
              praise:
                '2... Kg8! Staying glued right beside the dark h8 corner—White cannot keep you out!',
              replyUci: 'h6h7',
              replyPraise:
                'White checks with 3. h7+! Tuck right back into h8 to lock in the stalemate draw!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Stay glued to the h8 corner—step Kh8→g8!',
          };

        default:
          if (move.uci === 'g8h8') {
            return {
              accepted: true,
              praise:
                '3... Kh8! Back in the dark corner—now White has to play 4. Kh6...',
              replyUci: 'g6h6',
              replyPraise:
                '4. Kh6 — ½–½ Stalemate! White’s light-squared Bishop can never cover the dark h8 square, so the draw is completely locked in!',
              completeAfterReply: true,
            };
          }
          if (move.uci === 'g8f8') {
            return {
              accepted: false,
              coachTip:
                'Stay glued to h8! Leaving for f8 loses to 4. h8=Q+.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Step straight into the h8 corner (Kg8→h8) to force Stalemate after 4. Kh6!',
          };
      }
    },
    getHint: (ctx, legalMoves) => {
      const hints: Array<{uci: string; msg: string}> = [
        {
          uci: 'g8h8',
          msg: 'Hint: Tuck straight into the dark corner with 1... Kh8! (Kg8→h8)!',
        },
        {
          uci: 'h8g8',
          msg: 'Hint: Stay glued to the corner with 2... Kg8 (Kh8→g8)!',
        },
        {
          uci: 'g8h8',
          msg: 'Hint: Step back into 3... Kh8! (Kg8→h8) to force Stalemate after 4. Kh6!',
        },
      ];
      const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
      return pickHintFromPriority(legalMoves, [h.uci], h.msg);
    },
  },

  // --------------------------------------------------------------------------
  // 10-10 · Creating a Passed Pawn (2-on-1 Majority) (Tag: Passed Pawn)
  // --------------------------------------------------------------------------
  '10-5': {
    id: '10-5',
    code: '10-10',
    title: 'Creating a Passed Pawn',
    category: 'Passed Pawn',
    playerSide: 'white',
    motto:
      'In a 2-on-1 pawn majority, push the candidate (unopposed) pawn first so trading unleashes an unstoppable runner!',
    objective:
      'Push your unopposed candidate pawn (1. a5), recapture to create a passed pawn outside Black’s square (2. bxa5), and promote (a8=Q)!',
    totalSteps: 5,
    checklist: [
      'Push the candidate pawn (1. a5)',
      'Recapture & free the runner (2. bxa5)',
      'Sprint past Black’s King (3. a6)',
      'One step away (4. a7)',
      'Promote to Queen (5. a8=Q)',
    ],
    stepPrompts: [
      'You have a 2-on-1 pawn majority on the queenside! Push the candidate (unopposed) pawn first (a4→a5).',
      'Black traded 1... bxa5! Recapture with b4×a5 to unleash a clean passed a-pawn outside Black’s King square!',
      'Your passed a5 pawn is outside Kf7/Ke7’s square (a5–d8)! Push a5→a6!',
      'Black chases with 3... Kd7, still outside a6–c8! Push a6→a7!',
      'Black’s King on c7 is one step too slow! Advance a7→a8=Q to promote!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g2', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'b4', hasMoved: true},
        {color: 'black', type: 'king', sq: 'f7', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'b6', hasMoved: true},
      ],
    },
    initialMoves: [],
    isEndgameLesson: true,
    getSquareOfPawn: (ctx) => {
      if (ctx.stepIndex < 2) return null;
      const aPawn = ctx.board.pieces.find(
        (p) => p.color === 'white' && p.type === 'pawn' && p.col === 0 && p.row > 0,
      );
      if (!aPawn) return null;
      return {
        pawnSq: coordToSq(aPawn.row, aPawn.col),
        direction: 'right',
        label: 'RULE OF SQUARE',
      };
    },
    evaluateMove: (ctx, move) => {
      switch (ctx.stepIndex) {
        case 0:
          if (move.uci === 'a4a5') {
            return {
              accepted: true,
              praise:
                '1. a5! Pushing the unopposed candidate pawn first forces a trade!',
              replyUci: 'b6a5',
              replyPraise:
                'Black trades with 1... bxa5. Recapture with b4×a5 to launch a clean passed pawn!',
            };
          }
          if (move.uci === 'b4b5') {
            return {
              accepted: false,
              coachTip:
                'Push the candidate pawn (a5)—the one with no enemy pawn blocking it! Pushing b5 lets Black blockade you.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Use your 2-on-1 majority! Push the unopposed candidate pawn first (a4→a5).',
          };

        case 1:
          if (move.uci === 'b4a5') {
            return {
              accepted: true,
              praise:
                '2. bxa5! Passed pawn created—and Black’s King is strictly outside the a5–d8 square!',
              replyUci: 'f7e7',
              replyPraise:
                'Black chases (2... Ke7), still outside a5–d8! Sprint ahead with a5→a6!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Recapture with b4×a5 to free your passed a-pawn outside Black’s square!',
          };

        case 2:
          if (move.uci === 'a5a6') {
            return {
              accepted: true,
              praise:
                '3. a6! Shrinking the square to a6–c8—Black’s King cannot catch up!',
              replyUci: 'e7d7',
              replyPraise:
                'Black chases (3... Kd7), still outside! Keep pushing with a6→a7!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Don’t pause—Black would step into the square! Push your passed pawn to a6.',
          };

        case 3:
          if (move.uci === 'a6a7') {
            return {
              accepted: true,
              praise: '4. a7! Only one square from promotion!',
              replyUci: 'd7c7',
              replyPraise:
                'Black reaches c7—too late! Promote your passed pawn with a7→a8=Q!',
            };
          }
          return {
            accepted: false,
            coachTip: 'Keep racing! Push a6→a7.',
          };

        default:
          if (move.uci === 'a7a8') {
            return {
              accepted: true,
              praise:
                '5. a8=Q! Promoted to Queen—pushing the candidate pawn first turned a 2-on-1 into an unstoppable passed pawn!',
            };
          }
          return {
            accepted: false,
            coachTip: 'Promote to a Queen right away with a7→a8=Q!',
          };
      }
    },
    getHint: (ctx, legalMoves) => {
      const hints: Array<{uci: string; msg: string}> = [
        {
          uci: 'a4a5',
          msg: 'Hint: Push the unopposed candidate pawn first—1. a5 (a4→a5)!',
        },
        {
          uci: 'b4a5',
          msg: 'Hint: Recapture with 2. bxa5 (b4×a5) to unleash your passed pawn!',
        },
        {
          uci: 'a5a6',
          msg: 'Hint: Black’s King is outside the square—push 3. a6 (a5→a6)!',
        },
        {
          uci: 'a6a7',
          msg: 'Hint: Push 4. a7 (a6→a7)—one step from promotion!',
        },
        {
          uci: 'a7a8',
          msg: 'Hint: Promote to a Queen with 5. a8=Q (a7→a8)!',
        },
      ];
      const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
      return pickHintFromPriority(legalMoves, [h.uci], h.msg);
    },
  },

  // --------------------------------------------------------------------------
  // 10-11 · Key Squares (White · Branch A: 1. Kd6 [5 moves] | Branch B: 1. Ke6 [7 moves])
  // Start: White Ke5, d4 | Black Kc8 (FEN: 2k5/8/8/4K3/3P4/8/8/8 w - - 0 1)
  // Branch A: 1. Kd6 Kd8 2. d5 Ke8 3. Kc7 Ke7 4. d6+ Ke8 5. d7+
  // Branch B: 1. Ke6 Kc7 2. d5 Kd8 3. Kd6 Ke8 4. Kc7 Ke7 5. d6+ Kf6 6. d7 Ke5 7. d8=Q
  // --------------------------------------------------------------------------
  '10-key-squares': {
    id: '10-key-squares',
    code: '10-11',
    title: 'Key Squares',
    category: 'Key Squares',
    playerSide: 'white',
    motto:
      'When a pawn hasn’t crossed the 5th rank, reaching any of the 3 key squares two ranks in front of it (c6, d6, e6) guarantees promotion!',
    coreIdea:
      'Lead with your King onto a key square (c6, d6, or e6) two ranks ahead of your d4 pawn to force promotion.',
    objective:
      'Claim a key square two ranks ahead of d4 (1. Kd6 or 1. Ke6), then shepherd your pawn forward to force promotion!',
    totalSteps: 5,
    initialBranchId: 'root',
    getTotalSteps: (ctx) => (ctx.branchId === 'ke6' ? 7 : 5),
    checklist: [
      'Reach key square (Kd6 / Ke6)',
      'Advance pawn behind King (2. d5)',
      'Clear lane & guard d8 (3. Kc7)',
      'Push with check (4. d6+)',
      'Unstoppable promotion (5. d7+)',
    ],
    getChecklist: (ctx) => {
      if (ctx.branchId === 'ke6') {
        return [
          'Reach key sq (1. Ke6)',
          'Advance pawn (2. d5)',
          'Take opposition (3. Kd6)',
          'Seal off d8 (4. Kc7)',
          'Push w/ check (5. d6+)',
          'One step away (6. d7)',
          'Promote Queen (7. d8=Q)',
        ];
      }
      if (ctx.branchId === 'kd6') {
        return [
          'Reach key square d6 (1. Kd6!)',
          'Advance pawn behind King (2. d5)',
          'Clear lane & guard d8 (3. Kc7)',
          'Push with check (4. d6+)',
          'Unstoppable promotion (5. d7+)',
        ];
      }
      return [
        'Reach key square (Kd6 / Ke6)',
        'Advance pawn behind King (2. d5)',
        'Clear lane & guard d8 (3. Kc7)',
        'Push with check (4. d6+)',
        'Unstoppable promotion (5. d7+)',
      ];
    },
    stepPrompts: [
      'Your d4 pawn’s 3 key squares are c6, d6, and e6! Step onto a reachable key square with Ke5→d6 (or Ke5→e6).',
      'Black blocks with 1... Kd8. Now advance your pawn behind your King (d4→d5)!',
      'Black steps to e8. Clear the d-file lane and guard d8 with Kd6→c7!',
      'Black approaches with 3... Ke7. Push d5→d6+ with check (protected by Kc7)!',
      'Black drops back to e8. Push d6→d7+ with check—d8=Q is completely unstoppable!',
    ],
    getStepPrompt: (ctx) => {
      if (ctx.stepIndex === 0) {
        return 'Your d4 pawn’s 3 key squares are c6, d6, and e6! Step onto a reachable key square with Ke5→d6 (or Ke5→e6).';
      }
      if (ctx.branchId === 'ke6') {
        const ke6Prompts: Record<number, string> = {
          1: 'Black plays 1... Kc7. With your King holding a key square ahead, safely advance your pawn (d4→d5).',
          2: 'Black drops to 2... Kd8. Step to d6 (Ke6→d6) to take the opposition and prepare Kc7.',
          3: 'Black steps to 3... Ke8. Clear the d-file and seal off the promotion square with Kd6→c7.',
          4: 'Black approaches with 4... Ke7. Push forward with check (d5→d6+)—Black’s King is forced away!',
          5: 'Black retreats to 5... Kf6. One step from promotion—push d6→d7, Black can’t catch it.',
          6: 'Black plays 6... Ke5. Promote to a Queen on d8 (d7→d8=Q)!',
        };
        return ke6Prompts[ctx.stepIndex] ?? ke6Prompts[6];
      }
      const kd6Prompts: Record<number, string> = {
        1: 'Black blocks with 1... Kd8. Now advance your pawn behind your King (d4→d5)!',
        2: 'Black steps to e8. Clear the d-file lane and guard d8 with Kd6→c7!',
        3: 'Black approaches with 3... Ke7. Push d5→d6+ with check (protected by Kc7)!',
        4: 'Black drops back to e8. Push d6→d7+ with check—d8=Q is completely unstoppable!',
      };
      return kd6Prompts[ctx.stepIndex] ?? kd6Prompts[4];
    },
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'e5', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'd4', hasMoved: true},
        {color: 'black', type: 'king', sq: 'c8', hasMoved: true},
      ],
    },
    initialMoves: [],
    isEndgameLesson: true,
    getPositionalCues: (ctx) => {
      if (ctx.stepIndex <= 1) {
        return [
          {
            kind: 'keySquares',
            pathSqs: ['c6', 'd6', 'e6'],
            label: 'KEY SQUARES',
          },
        ];
      }
      if (ctx.branchId === 'ke6' && ctx.stepIndex === 6) {
        return [
          {
            kind: 'keySquares',
            pathSqs: ['d8'],
            label: 'PROMOTE',
          },
        ];
      }
      if (ctx.branchId === 'ke6' && ctx.stepIndex >= 7) {
        return [
          {
            kind: 'keySquares',
            pathSqs: ['d8'],
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      // Step 1 (Shared Root): accept BOTH 1. Kd6 (Branch A) AND 1. Ke6 (Branch B)
      if (ctx.stepIndex === 0) {
        if (move.uci === 'e5d6') {
          return {
            accepted: true,
            nextBranchId: 'kd6',
            praise:
              '1. Kd6! Stepping straight onto the center key square d6—now promotion is mathematically guaranteed!',
            replyUci: 'c8d8',
            replyPraise:
              'Black drops to d8. Now advance your pawn behind your King (d4→d5)!',
          };
        }
        if (move.uci === 'e5e6') {
          return {
            accepted: true,
            nextBranchId: 'ke6',
            praise:
              'Key square reached! e6 is also two ranks ahead of your d4 pawn and guarantees a win.',
            replyUci: 'c8c7',
            replyPraise:
              'Black tries 1... Kc7. With your King holding a key square ahead, safely advance your pawn (d4→d5).',
          };
        }
        if (move.uci === 'd4d5') {
          return {
            accepted: false,
            coachTip:
              'Don’t push your pawn ahead of your King—reach a key square (c6, d6, e6) two squares in front of it first with Kd6 or Ke6!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Reach a key square (c6, d6, e6) two ranks in front of d4 first! Step Ke5→d6 or Ke5→e6.',
        };
      }

      // Branch B — 1. Ke6 (7-move verified winning sequence ending on 7. d8=Q)
      if (ctx.branchId === 'ke6') {
        switch (ctx.stepIndex) {
          case 1:
            if (move.uci === 'd4d5') {
              return {
                accepted: true,
                praise:
                  'With your King holding a key square ahead, safely advance your pawn.',
                replyUci: 'c7d8',
                replyPraise:
                  'Black drops to 2... Kd8. Step to d6 (Ke6→d6) to take the opposition and prepare Kc7.',
              };
            }
            return {
              accepted: false,
              coachTip:
                'With your King holding a key square ahead, safely advance your pawn (d4→d5)!',
            };

          case 2:
            if (move.uci === 'e6d6') {
              return {
                accepted: true,
                praise:
                  'Step to d6 to take the opposition and prepare Kc7.',
                replyUci: 'd8e8',
                replyPraise:
                  'Black steps to 3... Ke8. Clear the d-file and seal off the promotion square with Kd6→c7.',
              };
            }
            return {
              accepted: false,
              coachTip:
                'Step to d6 (Ke6→d6) to take the opposition and prepare Kc7!',
            };

          case 3:
            if (move.uci === 'd6c7') {
              return {
                accepted: true,
                praise:
                  'Clear the d-file and seal off the promotion square.',
                replyUci: 'e8e7',
                replyPraise:
                  'Black approaches with 4... Ke7. Push forward with check (d5→d6+)—Black’s King is forced away!',
              };
            }
            return {
              accepted: false,
              coachTip:
                'Clear the d-file and seal off the promotion square with Kd6→c7!',
            };

          case 4:
            if (move.uci === 'd5d6') {
              return {
                accepted: true,
                praise:
                  'Push forward with check—Black’s King is forced away!',
                replyUci: 'e7f6',
                replyPraise:
                  'Black retreats to 5... Kf6. One step from promotion—push d6→d7, Black can’t catch it.',
              };
            }
            return {
              accepted: false,
              coachTip:
                'Push forward with check (d5→d6+)—Black’s King is forced away!',
            };

          case 5:
            if (move.uci === 'd6d7') {
              return {
                accepted: true,
                praise:
                  'One step from promotion—Black can’t catch it.',
                replyUci: 'f6e5',
                replyPraise:
                  'Black plays 6... Ke5. Promote to a Queen on d8 (d7→d8=Q)!',
              };
            }
            return {
              accepted: false,
              coachTip:
                'One step from promotion—push d6→d7, Black can’t catch it!',
            };

          default:
            if (move.uci === 'd7d8') {
              return {
                accepted: true,
                isComplete: true,
                praise:
                  'Well played! Both Kd6 and Ke6 land on key squares two ranks ahead of d4, forcing promotion (7. d8=Q).',
              };
            }
            return {
              accepted: false,
              coachTip:
                'Finish the win—promote your pawn to a Queen with d7→d8=Q!',
            };
        }
      }

      // Branch A — Existing primary line (1. Kd6 Kd8 2. d5 Ke8 3. Kc7 Ke7 4. d6+ Ke8 5. d7+)
      switch (ctx.stepIndex) {
        case 1:
          if (move.uci === 'd4d5') {
            return {
              accepted: true,
              praise:
                '2. d5! Marching the pawn cleanly behind your key-square King!',
              replyUci: 'd8e8',
              replyPraise:
                'Black plays 2... Ke8. Clear the d-file and guard d8 with Kd6→c7!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Your King already controls the key squares! Advance your pawn with d4→d5.',
          };

        case 2:
          if (move.uci === 'd6c7') {
            return {
              accepted: true,
              praise:
                '3. Kc7! Clearing the promotion lane and locking down d8!',
              replyUci: 'e8e7',
              replyPraise:
                'Black approaches with 3... Ke7. Push d5→d6+ with check!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Clear the lane and guard the promotion square d8! Step Kd6→c7.',
          };

        case 3:
          if (move.uci === 'd5d6') {
            return {
              accepted: true,
              praise:
                '4. d6+! Check—and Kc7 protects your pawn while controlling d8!',
              replyUci: 'e7e8',
              replyPraise:
                'Black retreats to e8. Push d6→d7+ for unstoppable promotion on d8!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Drive Black’s King back with check: push d5→d6+!',
          };

        default:
          if (move.uci === 'd6d7') {
            return {
              accepted: true,
              isComplete: true,
              praise:
                '5. d7+! Unstoppable promotion on d8! Reaching the key square d6 before pushing sealed the win effortlessly.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Seal the unstoppable promotion with d6→d7+!',
          };
      }
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['e5d6', 'e5e6'],
          'Hint: Step straight onto the center key square with 1. Kd6! (Ke5→d6) — 1. Ke6 is also an equal winning key-square move!',
        );
      }
      if (ctx.branchId === 'ke6') {
        const ke6Hints: Array<{uci: string; msg: string}> = [
          {
            uci: 'e5e6',
            msg: 'Hint: Step onto a key square with 1. Ke6 (Ke5→e6) or 1. Kd6!',
          },
          {
            uci: 'd4d5',
            msg: 'Hint: With your King holding a key square ahead, safely advance your pawn with 2. d5 (d4→d5)!',
          },
          {
            uci: 'e6d6',
            msg: 'Hint: Step to d6 (3. Kd6, Ke6→d6) to take the opposition and prepare Kc7!',
          },
          {
            uci: 'd6c7',
            msg: 'Hint: Clear the d-file and seal off the promotion square with 4. Kc7 (Kd6→c7)!',
          },
          {
            uci: 'd5d6',
            msg: 'Hint: Push forward with check—5. d6+ (d5→d6+)!',
          },
          {
            uci: 'd6d7',
            msg: 'Hint: One step from promotion—push 6. d7 (d6→d7)!',
          },
          {
            uci: 'd7d8',
            msg: 'Hint: Promote to a Queen with 7. d8=Q (d7→d8=Q)!',
          },
        ];
        const h = ke6Hints[Math.min(ctx.stepIndex, ke6Hints.length - 1)];
        return pickHintFromPriority(legalMoves, [h.uci], h.msg);
      }
      const hints: Array<{uci: string; msg: string}> = [
        {
          uci: 'e5d6',
          msg: 'Hint: Step straight onto the center key square with 1. Kd6! (Ke5→d6)!',
        },
        {
          uci: 'd4d5',
          msg: 'Hint: Push your pawn behind your King with 2. d5 (d4→d5)!',
        },
        {
          uci: 'd6c7',
          msg: 'Hint: Clear the lane and guard d8 with 3. Kc7 (Kd6→c7)!',
        },
        {
          uci: 'd5d6',
          msg: 'Hint: Push with check—4. d6+ (d5→d6+)!',
        },
        {
          uci: 'd6d7',
          msg: 'Hint: Force unstoppable promotion with 5. d7+ (d6→d7+)!',
        },
      ];
      const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
      return pickHintFromPriority(legalMoves, [h.uci], h.msg);
    },
  },

  // --------------------------------------------------------------------------
  // 10-12 · Pawn Breakthrough (Classic 3-on-3) (Tag: Breakthrough)
  // --------------------------------------------------------------------------
  '10-6': {
    id: '10-6',
    code: '10-12',
    title: 'Pawn Breakthrough (3-on-3)',
    category: 'Breakthrough',
    playerSide: 'white',
    motto:
      'Break through a locked 3-on-3 wall by sacrificing the middle pawn first (1. b6!), then sacrificing a second pawn (2. c6!) to unleash an unstoppable runner!',
    objective:
      'Execute the classic 3-on-3 Pawn Breakthrough (1. b6! axb6 2. c6! bxc6 3. a6!) and promote your passed pawn on a8=Q!',
    totalSteps: 5,
    checklist: [
      'Sacrifice middle pawn (1. b6!)',
      'Second sacrifice to clear path (2. c6!)',
      'Launch the passed pawn (3. a6!)',
      'Race to the 7th rank (4. a7)',
      'Promote to Queen (5. a8=Q)',
    ],
    stepPrompts: [
      'Three pawns face three pawns, and Black’s King is far away! Sacrifice the middle pawn (b5→b6!) to attack both a7 and c7.',
      'Black took 1... axb6! Don’t recapture—sacrifice your c-pawn (c5→c6!) to deflect Black’s b7 pawn off the b-file!',
      'Black took 2... bxc6! Now your a-pawn has an open highway—launch a5→a6 outside Kg7’s square!',
      'Your passed pawn is unstoppable (a6–c8 square)! Push a6→a7!',
      'Black’s King on e5 is miles away! Promote to a Queen with a7→a8=Q!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a5', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'b5', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'c5', hasMoved: true},
        {color: 'black', type: 'king', sq: 'g7', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'c7', hasMoved: false},
      ],
    },
    initialMoves: [],
    isEndgameLesson: true,
    getSquareOfPawn: (ctx) => {
      if (ctx.stepIndex < 3) return null;
      const aPawn = ctx.board.pieces.find(
        (p) => p.color === 'white' && p.type === 'pawn' && p.col === 0 && p.row > 0,
      );
      if (!aPawn) return null;
      return {
        pawnSq: coordToSq(aPawn.row, aPawn.col),
        direction: 'right',
        label: 'RULE OF SQUARE',
      };
    },
    evaluateMove: (ctx, move) => {
      switch (ctx.stepIndex) {
        case 0:
          if (move.uci === 'b5b6') {
            return {
              accepted: true,
              praise:
                '1. b6! Brilliant center-pawn sacrifice attacking both a7 and c7 at once!',
              replyUci: 'a7b6',
              replyPraise:
                'Black captures 1... axb6. Now play the second sacrifice—push c5→c6! to clear the path for your a-pawn!',
            };
          }
          if (move.uci === 'a5a6' || move.uci === 'c5c6') {
            return {
              accepted: false,
              coachTip:
                'Pushing a side pawn first lets Black play b6 and lock the board! Sacrifice the middle pawn (b6!) to break through.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Start the classic 3-on-3 breakthrough by sacrificing the middle pawn: push b5→b6!',
          };

        case 1:
          if (move.uci === 'c5c6') {
            return {
              accepted: true,
              praise:
                '2. c6! Second sacrifice—forcing Black’s b7 pawn off the b-file so your a-pawn breaks free!',
              replyUci: 'b7c6',
              replyPraise:
                'Black captures 2... bxc6, leaving the a-file wide open! Launch your passed pawn with a5→a6!',
            };
          }
          if (move.uci === 'a5b6') {
            return {
              accepted: false,
              coachTip:
                "Don't recapture on b6—Black would simply play cxb6 and stop you! Push c6! to clear a path for your a-pawn.",
            };
          }
          return {
            accepted: false,
            coachTip:
              'Play the second breakthrough sacrifice! Push c5→c6! to deflect Black’s b7 pawn.',
          };

        case 2:
          if (move.uci === 'a5a6') {
            return {
              accepted: true,
              praise:
                '3. a6! Unobstructed passed pawn launched—and Black’s King on g7 is far outside the a6–c8 square!',
              replyUci: 'g7f6',
              replyPraise:
                'Black chases with 3... Kf6—way too far away! Push a6→a7!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'The a-file is wide open! Launch your unstoppable passed pawn with a5→a6!',
          };

        case 3:
          if (move.uci === 'a6a7') {
            return {
              accepted: true,
              praise: '4. a7! One step from a brand-new Queen!',
              replyUci: 'f6e5',
              replyPraise:
                'Black plays 4... Ke5. Crown the breakthrough with a7→a8=Q!',
            };
          }
          return {
            accepted: false,
            coachTip: 'Keep sprinting to promotion! Push a6→a7.',
          };

        default:
          if (move.uci === 'a7a8') {
            return {
              accepted: true,
              praise:
                '5. a8=Q! Promoted to Queen—classic 3-on-3 Pawn Breakthrough (1. b6! 2. c6! 3. a6!) mastered!',
            };
          }
          return {
            accepted: false,
            coachTip: 'Crown your breakthrough! Push a7→a8=Q to promote!',
          };
      }
    },
    getHint: (ctx, legalMoves) => {
      const hints: Array<{uci: string; msg: string}> = [
        {
          uci: 'b5b6',
          msg: 'Hint: Sacrifice the middle pawn first—play 1. b6! (b5→b6)!',
        },
        {
          uci: 'c5c6',
          msg: 'Hint: Second sacrifice! Push 2. c6! (c5→c6) to deflect Black’s b7 pawn!',
        },
        {
          uci: 'a5a6',
          msg: 'Hint: Launch the passed pawn with 3. a6! (a5→a6)!',
        },
        {
          uci: 'a6a7',
          msg: 'Hint: Push 4. a7 (a6→a7)—one step from promotion!',
        },
        {
          uci: 'a7a8',
          msg: 'Hint: Promote to a Queen with 5. a8=Q (a7→a8)!',
        },
      ];
      const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
      return pickHintFromPriority(legalMoves, [h.uci], h.msg);
    },
  },

  // --------------------------------------------------------------------------
  // 10-13 · Connected Passed Pawns (Tag: Endgame · Playing White)
  // 1. e5 Kd7 2. e6+ Ke7 3. Kc6 Kd8 4. d6 Ke8 5. Kc7 Kf8 6. d7 Ke7 7. d8=Q+
  // --------------------------------------------------------------------------
  '10-7': {
    id: '10-7',
    code: '10-13',
    title: 'Connected Passed Pawns',
    category: 'Endgame',
    playerSide: 'white',
    motto:
      'Two connected passed pawns march forward together—keep them side by side and backed by your King so they protect each other to promotion!',
    objective:
      'Keep d5 and e5 connected side by side, step your King up (Kc6–Kc7), push both passers to the 6th rank, and promote (7. d8=Q+)!',
    totalSteps: 7,
    checklist: [
      'Connect side-by-side (1. e5)',
      'Check protected by d5 (2. e6+)',
      'Step King up (3. Kc6)',
      'Pair on the 6th rank (4. d6)',
      'Clear d7 & seal Black out (5. Kc7)',
      'Unstoppable push (6. d7)',
      'Promote with check (7. d8=Q+)',
    ],
    stepPrompts: [
      'Keep your pawns connected side by side! Advance e4→e5 instead of pushing d6 alone.',
      'Your pawns stand strong side by side! Push e5→e6+ with check—cleanly protected by d5.',
      'Black stepped back to e7. Step your King up to c6 (Kc5→c6) to support d6 while d5 guards e6!',
      'Black retreated to d8. Advance d5→d6—two connected passed pawns on the 6th rank!',
      'Black stepped to e8. Step Kc6→c7 to clear the d7 square and seal Black out!',
      'Black is forced to f8. Push d6→d7—unstoppable promotion!',
      'Crown your connected passed pawns with d7→d8=Q+ (auto-Queen promotion with check)!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'c5', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'd5', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'e4', hasMoved: true},
        {color: 'black', type: 'king', sq: 'e7', hasMoved: true},
      ],
    },
    initialMoves: [],
    isEndgameLesson: true,
    getPositionalCues: (ctx) => {
      if (ctx.stepIndex === 1) {
        return [
          {
            kind: 'connectedPair',
            sq: 'd5',
            toSq: 'e5',
            label: 'CONNECTED',
          },
        ];
      }
      if (ctx.stepIndex === 2 || ctx.stepIndex === 3) {
        return [
          {
            kind: 'connectedPair',
            sq: 'd5',
            toSq: 'e6',
            label: 'PROTECTED',
          },
        ];
      }
      if (ctx.stepIndex === 4 || ctx.stepIndex === 5) {
        return [
          {
            kind: 'connectedPair',
            sq: 'd6',
            toSq: 'e6',
            label: '6TH-RANK PAIR',
          },
        ];
      }
      if (ctx.stepIndex >= 6) {
        return [
          {
            kind: 'connectedPair',
            sq: 'e6',
            toSq: 'd7',
            label: 'PROTECTED',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      switch (ctx.stepIndex) {
        case 0:
          if (move.uci === 'e4e5') {
            return {
              accepted: true,
              praise:
                '1. e5! Side by side on the 5th rank—your connected passed pawns now control c6, d6, e6, and f6!',
              replyUci: 'e7d7',
              replyPraise:
                'Black slides to d7. Push e5→e6+ with check—cleanly protected by your d5 pawn!',
            };
          }
          if (move.uci === 'd5d6') {
            return {
              accepted: false,
              coachTip:
                "Don't push d6 alone yet—advance e5 first so your pawns stay connected side by side!",
            };
          }
          return {
            accepted: false,
            coachTip:
              'Advance e4→e5 first so your two passed pawns stand connected side by side!',
          };

        case 1:
          if (move.uci === 'e5e6') {
            return {
              accepted: true,
              praise:
                '2. e6+! Check—and your e6 pawn is safely protected by d5!',
              replyUci: 'd7e7',
              replyPraise:
                'Black returns to e7. Step your King up to c6 (Kc5→c6) to support d6!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Push e5→e6+ with check—your d5 pawn protects it cleanly!',
          };

        case 2:
          if (move.uci === 'c5c6') {
            return {
              accepted: true,
              praise:
                '3. Kc6! Stepping up to back d6 while e6 stays solidly defended by d5!',
              replyUci: 'e7d8',
              replyPraise:
                'Black retreats to d8. Push d5→d6 to put two connected passers on the 6th rank!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Bring your King closer to support d6: play Kc5→c6!',
          };

        case 3:
          if (move.uci === 'd5d6') {
            return {
              accepted: true,
              praise:
                '4. d6! Two connected passed pawns side by side on the 6th rank—unstoppable!',
              replyUci: 'd8e8',
              replyPraise:
                'Black steps to e8. Walk Kc6→c7 to clear d7 and seal Black out!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Push d5→d6 so your connected passers stand side by side on the 6th rank!',
          };

        case 4:
          if (move.uci === 'c6c7') {
            return {
              accepted: true,
              praise:
                '5. Kc7! Clearing d7 and sealing Black’s King out of the d-file!',
              replyUci: 'e8f8',
              replyPraise:
                'Black is forced to f8! Push d6→d7—promotion is unstoppable!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Clear d7 and seal Black out by stepping Kc6→c7!',
          };

        case 5:
          if (move.uci === 'd6d7') {
            return {
              accepted: true,
              praise:
                '6. d7! Unstoppable promotion—one step from a Queen!',
              replyUci: 'f8e7',
              replyPraise:
                'Black tries 6... Ke7—too late! Promote with check (d7→d8=Q+)!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Advance your passed pawn to d7 (d6→d7)—unstoppable!',
          };

        default:
          if (move.uci === 'd7d8') {
            return {
              accepted: true,
              praise:
                '7. d8=Q+! Auto-Queen promotion with check! Connected passed pawns marched together all the way home!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Finish the march! Push d7→d8=Q+ to promote with check!',
          };
      }
    },
    getHint: (ctx, legalMoves) => {
      const hints: Array<{uci: string; msg: string}> = [
        {
          uci: 'e4e5',
          msg: 'Hint: Play 1. e5 (e4→e5) to keep your passed pawns connected side by side!',
        },
        {
          uci: 'e5e6',
          msg: 'Hint: Play 2. e6+ (e5→e6+)—protected by d5!',
        },
        {
          uci: 'c5c6',
          msg: 'Hint: Step up with 3. Kc6 (Kc5→c6) to support d6!',
        },
        {
          uci: 'd5d6',
          msg: 'Hint: Push 4. d6 (d5→d6) for connected passers on the 6th rank!',
        },
        {
          uci: 'c6c7',
          msg: 'Hint: Play 5. Kc7 (Kc6→c7) to clear d7 and seal Black out!',
        },
        {
          uci: 'd6d7',
          msg: 'Hint: Push 6. d7 (d6→d7)—unstoppable promotion!',
        },
        {
          uci: 'd7d8',
          msg: 'Hint: Promote with check—play 7. d8=Q+ (d7→d8)!',
        },
      ];
      const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
      return pickHintFromPriority(legalMoves, [h.uci], h.msg);
    },
  },

  // --------------------------------------------------------------------------
  // 10-14 · Outside Passed Pawn (White · Decoy · 6 moves)
  // Start: White Kd4, a5, g4, h3 | Black Kd6, g5, h6
  // 1. a6 Kc6 2. Ke5 Kb6 3. Kf6 Kxa6 4. Kg6 Kb6 5. Kxh6 Kc6 6. Kxg5
  // --------------------------------------------------------------------------
  '10-outside': {
    id: '10-outside',
    code: '10-14',
    title: 'Outside Passed Pawn',
    category: 'Passed Pawn',
    playerSide: 'white',
    motto:
      'Push your lone outside a-pawn to drag Black’s King to the edge of the board, then sprint to the kingside and scoop up their pawns!',
    coreIdea:
      'Use your outside a-pawn as a decoy to pull Black’s King offside, then raid h6 and g5!',
    objective:
      'Push 1. a6 to lure Kc6–Kb6 away, then sprint Ke5 → Kf6 → Kg6 to capture h6 and g5!',
    totalSteps: 6,
    checklist: [
      'Push the decoy pawn (1. a6)',
      'Sprint to the kingside (2. Ke5)',
      'Invade behind pawns (3. Kf6)',
      'Zero in on h6 (4. Kg6)',
      'Capture the first pawn (5. Kxh6)',
      'Win g5 too! (6. Kxg5)',
    ],
    stepPrompts: [
      'Push your lone outside passed pawn (a5→a6) to drag Black’s King away toward the edge of the board!',
      'Black stepped inside the square (1... Kc6). Abandon the decoy and sprint straight toward the kingside (Kd4→e5)!',
      'Black chases 2... Kb6! Keep raiding kingside with Ke5→f6—Black won’t make it back in time.',
      'Black captured the decoy (3... Kxa6)! Zero in on Black’s h6 pawn with Kf6→g6!',
      'Black sprints back too late (4... Kb6)! Scoop up the h6 pawn cleanly with Kg6×h6.',
      'Capture g5 too (Kh6×g5)! Your two connected kingside pawns (g4 + h3) win effortlessly.',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'd4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a5', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'g4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'h3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'd6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'g5', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'h6', hasMoved: true},
      ],
    },
    initialMoves: [],
    isEndgameLesson: true,
    getPositionalCues: (ctx) => {
      const cues: PositionalCue[] = [];
      if (ctx.stepIndex <= 2) {
        cues.push({
          kind: 'openFile',
          fileCol: 0,
          fromRank: ctx.stepIndex === 0 ? 5 : 6,
          toRank: 8,
          label: 'DECOY PULL',
        });
      }
      if (ctx.stepIndex >= 1 && ctx.stepIndex <= 4) {
        cues.push({
          kind: 'chainPath',
          pathSqs: ['e5', 'f6', 'g6'],
          tone: 'raid',
          label: 'RAID PATH',
        });
      }
      return cues;
    },
    evaluateMove: (ctx, move) => {
      switch (ctx.stepIndex) {
        case 0:
          if (move.uci === 'a5a6') {
            return {
              accepted: true,
              praise:
                '1. a6! Pushing the outside passed pawn pulls Black’s King off toward the edge!',
              replyUci: 'd6c6',
              replyPraise:
                'Black steps in to catch a6 (1... Kc6). Abandon the decoy and sprint to the kingside with Kd4→e5!',
            };
          }
          if (move.uci === 'd4e5') {
            return {
              accepted: false,
              coachTip:
                'Push your outside passed pawn (a6) first to drag Black’s King away from the kingside!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Push your outside passed pawn (a5→a6) first to drag Black’s King away from the kingside!',
          };

        case 1:
          if (move.uci === 'd4e5') {
            return {
              accepted: true,
              praise:
                '2. Ke5! Abandoning the decoy pawn to invade the kingside while Black’s King is pulled west!',
              replyUci: 'c6b6',
              replyPraise:
                'Black chases a6 (2... Kb6). Charge into the kingside with Ke5→f6!',
            };
          }
          if (move.uci === 'a6a7') {
            return {
              accepted: false,
              coachTip:
                'Don’t waste time pushing a7—it’s already done its job as a decoy! Sprint your King to e5.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Abandon the decoy pawn and sprint straight toward Black’s kingside pawns with Kd4→e5!',
          };

        case 2:
          if (move.uci === 'e5f6') {
            return {
              accepted: true,
              praise:
                '3. Kf6! Attacking Black’s kingside pawns while Black wastes time taking your decoy!',
              replyUci: 'b6a6',
              replyPraise:
                'Black captured the decoy (3... Kxa6)! Zero in on h6 with Kf6→g6!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Keep charging toward Black’s kingside pawns: step Ke5→f6!',
          };

        case 3:
          if (move.uci === 'f6g6') {
            return {
              accepted: true,
              praise:
                '4. Kg6! Zeroing right in on h6—Black’s King is way too far away!',
              replyUci: 'a6b6',
              replyPraise:
                'Black races back too late (4... Kb6)! Scoop up the h6 pawn with Kg6×h6.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Keep closing in on h6 and g5: step Kf6→g6!',
          };

        case 4:
          if (move.uci === 'g6h6') {
            return {
              accepted: true,
              praise:
                '5. Kxh6! First kingside pawn scooped up cleanly!',
              replyUci: 'b6c6',
              replyPraise:
                'Black tries 5... Kc6. Capture g5 too (Kh6×g5)—your g4 + h3 pawns win effortlessly!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Scoop up Black’s undefended h6 pawn with Kg6×h6!',
          };

        default:
          if (move.uci === 'h6g5') {
            return {
              accepted: true,
              isComplete: true,
              praise:
                '6. Kxg5! Both kingside pawns captured! Trading your lone outside a-pawn for Black’s King position makes g4 + h3 an effortless win!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Finish the raid! Capture Black’s last pawn with Kh6×g5.',
          };
      }
    },
    getHint: (ctx, legalMoves) => {
      const hints: Array<{uci: string; msg: string}> = [
        {
          uci: 'a5a6',
          msg: 'Hint: Push 1. a6 (a5→a6) first to drag Black’s King away!',
        },
        {
          uci: 'd4e5',
          msg: 'Hint: Abandon the decoy and sprint kingside with 2. Ke5 (Kd4→e5)!',
        },
        {
          uci: 'e5f6',
          msg: 'Hint: Attack the kingside pawns with 3. Kf6 (Ke5→f6)!',
        },
        {
          uci: 'f6g6',
          msg: 'Hint: Zero in on h6 with 4. Kg6 (Kf6→g6)!',
        },
        {
          uci: 'g6h6',
          msg: 'Hint: Capture h6 cleanly with 5. Kxh6 (Kg6×h6)!',
        },
        {
          uci: 'h6g5',
          msg: 'Hint: Win g5 too with 6. Kxg5 (Kh6×g5)!',
        },
      ];
      const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
      return pickHintFromPriority(legalMoves, [h.uci], h.msg);
    },
  },

  // --------------------------------------------------------------------------
  // 10-16 · Fox in the Chicken Coop (White · King Raid · 5 moves)
  // Start: White Kd6, g3, h3 | Black Kb4, f7, g6, h5 (starts down a pawn!)
  // 1. Ke7 Kc4 2. Kxf7 Kd5 3. Kxg6 Ke6 4. Kxh5 Kf6 5. Kh6
  // --------------------------------------------------------------------------
  '10-fox': {
    id: '10-fox',
    code: '10-16',
    title: 'Fox in the Chicken Coop',
    category: 'King Activity',
    playerSide: 'white',
    motto:
      'Sneak your King straight behind Black’s pawn chain (1. Ke7!) to attack its base (f7) and gobble every pawn in a row like a fox in a chicken coop!',
    coreIdea:
      'Slip behind the enemy pawn chain with 1. Ke7! and wipe out f7 → g6 → h5 in sequence!',
    objective:
      'Slip behind Black’s pawn chain (1. Ke7!), capture f7 → g6 → h5 in a row, and shoulder Black back with 5. Kh6!',
    totalSteps: 5,
    checklist: [
      'Slip behind the chain (1. Ke7!)',
      'Gobble the base pawn (2. Kxf7)',
      'Sweep the next pawn (3. Kxg6)',
      'Clear the last pawn (4. Kxh5)',
      'Shoulder Black back (5. Kh6)',
    ],
    stepPrompts: [
      'You start down a pawn, but Black’s King is stranded on b4! Sneak straight behind Black’s pawn chain with Kd6→e7 to attack its undefended base (f7).',
      'Too late for Black (1... Kc4)! Gobble the base of the chain: chicken #1 with Ke7×f7!',
      'Keep sweeping down the chain (2... Kd5)! Capture chicken #2 with Kf7×g6!',
      'Black chases too late (3... Ke6)! Gobble chicken #3 with Kg6×h5—every Black pawn wiped out!',
      'Black tries 4... Kf6. Step Kh5→h6 to shoulder Black’s King away while your g3 + h3 pawns win easily!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'd6', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'g3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'h3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'b4', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'h5', hasMoved: true},
      ],
    },
    initialMoves: [],
    isEndgameLesson: true,
    getPositionalCues: (ctx) => {
      const remaining = ['f7', 'g6', 'h5'].filter((sq) => {
        const c = sqToCoord(sq);
        return ctx.board.pieces.some(
          (p) =>
            p.color === 'black' &&
            p.type === 'pawn' &&
            p.row === c.row &&
            p.col === c.col,
        );
      });
      if (remaining.length >= 2) {
        return [
          {
            kind: 'chainPath',
            pathSqs: remaining,
            tone: 'target',
            label: remaining.length === 3 ? 'PAWN CHAIN' : 'TARGETS',
          },
        ];
      }
      if (remaining.length === 1) {
        return [
          {
            kind: 'chainPath',
            pathSqs: remaining,
            tone: 'target',
            label: 'LAST ONE',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      switch (ctx.stepIndex) {
        case 0:
          if (move.uci === 'd6e7') {
            return {
              accepted: true,
              praise:
                '1. Ke7! Sneaking straight behind Black’s pawn chain to hit its undefended base on f7!',
              replyUci: 'b4c4',
              replyPraise:
                'Black is far too late (1... Kc4)! Start the raid with Ke7×f7 (chicken #1)!',
            };
          }
          if (move.pieceType === 'king') {
            return {
              accepted: false,
              coachTip:
                'Don’t chase Black’s King or linger in the center—slip straight behind the chain with Ke7 to attack f7!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Don’t push pawns while Black’s chain is intact—slip straight behind it with Kd6→e7 to attack f7!',
          };

        case 1:
          if (move.uci === 'e7f7') {
            return {
              accepted: true,
              praise: '2. Kxf7! Chicken #1 down—the whole pawn chain collapses!',
              replyUci: 'c4d5',
              replyPraise:
                'Black races back (2... Kd5). Sweep chicken #2 with Kf7×g6!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Capture the undefended base of Black’s pawn chain: Ke7×f7!',
          };

        case 2:
          if (move.uci === 'f7g6') {
            return {
              accepted: true,
              praise: '3. Kxg6! Chicken #2 down—only h5 remains!',
              replyUci: 'd5e6',
              replyPraise:
                'Black tries 3... Ke6. Finish the sweep with Kg6×h5!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Keep sweeping down the domino chain: capture Kf7×g6!',
          };

        case 3:
          if (move.uci === 'g6h5') {
            return {
              accepted: true,
              praise:
                '4. Kxh5! Chicken #3—every single Black pawn wiped off the board!',
              replyUci: 'e6f6',
              replyPraise:
                'Black attacks from f6 (4... Kf6). Step Kh5→h6 to shoulder Black back while g3 + h3 promote easily!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Wipe out the last pawn in the chain: capture Kg6×h5!',
          };

        default:
          if (move.uci === 'h5h6') {
            return {
              accepted: true,
              isComplete: true,
              praise:
                '5. Kh6! Textbook Fox in the Chicken Coop—you slipped behind the chain, wiped out f7–g6–h5, and kept Black locked out!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Keep your King active ahead of your pawns—step Kh5→h6 to shoulder Black’s King back!',
          };
      }
    },
    getHint: (ctx, legalMoves) => {
      const hints: Array<{uci: string; msg: string}> = [
        {
          uci: 'd6e7',
          msg: 'Hint: Slip behind Black’s pawn chain with 1. Ke7! (Kd6→e7)!',
        },
        {
          uci: 'e7f7',
          msg: 'Hint: Gobble the base pawn with 2. Kxf7 (Ke7×f7)!',
        },
        {
          uci: 'f7g6',
          msg: 'Hint: Keep sweeping the chain with 3. Kxg6 (Kf7×g6)!',
        },
        {
          uci: 'g6h5',
          msg: 'Hint: Clear the last pawn with 4. Kxh5 (Kg6×h5)!',
        },
        {
          uci: 'h5h6',
          msg: 'Hint: Shoulder Black’s King away with 5. Kh6 (Kh5→h6)!',
        },
      ];
      const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
      return pickHintFromPriority(legalMoves, [h.uci], h.msg);
    },
  },

  // --------------------------------------------------------------------------
  // 10-17 · Rook & Pawn vs. Lone King (Tag: Rook Endgame · Playing White)
  // 1. Ra7+ Ke8 2. Kf6 Kd8 3. e6 Kc8 4. e7 Kb8 5. e8=Q+
  // --------------------------------------------------------------------------
  '10-8': {
    id: '10-8',
    code: '10-17',
    title: 'Rook & Pawn vs. Lone King',
    category: 'Rook Endgame',
    playerSide: 'white',
    motto:
      'Use your Rook to drive the enemy King back to the 8th rank, then escort your passed pawn straight down the board with your King!',
    objective:
      'Cut off rank 7 with 1. Ra7+, activate Kf6, escort e6 → e7 under cover, and promote cleanly (5. e8=Q+)!',
    totalSteps: 5,
    checklist: [
      'Cut off rank 7 w/ check (1. Ra7+)',
      'Activate King & threaten mate (2. Kf6)',
      'Push pawn safely (3. e6)',
      'Unstoppable advance (4. e7)',
      'Promote with check (5. e8=Q+)',
    ],
    stepPrompts: [
      'Drive Black’s King back to the 8th rank first! Slide Ra3→a7+ to cut off rank 7.',
      'Black retreated to e8. Step Kf5→f6 to activate your King and threaten Ra8+!',
      'Black fled back-rank danger with 2... Kd8! Advance e5→e6 under Kf6’s cover (if Black returned to e8, Ra8# would be mate!).',
      'Black stepped to c8. Push e6→e7—completely unstoppable!',
      'Black attacked Ra7 with 4... Kb8! Ignore the Rook and promote with check (e7→e8=Q+)!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'f5', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'a3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'e5', hasMoved: true},
        {color: 'black', type: 'king', sq: 'e7', hasMoved: true},
      ],
    },
    initialMoves: [],
    isEndgameLesson: true,
    getPositionalCues: (ctx) => {
      if (ctx.stepIndex >= 1) {
        return [
          {
            kind: 'rankHighlight',
            rankNum: 7,
            label: 'RANK 7 CUTOFF',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      switch (ctx.stepIndex) {
        case 0:
          if (move.uci === 'a3a7') {
            return {
              accepted: true,
              praise:
                '1. Ra7+! Driving Black’s King back to the 8th rank and cutting off rank 7!',
              replyUci: 'e7e8',
              replyPraise:
                'Black drops to e8. Bring your King up to f6 (Kf5→f6) threatening Ra8+!',
            };
          }
          if (move.uci === 'e5e6') {
            return {
              accepted: false,
              coachTip:
                "Drive Black's King back to the 8th rank first with Ra7+ so your King can step straight up!",
            };
          }
          return {
            accepted: false,
            coachTip:
              'Drive Black’s King back to the 8th rank first with Ra3→a7+!',
          };

        case 1:
          if (move.uci === 'f5f6') {
            return {
              accepted: true,
              praise:
                '2. Kf6! Activating toward e6/e7 while threatening Ra8+!',
              replyUci: 'e8d8',
              replyPraise:
                'Black flees back-rank mate (2... Kd8). Push e5→e6 safely under Kf6’s cover!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Keep Ra7 cutting off rank 7 and step your King up to f6 (Kf5→f6)!',
          };

        case 2:
          if (move.uci === 'e5e6') {
            return {
              accepted: true,
              praise:
                '3. e6! Marching safely under Kf6’s cover—if Black returned to e8, Ra8# would be mate!',
              replyUci: 'd8c8',
              replyPraise:
                'Black steps to c8. Push e6→e7—unstoppable!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Push your passed pawn safely under Kf6’s cover: play e5→e6!',
          };

        case 3:
          if (move.uci === 'e6e7') {
            return {
              accepted: true,
              praise:
                '4. e7! Completely unstoppable—one square away from promotion!',
              replyUci: 'c8b8',
              replyPraise:
                'Black attacks Ra7 with 4... Kb8! Ignore it and promote with check (e7→e8=Q+)!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Push your passed pawn forward to e7 (e6→e7)—defended by Ra7!',
          };

        default:
          if (move.uci === 'e7e8') {
            return {
              accepted: true,
              praise:
                '5. e8=Q+! Auto-Queen promotion with check! Even if Black takes Ra7, Queen vs. Lone King is an effortless win!',
            };
          }
          if (move.uci === 'a7d7') {
            return {
              accepted: false,
              coachTip:
                'No need to retreat your Rook—promote immediately with e7→e8=Q+ with check!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Finish in style! Promote immediately with e7→e8=Q+ with check!',
          };
      }
    },
    getHint: (ctx, legalMoves) => {
      const hints: Array<{uci: string; msg: string}> = [
        {
          uci: 'a3a7',
          msg: 'Hint: Play 1. Ra7+ (Ra3→a7+) to drive Black back and cut off rank 7!',
        },
        {
          uci: 'f5f6',
          msg: 'Hint: Activate your King with 2. Kf6 (Kf5→f6)!',
        },
        {
          uci: 'e5e6',
          msg: 'Hint: Push 3. e6 (e5→e6) safely under Kf6’s cover!',
        },
        {
          uci: 'e6e7',
          msg: 'Hint: Push 4. e7 (e6→e7)—unstoppable!',
        },
        {
          uci: 'e7e8',
          msg: 'Hint: Promote immediately with check—play 5. e8=Q+ (e7→e8)!',
        },
      ];
      const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
      return pickHintFromPriority(legalMoves, [h.uci], h.msg);
    },
  },

  // --------------------------------------------------------------------------
  // 10-18 · Rook Behind Your Passed Pawn (Tag: Rook Endgame · Playing White)
  // 1. Rd4 Kb6 2. d6 Kc6 3. Rc4+ Kb7 4. Ke7 Rh8 5. d7
  // --------------------------------------------------------------------------
  '10-9': {
    id: '10-9',
    code: '10-18',
    title: 'Rook Behind Your Passed Pawn',
    category: 'Rook Endgame',
    playerSide: 'white',
    motto:
      'Put your Rook behind your own passed pawn—not passively on the side—so every push protects it and expands your Rook’s reach!',
    objective:
      'Swing Ra4→d4 behind your d5 pawn, advance d6, check Kc6 aside (3. Rc4+), chase Rd8 off the file (4. Ke7), and push 5. d7!',
    totalSteps: 5,
    checklist: [
      'Put Rook behind pawn (1. Rd4)',
      'Push pawn w/ Rook support (2. d6)',
      'Check King off d6 (3. Rc4+)',
      'Attack Rd8 & clear path (4. Ke7)',
      'Unstoppable march (5. d7)',
    ],
    stepPrompts: [
      'Your Rook sits passively on the side (a4). Swing it straight behind your d5 passed pawn (Ra4→d4)!',
      'Black stepped to b6. Push d5→d6—supported cleanly by both Rd4 behind and Ke6 alongside!',
      'Black attacks d6 with 2... Kc6! Check Black’s King away with Rd4→c4+!',
      'Black retreats to b7. Step Ke6→e7 to attack Rd8 and clear the promotion path!',
      'Black’s Rook is forced off the d-file (4... Rh8)! Push d6→d7 for an unstoppable promotion!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'e6', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'a4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'd5', hasMoved: true},
        {color: 'black', type: 'king', sq: 'c7', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'd8', hasMoved: true},
      ],
    },
    initialMoves: [],
    isEndgameLesson: true,
    getPositionalCues: (ctx) => {
      if (ctx.stepIndex >= 1) {
        return [
          {
            kind: 'openFile',
            fileCol: 3, // d-file
            fromRank: 4,
            toRank: 8,
            label: ctx.stepIndex <= 2 ? 'BEHIND PAWN' : 'd-FILE',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      switch (ctx.stepIndex) {
        case 0:
          if (move.uci === 'a4d4') {
            return {
              accepted: true,
              praise:
                '1. Rd4! Placing your Rook right behind your d5 passed pawn—every push now gains Rook reach!',
              replyUci: 'c7b6',
              replyPraise:
                'Black steps to b6. Push d5→d6—supported cleanly by Rd4 behind and Ke6 alongside!',
            };
          }
          if (move.uci === 'd5d6') {
            return {
              accepted: false,
              coachTip:
                "Don't push your pawn while your Rook sits on the side (a4)—swing it behind the pawn first with Rd4!",
            };
          }
          return {
            accepted: false,
            coachTip:
              'Swing your Rook straight behind the d5 passed pawn first: play Ra4→d4!',
          };

        case 1:
          if (move.uci === 'd5d6') {
            return {
              accepted: true,
              praise:
                '2. d6! Supported cleanly by both Rd4 behind and Ke6 alongside!',
              replyUci: 'b6c6',
              replyPraise:
                'Black steps up to attack d6 (2... Kc6). Check Black’s King away with Rd4→c4+!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Now that Rd4 backs up your pawn, advance d5→d6!',
          };

        case 2:
          if (move.uci === 'd4c4') {
            return {
              accepted: true,
              praise:
                '3. Rc4+! Checking Black’s King away from d6 while keeping complete control!',
              replyUci: 'c6b7',
              replyPraise:
                'Black retreats to b7. Step Ke6→e7 to attack Rd8 and clear the promotion path!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Drive Black’s King off d6 with check: slide Rd4→c4+!',
          };

        case 3:
          if (move.uci === 'e6e7') {
            return {
              accepted: true,
              praise:
                '4. Ke7! Attacking Rd8 directly and clearing the path for your d-pawn!',
              replyUci: 'd8h8',
              replyPraise:
                'Black’s Rook is forced off the d-file (4... Rh8)! Push d6→d7!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Attack Black’s d8 Rook and clear the path with Ke6→e7!',
          };

        default:
          if (move.uci === 'd6d7') {
            return {
              accepted: true,
              praise:
                '5. d7! Unstoppable promotion! Putting your Rook behind your passed pawn made the win effortless!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Push d6→d7—with Black’s Rook chased off the d-file, promotion is unstoppable!',
          };
      }
    },
    getHint: (ctx, legalMoves) => {
      const hints: Array<{uci: string; msg: string}> = [
        {
          uci: 'a4d4',
          msg: 'Hint: Swing your Rook behind the passed pawn—play 1. Rd4 (Ra4→d4)!',
        },
        {
          uci: 'd5d6',
          msg: 'Hint: Push 2. d6 (d5→d6) backed by Rd4 and Ke6!',
        },
        {
          uci: 'd4c4',
          msg: 'Hint: Check Black’s King away from d6—play 3. Rc4+ (Rd4→c4+)!',
        },
        {
          uci: 'e6e7',
          msg: 'Hint: Attack Rd8 and clear the path—play 4. Ke7 (Ke6→e7)!',
        },
        {
          uci: 'd6d7',
          msg: 'Hint: Push 5. d7 (d6→d7)—unstoppable promotion!',
        },
      ];
      const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
      return pickHintFromPriority(legalMoves, [h.uci], h.msg);
    },
  },

  // --------------------------------------------------------------------------
  // 10-19 · Stop the Pawn: Rook Behind (Tag: Rook Endgame · Playing Black, Flipped)
  // After 1... Rb1 2. Ka6 Kc7 3. b6+, BOTH 3... Kc6 AND 3... Rxb6+ are accepted:
  //   Branch A (kc6):  3... Kc6 4. Ka7 Ra1+ 5. Kb8 Kxb6 (win passed pawn)
  //   Branch B (rxb6): 3... Rxb6+ 4. Ka5 Rb1/b2/b3/b7/b8 5. Rb5 Rxb5+ 6. Kxb5 (½–½ bare Kings draw)
  // --------------------------------------------------------------------------
  '10-10': {
    id: '10-10',
    code: '10-19',
    title: 'Stop the Pawn: Rook Behind',
    category: 'Rook Endgame',
    playerSide: 'black',
    motto:
      'Defending against a dangerous passed pawn? Put your Rook behind it to stay active and pin it to the enemy King while your King races over!',
    objective:
      'Play as Black (flipped board)! Slip Rh1→b1 behind b5, race Kc7, then win b6 with either 3... Kc6 (Ra1+ → Kxb6) or 3... Rxb6+ (active b-file → Rxb5+ draw)!',
    totalSteps: 5,
    initialBranchId: 'root',
    checklist: [
      'Rook behind the pawn (1... Rb1)',
      'Race King to defense (2... Kc7)',
      'Win the pawn (3... Kc6 / Rxb6+)',
      'Check behind or stay active',
      'Capture pawn or trade Rooks',
    ],
    getChecklist: (ctx) => {
      if (ctx.branchId === 'rxb6') {
        return [
          'Rook behind the pawn (1... Rb1)',
          'Race King to defense (2... Kc7)',
          'Capture w/ check (3... Rxb6+)',
          'Stay on b-file (Rb1/2/3/7/8)',
          'Accept Rook trade (5... Rxb5+)',
        ];
      }
      if (ctx.branchId === 'kc6') {
        return [
          'Rook behind the pawn (1... Rb1)',
          'Race King to defense (2... Kc7)',
          'Attack pawn directly (3... Kc6)',
          'Check from behind (4... Ra1+)',
          'Capture passed pawn (5... Kxb6)',
        ];
      }
      return [
        'Rook behind the pawn (1... Rb1)',
        'Race King to defense (2... Kc7)',
        'Win pawn (3... Kc6 / Rxb6+)',
        'Check behind or stay active',
        'Capture pawn or trade Rooks',
      ];
    },
    getStepPrompt: (ctx) => {
      if (ctx.stepIndex === 0) {
        return 'You are playing Black (board flipped)! Put your Rook behind White’s dangerous b5 passed pawn (Rh1→b1) to pin it to Kb6!';
      }
      if (ctx.stepIndex === 1) {
        return 'White stepped aside (2. Ka6). Race your King straight into the defense with Kd7→c7!';
      }
      if (ctx.stepIndex === 2) {
        return 'White pushes b6+! Win the passed pawn cleanly with either Kc6 or Rxb6+—both hold the draw effortlessly.';
      }
      if (ctx.branchId === 'rxb6') {
        if (ctx.stepIndex === 3) {
          return 'Great check! Your Rook stayed active and eliminated the passed pawn. Slide your Rook to a safe square on the b-file (Rb1, Rb2, Rb3, Rb7, or Rb8).';
        }
        if (ctx.stepIndex === 4) {
          return 'White offers a Rook trade in this dead-drawn endgame—accept it with Rxb5+!';
        }
        return 'Drawn Endgame (½–½)! After 3... Rxb6+, you kept your Rook active, accepted White’s Rb5 trade offer, and reached bare Kings.';
      }
      if (ctx.stepIndex === 3) {
        return 'White stepped to a7. Check from behind down the open a-file with Rb1→a1+!';
      }
      return 'White’s only legal move was 5. Kb8! Capture the passed pawn cleanly with Kc6×b6!';
    },
    initialPosition: {
      turn: 'black',
      pieces: [
        {color: 'white', type: 'king', sq: 'b6', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'g5', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'b5', hasMoved: true},
        {color: 'black', type: 'king', sq: 'd7', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'h1', hasMoved: true},
      ],
    },
    initialMoves: [],
    isEndgameLesson: true,
    getPositionalCues: (ctx) => {
      if (ctx.branchId === 'rxb6') {
        const wKing = ctx.board.pieces.find(
          (p) => p.color === 'white' && p.type === 'king',
        );
        // After White escapes check to a5 (Step 4), highlight the open b-file cleanly
        if (ctx.stepIndex === 3 && wKing?.row === 3 && wKing?.col === 0) {
          return [
            {
              kind: 'openFile',
              fileCol: 1, // b-file
              fromRank: 1,
              toRank: 8,
              label: 'b-FILE',
            },
          ];
        }
        return [];
      }
      if (ctx.stepIndex >= 1 && ctx.stepIndex <= 3) {
        return [
          {
            kind: 'openFile',
            fileCol: 1, // b-file
            fromRank: 1,
            toRank: 6,
            label: 'ROOK BEHIND',
          },
        ];
      }
      if (ctx.stepIndex >= 4) {
        return [
          {
            kind: 'openFile',
            fileCol: 0, // a-file
            fromRank: 1,
            toRank: 7,
            label: 'CHECK!',
          },
        ];
      }
      return [];
    },
    getTacticalCues: (ctx) => {
      if (ctx.branchId !== 'rxb6') return [];
      const wKing = ctx.board.pieces.find(
        (p) => p.color === 'white' && p.type === 'king',
      );
      const bRook = ctx.board.pieces.find(
        (p) => p.color === 'black' && p.type === 'rook',
      );
      const wRook = ctx.board.pieces.find(
        (p) => p.color === 'white' && p.type === 'rook',
      );
      // Briefly highlight b6 → a6 check ray on White's Ka6 right after 3... Rxb6+
      if (
        ctx.stepIndex === 3 &&
        wKing?.row === 2 &&
        wKing?.col === 0 &&
        bRook?.row === 2 &&
        bRook?.col === 1
      ) {
        return [
          {
            kind: 'discovery',
            fromSq: 'b6',
            toSq: 'a6',
            highlightSqs: ['a6'],
            label: 'CHECK!',
          },
        ];
      }
      // Subtle b5 ↔ bX Rook-trade offer cue once White plays 5. Rb5
      if (
        ctx.stepIndex === 4 &&
        bRook &&
        wRook?.row === 3 &&
        wRook?.col === 1
      ) {
        const bRookSq = coordToSq(bRook.row, bRook.col);
        return [
          {
            kind: 'swap',
            fromSq: 'b5',
            toSq: bRookSq,
            highlightSqs: ['b5', bRookSq],
            label: 'TRADE R',
          },
        ];
      }
      // Briefly highlight b5 → a5 check ray right after 5... Rxb5+
      if (
        ctx.stepIndex === 5 &&
        wKing?.row === 3 &&
        wKing?.col === 0 &&
        bRook?.row === 3 &&
        bRook?.col === 1
      ) {
        return [
          {
            kind: 'discovery',
            fromSq: 'b5',
            toSq: 'a5',
            highlightSqs: ['a5'],
            label: 'CHECK!',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      switch (ctx.stepIndex) {
        case 0:
          if (move.uci === 'h1b1') {
            return {
              accepted: true,
              praise:
                '1... Rb1! Slipping straight behind White’s b5 pawn and pinning it to Kb6!',
              replyUci: 'b6a6',
              replyPraise:
                'White sidesteps (2. Ka6). Race your King straight into the defense with Kd7→c7!',
              nextBranchId: 'root',
            };
          }
          return {
            accepted: false,
            coachTip:
              "Put your Rook behind White's passed pawn (Rb1)—every time the pawn pushes, your Rook stays active and attacks it!",
          };

        case 1:
          if (move.uci === 'd7c7') {
            return {
              accepted: true,
              praise:
                '2... Kc7! Marching your King right into the defense while Rb1 keeps b5 tied down!',
              replyUci: 'b5b6',
              replyPraise:
                'White pushes b6+! Win the passed pawn cleanly with either Kc6 or Rxb6+—both hold the draw effortlessly.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Keep Rb1 active behind the passed pawn and race your King over with Kd7→c7!',
          };

        case 2:
          if (move.uci === 'c7c6') {
            return {
              accepted: true,
              nextBranchId: 'kc6',
              praise:
                '3... Kc6! Attacking the b6 pawn directly—now White’s King is squeezed!',
              replyUci: 'a6a7',
              replyPraise:
                'White steps to a7. Unleash check from behind down the open a-file (Rb1→a1+)!',
            };
          }
          if (move.uci === 'b1b6') {
            return {
              accepted: true,
              nextBranchId: 'rxb6',
              praise:
                '3... Rxb6+! Capturing the checking pawn with check—safely protected by your King on c7!',
              replyUci: 'a6a5',
              replyPraise:
                'Great check! Your Rook stayed active and eliminated the passed pawn. Slide your Rook to a safe square on the b-file (Rb1, Rb2, Rb3, Rb7, or Rb8).',
            };
          }
          return {
            accepted: false,
            coachTip:
              'White’s b6+ checks Kc7! Answer cleanly with either Kc6 or Rxb6+—both hold the draw effortlessly.',
          };

        case 3:
          if (ctx.branchId === 'rxb6') {
            const safeBFileUcis = new Set([
              'b6b1',
              'b6b2',
              'b6b3',
              'b6b7',
              'b6b8',
            ]);
            if (safeBFileUcis.has(move.uci)) {
              return {
                accepted: true,
                praise: `4... ${move.san}! Active Rook on the open b-file—safe from Ka5 and controlling the board!`,
                replyUci: 'g5b5',
                replyPraise:
                  'White offers a Rook trade in this dead-drawn endgame—accept it with Rxb5+!',
              };
            }
            if (move.uci === 'b6b4' || move.uci === 'b6b5') {
              return {
                accepted: false,
                coachTip:
                  'Watch out—White’s Ka5 attacks b4 and b5! Pick Rb1, Rb2, Rb3, Rb7, or Rb8 instead.',
              };
            }
            if (move.pieceType === 'rook' && move.toCol !== 1) {
              return {
                accepted: false,
                coachTip:
                  'Stay active on the open b-file (Rb1, Rb2, Rb3, Rb7, or Rb8) where your Rook controls the board!',
              };
            }
            return {
              accepted: false,
              coachTip:
                'Slide your Rook to a safe square on the b-file: Rb1, Rb2, Rb3, Rb7, or Rb8.',
            };
          }
          if (move.uci === 'b1a1') {
            return {
              accepted: true,
              praise:
                '4... Ra1+! Checking from behind down the open a-file—forcing White’s King off the pawn!',
              replyUci: 'a7b8',
              replyPraise:
                'White’s only legal move is 5. Kb8! Scoop up the passed pawn cleanly with Kc6×b6!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Deliver check from behind down the open a-file: slide Rb1→a1+!',
          };

        default:
          if (ctx.branchId === 'rxb6') {
            const bRook = ctx.board.pieces.find(
              (p) => p.color === 'black' && p.type === 'rook',
            );
            const expectedTradeUci = bRook
              ? `${coordToSq(bRook.row, bRook.col)}b5`
              : null;
            if (
              move.pieceType === 'rook' &&
              move.toRow === 3 &&
              move.toCol === 1 &&
              (!expectedTradeUci || move.uci === expectedTradeUci)
            ) {
              return {
                accepted: true,
                praise:
                  '5... Rxb5+! Accepting the Rook trade cleanly—White recaptures 6. Kxb5...',
                replyUci: 'a5b5',
                replyPraise:
                  'Drawn Endgame (½–½)! After 3... Rxb6+, you kept your Rook active, accepted White’s Rb5 trade offer, and reached bare Kings.',
                completeAfterReply: true,
              };
            }
            return {
              accepted: false,
              coachTip:
                'White offers a Rook trade in this dead-drawn endgame—accept it with Rxb5+!',
            };
          }
          if (move.uci === 'c6b6') {
            return {
              accepted: true,
              praise:
                '5... Kxb6! Passed pawn captured cleanly! Rooks belong behind passed pawns—both yours and your opponent’s!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Finish the defense! Capture White’s passed pawn cleanly with Kc6×b6.',
          };
      }
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['h1b1'],
          'Hint: Slip your Rook behind White’s passed pawn—play 1... Rb1 (Rh1→b1)!',
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['d7c7'],
          'Hint: Race your King toward the pawn—play 2... Kc7 (Kd7→c7)!',
        );
      }
      if (ctx.stepIndex === 2) {
        return pickHintFromPriority(
          legalMoves,
          ['c7c6', 'b1b6'],
          'Hint: Play 3... Kc6 (Kc7→c6) — 3... Rxb6+ is also completely equal and holds the draw!',
        );
      }
      if (ctx.branchId === 'rxb6') {
        if (ctx.stepIndex === 3) {
          return pickHintFromPriority(
            legalMoves,
            ['b6b1', 'b6b8', 'b6b2', 'b6b3', 'b6b7'],
            'Hint: Keep your Rook active on the b-file—play 4... Rb1 or 4... Rb8 (Rb2, Rb3, and Rb7 also work)!',
          );
        }
        const bRook = ctx.board.pieces.find(
          (p) => p.color === 'black' && p.type === 'rook',
        );
        const tradeUci = bRook
          ? `${coordToSq(bRook.row, bRook.col)}b5`
          : 'b1b5';
        return pickHintFromPriority(
          legalMoves,
          [tradeUci],
          'Hint: Accept the Rook trade with 5... Rxb5+ to reach a dead-drawn bare-Kings endgame (½–½)!',
        );
      }
      if (ctx.stepIndex === 3) {
        return pickHintFromPriority(
          legalMoves,
          ['b1a1'],
          'Hint: Check from behind down the open a-file—play 4... Ra1+ (Rb1→a1+)!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['c6b6'],
        'Hint: Capture White’s passed pawn cleanly—play 5... Kxb6 (Kc6×b6)!',
      );
    },
  },

  // ==========================================================================
  // CHAPTER 11 — MIDDLEGAME STRATEGY & COMPLEX TACTICS (10 SUB-LEVELS)
  // Part A: Core Positional Concepts (11-1 to 11-5, 11-10)
  // Part B: Complex Tactics (11-6 to 11-9)
  // ==========================================================================

  // --------------------------------------------------------------------------
  // 11-1 · Rooks on Open Files (Tag: Positional)
  // --------------------------------------------------------------------------
  '11-1': {
    id: '11-1',
    code: '11-1',
    title: 'Rooks on Open Files',
    category: 'Positional',
    playerSide: 'white',
    motto:
      'Put your Rooks on open files (files with zero pawns) so they can invade the 7th rank and target enemy pieces!',
    objective:
      'Seize the open c-file (Rac1 or Rfc1), invade on c7 (2. Rc7), and capture the undefended b7 pawn (3. Rxb7)!',
    totalSteps: 3,
    checklist: [
      'Seize the open c-file (1. Rac1 / Rfc1)',
      'Invade the 7th rank (2. Rc7)',
      'Win the undefended pawn (3. Rxb7)',
    ],
    stepPrompts: [
      'The c-file (c1–c8) is the ONLY wide-open file! Slide either Rook onto c1 (Ra1→c1 or Rf1→c1) to claim it.',
      'Black ignored the open file with 1... a6! Invade straight down to c7 (Rc1→c7) attacking Bd7 and b7 together!',
      'Black defended Bd7 with 2... Rfd8. Now scoop up the undefended b7 pawn with Rc7×b7!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'a1', hasMoved: false},
        {color: 'white', type: 'rook', sq: 'f1', hasMoved: true},
        {color: 'white', type: 'bishop', sq: 'e2', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'd4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'e3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'a8', hasMoved: false},
        {color: 'black', type: 'rook', sq: 'f8', hasMoved: true},
        {color: 'black', type: 'bishop', sq: 'd7', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'd5', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'e6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h6', hasMoved: true},
      ],
    },
    initialMoves: [],
    isMiddlegameLesson: true,
    getPositionalCues: (ctx) => [
      {
        kind: 'openFile',
        fileCol: 2,
        label: ctx.stepIndex === 0 ? 'OPEN c-FILE' : 'c-FILE',
      },
      ...(ctx.stepIndex >= 1
        ? [{kind: 'rankHighlight' as const, rankNum: 7, label: '7TH RANK'}]
        : []),
    ],
    getTacticalCues: (ctx) => {
      if (ctx.stepIndex === 2) {
        return [
          {
            kind: 'attack',
            fromSq: 'c7',
            toSq: 'b7',
            highlightSqs: ['b7'],
            label: 'FREE',
          },
          {
            kind: 'attack',
            fromSq: 'c7',
            toSq: 'd7',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'a1c1' || move.uci === 'f1c1') {
          return {
            accepted: true,
            praise: `1. ${move.san}! Seizing the wide-open c-file—now threatening to invade on c7!`,
            replyUci: 'a7a6',
            replyPraise:
              'Black plays 1... a6, ignoring the open file! Invade down to the 7th rank with Rc1→c7!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Look at the wide-open c-file (no pawns on c1–c8)! Place a Rook on c1 (Rac1 or Rfc1) to control it.',
        };
      }

      if (ctx.stepIndex === 1) {
        if (move.uci === 'c1c7') {
          return {
            accepted: true,
            praise:
              '2. Rc7! Invading down the open file and attacking BOTH Bd7 and b7 at the same time!',
            replyUci: 'f8d8',
            replyPraise:
              'Black protects the Bishop with 2... Rfd8, leaving b7 undefended! Capture b7 with Rc7×b7!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Use your open c-file to invade the 7th rank! Slide Rc1→c7 to hit both Bd7 and b7.',
        };
      }

      if (move.uci === 'c7b7') {
        return {
          accepted: true,
          praise:
            '3. Rxb7! Winning a clean undefended pawn on the 7th rank thanks to owning the open c-file!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Black’s b7 pawn is undefended! Scoop it up cleanly with Rc7×b7.',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['a1c1', 'f1c1'],
          'Hint: Play 1. Rac1 (Ra1→c1) to seize the only wide-open file! Rfc1 also works.',
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['c1c7'],
          'Hint: Invade the 7th rank with 2. Rc7 (Rc1→c7), attacking Bd7 and b7!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['c7b7'],
        'Hint: Win the undefended pawn with 3. Rxb7 (Rc7×b7)!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 11-2 · Rook on the 7th Rank ("Pig on the 7th") (Tag: Positional)
  // Symmetric 2-branch flow: either White Rook (1. Rd7 OR 1. Re7) can invade
  // rank 7 first! Both branches converge after Black's passive 1... Rab8 and
  // doubling the Rooks on d7+e7 (2. Re7 or 2. Rd7), followed by 2... Kg8 and
  // 3. Rxa7 (d7xa7) keeping both Rooks connected and dominating the 7th rank.
  // --------------------------------------------------------------------------
  '11-2': {
    id: '11-2',
    code: '11-2',
    title: 'Rook on the 7th Rank ("Pig on the 7th")',
    category: 'Positional',
    playerSide: 'white',
    motto:
      'A Rook on the 7th rank attacks pawns from behind—doubling two Rooks ("Pigs on the 7th") overwhelms the opponent!',
    objective:
      'Invade rank 7 with either Rook (Rd7 or Re7), double "Pigs on the 7th", and scoop up the undefended a7 pawn (3. Rxa7)!',
    totalSteps: 3,
    initialBranchId: 'root',
    checklist: [
      'Invade rank 7 (1. Rd7 or Re7)',
      'Double "Pigs on the 7th" (Re7 / Rd7)',
      'Gobble the undefended pawn (3. Rxa7)',
    ],
    getChecklist: (ctx) => {
      if (
        ctx.branchId === 'rd7_first' ||
        ctx.playerHistoryUci[0] === 'd1d7'
      ) {
        return [
          'Drop Rook #1 to rank 7 (1. Rd7)',
          'Double "Pigs on the 7th" (2. Re7)',
          'Gobble the undefended pawn (3. Rxa7)',
        ];
      }
      if (
        ctx.branchId === 're7_first' ||
        ctx.playerHistoryUci[0] === 'e1e7'
      ) {
        return [
          'Drop Rook #1 to rank 7 (1. Re7)',
          'Double "Pigs on the 7th" (2. Rd7)',
          'Gobble the undefended pawn (3. Rxa7)',
        ];
      }
      return [
        'Invade rank 7 (1. Rd7 or Re7)',
        'Double "Pigs on the 7th" (Re7 / Rd7)',
        'Gobble the undefended pawn (3. Rxa7)',
      ];
    },
    getStepPrompt: (ctx) => {
      if (ctx.stepIndex === 0) {
        return "Invade the 7th rank with either Rook (Rd7 or Re7) to pressure Black's pawns!";
      }
      if (ctx.stepIndex === 1) {
        const isRe7First =
          ctx.branchId === 're7_first' || ctx.playerHistoryUci[0] === 'e1e7';
        return isRe7First
          ? 'Black defended passively with 1... Rab8! Double "Pigs on the 7th" with Rd1→d7 to swarm f7 and trap Black’s King!'
          : 'Black defended passively with 1... Rab8! Double "Pigs on the 7th" with Re1→e7 to swarm f7 and trap Black’s King!';
      }
      return 'Black stepped 2... Kg8 to guard f7. Scoop up the undefended a7 pawn with Rd7×a7—keeping BOTH Rooks dominating rank 7!';
    },
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'd1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'e1', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'h8', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'a8', hasMoved: false},
        {color: 'black', type: 'rook', sq: 'f8', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
      ],
    },
    initialMoves: [],
    isMiddlegameLesson: true,
    getPositionalCues: (ctx) => {
      if (ctx.stepIndex >= 1) {
        return [
          {
            kind: 'rankHighlight',
            rankNum: 7,
            label: ctx.stepIndex >= 2 ? 'PIGS ON THE 7TH' : '7TH RANK',
          },
        ];
      }
      return [];
    },
    getTacticalCues: (ctx) => {
      if (ctx.stepIndex === 2) {
        return [
          {
            kind: 'attack',
            fromSq: 'd7',
            toSq: 'a7',
            highlightSqs: ['a7'],
            label: 'FREE',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'd1d7') {
          return {
            accepted: true,
            praise:
              '1. Rd7! Rook #1 reaches the 7th rank, pressuring a7 and f7 simultaneously!',
            replyUci: 'a8b8',
            replyPraise:
              'Black defends b6 passively (1... Rab8), leaving a7 hanging! Double "Pigs on the 7th" with Re1→e7!',
            nextBranchId: 'rd7_first',
          };
        }
        if (move.uci === 'e1e7') {
          return {
            accepted: true,
            praise:
              '1. Re7! Rook #1 reaches the 7th rank, pressuring f7 and a7 simultaneously!',
            replyUci: 'a8b8',
            replyPraise:
              'Black defends b6 passively (1... Rab8), leaving a7 hanging! Double "Pigs on the 7th" with Rd1→d7!',
            nextBranchId: 're7_first',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Infiltrate the 7th rank right away! Slide either Rook onto rank 7 (Rd1→d7 or Re1→e7) to pressure Black’s pawns.',
        };
      }

      if (ctx.stepIndex === 1) {
        const isRe7First =
          ctx.branchId === 're7_first' || ctx.playerHistoryUci[0] === 'e1e7';
        if (isRe7First) {
          if (move.uci === 'd1d7') {
            return {
              accepted: true,
              praise:
                '2. Rd7! Doubled "Pigs on the 7th"—swarming f7 twice and trapping Black’s King on the back rank!',
              replyUci: 'h8g8',
              replyPraise:
                'Black steps 2... Kg8 to guard f7. Scoop up the undefended a7 pawn with Rd7×a7!',
            };
          }
          if (move.uci === 'e7a7' || move.uci === 'e7f7') {
            return {
              accepted: false,
              coachTip:
                "Double your Rooks on the 7th rank first (Rd7) to swarm Black's position!",
            };
          }
          return {
            accepted: false,
            coachTip:
              'Bring your second Rook to rank 7! Slide Rd1→d7 to double "Pigs on the 7th".',
          };
        }

        if (move.uci === 'e1e7') {
          return {
            accepted: true,
            praise:
              '2. Re7! Doubled "Pigs on the 7th"—swarming f7 twice and trapping Black’s King on the back rank!',
            replyUci: 'h8g8',
            replyPraise:
              'Black steps 2... Kg8 to guard f7. Scoop up the undefended a7 pawn with Rd7×a7!',
          };
        }
        if (move.uci === 'd7a7' || move.uci === 'd7f7') {
          return {
            accepted: false,
            coachTip:
              "Double your Rooks on the 7th rank first (Re7) to swarm Black's position!",
          };
        }
        return {
          accepted: false,
          coachTip:
            'Bring your second Rook to rank 7! Slide Re1→e7 to double "Pigs on the 7th".',
        };
      }

      if (move.uci === 'd7a7') {
        return {
          accepted: true,
          praise:
            '3. Rxa7! Scooping up the undefended a7 pawn while BOTH Rooks stay connected and dominating the 7th rank!',
        };
      }
      if (move.uci === 'e7f7') {
        return {
          accepted: false,
          coachTip:
            'Careful—f7 is defended twice by Rf8 and Kg8! Scoop up the undefended a7 pawn with Rd7×a7 instead.',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Black’s a7 pawn is completely undefended! Capture it with Rd7×a7.',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['d1d7', 'e1e7'],
          'Hint: Invade the 7th rank with 1. Rd7 (Rd1→d7)! Re7 is also accepted.',
        );
      }
      if (ctx.stepIndex === 1) {
        const isRe7First =
          ctx.branchId === 're7_first' || ctx.playerHistoryUci[0] === 'e1e7';
        return isRe7First
          ? pickHintFromPriority(
              legalMoves,
              ['d1d7'],
              'Hint: Double "Pigs on the 7th" with 2. Rd7 (Rd1→d7)!',
            )
          : pickHintFromPriority(
              legalMoves,
              ['e1e7'],
              'Hint: Double "Pigs on the 7th" with 2. Re7 (Re1→e7)!',
            );
      }
      return pickHintFromPriority(
        legalMoves,
        ['d7a7'],
        'Hint: Scoop up the undefended a7 pawn with 3. Rxa7 (Rd7×a7)!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 11-3 · Knight Outposts (Tag: Positional)
  // Note: White's c-pawn starts on c2 (since Nc3 occupies c3), so 1. Nd5 Bd8
  // 2. c4 is 100% legal and cements the eternal d5 outpost with two pawns!
  // --------------------------------------------------------------------------
  '11-3': {
    id: '11-3',
    code: '11-3',
    title: 'Knight Outposts',
    category: 'Positional',
    playerSide: 'white',
    motto:
      'An outpost is a central square that no enemy pawn can ever attack—anchor a Knight there and protect it with pawns!',
    objective:
      'Jump Nc3→d5 onto the eternal light-square outpost, then cement it with a second pawn defender (2. c4)!',
    totalSteps: 2,
    checklist: [
      'Claim the protected d5 outpost (1. Nd5)',
      'Cement with a second pawn (2. c4)',
    ],
    stepPrompts: [
      'NO Black pawn can ever kick a piece off d5, and Be7 is dark-squared! Jump Nc3→d5 to claim the eternal outpost and attack Be7.',
      'Black retreated 1... Bd8—powerless against d5! Push c2→c4 to cement your outpost with a SECOND pawn defender!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'a1', hasMoved: false},
        {color: 'white', type: 'rook', sq: 'f1', hasMoved: true},
        {color: 'white', type: 'knight', sq: 'c3', hasMoved: true},
        {color: 'white', type: 'bishop', sq: 'd2', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'c2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'd3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'e4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'e8', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'f8', hasMoved: true},
        {color: 'black', type: 'bishop', sq: 'e7', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'c5', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'd6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'e5', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h6', hasMoved: true},
      ],
    },
    initialMoves: [],
    isMiddlegameLesson: true,
    getPositionalCues: (ctx) => {
      const hasC4 = ctx.board.pieces.some(
        (p) => p.color === 'white' && p.type === 'pawn' && p.row === 4 && p.col === 2,
      );
      return [
        {
          kind: 'outpost',
          sq: 'd5',
          defendedBySqs: hasC4 ? ['e4', 'c4'] : ['e4'],
          label: hasC4 ? 'LOCKED OUTPOST' : 'OUTPOST',
        },
      ];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'c3d5') {
          return {
            accepted: true,
            praise:
              '1. Nd5! Parked on the eternal light-square outpost—protected by e4 and attacking Be7!',
            replyUci: 'e7d8',
            replyPraise:
              'Black retreats 1... Bd8, powerless to challenge d5! Push c2→c4 to lock in a second pawn defender.',
          };
        }
        if (move.uci === 'c3b5') {
          return {
            accepted: false,
            coachTip:
              'Head for the protected central outpost d5 where no Black pawn can ever kick it away!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Look at the bright outpost square d5! Leap Nc3→d5 where no Black pawn can ever kick your Knight away.',
        };
      }

      if (move.uci === 'c2c4') {
        return {
          accepted: true,
          praise:
            '2. c4! Cementing your eternal d5 outpost with a SECOND pawn defender—Black can never dislodge this Knight!',
        };
      }
      if (move.uci === 'c2c3') {
        return {
          accepted: false,
          coachTip:
            'Push two squares to c4! That adds a second pawn defender directly protecting your monster Knight on d5.',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Support your d5 outpost with a second pawn defender! Push c2→c4.',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['c3d5'],
          'Hint: Claim the eternal protected outpost with 1. Nd5 (Nc3→d5)!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['c2c4'],
        'Hint: Cement the d5 outpost with a second pawn defender—play 2. c4 (c2→c4)!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 11-4 · Pawn Breaks (Open a Locked Center) (Tag: Positional)
  // --------------------------------------------------------------------------
  '11-4': {
    id: '11-4',
    code: '11-4',
    title: 'Pawn Breaks (Open a Locked Center)',
    category: 'Positional',
    playerSide: 'white',
    motto:
      'When pawns lock the center tight, unleash a pawn break (lever) to crack open files and diagonals for your pieces!',
    objective:
      'Break open the locked center with 1. c4!, then recapture actively with 2. Bxc4 (or 2. Rxc4)!',
    totalSteps: 2,
    checklist: [
      'Strike with pawn break (1. c4!)',
      'Recapture & activate (2. Bxc4 / Rxc4)',
    ],
    stepPrompts: [
      'The center is locked tight (d4–e5 vs d5–e6). Play the classic pawn-lever break c2→c4 to challenge Black’s d5 pawn!',
      'Black took 1... dxc4! Recapture actively with Be2×c4 (or Rc1×c4) to crack open the position for your pieces!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'c1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'f1', hasMoved: true},
        {color: 'white', type: 'bishop', sq: 'e2', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'c2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'd4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'e5', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'a8', hasMoved: false},
        {color: 'black', type: 'rook', sq: 'f8', hasMoved: true},
        {color: 'black', type: 'bishop', sq: 'e7', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'c7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'd5', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'e6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h6', hasMoved: true},
      ],
    },
    initialMoves: [],
    isMiddlegameLesson: true,
    getPositionalCues: (ctx) => {
      if (ctx.stepIndex === 0) {
        return [
          {
            kind: 'tension',
            sq: 'c4',
            toSq: 'd5',
            label: 'PAWN BREAK',
          },
        ];
      }
      return [
        {
          kind: 'openFile',
          fileCol: 2,
          label: 'c-FILE OPENS',
        },
      ];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'c2c4') {
          return {
            accepted: true,
            praise:
              '1. c4! Classic pawn-lever break challenging Black’s locked d5 center pawn!',
            replyUci: 'd5c4',
            replyPraise:
              'Black accepts with 1... dxc4! Recapture actively with Bxc4 (or Rxc4) to activate your pieces!',
          };
        }
        if (move.uci === 'c2c3') {
          return {
            accepted: false,
            coachTip:
              'Pushing c3 keeps the center locked tight! Push two squares to c4 to crack it open for your pieces.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Strike the locked pawn chain! Play the classic c2→c4 pawn break against d5.',
        };
      }

      if (move.uci === 'e2c4' || move.uci === 'c1c4') {
        return {
          accepted: true,
          praise:
            move.uci === 'e2c4'
              ? '2. Bxc4! Activating your Bishop on a wide-open diagonal while cracking open the c-file!'
              : '2. Rxc4! Activating your Rook straight onto the newly opened c-file!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Recapture Black’s c4 pawn actively with Be2×c4 (or Rc1×c4)!',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['c2c4'],
          'Hint: Play the classic pawn break 1. c4! (c2→c4) to challenge d5.',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['e2c4', 'c1c4'],
        'Hint: Recapture actively with 2. Bxc4 (Be2×c4)! Rxc4 also activates your Rook.',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 11-5 · Good vs. Bad Bishop (Tag: Positional)
  // --------------------------------------------------------------------------
  '11-5': {
    id: '11-5',
    code: '11-5',
    title: 'Good vs. Bad Bishop',
    category: 'Positional',
    playerSide: 'white',
    motto:
      'Your Bishop is "Bad" when hemmed in by pawns of its own color—trade it off for your opponent’s active "Good Bishop"!',
    objective:
      'Slide your trapped dark-squared Bishop to a3 (1. Ba3!) to trade for Black’s active Be7, then recapture 2. Nxa3!',
    totalSteps: 2,
    checklist: [
      'Offer Bad-for-Good swap (1. Ba3!)',
      'Activate Knight on recapture (2. Nxa3)',
    ],
    stepPrompts: [
      'Your pawns (c3, d4, e5, f4) trap your dark-squared Bishop! Slide Bc1→a3 to offer a trade for Black’s active Good Bishop (Be7).',
      'Black accepted with 1... Bxa3! Recapture with Nb1×a3 to complete the swap and activate your Knight!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'a1', hasMoved: false},
        {color: 'white', type: 'rook', sq: 'f1', hasMoved: true},
        {color: 'white', type: 'knight', sq: 'b1', hasMoved: false},
        {color: 'white', type: 'bishop', sq: 'c1', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'c3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'd4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'e5', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'f4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'a8', hasMoved: false},
        {color: 'black', type: 'rook', sq: 'e8', hasMoved: true},
        {color: 'black', type: 'knight', sq: 'c6', hasMoved: true},
        {color: 'black', type: 'bishop', sq: 'e7', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'c7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'd5', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'e6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h6', hasMoved: true},
      ],
    },
    initialMoves: [],
    isMiddlegameLesson: true,
    getPositionalCues: (ctx) => {
      if (ctx.stepIndex === 0) {
        return [
          {
            kind: 'swapDiagonal',
            sq: 'a3',
            toSq: 'e7',
            label: 'TRADE DIAGONAL',
          },
        ];
      }
      return [];
    },
    getTacticalCues: (ctx) => {
      if (ctx.stepIndex === 0) {
        return [
          {
            kind: 'swap',
            fromSq: 'c1',
            toSq: 'a3',
            highlightSqs: ['a3', 'e7'],
            label: 'SWAP',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'c1a3') {
          return {
            accepted: true,
            praise:
              '1. Ba3! Offering a trade of your hemmed-in Bad Bishop for Black’s active Good Bishop along a3–e7!',
            replyUci: 'e7a3',
            replyPraise:
              'Black trades 1... Bxa3! Recapture with Nb1×a3 to activate your Knight and complete the swap!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Trade off your trapped dark-squared Bishop! Slide Bc1→a3 through empty b2 to challenge Black’s active Be7.',
        };
      }

      if (move.uci === 'b1a3') {
        return {
          accepted: true,
          praise:
            '2. Nxa3! Favorable swap complete—your worst piece is gone and your Knight leaps cleanly into play!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Complete the favorable swap! Recapture on a3 with your Knight (Nb1×a3).',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['c1a3'],
          'Hint: Slide Bc1→a3 (1. Ba3!) to offer a trade for Black’s active Be7!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['b1a3'],
        'Hint: Recapture and activate your Knight with 2. Nxa3 (Nb1×a3)!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 11-6 · Overloading (Back-Rank + Loose Knight) (Tag: Complex Tactic)
  // --------------------------------------------------------------------------
  '11-6': {
    id: '11-6',
    code: '11-6',
    title: 'Overloading (Back-Rank + Loose Knight)',
    category: 'Complex Tactic',
    playerSide: 'white',
    motto:
      'An overloaded defender can only do one job at a time—strike one of its duties to make the other collapse!',
    objective:
      'Capture the loose Knight (1. Rxd6!) to pull Black’s overloaded d8 Rook off e8, then deliver 2. Re8# Checkmate!',
    totalSteps: 2,
    checklist: [
      'Overload the d8 Rook (1. Rxd6!)',
      'Back-Rank Checkmate (2. Re8#)',
    ],
    stepPrompts: [
      'Black’s d8 Rook is OVERLOADED guarding both Nd6 and the back-rank mate square e8! Capture Nd6 first.',
      'Black recaptured 1... Rxd6—abandoning e8! Slide Re1→e8# for Checkmate!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'e1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'd1', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'd8', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'a5', hasMoved: true},
        {color: 'black', type: 'knight', sq: 'd6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
      ],
    },
    initialMoves: [],
    isMiddlegameLesson: true,
    isTacticsLesson: true,
    getTacticalCues: (ctx) => {
      if (ctx.stepIndex === 0) {
        return [
          {
            kind: 'overload',
            fromSq: 'd8',
            toSq: 'd6',
            highlightSqs: ['d8', 'd6'],
            label: 'OVERLOADED',
          },
          {
            kind: 'overload',
            fromSq: 'd8',
            toSq: 'e8',
            highlightSqs: ['e8'],
            label: 'MATE?',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'd1d6') {
          return {
            accepted: true,
            praise:
              '1. Rxd6! Forcing Black’s overloaded d8 Rook to choose between the Knight and the back rank!',
            replyUci: 'd8d6',
            replyPraise:
              'Black recaptures 1... Rxd6, abandoning e8! Deliver Back-Rank Checkmate with Re1→e8#!',
          };
        }
        if (move.uci === 'e1e8') {
          return {
            accepted: false,
            coachTip:
              "Black's d8 Rook still defends e8! Capture Nd6 first (Rxd6) to overload it.",
          };
        }
        return {
          accepted: false,
          coachTip:
            'Exploit the overloaded d8 Rook! Capture Nd6 first with Rd1×d6.',
        };
      }

      if (move.uci === 'e1e8' || move.isCheckmate) {
        return {
          accepted: true,
          praise:
            '2. Re8# — Checkmate! Black’s Rook couldn’t defend both d6 and the back rank!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'e8 is wide open now! Slide Re1→e8# for Back-Rank Checkmate!',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['d1d6'],
          'Hint: Capture Nd6 first with 1. Rxd6! (Rd1×d6) to overload Rd8!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['e1e8'],
        'Hint: Deliver Back-Rank Checkmate with 2. Re8# (Re1→e8#)!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 11-7 · Deflection & Decoy (Lure into a Fork) (Tag: Complex Tactic)
  // --------------------------------------------------------------------------
  '11-7': {
    id: '11-7',
    code: '11-7',
    title: 'Deflection & Decoy (Lure into a Fork)',
    category: 'Complex Tactic',
    playerSide: 'white',
    motto:
      'A decoy sacrifice lures a high-value enemy piece (often the King!) straight onto a forkable square!',
    objective:
      'Sacrifice 1. Rxf7+! to lure Kf8 onto f7, drop the Royal Fork 2. Nd6+!, and scoop up Black’s Queen (3. Nxb7)!',
    totalSteps: 3,
    checklist: [
      'Decoy Sacrifice (1. Rxf7+!)',
      'Royal Knight Fork (2. Nd6+!)',
      'Win Black’s Queen (3. Nxb7)',
    ],
    stepPrompts: [
      'If you play Nd6 right away, Black’s Queen simply runs away! Sacrifice Rf1×f7+ to lure Black’s King onto f7.',
      'Black took the bait (1... Kxf7)! Now drop the Royal Knight Fork with Ne4→d6+, hitting Kf7 and Qb7 together!',
      'Black’s King escaped (2... Kg8). Scoop up Black’s Queen with Nd6×b7—a Rook for a Queen!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'e1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'f1', hasMoved: true},
        {color: 'white', type: 'knight', sq: 'e4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'c2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'f8', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'd8', hasMoved: true},
        {color: 'black', type: 'queen', sq: 'b7', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'd7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
      ],
    },
    initialMoves: [],
    isMiddlegameLesson: true,
    isTacticsLesson: true,
    getTacticalCues: (ctx) => {
      if (ctx.stepIndex >= 2) {
        return [
          {
            kind: 'fork',
            fromSq: 'd6',
            toSq: 'f7',
            highlightSqs: ['f7', 'b7'],
          },
          {
            kind: 'fork',
            fromSq: 'd6',
            toSq: 'b7',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'f1f7') {
          return {
            accepted: true,
            praise:
              '1. Rxf7+! Brilliant Decoy Sacrifice—luring Black’s King right onto the forkable square f7!',
            replyUci: 'f8f7',
            replyPraise:
              'Black captured 1... Kxf7! Now unleash the Royal Knight Fork with Ne4→d6+!',
          };
        }
        if (move.uci === 'e4d6') {
          return {
            accepted: false,
            coachTip:
              'If you jump Nd6 right away, Black simply moves their Queen to safety! Sacrifice Rxf7+ first to lure the King onto f7.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Look for a decoy sacrifice! Play Rf1×f7+ to drag Black’s King onto the forkable square f7.',
        };
      }

      if (ctx.stepIndex === 1) {
        if (move.uci === 'e4d6') {
          return {
            accepted: true,
            praise:
              '2. Nd6+! Royal Knight Fork—checking Kf7 and attacking Qb7 at the exact same moment!',
            replyUci: 'f7g8',
            replyPraise:
              'Black escaped with 2... Kg8! Scoop up Black’s Queen cleanly with Nd6×b7!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Now Black’s King sits right on f7! Unleash the Royal Knight Fork with Ne4→d6+!',
        };
      }

      if (move.uci === 'd6b7') {
        return {
          accepted: true,
          praise:
            '3. Nxb7! Winning Black’s Queen cleanly—a Rook for a Queen thanks to your Decoy Sacrifice!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Cash in on your Royal Fork! Capture Black’s Queen with Nd6×b7.',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['f1f7'],
          'Hint: Play the Decoy Sacrifice 1. Rxf7+! (Rf1×f7+) to lure the King onto f7.',
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['e4d6'],
          'Hint: Deliver the Royal Knight Fork with 2. Nd6+! (Ne4→d6+)!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['d6b7'],
        'Hint: Scoop up Black’s Queen cleanly with 3. Nxb7 (Nd6×b7)!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 11-8 · Zwischenzug (In-Between Move) (Tag: Complex Tactic)
  // After 1. Rxe8+ Rxe8, BOTH recaptures are accepted with zero penalty:
  //   Branch A (2. Bxd5 Rd8 3. Bxf7+! Kxf7 4. Rxd8) — 4 steps
  //   Branch B (2. Rxd5 Re1+ 3. Kh2/Bf1 a6 4. Rd8+ Re8 5. Rxe8#) — 5 steps
  // --------------------------------------------------------------------------
  '11-8': {
    id: '11-8',
    code: '11-8',
    title: 'Zwischenzug (In-Between Move)',
    category: 'Complex Tactic',
    playerSide: 'white',
    motto:
      'Before playing an expected recapture, always scan for a forcing Zwischenzug (in-between move) like a check!',
    objective:
      'Throw in 1. Rxe8+! first, then recapture with EITHER 2. Bxd5 (3. Bxf7+! 4. Rxd8) or 2. Rxd5 (4. Rd8+ 5. Rxe8#)!',
    totalSteps: 4,
    initialBranchId: 'root',
    getTotalSteps: (ctx) => ((ctx.branchId ?? '').startsWith('rxd5') ? 5 : 4),
    checklist: [
      'In-between check (1. Rxe8+!)',
      'Recapture d5 (2. Bxd5 / Rxd5)',
      'Break pin / Answer check',
      'Win Rook or Back-Rank Mate',
    ],
    getChecklist: (ctx) => {
      const branch = ctx.branchId ?? 'root';
      if (branch === 'bxd5') {
        return [
          'In-between check (1. Rxe8+!)',
          'Bishop recaptures (2. Bxd5)',
          'Break pin w/ check (3. Bxf7+)',
          'Win Black’s Rook (4. Rxd8)',
        ];
      }
      if (branch.startsWith('rxd5')) {
        const step3Label =
          branch === 'rxd5_kh2'
            ? 'Escape w/ luft (3. Kh2)'
            : branch === 'rxd5_bf1'
              ? 'Block calmly (3. Bf1)'
              : 'Escape or block (3. Kh2 / Bf1)';
        return [
          'In-between check (1. Rxe8+!)',
          'Rook recaptures (2. Rxd5)',
          step3Label,
          'Back-rank check (4. Rd8+)',
          'Checkmate (5. Rxe8#)',
        ];
      }
      return [
        'In-between check (1. Rxe8+!)',
        'Recapture d5 (2. Bxd5 / Rxd5)',
        'Break pin / Answer check',
        'Win Rook or Back-Rank Mate',
      ];
    },
    getStepPrompt: (ctx) => {
      const branch = ctx.branchId ?? 'root';
      if (ctx.stepIndex === 0) {
        return 'Don’t grab the loose Knight on d5 yet! Look for a forcing in-between check (Zwischenzug) on the e-file first!';
      }
      if (ctx.stepIndex === 1) {
        return 'Great in-between check! Now recapture the Knight on d5 with either your Bishop (Bxd5) or your Rook (Rxd5).';
      }
      if (branch === 'bxd5') {
        if (ctx.stepIndex === 2) {
          return "Black pins your Bishop to your d1 Rook! Break the pin with check (Bxf7+) to uncover an attack on Black's Rook.";
        }
        return 'Black had to answer your check—now scoop up the undefended Rook on d8!';
      }
      if (branch.startsWith('rxd5')) {
        if (ctx.stepIndex === 2) {
          return 'Black tries a desperate check on e1! Escape safely using your h3 luft (Kh2) or block calmly with your Bishop (Bf1).';
        }
        if (ctx.stepIndex === 3) {
          return 'Black forgot their own back rank! Strike immediately with Rd8+.';
        }
        return 'Finish the job—capture the blocking Rook for checkmate!';
      }
      return 'Great in-between check! Now recapture the Knight on d5 with either your Bishop (Bxd5) or your Rook (Rxd5).';
    },
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'e1', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'd1', hasMoved: true},
        {color: 'white', type: 'bishop', sq: 'c4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'e8', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'd8', hasMoved: true},
        {color: 'black', type: 'knight', sq: 'd5', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
      ],
    },
    initialMoves: [],
    isMiddlegameLesson: true,
    isTacticsLesson: true,
    getTacticalCues: (ctx) => {
      const branch = ctx.branchId ?? 'root';
      if (ctx.stepIndex === 0) {
        return [
          {
            kind: 'discovery',
            fromSq: 'e1',
            toSq: 'e8',
            highlightSqs: ['e8'],
            label: 'CHECK!',
          },
        ];
      }
      if (ctx.stepIndex === 1) {
        return [
          {
            kind: 'attack',
            fromSq: 'c4',
            toSq: 'd5',
            highlightSqs: ['d5'],
            label: 'SAFE',
          },
          {
            kind: 'attack',
            fromSq: 'd1',
            toSq: 'd5',
          },
        ];
      }
      if (branch === 'bxd5') {
        if (ctx.stepIndex === 2) {
          return [
            {
              kind: 'pin',
              fromSq: 'd8',
              throughSq: 'd5',
              toSq: 'd1',
              highlightSqs: ['d8', 'd5', 'd1'],
              label: 'PIN',
            },
          ];
        }
        if (ctx.stepIndex === 3) {
          const bishopOnF7 = ctx.board.pieces.some(
            (p) =>
              p.color === 'white' &&
              p.type === 'bishop' &&
              p.row === 1 &&
              p.col === 5,
          );
          if (bishopOnF7) {
            return [
              {
                kind: 'discovery',
                fromSq: 'f7',
                toSq: 'g8',
                highlightSqs: ['g8'],
                label: 'CHECK!',
              },
              {
                kind: 'attack',
                fromSq: 'd1',
                toSq: 'd8',
                highlightSqs: ['d8'],
                label: 'FREE!',
              },
            ];
          }
          return [
            {
              kind: 'attack',
              fromSq: 'd1',
              toSq: 'd8',
              highlightSqs: ['d8'],
              label: 'FREE!',
            },
          ];
        }
      }
      if (branch.startsWith('rxd5')) {
        if (ctx.stepIndex === 2) {
          return [
            {
              kind: 'discovery',
              fromSq: 'e1',
              toSq: 'g1',
              highlightSqs: ['e1', 'g1'],
              label: 'CHECK!',
            },
          ];
        }
        if (ctx.stepIndex === 3) {
          return [
            {
              kind: 'attack',
              fromSq: 'd8',
              toSq: 'g8',
              highlightSqs: ['d8', 'e8', 'f8', 'g8'],
              label: 'WEAK BACK RANK',
            },
          ];
        }
        if (ctx.stepIndex === 4) {
          const blackRookOnE8 = ctx.board.pieces.some(
            (p) =>
              p.color === 'black' &&
              p.type === 'rook' &&
              p.row === 0 &&
              p.col === 4,
          );
          if (blackRookOnE8) {
            return [
              {
                kind: 'attack',
                fromSq: 'd8',
                toSq: 'e8',
                highlightSqs: ['e8', 'g8'],
                label: 'MATE!',
              },
            ];
          }
          return [
            {
              kind: 'discovery',
              fromSq: 'd8',
              toSq: 'g8',
              highlightSqs: ['d8', 'e8', 'f8', 'g8'],
              label: 'CHECK!',
            },
          ];
        }
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      const branch = ctx.branchId ?? 'root';

      // Step 1: Shared Zwischenzug Check
      if (ctx.stepIndex === 0) {
        if (move.uci === 'e1e8') {
          return {
            accepted: true,
            praise:
              '1. Rxe8+! Brilliant Zwischenzug—trading off Black’s attacking e8 Rook with check FIRST!',
            replyUci: 'd8e8',
            replyPraise:
              'Great in-between check! Now recapture the Knight on d5 with either your Bishop (Bxd5) or your Rook (Rxd5).',
            nextBranchId: 'root',
          };
        }
        if (move.uci === 'c4d5') {
          return {
            accepted: false,
            coachTip:
              'Watch out! If you recapture Bxd5 right away, Black hits you with ...Rxe1+, pulling your Rook away so ...Rxd5 wins your Bishop! Throw in Rxe8+ first.',
          };
        }
        if (move.uci === 'd1d5') {
          return {
            accepted: false,
            coachTip:
              'Careful—Rxd5 drops your e1 Rook to ...Rxe1+! Play the in-between check Rxe8+ first.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Throw in a forcing in-between check (Zwischenzug) first! Capture Re1×e8+!',
        };
      }

      // Step 2: Accept EITHER Recapture on d5 (Zero Mistake Penalty!)
      if (ctx.stepIndex === 1) {
        if (move.uci === 'c4d5') {
          return {
            accepted: true,
            praise:
              '2. Bxd5! Clean Bishop recapture—watch Black try 2... Rd8 to pin your Bishop to Rd1!',
            replyUci: 'e8d8',
            replyPraise:
              "Black pins your Bishop to your d1 Rook! Break the pin with check (Bxf7+) to uncover an attack on Black's Rook.",
            nextBranchId: 'bxd5',
          };
        }
        if (move.uci === 'd1d5') {
          return {
            accepted: true,
            praise:
              '2. Rxd5! Active Rook recapture—watch Black try a desperate back-rank check 2... Re1+!',
            replyUci: 'e8e1',
            replyPraise:
              'Black tries a desperate check on e1! Escape safely using your h3 luft (Kh2) or block calmly with your Bishop (Bf1).',
            nextBranchId: 'rxd5',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Recapture the Knight on d5 with either your Bishop (Bc4×d5) or your Rook (Rd1×d5)!',
        };
      }

      // Branch A — After 2. Bxd5 Rd8
      if (branch === 'bxd5') {
        if (ctx.stepIndex === 2) {
          if (move.uci === 'd5f7') {
            return {
              accepted: true,
              praise:
                '3. Bxf7+! Pin-breaking check—uncovering Rd1 directly onto Black’s Rook on d8!',
              replyUci: 'g8f7',
              replyPraise:
                'Black had to answer your check—now scoop up the undefended Rook on d8!',
            };
          }
          if (move.pieceType === 'rook') {
            return {
              accepted: false,
              coachTip:
                "Don't defend passively—break the pin with check using Bxf7+ so your Rook wins Rd8!",
            };
          }
          if (move.pieceType === 'bishop') {
            return {
              accepted: false,
              coachTip:
                'Moving your Bishop without check lets Black play ...Rxd1+! Play Bxf7+ with check instead.',
            };
          }
          return {
            accepted: false,
            coachTip:
              "Break the pin with check! Play Bd5×f7+ to uncover Rd1's attack on Black's Rook on d8.",
          };
        }

        // Branch A Step 4: 4. Rxd8
        if (move.uci === 'd1d8') {
          return {
            accepted: true,
            isComplete: true,
            praise:
              "Brilliant! After 1. Rxe8+ Rxe8 2. Bxd5 Rd8, the pin-breaking check 3. Bxf7+! uncovered Rd1 onto Rd8, letting you scoop up Black's last piece!",
          };
        }
        return {
          accepted: false,
          coachTip:
            'Black had to answer your check—now scoop up the undefended Rook on d8 with Rd1×d8!',
        };
      }

      // Branch B — After 2. Rxd5 Re1+
      if (ctx.stepIndex === 2) {
        if (move.uci === 'g1h2') {
          return {
            accepted: true,
            praise:
              '3. Kh2! Calmly escaping into your h3 luft—now Black still has back-rank trouble!',
            replyUci: 'a7a6',
            replyPraise:
              'Black forgot their own back rank! Strike immediately with Rd8+.',
            nextBranchId: 'rxd5_kh2',
          };
        }
        if (move.uci === 'c4f1') {
          return {
            accepted: true,
            praise:
              '3. Bf1! Blocking calmly with your Bishop—Black’s desperate check fizzles out!',
            replyUci: 'a7a6',
            replyPraise:
              'Black forgot their own back rank! Strike immediately with Rd8+.',
            nextBranchId: 'rxd5_bf1',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Escape the e1 check with Kh2 (using your h3 luft) or block calmly with Bf1!',
        };
      }

      if (ctx.stepIndex === 3) {
        if (move.uci === 'd5d8') {
          return {
            accepted: true,
            praise:
              '4. Rd8+! Punishing Black’s weak back rank—forcing Black’s Rook to block on e8!',
            replyUci: 'e1e8',
            replyPraise:
              'Finish the job—capture the blocking Rook for checkmate!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Black forgot their own back rank! Strike immediately with Rd5→d8+.',
        };
      }

      // Branch B Step 5: 5. Rxe8#
      if (move.uci === 'd8e8' || move.isCheckmate) {
        return {
          accepted: true,
          isComplete: true,
          praise:
            'Textbook counter-punishment! Whether escaping with Kh2 or blocking with Bf1, Black ignored their back rank and 4. Rd8+ Re8 5. Rxe8# delivered mate!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Finish the job—capture the blocking Rook with Rd8×e8# for checkmate!',
      };
    },
    getHint: (ctx, legalMoves) => {
      const branch = ctx.branchId ?? 'root';
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['e1e8'],
          'Hint: Throw in the forcing in-between check 1. Rxe8+! (Re1×e8+) FIRST.',
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['c4d5', 'd1d5'],
          'Hint: Play 2. Bxd5 (Bc4×d5) — 2. Rxd5 is also accepted!',
        );
      }
      if (branch === 'bxd5') {
        if (ctx.stepIndex === 2) {
          return pickHintFromPriority(
            legalMoves,
            ['d5f7'],
            'Hint: Break the pin with check—play 3. Bxf7+! (Bd5×f7+) to uncover Rd1 onto Rd8!',
          );
        }
        return pickHintFromPriority(
          legalMoves,
          ['d1d8'],
          'Hint: Scoop up Black’s undefended Rook with 4. Rxd8 (Rd1×d8)!',
        );
      }
      if (ctx.stepIndex === 2) {
        return pickHintFromPriority(
          legalMoves,
          ['g1h2', 'c4f1'],
          'Hint: Escape safely using your h3 luft with 3. Kh2 (Kg1→h2) — 3. Bf1 is also accepted!',
        );
      }
      if (ctx.stepIndex === 3) {
        return pickHintFromPriority(
          legalMoves,
          ['d5d8'],
          'Hint: Punish Black’s weak back rank with 4. Rd8+ (Rd5→d8+)!',
        );
      }
      return pickHintFromPriority(
        legalMoves,
        ['d8e8'],
        'Hint: Deliver Back-Rank Checkmate with 5. Rxe8# (Rd8×e8#)!',
      );
    },
  },

  // --------------------------------------------------------------------------
  // 11-9 · Greek Gift Sacrifice (Bxh7+!) (Tag: Complex Tactic)
  // Classic 5-move forced mating attack:
  // 1. Bxh7+! Kxh7 2. Ng5+! Kg8 3. Qh5! Nf6 4. exf6! gxf6 5. Qh7#
  // --------------------------------------------------------------------------
  '11-9': {
    id: '11-9',
    code: '11-9',
    title: 'Greek Gift Sacrifice (Bxh7+!)',
    category: 'Complex Tactic',
    playerSide: 'white',
    motto:
      'Classic Bishop sacrifice on h7 ripping open a castled King: follow with Ng5+!, Qh5!, clear the f6 defender with exf6!, and finish Qh7#!',
    objective:
      'Execute the textbook 5-move Greek Gift Sacrifice (1. Bxh7+! 2. Ng5+! 3. Qh5! 4. exf6! 5. Qh7#) for forced Checkmate.',
    totalSteps: 5,
    checklist: [
      'Greek Gift sacrifice (1. Bxh7+!)',
      'Check with Knight (2. Ng5+!)',
      'Threaten mate on h7 (3. Qh5!)',
      'Remove the defender (4. exf6!)',
      'Deliver Checkmate (5. Qh7#)',
    ],
    stepPrompts: [
      'Black’s h7 pawn sits undefended by any minor piece! Unleash the classic Greek Gift Sacrifice: Bd3×h7+!',
      'Black accepted with 1... Kxh7! Check with your Knight first (Nf3→g5+) to control h7 & f7 and open the d1–h5 diagonal.',
      'Black retreated to g8! Swing Qd1→h5 to threaten unstoppable Qh7# Checkmate!',
      'Black jumped 3... Nf6 to guard h7 and attack your Queen! Capture the Knight first with e5×f6!',
      'Black recaptured 4... gxf6—threatening ...fxg5! Deliver Checkmate right now with Qh5→h7#!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'queen', sq: 'd1', hasMoved: false},
        {color: 'white', type: 'bishop', sq: 'd3', hasMoved: true},
        {color: 'white', type: 'knight', sq: 'f3', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'a1', hasMoved: false},
        {color: 'white', type: 'rook', sq: 'f1', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'c3', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'd4', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'e5', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'queen', sq: 'c7', hasMoved: true},
        {color: 'black', type: 'bishop', sq: 'c8', hasMoved: false},
        {color: 'black', type: 'rook', sq: 'a8', hasMoved: false},
        {color: 'black', type: 'rook', sq: 'f8', hasMoved: true},
        {color: 'black', type: 'knight', sq: 'd7', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'c5', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'd5', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'e6', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
      ],
    },
    initialMoves: [],
    isMiddlegameLesson: true,
    isTacticsLesson: true,
    getTacticalCues: (ctx) => {
      if (ctx.stepIndex === 0) {
        return [
          {
            kind: 'attack',
            fromSq: 'd3',
            toSq: 'h7',
            highlightSqs: ['h7'],
            label: 'SAC!',
          },
        ];
      }
      if (ctx.stepIndex === 3) {
        return [
          {
            kind: 'defender',
            fromSq: 'f6',
            toSq: 'h7',
            highlightSqs: ['f6', 'h7'],
            label: 'GUARDS h7',
          },
        ];
      }
      if (ctx.stepIndex === 4) {
        return [
          {
            kind: 'attack',
            fromSq: 'h5',
            toSq: 'h7',
            highlightSqs: ['h7'],
            label: 'MATE!',
          },
          {
            kind: 'defender',
            fromSq: 'g5',
            toSq: 'h7',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      switch (ctx.stepIndex) {
        case 0:
          if (move.uci === 'd3h7') {
            return {
              accepted: true,
              praise:
                '1. Bxh7+! Greek Gift Sacrifice—ripping open Black’s castled King shelter!',
              replyUci: 'g8h7',
              replyPraise:
                'Black accepts with 1... Kxh7! Check with your Knight first (Nf3→g5+) to control h7 and f7.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Unleash the classic Greek Gift Sacrifice! Capture Bd3×h7+ to rip open Black’s King shelter.',
          };

        case 1:
          if (move.uci === 'f3g5') {
            return {
              accepted: true,
              praise:
                '2. Ng5+! Checking the King while sealing f7 and h7 and opening the d1–h5 diagonal for your Queen!',
              replyUci: 'h7g8',
              replyPraise:
                'Black retreats 2... Kg8! Swing Qd1→h5 to threaten unstoppable Qh7# Checkmate!',
            };
          }
          if (move.uci === 'd1h5') {
            return {
              accepted: false,
              coachTip:
                'Check with your Knight first (Ng5+) to control h7 and f7!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Check with your Knight first! Leap Nf3→g5+ to control h7 and f7 and open the Queen’s diagonal.',
          };

        case 2:
          if (move.uci === 'd1h5') {
            return {
              accepted: true,
              praise:
                '3. Qh5! Bringing the Queen in with an unstoppable threat of Qh7# Checkmate!',
              replyUci: 'd7f6',
              replyPraise:
                'Black tries to block and attack your Queen with 3... Nf6! Capture e5×f6 first so h7 is unguarded again.',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Bring your Queen into the attack along the opened diagonal! Play Qd1→h5 threatening Qh7#.',
          };

        case 3:
          if (move.uci === 'e5f6') {
            return {
              accepted: true,
              praise:
                '4. exf6! Removing the f6 Knight so h7 is unguarded again!',
              replyUci: 'g7f6',
              replyPraise:
                'Black recaptured 4... gxf6, threatening ...fxg5! Deliver Checkmate right now with Qh5→h7#!',
            };
          }
          if (move.uci === 'h5h7') {
            return {
              accepted: false,
              coachTip:
                "Watch out—Black's f6 Knight guards h7! Capture exf6 first.",
            };
          }
          return {
            accepted: false,
            coachTip:
              'Remove Black’s defending Knight on f6 first! Capture with e5×f6.',
          };

        default:
          if (move.uci === 'h5h7' || move.isCheckmate) {
            return {
              accepted: true,
              praise:
                '5. Qh7# — Checkmate! Defended by Ng5—capturing the Knight leaves Kg8 in check, and Rf8 blocks f8!',
            };
          }
          return {
            accepted: false,
            coachTip:
              'Black threatens ...fxg5! Deliver Checkmate right now with Qh5→h7# (defended by Ng5).',
          };
      }
    },
    getHint: (ctx, legalMoves) => {
      const hints: Array<{uci: string; msg: string}> = [
        {
          uci: 'd3h7',
          msg: 'Hint: Start the Greek Gift Sacrifice with 1. Bxh7+! (Bd3×h7+)!',
        },
        {
          uci: 'f3g5',
          msg: 'Hint: Check with your Knight first—play 2. Ng5+! (Nf3→g5+)!',
        },
        {
          uci: 'd1h5',
          msg: 'Hint: Swing your Queen into the attack with 3. Qh5! (Qd1→h5)!',
        },
        {
          uci: 'e5f6',
          msg: 'Hint: Remove the defender of h7 first with 4. exf6! (e5×f6)!',
        },
        {
          uci: 'h5h7',
          msg: 'Hint: Deliver Checkmate with 5. Qh7# (Qh5→h7#)!',
        },
      ];
      const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
      return pickHintFromPriority(legalMoves, [h.uci], h.msg);
    },
  },

  // --------------------------------------------------------------------------
  // 11-10 · Trading While Ahead (Simplify & Convert) (Tag: Positional)
  // Up a full Rook (Q + 2R + 5P vs Q + 1R + 6P):
  // 1. Qxd6 cxd6 2. Rfe1 (or Rae1) Rxe1(+) 3. Rxe1 (remaining Rook!)
  // --------------------------------------------------------------------------
  '11-10': {
    id: '11-10',
    code: '11-10',
    title: 'Trading While Ahead (Simplify & Convert)',
    category: 'Positional',
    playerSide: 'white',
    motto:
      'When ahead material (like a full Rook), trade Queens and active pieces to wipe out all counterplay and win effortlessly!',
    objective:
      'Trade Queens immediately (1. Qxd6), offer the final Rook trade on the open e-file (2. Rfe1 or Rae1), and recapture (3. Rxe1) to convert cleanly!',
    totalSteps: 3,
    checklist: [
      'Trade Queens ahead (1. Qxd6)',
      'Offer Rook trade (2. Rfe1 / Rae1)',
      'Recapture & convert (3. Rxe1)',
    ],
    stepPrompts: [
      'You are up a FULL ROOK (Q+2R vs Q+R)! Shut down all Black counterplay by trading Queens immediately (Qd4×d6).',
      'Queens are off the board! Challenge Black’s last active piece by offering a Rook trade on the open e-file (Rfe1 or Rae1).',
      'Black traded Rooks on e1! Recapture with your remaining Rook—leaving you up a full Rook with zero Black pieces left!',
    ],
    initialPosition: {
      turn: 'white',
      pieces: [
        {color: 'white', type: 'king', sq: 'g1', hasMoved: true},
        {color: 'white', type: 'queen', sq: 'd4', hasMoved: true},
        {color: 'white', type: 'rook', sq: 'a1', hasMoved: false},
        {color: 'white', type: 'rook', sq: 'f1', hasMoved: true},
        {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'b2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
        {color: 'white', type: 'pawn', sq: 'h3', hasMoved: true},
        {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
        {color: 'black', type: 'queen', sq: 'd6', hasMoved: true},
        {color: 'black', type: 'rook', sq: 'e8', hasMoved: true},
        {color: 'black', type: 'pawn', sq: 'a7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'c7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
        {color: 'black', type: 'pawn', sq: 'h7', hasMoved: false},
      ],
    },
    initialMoves: [],
    isMiddlegameLesson: true,
    getPositionalCues: (ctx) => {
      if (ctx.stepIndex >= 1) {
        return [
          {
            kind: 'openFile',
            fileCol: 4,
            label: ctx.stepIndex === 1 ? 'OPEN e-FILE' : 'e-FILE',
          },
        ];
      }
      return [];
    },
    getTacticalCues: (ctx) => {
      if (ctx.stepIndex === 0) {
        return [
          {
            kind: 'swap',
            fromSq: 'd4',
            toSq: 'd6',
            highlightSqs: ['d6'],
            label: 'TRADE Qs',
          },
        ];
      }
      return [];
    },
    evaluateMove: (ctx, move) => {
      if (ctx.stepIndex === 0) {
        if (move.uci === 'd4d6') {
          return {
            accepted: true,
            praise:
              '1. Qxd6! Smart simplification—trading Queens while up a full Rook eliminates all Black counterplay!',
            replyUci: 'c7d6',
            replyPraise:
              'Black recaptures 1... cxd6! Now offer to trade Black’s last Rook on the open e-file (Rfe1 or Rae1).',
          };
        }
        if (move.uci === 'd4a7') {
          return {
            accepted: false,
            coachTip:
              "You're already up a full Rook! Don't go pawn-hunting while Black's Queen stays active—trade Queens cleanly with Qxd6!",
          };
        }
        if (move.uci === 'a1d1' || move.uci === 'f1d1') {
          return {
            accepted: false,
            coachTip:
              "Even simpler: capture Black's Queen directly (Qxd6) to shut down counterplay right away!",
          };
        }
        return {
          accepted: false,
          coachTip:
            'You’re up a full Rook—trade Queens cleanly right away with Qd4×d6!',
        };
      }

      if (ctx.stepIndex === 1) {
        if (move.uci === 'f1e1') {
          return {
            accepted: true,
            praise:
              '2. Rfe1! Offering the final Rook trade on the open e-file!',
            replyUci: 'e8e1',
            replyPraise:
              'Black trades with 2... Rxe1+! Recapture with your remaining Rook (Ra1×e1) to convert cleanly!',
          };
        }
        if (move.uci === 'a1e1') {
          return {
            accepted: true,
            praise:
              '2. Rae1! Challenging Black’s last active piece on the open e-file!',
            replyUci: 'e8e1',
            replyPraise:
              'Black trades with 2... Rxe1! Recapture with your remaining Rook (Rf1×e1) to convert cleanly!',
          };
        }
        if (move.uci === 'a1d1' || move.uci === 'f1d1') {
          return {
            accepted: false,
            coachTip:
              "Attacking d6 is fine, but there's an even simpler win: offer to trade Black's last Rook right now (Rfe1 or Rae1)!",
          };
        }
        return {
          accepted: false,
          coachTip:
            'Offer to trade Black’s last active Rook on the open e-file (Rfe1 or Rae1)!',
        };
      }

      // Step 3: Dynamically accept recapturing with the remaining Rook
      const whiteRookMove2 = ctx.playerHistoryUci[1];
      const expectedRecapture =
        whiteRookMove2 === 'a1e1' ? 'f1e1' : 'a1e1';
      if (move.uci === expectedRecapture) {
        const recapSan = whiteRookMove2 === 'a1e1' ? 'Rf1×e1' : 'Ra1×e1';
        return {
          accepted: true,
          praise: `3. Rxe1 (${recapSan})! Simplified & converted—up a full Rook with zero Black pieces left (and even threatening Re8#)!`,
        };
      }
      return {
        accepted: false,
        coachTip:
          whiteRookMove2 === 'a1e1'
            ? 'Recapture Black’s last Rook cleanly with Rf1×e1!'
            : 'Recapture Black’s last Rook cleanly with Ra1×e1!',
      };
    },
    getHint: (ctx, legalMoves) => {
      if (ctx.stepIndex === 0) {
        return pickHintFromPriority(
          legalMoves,
          ['d4d6'],
          'Hint: Trade Queens immediately while up a full Rook—play 1. Qxd6 (Qd4×d6)!',
        );
      }
      if (ctx.stepIndex === 1) {
        return pickHintFromPriority(
          legalMoves,
          ['f1e1', 'a1e1'],
          'Hint: Offer the final Rook trade on the open e-file—play 2. Rfe1 (Rae1 also works)!',
        );
      }
      const whiteRookMove2 = ctx.playerHistoryUci[1];
      const expectedRecapture =
        whiteRookMove2 === 'a1e1' ? 'f1e1' : 'a1e1';
      const recapLabel = whiteRookMove2 === 'a1e1' ? 'Rf1×e1' : 'Ra1×e1';
      return pickHintFromPriority(
        legalMoves,
        [expectedRecapture],
        `Hint: Recapture Black’s last Rook with 3. Rxe1 (${recapLabel})—up a full Rook with zero Black pieces left!`,
      );
    },
  },
};

interface RepertoireStepDef {
  uci: string;
  san: string;
  prompt: string;
  praise: string;
  replyUci?: string;
  replySan?: string;
  replyPraise?: string;
  tip?: string;
}

interface RepertoireLessonDef {
  id: string;
  title: string;
  wing: 1 | 2 | 3;
  category: 'Trap & Attack' | 'White Repertoire' | 'Black Repertoire';
  playerSide: ChessColor;
  coreIdea: string;
  initialMoves?: string[];
  animateLastInitialMove?: boolean;
  showCenterZone?: boolean;
  showFianchettoDiagonals?: boolean;
  steps: RepertoireStepDef[];
}

function createRepertoireLesson(def: RepertoireLessonDef): OpeningLessonSpec {
  const isBlack = def.playerSide === 'black';
  return {
    id: def.id,
    code: def.id,
    title: def.title,
    category: def.category,
    playerSide: def.playerSide,
    motto: def.coreIdea,
    coreIdea: def.coreIdea,
    objective: def.coreIdea,
    totalSteps: def.steps.length,
    checklist: def.steps.map((s, idx) => {
      const moveNum = idx + 1;
      const prefix = isBlack ? `${moveNum}...` : `${moveNum}.`;
      return `${prefix} ${s.san}`;
    }),
    stepPrompts: def.steps.map((s) => s.prompt),
    initialMoves: def.initialMoves ?? [],
    animateLastInitialMove: def.animateLastInitialMove,
    showCenterZone: def.showCenterZone,
    showFianchettoDiagonals: def.showFianchettoDiagonals,
    isRepertoireLesson: true,
    repertoireWing: def.wing,
    evaluateMove: (ctx, move) => {
      const step = def.steps[ctx.stepIndex];
      if (!step) {
        return {
          accepted: false,
          coachTip: `Review the ${def.title} move order and try again.`,
        };
      }
      if (move.uci === step.uci) {
        const isLast = ctx.stepIndex >= def.steps.length - 1;
        return {
          accepted: true,
          praise: step.praise,
          replyUci: isLast ? undefined : step.replyUci,
          replyPraise: isLast ? undefined : step.replyPraise,
          isComplete: isLast ? true : undefined,
        };
      }
      const nextNum = ctx.stepIndex + 1;
      const moveLabel = isBlack ? `${nextNum}... ${step.san}` : `${nextNum}. ${step.san}`;
      const baseTip = step.tip
        ? `${step.tip} (In the ${def.title}, play ${moveLabel}.)`
        : `You played ${move.san} — in the ${def.title}, stay on the repertoire line with ${moveLabel}!`;
      return {
        accepted: false,
        coachTip: baseTip,
      };
    },
    getHint: (ctx, legalMoves) => {
      const step = def.steps[ctx.stepIndex];
      if (!step) return null;
      const nextNum = ctx.stepIndex + 1;
      const moveLabel = isBlack ? `${nextNum}... ${step.san}` : `${nextNum}. ${step.san}`;
      return pickHintFromPriority(
        legalMoves,
        [step.uci],
        `Hint: ${def.title} — play ${moveLabel}. ${step.prompt}`,
      );
    },
  };
}

// ============================================================================
// CHAPTER 12 — THE OPENING REPERTOIRE (20 DRILLS ACROSS 3 WINGS)
// ============================================================================

// 12-1 · Scholar's Mate (2 Variations — accepts both 2. Bc4 and 2. Qh5 naturally)
OPENING_LESSONS['12-1'] = {
  id: '12-1',
  code: '12-1',
  title: "Scholar's Mate",
  category: 'Trap & Attack',
  playerSide: 'white',
  motto:
    'Targets the weak f7 square early; developing the bishop first disguises the threat.',
  coreIdea:
    'Targets the weak f7 square early; developing the bishop first disguises the threat.',
  objective:
    'Targets the weak f7 square early; developing the bishop first disguises the threat.',
  totalSteps: 4,
  initialBranchId: 'main',
  variations: [
    {
      id: 'main',
      label: 'Main: Bc4 first',
      shortLabel: 'Main: Bc4',
      subtitle: '1. e4 e5 2. Bc4 Bc5 3. Qh5 Nf6 4. Qxf7#',
      totalSteps: 4,
    },
    {
      id: 'alt',
      label: 'Alt: Qh5 first',
      shortLabel: 'Alt: Qh5',
      subtitle: '1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#',
      totalSteps: 4,
    },
  ],
  checklist: ['1. e4', '2. Bc4', '3. Qh5', '4. Qxf7#'],
  getChecklist: (ctx) =>
    ctx.branchId === 'alt'
      ? ['1. e4', '2. Qh5', '3. Bc4', '4. Qxf7#']
      : ['1. e4', '2. Bc4', '3. Qh5', '4. Qxf7#'],
  getStepPrompt: (ctx) => {
    const isAlt = ctx.branchId === 'alt';
    switch (ctx.stepIndex) {
      case 0:
        return 'Open the Queen and f1 Bishop diagonals immediately with 1. e4.';
      case 1:
        return isAlt
          ? 'Bring the Queen out early with 2. Qh5 to eye e5 and f7 (2. Bc4 also switches to Main).'
          : 'Develop 2. Bc4 first to disguise the threat on f7 (2. Qh5 also switches to Alt).';
      case 2:
        return isAlt
          ? 'Black guarded e5 with 2... Nc6. Add a second attacker to f7 with 3. Bc4!'
          : 'Black mirrored 2... Bc5. Swing your Queen to h5 (3. Qh5) threatening f7!';
      default:
        return 'Strike f7 with your Queen (defended by Bc4) for checkmate!';
    }
  },
  initialMoves: [],
  showCenterZone: true,
  isRepertoireLesson: true,
  repertoireWing: 1,
  evaluateMove: (ctx, move) => {
    const isAlt = ctx.branchId === 'alt';
    if (ctx.stepIndex === 0) {
      if (move.uci === 'e2e4') {
        return {
          accepted: true,
          praise: '1. e4! Opening crisp diagonals for Bf1 and Qd1 toward f7.',
          replyUci: 'e7e5',
          replyPraise: isAlt
            ? 'Black mirrors 1... e5. Swing your Queen out with 2. Qh5 (or play 2. Bc4 for Main)!'
            : 'Black mirrors 1... e5. Develop 2. Bc4 first to disguise the threat (or 2. Qh5 for Alt)!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Start with 1. e4 to open diagonals for your Bishop and Queen toward f7.',
      };
    }

    if (ctx.stepIndex === 1) {
      if (move.uci === 'f1c4') {
        return {
          accepted: true,
          nextBranchId: 'main',
          praise:
            '2. Bc4! Developing the bishop first disguises your early attack on f7.',
          replyUci: 'f8c5',
          replyPraise:
            'Black mirrors with 2... Bc5. Now swing your Queen to h5 (3. Qh5) targeting f7!',
        };
      }
      if (move.uci === 'd1h5') {
        return {
          accepted: true,
          nextBranchId: 'alt',
          praise:
            '2. Qh5! Putting immediate pressure on e5 and the vulnerable f7 pawn.',
          replyUci: 'b8c6',
          replyPraise:
            'Black guards e5 with 2... Nc6. Add a second attacker to f7 with 3. Bc4!',
        };
      }
      return {
        accepted: false,
        coachTip: `You played ${move.san} — both 2. Bc4 (Main) and 2. Qh5 (Alt) are accepted here!`,
      };
    }

    if (ctx.stepIndex === 2) {
      if (isAlt) {
        if (move.uci === 'f1c4') {
          return {
            accepted: true,
            praise:
              '3. Bc4! Queen and Bishop now form a deadly battery aimed straight at f7.',
            replyUci: 'g8f6',
            replyPraise:
              'Black blunders with 3... Nf6?! (instead of 3... g6!). Deliver checkmate!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Aim your f1 Bishop at f7 along the a2–g8 diagonal with 3. Bc4!',
        };
      }
      if (move.uci === 'd1h5') {
        return {
          accepted: true,
          praise:
            '3. Qh5! Bishop and Queen now team up directly against the weak f7 pawn.',
          replyUci: 'g8f6',
          replyPraise:
            'Black blunders with 3... Nf6?! (instead of 3... Qe7 or 3... g6!). Deliver checkmate!',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Swing your Queen out to h5 (3. Qh5) to complete the battery aimed at f7!',
      };
    }

    if (move.uci === 'h5f7' || move.isCheckmate) {
      return {
        accepted: true,
        isComplete: true,
        praise: isAlt
          ? "4. Qxf7# — Scholar's Mate (Alt order)! Remember: against early Qh5, 3... g6! refutes it."
          : "4. Qxf7# — Scholar's Mate (Main order)! Developing Bc4 first disguised the threat on f7.",
      };
    }
    return {
      accepted: false,
      coachTip: 'Capture on f7 with your Queen (4. Qxf7#) — Bc4 defends her!',
    };
  },
  getHint: (ctx, legalMoves) => {
    const isAlt = ctx.branchId === 'alt';
    if (ctx.stepIndex === 0) {
      return pickHintFromPriority(
        legalMoves,
        ['e2e4'],
        "Hint: Scholar's Mate — play 1. e4 to open diagonals toward f7.",
      );
    }
    if (ctx.stepIndex === 1) {
      return isAlt
        ? pickHintFromPriority(
            legalMoves,
            ['d1h5'],
            'Hint (Alt): Play 2. Qh5 to target e5 and f7 early (2. Bc4 also works for Main).',
          )
        : pickHintFromPriority(
            legalMoves,
            ['f1c4'],
            'Hint (Main): Play 2. Bc4 first to disguise the threat on f7 (2. Qh5 also works for Alt).',
          );
    }
    if (ctx.stepIndex === 2) {
      return isAlt
        ? pickHintFromPriority(
            legalMoves,
            ['f1c4'],
            'Hint: Play 3. Bc4 to double up with Qh5 against f7!',
          )
        : pickHintFromPriority(
            legalMoves,
            ['d1h5'],
            'Hint: Play 3. Qh5 to double up with Bc4 against f7!',
          );
    }
    return pickHintFromPriority(
      legalMoves,
      ['h5f7'],
      'Hint: Capture f7 with your Queen (4. Qxf7#) for checkmate!',
    );
  },
};

// 12-2 · Fried Liver Attack (2 Variations: Full Mate 4... d5 & Rook Fork 4... d6)
OPENING_LESSONS['12-2'] = {
  id: '12-2',
  code: '12-2',
  title: 'Fried Liver Attack',
  category: 'Trap & Attack',
  playerSide: 'white',
  motto:
    'Punishes passive defense (4... d6) with a Queen/Rook fork, or sacrifices on f7 to hunt the King down to e6#.',
  coreIdea:
    'Punishes passive defense (4... d6) with a Queen/Rook fork, or sacrifices on f7 to hunt the King down to e6#.',
  objective:
    'Punishes passive defense (4... d6) with a Queen/Rook fork, or sacrifices on f7 to hunt the King down to e6#.',
  totalSteps: 10,
  initialBranchId: 'full_mate',
  smartVariationRotation: true,
  variations: [
    {
      id: 'full_mate',
      label: 'Full Mate',
      shortLabel: 'Full Mate',
      subtitle: '4... d5 line · 10. Qxe6#',
      totalSteps: 10,
    },
    {
      id: 'rook_fork',
      label: 'Rook Fork',
      shortLabel: 'Rook Fork',
      subtitle: '4... d6 line · 6. Nxh8',
      totalSteps: 6,
    },
  ],
  getTotalSteps: (ctx) => (ctx.branchId === 'rook_fork' ? 6 : 10),
  checklist: [
    '1. e4',
    '2. Nf3',
    '3. Bc4',
    '4. Ng5',
    '5. exd5',
    '6. Nxf7',
    '7. Qf3+',
    '8. Bxd5+',
    '9. Qxd5+',
    '10. Qxe6#',
  ],
  getChecklist: (ctx) =>
    ctx.branchId === 'rook_fork'
      ? ['1. e4', '2. Nf3', '3. Bc4', '4. Ng5', '5. Nxf7', '6. Nxh8']
      : [
          '1. e4',
          '2. Nf3',
          '3. Bc4',
          '4. Ng5',
          '5. exd5',
          '6. Nxf7',
          '7. Qf3+',
          '8. Bxd5+',
          '9. Qxd5+',
          '10. Qxe6#',
        ],
  getStepPrompt: (ctx) => {
    const isRookFork = ctx.branchId === 'rook_fork';
    switch (ctx.stepIndex) {
      case 0:
        return 'Claim the center and open lines with 1. e4.';
      case 1:
        return 'Develop Ng1→f3 to attack e5 and clear the kingside.';
      case 2:
        return 'Place your Bishop on c4 eyeing the vulnerable f7 square.';
      case 3:
        return 'Jump Nf3→g5 to attack f7 twice (with Bc4 and Ng5).';
      case 4:
        return isRookFork
          ? 'Black defended passively with 4... d6! Fork Queen and Rook with 5. Nxf7!'
          : 'Black struck back with 4... d5. Capture the pawn with 5. exd5!';
      case 5:
        return isRookFork
          ? 'Black saved the Queen with 5... Qe7. Win the corner Rook with 6. Nxh8!'
          : 'Black recaptured 5... Nxd5?! — unleash the Fried Liver sacrifice on f7 (6. Nxf7)!';
      case 6:
        return 'Check the exposed King on f7 and attack d5 together with 7. Qf3+!';
      case 7:
        return 'Black retreated 7... Kg8! Capture on d5 with check (8. Bxd5+)!';
      case 8:
        return 'Black traded Queens on d5! Recapture with check (9. Qxd5+)!';
      default:
        return 'Black blocked with 9... Be6! Capture on e6 for checkmate (10. Qxe6#)!';
    }
  },
  initialMoves: [],
  showCenterZone: true,
  isRepertoireLesson: true,
  repertoireWing: 1,
  evaluateMove: (ctx, move) => {
    const isRookFork = ctx.branchId === 'rook_fork';
    if (ctx.stepIndex === 0) {
      if (move.uci === 'e2e4') {
        return {
          accepted: true,
          praise: '1. e4! Classic open-game start.',
          replyUci: 'e7e5',
          replyPraise: 'Black replies 1... e5. Develop your kingside Knight to f3!',
        };
      }
      return {
        accepted: false,
        coachTip: 'Open with 1. e4 to start the Fried Liver Attack.',
      };
    }
    if (ctx.stepIndex === 1) {
      if (move.uci === 'g1f3') {
        return {
          accepted: true,
          praise: '2. Nf3! Developing with a direct threat on e5.',
          replyUci: 'b8c6',
          replyPraise: 'Black defends e5 with 2... Nc6. Aim your Bishop at f7!',
        };
      }
      return {
        accepted: false,
        coachTip: 'Play 2. Nf3 to attack e5 and clear the kingside.',
      };
    }
    if (ctx.stepIndex === 2) {
      if (move.uci === 'f1c4') {
        return {
          accepted: true,
          praise: '3. Bc4! The Italian setup targeting f7.',
          replyUci: 'g8f6',
          replyPraise: 'Two Knights Defense (3... Nf6)! Launch the Fried Liver jump 4. Ng5!',
        };
      }
      return {
        accepted: false,
        coachTip: 'Play 3. Bc4 to aim straight at the weak f7 pawn.',
      };
    }
    if (ctx.stepIndex === 3) {
      if (move.uci === 'f3g5') {
        return {
          accepted: true,
          praise: '4. Ng5! Threatening to crash through on f7 immediately.',
          replyUci: isRookFork ? 'd7d6' : 'd7d5',
          replyPraise: isRookFork
            ? 'Black responds passively with 4... d6! Punish it with the Queen/Rook fork 5. Nxf7!'
            : 'Black strikes the center with 4... d5. Capture the pawn with 5. exd5!',
        };
      }
      return {
        accepted: false,
        coachTip: 'Jump 4. Ng5 to pile a second attacker onto f7!',
      };
    }

    if (isRookFork) {
      if (ctx.stepIndex === 4) {
        if (move.uci === 'g5f7') {
          return {
            accepted: true,
            praise:
              '5. Nxf7! Brutal Knight fork hitting Black’s Queen (d8) and Rook (h8) at once!',
            replyUci: 'd8e7',
            replyPraise:
              'Black rescues the Queen with 5... Qe7. Scoop up the trapped Rook with 6. Nxh8!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Black left f7 under-defended after 4... d6! Play 5. Nxf7 to fork Qd8 and Rh8!',
        };
      }
      if (move.uci === 'f7h8') {
        return {
          accepted: true,
          isComplete: true,
          praise:
            '6. Nxh8! Winning the corner Rook cleanly via the f7 Knight fork against passive 4... d6!',
        };
      }
      return {
        accepted: false,
        coachTip: 'Cash in on your fork by capturing the h8 Rook (6. Nxh8)!',
      };
    }

    // Full Mate line (4... d5)
    switch (ctx.stepIndex) {
      case 4:
        if (move.uci === 'e4d5') {
          return {
            accepted: true,
            praise: '5. exd5! Opening the e-file while keeping Bc4 aimed at f7.',
            replyUci: 'f6d5',
            replyPraise:
              'Black recaptures 5... Nxd5?! — now unleash the Fried Liver sacrifice 6. Nxf7!',
          };
        }
        return {
          accepted: false,
          coachTip: 'Capture on d5 with your e4 pawn (5. exd5)!',
        };
      case 5:
        if (move.uci === 'g5f7') {
          return {
            accepted: true,
            praise: '6. Nxf7! Dragging Black’s King out into the open center.',
            replyUci: 'e8f7',
            replyPraise:
              'Black accepts with 6... Kxf7. Swing your Queen to f3+ to attack King and Knight!',
          };
        }
        return {
          accepted: false,
          coachTip: 'Sacrifice your Knight on f7 (6. Nxf7) to fork Queen + Rook!',
        };
      case 6:
        if (move.uci === 'd1f3') {
          return {
            accepted: true,
            praise:
              '7. Qf3+! Checking Kf7 while piling onto the pinned Knight on d5!',
            replyUci: 'f7g8',
            replyPraise:
              'Black steps back with 7... Kg8. Capture the Knight with check (8. Bxd5+)!',
          };
        }
        return {
          accepted: false,
          coachTip: 'Play 7. Qf3+ to check Kf7 and target d5 together!',
        };
      case 7:
        if (move.uci === 'c4d5') {
          return {
            accepted: true,
            praise:
              '8. Bxd5+! Winning the Knight with a piercing diagonal check straight to g8!',
            replyUci: 'd8d5',
            replyPraise:
              'Black gives up the Queen (8... Qxd5). Recapture with check (9. Qxd5+)!',
          };
        }
        return {
          accepted: false,
          coachTip: 'Take the Knight on d5 with your Bishop for check (8. Bxd5+)!',
        };
      case 8:
        if (move.uci === 'f3d5') {
          return {
            accepted: true,
            praise: '9. Qxd5+! Winning Black’s Queen with check!',
            replyUci: 'c8e6',
            replyPraise:
              'Black blocks with 9... Be6 — the only legal move! Finish with 10. Qxe6#!',
          };
        }
        return {
          accepted: false,
          coachTip: 'Recapture Black’s Queen with check (9. Qxd5+)!',
        };
      default:
        if (move.uci === 'd5e6' || move.isCheckmate) {
          return {
            accepted: true,
            isComplete: true,
            praise:
              '10. Qxe6# — Checkmate! Full Fried Liver hunt complete — Black’s King is trapped on g8!',
          };
        }
        return {
          accepted: false,
          coachTip: 'Capture the e6 Bishop with your Queen (10. Qxe6#) for checkmate!',
        };
    }
  },
  getHint: (ctx, legalMoves) => {
    const isRookFork = ctx.branchId === 'rook_fork';
    const seq = isRookFork
      ? [
          {uci: 'e2e4', msg: 'Hint: Play 1. e4 to claim the center.'},
          {uci: 'g1f3', msg: 'Hint: Play 2. Nf3 attacking e5.'},
          {uci: 'f1c4', msg: 'Hint: Play 3. Bc4 eyeing f7.'},
          {uci: 'f3g5', msg: 'Hint: Play 4. Ng5 attacking f7 twice.'},
          {uci: 'g5f7', msg: 'Hint (Rook Fork): Play 5. Nxf7 to fork Qd8 and Rh8!'},
          {uci: 'f7h8', msg: 'Hint (Rook Fork): Play 6. Nxh8 to win the corner Rook!'},
        ]
      : [
          {uci: 'e2e4', msg: 'Hint: Play 1. e4 to claim the center.'},
          {uci: 'g1f3', msg: 'Hint: Play 2. Nf3 attacking e5.'},
          {uci: 'f1c4', msg: 'Hint: Play 3. Bc4 eyeing f7.'},
          {uci: 'f3g5', msg: 'Hint: Play 4. Ng5 attacking f7 twice.'},
          {uci: 'e4d5', msg: 'Hint (Full Mate): Play 5. exd5 to open the center.'},
          {uci: 'g5f7', msg: 'Hint (Full Mate): Sacrifice with 6. Nxf7!'},
          {uci: 'd1f3', msg: 'Hint (Full Mate): Play 7. Qf3+ double attack!'},
          {uci: 'c4d5', msg: 'Hint (Full Mate): Capture with check — 8. Bxd5+!'},
          {uci: 'f3d5', msg: 'Hint (Full Mate): Recapture with check — 9. Qxd5+!'},
          {uci: 'd5e6', msg: 'Hint (Full Mate): Deliver mate with 10. Qxe6#!'},
        ];
    const h = seq[Math.min(ctx.stepIndex, seq.length - 1)];
    return pickHintFromPriority(legalMoves, [h.uci], h.msg);
  },
};

// 12-12 · Tayler Opening (4 Variations — White)
// Variation 1 (solid_setup): 1. e4 e5 2. Nf3 Nc6 3. Be2 Nf6 4. d3 d5 5. Nbd2 (existing line preserved verbatim)
// Variation 2 (main_line):   1. e4 e5 2. Nf3 Nc6 3. Be2 Nf6 4. Nc3 Bb4 5. Nd5 Nxd5 6. exd5 Nd4 7. c3 Nxf3+ 8. Bxf3 Bc5 9. O-O O-O
// Variation 3 (fork_mate):   1. e4 e5 2. Nf3 Nc6 3. Be2 Bc5 4. Nxe5 Nxe5 5. d4 Bxd4 6. Qxd4 Nc6 7. Qxg7 Qf6 8. Bh6 Nd4 9. Qf8#
// Variation 4 (fork_rook):   1. e4 e5 2. Nf3 Nc6 3. Be2 Bc5 4. Nxe5 Nxe5 5. d4 Bxd4 6. Qxd4 Nc6 7. Qxg7 Qf6 8. Bh6 Qxh6 9. Qxh8 Qc1+ 10. Bd1 Kf8 11. O-O Qh6 12. Qc3
const TAYLER_CORE_IDEAS: Record<string, string> = {
  solid_setup:
    'Sidesteps heavy 1. e4 e5 theory with a calm, solid setup that keeps all pieces flexible.',
  main_line:
    'Trades off the central knights, gains space with c3, and castles safely with a clean, active position.',
  fork_mate:
    "Punishes 3... Bc5 with the Nxe5 + d4 fork trick, then uses Bh6 to set up a sneaky mate while Black's g8 knight blocks the rook.",
  fork_rook:
    'If Black takes the bishop on h6, scoop up the h8 rook, block the c1 check calmly with Bd1, castle, and bring the Queen safely home.',
};

const TAYLER_CHECKLISTS: Record<string, string[]> = {
  solid_setup: ['1. e4', '2. Nf3', '3. Be2', '4. d3', '5. Nbd2'],
  main_line: [
    '1. e4',
    '2. Nf3',
    '3. Be2',
    '4. Nc3',
    '5. Nd5',
    '6. exd5',
    '7. c3',
    '8. Bxf3',
    '9. O-O',
  ],
  fork_mate: [
    '1. e4',
    '2. Nf3',
    '3. Be2',
    '4. Nxe5',
    '5. d4',
    '6. Qxd4',
    '7. Qxg7',
    '8. Bh6',
    '9. Qf8#',
  ],
  fork_rook: [
    '1. e4',
    '2. Nf3',
    '3. Be2',
    '4. Nxe5',
    '5. d4',
    '6. Qxd4',
    '7. Qxg7',
    '8. Bh6',
    '9. Qxh8',
    '10. Bd1',
    '11. O-O',
    '12. Qc3',
  ],
};

const TAYLER_STEPS: Record<string, RepertoireStepDef[]> = {
  solid_setup: [
    {
      uci: 'e2e4',
      san: 'e4',
      prompt: 'Open cleanly with 1. e4.',
      praise: '1. e4! Opening both diagonals.',
      replyUci: 'e7e5',
      replySan: 'e5',
      replyPraise: 'Black plays 1... e5. Develop Nf3!',
    },
    {
      uci: 'g1f3',
      san: 'Nf3',
      prompt: 'Develop Ng1→f3 attacking e5.',
      praise: '2. Nf3! Standard active development.',
      replyUci: 'b8c6',
      replySan: 'Nc6',
      replyPraise: 'Black defends e5 with 2... Nc6. Sidestep sharp theory with Be2!',
    },
    {
      uci: 'f1e2',
      san: 'Be2',
      prompt: 'Play 3. Be2 for a quiet, flexible inverted-Philidor setup.',
      praise: '3. Be2! Calm, solid, and ready to castle early.',
      replyUci: 'g8f6',
      replySan: 'Nf6',
      replyPraise: 'Black pressures e4 with 3... Nf6. Guard it solidly with d3!',
    },
    {
      uci: 'd2d3',
      san: 'd3',
      prompt: 'Defend e4 solidly and open c1 with 4. d3.',
      praise: '4. d3! Zero weaknesses and smooth development.',
      replyUci: 'd7d5',
      replySan: 'd5',
      replyPraise: 'Black strikes 4... d5. Develop your queenside Knight flexibly to d2!',
    },
    {
      uci: 'b1d2',
      san: 'Nbd2',
      prompt: 'Support e4 and reinforce your center with 5. Nbd2 (from b1).',
      praise:
        '5. Nbd2! Textbook Tayler Opening — solid, flexible, and dodging tons of sharp opening theory.',
      tip: 'Bring the b1 Knight (not the f3 Knight) to d2 to defend e4!',
    },
  ],
  main_line: [
    {
      uci: 'e2e4',
      san: 'e4',
      prompt: 'Claim central space cleanly with 1. e4.',
      praise: '1. e4! Opening lines for both Be2 and your Queen.',
      replyUci: 'e7e5',
      replySan: 'e5',
      replyPraise: 'Black answers 1... e5. Develop Nf3!',
    },
    {
      uci: 'g1f3',
      san: 'Nf3',
      prompt: 'Develop Ng1→f3 attacking e5.',
      praise: '2. Nf3! Natural kingside development.',
      replyUci: 'b8c6',
      replySan: 'Nc6',
      replyPraise: 'Black defends e5 with 2... Nc6. Play the calm Tayler setup 3. Be2!',
    },
    {
      uci: 'f1e2',
      san: 'Be2',
      prompt: 'Play 3. Be2 to sidestep heavy Italian/Spanish theory.',
      praise: '3. Be2! Flexible, rock-solid, and preparing rapid development.',
      replyUci: 'g8f6',
      replySan: 'Nf6',
      replyPraise: 'Black attacks e4 with 3... Nf6. Meet it actively with 4. Nc3!',
    },
    {
      uci: 'b1c3',
      san: 'Nc3',
      prompt: 'Develop Nb1→c3 to defend e4 and enter the Main Line.',
      praise: '4. Nc3! Active central development eyeing the d5 outpost!',
      replyUci: 'f8b4',
      replySan: 'Bb4',
      replyPraise: 'Black pins Nc3 ideas with 4... Bb4. Hop straight into the center with 5. Nd5!',
      tip: 'In the Main Line, play 4. Nc3 to guard e4 actively instead of 4. d3.',
    },
    {
      uci: 'c3d5',
      san: 'Nd5',
      prompt: 'Leap Nc3→d5 to challenge Bb4 and Nf6 right in the center.',
      praise: '5. Nd5! Strong central outpost hitting both the f6 Knight and b4 Bishop!',
      replyUci: 'f6d5',
      replySan: 'Nxd5',
      replyPraise: 'Black trades knights with 5... Nxd5. Recapture cleanly with 6. exd5!',
      tip: 'Jump into the central d5 square to provoke knight trades and gain space.',
    },
    {
      uci: 'e4d5',
      san: 'exd5',
      prompt: 'Recapture on d5 with your e-pawn (6. exd5), attacking Nc6.',
      praise: '6. exd5! Driving Black’s Knight forward with central tempo.',
      replyUci: 'c6d4',
      replySan: 'Nd4',
      replyPraise: 'Black jumps in with 6... Nd4. Kick it away and gain space with 7. c3!',
    },
    {
      uci: 'c2c3',
      san: 'c3',
      prompt: 'Push c2→c3 to gain queenside space and attack the d4 Knight.',
      praise: '7. c3! Gaining central space and forcing the Knight to act.',
      replyUci: 'd4f3',
      replySan: 'Nxf3+',
      replyPraise: 'Black checks with 7... Nxf3+! Recapture with your Bishop (8. Bxf3).',
      tip: 'Push c3 to kick the d4 Knight and claim extra central space.',
    },
    {
      uci: 'e2f3',
      san: 'Bxf3',
      prompt: 'Recapture on f3 with your Bishop (8. Bxf3) to keep your pawn structure clean.',
      praise: '8. Bxf3! Clean recapture with an active diagonal and zero doubled pawns.',
      replyUci: 'b4c5',
      replySan: 'Bc5',
      replyPraise: 'Black retreats 8... Bc5. Castle kingside (9. O-O) to finish smoothly!',
      tip: 'Recapture with Be2×f3 instead of gxf3 to keep your castling pawn shield intact!',
    },
    {
      uci: 'e1g1',
      san: 'O-O',
      prompt: 'Castle kingside (Ke1→g1) — Black will castle automatically right after!',
      praise: '9. O-O! Safe King tucked away behind intact pawns...',
      replyUci: 'e8g8',
      replySan: 'O-O',
      replyPraise:
        '9... O-O! Main Line Tayler complete — clean, active position with equal king safety and smooth d4/Re1 plans!',
      tip: 'Slide your King two squares right (e1→g1) so Rh1 hops over to f1!',
    },
  ],
  fork_mate: [
    {
      uci: 'e2e4',
      san: 'e4',
      prompt: 'Open cleanly with 1. e4.',
      praise: '1. e4! Opening diagonals for your Bishop and Queen.',
      replyUci: 'e7e5',
      replySan: 'e5',
      replyPraise: 'Black answers 1... e5. Develop Nf3!',
    },
    {
      uci: 'g1f3',
      san: 'Nf3',
      prompt: 'Develop Ng1→f3 attacking e5.',
      praise: '2. Nf3! Pressuring e5 immediately.',
      replyUci: 'b8c6',
      replySan: 'Nc6',
      replyPraise: 'Black guards e5 with 2... Nc6. Play 3. Be2!',
    },
    {
      uci: 'f1e2',
      san: 'Be2',
      prompt: 'Develop Bf1→e2 for the calm Tayler setup.',
      praise: '3. Be2! Quiet — yet hiding a wicked tactical trap against 3... Bc5!',
      replyUci: 'f8c5',
      replySan: 'Bc5',
      replyPraise: 'Black played 3... Bc5! Spring the Center Fork Trick with 4. Nxe5!',
    },
    {
      uci: 'f3e5',
      san: 'Nxe5',
      prompt: 'Spring the Center Fork Trick! Temporarily sacrifice with 4. Nxe5.',
      praise: '4. Nxe5! Classic Center Fork Trick — setting up the devastating d4 pawn fork!',
      replyUci: 'c6e5',
      replySan: 'Nxe5',
      replyPraise: 'Black accepts with 4... Nxe5. Drop the fork right away with 5. d4!',
      tip: 'Capture on e5 first (4. Nxe5) so Black’s Bishop and Knight get forked by 5. d4!',
    },
    {
      uci: 'd2d4',
      san: 'd4',
      prompt: 'Fork Black’s c5 Bishop and e5 Knight simultaneously with 5. d4!',
      praise: '5. d4! Center Fork Trick lands — attacking both Bc5 and Ne5 at once!',
      replyUci: 'c5d4',
      replySan: 'Bxd4',
      replyPraise: 'Black takes 5... Bxd4. Recapture with your Queen (6. Qxd4)!',
      tip: 'Push d2→d4 to fork Bc5 and Ne5!',
    },
    {
      uci: 'd1d4',
      san: 'Qxd4',
      prompt: 'Recapture on d4 with your Queen (6. Qxd4), eyeing e5 and g7!',
      praise: '6. Qxd4! Active Queen attacking Ne5 and staring straight down the a1–h8 diagonal at g7!',
      replyUci: 'e5c6',
      replySan: 'Nc6',
      replyPraise: 'Black rescues the Knight to c6 (6... Nc6), forgetting g7! Grab it with 7. Qxg7!',
    },
    {
      uci: 'd4g7',
      san: 'Qxg7',
      prompt: 'Snatch the undefended g7 pawn (7. Qxg7), attacking the h8 Rook!',
      praise: '7. Qxg7! Hitting the corner Rook on h8 directly!',
      replyUci: 'd8f6',
      replySan: 'Qf6',
      replyPraise: 'Black tries 7... Qf6 to guard h8 and offer a Queen trade. Set the sneaky trap with 8. Bh6!',
    },
    {
      uci: 'c1h6',
      san: 'Bh6',
      prompt: 'Defend Qg7 diagonally and eye f8 with the sneaky 8. Bh6!',
      praise: '8. Bh6! Guarding g7 and aiming at f8 — daring Black to ignore the mate threat!',
      replyUci: 'c6d4',
      replySan: 'Nd4',
      replyPraise: 'Black blunders with 8... Nd4! Deliver sneaky checkmate with 9. Qf8#!',
      tip: 'Play Bc1→h6 to defend Qg7 and aim straight at the f8 mating square!',
    },
    {
      uci: 'g7f8',
      san: 'Qf8#',
      prompt: 'Strike f8 with your Queen (9. Qf8#) — defended by Bh6!',
      praise:
        '9. Qf8# — Checkmate! Bh6 guards your Queen, and Black’s own g8 Knight blocks the h8 Rook from recapturing!',
      tip: 'Slide Qg7→f8#! Bh6 protects the Queen and Ng8 blocks Black’s Rook.',
    },
  ],
  fork_rook: [
    {
      uci: 'e2e4',
      san: 'e4',
      prompt: 'Open cleanly with 1. e4.',
      praise: '1. e4! Opening diagonals for your Bishop and Queen.',
      replyUci: 'e7e5',
      replySan: 'e5',
      replyPraise: 'Black answers 1... e5. Develop Nf3!',
    },
    {
      uci: 'g1f3',
      san: 'Nf3',
      prompt: 'Develop Ng1→f3 attacking e5.',
      praise: '2. Nf3! Pressuring e5 immediately.',
      replyUci: 'b8c6',
      replySan: 'Nc6',
      replyPraise: 'Black guards e5 with 2... Nc6. Play 3. Be2!',
    },
    {
      uci: 'f1e2',
      san: 'Be2',
      prompt: 'Develop Bf1→e2 for the calm Tayler setup.',
      praise: '3. Be2! Quiet — ready to spring the Center Fork Trick if Black plays 3... Bc5!',
      replyUci: 'f8c5',
      replySan: 'Bc5',
      replyPraise: 'Black played 3... Bc5! Spring the Center Fork Trick with 4. Nxe5!',
    },
    {
      uci: 'f3e5',
      san: 'Nxe5',
      prompt: 'Spring the Center Fork Trick with the temporary sacrifice 4. Nxe5!',
      praise: '4. Nxe5! Opening up the decisive 5. d4 fork.',
      replyUci: 'c6e5',
      replySan: 'Nxe5',
      replyPraise: 'Black recaptures 4... Nxe5. Drop the fork with 5. d4!',
      tip: 'Capture on e5 first (4. Nxe5) to set up the 5. d4 fork trick!',
    },
    {
      uci: 'd2d4',
      san: 'd4',
      prompt: 'Fork Black’s Bishop on c5 and Knight on e5 with 5. d4!',
      praise: '5. d4! Center Fork Trick hits both pieces at once!',
      replyUci: 'c5d4',
      replySan: 'Bxd4',
      replyPraise: 'Black captures 5... Bxd4. Recapture with 6. Qxd4!',
      tip: 'Push d2→d4 to fork Bc5 and Ne5!',
    },
    {
      uci: 'd1d4',
      san: 'Qxd4',
      prompt: 'Recapture on d4 with your Queen (6. Qxd4), targeting e5 and g7.',
      praise: '6. Qxd4! Active Queen targeting both Ne5 and g7.',
      replyUci: 'e5c6',
      replySan: 'Nc6',
      replyPraise: 'Black retreats 6... Nc6. Snatch the undefended g7 pawn (7. Qxg7)!',
    },
    {
      uci: 'd4g7',
      san: 'Qxg7',
      prompt: 'Capture g7 with your Queen (7. Qxg7), attacking Rh8!',
      praise: '7. Qxg7! Threatening to scoop up the corner Rook on h8.',
      replyUci: 'd8f6',
      replySan: 'Qf6',
      replyPraise: 'Black offers a Queen trade with 7... Qf6. Keep up the pressure with 8. Bh6!',
    },
    {
      uci: 'c1h6',
      san: 'Bh6',
      prompt: 'Set the Bh6 trap defending Qg7 and eyeing f8!',
      praise: '8. Bh6! Putting Black’s Queen to the test...',
      replyUci: 'f6h6',
      replySan: 'Qxh6',
      replyPraise: 'Black took the Bishop with 8... Qxh6! Now scoop up the h8 Rook with 9. Qxh8!',
      tip: 'Play Bc1→h6 — if Black grabs the Bishop, you win the h8 Rook!',
    },
    {
      uci: 'g7h8',
      san: 'Qxh8',
      prompt: 'Scoop up the undefended corner Rook with 9. Qxh8!',
      praise: '9. Qxh8! Winning a full Rook cleanly (plus pinning Ng8 to Ke8)!',
      replyUci: 'h6c1',
      replySan: 'Qc1+',
      replyPraise: 'Black delivers check with 9... Qc1+! Block calmly along the back rank with 10. Bd1!',
      tip: 'Capture Black’s h8 Rook right away with Qg7×h8!',
    },
    {
      uci: 'e2d1',
      san: 'Bd1',
      prompt: 'Block the c1 check calmly by tucking your Bishop back to d1 (10. Bd1).',
      praise: '10. Bd1! Calmly blocking check while keeping full control of the position!',
      replyUci: 'e8f8',
      replySan: 'Kf8',
      replyPraise: 'Black steps 10... Kf8 to save the Knight. Castle kingside now with 11. O-O!',
      tip: 'Retreat Be2→d1 to block the Queen check on rank 1 cleanly!',
    },
    {
      uci: 'e1g1',
      san: 'O-O',
      prompt: 'Castle kingside (Ke1→g1) to tuck your King away safely while up an exchange!',
      praise: '11. O-O! King completely safe behind pawns and your Rook enters the center!',
      replyUci: 'c1h6',
      replySan: 'Qh6',
      replyPraise: 'Black retreats 11... Qh6, eyeing your Queen’s escape. Bring your Queen safely home with 12. Qc3!',
      tip: 'Castle kingside (e1→g1) — Bd1 still blocks the c1 Queen cleanly!',
    },
    {
      uci: 'h8c3',
      san: 'Qc3',
      prompt: 'Slide your Queen safely home along the open h8–c3 diagonal (12. Qc3)!',
      praise:
        '12. Qc3! Safely centralized along the open diagonal — up a full Rook/exchange with a rock-solid castled King!',
      tip: 'Bring Qh8 back along the open h8–c3 diagonal right onto c3!',
    },
  ],
};

OPENING_LESSONS['12-12'] = {
  id: '12-12',
  code: '12-12',
  title: 'Tayler Opening (Offbeat)',
  category: 'White Repertoire',
  playerSide: 'white',
  motto: TAYLER_CORE_IDEAS.solid_setup,
  coreIdea: TAYLER_CORE_IDEAS.solid_setup,
  objective: TAYLER_CORE_IDEAS.solid_setup,
  getCoreIdea: (ctx) =>
    TAYLER_CORE_IDEAS[ctx.branchId ?? 'solid_setup'] ??
    TAYLER_CORE_IDEAS.solid_setup,
  totalSteps: 5,
  initialBranchId: 'solid_setup',
  smartVariationRotation: true,
  variations: [
    {
      id: 'solid_setup',
      label: 'Solid Setup (4. d3)',
      shortLabel: 'Solid (d3)',
      subtitle: '1. e4 e5 2. Nf3 Nc6 3. Be2 Nf6 4. d3 d5 5. Nbd2',
      totalSteps: 5,
    },
    {
      id: 'main_line',
      label: 'Main Line (4. Nc3)',
      shortLabel: 'Main (Nc3)',
      subtitle: '4. Nc3 Bb4 5. Nd5 Nxd5 6. exd5 Nd4 7. c3 Nxf3+ 8. Bxf3 Bc5 9. O-O O-O',
      totalSteps: 9,
    },
    {
      id: 'fork_mate',
      label: 'Center Fork: Mate',
      shortLabel: 'Fork: Mate',
      subtitle: '3... Bc5 4. Nxe5 Nxe5 5. d4 Bxd4 6. Qxd4 Nc6 7. Qxg7 Qf6 8. Bh6 Nd4 9. Qf8#',
      totalSteps: 9,
    },
    {
      id: 'fork_rook',
      label: 'Center Fork: Win Rook',
      shortLabel: 'Fork: Rook',
      subtitle: '8. Bh6 Qxh6 9. Qxh8 Qc1+ 10. Bd1 Kf8 11. O-O Qh6 12. Qc3',
      totalSteps: 12,
    },
  ],
  getTotalSteps: (ctx) =>
    (TAYLER_STEPS[ctx.branchId ?? 'solid_setup'] ?? TAYLER_STEPS.solid_setup)
      .length,
  checklist: TAYLER_CHECKLISTS.solid_setup,
  getChecklist: (ctx) =>
    TAYLER_CHECKLISTS[ctx.branchId ?? 'solid_setup'] ??
    TAYLER_CHECKLISTS.solid_setup,
  getStepPrompt: (ctx) => {
    const steps =
      TAYLER_STEPS[ctx.branchId ?? 'solid_setup'] ?? TAYLER_STEPS.solid_setup;
    return steps[Math.min(ctx.stepIndex, steps.length - 1)]?.prompt ?? null;
  },
  initialMoves: [],
  showCenterZone: true,
  isRepertoireLesson: true,
  repertoireWing: 2,
  evaluateMove: (ctx, move) => {
    const varKey = ctx.branchId ?? 'solid_setup';
    const steps = TAYLER_STEPS[varKey] ?? TAYLER_STEPS.solid_setup;
    const step = steps[ctx.stepIndex];
    if (!step) {
      return {
        accepted: false,
        coachTip: 'Review the Tayler Opening move order and try again.',
      };
    }
    if (move.uci === step.uci) {
      const isLast = ctx.stepIndex >= steps.length - 1;
      if (isLast && step.replyUci) {
        return {
          accepted: true,
          praise: step.praise,
          replyUci: step.replyUci,
          replyPraise: step.replyPraise,
          completeAfterReply: true,
        };
      }
      return {
        accepted: true,
        praise: step.praise,
        replyUci: isLast ? undefined : step.replyUci,
        replyPraise: isLast ? undefined : step.replyPraise,
        isComplete: isLast ? true : undefined,
      };
    }
    const moveNum = ctx.stepIndex + 1;
    const moveLabel = `${moveNum}. ${step.san}`;
    return {
      accepted: false,
      coachTip: step.tip
        ? `${step.tip} (Tayler Opening: play ${moveLabel}.)`
        : `You played ${move.san} — stay on this Tayler Opening line with ${moveLabel}!`,
    };
  },
  getHint: (ctx, legalMoves) => {
    const varKey = ctx.branchId ?? 'solid_setup';
    const steps = TAYLER_STEPS[varKey] ?? TAYLER_STEPS.solid_setup;
    const step = steps[ctx.stepIndex];
    if (!step) return null;
    const moveNum = ctx.stepIndex + 1;
    return pickHintFromPriority(
      legalMoves,
      [step.uci],
      `Hint: Tayler Opening — play ${moveNum}. ${step.san}. ${step.prompt}`,
    );
  },
};

const REPERTOIRE_DEFS: RepertoireLessonDef[] = [
  // --- WING 1: BEGINNER TRAPS & ATTACKS (12-3 & 12-4; 12-1 & 12-2 registered above) ---
  {
    id: '12-3',
    title: 'Traxler Counterattack',
    wing: 1,
    category: 'Trap & Attack',
    playerSide: 'black',
    coreIdea:
      "Ignores the threat on f7 to launch a counter-sacrifice on f2, winning the h1 rook and exposing White's King.",
    initialMoves: ['e2e4'],
    animateLastInitialMove: true,
    steps: [
      {
        uci: 'e7e5',
        san: 'e5',
        prompt: 'White opened 1. e4. Mirror cleanly in the center with 1... e5.',
        praise: '1... e5! Claiming your share of the center.',
        replyUci: 'g1f3',
        replySan: 'Nf3',
        replyPraise: 'White plays 2. Nf3 attacking e5. Defend it smoothly with 2... Nc6!',
      },
      {
        uci: 'b8c6',
        san: 'Nc6',
        prompt: 'Develop your queenside Knight to c6 protecting e5.',
        praise: '2... Nc6! Solid central development.',
        replyUci: 'f1c4',
        replySan: 'Bc4',
        replyPraise: 'White plays 3. Bc4 aiming at f7. Enter the Two Knights with 3... Nf6!',
      },
      {
        uci: 'g8f6',
        san: 'Nf6',
        prompt: 'Bring out Ng8→f6 attacking e4 and daring White to jump to g5.',
        praise: '3... Nf6! Inviting White’s Fried Liver attack.',
        replyUci: 'f3g5',
        replySan: 'Ng5',
        replyPraise: 'White jumped 4. Ng5 threatening f7! Ignore f7 and launch 4... Bc5!',
      },
      {
        uci: 'f8c5',
        san: 'Bc5',
        prompt: 'Ignore the threat on f7! Launch the Traxler Counterattack with 4... Bc5!',
        praise: '4... Bc5! Refusing to defend f7 — aiming right back at White’s f2 square!',
        replyUci: 'g5f7',
        replySan: 'Nxf7',
        replyPraise: 'White grabs f7 (5. Nxf7), forking Queen and Rook! Sacrifice your Bishop on f2!',
      },
      {
        uci: 'c5f2',
        san: 'Bxf2+',
        prompt: 'Counter-sacrifice your Bishop on f2 with check (5... Bxf2+)!',
        praise: '5... Bxf2+! Dragging White’s King straight into the open!',
        replyUci: 'e1f2',
        replySan: 'Kxf2',
        replyPraise: 'White accepts (6. Kxf2). Snap up e4 with check (6... Nxe4+)!',
      },
      {
        uci: 'f6e4',
        san: 'Nxe4+',
        prompt: 'Capture White’s e4 pawn with check (6... Nxe4+)!',
        praise: '6... Nxe4+! Driving White’s King right back while keeping the attack roaring.',
        replyUci: 'f2e1',
        replySan: 'Ke1',
        replyPraise: 'White retreats 7. Ke1! Swing your Queen out with check (7... Qh4+)!',
      },
      {
        uci: 'd8h4',
        san: 'Qh4+',
        prompt: 'Deliver check along the e1–h4 diagonal with 7... Qh4+!',
        praise: '7... Qh4+! White’s King is caught in the center.',
        replyUci: 'g2g3',
        replySan: 'g3',
        replyPraise: 'White blocks with 8. g3. Crash through with your Knight (8... Nxg3)!',
      },
      {
        uci: 'e4g3',
        san: 'Nxg3',
        prompt: 'Capture the g3 pawn with your Knight (8... Nxg3), hitting the h1 Rook!',
        praise: '8... Nxg3! Ripping open the h-file toward White’s h1 Rook.',
        replyUci: 'h2g3',
        replySan: 'hxg3',
        replyPraise: 'White took 9. hxg3 — opening the h-file! Win the h1 Rook with check!',
      },
      {
        uci: 'h4h1',
        san: 'Qxh1+',
        prompt: 'Capture the h1 Rook with check along the 1st rank (9... Qxh1+)!',
        praise: '9... Qxh1+! Checks Ke1 along the open 1st rank (f1 is vacant after 3. Bc4)!',
        replyUci: 'c4f1',
        replySan: 'Bf1',
        replyPraise: 'White retreats 10. Bf1 to block! Castle kingside (10... O-O) to escape Nxf7 and pin Bf1!',
      },
      {
        uci: 'e8g8',
        san: 'O-O',
        prompt: 'Castle kingside (Ke8→g8, Rh8→f8) to escape Nxf7 and pin Bf1!',
        praise: '10... O-O! Traxler Counterattack complete — King safe, Rook escaped Nxf7, up the h1 Rook, and pressing Bf1!',
        tip: 'Slide your King two squares right (e8→g8) so Rh8 hops to f8!',
      },
    ],
  },
  {
    id: '12-4',
    title: 'Englund Gambit Trap',
    wing: 1,
    category: 'Trap & Attack',
    playerSide: 'black',
    coreIdea:
      'Sacrifices a pawn on move 1 to unleash a Qb4+ triple-fork and sneak into c1 for checkmate.',
    initialMoves: ['d2d4'],
    animateLastInitialMove: true,
    steps: [
      {
        uci: 'e7e5',
        san: 'e5',
        prompt: 'White played 1. d4. Sacrifice a pawn immediately with 1... e5!',
        praise: '1... e5! The tricky Englund Gambit.',
        replyUci: 'd4e5',
        replySan: 'dxe5',
        replyPraise: 'White accepts (2. dxe5). Develop Nc6 attacking the e5 pawn!',
      },
      {
        uci: 'b8c6',
        san: 'Nc6',
        prompt: 'Attack e5 immediately with 2... Nc6.',
        praise: '2... Nc6! Putting instant pressure on e5.',
        replyUci: 'g1f3',
        replySan: 'Nf3',
        replyPraise: 'White defends e5 with 3. Nf3. Double up on e5 with Qe7!',
      },
      {
        uci: 'd8e7',
        san: 'Qe7',
        prompt: 'Bring the Queen to e7 to pile a second attacker onto e5.',
        praise: '3... Qe7! Preparing the tactical Qb4+ swing.',
        replyUci: 'c1f4',
        replySan: 'Bf4',
        replyPraise: 'White guards e5 with 4. Bf4 — stepping straight into the Qb4+ triple-fork!',
      },
      {
        uci: 'e7b4',
        san: 'Qb4+',
        prompt: 'Play 4... Qb4+ to fork White’s King, Bf4, and b2 pawn all at once!',
        praise: '4... Qb4+! Triple-fork attacking Ke1, Bf4, and b2.',
        replyUci: 'f4d2',
        replySan: 'Bd2',
        replyPraise: 'White blocks and saves the Bishop with 5. Bd2. Grab b2!',
      },
      {
        uci: 'b4b2',
        san: 'Qxb2',
        prompt: 'Capture the undefended b2 pawn, threatening to take the a1 Rook.',
        praise: '5... Qxb2! Threatening ...Qxa1 immediately.',
        replyUci: 'd2c3',
        replySan: 'Bc3',
        replyPraise: 'White attacks your Queen and guards a1 with 6. Bc3. Pin the Bishop with Bb4!',
      },
      {
        uci: 'f8b4',
        san: 'Bb4',
        prompt: 'Pin White’s c3 Bishop straight back to the King with 6... Bb4.',
        praise: '6... Bb4! Fighting directly against the overloaded c3 Bishop.',
        replyUci: 'd1d2',
        replySan: 'Qd2',
        replyPraise: 'White reinforces c3 with 7. Qd2. Trade off the Bishop first with Bxc3!',
      },
      {
        uci: 'b4c3',
        san: 'Bxc3',
        prompt: 'Capture White’s Bishop on c3 to deflect White’s Queen away from d1/c1.',
        praise: '7... Bxc3! Deflecting White’s Queen off the back rank.',
        replyUci: 'd2c3',
        replySan: 'Qxc3',
        replyPraise: 'White recaptured 8. Qxc3, leaving c1 unguarded (c2 pawn blocks Qc3)! Deliver checkmate!',
      },
      {
        uci: 'b2c1',
        san: 'Qc1#',
        prompt: 'Slide your Queen down to c1 for back-rank checkmate!',
        praise: '8... Qc1# — Englund Gambit Checkmate! White’s Queen on c3 is blocked by her own c2 pawn!',
      },
    ],
  },

  // --- WING 2: WHITE REPERTOIRE (12-5 to 12-12) ---
  {
    id: '12-5',
    title: 'Italian Game',
    wing: 2,
    category: 'White Repertoire',
    playerSide: 'white',
    coreIdea:
      'Classic development aiming at f7, preparing to castle and build a strong d4 center.',
    showCenterZone: true,
    steps: [
      {
        uci: 'e2e4',
        san: 'e4',
        prompt: 'Claim the center and open diagonals with 1. e4.',
        praise: '1. e4! Opening lines for your Bishop and Queen.',
        replyUci: 'e7e5',
        replySan: 'e5',
        replyPraise: 'Black responds 1... e5. Develop your kingside Knight to f3.',
      },
      {
        uci: 'g1f3',
        san: 'Nf3',
        prompt: 'Develop Ng1→f3 to pressure e5 and prepare castling.',
        praise: '2. Nf3! Developing with tempo against e5.',
        replyUci: 'b8c6',
        replySan: 'Nc6',
        replyPraise: 'Black guards e5 with 2... Nc6. Place your Bishop on c4!',
      },
      {
        uci: 'f1c4',
        san: 'Bc4',
        prompt: 'Develop Bf1→c4 aiming straight at the weak f7 square.',
        praise: '3. Bc4! The signature Italian Bishop.',
        replyUci: 'f8c5',
        replySan: 'Bc5',
        replyPraise: 'Black mirrors with 3... Bc5 (Giuoco Piano). Prepare d4 with c3!',
      },
      {
        uci: 'c2c3',
        san: 'c3',
        prompt: 'Push c2→c3 to support a future d4 central pawn break.',
        praise: '4. c3! Building the foundation for a strong center.',
        replyUci: 'g8f6',
        replySan: 'Nf6',
        replyPraise: 'Black pressures e4 with 4... Nf6. Guard it calmly with d3!',
      },
      {
        uci: 'd2d3',
        san: 'd3',
        prompt: 'Support e4 and free your dark-squared Bishop with 5. d3.',
        praise: '5. d3! Solid Italian Game (Giuoco Pianissimo) — ready to castle and expand with Nbd2/Re1.',
      },
    ],
  },
  {
    id: '12-6',
    title: 'Spanish (Ruy Lopez)',
    wing: 2,
    category: 'White Repertoire',
    playerSide: 'white',
    coreIdea: 'Pressures the defender of e5 while getting the King safe early.',
    showCenterZone: true,
    steps: [
      {
        uci: 'e2e4',
        san: 'e4',
        prompt: 'Stake central space right away with 1. e4.',
        praise: '1. e4! Classic Spanish opening start.',
        replyUci: 'e7e5',
        replySan: 'e5',
        replyPraise: 'Black meets it with 1... e5. Develop Nf3!',
      },
      {
        uci: 'g1f3',
        san: 'Nf3',
        prompt: 'Attack e5 immediately by developing Ng1→f3.',
        praise: '2. Nf3! Clearing the kingside rapidly.',
        replyUci: 'b8c6',
        replySan: 'Nc6',
        replyPraise: 'Black defends e5 with 2... Nc6. Put pressure on the defender with Bb5!',
      },
      {
        uci: 'f1b5',
        san: 'Bb5',
        prompt: 'Play 3. Bb5 to pressure the c6 Knight defending e5.',
        praise: '3. Bb5! The timeless Spanish (Ruy Lopez).',
        replyUci: 'a7a6',
        replySan: 'a6',
        replyPraise: 'Black asks the question with 3... a6 (Morphy Defense). Tuck back to a4!',
      },
      {
        uci: 'b5a4',
        san: 'Ba4',
        prompt: 'Retreat Bb5→a4 to keep lasting pressure along the a4–e8 diagonal.',
        praise: '4. Ba4! Maintaining the pin/pressure on c6.',
        replyUci: 'g8f6',
        replySan: 'Nf6',
        replyPraise: 'Black develops 4... Nf6. Tuck your King safely away with O-O!',
      },
      {
        uci: 'e1g1',
        san: 'O-O',
        prompt: 'Castle kingside (Ke1→g1) to get your King safe and prepare Re1.',
        praise: '5. O-O! Textbook Spanish Opening — King safe and ready to dominate the center with Re1, c3, and d4.',
      },
    ],
  },
  {
    id: '12-7',
    title: 'Traditional London',
    wing: 2,
    category: 'White Repertoire',
    playerSide: 'white',
    coreIdea:
      'Builds a rock-solid pawn pyramid with the dark-squared bishop safely outside the chain.',
    showCenterZone: true,
    steps: [
      {
        uci: 'd2d4',
        san: 'd4',
        prompt: 'Control e5 and c5 cleanly with 1. d4.',
        praise: '1. d4! Solid foundation for the London System.',
        replyUci: 'd7d5',
        replySan: 'd5',
        replyPraise: 'Black answers 1... d5. Bring your dark-squared Bishop outside the chain to f4!',
      },
      {
        uci: 'c1f4',
        san: 'Bf4',
        prompt: 'Develop Bc1→f4 before closing in with e3.',
        praise: '2. Bf4! Outside the pawn chain controlling e5.',
        replyUci: 'g8f6',
        replySan: 'Nf6',
        replyPraise: 'Black develops 2... Nf6. Build the first wall of your pyramid with e3!',
      },
      {
        uci: 'e2e3',
        san: 'e3',
        prompt: 'Play 3. e3 to back up d4 and open the f1 Bishop.',
        praise: '3. e3! Forming the core London structure.',
        replyUci: 'e7e6',
        replySan: 'e6',
        replyPraise: 'Black plays 3... e6. Bring out your kingside Knight to f3!',
      },
      {
        uci: 'g1f3',
        san: 'Nf3',
        prompt: 'Reinforce d4 and clamp down on e5 with 4. Nf3.',
        praise: '4. Nf3! Harmony across the center.',
        replyUci: 'c7c5',
        replySan: 'c5',
        replyPraise: 'Black challenges d4 with 4... c5. Complete your pyramid with c3!',
      },
      {
        uci: 'c2c3',
        san: 'c3',
        prompt: 'Complete the rock-solid c3–d4–e3 pawn pyramid with 5. c3.',
        praise: '5. c3! Classic Traditional London complete — calm, sturdy, and ready for Nbd2 and Bd3.',
      },
    ],
  },
  {
    id: '12-8',
    title: 'Jobava London',
    wing: 2,
    category: 'White Repertoire',
    playerSide: 'white',
    coreIdea:
      'Aggressive London cousin—uses Nc3 + Bf4 to jump into b5 and threaten a c7 fork.',
    showCenterZone: true,
    steps: [
      {
        uci: 'd2d4',
        san: 'd4',
        prompt: 'Claim central space with 1. d4.',
        praise: '1. d4! Ready to strike aggressively on the queenside.',
        replyUci: 'd7d5',
        replySan: 'd5',
        replyPraise: 'Black plays 1... d5. Develop Nc3 first (the Jobava trademark)!',
      },
      {
        uci: 'b1c3',
        san: 'Nc3',
        prompt: 'Bring out Nb1→c3 eyeing both e4 and the attacking b5 jump.',
        praise: '2. Nc3! Keeping options flexible for Bf4 and Nb5.',
        replyUci: 'g8f6',
        replySan: 'Nf6',
        replyPraise: 'Black develops 2... Nf6. Bring your dark-squared Bishop to f4!',
      },
      {
        uci: 'c1f4',
        san: 'Bf4',
        prompt: 'Develop Bc1→f4 to team up with your Knight against c7!',
        praise: '3. Bf4! Now the c7 square is on the radar.',
        replyUci: 'e7e6',
        replySan: 'e6',
        replyPraise: 'Black plays 3... e6. Support d4 and open f1 with e3.',
      },
      {
        uci: 'e2e3',
        san: 'e3',
        prompt: 'Push 4. e3 to fortify d4 and prepare Nb5.',
        praise: '4. e3! Solidifying the center before launching the queenside attack.',
        replyUci: 'c7c5',
        replySan: 'c5',
        replyPraise: 'Black pushes 4... c5 — weakening b5! Jump in immediately with Nb5!',
      },
      {
        uci: 'c3b5',
        san: 'Nb5',
        prompt: 'Jump Nc3→b5 to threaten a brutal Nxc7+ fork!',
        praise: '5. Nb5! Classic Jobava London threat — teaming up with Bf4 directly on c7!',
      },
    ],
  },
  {
    id: '12-9',
    title: 'Colle System',
    wing: 2,
    category: 'White Repertoire',
    playerSide: 'white',
    coreIdea:
      'Quiet, flexible setup that stores energy for a central e4 pawn break.',
    showCenterZone: true,
    steps: [
      {
        uci: 'd2d4',
        san: 'd4',
        prompt: 'Open with the solid central move 1. d4.',
        praise: '1. d4! Setting up the quiet Colle System.',
        replyUci: 'd7d5',
        replySan: 'd5',
        replyPraise: 'Black replies 1... d5. Develop Nf3 to control e5.',
      },
      {
        uci: 'g1f3',
        san: 'Nf3',
        prompt: 'Play 2. Nf3 to guard d4 and prepare e3 and Bd3.',
        praise: '2. Nf3! Flexible kingside development.',
        replyUci: 'g8f6',
        replySan: 'Nf6',
        replyPraise: 'Black mirrors 2... Nf6. Build the pawn triangle with e3.',
      },
      {
        uci: 'e2e3',
        san: 'e3',
        prompt: 'Support d4 and open the f1–a6 diagonal with 3. e3.',
        praise: '3. e3! Keeping the position calm and sturdy.',
        replyUci: 'e7e6',
        replySan: 'e6',
        replyPraise: 'Black plays 3... e6. Aim your Bishop at h7 with Bd3!',
      },
      {
        uci: 'f1d3',
        san: 'Bd3',
        prompt: 'Develop Bf1→d3 supporting the future e4 break and eyeing h7.',
        praise: '4. Bd3! Best square for the Colle Bishop.',
        replyUci: 'c7c5',
        replySan: 'c5',
        replyPraise: 'Black strikes at d4 with 4... c5. Anchor the center with c3!',
      },
      {
        uci: 'c2c3',
        san: 'c3',
        prompt: 'Reinforce d4 solidly with 5. c3.',
        praise: '5. c3! Forming the classic Colle triangle.',
        replyUci: 'b8c6',
        replySan: 'Nc6',
        replyPraise: 'Black develops 5... Nc6. Tuck your King safely away with O-O!',
      },
      {
        uci: 'e1g1',
        san: 'O-O',
        prompt: 'Castle kingside (Ke1→g1) to complete your calm Colle shell.',
        praise: '6. O-O! Textbook Colle System — next comes Nbd2, Re1, and the thematic e4 pawn break!',
      },
    ],
  },
  {
    id: '12-10',
    title: 'English Opening',
    wing: 2,
    category: 'White Repertoire',
    playerSide: 'white',
    coreIdea:
      'Flank opening fighting for d5 from the side, pairing c4 with a kingside fianchetto.',
    showFianchettoDiagonals: true,
    steps: [
      {
        uci: 'c2c4',
        san: 'c4',
        prompt: 'Fight for the d5 square from the flank with 1. c4!',
        praise: '1. c4! The strategic English Opening.',
        replyUci: 'e7e5',
        replySan: 'e5',
        replyPraise: 'Black grabs e5 (Reversed Sicilian). Control d5 further with Nc3!',
      },
      {
        uci: 'b1c3',
        san: 'Nc3',
        prompt: 'Develop Nb1→c3 clamping down on d5 and e4.',
        praise: '2. Nc3! Controlling the central light squares.',
        replyUci: 'g8f6',
        replySan: 'Nf6',
        replyPraise: 'Black plays 2... Nf6. Prepare your kingside fianchetto with g3!',
      },
      {
        uci: 'g2g3',
        san: 'g3',
        prompt: 'Push 3. g3 to prepare the powerful Bg2 fianchetto.',
        praise: '3. g3! Aiming to dominate the h1–a8 long diagonal.',
        replyUci: 'd7d5',
        replySan: 'd5',
        replyPraise: 'Black breaks with 3... d5. Trade off the flank pawn with cxd5!',
      },
      {
        uci: 'c4d5',
        san: 'cxd5',
        prompt: 'Capture 4. cxd5 to gain a central pawn majority and open the c-file.',
        praise: '4. cxd5! Opening the c-file and clearing the diagonal.',
        replyUci: 'f6d5',
        replySan: 'Nxd5',
        replyPraise: 'Black recaptures 4... Nxd5. Fianchetto your Bishop with Bg2!',
      },
      {
        uci: 'f1g2',
        san: 'Bg2',
        prompt: 'Place your Bishop on g2 attacking d5 right down the long diagonal!',
        praise: '5. Bg2! Classic English Opening setup — maximum pressure on d5 and an easy path to Nf3 and O-O.',
      },
    ],
  },
  {
    id: '12-11',
    title: 'Bird Opening (Offbeat)',
    wing: 2,
    category: 'White Repertoire',
    playerSide: 'white',
    coreIdea:
      'Clamps down on the e5 square right from move one with a queenside fianchetto.',
    showFianchettoDiagonals: true,
    steps: [
      {
        uci: 'f2f4',
        san: 'f4',
        prompt: 'Take immediate grip over e5 from the flank with 1. f4!',
        praise: '1. f4! The bold offbeat Bird Opening.',
        replyUci: 'd7d5',
        replySan: 'd5',
        replyPraise: 'Black answers 1... d5. Reinforce e5 further with Nf3!',
      },
      {
        uci: 'g1f3',
        san: 'Nf3',
        prompt: 'Develop Ng1→f3 adding a second attacker to the e5 outpost.',
        praise: '2. Nf3! Clamping down hard on e5.',
        replyUci: 'g8f6',
        replySan: 'Nf6',
        replyPraise: 'Black plays 2... Nf6. Keep control flexible with e3.',
      },
      {
        uci: 'e2e3',
        san: 'e3',
        prompt: 'Push 3. e3 to stabilize d4 and open your light-squared Bishop.',
        praise: '3. e3! Preparing either Be2 or Bb5+.',
        replyUci: 'e7e6',
        replySan: 'e6',
        replyPraise: 'Black plays 3... e6. Prepare your signature queenside fianchetto with b3!',
      },
      {
        uci: 'b2b3',
        san: 'b3',
        prompt: 'Push 4. b3 to open the a1–h8 long diagonal for your dark-squared Bishop.',
        praise: '4. b3! Classic Bird queenside fianchetto.',
        replyUci: 'f8e7',
        replySan: 'Be7',
        replyPraise: 'Black develops 4... Be7. Drop your Bishop onto b2!',
      },
      {
        uci: 'c1b2',
        san: 'Bb2',
        prompt: 'Complete the queenside fianchetto with 5. Bb2, aiming straight at e5 and g7!',
        praise: '5. Bb2! Complete Bird Opening setup — three pieces locked directly onto the e5 square.',
      },
    ],
  },

  // --- WING 3: BLACK REPERTOIRE (12-13 to 12-20, ALL FLIPPED BOARDS; 12-17 defined separately with 5 variations) ---
  {
    id: '12-13',
    title: 'Italian Defense',
    wing: 3,
    category: 'Black Repertoire',
    playerSide: 'black',
    coreIdea:
      'Solid, symmetrical counter-development that neutralizes early attacks on f7.',
    initialMoves: ['e2e4'],
    animateLastInitialMove: true,
    showCenterZone: true,
    steps: [
      {
        uci: 'e7e5',
        san: 'e5',
        prompt: 'White opened 1. e4. Claim equal space in the center with 1... e5.',
        praise: '1... e5! Symmetrical classical response.',
        replyUci: 'g1f3',
        replySan: 'Nf3',
        replyPraise: 'White attacks e5 with 2. Nf3. Defend it smoothly with Nc6!',
      },
      {
        uci: 'b8c6',
        san: 'Nc6',
        prompt: 'Develop Nb8→c6 protecting e5.',
        praise: '2... Nc6! Solid central defense.',
        replyUci: 'f1c4',
        replySan: 'Bc4',
        replyPraise: 'White plays 3. Bc4 eyeing f7. Meet it symmetrically with Bc5!',
      },
      {
        uci: 'f8c5',
        san: 'Bc5',
        prompt: 'Activate Bf8→c5 aiming straight back at White’s f2 pawn.',
        praise: '3... Bc5! Active counter-development (Giuoco Piano).',
        replyUci: 'e1g1',
        replySan: 'O-O',
        replyPraise: 'White castled kingside (4. O-O)! Develop your Knight to f6.',
      },
      {
        uci: 'g8f6',
        san: 'Nf6',
        prompt: 'Bring out Ng8→f6 attacking e4 and clearing your own castling lane.',
        praise: '4... Nf6! Pressuring e4 and preparing ...O-O.',
        replyUci: 'd2d3',
        replySan: 'd3',
        replyPraise: 'White plays 5. d3. Keep everything compact and free c8 with d6!',
      },
      {
        uci: 'd7d6',
        san: 'd6',
        prompt: 'Fortify e5 and open your light-squared Bishop diagonal with 5... d6.',
        praise: '5... d6! Solid Italian Defense complete — ready to castle safely next move.',
      },
    ],
  },
  {
    id: '12-14',
    title: 'French Defense',
    wing: 3,
    category: 'Black Repertoire',
    playerSide: 'black',
    coreIdea:
      "Locks the center, then immediately strikes at the base of White's pawn chain on d4.",
    initialMoves: ['e2e4'],
    animateLastInitialMove: true,
    showCenterZone: true,
    steps: [
      {
        uci: 'e7e6',
        san: 'e6',
        prompt: 'White played 1. e4. Prepare a rock-solid d5 push with 1... e6.',
        praise: '1... e6! The dependable French Defense.',
        replyUci: 'd2d4',
        replySan: 'd4',
        replyPraise: 'White claims the center with 2. d4. Challenge it immediately with d5!',
      },
      {
        uci: 'd7d5',
        san: 'd5',
        prompt: 'Push 2... d5 to attack e4 right away.',
        praise: '2... d5! Putting pressure on White’s e4 pawn.',
        replyUci: 'e4e5',
        replySan: 'e5',
        replyPraise: 'White locks the center (3. e5 Advance Variation). Attack the base d4 with c5!',
      },
      {
        uci: 'c7c5',
        san: 'c5',
        prompt: 'Strike at the base of White’s pawn chain on d4 with 3... c5!',
        praise: '3... c5! The core French Defense counter-blow.',
        replyUci: 'c2c3',
        replySan: 'c3',
        replyPraise: 'White reinforces d4 with 4. c3. Pile another attacker onto d4 with Nc6!',
      },
      {
        uci: 'b8c6',
        san: 'Nc6',
        prompt: 'Develop Nb8→c6 adding pressure directly onto d4.',
        praise: '4... Nc6! Increasing tension on the base of the chain.',
        replyUci: 'g1f3',
        replySan: 'Nf3',
        replyPraise: 'White guards d4 with 5. Nf3. Pile up a third attacker with Qb6!',
      },
      {
        uci: 'd8b6',
        san: 'Qb6',
        prompt: 'Swing Qd8→b6 attacking both d4 and b2 at once!',
        praise: '5... Qb6! Classic French Advance pressure — three attackers aimed straight at White’s d4 base.',
      },
    ],
  },
  {
    id: '12-15',
    title: 'Caro-Kann Defense',
    wing: 3,
    category: 'Black Repertoire',
    playerSide: 'black',
    coreIdea:
      'Prepares d5 with the c-pawn so the light-squared bishop escapes before playing e6.',
    initialMoves: ['e2e4'],
    animateLastInitialMove: true,
    showCenterZone: true,
    steps: [
      {
        uci: 'c7c6',
        san: 'c6',
        prompt: 'White opened 1. e4. Prepare d5 while keeping c8 open with 1... c6.',
        praise: '1... c6! The rock-solid Caro-Kann Defense.',
        replyUci: 'd2d4',
        replySan: 'd4',
        replyPraise: 'White builds a big center (2. d4). Strike immediately with d5!',
      },
      {
        uci: 'd7d5',
        san: 'd5',
        prompt: 'Push 2... d5 backed up by your c6 pawn.',
        praise: '2... d5! Challenging e4 solidly.',
        replyUci: 'b1c3',
        replySan: 'Nc3',
        replyPraise: 'White defends e4 with 3. Nc3. Capture e4 with dxe4!',
      },
      {
        uci: 'd5e4',
        san: 'dxe4',
        prompt: 'Capture 3... dxe4 to open the center for your c8 Bishop.',
        praise: '3... dxe4! Clearing the d-file and diagonals.',
        replyUci: 'c3e4',
        replySan: 'Nxe4',
        replyPraise: 'White recaptures 4. Nxe4. Bring your light-squared Bishop out to f5!',
      },
      {
        uci: 'c8f5',
        san: 'Bf5',
        prompt: 'Develop Bc8→f5 outside the pawn chain, attacking White’s e4 Knight!',
        praise: '4... Bf5! Textbook Caro-Kann Classical — your light-squared Bishop escapes cleanly before ...e6.',
      },
    ],
  },
  {
    id: '12-16',
    title: 'Scandinavian (Traditional)',
    wing: 3,
    category: 'Black Repertoire',
    playerSide: 'black',
    coreIdea: "Immediately challenges White's center and tucks the Queen safely on a5.",
    initialMoves: ['e2e4'],
    animateLastInitialMove: true,
    showCenterZone: true,
    steps: [
      {
        uci: 'd7d5',
        san: 'd5',
        prompt: 'White played 1. e4. Challenge it straight away with 1... d5!',
        praise: '1... d5! The direct Scandinavian Defense.',
        replyUci: 'e4d5',
        replySan: 'exd5',
        replyPraise: 'White captures 2. exd5. Recapture cleanly with your Queen (Qxd5)!',
      },
      {
        uci: 'd8d5',
        san: 'Qxd5',
        prompt: 'Play 2... Qxd5 in the Traditional line to regain the pawn immediately.',
        praise: '2... Qxd5! Centralizing your Queen (expecting Nc3 next).',
        replyUci: 'b1c3',
        replySan: 'Nc3',
        replyPraise: 'White attacks your Queen with 3. Nc3. Tuck her safely away on a5!',
      },
      {
        uci: 'd5a5',
        san: 'Qa5',
        prompt: 'Retreat Qd5→a5 where she stays active, safe, and pins the Knight later.',
        praise: '3... Qa5! The safest home for the Traditional Scandinavian Queen.',
        replyUci: 'd2d4',
        replySan: 'd4',
        replyPraise: 'White takes space with 4. d4. Catch up in development with Nf6!',
      },
      {
        uci: 'g8f6',
        san: 'Nf6',
        prompt: 'Develop Ng8→f6 smoothly toward the center.',
        praise: '4... Nf6! Traditional Scandinavian complete — next you’ll bring out ...Bf5 or ...Bg4 and ...c6.',
      },
    ],
  },
  {
    id: '12-18',
    title: "Queen's Gambit Declined",
    wing: 3,
    category: 'Black Repertoire',
    playerSide: 'black',
    coreIdea: 'Defends d5 solidly with a pawn and breaks the g5 pin with Be7.',
    initialMoves: ['d2d4'],
    animateLastInitialMove: true,
    showCenterZone: true,
    steps: [
      {
        uci: 'd7d5',
        san: 'd5',
        prompt: 'White played 1. d4. Claim equal central footing with 1... d5.',
        praise: '1... d5! Firmly contesting e4 and c4.',
        replyUci: 'c2c4',
        replySan: 'c4',
        replyPraise: 'White offers the Queen’s Gambit (2. c4). Decline solidly with e6!',
      },
      {
        uci: 'e7e6',
        san: 'e6',
        prompt: 'Defend d5 with a pawn by playing 2... e6.',
        praise: '2... e6! The rock-solid Queen’s Gambit Declined.',
        replyUci: 'b1c3',
        replySan: 'Nc3',
        replyPraise: 'White develops 3. Nc3. Bring out your kingside Knight to f6!',
      },
      {
        uci: 'g8f6',
        san: 'Nf6',
        prompt: 'Develop Ng8→f6 reinforcing d5 and opening the kingside.',
        praise: '3... Nf6! Classic central harmony.',
        replyUci: 'c1g5',
        replySan: 'Bg5',
        replyPraise: 'White pins your f6 Knight (4. Bg5). Break the pin smoothly with Be7!',
      },
      {
        uci: 'f8e7',
        san: 'Be7',
        prompt: 'Develop Bf8→e7 to unpin your Knight and clear your castling corridor.',
        praise: '4... Be7! Pin neutralized and kingside ready to castle.',
        replyUci: 'e2e3',
        replySan: 'e3',
        replyPraise: 'White plays 5. e3. Tuck your King safely away with O-O!',
      },
      {
        uci: 'e8g8',
        san: 'O-O',
        prompt: 'Castle kingside (Ke8→g8) to finish the QGD setup safely.',
        praise: '5... O-O! Textbook Queen’s Gambit Declined — King safe, d5 rock solid, ready for ...h6 and ...c5/Nbd7.',
      },
    ],
  },
  {
    id: '12-19',
    title: 'Nimzo-Indian Defense',
    wing: 3,
    category: 'Black Repertoire',
    playerSide: 'black',
    coreIdea:
      'Pins the c3 knight to control the e4 square and threaten doubled pawns.',
    initialMoves: ['d2d4'],
    animateLastInitialMove: true,
    showCenterZone: true,
    steps: [
      {
        uci: 'g8f6',
        san: 'Nf6',
        prompt: 'White opened 1. d4. Stop an easy e4 push by developing 1... Nf6.',
        praise: '1... Nf6! Flexible Indian Defense start.',
        replyUci: 'c2c4',
        replySan: 'c4',
        replyPraise: 'White expands with 2. c4. Open the dark-squared Bishop with e6!',
      },
      {
        uci: 'e7e6',
        san: 'e6',
        prompt: 'Push 2... e6 to open the f8–a3 diagonal and fight for d5.',
        praise: '2... e6! Setting up the Nimzo-Indian pin.',
        replyUci: 'b1c3',
        replySan: 'Nc3',
        replyPraise: 'White develops 3. Nc3 eyeing e4. Pin it straight to the King with Bb4!',
      },
      {
        uci: 'f8b4',
        san: 'Bb4',
        prompt: 'Play 3... Bb4 pinning Nc3 to Ke1 and seizing control over e4.',
        praise: '3... Bb4! The elite Nimzo-Indian Defense — threatening ...Bxc3+ to double White’s pawns.',
        replyUci: 'e2e3',
        replySan: 'e3',
        replyPraise: 'White plays the Rubinstein 4. e3. Castle early to safety with O-O!',
      },
      {
        uci: 'e8g8',
        san: 'O-O',
        prompt: 'Castle kingside (Ke8→g8) to tuck your King away on move 4!',
        praise: '4... O-O! Textbook Nimzo-Indian — ultra-safe King, tight grip on e4, ready for ...d5 or ...c5.',
      },
    ],
  },
  {
    id: '12-20',
    title: 'Dutch Defense (Classical)',
    wing: 3,
    category: 'Black Repertoire',
    playerSide: 'black',
    coreIdea:
      'Fights for e4 from the flank and prepares to swing the Queen to e8-h5 for a kingside attack.',
    initialMoves: ['d2d4'],
    animateLastInitialMove: true,
    showFianchettoDiagonals: true,
    steps: [
      {
        uci: 'f7f5',
        san: 'f5',
        prompt: 'White played 1. d4. Fight for e4 asymmetrically with 1... f5!',
        praise: '1... f5! The ambitious Dutch Defense.',
        replyUci: 'c2c4',
        replySan: 'c4',
        replyPraise: 'White expands with 2. c4. Add another clamp onto e4 with Nf6!',
      },
      {
        uci: 'g8f6',
        san: 'Nf6',
        prompt: 'Develop Ng8→f6 reinforcing e4 and preparing kingside development.',
        praise: '2... Nf6! Strong grip over the e4 square.',
        replyUci: 'g2g3',
        replySan: 'g3',
        replyPraise: 'White fianchettoes (3. g3). Support f5 and open your Bishop with e6!',
      },
      {
        uci: 'e7e6',
        san: 'e6',
        prompt: 'Push 3... e6 preparing the Classical ...Be7 setup.',
        praise: '3... e6! Opening the path for your dark-squared Bishop.',
        replyUci: 'f1g2',
        replySan: 'Bg2',
        replyPraise: 'White plays 4. Bg2. Develop Bf8→e7 to prepare castling!',
      },
      {
        uci: 'f8e7',
        san: 'Be7',
        prompt: 'Place your Bishop on e7 to shield your King and clear castling.',
        praise: '4... Be7! Classic, harmonious Dutch setup.',
        replyUci: 'g1f3',
        replySan: 'Nf3',
        replyPraise: 'White develops 5. Nf3. Castle kingside safely with O-O!',
      },
      {
        uci: 'e8g8',
        san: 'O-O',
        prompt: 'Castle kingside (Ke8→g8) so your f-file Rook backs up the f5 pawn.',
        praise: '5... O-O! Great — your Rook backs up f5 right away.',
        replyUci: 'e1g1',
        replySan: 'O-O',
        replyPraise: 'White castles kingside too (6. O-O)! Complete your Classical shell with d6!',
      },
      {
        uci: 'd7d6',
        san: 'd6',
        prompt: 'Play 6... d6 to prepare ...Qe8–h5 (or ...e5) for your kingside attack!',
        praise: '6... d6! Classical Dutch Defense complete — you’re primed to swing the Queen via e8–h5 and fight for the kingside!',
      },
    ],
  },
];

for (const repDef of REPERTOIRE_DEFS) {
  OPENING_LESSONS[repDef.id] = createRepertoireLesson(repDef);
}

// 12-17 · Scandinavian (Modern) (5 Variations — Black, Flipped Board)
// Variation 1 (nc3_main): 1. e4 d5 2. exd5 Nf6 3. Nc3 Nxd5 4. Nxd5 Qxd5 5. Nf3 Nc6
// Variation 2 (c4_c6):    1. e4 d5 2. exd5 Nf6 3. c4 c6 4. dxc6 Nxc6 5. Nf3 e5 6. Nc3 e4 7. Ng5 Bf5
// Variation 3 (c4_e6):    1. e4 d5 2. exd5 Nf6 3. c4 e6 4. dxe6 Bxe6
// Variation 4 (d4_nf3):   1. e4 d5 2. exd5 Nf6 3. d4 Nxd5 4. Nf3 Bf5 5. Bd3 Bxd3 6. Qxd3 e6
// Variation 5 (d4_c4):    1. e4 d5 2. exd5 Nf6 3. d4 Nxd5 4. c4 Nb6 (existing line, preserved verbatim)
const SCANDINAVIAN_MODERN_CORE_IDEAS: Record<string, string> = {
  nc3_main:
    'Meet 3. Nc3 by recapturing with the Knight and Queen, then smoothly develop Nc6 into the center.',
  c4_c6:
    'When White grabs with c4, strike with c6 to win huge development—pushing e5–e4 and defending with Bf5.',
  c4_e6:
    'Against 3. c4, offer the e-pawn to open lines and activate your light-squared bishop cleanly on e6.',
  d4_nf3:
    'Recapture with the Knight, develop Bf5 outside the pawn chain, trade light-squared bishops, and solidify with e6.',
  d4_c4:
    'Delays recapturing with the Queen to avoid losing tempi, inviting White to overextend.',
};

const SCANDINAVIAN_MODERN_CHECKLISTS: Record<string, string[]> = {
  nc3_main: ['1... d5', '2... Nf6', '3... Nxd5', '4... Qxd5', '5... Nc6'],
  c4_c6: [
    '1... d5',
    '2... Nf6',
    '3... c6',
    '4... Nxc6',
    '5... e5',
    '6... e4',
    '7... Bf5',
  ],
  c4_e6: ['1... d5', '2... Nf6', '3... e6', '4... Bxe6'],
  d4_nf3: [
    '1... d5',
    '2... Nf6',
    '3... Nxd5',
    '4... Bf5',
    '5... Bxd3',
    '6... e6',
  ],
  d4_c4: ['1... d5', '2... Nf6', '3... Nxd5', '4... Nb6'],
};

const SCANDINAVIAN_MODERN_STEPS: Record<string, RepertoireStepDef[]> = {
  nc3_main: [
    {
      uci: 'd7d5',
      san: 'd5',
      prompt: 'Challenge 1. e4 right away with 1... d5!',
      praise: '1... d5! Steering into the Modern Scandinavian.',
      replyUci: 'e4d5',
      replySan: 'exd5',
      replyPraise:
        'White captures 2. exd5. Develop Nf6 instead of bringing out the Queen!',
    },
    {
      uci: 'g8f6',
      san: 'Nf6',
      prompt: 'Play 2... Nf6 to attack d5 while developing a minor piece cleanly.',
      praise: '2... Nf6! Pressuring d5 without exposing your Queen early.',
      replyUci: 'b1c3',
      replySan: 'Nc3',
      replyPraise:
        'White defends d5 with 3. Nc3. Recapture right away with your Knight (3... Nxd5)!',
    },
    {
      uci: 'f6d5',
      san: 'Nxd5',
      prompt: 'Recapture 3... Nxd5 to challenge White’s c3 Knight in the center.',
      praise: '3... Nxd5! Centralizing your Knight and inviting an equalizing trade.',
      replyUci: 'c3d5',
      replySan: 'Nxd5',
      replyPraise:
        'White trades knights with 4. Nxd5. Recapture actively with your Queen (4... Qxd5)!',
      tip: 'Recapture with Nf6×d5 first so White’s c3 Knight cannot kick your Queen away!',
    },
    {
      uci: 'd8d5',
      san: 'Qxd5',
      prompt: 'Recapture 4... Qxd5 — with White’s c3 Knight gone, your Queen dominates the center!',
      praise: '4... Qxd5! Active centralized Queen with zero tempo lost.',
      replyUci: 'g1f3',
      replySan: 'Nf3',
      replyPraise:
        'White develops 5. Nf3. Bring out your queenside Knight smoothly with 5... Nc6!',
    },
    {
      uci: 'b8c6',
      san: 'Nc6',
      prompt: 'Develop Nb8→c6 into the center to finish the 3. Nc3 Main Line.',
      praise:
        '5... Nc6! Clean equality — smooth central development with ...Bg4 or ...Bf5 and ...O-O-O ready next!',
      tip: 'Develop your b8 Knight to c6 to support the centralized Queen.',
    },
  ],
  c4_c6: [
    {
      uci: 'd7d5',
      san: 'd5',
      prompt: 'Challenge 1. e4 right away with 1... d5!',
      praise: '1... d5! Steering into the Modern Scandinavian.',
      replyUci: 'e4d5',
      replySan: 'exd5',
      replyPraise:
        'White takes 2. exd5. Develop Nf6 to pressure d5 cleanly!',
    },
    {
      uci: 'g8f6',
      san: 'Nf6',
      prompt: 'Play 2... Nf6 to develop smoothly and eye the d5 pawn.',
      praise: '2... Nf6! Inviting White to try to hold the extra pawn.',
      replyUci: 'c2c4',
      replySan: 'c4',
      replyPraise:
        'White grabs space and clings to d5 with 3. c4! Strike immediately with the pawn gambit 3... c6!',
    },
    {
      uci: 'c7c6',
      san: 'c6',
      prompt: 'Challenge White’s overextended d5/c4 pawns with 3... c6! (vs 3... e6 Icelandic).',
      praise: '3... c6! Boldly sacrificing a pawn to blast open lines and seize development.',
      replyUci: 'd5c6',
      replySan: 'dxc6',
      replyPraise:
        'White accepts with 4. dxc6. Recapture with your Knight (4... Nxc6) to gain rapid development!',
      tip: '3... e6 enters the Icelandic Gambit! In this Pawn Gambit line, strike with 3... c6 (or tap the 3. c4 e6 pill to switch).',
    },
    {
      uci: 'b8c6',
      san: 'Nxc6',
      prompt: 'Recapture 4... Nxc6 to develop a second piece while eyeing d4.',
      praise: '4... Nxc6! Huge lead in central control and open lines for both bishops.',
      replyUci: 'g1f3',
      replySan: 'Nf3',
      replyPraise:
        'White develops 5. Nf3. Seize the center and open f8 with 5... e5!',
    },
    {
      uci: 'e7e5',
      san: 'e5',
      prompt: 'Claim central space and threaten ...e4 with 5... e5!',
      praise: '5... e5! Taking firm grip over d4 and preparing to harass Nf3.',
      replyUci: 'b1c3',
      replySan: 'Nc3',
      replyPraise:
        'White plays 6. Nc3. Kick the f3 Knight and gain huge space with 6... e4!',
    },
    {
      uci: 'e5e4',
      san: 'e4',
      prompt: 'Push e5→e4 to gain space and kick White’s f3 Knight away!',
      praise: '6... e4! Driving the Knight off its best square with tempo.',
      replyUci: 'f3g5',
      replySan: 'Ng5',
      replyPraise:
        'White jumps 7. Ng5 attacking e4! Defend e4 actively by developing 7... Bf5!',
      tip: 'Push your e-pawn forward to e4 to kick Nf3 and grab extra central space.',
    },
    {
      uci: 'c8f5',
      san: 'Bf5',
      prompt: 'Develop Bc8→f5 outside the pawn chain, solidly defending your e4 pawn!',
      praise:
        '7... Bf5! Compensation at its finest — e4 cramps White, both knights are active, and ...Bc5 / ...Qd4 are ready!',
      tip: 'Bring your c8 Bishop to f5 so it defends e4 while developing with harmony.',
    },
  ],
  c4_e6: [
    {
      uci: 'd7d5',
      san: 'd5',
      prompt: 'Challenge 1. e4 right away with 1... d5!',
      praise: '1... d5! Steering into the Modern Scandinavian.',
      replyUci: 'e4d5',
      replySan: 'exd5',
      replyPraise:
        'White takes 2. exd5. Develop Nf6 instead of bringing out the Queen!',
    },
    {
      uci: 'g8f6',
      san: 'Nf6',
      prompt: 'Play 2... Nf6 to develop cleanly while eyeing d5.',
      praise: '2... Nf6! Inviting White to try keeping the extra pawn.',
      replyUci: 'c2c4',
      replySan: 'c4',
      replyPraise:
        'White plays 3. c4 clinging to d5. Offer the Icelandic Gambit pawn with 3... e6!',
    },
    {
      uci: 'e7e6',
      san: 'e6',
      prompt: 'Offer the e-pawn with 3... e6! to blast open diagonals for your bishops.',
      praise: '3... e6! The sharp Icelandic Gambit — trading a pawn for lightning development.',
      replyUci: 'd5e6',
      replySan: 'dxe6',
      replyPraise:
        'White grabs 4. dxe6. Recapture cleanly with your light-squared Bishop (4... Bxe6)!',
      tip: '3... c6 enters the Pawn Gambit! In this Icelandic Gambit line, offer 3... e6 (or tap the 3. c4 c6 pill to switch).',
    },
    {
      uci: 'c8e6',
      san: 'Bxe6',
      prompt: 'Recapture 4... Bxe6 to activate your light-squared Bishop on an open diagonal!',
      praise:
        '4... Bxe6! Icelandic Gambit complete — active Bishop on e6 eyeing c4, open files, and ...Bc5 / ...Nc6 / ...Qe7 coming fast!',
      tip: 'Recapture with your c8 Bishop (not fxe6!) to keep your structure clean and activate a piece.',
    },
  ],
  d4_nf3: [
    {
      uci: 'd7d5',
      san: 'd5',
      prompt: 'Challenge 1. e4 right away with 1... d5!',
      praise: '1... d5! Steering into the Modern Scandinavian.',
      replyUci: 'e4d5',
      replySan: 'exd5',
      replyPraise:
        'White captures 2. exd5. Develop Nf6 cleanly without bringing out the Queen!',
    },
    {
      uci: 'g8f6',
      san: 'Nf6',
      prompt: 'Play 2... Nf6 to attack d5 while developing a minor piece.',
      praise: '2... Nf6! Keeping your Queen safely tucked away.',
      replyUci: 'd2d4',
      replySan: 'd4',
      replyPraise:
        'White takes space with 3. d4. Recapture the d5 pawn with your Knight (3... Nxd5)!',
    },
    {
      uci: 'f6d5',
      san: 'Nxd5',
      prompt: 'Recapture 3... Nxd5 with your Knight to claim a strong central square.',
      praise: '3... Nxd5! Solid central Knight outpost.',
      replyUci: 'g1f3',
      replySan: 'Nf3',
      replyPraise:
        'White develops 4. Nf3. Bring your light-squared Bishop outside the chain with 4... Bf5!',
    },
    {
      uci: 'c8f5',
      san: 'Bf5',
      prompt: 'Develop Bc8→f5 OUTSIDE the pawn chain BEFORE playing ...e6!',
      praise: '4... Bf5! Active bishop placement outside the pawn chain.',
      replyUci: 'f1d3',
      replySan: 'Bd3',
      replyPraise:
        'White challenges your bishop with 5. Bd3. Trade light-squared bishops with 5... Bxd3!',
      tip: 'Develop Bf5 outside the pawn chain before playing e6 so your light-squared bishop never gets trapped behind your pawns!',
    },
    {
      uci: 'f5d3',
      san: 'Bxd3',
      prompt: 'Trade light-squared bishops cleanly with 5... Bxd3.',
      praise: '5... Bxd3! Neutralizing White’s active light-squared bishop cleanly.',
      replyUci: 'd1d3',
      replySan: 'Qxd3',
      replyPraise:
        'White recaptures 6. Qxd3. Lock down the center and open f8 with 6... e6!',
    },
    {
      uci: 'e7e6',
      san: 'e6',
      prompt: 'Solidify your pawn chain and open Bf8 with 6... e6.',
      praise:
        '6... e6! Rock-solid Modern Scandinavian — light-squared bishops traded, zero bad bishop, ready for ...Be7 and ...O-O!',
      tip: 'Now that your light-squared bishop has been traded, play e6 to solidify d5 and free Bf8.',
    },
  ],
  d4_c4: [
    {
      uci: 'd7d5',
      san: 'd5',
      prompt: 'Challenge 1. e4 right away with 1... d5!',
      praise: '1... d5! Steering into the Modern Scandinavian.',
      replyUci: 'e4d5',
      replySan: 'exd5',
      replyPraise:
        'White takes 2. exd5. Develop Nf6 instead of bringing out the Queen!',
    },
    {
      uci: 'g8f6',
      san: 'Nf6',
      prompt: 'Play 2... Nf6 to attack d5 while developing a minor piece cleanly.',
      praise: '2... Nf6! Avoiding early Queen tempi.',
      replyUci: 'd2d4',
      replySan: 'd4',
      replyPraise:
        'White plays 3. d4. Now recapture the d5 pawn with Nxd5!',
    },
    {
      uci: 'f6d5',
      san: 'Nxd5',
      prompt: 'Recapture 3... Nxd5 with your Knight, keeping your Queen safely home.',
      praise: '3... Nxd5! Central Knight outpost with zero wasted Queen moves.',
      replyUci: 'c2c4',
      replySan: 'c4',
      replyPraise:
        'White chases your Knight with 4. c4. Drop smoothly back to b6!',
    },
    {
      uci: 'd5b6',
      san: 'Nb6',
      prompt: 'Retreat Nd5→b6 where it eyes White’s overextended d4/c4 pawns.',
      praise:
        '4... Nb6! Modern Scandinavian complete — White has space, but you’ll counterattack d4 with ...Nc6, ...Bg4, and ...e6.',
    },
  ],
};

OPENING_LESSONS['12-17'] = {
  id: '12-17',
  code: '12-17',
  title: 'Scandinavian (Modern)',
  category: 'Black Repertoire',
  playerSide: 'black',
  motto: SCANDINAVIAN_MODERN_CORE_IDEAS.nc3_main,
  coreIdea: SCANDINAVIAN_MODERN_CORE_IDEAS.nc3_main,
  objective: SCANDINAVIAN_MODERN_CORE_IDEAS.nc3_main,
  getCoreIdea: (ctx) =>
    SCANDINAVIAN_MODERN_CORE_IDEAS[ctx.branchId ?? 'nc3_main'] ??
    SCANDINAVIAN_MODERN_CORE_IDEAS.nc3_main,
  totalSteps: 5,
  initialBranchId: 'nc3_main',
  smartVariationRotation: true,
  variations: [
    {
      id: 'nc3_main',
      label: '3. Nc3 Main Line',
      shortLabel: '3. Nc3',
      subtitle: '1. e4 d5 2. exd5 Nf6 3. Nc3 Nxd5 4. Nxd5 Qxd5 5. Nf3 Nc6',
      totalSteps: 5,
    },
    {
      id: 'c4_c6',
      label: '3. c4 c6 (Pawn Gambit)',
      shortLabel: '3. c4 c6',
      subtitle: '3. c4 c6 4. dxc6 Nxc6 5. Nf3 e5 6. Nc3 e4 7. Ng5 Bf5',
      totalSteps: 7,
    },
    {
      id: 'c4_e6',
      label: '3. c4 e6 (Icelandic Gambit)',
      shortLabel: '3. c4 e6',
      subtitle: '3. c4 e6 4. dxe6 Bxe6',
      totalSteps: 4,
    },
    {
      id: 'd4_nf3',
      label: '3. d4 · 4. Nf3 (Bf5 Trade)',
      shortLabel: 'd4 · Nf3',
      subtitle: '3. d4 Nxd5 4. Nf3 Bf5 5. Bd3 Bxd3 6. Qxd3 e6',
      totalSteps: 6,
    },
    {
      id: 'd4_c4',
      label: '3. d4 · 4. c4 (Nb6 Retreat)',
      shortLabel: 'd4 · c4',
      subtitle: '3. d4 Nxd5 4. c4 Nb6',
      totalSteps: 4,
    },
  ],
  getTotalSteps: (ctx) =>
    (
      SCANDINAVIAN_MODERN_STEPS[ctx.branchId ?? 'nc3_main'] ??
      SCANDINAVIAN_MODERN_STEPS.nc3_main
    ).length,
  checklist: SCANDINAVIAN_MODERN_CHECKLISTS.nc3_main,
  getChecklist: (ctx) =>
    SCANDINAVIAN_MODERN_CHECKLISTS[ctx.branchId ?? 'nc3_main'] ??
    SCANDINAVIAN_MODERN_CHECKLISTS.nc3_main,
  getStepPrompt: (ctx) => {
    const steps =
      SCANDINAVIAN_MODERN_STEPS[ctx.branchId ?? 'nc3_main'] ??
      SCANDINAVIAN_MODERN_STEPS.nc3_main;
    return steps[Math.min(ctx.stepIndex, steps.length - 1)]?.prompt ?? null;
  },
  initialMoves: ['e2e4'],
  animateLastInitialMove: true,
  showCenterZone: true,
  isRepertoireLesson: true,
  repertoireWing: 3,
  evaluateMove: (ctx, move) => {
    const varKey = ctx.branchId ?? 'nc3_main';
    const steps =
      SCANDINAVIAN_MODERN_STEPS[varKey] ?? SCANDINAVIAN_MODERN_STEPS.nc3_main;
    const step = steps[ctx.stepIndex];
    if (!step) {
      return {
        accepted: false,
        coachTip:
          'Review the Scandinavian (Modern) move order and try again.',
      };
    }
    if (move.uci === step.uci) {
      const isLast = ctx.stepIndex >= steps.length - 1;
      return {
        accepted: true,
        praise: step.praise,
        replyUci: isLast ? undefined : step.replyUci,
        replyPraise: isLast ? undefined : step.replyPraise,
        isComplete: isLast ? true : undefined,
      };
    }
    const moveNum = ctx.stepIndex + 1;
    const moveLabel = `${moveNum}... ${step.san}`;
    return {
      accepted: false,
      coachTip: step.tip
        ? `${step.tip} (Scandinavian Modern: play ${moveLabel}.)`
        : `You played ${move.san} — stay on this Scandinavian (Modern) line with ${moveLabel}!`,
    };
  },
  getHint: (ctx, legalMoves) => {
    const varKey = ctx.branchId ?? 'nc3_main';
    const steps =
      SCANDINAVIAN_MODERN_STEPS[varKey] ?? SCANDINAVIAN_MODERN_STEPS.nc3_main;
    const step = steps[ctx.stepIndex];
    if (!step) return null;
    const moveNum = ctx.stepIndex + 1;
    return pickHintFromPriority(
      legalMoves,
      [step.uci],
      `Hint: Scandinavian (Modern) — play ${moveNum}... ${step.san}. ${step.prompt}`,
    );
  },
};

// ============================================================================
// BONUS MODULE — ADVANCED ENDGAMES (Chapter 13 · Wing 1: Rook Endgames)
// 3 Exact Legality-Verified Drills: AE-1, AE-2, AE-3
// ============================================================================

// 10-15 · One Pawn Holding Two (White · 4 moves)
// Start: White Ke4, a4, h4 | Black Kf6, a6, b7, h6
// 1. a5! b6 2. axb6 Ke6 3. b7 Kd7 4. b8=Q
OPENING_LESSONS['10-hold-two'] = {
  id: '10-hold-two',
  code: '10-15',
  title: 'One Pawn Holding Two',
  category: 'Pawn Freeze',
  playerSide: 'white',
  motto:
    'Push a single pawn to a5 to freeze Black’s 2-on-1 queenside majority (a6 + b7)! If Black tries breaking out with ...b6, capture and sprint straight to a Queen!',
  coreIdea:
    'One pawn pushed to a5 paralyzes Black’s a6+b7 majority and turns ...b6 into a losing break.',
  objective:
    'Freeze both queenside pawns (1. a5!), punish 1... b6 with 2. axb6, and sprint to 4. b8=Q!',
  totalSteps: 4,
  checklist: [
    'Freeze 2-on-1 majority (1. a5!)',
    'Capture the breakout (2. axb6)',
    'Sprint past King (3. b7)',
    'Auto-Queen promotion (4. b8=Q)',
  ],
  stepPrompts: [
    'Black has a 2-on-1 majority on the queenside (a6 + b7). Push your lone a4 pawn to a5 to freeze BOTH of them!',
    'Black tried breaking free with 1... b6! Capture cleanly with a5×b6—Black’s King is outside the square!',
    'Your passed b6 pawn is strictly outside Ke6’s square! Push b6→b7!',
    'Black arrives too late (3... Kd7). Promote immediately with b7→b8=Q!',
  ],
  initialPosition: {
    turn: 'white',
    pieces: [
      {color: 'white', type: 'king', sq: 'e4', hasMoved: true},
      {color: 'white', type: 'pawn', sq: 'a4', hasMoved: true},
      {color: 'white', type: 'pawn', sq: 'h4', hasMoved: true},
      {color: 'black', type: 'king', sq: 'f6', hasMoved: true},
      {color: 'black', type: 'pawn', sq: 'a6', hasMoved: true},
      {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
      {color: 'black', type: 'pawn', sq: 'h6', hasMoved: true},
    ],
  },
  initialMoves: [],
  isEndgameLesson: true,
  getPositionalCues: (ctx) => {
    if (ctx.stepIndex === 1) {
      return [
        {
          kind: 'freezeBracket',
          pathSqs: ['a6', 'b7', 'b6'],
          label: 'FROZEN',
        },
      ];
    }
    return [];
  },
  getSquareOfPawn: (ctx) => {
    if (ctx.stepIndex < 2) return null;
    const bPawn = ctx.board.pieces.find(
      (p) => p.color === 'white' && p.type === 'pawn' && p.col === 1 && p.row > 0,
    );
    if (!bPawn) return null;
    return {
      pawnSq: coordToSq(bPawn.row, bPawn.col),
      direction: 'right',
      label: 'RULE OF SQUARE',
    };
  },
  evaluateMove: (ctx, move) => {
    switch (ctx.stepIndex) {
      case 0:
        if (move.uci === 'a4a5') {
          return {
            accepted: true,
            praise:
              '1. a5! Freezing BOTH a6 and b7 with a single pawn—now Black’s queenside majority is completely paralyzed!',
            replyUci: 'b7b6',
            replyPraise:
              'Black tries breaking free with 1... b6! Capture cleanly with a5×b6!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Fix Black’s 2-on-1 majority immediately with a5 so one pawn holds two!',
        };

      case 1:
        if (move.uci === 'a5b6') {
          return {
            accepted: true,
            praise:
              '2. axb6! Cleanly winning a passed pawn strictly outside Black’s King square!',
            replyUci: 'f6e6',
            replyPraise:
              'Black chases with 2... Ke6—too late! Push b6→b7!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Capture the breakout pawn immediately with a5×b6!',
        };

      case 2:
        if (move.uci === 'b6b7') {
          return {
            accepted: true,
            praise:
              '3. b7! One square from promotion and Black’s King cannot reach b8!',
            replyUci: 'e6d7',
            replyPraise:
              'Black arrives too late (3... Kd7). Promote to a Queen with b7→b8=Q!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Keep racing straight to promotion! Push b6→b7.',
        };

      default:
        if (move.uci === 'b7b8') {
          return {
            accepted: true,
            isComplete: true,
            praise:
              '4. b8=Q! Auto-Queen promotion! One well-timed a5 push paralyzed two enemy pawns and won the game.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Promote immediately with b7→b8=Q!',
        };
    }
  },
  getHint: (ctx, legalMoves) => {
    const hints: Array<{uci: string; msg: string}> = [
      {
        uci: 'a4a5',
        msg: 'Hint: Freeze Black’s 2-on-1 majority with 1. a5! (a4→a5)!',
      },
      {
        uci: 'a5b6',
        msg: 'Hint: Capture the breakout pawn with 2. axb6 (a5×b6)!',
      },
      {
        uci: 'b6b7',
        msg: 'Hint: Keep racing with 3. b7 (b6→b7)!',
      },
      {
        uci: 'b7b8',
        msg: 'Hint: Promote to a Queen with 4. b8=Q (b7→b8)!',
      },
    ];
    const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
    return pickHintFromPriority(legalMoves, [h.uci], h.msg);
  },
};

// 10-1 · Insufficient Material (Essentials · White · 2 moves)
// Start: White Kg3, Bc4 | Black Kh7, e6, h3
// 1. Bxe6! h2 2. Kxh2 (K+B vs K -> ½–½ Draw!)
OPENING_LESSONS['10-insufficient'] = {
  id: '10-insufficient',
  code: '10-1',
  title: 'Insufficient Material',
  category: 'Insufficient Material',
  playerSide: 'white',
  motto:
    'A lone Bishop (or Knight) cannot checkmate a bare King—so capturing Black’s last pawns forces an immediate ½–½ Insufficient Material draw!',
  coreIdea:
    'Eliminate the pawn on your Bishop’s color first (1. Bxe6!), then grab the h-pawn for a K+B vs. K draw.',
  objective:
    'Capture e6 on your Bishop’s color first (1. Bxe6!), then scoop up h2 (2. Kxh2) for a ½–½ draw!',
  totalSteps: 2,
  checklist: [
    'Capture e6 on Bishop’s color (1. Bxe6!)',
    'Scoop up last pawn → ½–½ (2. Kxh2)',
  ],
  stepPrompts: [
    'You have a lone light-squared Bishop (Bc4) against two pawns (e6, h3)! Capture the pawn on your Bishop’s color FIRST (Bc4×e6).',
    'Black raced 1... h2! Scoop up Black’s last pawn (Kg3×h2) to seal an automatic ½–½ Insufficient Material draw!',
  ],
  initialPosition: {
    turn: 'white',
    pieces: [
      {color: 'white', type: 'king', sq: 'g3', hasMoved: true},
      {color: 'white', type: 'bishop', sq: 'c4', hasMoved: true},
      {color: 'black', type: 'king', sq: 'h7', hasMoved: true},
      {color: 'black', type: 'pawn', sq: 'e6', hasMoved: true},
      {color: 'black', type: 'pawn', sq: 'h3', hasMoved: true},
    ],
  },
  initialMoves: [],
  isEndgameLesson: true,
  winByDraw: true,
  drawBadgeText: '½–½ Draw — Insufficient Material',
  evaluateMove: (ctx, move) => {
    if (ctx.stepIndex === 0) {
      if (move.uci === 'c4e6') {
        return {
          accepted: true,
          praise:
            '1. Bxe6! Smart order—you eliminated the pawn on your Bishop’s color first while keeping your King right beside h3!',
          replyUci: 'h3h2',
          replyPraise:
            'Black tries a desperate race with 1... h2! Scoop up the last pawn with Kg3×h2!',
        };
      }
      if (move.uci === 'g3h3') {
        return {
          accepted: false,
          coachTip:
            'Don’t grab h3 first—Black would push ...e5! off your Bishop’s color! Capture Bxe6 first.',
        };
      }
      return {
        accepted: false,
        coachTip:
          'Capture the pawn on your light-squared Bishop’s color first: play Bc4×e6!',
      };
    }

    if (move.uci === 'g3h2') {
      return {
        accepted: true,
        isComplete: true,
        praise:
          '2. Kxh2 — ½–½ Draw (Insufficient Material)! A lone K+B or K+N vs. bare King cannot force checkmate, so clearing Black’s last pawns secures the draw.',
      };
    }
    return {
      accepted: false,
      coachTip:
        'Scoop up Black’s last pawn with Kg3×h2 to force the ½–½ Insufficient Material draw!',
    };
  },
  getHint: (ctx, legalMoves) => {
    if (ctx.stepIndex === 0) {
      return pickHintFromPriority(
        legalMoves,
        ['c4e6'],
        'Hint: Capture e6 on your Bishop’s color first with 1. Bxe6! (Bc4×e6)!',
      );
    }
    return pickHintFromPriority(
      legalMoves,
      ['g3h2'],
      'Hint: Capture Black’s last pawn with 2. Kxh2 (Kg3×h2) for ½–½ Insufficient Material!',
    );
  },
};

// 10-2 · Avoiding Stalemate (Essentials · White · 3 moves)
// Start: White Kf6, Qb3 | Black Kh8
// 1. Qb8+! Kh7 2. Qg3 Kh6 3. Qg6#
OPENING_LESSONS['10-avoid-stalemate'] = {
  id: '10-avoid-stalemate',
  code: '10-2',
  title: 'Avoiding Stalemate',
  category: 'Avoid Stalemate',
  playerSide: 'white',
  motto:
    'Up a full Queen? Stay calm and avoid rushing Qf7?? (instant stalemate!). Give safe checks to close the mating net cleanly!',
  coreIdea:
    'Always check for stalemate before moving your Queen near a trapped King—use safe checks to finish.',
  objective:
    'Avoid 1. Qf7?? stalemate! Give check (1. Qb8+), close the net leaving legal squares (2. Qg3), and mate (3. Qg6#)!',
  totalSteps: 3,
  checklist: [
    'Safe check, no stalemate (1. Qb8+!)',
    'Leave legal squares (2. Qg3)',
    'Deliver checkmate! (3. Qg6#)',
  ],
  stepPrompts: [
    'Watch out for the stalemate trap! Give a safe check along the 8th rank (Qb3→b8+) instead of rushing Qf7??.',
    'Black stepped to h7. Swing Qb8→g3 to threaten Qg7# while leaving Black legal squares (h8, h6)!',
    'Black stepped onto h6! Deliver clean checkmate with Qg3→g6# (supported by Kf6)!',
  ],
  initialPosition: {
    turn: 'white',
    pieces: [
      {color: 'white', type: 'king', sq: 'f6', hasMoved: true},
      {color: 'white', type: 'queen', sq: 'b3', hasMoved: true},
      {color: 'black', type: 'king', sq: 'h8', hasMoved: true},
    ],
  },
  initialMoves: [],
  isEndgameLesson: true,
  isCheckmateLesson: true,
  evaluateMove: (ctx, move) => {
    switch (ctx.stepIndex) {
      case 0:
        if (move.uci === 'b3b8') {
          return {
            accepted: true,
            praise:
              '1. Qb8+! Calm, forcing check along rank 8—zero stalemate risk!',
            replyUci: 'h8h7',
            replyPraise:
              'Black’s only legal move is 1... Kh7. Tighten the net with Qb8→g3 (threatening Qg7# while leaving legal squares)!',
          };
        }
        if (move.uci === 'b3f7' || move.isStalemate) {
          return {
            accepted: false,
            coachTip:
              'Stalemate! 1. Qf7 traps Black’s King with no check and zero legal moves—throwing away a won Queen into a draw! Give check with Qb8+ instead.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Give a safe check along the 8th rank with Qb3→b8+ instead of risking stalemate!',
        };

      case 1:
        if (move.uci === 'b8g3') {
          return {
            accepted: true,
            praise:
              '2. Qg3! Clean mating net—threatening Qg7# while leaving Black safe escape squares (h8 & h6)!',
            replyUci: 'h7h6',
            replyPraise:
              'Black walks straight onto h6! Deliver checkmate with Qg3→g6#!',
          };
        }
        if (move.isStalemate) {
          return {
            accepted: false,
            coachTip:
              'Stalemate trap! Leave Black legal squares—swing Qb8→g3 instead.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Swing Qb8→g3 along the diagonal to threaten Qg7# while leaving Black legal squares!',
        };

      default:
        if (move.uci === 'g3g6' || move.isCheckmate) {
          return {
            accepted: true,
            isComplete: true,
            praise:
              '3. Qg6# — Checkmate! Staying calm and avoiding Qf7?? stalemate converted the Queen effortlessly.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Finish with checkmate! Slide Qg3→g6#—supported cleanly by your King on f6.',
        };
    }
  },
  getHint: (ctx, legalMoves) => {
    const hints: Array<{uci: string; msg: string}> = [
      {
        uci: 'b3b8',
        msg: 'Hint: Avoid Qf7?? stalemate! Check safely with 1. Qb8+! (Qb3→b8+)!',
      },
      {
        uci: 'b8g3',
        msg: 'Hint: Close the net leaving legal squares with 2. Qg3 (Qb8→g3)!',
      },
      {
        uci: 'g3g6',
        msg: 'Hint: Deliver checkmate with 3. Qg6# (Qg3→g6#)!',
      },
    ];
    const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
    return pickHintFromPriority(legalMoves, [h.uci], h.msg);
  },
};

// 10-3 · Bishop vs. Lone Pawn (Essentials · Black, Flipped · 3 moves)
// Start: White Kg5, h7 | Black Kd7, Bb6
// 1... Bd4! 2. Kf5 Ke7 3. h8=Q Bxh8 (½–½ Insufficient Material!)
OPENING_LESSONS['10-bishop-vs-pawn'] = {
  id: '10-bishop-vs-pawn',
  code: '10-3',
  title: 'Bishop vs. Lone Pawn',
  category: 'Minor vs. Pawn',
  playerSide: 'black',
  motto:
    'Slide your Bishop onto the promotion square’s long diagonal (a1–h8) so it stops the runner from afar—even if White promotes, you trade straight into an Insufficient Material draw!',
  coreIdea:
    'Stop the h7 runner from afar along the a1–h8 diagonal (1... Bd4!) and capture on h8 for a K+B vs. K draw.',
  objective:
    'Play as Black (flipped board)! Leap onto a1–h8 (1... Bd4!), activate your King (2... Ke7), and take Bxh8 for ½–½!',
  totalSteps: 3,
  checklist: [
    'Control h8 diagonal (1... Bd4!)',
    'Bring King closer (2... Ke7)',
    'Capture & draw ½–½ (3... Bxh8)',
  ],
  stepPrompts: [
    'You are playing Black (board flipped)! White threatens 2. h8=Q—slide your Bishop onto the a1–h8 long diagonal (Bb6→d4)!',
    'White steps up with 2. Kf5! Keep your Bishop watching h8 and bring your King closer with Kd7→e7.',
    'White tries promoting (3. h8=Q)! Snatch the brand-new Queen off the board with Bd4×h8 for a ½–½ draw!',
  ],
  initialPosition: {
    turn: 'black',
    pieces: [
      {color: 'white', type: 'king', sq: 'g5', hasMoved: true},
      {color: 'white', type: 'pawn', sq: 'h7', hasMoved: true},
      {color: 'black', type: 'king', sq: 'd7', hasMoved: true},
      {color: 'black', type: 'bishop', sq: 'b6', hasMoved: true},
    ],
  },
  initialMoves: [],
  isEndgameLesson: true,
  winByDraw: true,
  drawBadgeText: '½–½ Draw — Insufficient Material',
  getPositionalCues: (ctx) => {
    if (ctx.stepIndex >= 1) {
      return [
        {
          kind: 'diagonalRay',
          sq: 'd4',
          toSq: 'h8',
          label: 'a1–h8 RAY',
        },
      ];
    }
    return [];
  },
  evaluateMove: (ctx, move) => {
    switch (ctx.stepIndex) {
      case 0:
        if (move.uci === 'b6d4') {
          return {
            accepted: true,
            praise:
              '1... Bd4! Leaping straight onto the a1–h8 long diagonal—eyeing the h8 promotion square from afar!',
            replyUci: 'g5f5',
            replyPraise:
              'White steps in with 2. Kf5. Leave Bd4 watching h8 and activate your King with Kd7→e7!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'White threatens 2. h8=Q! Slide your Bishop onto the a1–h8 long diagonal with Bd4.',
        };

      case 1:
        if (move.uci === 'd7e7') {
          return {
            accepted: true,
            praise:
              '2... Ke7! Bringing your King toward the action while Bd4 locks down h8!',
            replyUci: 'h7h8',
            replyPraise:
              'White promotes anyway (3. h8=Q)! Snatch the Queen with Bd4×h8 for a ½–½ Insufficient Material draw!',
          };
        }
        if (move.pieceType === 'bishop') {
          return {
            accepted: false,
            coachTip:
              'Keep your Bishop guarding h8 on the a1–h8 diagonal! Bring your King closer with Kd7→e7.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Activate your King toward the action with Kd7→e7 while Bd4 stops the pawn!',
        };

      default:
        if (move.uci === 'd4h8') {
          return {
            accepted: true,
            isComplete: true,
            praise:
              '3... Bxh8 — ½–½ Draw (Insufficient Material)! A lone Bishop + King vs. bare King cannot force checkmate—draw secured from across the board!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Capture the promoted Queen immediately with Bd4×h8 to lock in the ½–½ draw!',
        };
    }
  },
  getHint: (ctx, legalMoves) => {
    const hints: Array<{uci: string; msg: string}> = [
      {
        uci: 'b6d4',
        msg: 'Hint: Slide onto the a1–h8 long diagonal with 1... Bd4! (Bb6→d4)!',
      },
      {
        uci: 'd7e7',
        msg: 'Hint: Bring your King closer with 2... Ke7 (Kd7→e7)!',
      },
      {
        uci: 'd4h8',
        msg: 'Hint: Capture the Queen with 3... Bxh8 (Bd4×h8) for ½–½ Insufficient Material!',
      },
    ];
    const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
    return pickHintFromPriority(legalMoves, [h.uci], h.msg);
  },
};

// 10-4 · Knight vs. Lone Pawn (Essentials · Black, Flipped · 3 moves)
// Start: White Ka6, b6 | Black Ke7, Ne6
// 1... Nc5+! 2. Kb5 Nb7! 3. Kc6 Nd8+ / Nd6 / Na5+ (½–½ Draw!)
OPENING_LESSONS['10-knight-vs-pawn'] = {
  id: '10-knight-vs-pawn',
  code: '10-4',
  title: 'Knight vs. Lone Pawn',
  category: 'Minor vs. Pawn',
  playerSide: 'black',
  motto:
    'Use Knight checks to buy tempo, blockade directly in front of the passed pawn, and hold a rock-solid draw!',
  coreIdea:
    'Check with tempo (Nc5+), blockade directly in front of the pawn (Nb7), then hold b7 with Nd8+, Nd6 (defended by Ke7), or Na5+.',
  objective:
    'Play as Black (flipped board)! Check with 1... Nc5+, blockade on 2... Nb7, and play 3... Nd8+, Nd6, or Na5+ for ½–½!',
  totalSteps: 3,
  checklist: [
    'Check w/ tempo (1... Nc5+!)',
    'Blockade the pawn (2... Nb7!)',
    'Control b7 → ½–½ (Nd8+ / Nd6 / Na5+)',
  ],
  stepPrompts: [
    'You are playing Black (board flipped)! White threatens 2. b7—check Ka6 with Ne6→c5+ to buy tempo and cover b7!',
    'White attacks your Knight with 2. Kb5! Hop straight in front of the pawn to blockade (Nc5→b7).',
    'White attacks your Knight! Play Nd8+, Nd6, or Na5+—each stays in control of b7 and holds the draw.',
  ],
  initialPosition: {
    turn: 'black',
    pieces: [
      {color: 'white', type: 'king', sq: 'a6', hasMoved: true},
      {color: 'white', type: 'pawn', sq: 'b6', hasMoved: true},
      {color: 'black', type: 'king', sq: 'e7', hasMoved: true},
      {color: 'black', type: 'knight', sq: 'e6', hasMoved: true},
    ],
  },
  initialMoves: [],
  isEndgameLesson: true,
  winByDraw: true,
  drawBadgeText: '½–½ Draw — Knight Holds!',
  getPositionalCues: (ctx) => {
    if (ctx.stepIndex === 2) {
      return [
        {
          kind: 'outpost',
          sq: 'b7',
          label: 'BLOCKADE',
        },
      ];
    }
    if (ctx.stepIndex >= 3) {
      const bKnight = ctx.board.pieces.find(
        (p) => p.color === 'black' && p.type === 'knight',
      );
      const knightSq = bKnight ? coordToSq(bKnight.row, bKnight.col) : undefined;
      return [
        {
          kind: 'outpost',
          sq: 'b7',
          defendedBySqs: knightSq ? [knightSq] : undefined,
          label: 'CONTROLS b7',
        },
      ];
    }
    return [];
  },
  getTacticalCues: (ctx) => {
    if (ctx.stepIndex === 1) {
      return [
        {
          kind: 'discovery',
          fromSq: 'c5',
          toSq: 'a6',
          highlightSqs: ['a6'],
          label: 'CHECK!',
        },
      ];
    }
    if (ctx.stepIndex >= 3) {
      const bKnight = ctx.board.pieces.find(
        (p) => p.color === 'black' && p.type === 'knight',
      );
      const knightSq = bKnight ? coordToSq(bKnight.row, bKnight.col) : null;
      // Only draw a check ray onto Kc6 for the checking moves (Nd8+ or Na5+); never on Nd6!
      if (knightSq === 'd8' || knightSq === 'a5') {
        return [
          {
            kind: 'discovery',
            fromSq: knightSq,
            toSq: 'c6',
            highlightSqs: ['c6'],
            label: 'CHECK!',
          },
        ];
      }
    }
    return [];
  },
  evaluateMove: (ctx, move) => {
    switch (ctx.stepIndex) {
      case 0:
        if (move.uci === 'e6c5') {
          return {
            accepted: true,
            praise:
              '1... Nc5+! Checking Ka6 with tempo while guarding the critical b7 square!',
            replyUci: 'a6b5',
            replyPraise:
              'White steps up to attack your Knight (2. Kb5). Hop onto the b7 blockade square with Nc5→b7!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'White threatens 2. b7! Check with Nc5+ to gain tempo and stop the pawn.',
        };

      case 1:
        if (move.uci === 'c5b7') {
          return {
            accepted: true,
            praise:
              '2... Nb7! Blockading right in front of the b6 pawn so White cannot push!',
            replyUci: 'b5c6',
            replyPraise:
              'White attacks your Knight! Play Nd8+, Nd6, or Na5+—each stays in control of b7 and holds the draw.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Hop straight in front of the b6 pawn to blockade it: play Nc5→b7!',
        };

      default:
        if (move.uci === 'b7d8') {
          return {
            accepted: true,
            isComplete: true,
            praise:
              '3... Nd8+! Half-point draw saved (½–½)! All three moves—Nd8+ (check), Nd6 (defended by Ke7), and Na5+ (check)—control b7 and hold the draw!',
          };
        }
        if (move.uci === 'b7d6') {
          return {
            accepted: true,
            isComplete: true,
            praise:
              '3... Nd6! Safely defended by Ke7! Half-point draw saved (½–½)! All three moves—Nd8+, Nd6 (defended by Ke7), and Na5+—control b7 and hold the draw!',
          };
        }
        if (move.uci === 'b7a5') {
          return {
            accepted: true,
            isComplete: true,
            praise:
              '3... Na5+! Half-point draw saved (½–½)! All three moves—Nd8+, Nd6 (defended by Ke7), and Na5+ (check)—control b7 and hold the draw!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'White attacks your Knight! Play Nd8+, Nd6, or Na5+—each stays in control of b7 and holds the draw.',
        };
    }
  },
  getHint: (ctx, legalMoves) => {
    if (ctx.stepIndex === 0) {
      return pickHintFromPriority(
        legalMoves,
        ['e6c5'],
        'Hint: Check with tempo and cover b7 using 1... Nc5+! (Ne6→c5+)!',
      );
    }
    if (ctx.stepIndex === 1) {
      return pickHintFromPriority(
        legalMoves,
        ['c5b7'],
        'Hint: Blockade right in front of the pawn with 2... Nb7! (Nc5→b7)!',
      );
    }
    return pickHintFromPriority(
      legalMoves,
      ['b7d8', 'b7d6', 'b7a5'],
      'Hint: Play 3... Nd8+ (Nb7→d8+) — 3... Nd6 (defended by Ke7) and 3... Na5+ also control b7 and hold the ½–½ draw!',
    );
  },
};

// 10-21 · Active vs. Passive Rooks (White · Core Habit · 4 moves)
// Start: White Kf3, Rd2, a2, f2, g2, h2 | Black Kg8, Ra8, b7, f7, g7, h6
// 1. Rd7 Rb8 2. Ke4 Kf8 3. Ke5 Ke8 4. Rc7
OPENING_LESSONS['10-active-rook'] = {
  id: '10-active-rook',
  code: '10-21',
  title: 'Active vs. Passive Rooks',
  category: 'Rook Endgame',
  playerSide: 'white',
  motto:
    'Refuse passive defense! Instead of tying your Rook down protecting a2, invade the 7th rank (1. Rd7!) to attack b7 & f7 and paralyze Black’s Rook.',
  coreIdea:
    'Never babysit a single pawn passively—invade the 7th rank to freeze Black’s Rook on b8!',
  objective:
    'Ignore the threat on a2! Invade with 1. Rd7!, activate your King (Ke4 → Ke5), and stay active on rank 7 with 4. Rc7!',
  totalSteps: 4,
  checklist: [
    'Invade the 7th rank (1. Rd7!)',
    'Activate your King (2. Ke4)',
    'March into the center (3. Ke5)',
    'Stay active on rank 7 (4. Rc7!)',
  ],
  stepPrompts: [
    'Black’s a8 Rook attacks your a2 pawn! Refuse passive defense—invade the 7th rank (Rd2→d7!) to hit b7 and f7 at once.',
    'Black’s Rook got stuck guarding b7 (1... Rb8)! Activate your King toward the center (Kf3→e4) while Black is paralyzed.',
    'Black plays 2... Kf8. Keep marching your King forward into the center with Ke4→e5!',
    'Black attacks Rd7 (3... Ke8). Slide laterally to stay active on the 7th rank (Rd7→c7!)—keeping b7 tied down and Rb8 completely frozen!',
  ],
  initialPosition: {
    turn: 'white',
    pieces: [
      {color: 'white', type: 'king', sq: 'f3', hasMoved: true},
      {color: 'white', type: 'rook', sq: 'd2', hasMoved: true},
      {color: 'white', type: 'pawn', sq: 'a2', hasMoved: false},
      {color: 'white', type: 'pawn', sq: 'f2', hasMoved: false},
      {color: 'white', type: 'pawn', sq: 'g2', hasMoved: false},
      {color: 'white', type: 'pawn', sq: 'h2', hasMoved: false},
      {color: 'black', type: 'king', sq: 'g8', hasMoved: true},
      {color: 'black', type: 'rook', sq: 'a8', hasMoved: true},
      {color: 'black', type: 'pawn', sq: 'b7', hasMoved: false},
      {color: 'black', type: 'pawn', sq: 'f7', hasMoved: false},
      {color: 'black', type: 'pawn', sq: 'g7', hasMoved: false},
      {color: 'black', type: 'pawn', sq: 'h6', hasMoved: true},
    ],
  },
  initialMoves: [],
  isEndgameLesson: true,
  getPositionalCues: (ctx) => {
    if (ctx.stepIndex >= 1) {
      return [
        {
          kind: 'rankHighlight',
          rankNum: 7,
          label: '7TH RANK',
        },
        {
          kind: 'chainPath',
          pathSqs: ctx.stepIndex >= 4 ? ['c7', 'b7', 'b8'] : ['d7', 'b7', 'b8'],
          tone: 'lock',
          label: 'FROZEN',
        },
      ];
    }
    return [];
  },
  evaluateMove: (ctx, move) => {
    switch (ctx.stepIndex) {
      case 0:
        if (move.uci === 'd2d7') {
          return {
            accepted: true,
            praise:
              '1. Rd7! Active invasion on the 7th rank—attacking b7 and f7 at once while forcing Black’s Rook into passivity!',
            replyUci: 'a8b8',
            replyPraise:
              'Black had to retreat passively (1... Rb8) just to guard b7! Now activate your King with Kf3→e4.',
          };
        }
        if (
          move.uci === 'a2a3' ||
          move.uci === 'a2a4' ||
          move.uci === 'd2d1' ||
          move.uci === 'd2b2' ||
          move.uci === 'd2a2'
        ) {
          return {
            accepted: false,
            coachTip:
              'Don’t shrink back to defend a2 passively! Swing up to the 7th rank with Rd7 to force Black’s Rook into a passive box.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Don’t shrink back to defend a2 passively! Swing up to the 7th rank with Rd2→d7 to attack b7 and f7!',
        };

      case 1:
        if (move.uci === 'f3e4') {
          return {
            accepted: true,
            praise:
              '2. Ke4! Your King marches into the game while Black’s Rook sits paralyzed behind b7!',
            replyUci: 'g8f8',
            replyPraise:
              'Black plays 2... Kf8. Keep advancing your active King into the center (Ke4→e5)!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'While Black’s Rook is paralyzed on b8, activate your King toward the center: step Kf3→e4!',
        };

      case 2:
        if (move.uci === 'e4e5') {
          return {
            accepted: true,
            praise:
              '3. Ke5! Dominating the center—your active King + 7th-rank Rook completely outplay Black!',
            replyUci: 'f8e8',
            replyPraise:
              'Black attacks Rd7 (3... Ke8)! Stay active on the 7th rank by sliding Rd7→c7!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Keep marching forward into the center while Black is tied down: step Ke4→e5!',
        };

      default:
        if (move.uci === 'd7c7') {
          return {
            accepted: true,
            isComplete: true,
            praise:
              '4. Rc7! Staying active on the 7th rank—attacking b7 and keeping Rb8 completely frozen! An active Rook always dominates.',
          };
        }
        if (move.pieceType === 'rook' && move.toRow !== 1) {
          return {
            accepted: false,
            coachTip:
              'Never give up the 7th rank voluntarily! Slide Rd7→c7 to keep attacking b7 and freeze Rb8.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Stay active on the 7th rank and keep b7 tied down: slide Rd7→c7!',
        };
    }
  },
  getHint: (ctx, legalMoves) => {
    const hints: Array<{uci: string; msg: string}> = [
      {
        uci: 'd2d7',
        msg: 'Hint: Invade the 7th rank actively with 1. Rd7! (Rd2→d7)!',
      },
      {
        uci: 'f3e4',
        msg: 'Hint: Activate your King with 2. Ke4 (Kf3→e4)!',
      },
      {
        uci: 'e4e5',
        msg: 'Hint: March centrally with 3. Ke5 (Ke4→e5)!',
      },
      {
        uci: 'd7c7',
        msg: 'Hint: Stay active on rank 7 with 4. Rc7! (Rd7→c7) to keep Rb8 frozen!',
      },
    ];
    const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
    return pickHintFromPriority(legalMoves, [h.uci], h.msg);
  },
};

// 10-20 (moved from AE-1) · Cutting Off the King (White · 5 moves)
// Starting Position: White Kc5, Ra3, d5; Black Kg6, Rh8
// 1. Rf3 Rc8+ 2. Kd6 Rd8+ 3. Ke6 Re8+ 4. Kd7 Re5 5. d6
OPENING_LESSONS['AE-1'] = {
  id: 'AE-1',
  code: '10-20',
  title: 'Cutting Off the King',
  category: 'Rook Endgame',
  playerSide: 'white',
  motto:
    'Draw a vertical Rook "fence" one file away from the enemy King so it stays stranded while your King escorts the passed pawn forward!',
  coreIdea:
    'Cut Black’s King off on the g-file with 1. Rf3!, then march forward shielding your passed d5 pawn.',
  objective:
    'Build the f-file fence (1. Rf3!), march Kd6 → Ke6 → Kd7 to chase Re8 away, and push your passed pawn cleanly (5. d6).',
  totalSteps: 5,
  checklist: [
    'Build the f-file fence (1. Rf3!)',
    'Escape forward guarding d5 (2. Kd6)',
    'Advance past checks (3. Ke6)',
    'Attack the Rook (4. Kd7)',
    'Push the passed pawn (5. d6)',
  ],
  stepPrompts: [
    'Black’s King sits on g6—one file away from running in to stop your d-pawn! Build a vertical Rook fence along the f-file (Ra3→f3).',
    'Black checks with 1... Rc8+! Escape forward toward your passed pawn while keeping d5 defended (Kc5→d6).',
    'Black keeps checking (2... Rd8+). Step straight forward to Ke6—staying protected behind your f-file Rook fence and guarding d5!',
    'Black checks down the e-file (3... Re8+). Attack Black’s Rook directly and clear the d-file path with Ke6→d7!',
    'Black retreats to attack d5 (4... Re5). Push d5→d6—protected by Kd7 while Black’s King stays stranded behind the f-file fence!',
  ],
  initialPosition: {
    turn: 'white',
    pieces: [
      {color: 'white', type: 'king', sq: 'c5', hasMoved: true},
      {color: 'white', type: 'rook', sq: 'a3', hasMoved: true},
      {color: 'white', type: 'pawn', sq: 'd5', hasMoved: true},
      {color: 'black', type: 'king', sq: 'g6', hasMoved: true},
      {color: 'black', type: 'rook', sq: 'h8', hasMoved: true},
    ],
  },
  initialMoves: [],
  isEndgameLesson: true,
  getPositionalCues: (ctx) => {
    if (ctx.stepIndex >= 1) {
      return [
        {
          kind: 'openFile',
          fileCol: 5, // f-file fence (f1 -> f8)
          fromRank: 1,
          toRank: 8,
          label: 'f-FILE FENCE',
        },
      ];
    }
    return [];
  },
  evaluateMove: (ctx, move) => {
    switch (ctx.stepIndex) {
      case 0:
        if (move.uci === 'a3f3') {
          return {
            accepted: true,
            praise:
              '1. Rf3! Vertical fence built along the f-file—Black’s King on g6 is completely stranded on the kingside!',
            replyUci: 'h8c8',
            replyPraise:
              'Black tries 1... Rc8+! Escape forward while keeping d5 defended (Kc5→d6).',
          };
        }
        if (move.uci === 'd5d6') {
          return {
            accepted: false,
            coachTip:
              "If you push d6 right away, Black's King runs in with ...Kf6! Cut the King off first with Rf3!",
          };
        }
        if (move.uci === 'a3e3') {
          return {
            accepted: false,
            coachTip:
              'Almost! Re3 cuts Black off on the e-file, but Rf3 locks the King even further away on the g-file!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Draw a vertical Rook fence one file away from Kg6 first: slide Ra3→f3!',
        };

      case 1:
        if (move.uci === 'c5d6') {
          return {
            accepted: true,
            praise:
              '2. Kd6! Escaping check forward while keeping your d5 pawn protected!',
            replyUci: 'c8d8',
            replyPraise:
              'Black checks again with 2... Rd8+! Keep stepping forward toward e6 (Kd6→e6).',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Escape check forward and keep defending d5: step Kc5→d6!',
        };

      case 2:
        if (move.uci === 'd6e6') {
          return {
            accepted: true,
            praise:
              '3. Ke6! Stepping straight forward, keeping d5 defended, and shielded by your f3 fence!',
            replyUci: 'd8e8',
            replyPraise:
              'Black checks along the e-file (3... Re8+). Attack Black’s Rook directly with Ke6→d7!',
          };
        }
        if (move.uci === 'd6c6' || move.uci === 'd6c5') {
          return {
            accepted: false,
            coachTip:
              'Keep pushing forward toward e6—Kc6 drops your d5 pawn!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Keep advancing while keeping d5 defended: play Kd6→e6!',
        };

      case 3:
        if (move.uci === 'e6d7') {
          return {
            accepted: true,
            praise:
              '4. Kd7! Attacking Black’s e8 Rook and clearing the promotion path!',
            replyUci: 'e8e5',
            replyPraise:
              'Black retreats to attack d5 (4... Re5). Push d5→d6—protected cleanly by Kd7!',
          };
        }
        if (move.uci === 'e6d6') {
          return {
            accepted: false,
            coachTip:
              "Attack Black's Rook and advance with Kd7 instead of stepping back!",
          };
        }
        return {
          accepted: false,
          coachTip:
            'Attack Black’s Rook on e8 and keep advancing: step Ke6→d7!',
        };

      default:
        if (move.uci === 'd5d6') {
          return {
            accepted: true,
            isComplete: true,
            praise:
              '5. d6! Protected by Kd7 while Black’s King stays stranded behind your f-file fence—textbook Cutoff!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Push your passed pawn forward to d6 (d5→d6)—your King on d7 protects it cleanly!',
        };
    }
  },
  getHint: (ctx, legalMoves) => {
    const hints: Array<{uci: string; msg: string}> = [
      {
        uci: 'a3f3',
        msg: 'Hint: Play 1. Rf3! (Ra3→f3) to build a vertical fence one file away from Kg6!',
      },
      {
        uci: 'c5d6',
        msg: 'Hint: Play 2. Kd6 (Kc5→d6) to escape check forward while defending d5!',
      },
      {
        uci: 'd6e6',
        msg: 'Hint: Play 3. Ke6 (Kd6→e6) to stay shielded by Rf3 and defend d5!',
      },
      {
        uci: 'e6d7',
        msg: 'Hint: Play 4. Kd7 (Ke6→d7) to attack Re8 and clear the d-pawn path!',
      },
      {
        uci: 'd5d6',
        msg: 'Hint: Play 5. d6 (d5→d6) protected by Kd7 while Kg6 remains cut off!',
      },
    ];
    const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
    return pickHintFromPriority(legalMoves, [h.uci], h.msg);
  },
};

// AE-1 (Lucena Position "Building the Bridge") (White · 7 moves)
// FEN: 2K5/2P1k3/8/8/8/8/3R4/1r6 w - - 0 1
// Starting Position: White Kc8, Rd2, c7; Black Ke7, Rb1
// 1. Re2+ Kf7 2. Re4 Rb2 3. Kd7 Rd2+ 4. Kc6 Rc2+ 5. Kd6 Rd2+ 6. Kc5 Rc2+ 7. Rc4
OPENING_LESSONS['AE-2'] = {
  id: 'AE-2',
  code: 'AE-1',
  title: 'Lucena Position ("Building the Bridge")',
  category: 'Rook Endgame',
  playerSide: 'white',
  motto:
    'Free your trapped King from c8, lift your Rook to the 4th rank, zig-zag safely past checks, and slide Rc4 to build a shield so c7 promotes!',
  coreIdea:
    'Free the trapped White King and build a 4th-rank rook "bridge" to block checks so the c7 pawn can promote.',
  objective:
    'Free your c8 King and build the Lucena bridge: 1. Re2+ 2. Re4 3. Kd7 4. Kc6 5. Kd6 6. Kc5 7. Rc4!',
  totalSteps: 7,
  checklist: [
    'Push King back (1. Re2+)',
    'Lift to 4th rank (2. Re4)',
    'Free your King (3. Kd7)',
    'Protect c7 pawn (4. Kc6)',
    'Avoid d5 trap (5. Kd6)',
    'Reach the bridge (6. Kc5)',
    'Complete bridge! (7. Rc4)',
  ],
  stepPrompts: [
    'Step 1: Push the enemy King back. Checking on the e-file forces Black’s King further away from your pawn.',
    'Step 2: Build the bridge! Lift your Rook to the 4th rank so it can shield your King from checks later.',
    'Step 3: Free your King. Step out from in front of the pawn so it can promote.',
    'Zig-zag down the board while staying close to protect your c7 pawn.',
    'Careful—step to d6, not d5! Moving to d5 would let Black capture your c7 pawn.',
    'One more step toward your 4th-rank bridge.',
    'Bridge complete! Slide your Rook to c4 to block the final check so promoting on c8 is unstoppable.',
  ],
  initialPosition: {
    turn: 'white',
    pieces: [
      {color: 'white', type: 'king', sq: 'c8', hasMoved: true},
      {color: 'white', type: 'pawn', sq: 'c7', hasMoved: true},
      {color: 'white', type: 'rook', sq: 'd2', hasMoved: true},
      {color: 'black', type: 'king', sq: 'e7', hasMoved: true},
      {color: 'black', type: 'rook', sq: 'b1', hasMoved: true},
    ],
  },
  initialMoves: [],
  isEndgameLesson: true,
  getPositionalCues: (ctx) => {
    const cues: PositionalCue[] = [];
    const bKingOnE7 = ctx.board.pieces.some(
      (p) => p.color === 'black' && p.type === 'king' && p.row === 1 && p.col === 4,
    );
    if (ctx.stepIndex >= 1 && ctx.stepIndex <= 5 && !bKingOnE7) {
      cues.push({
        kind: 'openFile',
        fileCol: 4, // e-file cutoff keeping Kf7 separated from the c7 pawn
        fromRank: 1,
        toRank: 8,
        label: 'e-FILE CUTOFF',
      });
    }
    if (ctx.stepIndex >= 2 && ctx.stepIndex <= 6) {
      cues.push({
        kind: 'rankHighlight',
        rankNum: 4, // 4th-rank bridge band (a4 -> h4)
        label: '4TH-RANK BRIDGE',
      });
    }
    if (ctx.stepIndex >= 6) {
      cues.push({
        kind: 'openFile',
        fileCol: 2, // c7-c8 promotion path
        fromRank: 7,
        toRank: 8,
        label: 'c7→c8',
      });
    }
    return cues;
  },
  getTacticalCues: (ctx) => {
    const wRookOnE2 = ctx.board.pieces.some(
      (p) => p.color === 'white' && p.type === 'rook' && p.row === 6 && p.col === 4,
    );
    const bKingOnE7 = ctx.board.pieces.some(
      (p) => p.color === 'black' && p.type === 'king' && p.row === 1 && p.col === 4,
    );
    if (ctx.stepIndex === 1 && wRookOnE2 && bKingOnE7) {
      return [
        {
          kind: 'discovery',
          fromSq: 'e2',
          toSq: 'e7',
          highlightSqs: ['e7'],
          label: 'CHECK!',
        },
      ];
    }
    if (ctx.stepIndex === 6) {
      return [
        {
          kind: 'shield',
          fromSq: 'c2',
          throughSq: 'c4',
          toSq: 'c5',
          highlightSqs: ['c4'],
          label: 'SHIELD c4',
        },
      ];
    }
    if (ctx.stepIndex >= 7) {
      return [
        {
          kind: 'shield',
          fromSq: 'c2',
          throughSq: 'c4',
          toSq: 'c5',
          highlightSqs: ['c4'],
        },
      ];
    }
    return [];
  },
  evaluateMove: (ctx, move) => {
    switch (ctx.stepIndex) {
      case 0:
        if (move.uci === 'd2e2') {
          return {
            accepted: true,
            praise:
              '1. Re2+! Checking on the e-file pushes Black’s King further away from your c7 pawn!',
            replyUci: 'e7f7',
            replyPraise:
              'Black retreated to f7. Step 2: Lift your Rook to the 4th rank (Re2→e4) to build the bridge!',
          };
        }
        if (move.uci === 'd2d4') {
          return {
            accepted: false,
            coachTip:
              'Push Black’s King back first with Re2+! Checking on the e-file forces the King away from your c7 pawn.',
          };
        }
        if (move.pieceType === 'king') {
          return {
            accepted: false,
            coachTip:
              'Keep your King on c8 for a moment—first push Black’s King back with Re2+ (d2→e2+)!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Step 1: Push the enemy King back first! Check along the e-file with Rd2→e2+.',
        };

      case 1:
        if (move.uci === 'e2e4') {
          return {
            accepted: true,
            praise:
              '2. Re4! Bridge lifted to the 4th rank—ready to shield your King from checks later!',
            replyUci: 'b1b2',
            replyPraise:
              'Black prepares checks from the 2nd rank (2... Rb2). Step 3: Free your King with Kc8→d7!',
          };
        }
        if (move.pieceType === 'king') {
          return {
            accepted: false,
            coachTip:
              'First lift your Rook to the 4th rank (Re4) so it can shield your King from checks later!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Step 2: Build the bridge! Lift your Rook to the 4th rank with Re2→e4.',
        };

      case 2:
        if (move.uci === 'c8d7') {
          return {
            accepted: true,
            praise:
              '3. Kd7! Freeing your King from c8 so your c7 pawn can promote later!',
            replyUci: 'b2d2',
            replyPraise:
              'Black checks with 3... Rd2+! Zig-zag down while staying close to protect c7: play Kd7→c6.',
          };
        }
        if (move.uci === 'c8b7' || move.uci === 'c8b8') {
          return {
            accepted: false,
            coachTip:
              'Stay closer to your 4th-rank Rook bridge! Free your King with Kd7 (c8→d7).',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Step 3: Free your King! Step out from in front of your c7 pawn with Kc8→d7.',
        };

      case 3:
        if (move.uci === 'd7c6') {
          return {
            accepted: true,
            praise:
              '4. Kc6! Zig-zagging down the board while keeping your c7 pawn protected!',
            replyUci: 'd2c2',
            replyPraise:
              'Black checks with 4... Rc2+! Careful—step to d6 (Kc6→d6), not d5!',
          };
        }
        if (
          move.uci === 'd7e6' ||
          move.uci === 'd7e7' ||
          move.uci === 'd7e8'
        ) {
          return {
            accepted: false,
            coachTip:
              'Stay close to protect your c7 pawn! Zig-zag down with Kd7→c6.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Zig-zag down the board while keeping your c7 pawn protected: play Kd7→c6.',
        };

      case 4:
        if (move.uci === 'c6d6') {
          return {
            accepted: true,
            praise:
              '5. Kd6! Smart—keeping your c7 pawn protected while heading toward your 4th-rank bridge!',
            replyUci: 'c2d2',
            replyPraise:
              'Black checks with 5... Rd2+! One more step toward your bridge: play Kd6→c5.',
          };
        }
        if (move.uci === 'c6d5') {
          return {
            accepted: false,
            coachTip:
              'Moving to d5 leaves your c7 pawn undefended—Black would play ...Rxc7! Step to d6 instead.',
          };
        }
        if (
          move.uci === 'c6b6' ||
          move.uci === 'c6b5' ||
          move.uci === 'c6b7'
        ) {
          return {
            accepted: false,
            coachTip:
              'Head toward your 4th-rank Rook bridge on e4 while protecting c7! Step to d6 (Kc6→d6).',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Careful—step to d6 (Kc6→d6), not d5, so your c7 pawn stays protected!',
        };

      case 5:
        if (move.uci === 'd6c5') {
          return {
            accepted: true,
            praise:
              '6. Kc5! Right beside your 4th-rank bridge—one move left to shield the checks!',
            replyUci: 'd2c2',
            replyPraise:
              'Black checks with 6... Rc2+! Build the Bridge—slide Re4→c4 to block the final check!',
          };
        }
        if (move.uci === 'd6c7') {
          return {
            accepted: false,
            coachTip:
              'Don’t step back in front of your own pawn—advance toward the bridge with Kd6→c5!',
          };
        }
        if (
          move.uci === 'd6e6' ||
          move.uci === 'd6e5' ||
          move.uci === 'd6e7'
        ) {
          return {
            accepted: false,
            coachTip:
              'Stay near the c-file bridge! Take one more step forward with Kd6→c5.',
          };
        }
        return {
          accepted: false,
          coachTip:
            'One more step toward your 4th-rank bridge: play Kd6→c5.',
        };

      default:
        if (move.uci === 'e4c4') {
          return {
            accepted: true,
            isComplete: true,
            praise:
              '7. Rc4! Bridge complete! Your Rook blocks the final check, and promoting on c8 is now unstoppable.',
          };
        }
        if (move.pieceType === 'king') {
          return {
            accepted: false,
            coachTip:
              'Stop running with your King—block the final check with your 4th-rank Rook: Re4→c4!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Complete the bridge now! Slide your 4th-rank Rook to c4 (Re4→c4) to block Black’s check.',
        };
    }
  },
  getHint: (ctx, legalMoves) => {
    const hints: Array<{uci: string; msg: string}> = [
      {
        uci: 'd2e2',
        msg: 'Hint: Play 1. Re2+ (Rd2→e2+) to push Black’s King further from your c7 pawn!',
      },
      {
        uci: 'e2e4',
        msg: 'Hint: Play 2. Re4 (Re2→e4) to lift your Rook to the 4th rank and build the bridge!',
      },
      {
        uci: 'c8d7',
        msg: 'Hint: Play 3. Kd7 (Kc8→d7) to free your King from in front of the pawn!',
      },
      {
        uci: 'd7c6',
        msg: 'Hint: Play 4. Kc6 (Kd7→c6) to zig-zag down while protecting c7!',
      },
      {
        uci: 'c6d6',
        msg: 'Hint: Play 5. Kd6 (Kc6→d6)—not d5! Keep your c7 pawn protected.',
      },
      {
        uci: 'd6c5',
        msg: 'Hint: Play 6. Kc5 (Kd6→c5)—one more step toward your 4th-rank bridge!',
      },
      {
        uci: 'e4c4',
        msg: 'Hint: Play 7. Rc4 (Re4→c4) to complete the bridge and block Black’s final check!',
      },
    ];
    const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
    return pickHintFromPriority(legalMoves, [h.uci], h.msg);
  },
};

// AE-2 (Philidor Position: The 3rd-Rank Draw) (Black · Flipped Board · 5 moves)
// Starting Position: White Kd4, Rb2, e4; Black Ke7, Ra7
// (White King placed on d4 so 2. e5 and 3. Kd5 are both 100% chess-legal!)
// 1... Ra6 2. e5 Ra1 3. Kd5 Rd1+ 4. Ke4 Re1+ 5. Kf5 Rf1+ (½–½ Draw!)
OPENING_LESSONS['AE-3'] = {
  id: 'AE-3',
  code: 'AE-2',
  title: 'Philidor Position (The 3rd-Rank Draw)',
  category: 'Rook Endgame',
  playerSide: 'black',
  motto:
    'Hold Black’s 3rd rank (rank 6) to wall out White’s King. The instant the pawn advances, swing all the way behind it and rain endless checks!',
  coreIdea:
    'Black’s classic defensive draw: block the King on rank 6, then switch to back-rank checks the instant the pawn advances.',
  objective:
    'Hold rank 6 (1... Ra6!), swing behind the pawn (2... Ra1!), and rain checks (Rd1+ → Re1+ → Rf1+) for a ½–½ Draw!',
  totalSteps: 5,
  checklist: [
    'Hold Black’s 3rd rank (1... Ra6!)',
    'Swing behind on 2. e5 (2... Ra1!)',
    'Check from behind (3... Rd1+!)',
    'Stay active behind pawn (4... Re1+!)',
    'Endless checks → ½–½ (5... Rf1+!)',
  ],
  stepPrompts: [
    'You are playing Black (board flipped)! Park your Rook on Black’s 3rd rank (rank 6) with Ra7→a6 to wall out White’s King.',
    'The pawn just pushed to e5! Swing your Rook all the way behind it to the 1st rank (Ra6→a1) right now!',
    'White tries to invade around the side (3. Kd5). Check White’s King straight from behind along the d-file (Ra1→d1+)!',
    'White dodged to e4! Stay active behind the pawn (e5 is above Ke4 so the file is open) and check with Rd1→e1+!',
    'White still tries to dodge (5. Kf5). Keep checking from the back rank with Re1→f1+ to lock in a ½–½ Draw!',
  ],
  initialPosition: {
    turn: 'black',
    pieces: [
      {color: 'white', type: 'king', sq: 'd4', hasMoved: true},
      {color: 'white', type: 'rook', sq: 'b2', hasMoved: true},
      {color: 'white', type: 'pawn', sq: 'e4', hasMoved: true},
      {color: 'black', type: 'king', sq: 'e7', hasMoved: true},
      {color: 'black', type: 'rook', sq: 'a7', hasMoved: true},
    ],
  },
  initialMoves: [],
  isEndgameLesson: true,
  winByDraw: true,
  drawBadgeText: '½–½ Draw — Philidor Defense!',
  getPositionalCues: (ctx) => {
    if (ctx.stepIndex === 0) {
      return [
        {
          kind: 'rankHighlight',
          rankNum: 6, // Black's 3rd rank / rank 6 defensive barrier (a6 -> h6)
          label: 'RANK 6 BARRIER',
        },
      ];
    }
    return [];
  },
  getTacticalCues: (ctx) => {
    if (ctx.stepIndex === 2) {
      return [
        {
          kind: 'discovery',
          fromSq: 'd1',
          toSq: 'd5',
          highlightSqs: ['d5'],
          label: 'CHECK!',
        },
      ];
    }
    if (ctx.stepIndex === 3) {
      return [
        {
          kind: 'discovery',
          fromSq: 'e1',
          toSq: 'e4',
          highlightSqs: ['e4'],
          label: 'CHECK!',
        },
      ];
    }
    if (ctx.stepIndex === 4) {
      return [
        {
          kind: 'discovery',
          fromSq: 'f1',
          toSq: 'f5',
          highlightSqs: ['f5'],
          label: 'CHECK!',
        },
      ];
    }
    return [];
  },
  evaluateMove: (ctx, move) => {
    switch (ctx.stepIndex) {
      case 0:
        if (move.uci === 'a7a6') {
          return {
            accepted: true,
            praise:
              '1... Ra6! Holding Black’s 3rd rank (rank 6) to wall out White’s King!',
            replyUci: 'e4e5',
            replyPraise:
              'White pushes 2. e5! The exact second the pawn advances, swing all the way behind it (Ra6→a1)!',
          };
        }
        if (move.uci === 'a7a1') {
          return {
            accepted: false,
            coachTip:
              "Don't rush to the back rank while the pawn is still on e4—hold the 6th rank first with Ra6!",
          };
        }
        return {
          accepted: false,
          coachTip:
            'Hold Black’s 3rd rank (rank 6) first to wall out White’s King: play Ra7→a6!',
        };

      case 1:
        if (move.uci === 'a6a1') {
          return {
            accepted: true,
            praise:
              '2... Ra1! The exact right moment—swinging all the way behind the advanced e5 pawn!',
            replyUci: 'd4d5',
            replyPraise:
              'White tries to invade (3. Kd5). Check straight from behind along the d-file (Ra1→d1+)!',
          };
        }
        if (move.pieceType === 'rook' && move.toRow === 2) {
          return {
            accepted: false,
            coachTip:
              'The pawn advanced! Swing all the way to the 1st rank (Ra1) to rain checks from behind!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Now that White pushed e5, swing straight to the 1st rank (Ra6→a1) to prepare endless checks!',
        };

      case 2:
        if (move.uci === 'a1d1') {
          return {
            accepted: true,
            praise:
              '3... Rd1+! Checking White’s King straight from behind along the d-file!',
            replyUci: 'd5e4',
            replyPraise:
              'White dodged to e4! Stay active behind the pawn (e5 is above Ke4) and check with Rd1→e1+!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Check White’s King straight from behind along the d-file: play Ra1→d1+!',
        };

      case 3:
        if (move.uci === 'd1e1') {
          return {
            accepted: true,
            praise:
              '4... Re1+! Relentless active checking from behind—e5 blocks White’s King from ever hiding on rank 5!',
            replyUci: 'e4f5',
            replyPraise:
              'White tries 5. Kf5. Keep checking along the 1st rank with Re1→f1+ to lock in the draw!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Keep checking from the back rank! Slide Rd1→e1+ along the open e-file behind White’s King.',
        };

      default:
        if (move.uci === 'e1f1') {
          return {
            accepted: true,
            isComplete: true,
            praise:
              '5... Rf1+! ½–½ Draw — Philidor Defense! White can never escape the back-rank checks or shelter in front of the pawn!',
          };
        }
        return {
          accepted: false,
          coachTip:
            'Rain one more back-rank check to seal the Philidor draw: slide Re1→f1+!',
        };
    }
  },
  getHint: (ctx, legalMoves) => {
    const hints: Array<{uci: string; msg: string}> = [
      {
        uci: 'a7a6',
        msg: 'Hint: Play 1... Ra6! (Ra7→a6) to hold Black’s 3rd rank (rank 6)!',
      },
      {
        uci: 'a6a1',
        msg: 'Hint: Play 2... Ra1! (Ra6→a1) right after 2. e5 to swing behind the pawn!',
      },
      {
        uci: 'a1d1',
        msg: 'Hint: Play 3... Rd1+! (Ra1→d1+) to check White’s King from behind!',
      },
      {
        uci: 'd1e1',
        msg: 'Hint: Play 4... Re1+! (Rd1→e1+) along the open e-file behind Ke4!',
      },
      {
        uci: 'e1f1',
        msg: 'Hint: Play 5... Rf1+! (Re1→f1+) for endless back-rank checks and a ½–½ draw!',
      },
    ];
    const h = hints[Math.min(ctx.stepIndex, hints.length - 1)];
    return pickHintFromPriority(legalMoves, [h.uci], h.msg);
  },
};

// ============================================================================
// CHAPTER 12 — CLUB READINESS (FINAL EXAM · 8 UNTAGGED MIXED POSITIONS)
// All prompts, coach tips, and hint messages remain strictly neutral during
// active play; category & explanation appear ONLY post-solve via `revealTag`.
// ============================================================================

function parseFenPosition(fen: string): {
  turn: ChessColor;
  pieces: CustomPiecePlacement[];
} {
  const parts = fen.trim().split(/\s+/);
  const placement = parts[0] ?? '';
  const turn: ChessColor = parts[1] === 'b' ? 'black' : 'white';
  const castling = parts[2] ?? '-';
  const pieces: CustomPiecePlacement[] = [];

  const charToPiece: Record<string, PieceType> = {
    k: 'king',
    q: 'queen',
    r: 'rook',
    b: 'bishop',
    n: 'knight',
    p: 'pawn',
  };

  const ranks = placement.split('/');
  for (let r = 0; r < 8 && r < ranks.length; r++) {
    let col = 0;
    for (const ch of ranks[r]) {
      if (ch >= '1' && ch <= '8') {
        col += parseInt(ch, 10);
      } else {
        const lower = ch.toLowerCase();
        const type = charToPiece[lower];
        if (type && col < 8) {
          const color: ChessColor = ch === lower ? 'black' : 'white';
          const sq = coordToSq(r, col);
          let hasMoved = true;
          if (type === 'king') {
            if (color === 'white' && sq === 'e1' && (castling.includes('K') || castling.includes('Q'))) {
              hasMoved = false;
            } else if (color === 'black' && sq === 'e8' && (castling.includes('k') || castling.includes('q'))) {
              hasMoved = false;
            }
          } else if (type === 'rook') {
            if (color === 'white' && sq === 'h1' && castling.includes('K')) hasMoved = false;
            else if (color === 'white' && sq === 'a1' && castling.includes('Q')) hasMoved = false;
            else if (color === 'black' && sq === 'h8' && castling.includes('k')) hasMoved = false;
            else if (color === 'black' && sq === 'a8' && castling.includes('q')) hasMoved = false;
          } else if (type === 'pawn') {
            if ((color === 'white' && r === 6) || (color === 'black' && r === 1)) {
              hasMoved = false;
            }
          }
          pieces.push({color, type, sq, hasMoved});
          col += 1;
        }
      }
    }
  }

  return {turn, pieces};
}

interface ExamStepAltDef {
  uci: string;
  branchId: string;
  replyUci?: string;
  completeAfterReply?: boolean;
  followUpSteps: ExamStepDef[];
}

interface ExamStepDef {
  uci: string;
  replyUci?: string;
  completeAfterReply?: boolean;
  alternatives?: ExamStepAltDef[];
}

interface ExamLessonDef {
  id: string;
  code: string;
  title: string;
  playerSide: ChessColor;
  fen: string;
  revealTag: string;
  winByDraw?: boolean;
  drawBadgeText?: string;
  steps: ExamStepDef[];
}

function resolveExamStep(
  steps: ExamStepDef[],
  ctx: OpeningStepContext,
): ExamStepDef | undefined {
  if (ctx.branchId) {
    for (let i = 0; i < steps.length; i++) {
      const alt = steps[i].alternatives?.find((a) => a.branchId === ctx.branchId);
      if (alt) {
        const offset = ctx.stepIndex - (i + 1);
        if (offset >= 0 && offset < alt.followUpSteps.length) {
          return alt.followUpSteps[offset];
        }
      }
    }
  }
  for (let i = 0; i < steps.length && i < ctx.playerHistoryUci.length; i++) {
    const playedUci = ctx.playerHistoryUci[i];
    const alt = steps[i].alternatives?.find((a) => a.uci === playedUci);
    if (alt) {
      const offset = ctx.stepIndex - (i + 1);
      if (offset >= 0 && offset < alt.followUpSteps.length) {
        return alt.followUpSteps[offset];
      }
    }
  }
  return steps[ctx.stepIndex];
}

function createClubReadinessExamLesson(def: ExamLessonDef): OpeningLessonSpec {
  const sideLabel = def.playerSide === 'black' ? 'Black' : 'White';
  const neutralPrompt = `${sideLabel} to move. Find the best continuation.`;
  return {
    id: def.id,
    code: def.code,
    title: def.title,
    category: 'Exam',
    playerSide: def.playerSide,
    motto: neutralPrompt,
    objective: neutralPrompt,
    totalSteps: def.steps.length,
    checklist: def.steps.map((_, idx) => `Move ${idx + 1}`),
    stepPrompts: def.steps.map(() => 'Find the best move.'),
    initialPosition: parseFenPosition(def.fen),
    initialMoves: [],
    isExamLesson: true,
    revealTag: def.revealTag,
    winByDraw: def.winByDraw,
    drawBadgeText: def.drawBadgeText,
    evaluateMove: (ctx, move) => {
      const step = resolveExamStep(def.steps, ctx);
      if (!step) {
        return {
          accepted: false,
          coachTip: 'Not the best continuation. Look closely and try again.',
        };
      }
      const matchedAlt = step.alternatives?.find((a) => a.uci === move.uci);
      if (move.uci === step.uci || matchedAlt) {
        const chosen = matchedAlt ?? step;
        const isLast = ctx.stepIndex >= def.steps.length - 1;
        if (isLast && chosen.completeAfterReply && chosen.replyUci) {
          return {
            accepted: true,
            praise: 'Good move!',
            replyUci: chosen.replyUci,
            replyPraise: 'Solved!',
            completeAfterReply: true,
            nextBranchId: matchedAlt?.branchId,
          };
        }
        return {
          accepted: true,
          praise: isLast ? 'Solved!' : 'Good move! Keep going.',
          replyUci: isLast ? undefined : chosen.replyUci,
          replyPraise: isLast ? undefined : 'Find the best move.',
          isComplete: isLast ? true : undefined,
          nextBranchId: matchedAlt?.branchId,
        };
      }
      return {
        accepted: false,
        coachTip:
          'Not the strongest continuation. Check the position carefully and try again.',
      };
    },
    getHint: (ctx, legalMoves) => {
      const step = resolveExamStep(def.steps, ctx);
      if (!step) return null;
      const priorityUcis = [
        step.uci,
        ...(step.alternatives?.map((a) => a.uci) ?? []),
      ];
      return pickHintFromPriority(
        legalMoves,
        priorityUcis,
        'Consider the highlighted move.',
      );
    },
  };
}

const CLUB_READINESS_EXAMS: ExamLessonDef[] = [
  {
    id: 'cr-1',
    code: '12-1',
    title: 'Exam 1 — White to Move',
    playerSide: 'white',
    fen: 'rnbqkbnr/pppp2pp/5p2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3',
    revealTag:
      'Opening Discipline (Ch. 7) — Punishing a weakening f-pawn push with a decisive center tactic.',
    steps: [
      {uci: 'f3e5', replyUci: 'f6e5'},
      {uci: 'd1h5', replyUci: 'g7g6'},
      {uci: 'h5e5'},
    ],
  },
  {
    id: 'cr-2',
    code: '12-2',
    title: 'Exam 2 — Black to Move',
    playerSide: 'black',
    fen: '4r1k1/ppp2ppp/8/8/5n2/2Q5/PPP2PPP/R5K1 b - - 0 1',
    revealTag: 'Core Tactics (Ch. 9) — Royal Knight Fork winning the Queen.',
    steps: [
      {uci: 'f4e2', replyUci: 'g1f1'},
      {uci: 'e2c3'},
    ],
  },
  {
    id: 'cr-3',
    code: '12-3',
    title: 'Exam 3 — White to Move',
    playerSide: 'white',
    fen: '5rk1/q4p1p/5Bp1/8/8/8/3Q1PPP/6K1 w - - 0 1',
    revealTag:
      'Checkmate Vision (Ch. 8) — Quiet infiltrating move setting up an unstoppable Queen + Bishop mate.',
    steps: [
      {uci: 'd2h6', replyUci: 'f8e8'},
      {uci: 'h6g7'},
    ],
  },
  {
    id: 'cr-4',
    code: '12-4',
    title: 'Exam 4 — Black to Move',
    playerSide: 'black',
    fen: '8/8/3k4/8/4K3/4P3/8/8 b - - 0 1',
    revealTag:
      'Endgame Defense (Ch. 10) — Holding the draw with Direct Opposition.',
    winByDraw: true,
    drawBadgeText: '½–½ Draw — Held!',
    steps: [
      {uci: 'd6e6', replyUci: 'e4d4'},
      {uci: 'e6d6'},
    ],
  },
  {
    id: 'cr-5',
    code: '12-5',
    title: 'Exam 5 — White to Move',
    playerSide: 'white',
    fen: '2b2rk1/6pp/8/8/6B1/7P/6P1/5RK1 w - - 0 1',
    revealTag:
      '2-Move Combination (Ch. 9) — Removing the Defender to win a full Bishop.',
    steps: [
      {uci: 'f1f8', replyUci: 'g8f8'},
      {uci: 'g4c8'},
    ],
  },
  {
    id: 'cr-6',
    code: '12-6',
    title: 'Exam 6 — Black to Move',
    playerSide: 'black',
    fen: '8/8/2k5/5K1P/p7/8/8/8 b - - 0 1',
    revealTag:
      'Endgame Technique (Ch. 10) — Pawn Race & Rule of the Square, promoting first to control the h8 diagonal.',
    steps: [
      {uci: 'a4a3', replyUci: 'h5h6'},
      {uci: 'a3a2', replyUci: 'h6h7'},
      {uci: 'a2a1'},
    ],
  },
  {
    id: 'cr-7',
    code: '12-7',
    title: 'Exam 7 — White to Move',
    playerSide: 'white',
    fen: '6k1/pp3pp1/4q2p/8/8/4Q3/PP3PPP/3R2K1 w - - 0 1',
    revealTag:
      "Middlegame Judgment (Ch. 11) — Simplifying when ahead by trading off your opponent's last active piece.",
    steps: [
      {uci: 'e3e6', replyUci: 'f7e6', completeAfterReply: true},
    ],
  },
  {
    id: 'cr-8',
    code: '12-8',
    title: 'Exam 8 — Black to Move (Final Boss)',
    playerSide: 'black',
    fen: '3rr1k1/5ppp/1q6/8/8/8/4QPPP/4R1K1 b - - 0 1',
    revealTag:
      'Graduation Boss (Ch. 8 + 11) — Deflecting the overloaded defender into a Back-Rank Checkmate.',
    steps: [
      {uci: 'e8e2', replyUci: 'e1e2'},
      {
        uci: 'd8d1',
        replyUci: 'e2e1',
        alternatives: [
          {
            uci: 'b6b1',
            branchId: 'qb1',
            replyUci: 'e2e1',
            followUpSteps: [{uci: 'b1e1'}],
          },
        ],
      },
      {uci: 'd1e1'},
    ],
  },
];

for (const examDef of CLUB_READINESS_EXAMS) {
  OPENING_LESSONS[examDef.id] = createClubReadinessExamLesson(examDef);
}

export function getOpeningLesson(lessonId: string): OpeningLessonSpec | null {
  return OPENING_LESSONS[lessonId] ?? null;
}
