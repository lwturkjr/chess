export type GlossaryCategory =
  | 'Fundamentals'
  | 'Openings'
  | 'Checkmates'
  | 'Tactics'
  | 'Endgames'
  | 'Strategy';

export const GLOSSARY_CATEGORIES: ReadonlyArray<'All' | GlossaryCategory> = [
  'All',
  'Fundamentals',
  'Openings',
  'Checkmates',
  'Tactics',
  'Endgames',
  'Strategy',
];

export interface GlossaryEntry {
  id: string;
  term: string;
  pronunciation?: string;
  category: GlossaryCategory;
  /** 0 = always unlocked starter entry; 1..12 = unlocked when that chapter has all sub-levels cleared */
  unlockChapter: number;
  definition: string;
  example: string;
  tip: string;
}

export interface NotationSymbolRow {
  symbol: string;
  meaning: string;
  example: string;
  note?: string;
}

export interface NotationDecodedToken {
  token: string;
  meaning: string;
}

export interface NotationExample {
  notation: string;
  label: string;
  tokens: NotationDecodedToken[];
}

export const NOTATION_PIECE_LETTERS: ReadonlyArray<{
  letter: string;
  piece: string;
  note: string;
}> = [
  {letter: 'K', piece: 'King', note: 'Most important piece'},
  {letter: 'Q', piece: 'Queen', note: 'Moves any line'},
  {letter: 'R', piece: 'Rook', note: 'Ranks & files'},
  {letter: 'B', piece: 'Bishop', note: 'Diagonals only'},
  {letter: 'N', piece: 'Knight', note: 'N because K is taken'},
  {letter: '—', piece: 'Pawn', note: 'No letter (e.g. e4)'},
];

export const NOTATION_MOVE_SYMBOLS: ReadonlyArray<NotationSymbolRow> = [
  {
    symbol: 'x',
    meaning: 'Capture',
    example: 'Bxb5, exd5',
    note: 'Pawn captures use its starting file',
  },
  {
    symbol: '+',
    meaning: 'Check',
    example: 'Ne7+',
    note: 'Attacks the enemy King',
  },
  {
    symbol: '#',
    meaning: 'Checkmate',
    example: 'Qh7#',
    note: 'King cannot escape check',
  },
  {
    symbol: 'O-O',
    meaning: 'Kingside Castling',
    example: 'O-O',
    note: 'Short castle (e1→g1, h1→f1)',
  },
  {
    symbol: 'O-O-O',
    meaning: 'Queenside Castling',
    example: 'O-O-O',
    note: 'Long castle (e1→c1, a1→d1)',
  },
  {
    symbol: '=Q',
    meaning: 'Pawn Promotion',
    example: 'a8=Q',
    note: 'Also =R, =B, or =N',
  },
  {
    symbol: 'e.p.',
    meaning: 'En Passant',
    example: 'exd6 e.p.',
    note: 'Capturing a pawn that double-stepped',
  },
  {
    symbol: '1. / 1...',
    meaning: 'Turn Number',
    example: '1. e4  1... e5',
    note: '1. is White; 1... is Black',
  },
  {
    symbol: 'Disambig.',
    meaning: 'Which Identical Piece',
    example: 'Nbd2, Rac1, Rfe1',
    note: 'Adds file (or rank) when two pieces can reach the square',
  },
  {
    symbol: '! / ?!',
    meaning: 'Move Annotations',
    example: 'b6!, Qh5?!',
    note: '! strong move · ?! dubious move',
  },
];

export const NOTATION_EXAMPLES: ReadonlyArray<NotationExample> = [
  {
    notation: '1. e4 e5',
    label: 'Opening Pair',
    tokens: [
      {token: '1.', meaning: 'Move number 1'},
      {token: 'e4', meaning: 'White pawn moves to e4 (no piece letter)'},
      {token: 'e5', meaning: 'Black pawn moves to e5'},
    ],
  },
  {
    notation: '2. Nxe5+',
    label: 'Capture with Check',
    tokens: [
      {token: '2.', meaning: 'Move number 2 (White to move)'},
      {token: 'N', meaning: 'Knight'},
      {token: 'x', meaning: 'captures the piece on'},
      {token: 'e5', meaning: 'square e5'},
      {token: '+', meaning: 'giving check to the Black King'},
    ],
  },
  {
    notation: '4. Qxf7#',
    label: 'Checkmate Finish',
    tokens: [
      {token: '4.', meaning: 'Move number 4 (White to move)'},
      {token: 'Q', meaning: 'Queen'},
      {token: 'x', meaning: 'captures on'},
      {token: 'f7', meaning: 'square f7'},
      {token: '#', meaning: 'delivering checkmate — game over!'},
    ],
  },
];

export const GLOSSARY_ENTRIES: ReadonlyArray<GlossaryEntry> = [
  // ===========================================================================
  // STARTER ENTRIES (Always Unlocked — unlockChapter: 0)
  // ===========================================================================
  {
    id: 'files_ranks_diagonals',
    term: 'Files, Ranks & Diagonals',
    category: 'Fundamentals',
    unlockChapter: 0,
    definition:
      'Files are vertical columns labeled a–h, ranks are horizontal rows numbered 1–8, and diagonals are slanted lines of same-color squares. Every square is named file + rank.',
    example: 'e4 · a1–h8',
    tip: 'Look for the file and rank labels along the board edges before naming a move.',
  },
  {
    id: 'check_and_checkmate',
    term: 'Check & Checkmate',
    category: 'Fundamentals',
    unlockChapter: 0,
    definition:
      'Check (+) means a King is directly under attack and must escape immediately. Checkmate (#) means no legal move can capture the attacker, block the ray, or step to safety.',
    example: 'Ne7+ · Qh7#',
    tip: 'Look for all three check escapes: Capture, Block, or Move the King.',
  },
  {
    id: 'center_squares',
    term: 'Center Squares',
    category: 'Fundamentals',
    unlockChapter: 0,
    definition:
      'The four central squares d4, e4, d5, and e5 form the heart of the chessboard. Pieces positioned in or aiming at the center reach far more squares across both flanks.',
    example: '1. e4 e5 2. d4',
    tip: 'Look for moves that stake a pawn or piece toward d4, e4, d5, or e5 early.',
  },

  // ===========================================================================
  // CHAPTER 1 — BISHOP
  // ===========================================================================
  {
    id: 'diagonal_control',
    term: 'Diagonal Control',
    category: 'Fundamentals',
    unlockChapter: 1,
    definition:
      'Each Bishop travels exclusively on light or dark squares along clear diagonals. Controlling long open diagonals lets Bishops slice through the board from afar.',
    example: 'Bc4 · Bg2',
    tip: 'Look for open diagonals free of your own pawns and matte blocker tiles.',
  },

  // ===========================================================================
  // CHAPTER 2 — ROOK
  // ===========================================================================
  {
    id: 'open_lines_sweeps',
    term: 'Open Lines & Sweeps',
    category: 'Fundamentals',
    unlockChapter: 2,
    definition:
      'Rooks command straight horizontal ranks and vertical files, making crisp 90-degree pivots. Their power peaks on unobstructed lanes with no pieces blocking the sweep.',
    example: 'Re1 · Ra7',
    tip: 'Look for clear straight corridors and pivot squares that align with two targets.',
  },

  // ===========================================================================
  // CHAPTER 3 — QUEEN
  // ===========================================================================
  {
    id: 'queen_mobility',
    term: 'Queen Mobility',
    category: 'Fundamentals',
    unlockChapter: 3,
    definition:
      'Combining Rook and Bishop geometry, the Queen moves any number of clear squares in all 8 directions. Her value comes from connecting distant rays without stranding herself off-line.',
    example: 'Qd5 · Qa8',
    tip: 'Look for chains where each capture opens a straight or diagonal lane to the next target.',
  },

  // ===========================================================================
  // CHAPTER 4 — KNIGHT
  // ===========================================================================
  {
    id: 'knight_leap_parity',
    term: 'Knight Leap & Parity',
    category: 'Fundamentals',
    unlockChapter: 4,
    definition:
      'Knights leap in an L-shape (2 squares one way, 1 square sideways) and jump right over blockers. Every single leap switches the Knight from a light square to a dark square or vice versa.',
    example: 'Nf3 · Nc6',
    tip: 'Look for square color: a Knight always lands on the opposite color from where it started.',
  },

  // ===========================================================================
  // CHAPTER 5 — KING
  // ===========================================================================
  {
    id: 'castling',
    term: 'Castling (O-O / O-O-O)',
    category: 'Fundamentals',
    unlockChapter: 5,
    definition:
      'A once-per-game double move that slides your King two squares toward an unmoved Rook and hops the Rook across. You cannot castle out of, through, or into check.',
    example: 'O-O · O-O-O',
    tip: 'Look for cleared back-rank squares between your unmoved King and Rook.',
  },
  {
    id: 'king_safety',
    term: 'King Safety',
    category: 'Fundamentals',
    unlockChapter: 5,
    definition:
      'Your King cannot step onto any square guarded by an enemy piece. Keeping the King sheltered behind pawns—especially after castling—prevents sudden forcing attacks.',
    example: 'Kg1 · Kf2',
    tip: 'Look for guarded danger zones and capture defenders first to open safe lanes.',
  },

  // ===========================================================================
  // CHAPTER 6 — PAWN
  // ===========================================================================
  {
    id: 'en_passant',
    term: 'En Passant',
    category: 'Fundamentals',
    unlockChapter: 6,
    definition:
      'When an enemy pawn double-steps past your pawn on an adjacent file, you may capture it diagonally onto the skipped square. This special capture is only legal on the very next move.',
    example: 'exd6 e.p.',
    tip: 'Look for enemy pawns leaping two squares directly beside your pawn on rank 5 (or 4).',
  },
  {
    id: 'promotion',
    term: 'Promotion (=Q)',
    category: 'Fundamentals',
    unlockChapter: 6,
    definition:
      'A pawn that reaches the far back rank immediately transforms into a Queen, Rook, Bishop, or Knight on that same move. Most players promote to a Queen (=Q) for maximum power.',
    example: 'a8=Q · e8=Q',
    tip: 'Look for promotion ranks and notice whether another piece (like =N) avoids stalemate or forks.',
  },

  // ===========================================================================
  // CHAPTER 7 — OPENING PRINCIPLES
  // ===========================================================================
  {
    id: 'development',
    term: 'Development',
    category: 'Openings',
    unlockChapter: 7,
    definition:
      'Development means bringing your Knights and Bishops off their starting squares into active positions toward the center. Aim to activate new pieces before launching early Queen raids.',
    example: '1. e4 e5 2. Nf3 Nc6 3. Bc4',
    tip: 'Look for undeveloped minor pieces still resting on the back rank.',
  },
  {
    id: 'tempo',
    term: 'Tempo',
    category: 'Openings',
    unlockChapter: 7,
    definition:
      'A tempo is a single turn of time or initiative on the board. Developing a piece while forcing your opponent to retreat or waste a move gains a valuable tempo.',
    example: '2. Nc3 Qa5',
    tip: 'Look for moves that develop your piece while attacking an exposed enemy piece.',
  },
  {
    id: 'fianchetto',
    term: 'Fianchetto',
    pronunciation: 'fee-ahn-KET-oh',
    category: 'Openings',
    unlockChapter: 7,
    definition:
      'Tucking a Bishop onto b2, g2, b7, or g7 behind a pushed flank pawn so it aims down the board’s longest diagonal. It blends King shelter with long-range central pressure.',
    example: 'g3 → Bg2 · ...g6 → ...Bg7',
    tip: 'Look for the long open diagonal pointing straight through e4/d5 (or e5/d4).',
  },
  {
    id: 'hypermodern_opening',
    term: 'Hypermodern Opening',
    category: 'Openings',
    unlockChapter: 7,
    definition:
      'Instead of occupying the center with pawns on move one, hypermodern setups let the opponent claim space first and pressure it from the flanks with fianchettoed Bishops.',
    example: '1. Nf3 d5 2. g3 · 1... d6 2... g6',
    tip: 'Look for ways to undermine an overextended pawn center once castled safely.',
  },

  // ===========================================================================
  // CHAPTER 8 — CHECKMATE PATTERNS
  // ===========================================================================
  {
    id: 'back_rank_mate',
    term: 'Back Rank Mate',
    category: 'Checkmates',
    unlockChapter: 8,
    definition:
      'A Rook or Queen delivers checkmate on the opponent’s home rank when the King is trapped behind its own wall of pawns with no escape square.',
    example: 'Re8+ Rxe8#',
    tip: 'Look for a castled King hemmed in by unmoved f-, g-, and h-pawns.',
  },
  {
    id: 'ladder_mate',
    term: 'Ladder Mate',
    category: 'Checkmates',
    unlockChapter: 8,
    definition:
      'Two major pieces (R+R or R+Q) take turns sealing off one rank or file and stepping past each other to give check, marching the lone King smoothly to the edge of the board.',
    example: 'Rb6+ · Qa7+ · Rb8#',
    tip: 'Look for one piece guarding the cutoff line while the partner climbs one rank higher.',
  },
  {
    id: 'box_method',
    term: 'Box Method',
    category: 'Checkmates',
    unlockChapter: 8,
    definition:
      'Using a Rook or Queen to draw a shrinking invisible rectangle around the enemy King, cutting off ranks and files step by step until it has nowhere left to hide.',
    example: 'Ra6+ · Qe6+',
    tip: 'Look for quiet moves that tighten the cutoff box without letting the King slip past.',
  },
  {
    id: 'waiting_move',
    term: 'Waiting Move',
    category: 'Checkmates',
    unlockChapter: 8,
    definition:
      'A calm, non-forcing move that passes the turn to your opponent without shrinking their cage prematurely. It forces the enemy King to step into Opposition or toward the edge.',
    example: 'Rb6 · Kh6',
    tip: 'Look for a safe nudge along the Rook’s rank when your Kings sit almost aligned.',
  },
  {
    id: 'knights_move_method',
    term: 'Knight’s Move Method',
    category: 'Checkmates',
    unlockChapter: 8,
    definition:
      'In King + Queen checkmates, keeping your Queen exactly one Knight’s leap away from the enemy King mirrors its steps toward the corner—then stopping once it hits the edge to avoid stalemate.',
    example: 'Qd7 · Qb6',
    tip: 'Look for the L-shaped gap from your Queen to the King, and stop moving her at the edge.',
  },
  {
    id: 'stalemate',
    term: 'Stalemate',
    category: 'Checkmates',
    unlockChapter: 8,
    definition:
      'A position where the player to move is NOT in check yet has zero legal moves anywhere on the board. Stalemate immediately ends the game as a ½–½ draw!',
    example: '½–½ Draw',
    tip: 'Look for an enemy King’s last escape square before pushing close with a Queen or pawn.',
  },

  // ===========================================================================
  // CHAPTER 9 — BASIC TACTICS
  // ===========================================================================
  {
    id: 'hanging_piece',
    term: 'Hanging Piece',
    category: 'Tactics',
    unlockChapter: 9,
    definition:
      'An undefended (or under-defended) piece that can be captured for free or won by piling up with lower-value attackers first.',
    example: 'Bxb5 · Nxe5',
    tip: 'Look for enemy pieces with zero friendly pawns or pieces watching their square.',
  },
  {
    id: 'fork_double_attack',
    term: 'Fork (Double Attack)',
    category: 'Tactics',
    unlockChapter: 9,
    definition:
      'A single piece—often a Knight, Pawn, or Queen—attacks two or more valuable targets at the same time. The opponent can usually save only one.',
    example: 'Ne2+ · e5',
    tip: 'Look for two enemy targets sharing a Knight jump, pawn diagonal, or Queen ray.',
  },
  {
    id: 'absolute_pin',
    term: 'Absolute Pin',
    category: 'Tactics',
    unlockChapter: 9,
    definition:
      'A piece trapped in front of its own King along a Bishop, Rook, or Queen line. Moving it is strictly illegal because it would expose the King to check.',
    example: 'Ba5 · c3',
    tip: 'Look for a frozen pinned piece you can pile up on with a humble pawn.',
  },
  {
    id: 'relative_pin',
    term: 'Relative Pin',
    category: 'Tactics',
    unlockChapter: 9,
    definition:
      'A piece standing in front of a more valuable piece (such as the Queen) rather than the King. Moving it is legal, yet usually loses massive material behind it.',
    example: 'Bg5 · Nd5',
    tip: 'Look for Knights or Bishops screening a Queen behind them on a diagonal or file.',
  },
  {
    id: 'skewer',
    term: 'Skewer',
    category: 'Tactics',
    unlockChapter: 9,
    definition:
      'A reverse pin: a long-range piece attacks a higher-value target in front (like the King or Queen), forcing it to step aside and expose the valuable piece behind it.',
    example: 'Bb7+ Ke3 Bxh1',
    tip: 'Look for a King lined up ahead of a Rook or Queen along a single open ray.',
  },
  {
    id: 'discovered_attack',
    term: 'Discovered Attack',
    category: 'Tactics',
    unlockChapter: 9,
    definition:
      'Moving a front piece out of the way to suddenly reveal a hidden attack from a Bishop, Rook, or Queen standing behind it—creating two simultaneous threats.',
    example: 'Bd4 · Bxb6',
    tip: 'Look for two pieces aligned behind an enemy target along any straight or diagonal line.',
  },
  {
    id: 'discovered_check',
    term: 'Discovered Check',
    category: 'Tactics',
    unlockChapter: 9,
    definition:
      'A devastating discovered attack where the revealed back piece delivers check (+), forcing the enemy King to respond while the moving piece freely attacks or captures a prize.',
    example: '1. Bd4+ Kf8 2. Bxb6',
    tip: 'Look for your own piece masking a Rook, Bishop, or Queen aimed directly at the enemy King.',
  },
  {
    id: 'removing_the_defender',
    term: 'Removing the Defender',
    category: 'Tactics',
    unlockChapter: 9,
    definition:
      'Capturing or chasing away the sole enemy piece guarding a critical piece or mating square, leaving the main target completely helpless on the very next move.',
    example: '1... Bxd3 2. cxd3 Re1#',
    tip: 'Look for a single hardworking piece holding together an entire back rank or tactic.',
  },

  // ===========================================================================
  // CHAPTER 10 — PRACTICAL ENDGAMES
  // ===========================================================================
  {
    id: 'active_king',
    term: 'Active King',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'With Queens and most minor pieces off the board, danger drops sharply—your King transforms from a hidden target into a strong attacking piece marching toward the center.',
    example: 'Kf2 → Ke3 → Kd4',
    tip: 'Look for fast diagonal steps that bring your King closer to enemy pawns.',
  },
  {
    id: 'rule_of_the_square',
    term: 'Rule of the Square',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'A quick mental shortcut: draw a square from a passed pawn to its promotion rank. If the defending King cannot step inside that square on its turn, the pawn promotes unstoppable.',
    example: 'a4–a8 · a4–e8',
    tip: 'Look at the distance from the pawn to rank 8, then count that many files sideways.',
  },
  {
    id: 'opposition',
    term: 'Opposition',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'Two Kings standing face-to-face on the same file or rank with exactly one empty square between them. The side NOT to move holds Opposition and forces the rival King to give way.',
    example: 'Ke5 vs Ke7',
    tip: 'Look to step directly across from the enemy King with one square between you.',
  },
  {
    id: 'passed_pawn',
    term: 'Passed Pawn',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'A pawn with no enemy pawns left on its own file or adjacent files to block or capture it on its march to promotion. Passed pawns tie down whole enemy armies.',
    example: 'a6 → a7 → a8=Q',
    tip: 'Look to advance passed pawns cleanly while your King clears or supports their path.',
  },
  {
    id: 'candidate_pawn',
    term: 'Candidate Pawn',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'In a pawn majority (like 2-on-1), the candidate pawn is the one with no enemy pawn directly ahead of it. Pushing it first creates a clean passed pawn after trades.',
    example: '1. a5 bxa5',
    tip: 'Look for the unopposed pawn in your majority and lead the march with it.',
  },
  {
    id: 'pawn_breakthrough',
    term: 'Pawn Breakthrough',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'A tactical pawn sacrifice (such as breaking through a 3-on-3 pawn wall) that distracts opposing pawns sideways so one lone pawn sprints straight to promotion.',
    example: '1. b6! cxb6 2. c6!',
    tip: 'Look for a middle-pawn sacrifice that forces two defender pawns out of alignment.',
  },
  {
    id: 'luft',
    term: 'Luft',
    pronunciation: 'looft',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'A German chess term meaning “air”: pushing one pawn in front of a castled King (like h3 or g6) to create an escape hatch against surprise back-rank checkmates.',
    example: 'h3 · g6',
    tip: 'Look to give your castled King a breathing square before heavy pieces double on open files.',
  },
  {
    id: 'connected_passed_pawns',
    term: 'Connected Passed Pawns',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'Two passed pawns standing on adjacent files. Advancing them side by side lets each pawn guard the other’s path, overwhelming lone Kings and even Rooks on the 6th rank.',
    example: 'd5–e5 → d6–e6',
    tip: 'Keep the pair marching together rather than pushing one pawn too far ahead alone.',
  },
  {
    id: 'tarrasch_rule',
    term: 'Tarrasch Rule (Rook Behind)',
    pronunciation: 'TAH-rash',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'A classic endgame principle: Rooks belong behind passed pawns—both your own (gaining scope as the pawn advances) and your opponent’s (attacking it actively from afar).',
    example: '1. Rd4 · 1... Rb1',
    tip: 'Avoid placing your Rook passively in front of or beside a passed pawn whenever you can get behind it.',
  },
  {
    id: 'outside_passed_pawn',
    term: 'Outside Passed Pawn',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'A passed pawn located far out on a flank (like the a- or h-file) away from the remaining pawns. It acts as a powerful decoy, dragging the enemy King to the edge so your King can raid the opposite side.',
    example: '1. a6 Kc6 2. Ke5',
    tip: 'Don’t cling to the decoy pawn—trade it to win the enemy King’s position on the main wing.',
  },
  {
    id: 'fox_in_the_chicken_coop',
    term: 'Fox in the Chicken Coop',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'Sneaking your active King straight behind an enemy pawn chain to attack its undefended base, then gobbling every pawn down the line in rapid succession.',
    example: '1. Ke7! 2. Kxf7 3. Kxg6',
    tip: 'Target the lowest undefended pawn at the base of the chain so every capture leads into the next.',
  },
  {
    id: 'cutting_off_the_king',
    term: 'Cutting Off the King',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'Placing your Rook on a vertical file (or horizontal rank) one lane away from the enemy King to build an invisible fence—stranding it far away while your own King escorts a passed pawn to promotion.',
    example: '1. Rf3! · f-file fence',
    tip: 'Look to cut the enemy King off by one file before pushing your passed pawn forward.',
  },
  {
    id: 'active_vs_passive_rooks',
    term: 'Active vs. Passive Rooks',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'In Rook endgames, Rook activity often outweighs a single pawn. Invading the 7th rank or attacking enemy weaknesses paralyzes the opposing Rook into passive defense.',
    example: '1. Rd7! Rb8 4. Rc7!',
    tip: 'Never tie your Rook down babysitting one pawn passively when you can invade the 7th rank.',
  },
  {
    id: 'insufficient_material',
    term: 'Insufficient Material',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'An automatic ½–½ draw when neither side has enough pieces to force checkmate—such as bare Kings, King + Bishop vs. King, or King + Knight vs. King.',
    example: 'K+B vs K · K+N vs K',
    tip: 'Eliminate the opponent’s last pawns on your Bishop’s color first to seal a clean draw.',
  },
  {
    id: 'rook_pawn_draw',
    term: 'Rook-Pawn Draw',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'When an attacking Bishop does not match the color of an a- or h-pawn’s promotion corner, the defending King simply tucks into that corner to hold an unbreakable stalemate draw.',
    example: 'Bf5 + h6 vs Kh8 · ½–½',
    tip: 'Check the corner color against the Bishop’s diagonal—never leave the safe corner square.',
  },
  {
    id: 'key_squares',
    term: 'Key Squares',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'Target squares directly in front of a passed pawn. For a pawn on its 4th rank or earlier, placing your King on any of the 3 squares two ranks ahead guarantees promotion.',
    example: 'd4 pawn → c6, d6, e6',
    tip: 'March your King onto a key square ahead of the pawn instead of rushing the pawn forward.',
  },
  {
    id: 'minor_piece_vs_pawn',
    term: 'Minor Piece vs. Pawn',
    category: 'Endgames',
    unlockChapter: 10,
    definition:
      'A Bishop stops a passed pawn best from a long diagonal eyeing the promotion square; a Knight uses checks to gain tempo and blockade directly in front of the pawn.',
    example: 'Bd4 → h8 · Nc5+ → Nb7',
    tip: 'Give up the Bishop for the promoted pawn if needed—a lone King + Bishop draws.',
  },

  // ===========================================================================
  // CHAPTER 11 — MIDDLEGAME STRATEGY & COMPLEX TACTICS
  // ===========================================================================
  {
    id: 'open_file',
    term: 'Open File',
    category: 'Strategy',
    unlockChapter: 11,
    definition:
      'A vertical file containing zero pawns of either color. Placing Rooks on open files—especially doubled together—creates highways straight into the opponent’s camp.',
    example: 'Rac1 · Rfe1',
    tip: 'Look for pawnless columns to contest first with your idle Rooks.',
  },
  {
    id: 'pig_on_the_7th',
    term: 'Pig on the 7th',
    category: 'Strategy',
    unlockChapter: 11,
    definition:
      'A playful name for invading the opponent’s second rank (rank 7 for White, rank 2 for Black) with Rooks—especially doubled—where they trap the enemy King and gobble pawns.',
    example: 'Rd7 · Re7',
    tip: 'Look for entry squares on the 7th rank that hit unmoved pawns along one sweep.',
  },
  {
    id: 'outpost',
    term: 'Outpost',
    category: 'Strategy',
    unlockChapter: 11,
    definition:
      'A strong forward square (usually on the 4th–6th rank) that cannot be attacked by any enemy pawn. A Knight anchored there and backed by friendly pawns dominates the board.',
    example: '1. Nd5 · 2. c4',
    tip: 'Look for deep squares where enemy pawns on adjacent files have passed or been traded.',
  },
  {
    id: 'pawn_break',
    term: 'Pawn Break',
    category: 'Strategy',
    unlockChapter: 11,
    definition:
      'A deliberate pawn push attacking an enemy pawn chain to open locked files, liberate Bishops, or create weak targets in the center.',
    example: 'c4 · ...c5',
    tip: 'Look at the base of the opponent’s pawn chain for the cleanest lever to crack it open.',
  },
  {
    id: 'good_vs_bad_bishop',
    term: 'Good vs. Bad Bishop',
    category: 'Strategy',
    unlockChapter: 11,
    definition:
      'A “Bad Bishop” is hemmed in by its own pawns sitting on the same color squares, while a “Good Bishop” roams freely between pawns. Trading a bad Bishop improves your position.',
    example: '1. Ba3 Bxa3 2. Nxa3',
    tip: 'Look at which color most of your central pawns sit on to judge your Bishop’s freedom.',
  },
  {
    id: 'overloading',
    term: 'Overloading',
    category: 'Tactics',
    unlockChapter: 11,
    definition:
      'A single defending piece gets assigned two crucial jobs at once—like protecting a loose piece AND stopping back-rank mate. Capturing one target forces it to abandon the other.',
    example: '1. Rxd6 Rxd6 2. Re8#',
    tip: 'Look for defenders stretched thin between two separate threats or mating squares.',
  },
  {
    id: 'deflection_decoy',
    term: 'Deflection & Decoy',
    category: 'Tactics',
    unlockChapter: 11,
    definition:
      'Deflection pulls a key defender away from its duty; Decoy lures a high-value piece (like a King or Queen) onto a bad square straight into a fork, pin, or checkmate.',
    example: '1. Rxf7+! Kxf7 2. Nd6+',
    tip: 'Look for forcing sacrifices that drag an enemy King onto a forkable square.',
  },
  {
    id: 'zwischenzug',
    term: 'Zwischenzug',
    pronunciation: 'TSVISH-en-tsoog',
    category: 'Tactics',
    unlockChapter: 11,
    definition:
      'A German term for an “in-between move”: slipping in an unexpected forcing check or threat before making an expected recapture, gaining crucial material or initiative.',
    example: '1. Rxe8+! Rxe8 2. Bxd5',
    tip: 'Look for checks, captures, and major threats before automatically recapturing.',
  },
  {
    id: 'greek_gift_sacrifice',
    term: 'Greek Gift Sacrifice',
    category: 'Tactics',
    unlockChapter: 11,
    definition:
      'A classic attacking sacrifice (Bxh7+! for White or ...Bxh2+! for Black) that shatters a castled King’s pawn shield so Knight + Queen surge in for checkmate.',
    example: '1. Bxh7+! Kxh7 2. Ng5+',
    tip: 'Look for Bishop + Knight + Queen aimed at h7 with no enemy Knight guarding f6.',
  },
  {
    id: 'simplification',
    term: 'Simplification',
    category: 'Strategy',
    unlockChapter: 11,
    definition:
      'Trading equal pieces—especially Queens—when you are ahead in material. Fewer pieces drastically reduce enemy counterplay and make winning the endgame smooth.',
    example: '1. Qxd6 cxd6 2. Rfe1',
    tip: 'Look for safe equal swaps whenever you hold an extra piece or decisive pawn lead.',
  },

  // ===========================================================================
  // CHAPTER 12 — THE OPENING REPERTOIRE
  // ===========================================================================
  {
    id: 'gambit',
    term: 'Gambit',
    category: 'Openings',
    unlockChapter: 12,
    definition:
      'An opening sacrifice of a pawn (or piece) early in the game to gain rapid development, open attacking lines, or seize a sharp tactical trap.',
    example: '1. d4 e5 · 3. c4 e6',
    tip: 'Look at what compensation (open files, tempo, King threats) the sacrificed pawn buys.',
  },
  {
    id: 'trap_and_refutation',
    term: 'Trap & Refutation',
    category: 'Openings',
    unlockChapter: 12,
    definition:
      'An opening trap tempts the opponent into a natural-looking blunder; a refutation is the precise tactical move sequence that punishes a greedy or passive reply.',
    example: '4... d6?! 5. Nxf7',
    tip: 'Look for double-checks, weak f7/f2 squares, and uncastled Kings exposed in the center.',
  },
  {
    id: 'main_line_variation',
    term: 'Main Line & Variation',
    category: 'Openings',
    unlockChapter: 12,
    definition:
      'The Main Line is the most principled, widely played branch of an opening, while Variations explore alternative move orders, sidelines, or sharp tactical deviations.',
    example: '1. e4 e5 2. Nf3 Nc6',
    tip: 'Look to compare how each side’s plan shifts when a single early move order changes.',
  },
  {
    id: 'counterattack',
    term: 'Counterattack',
    category: 'Openings',
    unlockChapter: 12,
    definition:
      'Answering an opponent’s attack not by retreating passively, but by launching an even sharper threat against a vulnerable spot like f2 or their uncastled King.',
    example: '4. Ng5 Bc5! 5. Nxf7 Bxf2+!',
    tip: 'Look for forcing counter-checks when an opponent overextends early on your camp.',
  },

  // ===========================================================================
  // BONUS MODULE — ADVANCED ENDGAMES: WING 1 (unlockChapter: 13)
  // ===========================================================================
  {
    id: 'lucena_position',
    term: 'Lucena Position ("Building the Bridge")',
    category: 'Endgames',
    unlockChapter: 13,
    definition:
      'The fundamental winning method in Rook + Pawn vs. Rook when your King blocks your own 7th-rank pawn. Kick the enemy King away, lift your Rook to the 4th rank, march your King out, and block checks with your Rook.',
    example: '1. Re2+ 2. Re4 ... 7. Rc4',
    tip: 'Lift your Rook to the 4th rank before stepping your King out into back-rank checks.',
  },
  {
    id: 'philidor_position',
    term: 'Philidor Position',
    category: 'Endgames',
    unlockChapter: 13,
    definition:
      'The cornerstone drawing defense in Rook vs. Rook + Pawn. Keep your Rook passively on the 3rd/6th rank to wall out the enemy King; the exact moment the pawn advances onto that rank, swing behind it and check endlessly.',
    example: '1... Ra6! 2. e5 Ra1! · ½–½',
    tip: 'Hold Black’s 3rd rank until the pawn pushes—then race straight behind it for relentless checks.',
  },
];

export const TOTAL_GLOSSARY_COUNT = GLOSSARY_ENTRIES.length;

export function isGlossaryEntryUnlocked(
  entry: GlossaryEntry,
  completedChapterIds: ReadonlySet<number>,
  unlockAll: boolean,
): boolean {
  if (entry.unlockChapter === 0) return true;
  if (unlockAll) return true;
  return completedChapterIds.has(entry.unlockChapter);
}

/** Returns IDs of all entries genuinely unlocked by chapter completion (ignores debug unlockAll). */
export function getRealUnlockedGlossaryIds(
  completedChapterIds: ReadonlySet<number>,
): string[] {
  return GLOSSARY_ENTRIES.filter(
    (entry) =>
      entry.unlockChapter === 0 || completedChapterIds.has(entry.unlockChapter),
  ).map((entry) => entry.id);
}

/** Returns glossary entries unlocked strictly by completing a chapter for the first time. */
export function getNewlyUnlockedGlossaryEntries(
  prevCompletedChapterIds: ReadonlySet<number>,
  nextCompletedChapterIds: ReadonlySet<number>,
): GlossaryEntry[] {
  return GLOSSARY_ENTRIES.filter(
    (entry) =>
      entry.unlockChapter > 0 &&
      !prevCompletedChapterIds.has(entry.unlockChapter) &&
      nextCompletedChapterIds.has(entry.unlockChapter),
  );
}

/** Counts genuinely unlocked entries not yet seen by the player (starter entries excluded by default until first chapter unlocks). */
export function getUnseenGlossaryCount(
  completedChapterIds: ReadonlySet<number>,
  seenGlossaryIds: ReadonlyArray<string> | undefined,
): number {
  const seen = new Set(seenGlossaryIds ?? []);
  return GLOSSARY_ENTRIES.filter(
    (entry) =>
      entry.unlockChapter > 0 &&
      completedChapterIds.has(entry.unlockChapter) &&
      !seen.has(entry.id),
  ).length;
}

// =============================================================================
// LIGHTWEIGHT ALGEBRAIC CHESS NOTATION DECODER (Post-Level Breakdown)
// =============================================================================

const SAN_PIECE_NAMES: Record<string, string> = {
  K: 'King',
  Q: 'Queen',
  R: 'Rook',
  B: 'Bishop',
  N: 'Knight',
};

export interface DecodedNotationEntry {
  /** Raw algebraic notation string (e.g. "Bxc4", "Qxf7#", "O-O") */
  san: string;
  /** Optional display label with move number (e.g. "4. Qxf7#", "2... Nxc3") */
  displayLabel: string;
  /** Concise plain-English meaning */
  explanation: string;
  /** Priority score for picking the single most instructive featured move */
  priority: number;
}

/**
 * Decodes standard algebraic chess notation into calm, concise plain English.
 * Handles piece letters (K, Q, R, B, N, pawn), file/rank disambiguation
 * (Rac1, Nbd2, R1e4), castling (O-O, O-O-O), captures (x), en passant (e.p.),
 * promotions (=Q/=R/=B/=N), checks (+), and checkmates (#).
 */
export function decodeAlgebraicMove(rawSan: string): string {
  let s = rawSan.trim();
  if (!s) return '';

  // Strip optional leading move number prefix (e.g. "4. ", "9... ")
  s = s.replace(/^\d+\.{1,3}\s*/, '').trim();

  // Strip move-quality annotations (e.g. "!", "?", "?!", "!?")
  s = s.replace(/[!?]+$/g, '').trim();

  // Extract trailing en passant marker (e.p.)
  let isEnPassant = false;
  if (/\s*e\.p\.$/i.test(s)) {
    isEnPassant = true;
    s = s.replace(/\s*e\.p\.$/i, '').trim();
  }

  // Extract trailing check (+) or checkmate (#)
  let checkSuffix = '';
  if (s.endsWith('#')) {
    checkSuffix = ', checkmate!';
    s = s.slice(0, -1).trim();
  } else if (s.endsWith('+')) {
    checkSuffix = ', check';
    s = s.slice(0, -1).trim();
  }

  // Handle Castling (letter O or digit 0)
  if (/^(?:O|0)-(?:O|0)-(?:O|0)$/i.test(s)) {
    return `Castle queenside${checkSuffix}`;
  }
  if (/^(?:O|0)-(?:O|0)$/i.test(s)) {
    return `Castle kingside${checkSuffix}`;
  }

  // Extract promotion suffix (=Q, =R, =B, =N)
  let promoName = '';
  const promoMatch = s.match(/=([QRBN])$/);
  if (promoMatch) {
    promoName = SAN_PIECE_NAMES[promoMatch[1]] ?? promoMatch[1];
    s = s.slice(0, -promoMatch[0].length);
  }

  // Parse piece letter, optional disambiguators, capture 'x', and destination square
  const match = s.match(/^([KQRBN])?([a-h])?([1-8])?(x)?([a-h][1-8])$/);
  if (!match) {
    return `${s}${promoName ? `, promotes to ${promoName}` : ''}${isEnPassant ? ' en passant' : ''}${checkSuffix}`;
  }

  const [, pieceLetter, fileDisambig, rankDisambig, captureFlag, dest] = match;
  const isCapture = Boolean(captureFlag);

  let actor: string;
  if (pieceLetter) {
    const pieceName = SAN_PIECE_NAMES[pieceLetter] ?? pieceLetter;
    if (fileDisambig && rankDisambig) {
      actor = `${fileDisambig}${rankDisambig} ${pieceName}`;
    } else if (fileDisambig) {
      actor = `${fileDisambig}-file ${pieceName}`;
    } else if (rankDisambig) {
      actor = `rank-${rankDisambig} ${pieceName}`;
    } else {
      actor = pieceName;
    }
  } else {
    actor = fileDisambig ? `${fileDisambig}-pawn` : 'Pawn';
  }

  const action = isCapture ? `captures on ${dest}` : `to ${dest}`;
  const epText = isEnPassant ? ' en passant' : '';
  const promoText = promoName ? `, promotes to ${promoName}` : '';

  return `${actor} ${action}${epText}${promoText}${checkSuffix}`;
}

/** Computes a pedagogical priority score so special moves surface naturally in the collapsed strip. */
export function getMoveInstructionPriority(san: string): number {
  const clean = san.trim().replace(/^\d+\.{1,3}\s*/, '');
  if (clean.includes('#')) return 80;
  if (/e\.p\./i.test(clean)) return 75;
  if (/=[QRBN]/.test(clean)) return 70;
  if (/^(?:O|0)-(?:O|0)(?:-(?:O|0))?[+#!?]*$/i.test(clean)) return 65;
  if (/^[KQRBN](?:[a-h][1-8]|[a-h]|[1-8])x?[a-h][1-8]/.test(clean)) return 55;
  if (clean.includes('+')) return 50;
  if (clean.includes('x')) return 40;
  return 10;
}

export function buildDecodedNotationList(
  moves: ReadonlyArray<{san: string; displayLabel?: string}>,
): DecodedNotationEntry[] {
  return moves
    .map((m, idx) => {
      const cleanSan = m.san.trim().replace(/^\d+\.{1,3}\s*/, '');
      return {
        san: cleanSan,
        displayLabel: m.displayLabel ?? `${idx + 1}. ${cleanSan}`,
        explanation: decodeAlgebraicMove(cleanSan),
        priority: getMoveInstructionPriority(cleanSan),
      };
    })
    .filter((entry) => entry.san.length > 0);
}

/**
 * Picks the single most instructive move from a completed level:
 * prefers checkmate (#), en passant (e.p.), promotion (=Q), castling (O-O/O-O-O),
 * disambiguated moves (Rac1/Nbd2), checks (+), captures (x), or the finishing move.
 * Ties favor the latest (finishing) move.
 */
export function pickFeaturedDecodedMove(
  entries: ReadonlyArray<DecodedNotationEntry>,
): DecodedNotationEntry | null {
  if (entries.length === 0) return null;
  let best = entries[entries.length - 1];
  for (let i = entries.length - 2; i >= 0; i--) {
    const candidate = entries[i];
    if (candidate.priority > best.priority) {
      best = candidate;
    }
  }
  return best;
}

// =============================================================================
// CONTEXTUAL POST-LEVEL PRACTICAL CHESS HABITS (Deduplicated Canonical Library)
// =============================================================================

export type PracticalTipCategory =
  | 'basics'
  | 'opening'
  | 'checkmate'
  | 'tactics'
  | 'strategy'
  | 'endgame'
  | 'mindset';

interface PracticalTipEntry {
  text: string;
  category: PracticalTipCategory;
}

/**
 * Single canonical source of truth for every post-level practical tip.
 * Every text string appears strictly once across the entire library (pinned
 * stage tips, chapter pools, and the Mindset & Psychology pool).
 */
const PRACTICAL_TIP_LIBRARY: Record<string, PracticalTipEntry> = {
  // --- Stage-Pinned Tips (12 unique entries) ---
  pinned_8_1: {
    text: "Give your castled King 'luft' (like h3) to prevent back-rank mates.",
    category: 'checkmate',
  },
  pinned_9_1: {
    text: 'Loose pieces drop off—always scan for undefended targets.',
    category: 'tactics',
  },
  pinned_10_1: {
    text: 'In the endgame, the King stops hiding and becomes a fighter.',
    category: 'endgame',
  },
  pinned_10_2: {
    text: 'Check the Rule of the Square before racing a pawn against a King.',
    category: 'endgame',
  },
  pinned_10_3: {
    text: 'Lead with your King in pawn endgames—Opposition wins the promotion race.',
    category: 'endgame',
  },
  pinned_10_4: {
    text: 'Opposition and stalemate tricks can save a tough pawn endgame.',
    category: 'endgame',
  },
  pinned_10_8: {
    text: "An outside passed pawn is a decoy—trade it for the enemy King's position.",
    category: 'endgame',
  },
  pinned_10_9: {
    text: 'Aim your invading King at the undefended base of the enemy pawn chain.',
    category: 'endgame',
  },
  pinned_10_14: {
    text: 'An active Rook dominates—never tie it down babysitting a single pawn if you can invade.',
    category: 'endgame',
  },
  pinned_10_rook_pawn_draw: {
    text: 'A wrong-color Bishop cannot force your King out of the rook-pawn corner.',
    category: 'endgame',
  },
  pinned_10_key_squares: {
    text: 'Reach a key square two ranks ahead of your pawn before pushing it.',
    category: 'endgame',
  },
  pinned_10_hold_two: {
    text: 'Fix two enemy pawns with one push before they can create a passer.',
    category: 'endgame',
  },
  pinned_10_insufficient: {
    text: 'Capture the opponent’s last pawns on your Bishop’s color first to secure a draw.',
    category: 'endgame',
  },
  pinned_10_avoid_stalemate: {
    text: 'Give safe checks when winning big—never rush into an accidental stalemate.',
    category: 'endgame',
  },
  pinned_10_bishop_vs_pawn: {
    text: 'Aim your Bishop at the promotion square from a long diagonal to stop flank runners.',
    category: 'endgame',
  },
  pinned_10_knight_vs_pawn: {
    text: 'Buy tempo with Knight checks, blockade in front, and hold the promotion lane.',
    category: 'endgame',
  },
  pinned_11_8: {
    text: 'Look for an in-between move before automatically recapturing.',
    category: 'tactics',
  },
  pinned_11_10: {
    text: 'When ahead, trade pieces, not pawns.',
    category: 'strategy',
  },
  pinned_12_1: {
    text: "Don't play hope chess—always calculate your opponent's best reply.",
    category: 'tactics',
  },
  pinned_12_2: {
    text: 'Know the refutation before sacrificing early on f7.',
    category: 'opening',
  },
  pinned_12_3: {
    text: 'Meet an aggressive opening attack with sharp counter-threats.',
    category: 'opening',
  },
  pinned_12_4: {
    text: 'Develop safely and question early gambit pawns before grabbing them.',
    category: 'opening',
  },
  pinned_ae_1: {
    text: 'Cutting off the enemy King by one file can strand them for the entire endgame.',
    category: 'endgame',
  },
  pinned_ae_2: {
    text: 'In Lucena, lift your Rook to the 4th rank before marching your King out into checks.',
    category: 'endgame',
  },
  pinned_ae_3: {
    text: "In Philidor, hold Black's 3rd rank until the pawn pushes—then swing behind and check nonstop.",
    category: 'endgame',
  },

  // --- Mindset & Psychology Pool (8 unique entries) ---
  mindset_rating: {
    text: "Don't play the rating, play the position.",
    category: 'mindset',
  },
  mindset_better_move: {
    text: 'When you see a good move, look for a better one.',
    category: 'mindset',
  },
  mindset_threat_execution: {
    text: 'The threat is often stronger than the execution.',
    category: 'mindset',
  },
  mindset_tilt: {
    text: "One blunder doesn't end the game; tilting after it does.",
    category: 'mindset',
  },
  mindset_never_resign: {
    text: 'Never resign early—make your opponent prove the win.',
    category: 'mindset',
  },
  mindset_least_wants: {
    text: 'Play the move your opponent least wants to see.',
    category: 'mindset',
  },
  mindset_exceptions: {
    text: 'Every chess rule has an exception—the board always has the final say.',
    category: 'mindset',
  },
  mindset_opponent_time: {
    text: "Think on your opponent's time, not just your own.",
    category: 'mindset',
  },

  // --- Blunder Checks & Tactics (8 unique entries) ---
  tactics_ask_threat: {
    text: 'Before every move, ask: What is my opponent threatening?',
    category: 'tactics',
  },
  tactics_free_piece_trap: {
    text: "If a 'free' piece looks too good to be true, check for a trap.",
    category: 'tactics',
  },
  tactics_purposeful_check: {
    text: "Don't give a check just because you can—make sure it has a purpose.",
    category: 'tactics',
  },
  tactics_keep_tension: {
    text: 'To take is often a mistake; keep the tension unless trading helps you.',
    category: 'tactics',
  },
  tactics_pause_three_seconds: {
    text: "Pause three seconds before playing an 'obvious' move.",
    category: 'tactics',
  },
  tactics_cct: {
    text: 'Checks, Captures, Threats—scan forcing moves first on every turn.',
    category: 'tactics',
  },
  tactics_capture_defender: {
    text: 'Before making a capture, ask what your piece was defending.',
    category: 'tactics',
  },
  tactics_counts_matter: {
    text: 'Counts matter: verify attackers vs. defenders before trading.',
    category: 'tactics',
  },

  // --- Strategy & Piece Activity (8 unique entries) ---
  strategy_knight_rim: {
    text: 'A knight on the rim is dim.',
    category: 'strategy',
  },
  strategy_worst_piece: {
    text: 'Improve your worst-placed piece before launching an attack.',
    category: 'strategy',
  },
  strategy_flank_center: {
    text: 'Meet a flank attack with a counterstrike in the center.',
    category: 'strategy',
  },
  strategy_queens_attack_defend: {
    text: 'Keep the queens on when attacking; trade them off when defending.',
    category: 'strategy',
  },
  strategy_rooks_open_files: {
    text: 'Put your rooks on open files—or files about to open.',
    category: 'strategy',
  },
  strategy_piece_twice: {
    text: "Don't move the same piece twice in the opening without a concrete reason.",
    category: 'opening',
  },
  strategy_invade_7th: {
    text: 'Invade the 7th rank with your Rooks to tie down the enemy King.',
    category: 'strategy',
  },
  strategy_pawn_lever: {
    text: 'A pawn lever cracks open a locked center for your waiting pieces.',
    category: 'strategy',
  },

  // --- Piece Basics, Openings, Checkmates & Endgames (17 unique entries) ---
  basics_bishop_color: {
    text: 'A Bishop always stays on its starting color—pair it with pawns on the opposite color.',
    category: 'basics',
  },
  basics_queen_exposure: {
    text: 'The Queen is powerful, but avoid exposing her to cheaper attacking pieces.',
    category: 'basics',
  },
  basics_knight_parity: {
    text: 'Every Knight jump switches from a light square to a dark square (or back).',
    category: 'basics',
  },
  basics_king_shelter: {
    text: 'Tuck your King away early—save the central march for the endgame.',
    category: 'basics',
  },
  basics_castling: {
    text: 'Castling gets your King safe and wakes up a Rook in one move.',
    category: 'basics',
  },
  basics_pawn_backward: {
    text: "Pawns can't move backward—think twice before pushing them.",
    category: 'basics',
  },
  basics_underpromotion: {
    text: 'When promoting, check whether a Knight or Rook beats a Queen.',
    category: 'basics',
  },
  opening_core: {
    text: 'Fight for the center, develop pieces smoothly, and castle early.',
    category: 'opening',
  },
  opening_knights_first: {
    text: 'Develop Knights before Bishops—Knights have fewer ideal squares.',
    category: 'opening',
  },
  opening_connect_rooks: {
    text: 'Connect your Rooks by developing your minor pieces and castling.',
    category: 'opening',
  },
  opening_f7_f2: {
    text: 'Watch the f7 and f2 squares—they start guarded only by the King.',
    category: 'opening',
  },
  checkmate_cutoff: {
    text: "Cut off the King's escape squares before chasing it with checks.",
    category: 'checkmate',
  },
  checkmate_stalemate_check: {
    text: 'Always check for stalemate before celebrating a winning endgame.',
    category: 'checkmate',
  },
  checkmate_waiting_move: {
    text: 'A quiet waiting move can be stronger than another check.',
    category: 'checkmate',
  },
  endgame_passed_pawns: {
    text: 'Passed pawns must be pushed.',
    category: 'endgame',
  },
  endgame_behind_trade_pawns: {
    text: "When you're behind, trade pawns, not pieces.",
    category: 'endgame',
  },
  endgame_rooks_behind_passed: {
    text: "Rooks belong behind passed pawns—both yours and your opponent's.",
    category: 'endgame',
  },
};

type PracticalTipId = keyof typeof PRACTICAL_TIP_LIBRARY;

const STAGE_PINNED_TIP_IDS: Record<string, PracticalTipId> = {
  '8-1': 'pinned_8_1',
  '9-1': 'pinned_9_1',
  '10-1': 'pinned_10_insufficient',
  '10-2': 'pinned_10_avoid_stalemate',
  '10-3': 'pinned_10_bishop_vs_pawn',
  '10-4': 'pinned_10_knight_vs_pawn',
  '10-5': 'pinned_10_1',
  '10-6': 'pinned_10_2',
  '10-7': 'pinned_10_3',
  '10-8': 'pinned_10_4',
  '10-9': 'pinned_10_rook_pawn_draw',
  '10-11': 'pinned_10_key_squares',
  '10-14': 'pinned_10_8',
  '10-15': 'pinned_10_hold_two',
  '10-16': 'pinned_10_9',
  '10-18': 'endgame_rooks_behind_passed',
  '10-19': 'endgame_rooks_behind_passed',
  '10-20': 'pinned_ae_1',
  '10-21': 'pinned_10_14',
  '11-8': 'pinned_11_8',
  '11-10': 'pinned_11_10',
  '12-1': 'pinned_12_1',
  '12-2': 'pinned_12_2',
  '12-3': 'pinned_12_3',
  '12-4': 'pinned_12_4',
  'AE-1': 'pinned_ae_2',
  'AE-2': 'pinned_ae_3',
};

const MINDSET_TIP_IDS: ReadonlyArray<PracticalTipId> = [
  'mindset_rating',
  'mindset_better_move',
  'mindset_threat_execution',
  'mindset_tilt',
  'mindset_never_resign',
  'mindset_least_wants',
  'mindset_exceptions',
  'mindset_opponent_time',
];

/**
 * Chapter-contextual tip pools referencing canonical tip IDs so zero strings
 * are ever duplicated in the library while shared concepts appear wherever relevant.
 */
const CHAPTER_PRACTICAL_TIP_IDS: Record<number, ReadonlyArray<PracticalTipId>> =
  {
    1: ['basics_bishop_color'],
    2: ['strategy_rooks_open_files'],
    3: ['basics_queen_exposure', 'strategy_queens_attack_defend'],
    4: ['basics_knight_parity', 'strategy_knight_rim'],
    5: ['basics_king_shelter', 'basics_castling'],
    6: ['basics_pawn_backward', 'basics_underpromotion'],
    7: [
      'opening_core',
      'opening_knights_first',
      'strategy_piece_twice',
      'strategy_flank_center',
      'strategy_knight_rim',
      'opening_connect_rooks',
    ],
    8: [
      'checkmate_cutoff',
      'tactics_purposeful_check',
      'checkmate_stalemate_check',
      'checkmate_waiting_move',
      'tactics_cct',
    ],
    9: [
      'tactics_ask_threat',
      'tactics_cct',
      'tactics_free_piece_trap',
      'tactics_purposeful_check',
      'tactics_capture_defender',
      'tactics_counts_matter',
      'tactics_pause_three_seconds',
    ],
    10: [
      'endgame_passed_pawns',
      'endgame_behind_trade_pawns',
      'pinned_11_10',
      'endgame_rooks_behind_passed',
      'pinned_ae_1',
      'pinned_10_14',
    ],
    11: [
      'strategy_rooks_open_files',
      'strategy_invade_7th',
      'strategy_worst_piece',
      'strategy_pawn_lever',
      'strategy_flank_center',
      'strategy_queens_attack_defend',
      'tactics_keep_tension',
      'tactics_ask_threat',
      'tactics_pause_three_seconds',
      'tactics_cct',
    ],
    12: [
      'opening_f7_f2',
      'tactics_free_piece_trap',
      'tactics_ask_threat',
      'tactics_keep_tension',
      'tactics_cct',
      'tactics_pause_three_seconds',
      'strategy_flank_center',
      'strategy_piece_twice',
    ],
    13: [
      'pinned_ae_2',
      'pinned_ae_3',
      'endgame_rooks_behind_passed',
      'endgame_passed_pawns',
      'endgame_behind_trade_pawns',
    ],
    14: [
      'tactics_cct',
      'tactics_ask_threat',
      'tactics_pause_three_seconds',
      'mindset_better_move',
      'mindset_never_resign',
      'mindset_rating',
    ],
  };

/** Starting mindset offset per chapter so early chapters surface all 8 mindset tips with zero repeats. */
const CHAPTER_MINDSET_OFFSET: Record<number, number> = {
  1: 0,
  2: 2,
  3: 4,
  4: 5,
  5: 6,
  6: 1,
  7: 0,
  8: 3,
  9: 4,
  10: 5,
  11: 6,
  12: 0,
  13: 2,
  14: 1,
};

function buildInterleavedTipRotation(
  chapterIds: ReadonlyArray<PracticalTipId>,
  mindsetOffset: number,
  excludeId?: PracticalTipId,
): PracticalTipId[] {
  const uniqueChapter = chapterIds.filter((id) => id !== excludeId);
  const rotatedMindset = MINDSET_TIP_IDS.map(
    (_, idx) => MINDSET_TIP_IDS[(mindsetOffset + idx) % MINDSET_TIP_IDS.length],
  ).filter((id) => id !== excludeId && !uniqueChapter.includes(id));

  // Short chapters (Ch. 1-6): lead with chapter tips, then seamlessly weave Mindset tips
  if (uniqueChapter.length <= 2) {
    return [...uniqueChapter, ...rotatedMindset];
  }

  // Longer chapters (Ch. 7-12): interleave 1 Mindset tip after every 2 chapter tips
  const result: PracticalTipId[] = [];
  let cIdx = 0;
  let mIdx = 0;
  while (cIdx < uniqueChapter.length || mIdx < rotatedMindset.length) {
    for (let k = 0; k < 2 && cIdx < uniqueChapter.length; k++) {
      result.push(uniqueChapter[cIdx++]);
    }
    if (mIdx < rotatedMindset.length) {
      result.push(rotatedMindset[mIdx++]);
    }
  }
  return result;
}

/**
 * Returns one crisp, contextual practical chess habit for the completed level.
 * - Stage-specific pinned tips always lead on first clear (`replayCount === 0`).
 * - Non-pinned stages and replays weave chapter-contextual tips cleanly with
 *   the Mindset & Psychology pool, avoiding back-to-back repeats when `lastTip`
 *   is provided.
 */
export function getPostLevelPracticalTip(
  levelCode: string,
  chapterId: number,
  replayCount = 0,
  lastTip?: string,
): string {
  // Club Readiness (chapterId 14) reuses display codes 12-1..12-8; never pull Opening Repertoire pinned tips!
  const pinnedId =
    chapterId === 14 ? undefined : STAGE_PINNED_TIP_IDS[levelCode];
  if (
    pinnedId &&
    replayCount === 0 &&
    PRACTICAL_TIP_LIBRARY[pinnedId].text !== lastTip
  ) {
    return PRACTICAL_TIP_LIBRARY[pinnedId].text;
  }

  const chapterIds =
    CHAPTER_PRACTICAL_TIP_IDS[chapterId] ?? CHAPTER_PRACTICAL_TIP_IDS[7];
  const mindsetOffset =
    CHAPTER_MINDSET_OFFSET[chapterId] ?? (chapterId * 3) % MINDSET_TIP_IDS.length;

  let rotation: PracticalTipId[];
  let startIdx: number;

  if (pinnedId) {
    // On replay of a pinned stage, rotate smoothly across chapter + mindset tips and cycle back to pinned
    rotation = [
      pinnedId,
      ...buildInterleavedTipRotation(chapterIds, mindsetOffset, pinnedId),
    ];
    startIdx = replayCount % rotation.length;
  } else {
    rotation = buildInterleavedTipRotation(chapterIds, mindsetOffset);
    const parts = levelCode.split('-');
    const subNum = Math.max(1, parseInt(parts[1] ?? '1', 10) || 1);
    // Count only non-pinned preceding stages in this chapter so chapters with
    // early pinned stages (e.g. 10-1..10-4, 12-1..12-4) still lead cleanly with slot 0.
    let precedingNonPinned = 0;
    for (let s = 1; s < subNum; s++) {
      if (!STAGE_PINNED_TIP_IDS[`${chapterId}-${s}`]) {
        precedingNonPinned += 1;
      }
    }
    startIdx = (precedingNonPinned + replayCount) % rotation.length;
  }

  // Avoid showing the exact same tip back-to-back across consecutive level clears
  if (lastTip && rotation.length > 1) {
    for (let step = 0; step < rotation.length; step++) {
      const candidateId = rotation[(startIdx + step) % rotation.length];
      const candidateText = PRACTICAL_TIP_LIBRARY[candidateId].text;
      if (candidateText !== lastTip) {
        return candidateText;
      }
    }
  }

  return PRACTICAL_TIP_LIBRARY[rotation[startIdx]].text;
}

/**
 * Returns a rotating Mindset & Practical Chess Tip for Bot Match-Over screens.
 * Reuses the canonical deduplicated library with zero duplicated strings.
 */
export function getBotMatchMindsetTip(
  matchIndex: number,
  excludeTip?: string,
): string {
  const pool: PracticalTipId[] = [
    ...MINDSET_TIP_IDS,
    'tactics_ask_threat',
    'tactics_pause_three_seconds',
    'tactics_cct',
    'opening_core',
    'basics_castling',
    'endgame_passed_pawns',
  ];
  const start = Math.abs(matchIndex) % pool.length;
  for (let i = 0; i < pool.length; i++) {
    const text = PRACTICAL_TIP_LIBRARY[pool[(start + i) % pool.length]].text;
    if (text !== excludeTip) return text;
  }
  return PRACTICAL_TIP_LIBRARY[pool[start]].text;
}


