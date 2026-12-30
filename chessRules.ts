/**
 * Self-contained, rule-accurate 8x8 Chess Rules Engine for full games.
 * Supports:
 * - Standard starting FEN (`rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1`)
 * - Full legal move generation (pawns w/ 1- & 2-square push, diagonal captures,
 *   en passant tracked & cleared after 1 ply, all 4 promotions Q/R/B/N; knights,
 *   bishops, rooks, queens, kings; castling O-O & O-O-O with exact castling
 *   rights tracking including rook captures on home squares)
 * - Accurate SAN formatting (piece letter, file/rank disambiguation, x, dest,
 *   =Q/=R/=B/=N, O-O, O-O-O, +, #)
 * - Complete game-over detection (checkmate, stalemate, insufficient material
 *   incl. K+B vs K+B same square color, threefold repetition, 50-move rule)
 * - Immutable state cloning & move application for Undo and AI search
 */

export type Color = 'white' | 'black';
export type ChessPieceType =
  | 'pawn'
  | 'knight'
  | 'bishop'
  | 'rook'
  | 'queen'
  | 'king';
export type PromoPiece = 'queen' | 'rook' | 'bishop' | 'knight';

export interface ChessCoord {
  row: number; // 0 = rank 8, 7 = rank 1
  col: number; // 0 = file a, 7 = file h
}

export interface BoardPiece {
  id: string;
  color: Color;
  type: ChessPieceType;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessMove {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  pieceType: ChessPieceType;
  color: Color;
  isCapture: boolean;
  capturedType?: ChessPieceType;
  isEnPassant?: boolean;
  epCapturedCoord?: ChessCoord;
  isCastle?: 'kingside' | 'queenside';
  rookFrom?: ChessCoord;
  rookTo?: ChessCoord;
  promotion?: PromoPiece;
  uci: string;
  san: string;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
}

export interface MoveHistoryRecord {
  move: ChessMove;
  color: Color;
  san: string;
  uci: string;
}

export type GameOverReason =
  | 'checkmate'
  | 'stalemate'
  | 'insufficient_material'
  | 'threefold_repetition'
  | 'fifty_move_rule'
  | 'agreement'
  | 'resignation'
  | 'timeout';

export interface GameOverInfo {
  reason: GameOverReason;
  /** 'white' | 'black' when someone wins; null on draw */
  winner: Color | null;
}

export interface ChessGameState {
  /** 8x8 matrix: row 0 = rank 8, col 0 = file a */
  board: Array<Array<BoardPiece | null>>;
  turn: Color;
  castling: CastlingRights;
  /** Target landing square behind a pawn that just double-stepped; cleared after 1 ply */
  enPassant: ChessCoord | null;
  /** Plies since last pawn move or capture (draw at >= 100) */
  halfMoveClock: number;
  fullMoveNumber: number;
  /** Count of each compact position key seen so far (for threefold repetition) */
  positionCounts: Record<string, number>;
  history: MoveHistoryRecord[];
  /** Captured piece types grouped by the side that LOST them */
  capturedByWhite: ChessPieceType[];
  capturedByBlack: ChessPieceType[];
}

export const STARTING_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const PIECE_VALUE_CP: Record<ChessPieceType, number> = {
  pawn: 100,
  knight: 320,
  bishop: 330,
  rook: 500,
  queen: 900,
  king: 20000,
};

const MATERIAL_SCORE_VALUE: Record<ChessPieceType, number> = {
  pawn: 1,
  knight: 3,
  bishop: 3,
  rook: 5,
  queen: 9,
  king: 0,
};

const PROMO_LIST: ReadonlyArray<PromoPiece> = [
  'queen',
  'rook',
  'bishop',
  'knight',
];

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

export function opposite(color: Color): Color {
  return color === 'white' ? 'black' : 'white';
}

export function inBounds(row: number, col: number): boolean {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

export function toSquareName(row: number, col: number): string {
  return `${String.fromCharCode(97 + col)}${8 - row}`;
}

export function fromSquareName(sq: string): ChessCoord {
  return {
    col: sq.charCodeAt(0) - 97,
    row: 8 - parseInt(sq[1], 10),
  };
}

function pieceToFenChar(p: BoardPiece): string {
  let ch = '';
  switch (p.type) {
    case 'pawn':
      ch = 'p';
      break;
    case 'knight':
      ch = 'n';
      break;
    case 'bishop':
      ch = 'b';
      break;
    case 'rook':
      ch = 'r';
      break;
    case 'queen':
      ch = 'q';
      break;
    case 'king':
      ch = 'k';
      break;
  }
  return p.color === 'white' ? ch.toUpperCase() : ch;
}

function fenCharToPiece(ch: string): {color: Color; type: ChessPieceType} | null {
  const lower = ch.toLowerCase();
  const color: Color = ch === lower ? 'black' : 'white';
  switch (lower) {
    case 'p':
      return {color, type: 'pawn'};
    case 'n':
      return {color, type: 'knight'};
    case 'b':
      return {color, type: 'bishop'};
    case 'r':
      return {color, type: 'rook'};
    case 'q':
      return {color, type: 'queen'};
    case 'k':
      return {color, type: 'king'};
    default:
      return null;
  }
}

export function pieceSanLetter(type: ChessPieceType): string {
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

function promoUciChar(type: PromoPiece): string {
  switch (type) {
    case 'queen':
      return 'q';
    case 'rook':
      return 'r';
    case 'bishop':
      return 'b';
    case 'knight':
      return 'n';
  }
}

/** Compact repetition key: board placement + active turn + castling rights + en passant square */
export function computePositionKey(state: {
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>;
  turn: Color;
  castling: CastlingRights;
  enPassant: ChessCoord | null;
}): string {
  const rows: string[] = [];
  for (let r = 0; r < 8; r++) {
    let empty = 0;
    let s = '';
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) {
        empty += 1;
      } else {
        if (empty > 0) {
          s += String(empty);
          empty = 0;
        }
        s += pieceToFenChar(p);
      }
    }
    if (empty > 0) s += String(empty);
    rows.push(s);
  }
  const cStr =
    (state.castling.wK ? 'K' : '') +
      (state.castling.wQ ? 'Q' : '') +
      (state.castling.bK ? 'k' : '') +
      (state.castling.bQ ? 'q' : '') || '-';
  const epStr = state.enPassant
    ? toSquareName(state.enPassant.row, state.enPassant.col)
    : '-';
  return `${rows.join('/')} ${state.turn === 'white' ? 'w' : 'b'} ${cStr} ${epStr}`;
}

export function createGameFromFen(fen: string = STARTING_FEN): ChessGameState {
  const parts = fen.trim().split(/\s+/);
  const placement = parts[0] ?? STARTING_FEN.split(' ')[0];
  const turn: Color = parts[1] === 'b' ? 'black' : 'white';
  const castlePart = parts[2] ?? '-';
  const epPart = parts[3] ?? '-';
  const halfMoveClock = Math.max(0, parseInt(parts[4] ?? '0', 10) || 0);
  const fullMoveNumber = Math.max(1, parseInt(parts[5] ?? '1', 10) || 1);

  const board: Array<Array<BoardPiece | null>> = Array.from({length: 8}, () =>
    Array.from({length: 8}, () => null),
  );
  const rankStrings = placement.split('/');
  let seq = 1;
  for (let r = 0; r < 8 && r < rankStrings.length; r++) {
    let c = 0;
    for (const ch of rankStrings[r]) {
      if (ch >= '1' && ch <= '8') {
        c += parseInt(ch, 10);
      } else {
        const parsed = fenCharToPiece(ch);
        if (parsed && c < 8) {
          board[r][c] = {
            id: `${parsed.color[0]}_${parsed.type}_${seq++}`,
            color: parsed.color,
            type: parsed.type,
          };
        }
        c += 1;
      }
    }
  }

  const castling: CastlingRights = {
    wK: castlePart.includes('K'),
    wQ: castlePart.includes('Q'),
    bK: castlePart.includes('k'),
    bQ: castlePart.includes('q'),
  };

  const enPassant: ChessCoord | null =
    epPart !== '-' && epPart.length === 2 ? fromSquareName(epPart) : null;

  const base = {
    board,
    turn,
    castling,
    enPassant,
    halfMoveClock,
    fullMoveNumber,
    history: [] as MoveHistoryRecord[],
    capturedByWhite: [] as ChessPieceType[],
    capturedByBlack: [] as ChessPieceType[],
  };
  const key = computePositionKey(base);
  return {
    ...base,
    positionCounts: {[key]: 1},
  };
}

export function createStandardGame(): ChessGameState {
  return createGameFromFen(STARTING_FEN);
}

export function cloneBoardMatrix(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
): Array<Array<BoardPiece | null>> {
  return board.map((row) => row.map((cell) => (cell ? {...cell} : null)));
}

export function cloneGameState(state: ChessGameState): ChessGameState {
  return {
    board: cloneBoardMatrix(state.board),
    turn: state.turn,
    castling: {...state.castling},
    enPassant: state.enPassant ? {...state.enPassant} : null,
    halfMoveClock: state.halfMoveClock,
    fullMoveNumber: state.fullMoveNumber,
    positionCounts: {...state.positionCounts},
    history: state.history.map((h) => ({...h, move: {...h.move}})),
    capturedByWhite: [...state.capturedByWhite],
    capturedByBlack: [...state.capturedByBlack],
  };
}

export function findKingCoord(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  color: Color,
): ChessCoord | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'king') {
        return {row: r, col: c};
      }
    }
  }
  return null;
}

export function isSquareAttacked(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  row: number,
  col: number,
  attacker: Color,
): boolean {
  // Pawn attacks
  const pawnSrcRow = attacker === 'white' ? row + 1 : row - 1;
  if (inBounds(pawnSrcRow, col - 1)) {
    const p = board[pawnSrcRow][col - 1];
    if (p && p.color === attacker && p.type === 'pawn') return true;
  }
  if (inBounds(pawnSrcRow, col + 1)) {
    const p = board[pawnSrcRow][col + 1];
    if (p && p.color === attacker && p.type === 'pawn') return true;
  }

  // Knight attacks
  for (const [dr, dc] of KNIGHT_DELTAS) {
    const r = row + dr;
    const c = col + dc;
    if (!inBounds(r, c)) continue;
    const p = board[r][c];
    if (p && p.color === attacker && p.type === 'knight') return true;
  }

  // King attacks
  for (const [dr, dc] of KING_DELTAS) {
    const r = row + dr;
    const c = col + dc;
    if (!inBounds(r, c)) continue;
    const p = board[r][c];
    if (p && p.color === attacker && p.type === 'king') return true;
  }

  // Rook / Queen orthogonal rays
  for (const [dr, dc] of ROOK_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.color === attacker && (p.type === 'rook' || p.type === 'queen')) {
          return true;
        }
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Bishop / Queen diagonal rays
  for (const [dr, dc] of BISHOP_DIRS) {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (
          p.color === attacker &&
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

export function isColorInCheck(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  color: Color,
): boolean {
  const k = findKingCoord(board, color);
  if (!k) return false;
  return isSquareAttacked(board, k.row, k.col, opposite(color));
}

interface PseudoMove {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  pieceType: ChessPieceType;
  color: Color;
  isCapture: boolean;
  capturedType?: ChessPieceType;
  isEnPassant?: boolean;
  epCapturedCoord?: ChessCoord;
  isCastle?: 'kingside' | 'queenside';
  rookFrom?: ChessCoord;
  rookTo?: ChessCoord;
  promotion?: PromoPiece;
}

function applyPseudoToBoard(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  m: PseudoMove,
): Array<Array<BoardPiece | null>> {
  const next = cloneBoardMatrix(board);
  const moving = next[m.fromRow][m.fromCol];
  if (!moving) return next;
  next[m.fromRow][m.fromCol] = null;
  if (m.isEnPassant && m.epCapturedCoord) {
    next[m.epCapturedCoord.row][m.epCapturedCoord.col] = null;
  }
  next[m.toRow][m.toCol] = m.promotion
    ? {...moving, type: m.promotion}
    : moving;
  if (m.isCastle && m.rookFrom && m.rookTo) {
    const rook = next[m.rookFrom.row][m.rookFrom.col];
    next[m.rookFrom.row][m.rookFrom.col] = null;
    next[m.rookTo.row][m.rookTo.col] = rook;
  }
  return next;
}

function generatePseudoMoves(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  side: Color,
  castling: CastlingRights,
  enPassant: ChessCoord | null,
): PseudoMove[] {
  const moves: PseudoMove[] = [];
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
        if (inBounds(r1, c) && !board[r1][c]) {
          if (r1 === promoRow) {
            for (const promo of PROMO_LIST) {
              moves.push({
                fromRow: r,
                fromCol: c,
                toRow: r1,
                toCol: c,
                pieceType: 'pawn',
                color: side,
                isCapture: false,
                promotion: promo,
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
            if (r === startRow && inBounds(r2, c) && !board[r2][c]) {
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

        for (const dc of [-1, 1]) {
          const cr = r + dir;
          const cc = c + dc;
          if (!inBounds(cr, cc)) continue;
          const target = board[cr][cc];
          if (target && target.color === enemy) {
            if (cr === promoRow) {
              for (const promo of PROMO_LIST) {
                moves.push({
                  fromRow: r,
                  fromCol: c,
                  toRow: cr,
                  toCol: cc,
                  pieceType: 'pawn',
                  color: side,
                  isCapture: true,
                  capturedType: target.type,
                  promotion: promo,
                });
              }
            } else {
              moves.push({
                fromRow: r,
                fromCol: c,
                toRow: cr,
                toCol: cc,
                pieceType: 'pawn',
                color: side,
                isCapture: true,
                capturedType: target.type,
              });
            }
          } else if (
            enPassant &&
            enPassant.row === cr &&
            enPassant.col === cc
          ) {
            const epVictim = board[r][cc];
            if (
              epVictim &&
              epVictim.color === enemy &&
              epVictim.type === 'pawn'
            ) {
              moves.push({
                fromRow: r,
                fromCol: c,
                toRow: cr,
                toCol: cc,
                pieceType: 'pawn',
                color: side,
                isCapture: true,
                capturedType: 'pawn',
                isEnPassant: true,
                epCapturedCoord: {row: r, col: cc},
              });
            }
          }
        }
      } else if (p.type === 'knight') {
        for (const [dr, dc] of KNIGHT_DELTAS) {
          const nr = r + dr;
          const nc = c + dc;
          if (!inBounds(nr, nc)) continue;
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
            capturedType: target?.type,
          });
        }
      } else if (p.type === 'king') {
        for (const [dr, dc] of KING_DELTAS) {
          const nr = r + dr;
          const nc = c + dc;
          if (!inBounds(nr, nc)) continue;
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
            capturedType: target?.type,
          });
        }

        // Castling (King must not be in check, path empty, rook intact, transit & target unattacked)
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
                rookFrom: {row: homeRow, col: 7},
                rookTo: {row: homeRow, col: 5},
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
                rookFrom: {row: homeRow, col: 0},
                rookTo: {row: homeRow, col: 3},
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
        for (const [dr, dc] of dirs) {
          let nr = r + dr;
          let nc = c + dc;
          while (inBounds(nr, nc)) {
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
                  capturedType: target.type,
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

function hasAnyLegalReply(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
  side: Color,
  castling: CastlingRights,
  enPassant: ChessCoord | null,
): boolean {
  const pseudo = generatePseudoMoves(board, side, castling, enPassant);
  for (const m of pseudo) {
    const next = applyPseudoToBoard(board, m);
    if (!isColorInCheck(next, side)) return true;
  }
  return false;
}

export function getLegalMovesForState(
  state: ChessGameState,
  side: Color = state.turn,
): ChessMove[] {
  const pseudo = generatePseudoMoves(
    state.board,
    side,
    state.castling,
    state.enPassant,
  );
  const legalRaw: Array<{raw: PseudoMove; nextBoard: Array<Array<BoardPiece | null>>}> = [];

  for (const m of pseudo) {
    const nextBoard = applyPseudoToBoard(state.board, m);
    if (!isColorInCheck(nextBoard, side)) {
      legalRaw.push({raw: m, nextBoard});
    }
  }

  const enemy = opposite(side);

  return legalRaw.map(({raw, nextBoard}) => {
    const baseUci = `${toSquareName(raw.fromRow, raw.fromCol)}${toSquareName(raw.toRow, raw.toCol)}`;
    const uci = raw.promotion ? `${baseUci}${promoUciChar(raw.promotion)}` : baseUci;

    let san: string;
    if (raw.isCastle === 'kingside') {
      san = 'O-O';
    } else if (raw.isCastle === 'queenside') {
      san = 'O-O-O';
    } else {
      const dest = toSquareName(raw.toRow, raw.toCol);
      if (raw.pieceType === 'pawn') {
        san = raw.isCapture
          ? `${String.fromCharCode(97 + raw.fromCol)}x${dest}`
          : dest;
      } else {
        const siblings = legalRaw.filter(
          (o) =>
            o.raw !== raw &&
            o.raw.pieceType === raw.pieceType &&
            o.raw.toRow === raw.toRow &&
            o.raw.toCol === raw.toCol &&
            !o.raw.promotion,
        );
        let disambig = '';
        if (siblings.length > 0) {
          const sameFile = siblings.some((o) => o.raw.fromCol === raw.fromCol);
          const sameRank = siblings.some((o) => o.raw.fromRow === raw.fromRow);
          if (!sameFile) {
            disambig = String.fromCharCode(97 + raw.fromCol);
          } else if (!sameRank) {
            disambig = String(8 - raw.fromRow);
          } else {
            disambig = toSquareName(raw.fromRow, raw.fromCol);
          }
        }
        san = `${pieceSanLetter(raw.pieceType)}${disambig}${raw.isCapture ? 'x' : ''}${dest}`;
      }
      if (raw.promotion) {
        san += `=${pieceSanLetter(raw.promotion)}`;
      }
    }

    const nextCastling = updateCastlingRights(state.castling, raw);
    const nextEp: ChessCoord | null =
      raw.pieceType === 'pawn' && Math.abs(raw.toRow - raw.fromRow) === 2
        ? {row: (raw.fromRow + raw.toRow) / 2, col: raw.fromCol}
        : null;
    const isCheck = isColorInCheck(nextBoard, enemy);
    const enemyCanMove = hasAnyLegalReply(nextBoard, enemy, nextCastling, nextEp);
    const isCheckmate = isCheck && !enemyCanMove;
    const isStalemate = !isCheck && !enemyCanMove;

    if (isCheckmate) {
      san += '#';
    } else if (isCheck) {
      san += '+';
    }

    return {
      ...raw,
      uci,
      san,
      isCheck,
      isCheckmate,
      isStalemate,
    };
  });
}

function updateCastlingRights(
  prev: CastlingRights,
  m: Pick<PseudoMove, 'fromRow' | 'fromCol' | 'toRow' | 'toCol' | 'pieceType' | 'color'>,
): CastlingRights {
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
  // Rook moves from home square
  if (m.fromRow === 7 && m.fromCol === 0) wQ = false;
  if (m.fromRow === 7 && m.fromCol === 7) wK = false;
  if (m.fromRow === 0 && m.fromCol === 0) bQ = false;
  if (m.fromRow === 0 && m.fromCol === 7) bK = false;
  // Rook captured on home square
  if (m.toRow === 7 && m.toCol === 0) wQ = false;
  if (m.toRow === 7 && m.toCol === 7) wK = false;
  if (m.toRow === 0 && m.toCol === 0) bQ = false;
  if (m.toRow === 0 && m.toCol === 7) bK = false;
  return {wK, wQ, bK, bQ};
}

/**
 * Applies a verified legal move immutably and returns the next ChessGameState.
 */
export function applyMove(
  state: ChessGameState,
  move: ChessMove,
): ChessGameState {
  const nextBoard = applyPseudoToBoard(state.board, move);
  const nextCastling = updateCastlingRights(state.castling, move);
  const nextEp: ChessCoord | null =
    move.pieceType === 'pawn' && Math.abs(move.toRow - move.fromRow) === 2
      ? {row: (move.fromRow + move.toRow) / 2, col: move.fromCol}
      : null;
  const resetClock = move.pieceType === 'pawn' || move.isCapture;
  const nextHalfMoveClock = resetClock ? 0 : state.halfMoveClock + 1;
  const nextFullMoveNumber =
    state.turn === 'black' ? state.fullMoveNumber + 1 : state.fullMoveNumber;
  const nextTurn = opposite(state.turn);

  const nextCapturedByWhite = [...state.capturedByWhite];
  const nextCapturedByBlack = [...state.capturedByBlack];
  if (move.isCapture && move.capturedType) {
    if (move.color === 'white') {
      nextCapturedByWhite.push(move.capturedType);
    } else {
      nextCapturedByBlack.push(move.capturedType);
    }
  }

  const key = computePositionKey({
    board: nextBoard,
    turn: nextTurn,
    castling: nextCastling,
    enPassant: nextEp,
  });
  const nextPositionCounts = {
    ...state.positionCounts,
    [key]: (state.positionCounts[key] ?? 0) + 1,
  };

  return {
    board: nextBoard,
    turn: nextTurn,
    castling: nextCastling,
    enPassant: nextEp,
    halfMoveClock: nextHalfMoveClock,
    fullMoveNumber: nextFullMoveNumber,
    positionCounts: nextPositionCounts,
    history: [
      ...state.history,
      {
        move,
        color: move.color,
        san: move.san,
        uci: move.uci,
      },
    ],
    capturedByWhite: nextCapturedByWhite,
    capturedByBlack: nextCapturedByBlack,
  };
}

/**
 * Checks insufficient material draw:
 * - K vs K
 * - K+B vs K
 * - K+N vs K
 * - K+B vs K+B when both bishops stand on squares of the same color
 */
export function isInsufficientMaterial(
  board: ReadonlyArray<ReadonlyArray<BoardPiece | null>>,
): boolean {
  const nonKings: Array<{piece: BoardPiece; row: number; col: number}> = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.type !== 'king') {
        nonKings.push({piece: p, row: r, col: c});
      }
    }
  }

  if (nonKings.length === 0) return true;
  if (nonKings.length === 1) {
    const t = nonKings[0].piece.type;
    return t === 'bishop' || t === 'knight';
  }
  if (nonKings.length === 2) {
    const [a, b] = nonKings;
    if (
      a.piece.type === 'bishop' &&
      b.piece.type === 'bishop' &&
      a.piece.color !== b.piece.color
    ) {
      const colorA = (a.row + a.col) % 2;
      const colorB = (b.row + b.col) % 2;
      return colorA === colorB;
    }
  }
  return false;
}

/**
 * Checks whether `color` alone possesses sufficient mating material:
 * any pawn, queen, or rook; >= 2 knights; bishop + knight; or >= 2 bishops.
 */
export function hasSufficientMatingMaterial(
  state: ChessGameState,
  color: Color,
): boolean {
  let bishops = 0;
  let knights = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p || p.color !== color) continue;
      if (p.type === 'pawn' || p.type === 'queen' || p.type === 'rook') {
        return true;
      }
      if (p.type === 'bishop') bishops += 1;
      else if (p.type === 'knight') knights += 1;
    }
  }
  return knights >= 2 || bishops >= 2 || (bishops >= 1 && knights >= 1);
}

/**
 * Evaluates all chess game-over conditions for `state`.
 * Returns null if the game is still active.
 */
export function detectGameOver(
  state: ChessGameState,
  precomputedLegalMoves?: ChessMove[],
): GameOverInfo | null {
  const legal = precomputedLegalMoves ?? getLegalMovesForState(state, state.turn);
  if (legal.length === 0) {
    if (isColorInCheck(state.board, state.turn)) {
      return {
        reason: 'checkmate',
        winner: opposite(state.turn),
      };
    }
    return {
      reason: 'stalemate',
      winner: null,
    };
  }

  if (isInsufficientMaterial(state.board)) {
    return {
      reason: 'insufficient_material',
      winner: null,
    };
  }

  const key = computePositionKey(state);
  if ((state.positionCounts[key] ?? 0) >= 3) {
    return {
      reason: 'threefold_repetition',
      winner: null,
    };
  }

  if (state.halfMoveClock >= 100) {
    return {
      reason: 'fifty_move_rule',
      winner: null,
    };
  }

  return null;
}

const PIECE_SORT_ORDER: Record<ChessPieceType, number> = {
  queen: 5,
  rook: 4,
  bishop: 3,
  knight: 2,
  pawn: 1,
  king: 0,
};

export interface MaterialBalance {
  whitePoints: number;
  blackPoints: number;
  /** Positive means White leads, negative means Black leads */
  advantage: number;
  /** Pieces captured by White (sorted Q,R,B,N,P) */
  capturedByWhite: ChessPieceType[];
  /** Pieces captured by Black (sorted Q,R,B,N,P) */
  capturedByBlack: ChessPieceType[];
}

export function computeMaterialBalance(state: ChessGameState): MaterialBalance {
  let whitePoints = 0;
  let blackPoints = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      if (p.color === 'white') whitePoints += MATERIAL_SCORE_VALUE[p.type];
      else blackPoints += MATERIAL_SCORE_VALUE[p.type];
    }
  }
  const sortCaptured = (list: ChessPieceType[]) =>
    [...list].sort((a, b) => PIECE_SORT_ORDER[b] - PIECE_SORT_ORDER[a]);
  return {
    whitePoints,
    blackPoints,
    advantage: whitePoints - blackPoints,
    capturedByWhite: sortCaptured(state.capturedByWhite),
    capturedByBlack: sortCaptured(state.capturedByBlack),
  };
}

// ============================================================================
// STANDARD PORTABLE GAME NOTATION (PGN) EXPORT
// Pure ASCII, spec-compliant Seven Tag Roster + numbered SAN movetext pairs
// ============================================================================

export type PgnResultToken = '1-0' | '0-1' | '1/2-1/2' | '*';

export interface BotMatchPgnOptions {
  /** Which color the human player played */
  playerColor: Color;
  /** Bot display name (e.g. "Curious Novice") */
  botName?: string;
  /** Optional bot rating number or '?' for unrated/max-strength engines (omitted on player's side) */
  botElo?: number | '?';
  /** Match end state, or null while in progress */
  gameOver?: GameOverInfo | null;
  /** Local match date; defaults to current date */
  date?: Date;
  /** Optional custom event header */
  eventName?: string;
  /** Optional custom site header */
  siteName?: string;
  /** Soft line-wrap target for movetext (standard PGN readability ~80 chars) */
  maxLineLength?: number;
}

function escapePgnTagValue(value: string): string {
  // Strip non-ASCII characters & escape backslashes/quotes per PGN spec
  const ascii = value.replace(/[^\x20-\x7E]/g, '');
  return ascii.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function formatPgnDateTag(date: Date = new Date()): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}.${month}.${day}`;
}

export function formatPgnFilenameDate(date: Date = new Date()): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPgnResultToken(gameOver?: GameOverInfo | null): PgnResultToken {
  if (!gameOver) return '*';
  if (gameOver.winner === 'white') return '1-0';
  if (gameOver.winner === 'black') return '0-1';
  return '1/2-1/2';
}

export function getPgnTerminationLabel(gameOver?: GameOverInfo | null): string {
  if (!gameOver) return 'Unterminated';
  switch (gameOver.reason) {
    case 'checkmate':
      return 'Checkmate';
    case 'resignation':
      return 'Resignation';
    case 'stalemate':
      return 'Stalemate';
    case 'insufficient_material':
      return 'Insufficient material';
    case 'threefold_repetition':
      return 'Threefold repetition';
    case 'fifty_move_rule':
      return '50-move rule';
    case 'agreement':
      return 'Draw by agreement';
    case 'timeout':
      return 'Time forfeit';
  }
}

export function buildBotMatchPgnFilename(
  botName: string = 'Curious Novice',
  date: Date = new Date(),
): string {
  const slug = botName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const safeSlug = slug || 'bot';
  return `square-one-${safeSlug}-${formatPgnFilenameDate(date)}.pgn`;
}

/** Ensures a single SAN token uses pure ASCII PGN characters (letter O for castling). */
function normalizeSanToAscii(san: string): string {
  return san
    .replace(/^0-0-0/, 'O-O-O')
    .replace(/^0-0/, 'O-O')
    .replace(/[^\x21-\x7E]/g, '');
}

/**
 * Generates a spec-compliant, pure-ASCII Portable Game Notation (PGN) string
 * containing the standard Seven Tag Roster, optional bot Elo and Termination tags,
 * BOTH White and Black moves in numbered SAN pairs wrapped at ~80 chars, and the
 * matching result token (`1-0`, `0-1`, `1/2-1/2`, or `*`).
 */
export function generateBotMatchPgn(
  history: ReadonlyArray<Pick<MoveHistoryRecord, 'color' | 'san'>>,
  options: BotMatchPgnOptions,
): string {
  const botName = options.botName ?? 'Curious Novice';
  const eventName = options.eventName ?? 'Square One Bot Match';
  const siteName = options.siteName ?? 'Square One: Chess Craft';
  const dateTag = formatPgnDateTag(options.date ?? new Date());
  const resultToken = getPgnResultToken(options.gameOver);
  const termination = getPgnTerminationLabel(options.gameOver);
  const maxLineLength = Math.max(40, options.maxLineLength ?? 80);

  const whiteName = options.playerColor === 'white' ? 'Player' : botName;
  const blackName = options.playerColor === 'black' ? 'Player' : botName;

  // Standard Seven Tag Roster in canonical PGN order
  const headers: string[] = [
    `[Event "${escapePgnTagValue(eventName)}"]`,
    `[Site "${escapePgnTagValue(siteName)}"]`,
    `[Date "${escapePgnTagValue(dateTag)}"]`,
    '[Round "-"]',
    `[White "${escapePgnTagValue(whiteName)}"]`,
    `[Black "${escapePgnTagValue(blackName)}"]`,
    `[Result "${resultToken}"]`,
  ];

  // Include Elo only on the bot's side (omit player Elo)
  if (options.botElo === '?') {
    const eloTag = options.playerColor === 'white' ? 'BlackElo' : 'WhiteElo';
    headers.push(`[${eloTag} "?"]`);
  } else if (typeof options.botElo === 'number' && Number.isFinite(options.botElo)) {
    const eloTag = options.playerColor === 'white' ? 'BlackElo' : 'WhiteElo';
    headers.push(`[${eloTag} "${Math.round(options.botElo)}"]`);
  }

  headers.push(`[Termination "${escapePgnTagValue(termination)}"]`);

  // Build individual ASCII movetext tokens (keeping "1. e4" paired so move numbers never orphan)
  const tokens: string[] = [];
  for (let i = 0; i < history.length; i += 2) {
    const moveNumber = Math.floor(i / 2) + 1;
    const whiteSan = normalizeSanToAscii(history[i].san);
    tokens.push(`${moveNumber}. ${whiteSan}`);
    if (i + 1 < history.length) {
      const blackSan = normalizeSanToAscii(history[i + 1].san);
      tokens.push(blackSan);
    }
  }
  tokens.push(resultToken);

  // Word-wrap lines sensibly at maxLineLength (~80 characters) without splitting tokens
  const lines: string[] = [];
  let currentLine = '';
  for (const token of tokens) {
    if (!currentLine) {
      currentLine = token;
    } else if (currentLine.length + 1 + token.length <= maxLineLength) {
      currentLine += ` ${token}`;
    } else {
      lines.push(currentLine);
      currentLine = token;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }

  return `${headers.join('\n')}\n\n${lines.join('\n')}\n`;
}
