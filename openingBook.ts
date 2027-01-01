/**
 * Reusable, data-driven weighted Opening Book system for Bot Matches.
 *
 * Design goals:
 * - Keyed by `botId` (`Partial<Record<BotId, BotOpeningBook>>`) so any bot can
 *   plug in a repertoire purely by adding data entries — zero engine changes.
 * - Authors readable SAN move lines (`line: ['c4', 'e5']`, `choices: [...]`)
 *   and lazily compiles them once through `chessRules.ts` into a fast
 *   `Map<string, OpeningBookChoice[]>` keyed by normalized 4-field FEN
 *   (`computePositionKey`), guaranteeing zero FEN typos, automatic transposition
 *   matching, and strict legality validation for every line and choice.
 * - Returns `null` immediately at `ply >= OPENING_BOOK_MAX_PLY` (12), when a
 *   bot has no book, or when the current position is not in the book — letting
 *   the caller fall back seamlessly to the bot's normal search engine.
 */

import type {BotId} from './chapterProgression';
import {
  applyMove,
  ChessGameState,
  ChessMove,
  computePositionKey,
  createStandardGame,
  getLegalMovesForState,
  isSquareAttacked,
  PIECE_VALUE_CP,
} from './chessRules';

/** Maximum ply count (exclusive) for opening book lookups (0..11 => moves 1..6). */
export const OPENING_BOOK_MAX_PLY = 12;

export interface OpeningBookChoice {
  move: string;
  weight: number;
}

export interface OpeningBookLineEntry {
  /** Sequence of legal SAN moves from the standard starting position. */
  line: ReadonlyArray<string>;
  /** Weighted candidate moves to play from the resulting position. */
  choices: ReadonlyArray<OpeningBookChoice>;
}

export interface BotOpeningBook {
  entries: ReadonlyArray<OpeningBookLineEntry>;
}

/**
 * Strips trailing check/checkmate annotations (`+`, `#`) for resilient SAN comparison.
 */
function normalizeSanToken(san: string): string {
  return san.trim().replace(/[+#]+$/, '');
}

/**
 * Finds a legal move matching a SAN or UCI token (case-insensitive for UCI,
 * ignoring trailing `+`/`#` for SAN).
 */
function matchLegalMove(
  legalMoves: ReadonlyArray<ChessMove>,
  token: string,
): ChessMove | null {
  const trimmed = token.trim();
  if (!trimmed) return null;
  const targetSan = normalizeSanToken(trimmed);
  const targetUci = trimmed.toLowerCase();

  for (let i = 0; i < legalMoves.length; i++) {
    const m = legalMoves[i];
    if (normalizeSanToken(m.san) === targetSan || m.uci.toLowerCase() === targetUci) {
      return m;
    }
  }
  return null;
}

/**
 * Data-driven weighted opening books keyed by `botId`.
 * Add entries for future bots (e.g. `diego`, `richard`) here with zero engine changes.
 */
export const BOT_OPENING_BOOKS: Partial<Record<BotId, BotOpeningBook>> = {
  /**
   * Tony (`id: 'strongest'`, 1950) — Club-night repertoire:
   * English Opening & Torre/Colle-Zukertort 1. d4 as White;
   * Accelerated/Classical Dragon Sicilian & Benoni/King's Indian/Grünfeld as Black.
   */
  strongest: {
    entries: [
      // White — Move 1
      {
        line: [],
        choices: [
          {move: 'c4', weight: 55}, // English Opening
          {move: 'd4', weight: 33}, // Torre Attack / Colle-Zukertort
          {move: 'e4', weight: 7},
          {move: 'Nf3', weight: 3},
          {move: 'b3', weight: 2}, // Rare Nimzo-Larsen curveball
        ],
      },

      // White — Move 2 English shells after 1. c4
      {
        line: ['c4', 'e5'],
        choices: [
          {move: 'Nc3', weight: 70},
          {move: 'g3', weight: 30},
        ],
      },
      {
        line: ['c4', 'c5'],
        choices: [
          {move: 'Nc3', weight: 60},
          {move: 'Nf3', weight: 25},
          {move: 'g3', weight: 15},
        ],
      },
      {
        line: ['c4', 'Nf6'],
        choices: [
          {move: 'Nc3', weight: 65},
          {move: 'Nf3', weight: 20},
          {move: 'g3', weight: 15},
        ],
      },
      {
        line: ['c4', 'e6'],
        choices: [
          {move: 'Nc3', weight: 50},
          {move: 'Nf3', weight: 30},
          {move: 'g3', weight: 20},
        ],
      },

      // White — 1. d4 Torre Attack & Colle-Zukertort lines
      {
        line: ['d4', 'd5'],
        choices: [{move: 'Nf3', weight: 100}],
      },
      // Distinct entries because computePositionKey retains raw en passant square ('-' vs 'd6')
      {
        line: ['d4', 'd5', 'Nf3', 'Nf6'],
        choices: [
          {move: 'Bg5', weight: 60},
          {move: 'e3', weight: 30},
          {move: 'c4', weight: 10},
        ],
      },
      {
        line: ['d4', 'Nf6', 'Nf3', 'd5'],
        choices: [
          {move: 'Bg5', weight: 70},
          {move: 'e3', weight: 30},
        ],
      },
      {
        line: ['d4', 'd5', 'Nf3', 'e6'],
        choices: [{move: 'e3', weight: 100}],
      },
      {
        line: ['d4', 'd5', 'Nf3', 'c6'],
        choices: [
          {move: 'e3', weight: 60},
          {move: 'Bg5', weight: 40},
        ],
      },
      {
        line: ['d4', 'Nf6'],
        choices: [{move: 'Nf3', weight: 100}],
      },
      {
        line: ['d4', 'Nf6', 'Nf3', 'e6'],
        choices: [
          {move: 'e3', weight: 60},
          {move: 'Bg5', weight: 40},
        ],
      },
      {
        line: ['d4', 'Nf6', 'Nf3', 'g6'],
        choices: [{move: 'c4', weight: 100}],
      },
      {
        line: ['d4', 'Nf6', 'Nf3', 'e6', 'e3', 'c5'],
        choices: [
          {move: 'Bd3', weight: 55},
          {move: 'c3', weight: 45},
        ],
      },

      // Black vs. 1. e4 (Accelerated / Classical Dragon Sicilian specialist)
      {
        line: ['e4'],
        choices: [
          {move: 'c5', weight: 96},
          {move: 'd6', weight: 2},
          {move: 'e5', weight: 2},
        ],
      },
      // Accelerated Dragon / Classical Dragon move order
      {
        line: ['e4', 'c5', 'Nf3'],
        choices: [
          {move: 'Nc6', weight: 80},
          {move: 'd6', weight: 20},
        ],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'Nc6', 'd4'],
        choices: [{move: 'cxd4', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4'],
        choices: [{move: 'g6', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5'],
        choices: [{move: 'g6', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'Nc6', 'c3'],
        choices: [{move: 'Nf6', weight: 100}],
      },
      // Classical Dragon main line (d6)
      {
        line: ['e4', 'c5', 'Nf3', 'd6', 'd4'],
        choices: [{move: 'cxd4', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4'],
        choices: [{move: 'Nf6', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3'],
        choices: [
          {move: 'g6', weight: 90},
          {move: 'a6', weight: 10},
        ],
      },
      {
        line: [
          'e4',
          'c5',
          'Nf3',
          'd6',
          'd4',
          'cxd4',
          'Nxd4',
          'Nf6',
          'Nc3',
          'g6',
          'Be3',
        ],
        choices: [{move: 'Bg7', weight: 100}],
      },
      {
        line: [
          'e4',
          'c5',
          'Nf3',
          'd6',
          'd4',
          'cxd4',
          'Nxd4',
          'Nf6',
          'Nc3',
          'g6',
          'Be2',
        ],
        choices: [{move: 'Bg7', weight: 100}],
      },
      // Common Anti-Sicilian replies (after 1. e4 c5)
      {
        line: ['e4', 'c5', 'Nc3'],
        choices: [
          {move: 'Nc6', weight: 60},
          {move: 'd6', weight: 40},
        ],
      },
      {
        line: ['e4', 'c5', 'Nc3', 'Nc6', 'Bb5'],
        choices: [{move: 'Nd4', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'c3'],
        choices: [
          {move: 'Nf6', weight: 60},
          {move: 'd5', weight: 40},
        ],
      },
      {
        line: ['e4', 'c5', 'Bc4'],
        choices: [
          {move: 'e6', weight: 65},
          {move: 'Nc6', weight: 35},
        ],
      },

      // Black vs. 1. d4 (Benoni / King's Indian / Grünfeld)
      {
        line: ['d4'],
        choices: [
          {move: 'Nf6', weight: 97},
          {move: 'c5', weight: 3},
        ],
      },
      {
        line: ['d4', 'Nf6', 'c4'],
        choices: [
          {move: 'c5', weight: 73},
          {move: 'g6', weight: 20},
          {move: 'e6', weight: 7},
        ],
      },
      {
        line: ['d4', 'Nf6', 'c4', 'c5', 'd5'],
        choices: [
          {move: 'e6', weight: 75},
          {move: 'b5', weight: 25},
        ],
      },
      {
        line: ['d4', 'Nf6', 'c4', 'g6', 'Nc3'],
        choices: [
          {move: 'Bg7', weight: 65},
          {move: 'd5', weight: 35},
        ],
      },
      {
        line: ['d4', 'Nf6', 'Nf3'],
        choices: [
          {move: 'c5', weight: 55},
          {move: 'g6', weight: 45},
        ],
      },
      {
        line: ['d4', 'Nf6', 'Bf4'],
        choices: [
          {move: 'c5', weight: 55},
          {move: 'g6', weight: 45},
        ],
      },

      // Black vs. 1. c4
      {
        line: ['c4'],
        choices: [
          {move: 'Nf6', weight: 73},
          {move: 'e5', weight: 17},
          {move: 'e6', weight: 7},
          {move: 'c5', weight: 3},
        ],
      },

      // Black vs. 1. Nf3
      {
        line: ['Nf3'],
        choices: [
          {move: 'Nf6', weight: 48},
          {move: 'd5', weight: 26},
          {move: 'c5', weight: 26},
        ],
      },
    ],
  },

  /**
   * Diego (`id: 'diego'`, 1950) — Club-regular repertoire:
   * Italian / Smith-Morra / English as White; e6/Nc6 Sicilian, Nimzo-Indian/QGD/Benoni,
   * Symmetrical English & c5/d5 vs. Reti/KIA as Black.
   */
  diego: {
    entries: [
      // White — Move 1
      {
        line: [],
        choices: [
          {move: 'e4', weight: 56},
          {move: 'c4', weight: 42},
          {move: 'f4', weight: 1}, // Rare Bird surprise
          {move: 'd4', weight: 1},
        ],
      },

      // White — vs. 1... e5 (Italian Game)
      {
        line: ['e4', 'e5'],
        choices: [{move: 'Nf3', weight: 100}],
      },
      {
        line: ['e4', 'e5', 'Nf3', 'Nc6'],
        choices: [{move: 'Bc4', weight: 100}],
      },
      {
        line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'],
        choices: [
          {move: 'c3', weight: 55},
          {move: 'd3', weight: 45},
        ],
      },
      {
        line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6'],
        choices: [
          {move: 'd3', weight: 60},
          {move: 'd4', weight: 40},
        ],
      },
      {
        line: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6'],
        choices: [{move: 'd3', weight: 100}],
      },

      // White — vs. Sicilian (1. e4 c5)
      {
        line: ['e4', 'c5'],
        choices: [
          {move: 'd4', weight: 81},
          {move: 'c3', weight: 11},
          {move: 'c4', weight: 5},
          {move: 'Nf3', weight: 3},
        ],
      },
      // White — Smith-Morra Gambit follow-up
      {
        line: ['e4', 'c5', 'd4', 'cxd4'],
        choices: [{move: 'c3', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'd4', 'cxd4', 'c3', 'dxc3'],
        choices: [{move: 'Nxc3', weight: 100}],
      },

      // White — English Opening aggressive shell (1. c4)
      {
        line: ['c4', 'Nf6'],
        choices: [
          {move: 'Nc3', weight: 80},
          {move: 'Nf3', weight: 20},
        ],
      },
      {
        line: ['c4', 'Nf6', 'Nc3', 'g6'],
        choices: [{move: 'e4', weight: 100}],
      },
      {
        line: ['c4', 'Nf6', 'Nc3', 'g6', 'e4', 'd6'],
        choices: [{move: 'd4', weight: 100}],
      },
      {
        line: ['c4', 'e5'],
        choices: [
          {move: 'Nc3', weight: 75},
          {move: 'g3', weight: 25},
        ],
      },
      {
        line: ['c4', 'e6'],
        choices: [{move: 'd4', weight: 100}],
      },
      {
        line: ['c4', 'e6', 'd4', 'd5'],
        choices: [{move: 'Nc3', weight: 100}],
      },
      {
        line: ['c4', 'c5'],
        choices: [
          {move: 'Nc3', weight: 55},
          {move: 'g3', weight: 30},
          {move: 'Nf3', weight: 15},
        ],
      },
      {
        line: ['c4', 'g6'],
        choices: [{move: 'Nc3', weight: 100}],
      },
      {
        line: ['c4', 'g6', 'Nc3', 'Bg7'],
        choices: [{move: 'g3', weight: 100}],
      },

      // Black — vs. 1. e4 (e6/Nc6 Sicilian specialist + occasional Scandinavian)
      {
        line: ['e4'],
        choices: [
          {move: 'c5', weight: 92},
          {move: 'd5', weight: 5},
          {move: 'c6', weight: 3},
        ],
      },
      // Sicilian main line
      {
        line: ['e4', 'c5', 'Nf3'],
        choices: [
          {move: 'e6', weight: 77},
          {move: 'Nc6', weight: 22},
          {move: 'd6', weight: 1},
        ],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'e6', 'd4'],
        choices: [{move: 'cxd4', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'Nc6', 'd4'],
        choices: [{move: 'cxd4', weight: 100}],
      },
      // Common Anti-Sicilian replies
      {
        line: ['e4', 'c5', 'Nc3'],
        choices: [
          {move: 'Nc6', weight: 60},
          {move: 'e6', weight: 40},
        ],
      },
      {
        line: ['e4', 'c5', 'c3'],
        choices: [
          {move: 'Nf6', weight: 55},
          {move: 'd5', weight: 45},
        ],
      },
      {
        line: ['e4', 'c5', 'Bc4'],
        choices: [
          {move: 'e6', weight: 75},
          {move: 'Nc6', weight: 25},
        ],
      },
      // Scandinavian follow-up
      {
        line: ['e4', 'd5', 'exd5'],
        choices: [{move: 'Qxd5', weight: 100}],
      },

      // Black — vs. 1. d4 (Nimzo-Indian / QGD / Benoni mix)
      {
        line: ['d4'],
        choices: [
          {move: 'Nf6', weight: 48},
          {move: 'd5', weight: 28},
          {move: 'c5', weight: 22},
          {move: 'c6', weight: 2},
        ],
      },
      {
        line: ['d4', 'Nf6', 'c4'],
        choices: [
          {move: 'e6', weight: 75},
          {move: 'c5', weight: 15},
          {move: 'd5', weight: 10},
        ],
      },
      {
        line: ['d4', 'Nf6', 'c4', 'e6', 'Nc3'],
        choices: [
          {move: 'Bb4', weight: 61},
          {move: 'd5', weight: 39},
        ],
      },
      {
        line: ['d4', 'Nf6', 'c4', 'e6', 'Nf3'],
        choices: [
          {move: 'd5', weight: 60},
          {move: 'b6', weight: 40},
        ],
      },
      {
        line: ['d4', 'd5', 'c4'],
        choices: [
          {move: 'e6', weight: 65},
          {move: 'c6', weight: 35},
        ],
      },

      // Black — vs. 1. c4 (Symmetrical English)
      {
        line: ['c4'],
        choices: [
          {move: 'c5', weight: 85},
          {move: 'Nf6', weight: 15},
        ],
      },
      {
        line: ['c4', 'c5', 'Nc3'],
        choices: [{move: 'Nc6', weight: 100}],
      },
      {
        line: ['c4', 'c5', 'Nf3'],
        choices: [
          {move: 'Nc6', weight: 60},
          {move: 'Nf6', weight: 40},
        ],
      },

      // Black — vs. 1. Nf3 (c5 / d5 vs. King's Indian Attack)
      {
        line: ['Nf3'],
        choices: [
          {move: 'c5', weight: 75},
          {move: 'Nf6', weight: 25},
        ],
      },
      {
        line: ['Nf3', 'c5', 'g3'],
        choices: [{move: 'd5', weight: 100}],
      },
      {
        line: ['Nf3', 'c5', 'g3', 'd5', 'Bg2'],
        choices: [
          {move: 'Nc6', weight: 88},
          {move: 'Nf6', weight: 12},
        ],
      },
    ],
  },

  /**
   * Richard (`id: 'richard'`, 1950) — Club-regular repertoire:
   * 100% 1. e4 (Vienna Game/Gambit & Anti-Sicilian specialist) as White;
   * Hyperaccelerated Dragon & Nimzo-Indian setups as Black.
   */
  richard: {
    entries: [
      // White — Move 1 (100% 1. e4)
      {
        line: [],
        choices: [{move: 'e4', weight: 100}],
      },

      // White — vs. 1... e5 (Vienna Game / Vienna Gambit)
      {
        line: ['e4', 'e5'],
        choices: [{move: 'Nc3', weight: 100}],
      },
      {
        line: ['e4', 'e5', 'Nc3', 'Nf6'],
        choices: [
          {move: 'f4', weight: 80},
          {move: 'Bc4', weight: 20},
        ],
      },
      {
        line: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5'],
        choices: [{move: 'fxe5', weight: 100}],
      },
      {
        line: ['e4', 'e5', 'Nc3', 'Nf6', 'f4', 'd5', 'fxe5', 'Nxe4'],
        choices: [{move: 'Qf3', weight: 100}],
      },
      {
        line: ['e4', 'e5', 'Nc3', 'Nc6'],
        choices: [
          {move: 'Bc4', weight: 55},
          {move: 'f4', weight: 45},
        ],
      },

      // White — vs. Sicilian (1. e4 c5)
      {
        line: ['e4', 'c5'],
        choices: [
          {move: 'Nc3', weight: 65},
          {move: 'Nf3', weight: 20},
          {move: 'd4', weight: 15},
        ],
      },

      // White — Grand Prix Attack & Closed Sicilian follow-ups (1. e4 c5 2. Nc3)
      {
        line: ['e4', 'c5', 'Nc3', 'Nc6'],
        choices: [
          {move: 'f4', weight: 85},
          {move: 'g3', weight: 15},
        ],
      },
      {
        line: ['e4', 'c5', 'Nc3', 'd6'],
        choices: [{move: 'f4', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nc3', 'e6'],
        choices: [
          {move: 'Nge2', weight: 55},
          {move: 'f4', weight: 45},
        ],
      },
      {
        line: ['e4', 'c5', 'Nc3', 'g6'],
        choices: [
          {move: 'f4', weight: 75},
          {move: 'Nf3', weight: 25},
        ],
      },
      {
        line: ['e4', 'c5', 'Nc3', 'Nc6', 'f4', 'g6'],
        choices: [{move: 'Nf3', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nc3', 'Nc6', 'f4', 'g6', 'Nf3', 'Bg7'],
        choices: [
          {move: 'a4', weight: 65},
          {move: 'Bb5', weight: 35},
        ],
      },
      {
        line: ['e4', 'c5', 'Nc3', 'd6', 'f4', 'Nc6', 'Nf3', 'g6'],
        choices: [{move: 'Bb5', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nc3', 'd6', 'f4', 'g6', 'Nf3', 'Bg7'],
        choices: [{move: 'Bb5+', weight: 100}],
      },

      // White — Rossolimo & g3 Sicilian follow-ups (1. e4 c5 2. Nf3)
      {
        line: ['e4', 'c5', 'Nf3', 'Nc6'],
        choices: [{move: 'Bb5', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'Nc6', 'Bb5', 'g6'],
        choices: [{move: 'O-O', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'e6'],
        choices: [{move: 'g3', weight: 100}],
      },

      // White — 3. Qxd4 Sicilian sideline
      {
        line: ['e4', 'c5', 'd4', 'cxd4'],
        choices: [{move: 'Qxd4', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'd4', 'cxd4', 'Qxd4', 'Nc6'],
        choices: [{move: 'Qd3', weight: 100}],
      },

      // White — vs. French (1... e6)
      {
        line: ['e4', 'e6'],
        choices: [{move: 'd4', weight: 100}],
      },
      {
        line: ['e4', 'e6', 'd4', 'd5'],
        choices: [{move: 'e5', weight: 100}],
      },
      {
        line: ['e4', 'e6', 'd4', 'd5', 'e5', 'c5'],
        choices: [{move: 'c3', weight: 100}],
      },

      // White — vs. Scandinavian (1... d5)
      {
        line: ['e4', 'd5'],
        choices: [{move: 'exd5', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'exd5', 'Nf6'],
        choices: [
          {move: 'd4', weight: 70},
          {move: 'h3', weight: 30},
        ],
      },

      // White — vs. Pirc / Modern / Owen
      {
        line: ['e4', 'd6'],
        choices: [{move: 'd4', weight: 100}],
      },
      {
        line: ['e4', 'd6', 'd4', 'g6'],
        choices: [{move: 'Nc3', weight: 100}],
      },
      {
        line: ['e4', 'd6', 'd4', 'g6', 'Nc3', 'Bg7'],
        choices: [{move: 'Be3', weight: 100}],
      },
      {
        line: ['e4', 'b6'],
        choices: [{move: 'd4', weight: 100}],
      },
      {
        line: ['e4', 'b6', 'd4', 'Bb7'],
        choices: [
          {move: 'Nc3', weight: 50},
          {move: 'Bd3', weight: 50},
        ],
      },

      // Black — vs. 1. e4 (Hyperaccelerated Dragon specialist)
      {
        line: ['e4'],
        choices: [{move: 'c5', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nf3'],
        choices: [{move: 'g6', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'g6', 'd4'],
        choices: [{move: 'cxd4', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'g6', 'd4', 'cxd4', 'Nxd4'],
        choices: [{move: 'Nf6', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'g6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3'],
        choices: [{move: 'Nc6', weight: 100}],
      },
      {
        line: [
          'e4',
          'c5',
          'Nf3',
          'g6',
          'd4',
          'cxd4',
          'Nxd4',
          'Nf6',
          'Nc3',
          'Nc6',
          'Be3',
        ],
        choices: [{move: 'Bg7', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'g6', 'd4', 'cxd4', 'Qxd4'],
        choices: [{move: 'Nf6', weight: 100}],
      },
      // Black — Anti-Sicilians
      {
        line: ['e4', 'c5', 'Nc3'],
        choices: [{move: 'g6', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'd3'],
        choices: [{move: 'g6', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'd4'],
        choices: [{move: 'cxd4', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'd4', 'cxd4', 'c3'],
        choices: [{move: 'g6', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'd4', 'cxd4', 'Nf3'],
        choices: [{move: 'g6', weight: 100}],
      },

      // Black — vs. 1. d4 (Nimzo-Indian & e6/c5 setups)
      {
        line: ['d4'],
        choices: [{move: 'Nf6', weight: 100}],
      },
      {
        line: ['d4', 'Nf6', 'c4'],
        choices: [{move: 'e6', weight: 100}],
      },
      {
        line: ['d4', 'Nf6', 'c4', 'e6', 'Nc3'],
        choices: [{move: 'Bb4', weight: 100}],
      },
      {
        line: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'Qc2'],
        choices: [{move: 'Nc6', weight: 100}],
      },
      {
        line: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'e3'],
        choices: [{move: 'b6', weight: 100}],
      },
      {
        line: ['d4', 'Nf6', 'Nf3'],
        choices: [{move: 'e6', weight: 100}],
      },
      {
        line: ['d4', 'Nf6', 'Nf3', 'e6', 'e3'],
        choices: [{move: 'c5', weight: 100}],
      },
      {
        line: ['d4', 'Nf6', 'Bf4'],
        choices: [{move: 'e6', weight: 100}],
      },
      {
        line: ['d4', 'Nf6', 'Bf4', 'e6', 'Nf3'],
        choices: [{move: 'c5', weight: 100}],
      },

      // Black — vs. 1. c4 (Symmetrical English with g6/Bg7)
      {
        line: ['c4'],
        choices: [{move: 'c5', weight: 100}],
      },
      {
        line: ['c4', 'c5', 'g3'],
        choices: [{move: 'g6', weight: 100}],
      },
      {
        line: ['c4', 'c5', 'Nc3'],
        choices: [
          {move: 'g6', weight: 60},
          {move: 'Nc6', weight: 40},
        ],
      },

      // Black — vs. 1. b3
      {
        line: ['b3'],
        choices: [{move: 'e5', weight: 100}],
      },
      {
        line: ['b3', 'e5', 'Bb2'],
        choices: [{move: 'Nc6', weight: 100}],
      },
    ],
  },

  /**
   * Lloyd (`id: 'lloyd'`, 1500) — Unorthodox Creator Bot repertoire:
   * 82% Bird Opening + Three Pawns Attack / 18% offbeat 1. e4 as White;
   * 100% Marshall Scandinavian vs. 1. e4 and 100% Classical Dutch vs. non-1. e4 as Black.
   * Canonical key kept for `['f4', 'd5', 'Nf3', 'c5', 'e3', 'Nc6']` transposition;
   * `['f4', 'd5', 'Nf3', 'Nf6']` vs `['f4', 'Nf6', 'Nf3', 'd5']` differ by EP square so both remain.
   */
  lloyd: {
    entries: [
      // White — Move 1 (82% Bird Opening, 18% Offbeat 1. e4)
      {
        line: [],
        choices: [
          {move: 'f4', weight: 82},
          {move: 'e4', weight: 18},
        ],
      },

      // White — Bird vs. 1... d5
      {
        line: ['f4', 'd5'],
        choices: [{move: 'Nf3', weight: 100}],
      },
      {
        line: ['f4', 'd5', 'Nf3', 'Nf6'],
        choices: [{move: 'e3', weight: 100}],
      },
      {
        line: ['f4', 'd5', 'Nf3', 'Nf6', 'e3', 'Bg4'],
        choices: [
          {move: 'Be2', weight: 60},
          {move: 'Bb5+', weight: 40},
        ],
      },
      {
        line: ['f4', 'd5', 'Nf3', 'Nf6', 'e3', 'e6'],
        choices: [
          {move: 'b3', weight: 55},
          {move: 'Be2', weight: 45},
        ],
      },
      {
        line: ['f4', 'd5', 'Nf3', 'Nf6', 'e3', 'Bf5'],
        choices: [{move: 'Be2', weight: 100}],
      },
      {
        line: ['f4', 'd5', 'Nf3', 'c5'],
        choices: [{move: 'e3', weight: 100}],
      },
      {
        line: ['f4', 'd5', 'Nf3', 'c5', 'e3', 'Nc6'],
        choices: [
          {move: 'Bb5', weight: 75},
          {move: 'b3', weight: 25},
        ],
      },
      {
        line: ['f4', 'd5', 'Nf3', 'Nc6'],
        choices: [{move: 'e3', weight: 100}],
      },
      {
        line: ['f4', 'd5', 'Nf3', 'Nc6', 'e3', 'Nf6'],
        choices: [{move: 'Bb5', weight: 100}],
      },
      {
        line: ['f4', 'd5', 'Nf3', 'Bg4'],
        choices: [{move: 'e3', weight: 100}],
      },
      {
        line: ['f4', 'd5', 'Nf3', 'Bf5'],
        choices: [{move: 'e3', weight: 100}],
      },

      // White — Bird vs. 1... c5 / 1... Nf6 / 1... f5 / 1... e5
      {
        line: ['f4', 'c5'],
        choices: [{move: 'Nf3', weight: 100}],
      },
      {
        line: ['f4', 'Nf6'],
        choices: [{move: 'Nf3', weight: 100}],
      },
      {
        line: ['f4', 'Nf6', 'Nf3', 'd5'],
        choices: [{move: 'e3', weight: 100}],
      },
      {
        line: ['f4', 'Nf6', 'Nf3', 'g6'],
        choices: [{move: 'e3', weight: 100}],
      },
      {
        line: ['f4', 'f5'],
        choices: [{move: 'Nf3', weight: 100}],
      },
      {
        line: ['f4', 'e5'],
        choices: [{move: 'e4', weight: 100}],
      },

      // White — King's Gambit Accepted — Bishop's Gambit (after 1. f4 e5 2. e4 exf4)
      {
        line: ['f4', 'e5', 'e4', 'exf4'],
        choices: [{move: 'Bc4', weight: 100}],
      },
      {
        line: ['f4', 'e5', 'e4', 'exf4', 'Bc4', 'Qh4+'],
        choices: [{move: 'Kf1', weight: 100}],
      },
      {
        line: ['f4', 'e5', 'e4', 'exf4', 'Bc4', 'Nf6'],
        choices: [
          {move: 'Nc3', weight: 65},
          {move: 'd3', weight: 35},
        ],
      },
      {
        line: ['f4', 'e5', 'e4', 'exf4', 'Bc4', 'd5'],
        choices: [{move: 'Bxd5', weight: 100}],
      },
      {
        line: ['f4', 'e5', 'e4', 'exf4', 'Bc4', 'Nc6'],
        choices: [
          {move: 'Nf3', weight: 60},
          {move: 'd4', weight: 40},
        ],
      },

      // White — Muzio Gambit branch (after 1. f4 e5 2. e4 exf4 3. Bc4 g5)
      {
        line: ['f4', 'e5', 'e4', 'exf4', 'Bc4', 'g5'],
        choices: [{move: 'Nf3', weight: 100}],
      },
      {
        line: ['f4', 'e5', 'e4', 'exf4', 'Bc4', 'g5', 'Nf3', 'g4'],
        choices: [{move: 'O-O', weight: 100}],
      },
      {
        line: ['f4', 'e5', 'e4', 'exf4', 'Bc4', 'g5', 'Nf3', 'g4', 'O-O', 'gxf3'],
        choices: [{move: 'Qxf3', weight: 100}],
      },

      // White — King's Gambit Declined (after 1. f4 e5 2. e4)
      {
        line: ['f4', 'e5', 'e4', 'Nc6'],
        choices: [
          {move: 'd3', weight: 45},
          {move: 'Nf3', weight: 40},
          {move: 'Bc4', weight: 15},
        ],
      },
      {
        line: ['f4', 'e5', 'e4', 'd6'],
        choices: [
          {move: 'Nf3', weight: 45},
          {move: 'd3', weight: 40},
          {move: 'Bc4', weight: 15},
        ],
      },
      {
        line: ['f4', 'e5', 'e4', 'Bc5'],
        choices: [{move: 'Nf3', weight: 100}],
      },
      {
        line: ['f4', 'e5', 'e4', 'd5'],
        choices: [
          {move: 'd4', weight: 85}, // Hinrichsen Gambit
          {move: 'exd5', weight: 15},
        ],
      },

      // White — Hinrichsen Gambit follow-ups (after 1. f4 e5 2. e4 d5 3. d4)
      {
        line: ['f4', 'e5', 'e4', 'd5', 'd4', 'exf4'],
        choices: [
          {move: 'Bxf4', weight: 65},
          {move: 'exd5', weight: 35},
        ],
      },
      {
        line: ['f4', 'e5', 'e4', 'd5', 'd4', 'dxe4'],
        choices: [{move: 'fxe5', weight: 100}],
      },
      {
        line: ['f4', 'e5', 'e4', 'd5', 'd4', 'exd4'],
        choices: [
          {move: 'Qxd4', weight: 60},
          {move: 'exd5', weight: 40},
        ],
      },

      // White — Three Pawns Attack vs. Modern / Pirc / Hippo (from 1. f4)
      {
        line: ['f4', 'g6'],
        choices: [
          {move: 'e4', weight: 85},
          {move: 'Nf3', weight: 15},
        ],
      },
      {
        line: ['f4', 'g6', 'e4', 'Bg7'],
        choices: [{move: 'd4', weight: 100}],
      },
      {
        line: ['f4', 'g6', 'e4', 'c5'],
        choices: [{move: 'Nf3', weight: 100}],
      },
      {
        line: ['f4', 'd6'],
        choices: [
          {move: 'e4', weight: 60},
          {move: 'Nf3', weight: 40},
        ],
      },
      {
        line: ['f4', 'd6', 'e4', 'g6'],
        choices: [{move: 'd4', weight: 100}],
      },
      {
        line: ['f4', 'b6'],
        choices: [
          {move: 'e4', weight: 75},
          {move: 'Nf3', weight: 25},
        ],
      },

      // White — Offbeat 1. e4 Sidelines (18%)
      {
        line: ['e4', 'e5'],
        choices: [{move: 'Nf3', weight: 100}],
      },
      {
        line: ['e4', 'e5', 'Nf3', 'Nc6'],
        choices: [{move: 'Be2', weight: 100}],
      },
      {
        line: ['e4', 'c5'],
        choices: [{move: 'Nf3', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'Nc6'],
        choices: [{move: 'c3', weight: 100}],
      },
      {
        line: ['e4', 'c5', 'Nf3', 'd6'],
        choices: [{move: 'c3', weight: 100}],
      },
      {
        line: ['e4', 'c6'],
        choices: [{move: 'd4', weight: 100}],
      },
      {
        line: ['e4', 'c6', 'd4', 'd5'],
        choices: [{move: 'Nc3', weight: 100}],
      },
      // White — Caro-Kann: Rasa-Studier Gambit (85%) & Von Hennig Gambit (15%)
      {
        line: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4'],
        choices: [
          {move: 'f3', weight: 85},
          {move: 'Bc4', weight: 15},
        ],
      },
      {
        line: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'f3', 'exf3'],
        choices: [{move: 'Nxf3', weight: 100}],
      },
      {
        line: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Bc4', 'Nf6'],
        choices: [{move: 'f3', weight: 100}],
      },
      // White — Scandinavian: Blackmar-Diemer Gambit: Fritz Attack (4. Bc4 first, then f3)
      {
        line: ['e4', 'd5'],
        choices: [{move: 'd4', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4'],
        choices: [{move: 'Nc3', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'Nf6'],
        choices: [{move: 'Bc4', weight: 100}], // Fritz Attack
      },
      // Fritz Attack follow-ups (from 1. e4 d5 2. d4 dxe4 3. Nc3 Nf6 4. Bc4)
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'Nf6', 'Bc4', 'Bf5'],
        choices: [{move: 'f3', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'Nf6', 'Bc4', 'e6'],
        choices: [{move: 'f3', weight: 100}],
      },
      {
        // Note: transposes directly to the Von Hennig Caro-Kann entry above (identical normalized FEN & choice)
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'Nf6', 'Bc4', 'c6'],
        choices: [{move: 'f3', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'Nf6', 'Bc4', 'Bg4'],
        choices: [
          {move: 'f3', weight: 75},
          {move: 'Nge2', weight: 25},
        ],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'Nf6', 'Bc4', 'Nc6'],
        choices: [
          {move: 'f3', weight: 70},
          {move: 'Nge2', weight: 30},
        ],
      },
      // After 5. f3 exf3 in all 5 Fritz Attack lines above (ply = 10 < 12)
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'Nf6', 'Bc4', 'Bf5', 'f3', 'exf3'],
        choices: [{move: 'Nxf3', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'Nf6', 'Bc4', 'e6', 'f3', 'exf3'],
        choices: [{move: 'Nxf3', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'Nf6', 'Bc4', 'c6', 'f3', 'exf3'],
        choices: [{move: 'Nxf3', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'Nf6', 'Bc4', 'Bg4', 'f3', 'exf3'],
        choices: [{move: 'Nxf3', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'Nf6', 'Bc4', 'Nc6', 'f3', 'exf3'],
        choices: [{move: 'Nxf3', weight: 100}],
      },
      // Sidelines on move 3 (after 1. e4 d5 2. d4 dxe4 3. Nc3)
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'Bf5'],
        choices: [
          {move: 'Bc4', weight: 70},
          {move: 'f3', weight: 30},
        ],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'f5'],
        choices: [
          {move: 'Bc4', weight: 70},
          {move: 'f3', weight: 30},
        ],
      },
      {
        line: ['e4', 'Nf6'],
        choices: [{move: 'e5', weight: 100}],
      },
      {
        line: ['e4', 'g6'],
        choices: [{move: 'd4', weight: 100}],
      },
      {
        line: ['e4', 'g6', 'd4', 'Bg7'],
        choices: [
          {move: 'Nc3', weight: 60},
          {move: 'f4', weight: 40},
        ],
      },
      {
        line: ['e4', 'g6', 'd4', 'Bg7', 'Nc3', 'd6'],
        choices: [{move: 'f4', weight: 100}],
      },

      // Black — vs. 1. e4 (100% Marshall Scandinavian)
      {
        line: ['e4'],
        choices: [{move: 'd5', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'exd5'],
        choices: [{move: 'Nf6', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'exd5', 'Nf6', 'Bb5+'],
        choices: [{move: 'Bd7', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'exd5', 'Nf6', 'Bb5+', 'Bd7', 'Bc4'],
        choices: [
          {move: 'Bg4', weight: 75},
          {move: 'Bf5', weight: 25},
        ],
      },
      {
        line: ['e4', 'd5', 'exd5', 'Nf6', 'Bb5+', 'Bd7', 'Bc4', 'Bg4', 'f3'],
        choices: [{move: 'Bf5', weight: 100}],
      },
      {
        line: [
          'e4',
          'd5',
          'exd5',
          'Nf6',
          'Bb5+',
          'Bd7',
          'Bc4',
          'Bg4',
          'f3',
          'Bf5',
          'Nc3',
        ],
        choices: [{move: 'Nbd7', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'exd5', 'Nf6', 'Bb5+', 'Bd7', 'Be2'],
        choices: [{move: 'Nxd5', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'exd5', 'Nf6', 'd4'],
        choices: [{move: 'Nxd5', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'exd5', 'Nf6', 'Nc3'],
        choices: [{move: 'Nxd5', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'exd5', 'Nf6', 'Nc3', 'Nxd5', 'Nxd5'],
        choices: [{move: 'Qxd5', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'exd5', 'Nf6', 'Bc4'],
        choices: [
          {move: 'Bg4', weight: 60},
          {move: 'Nxd5', weight: 40},
        ],
      },
      {
        line: ['e4', 'd5', 'exd5', 'Nf6', 'c4'],
        choices: [
          {move: 'c6', weight: 65},
          {move: 'e6', weight: 35},
        ],
      },
      {
        line: ['e4', 'd5', 'd4'],
        choices: [{move: 'dxe4', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3'],
        choices: [{move: 'e5', weight: 100}],
      },
      // Lemberger Countergambit follow-ups after 1. e4 d5 2. d4 dxe4 3. Nc3 e5
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'e5', 'Nxe4'],
        choices: [{move: 'Qxd4', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'e5', 'Nxe4', 'Qxd4', 'Qxd4'],
        choices: [{move: 'exd4', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'e5', 'dxe5'],
        choices: [{move: 'Qxd1+', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'e5', 'dxe5', 'Qxd1+', 'Kxd1'],
        choices: [{move: 'Nc6', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'e5', 'dxe5', 'Qxd1+', 'Nxd1'],
        choices: [{move: 'Nc6', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'e5', 'd5'],
        choices: [{move: 'Nf6', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'Nc3', 'e5', 'Nge2'],
        choices: [{move: 'exd4', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'f3'],
        choices: [{move: 'e5', weight: 100}],
      },
      // Lemberger Countergambit follow-ups after 1. e4 d5 2. d4 dxe4 3. f3 e5
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'f3', 'e5', 'dxe5'],
        choices: [{move: 'Qxd1+', weight: 100}],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'f3', 'e5', 'fxe4'],
        choices: [
          {move: 'exd4', weight: 70},
          {move: 'Qh4+', weight: 30},
        ],
      },
      {
        line: ['e4', 'd5', 'd4', 'dxe4', 'f3', 'e5', 'Nc3'],
        choices: [
          {move: 'exd4', weight: 70},
          {move: 'exf3', weight: 30},
        ],
      },
      {
        line: ['e4', 'd5', 'e5'],
        choices: [{move: 'c5', weight: 100}],
      },

      // Black — vs. non-1. e4 (100% Classical Dutch)
      {
        line: ['d4'],
        choices: [{move: 'f5', weight: 100}],
      },
      {
        line: ['c4'],
        choices: [{move: 'f5', weight: 100}],
      },
      {
        line: ['Nf3'],
        choices: [{move: 'f5', weight: 100}],
      },
      {
        line: ['g3'],
        choices: [{move: 'f5', weight: 100}],
      },
      {
        line: ['b3'],
        choices: [{move: 'f5', weight: 100}],
      },
      // Smart anti-fianchetto move order (...d6 before ...Nf6)
      {
        line: ['b3', 'f5', 'Bb2'],
        choices: [{move: 'd6', weight: 100}],
      },
      {
        line: ['Nf3', 'f5', 'b3'],
        choices: [{move: 'd6', weight: 100}],
      },
      {
        line: ['d4', 'f5', 'b3'],
        choices: [{move: 'd6', weight: 100}],
      },
      {
        line: ['c4', 'f5', 'b3'],
        choices: [{move: 'd6', weight: 100}],
      },
      // Staunton Gambit acceptance (after 1. d4 f5 2. e4)
      {
        line: ['d4', 'f5', 'e4'],
        choices: [{move: 'fxe4', weight: 100}],
      },
      // Classical Dutch follow-ups
      {
        line: ['d4', 'f5', 'c4'],
        choices: [{move: 'Nf6', weight: 100}],
      },
      {
        line: ['d4', 'f5', 'c4', 'Nf6', 'Nf3'],
        choices: [{move: 'e6', weight: 100}],
      },
      {
        line: ['d4', 'f5', 'c4', 'Nf6', 'g3'],
        choices: [{move: 'e6', weight: 100}],
      },
      {
        line: ['d4', 'f5', 'c4', 'Nf6', 'Nc3'],
        choices: [{move: 'e6', weight: 100}],
      },
      {
        line: ['d4', 'f5', 'c4', 'Nf6', 'Nf3', 'e6', 'Bg5'],
        choices: [
          {move: 'Bb4+', weight: 70},
          {move: 'Be7', weight: 30},
        ],
      },
      {
        line: ['d4', 'f5', 'c4', 'Nf6', 'g3', 'e6', 'Bg2'],
        choices: [{move: 'Be7', weight: 100}],
      },
      {
        line: ['d4', 'f5', 'Nf3'],
        choices: [{move: 'Nf6', weight: 100}],
      },
      {
        line: ['d4', 'f5', 'Nf3', 'Nf6', 'e3'],
        choices: [{move: 'e6', weight: 100}],
      },
      {
        line: ['d4', 'f5', 'Bf4'],
        choices: [{move: 'Nf6', weight: 100}],
      },
      {
        line: ['d4', 'f5', 'Bg5'],
        choices: [{move: 'h6', weight: 100}],
      },
      {
        line: ['d4', 'f5', 'Bg5', 'h6', 'Bh4'],
        choices: [{move: 'g5', weight: 100}],
      },
      {
        line: ['c4', 'f5', 'Nf3'],
        choices: [{move: 'Nf6', weight: 100}],
      },
      {
        line: ['c4', 'f5', 'd4'],
        choices: [{move: 'Nf6', weight: 100}],
      },
      {
        line: ['Nf3', 'f5', 'd4'],
        choices: [{move: 'Nf6', weight: 100}],
      },
      {
        line: ['g3', 'f5', 'Bg2'],
        choices: [{move: 'Nf6', weight: 100}],
      },
    ],
  },
};

const compiledBookCache = new Map<string, Map<string, OpeningBookChoice[]>>();

/**
 * Lazily compiles a bot's authored SAN opening lines through `chessRules.ts` into
 * a normalized 4-field FEN lookup table (`computePositionKey`).
 * Every move along each line and every candidate choice is legality-verified.
 */
function getCompiledBook(botId: string): Map<string, OpeningBookChoice[]> | null {
  const cached = compiledBookCache.get(botId);
  if (cached) return cached;

  const book = BOT_OPENING_BOOKS[botId as BotId];
  if (!book || book.entries.length === 0) return null;

  const table = new Map<string, OpeningBookChoice[]>();

  for (const entry of book.entries) {
    let state = createStandardGame();
    let validLine = true;

    for (const san of entry.line) {
      const legal = getLegalMovesForState(state, state.turn);
      const matched = matchLegalMove(legal, san);
      if (!matched) {
        validLine = false;
        break;
      }
      state = applyMove(state, matched);
    }

    if (!validLine) continue;

    const legalHere = getLegalMovesForState(state, state.turn);
    const verifiedChoices: OpeningBookChoice[] = [];
    for (const choice of entry.choices) {
      if (!Number.isFinite(choice.weight) || choice.weight <= 0) continue;
      const matched = matchLegalMove(legalHere, choice.move);
      if (matched) {
        verifiedChoices.push({
          move: matched.san,
          weight: choice.weight,
        });
      }
    }

    if (verifiedChoices.length > 0) {
      const key = computePositionKey(state);
      table.set(key, verifiedChoices);
    }
  }

  compiledBookCache.set(botId, table);
  return table;
}

const LLOYD_DUTCH_MOVE1_SET = new Set(['d4', 'c4', 'Nf3', 'g3']);

/**
 * Verifies that playing `2... Nf6` in Lloyd's Dutch Defense does not immediately
 * leave the f6 knight or another Black piece (e.g. the f5 pawn against e4/g4/Bh3/Qd3)
 * hanging or losing material to a lower-value White capture.
 */
function isLloydDutchNf6Safe(
  state: ChessGameState,
  nf6Move: ChessMove,
): boolean {
  const afterNf6 = applyMove(state, nf6Move);

  if (
    isSquareAttacked(afterNf6.board, nf6Move.toRow, nf6Move.toCol, 'white') &&
    !isSquareAttacked(afterNf6.board, nf6Move.toRow, nf6Move.toCol, 'black')
  ) {
    return false;
  }

  const whiteReplies = getLegalMovesForState(afterNf6, 'white');
  for (let i = 0; i < whiteReplies.length; i++) {
    const reply = whiteReplies[i];
    if (reply.isCheckmate) return false;
    if (!reply.isCapture) continue;

    const capturedVal = reply.capturedType
      ? PIECE_VALUE_CP[reply.capturedType]
      : 0;
    const attackerVal = PIECE_VALUE_CP[reply.pieceType];
    if (attackerVal < capturedVal) {
      return false;
    }

    if (!isSquareAttacked(afterNf6.board, reply.toRow, reply.toCol, 'black')) {
      return false;
    }
  }

  return true;
}

/**
 * Scoped Move-2 Dutch Defense fallback strictly for Lloyd (`id: 'lloyd'`).
 * Fires only at `ply === 3` after `1. d4/c4/Nf3/g3 f5 <unlisted White Move 2>`
 * when no explicit book entry matched, returning `Nf6` only if legal and safe.
 */
function lookupLloydDutchMove2Fallback(
  botId: string,
  state: ChessGameState,
  ply: number,
  availableLegal: ReadonlyArray<ChessMove>,
  moveSans?: ReadonlyArray<string>,
): ChessMove | null {
  if (botId !== 'lloyd' || ply !== 3 || state.turn !== 'black') {
    return null;
  }

  const history =
    moveSans && moveSans.length > 0
      ? moveSans
      : state.history.map((h) => h.san);
  if (history.length < 2) return null;

  const firstMove = normalizeSanToken(history[0]);
  const secondMove = normalizeSanToken(history[1]);
  if (!LLOYD_DUTCH_MOVE1_SET.has(firstMove) || secondMove !== 'f5') {
    return null;
  }

  const nf6Move = matchLegalMove(availableLegal, 'Nf6');
  if (!nf6Move) return null;

  return isLloydDutchNf6Safe(state, nf6Move) ? nf6Move : null;
}

/**
 * Looks up a weighted opening-book move for `botId` at `state` and `ply`.
 *
 * Returns `null` immediately if:
 * - `ply >= OPENING_BOOK_MAX_PLY` (12)
 * - `botId` has no opening book configured
 * - the current normalized 4-field FEN (`computePositionKey`) is not in the book
 *   (and no scoped fallback applies, such as Lloyd's safe Move-2 Dutch `...Nf6`)
 * - no book choice matches a currently legal move
 *
 * Otherwise performs weighted random selection across all legal matching choices
 * and returns the exact legal `ChessMove` object ready to apply.
 */
export function lookupOpeningBookMove(
  botId: string,
  state: ChessGameState,
  ply: number,
  legalMoves?: ReadonlyArray<ChessMove>,
  moveSans?: ReadonlyArray<string>,
): ChessMove | null {
  if (!Number.isFinite(ply) || ply < 0 || ply >= OPENING_BOOK_MAX_PLY) {
    return null;
  }

  const table = getCompiledBook(botId);
  if (!table) return null;

  const availableLegal = legalMoves ?? getLegalMovesForState(state, state.turn);
  if (availableLegal.length === 0) return null;

  const key = computePositionKey(state);
  const choices = table.get(key);
  if (!choices || choices.length === 0) {
    return lookupLloydDutchMove2Fallback(
      botId,
      state,
      ply,
      availableLegal,
      moveSans,
    );
  }

  const weightedLegal: Array<{move: ChessMove; weight: number}> = [];
  let totalWeight = 0;

  for (const choice of choices) {
    if (!Number.isFinite(choice.weight) || choice.weight <= 0) continue;
    const matched = matchLegalMove(availableLegal, choice.move);
    if (matched) {
      weightedLegal.push({move: matched, weight: choice.weight});
      totalWeight += choice.weight;
    }
  }

  if (weightedLegal.length === 0 || totalWeight <= 0) return null;
  if (weightedLegal.length === 1) return weightedLegal[0].move;

  let roll = Math.random() * totalWeight;
  for (let i = 0; i < weightedLegal.length; i++) {
    roll -= weightedLegal[i].weight;
    if (roll <= 0) {
      return weightedLegal[i].move;
    }
  }

  return weightedLegal[weightedLegal.length - 1].move;
}
