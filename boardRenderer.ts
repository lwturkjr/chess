import {
  computeThreatSet,
  isSquareThreatened,
  LegalMove,
  LogicalBoardState,
  SolverMove,
  squareName,
} from './chessEngine';
import {
  CHAPTERS,
  getChapterMeta,
  PieceType,
  PuzzleLevel,
} from './chessLevels';
import {
  drawVectorPieceOnCanvas,
  PieceSetId,
} from './chessPieceSets';
import {
  BACKDROP_THEMES,
  BackdropId,
  BoardPalette,
  BoardPaletteId,
  getConfig,
} from './constants';
import {
  boardToView,
  ChessColor,
  formatOpeningMoveLog,
  getLessonTotalSteps,
  OpeningBoardState,
  OpeningHintRecommendation,
  OpeningLegalMove,
  OpeningLessonSpec,
  OpeningStepContext,
  sqToCoord,
} from './openingEngine';
import {
  AssetMap,
  drawOptimizedAsset,
  drawOptimizedBackground,
} from './assetOptimizer';
import {SpriteAnimationState} from './SpriteRenderer';
import {SpriteRegistry} from './spriteConfigs';

export interface OpeningPieceAnim {
  pieceId: string;
  color: ChessColor;
  piece: PieceType;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  elapsed: number;
  duration: number;
  isKnight: boolean;
  isCapture: boolean;
  fromX?: number;
  fromY?: number;
  startLiftY?: number;
  castleRook?: {
    pieceId: string;
    fromRow: number;
    fromCol: number;
    toRow: number;
    toCol: number;
  };
}

export interface OpeningSnapBackAnim {
  pieceId: string;
  fromX: number;
  fromY: number;
  toRow: number;
  toCol: number;
  elapsed: number;
  duration: number;
  startLiftY: number;
}

export interface OpeningRenderState {
  lesson: OpeningLessonSpec;
  board: OpeningBoardState;
  flipped: boolean;
  selectedSquare: {row: number; col: number} | null;
  selectedLegalMoves: OpeningLegalMove[];
  stepIndex: number;
  branchId?: string;
  completedVariationIds?: string[];
  mistakes: number;
  playerHistoryUci: string[];
  moveAnim: OpeningPieceAnim | null;
  snapBack: OpeningSnapBackAnim | null;
  coachFeedback: {text: string; tone: 'tip' | 'praise' | 'hint'} | null;
  hintRec: OpeningHintRecommendation | null;
  awaitingOpponent: boolean;
  matedKingCoord?: {row: number; col: number} | null;
  stalemateKingCoord?: {row: number; col: number} | null;
  checkedKingCoord?: {row: number; col: number} | null;
  isFreePlayPromotion?: boolean;
}

export interface ActiveMoveAnim {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  piece: PieceType;
  elapsed: number;
  duration: number;
  isKnight: boolean;
  isCapture: boolean;
  fromX?: number;
  fromY?: number;
  startLiftY?: number;
}

export interface SnapBackAnim {
  fromX: number;
  fromY: number;
  elapsed: number;
  duration: number;
  startLiftY: number;
}

export interface IntroEnemyAnim {
  enemyIndex: number;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  elapsed: number;
  duration: number;
}

export interface RippleVfx {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  ttl: number;
  maxTtl: number;
}

export interface ParticleVfx {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  ttl: number;
  maxTtl: number;
}

export interface DragVisualState {
  active: boolean;
  pressed: boolean;
  isTouch: boolean;
  pointerX: number;
  pointerY: number;
  hoverRow: number;
  hoverCol: number;
}

export interface BoardRenderContext {
  level: PuzzleLevel;
  boardState: LogicalBoardState;
  legalMoves: LegalMove[];
  verifiedPar: number;
  movesUsed: number;
  moveLimit: number;
  palette: BoardPalette;
  boardPalette: BoardPaletteId;
  backdropId: BackdropId;
  pieceSet: PieceSetId;
  assets: AssetMap;
  sprites: SpriteRegistry;
  goalAnim: SpriteAnimationState;
  moveAnim: ActiveMoveAnim | null;
  snapBack: SnapBackAnim | null;
  introAnim: IntroEnemyAnim | null;
  drag: DragVisualState;
  hoverTile: {row: number; col: number} | null;
  selectPulse: number;
  cursor: {row: number; col: number; visible: boolean};
  hintMove: SolverMove | null;
  hintBanner: string | null;
  errorTile: {row: number; col: number; ttl: number} | null;
  lastMove: {fromRow: number; fromCol: number; toRow: number; toCol: number} | null;
  lastTrail: {fromRow: number; fromCol: number; toRow: number; toCol: number; ttl: number} | null;
  ripples: RippleVfx[];
  particles: ParticleVfx[];
  time: number;
  assistOn: boolean;
  boardOnly?: boolean;
  opening?: OpeningRenderState | null;
}

export const MOBILE_BOARD_CANVAS_SIZE = 680;

export interface BoardMetrics {
  frameX: number;
  frameY: number;
  frameSize: number;
  gridX: number;
  gridY: number;
  gridSize: number;
  tileSize: number;
}

export function getBoardMetrics(
  boardSize: number,
  boardOnly = false,
): BoardMetrics {
  const frameSize = getConfig('boardSizePx') as number;
  const frameX = boardOnly
    ? (MOBILE_BOARD_CANVAS_SIZE - frameSize) / 2
    : (getConfig('boardOffsetX') as number);
  const frameY = boardOnly
    ? (MOBILE_BOARD_CANVAS_SIZE - frameSize) / 2
    : (getConfig('boardOffsetY') as number);
  const pad = 26;
  const gridSize = frameSize - pad * 2;
  return {
    frameX,
    frameY,
    frameSize,
    gridX: frameX + pad,
    gridY: frameY + pad,
    gridSize,
    tileSize: gridSize / Math.max(1, boardSize),
  };
}

export function tileCenter(
  metrics: BoardMetrics,
  row: number,
  col: number,
): {x: number; y: number} {
  return {
    x: metrics.gridX + (col + 0.5) * metrics.tileSize,
    y: metrics.gridY + (row + 0.5) * metrics.tileSize,
  };
}

const backdropPatternCache = new Map<string, CanvasPattern | null>();

function getBackdropTexturePattern(
  ctx: CanvasRenderingContext2D,
  backdropId: BackdropId,
): CanvasPattern | null {
  if (backdropId === 'warm_studio') return null;
  if (backdropPatternCache.has(backdropId)) {
    return backdropPatternCache.get(backdropId) ?? null;
  }
  if (typeof document === 'undefined') return null;
  const tile = document.createElement('canvas');
  tile.width = 48;
  tile.height = 48;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  const theme = BACKDROP_THEMES[backdropId];
  tctx.clearRect(0, 0, 48, 48);
  tctx.strokeStyle = theme.textureTint;
  tctx.lineWidth = 1;
  if (backdropId === 'sage_linen') {
    for (let i = 0; i < 48; i += 8) {
      tctx.beginPath();
      tctx.moveTo(0, i + 0.5);
      tctx.lineTo(48, i + 0.5);
      tctx.stroke();
      tctx.beginPath();
      tctx.moveTo(i + 0.5, 0);
      tctx.lineTo(i + 0.5, 48);
      tctx.stroke();
    }
  } else if (backdropId === 'walnut_study') {
    for (let i = 0; i < 48; i += 10) {
      tctx.beginPath();
      tctx.moveTo(0, i + 2.5);
      tctx.bezierCurveTo(16, i + 0.5, 32, i + 4.5, 48, i + 2.5);
      tctx.stroke();
    }
  } else {
    tctx.fillStyle = theme.textureTint;
    tctx.fillRect(6, 10, 1.5, 1.5);
    tctx.fillRect(28, 24, 1.5, 1.5);
    tctx.fillRect(40, 6, 1, 1);
    tctx.fillRect(16, 38, 1.5, 1.5);
  }
  const pat = ctx.createPattern(tile, 'repeat');
  backdropPatternCache.set(backdropId, pat);
  return pat;
}

function drawStudioBackdrop(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  backdropId: BackdropId,
  palette: BoardPalette,
  assets: AssetMap,
  boardOnly: boolean,
) {
  if (boardOnly) {
    // Transparent canvas lets the live CSS viewport backdrop wrap seamlessly around the rounded board frame
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    return;
  }

  const theme = BACKDROP_THEMES[backdropId] ?? BACKDROP_THEMES.warm_studio;
  if (theme.usesBakedImage) {
    const bgImg = assets['studio_backdrop_bg'];
    drawOptimizedBackground(
      ctx,
      bgImg,
      canvasWidth,
      canvasHeight,
      palette.backdropFallback,
    );
    ctx.fillStyle = palette.backdropTint;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  } else {
    // Crisp zero-download layered studio backdrop gradient + cached matte weave
    const rad = ctx.createRadialGradient(
      canvasWidth * 0.5,
      canvasHeight * 0.34,
      canvasHeight * 0.08,
      canvasWidth * 0.5,
      canvasHeight * 0.5,
      canvasWidth * 0.72,
    );
    rad.addColorStop(0, theme.canvasCenter);
    rad.addColorStop(0.55, theme.canvasMid);
    rad.addColorStop(1, theme.canvasEdge);
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    const pat = getBackdropTexturePattern(ctx, backdropId);
    if (pat) {
      ctx.save();
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      ctx.restore();
    }
  }

  // Subtle calm perimeter vignette
  const vig = ctx.createRadialGradient(
    canvasWidth / 2,
    canvasHeight / 2,
    canvasHeight * 0.35,
    canvasWidth / 2,
    canvasHeight / 2,
    canvasWidth * 0.65,
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, theme.vignetteColor);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawPieceFallback(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  piece: PieceType,
  isPlayer: boolean,
) {
  const labels: Record<PieceType, string> = {
    pawn: 'P',
    bishop: 'B',
    rook: 'R',
    queen: 'Q',
    knight: 'N',
    king: 'K',
  };
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(4, size * 0.34), 0, Math.PI * 2);
  ctx.fillStyle = isPlayer ? '#F4EFE4' : '#262C36';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = isPlayer ? '#2E7D73' : '#D46552';
  ctx.stroke();
  ctx.fillStyle = isPlayer ? '#1F2A2E' : '#F4EFE4';
  ctx.font = `700 ${Math.round(size * 0.34)}px "Space Grotesk", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labels[piece], cx, cy + 1);
  ctx.restore();
}

function drawBlockerTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tileSize: number,
  assets: AssetMap,
) {
  const img = assets['board_blocker'];
  const ratio = getConfig('assetBoardBlockerAspectRatio') as number;

  // Maintain strict aspect ratio from read_assets_metadata
  const maxW = tileSize * 0.88;
  const maxH = tileSize * 0.84;
  let drawW = maxW;
  let drawH = drawW / Math.max(0.1, ratio);
  if (drawH > maxH) {
    drawH = maxH;
    drawW = drawH * ratio;
  }
  const dx = x + (tileSize - drawW) / 2;
  const dy = y + (tileSize - drawH) / 2 + 2;

  // Subtle recessed shadow under blocker
  ctx.save();
  ctx.fillStyle = 'rgba(18, 24, 28, 0.22)';
  drawRoundedRect(
    ctx,
    x + tileSize * 0.1,
    y + tileSize * 0.14,
    tileSize * 0.8,
    tileSize * 0.78,
    tileSize * 0.14,
  );
  ctx.fill();

  drawOptimizedAsset(ctx, img, dx, dy, drawW, drawH, (c) => {
    c.fillStyle = '#5F6A72';
    drawRoundedRect(
      c,
      x + tileSize * 0.12,
      y + tileSize * 0.12,
      tileSize * 0.76,
      tileSize * 0.76,
      8,
    );
    c.fill();
    c.strokeStyle = '#3B444B';
    c.lineWidth = 2;
    c.stroke();
    c.beginPath();
    c.moveTo(x + tileSize * 0.3, y + tileSize * 0.3);
    c.lineTo(x + tileSize * 0.7, y + tileSize * 0.7);
    c.moveTo(x + tileSize * 0.7, y + tileSize * 0.3);
    c.lineTo(x + tileSize * 0.3, y + tileSize * 0.7);
    c.strokeStyle = 'rgba(255,255,255,0.28)';
    c.stroke();
  });
  ctx.restore();
}

function drawThreatHatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  palette: BoardPalette,
) {
  ctx.save();
  ctx.fillStyle = palette.threatFill;
  ctx.fillRect(x, y, size, size);

  ctx.beginPath();
  ctx.rect(x, y, size, size);
  ctx.clip();

  ctx.strokeStyle = palette.threatStripe;
  ctx.lineWidth = 1.6;
  const step = Math.max(10, Math.round(size / 5));
  for (let d = -size; d < size * 2; d += step) {
    ctx.beginPath();
    ctx.moveTo(x + d, y);
    ctx.lineTo(x + d - size, y + size);
    ctx.stroke();
  }

  // Small accessible shield-cross corner badge
  const bx = x + size - 13;
  const by = y + 13;
  ctx.fillStyle = 'rgba(205, 83, 64, 0.85)';
  ctx.beginPath();
  ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFF5F2';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(bx - 3, by - 3);
  ctx.lineTo(bx + 3, by + 3);
  ctx.moveTo(bx + 3, by - 3);
  ctx.lineTo(bx - 3, by + 3);
  ctx.stroke();
  ctx.restore();
}

function drawHintArrow(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  color: string,
  pulse: number,
) {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) return;
  const angle = Math.atan2(dy, dx);
  const startOffset = Math.min(22, dist * 0.2);
  const endOffset = Math.min(18, dist * 0.2);
  const sx = fromX + Math.cos(angle) * startOffset;
  const sy = fromY + Math.sin(angle) * startOffset;
  const ex = toX - Math.cos(angle) * endOffset;
  const ey = toY - Math.sin(angle) * endOffset;

  ctx.save();
  ctx.globalAlpha = 0.72 + 0.24 * Math.sin(pulse * 5);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  const headLen = 15;
  ctx.beginPath();
  ctx.moveTo(toX - Math.cos(angle) * 8, toY - Math.sin(angle) * 8);
  ctx.lineTo(
    ex - Math.cos(angle - Math.PI / 5) * headLen,
    ey - Math.sin(angle - Math.PI / 5) * headLen,
  );
  ctx.lineTo(
    ex - Math.cos(angle + Math.PI / 5) * headLen,
    ey - Math.sin(angle + Math.PI / 5) * headLen,
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLeftInfoCard(
  ctx: CanvasRenderingContext2D,
  rc: BoardRenderContext,
) {
  const {level, palette, verifiedPar, movesUsed, moveLimit, boardState} = rc;
  const chapter = getChapterMeta(level.chapterId);
  const cardX = 28;
  const cardY = 56;
  const cardW = 304;
  const cardH = 656;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 20);
  ctx.fillStyle = palette.cardBg;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.cardBorder;
  ctx.stroke();

  let y = cardY + 28;
  const padX = cardX + 24;
  const innerW = cardW - 48;

  // Chapter Pill
  drawRoundedRect(ctx, padX, y, innerW, 30, 15);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.fillStyle = chapter.accent;
  ctx.beginPath();
  ctx.arc(padX + 16, y + 15, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '700 13px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.textSecondary;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    `CHAPTER ${chapter.id}  •  ${chapter.name.toUpperCase()}`,
    padX + 29,
    y + 15,
  );
  y += 48;

  // Sub-level Title
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.accentTeal;
  ctx.fillText(`STAGE ${level.code}`, padX, y);
  y += 28;

  ctx.font = '700 28px "Fraunces", Georgia, serif';
  ctx.fillStyle = palette.textPrimary;
  const titleLines = wrapTextLines(ctx, level.title, innerW);
  for (const line of titleLines) {
    ctx.fillText(line, padX, y);
    y += 34;
  }
  y += 8;

  // Objective
  ctx.font = '500 15px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.textSecondary;
  const objLines = wrapTextLines(ctx, level.objective, innerW);
  for (const line of objLines) {
    ctx.fillText(line, padX, y);
    y += 22;
  }
  y += 18;

  // Divider
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(padX, y, innerW, 1);
  y += 22;

  // Moves / Par Telemetry Block
  const movesLeft = Math.max(0, moveLimit - movesUsed);
  ctx.font = '600 12px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.textSecondary;
  ctx.fillText('MOVES USED', padX, y);
  ctx.textAlign = 'right';
  ctx.fillText('OPTIMAL PAR', padX + innerW, y);
  y += 28;

  ctx.textAlign = 'left';
  ctx.font = '700 30px "JetBrains Mono", monospace';
  ctx.fillStyle =
    movesLeft <= 1 ? '#E87361' : movesUsed <= verifiedPar ? palette.textPrimary : palette.accentGold;
  ctx.fillText(`${movesUsed} / ${moveLimit}`, padX, y);

  ctx.textAlign = 'right';
  ctx.fillStyle = palette.accentTeal;
  ctx.fillText(`${verifiedPar}`, padX + innerW, y);
  ctx.textAlign = 'left';
  y += 28;

  // Star Efficiency Thresholds
  const currentStars =
    movesUsed <= verifiedPar ? 3 : movesUsed <= verifiedPar + 1 ? 2 : 1;
  drawRoundedRect(ctx, padX, y, innerW, 44, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.font = '600 13px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.textSecondary;
  ctx.fillText('Current Rating', padX + 14, y + 22);
  ctx.textAlign = 'right';
  ctx.font = '700 18px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.accentGold;
  const starStr = '★'.repeat(currentStars) + '☆'.repeat(3 - currentStars);
  ctx.fillText(starStr, padX + innerW - 14, y + 22);
  ctx.textAlign = 'left';
  y += 60;

  // Remaining Targets
  let remainingTargets = 0;
  for (let i = 0; i < level.enemies.length; i++) {
    if ((boardState.aliveMask & (1 << i)) !== 0) remainingTargets += 1;
  }
  drawRoundedRect(ctx, padX, y, innerW, 44, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.font = '600 13px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.textSecondary;
  ctx.fillText(
    level.mode === 'GOAL' ? 'Goal Ring' : 'Targets Left',
    padX + 14,
    y + 22,
  );
  ctx.textAlign = 'right';
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.textPrimary;
  ctx.fillText(
    level.mode === 'GOAL'
      ? squareName(
          level.goalSquares?.[0]?.row ?? 0,
          level.goalSquares?.[0]?.col ?? 0,
          level.boardSize,
        ).toUpperCase()
      : `${remainingTargets} / ${level.enemies.length}`,
    padX + innerW - 14,
    y + 22,
  );
  ctx.textAlign = 'left';
  y += 64;

  // Rule Tip Box
  const tipBoxY = y;
  const tipLines = wrapTextLines(ctx, level.ruleTip, innerW - 24);
  const tipBoxH = Math.max(76, 36 + tipLines.length * 20);
  drawRoundedRect(ctx, padX, tipBoxY, innerW, tipBoxH, 14);
  ctx.fillStyle = 'rgba(74, 179, 166, 0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(74, 179, 166, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = '700 11px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.accentTeal;
  ctx.fillText('PIECE CRAFT', padX + 12, tipBoxY + 18);
  ctx.font = '500 13px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.textPrimary;
  let ty = tipBoxY + 38;
  for (const line of tipLines) {
    ctx.fillText(line, padX + 12, ty);
    ty += 19;
  }

  // Hint or Assist Status Banner at Bottom of Left Card
  if (rc.hintBanner) {
    const hbY = cardY + cardH - 80;
    drawRoundedRect(ctx, padX, hbY, innerW, 56, 12);
    ctx.fillStyle = 'rgba(230, 184, 92, 0.18)';
    ctx.fill();
    ctx.strokeStyle = palette.accentGold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = '600 13px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#FCE6B4';
    const hLines = wrapTextLines(ctx, rc.hintBanner, innerW - 20);
    let hy = hbY + (hLines.length === 1 ? 28 : 20);
    for (const hl of hLines.slice(0, 2)) {
      ctx.fillText(hl, padX + 10, hy);
      hy += 18;
    }
  } else if (rc.assistOn) {
    const abY = cardY + cardH - 54;
    drawRoundedRect(ctx, padX, abY, innerW, 32, 10);
    ctx.fillStyle = 'rgba(74, 179, 166, 0.16)';
    ctx.fill();
    ctx.font = '600 12px "Space Grotesk", sans-serif';
    ctx.fillStyle = palette.accentTeal;
    ctx.fillText('Assist Active: +2 Bonus Moves', padX + 12, abY + 16);
  }

  ctx.restore();
}

function drawRightDiagramCard(
  ctx: CanvasRenderingContext2D,
  rc: BoardRenderContext,
) {
  const {level, boardState, palette} = rc;
  const cardX = 1044;
  const cardY = 56;
  const cardW = 304;
  const cardH = 312;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 20);
  ctx.fillStyle = palette.cardBg;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.cardBorder;
  ctx.stroke();

  const padX = cardX + 24;
  ctx.font = '700 12px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.textSecondary;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('ACTIVE PIECE PATTERN', padX, cardY + 28);

  const pieceName =
    boardState.playerPiece.charAt(0).toUpperCase() +
    boardState.playerPiece.slice(1);
  ctx.font = '700 22px "Fraunces", Georgia, serif';
  ctx.fillStyle = palette.textPrimary;
  ctx.fillText(pieceName, padX, cardY + 56);

  // Mini active-piece preview badge matching current Piece Set
  const badgeSize = 40;
  const badgeX = cardX + cardW - 24 - badgeSize;
  const badgeY = cardY + 26;
  drawRoundedRect(ctx, badgeX, badgeY, badgeSize, badgeSize, 10);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();
  drawVectorPieceOnCanvas(
    ctx,
    rc.pieceSet,
    boardState.playerPiece,
    'white',
    badgeX + 4,
    badgeY + 4,
    badgeSize - 8,
    badgeSize - 8,
  );

  // Mini 5x5 pattern grid
  const miniSize = 28;
  const gridOriginX = cardX + (cardW - miniSize * 5) / 2;
  const gridOriginY = cardY + 82;
  const cx = 2;
  const cy = 2;

  const isPatternCell = (r: number, c: number): 'center' | 'move' | 'capture' | 'none' => {
    if (r === cy && c === cx) return 'center';
    const dr = r - cy;
    const dc = c - cx;
    const p = boardState.playerPiece;
    if (p === 'pawn') {
      if (dc === 0 && (dr === -1 || dr === -2)) return 'move';
      if (dr === -1 && Math.abs(dc) === 1) return 'capture';
      return 'none';
    }
    if (p === 'bishop') return Math.abs(dr) === Math.abs(dc) ? 'move' : 'none';
    if (p === 'rook') return dr === 0 || dc === 0 ? 'move' : 'none';
    if (p === 'queen')
      return dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc)
        ? 'move'
        : 'none';
    if (p === 'knight')
      return (Math.abs(dr) === 2 && Math.abs(dc) === 1) ||
        (Math.abs(dr) === 1 && Math.abs(dc) === 2)
        ? 'move'
        : 'none';
    if (p === 'king')
      return Math.abs(dr) <= 1 && Math.abs(dc) <= 1 ? 'move' : 'none';
    return 'none';
  };

  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const tx = gridOriginX + c * miniSize;
      const ty = gridOriginY + r * miniSize;
      const isLight = (r + c) % 2 === 0;
      ctx.fillStyle = isLight
        ? 'rgba(241, 238, 230, 0.16)'
        : 'rgba(124, 147, 141, 0.22)';
      ctx.fillRect(tx, ty, miniSize - 1, miniSize - 1);

      const kind = isPatternCell(r, c);
      if (kind === 'center') {
        ctx.fillStyle = palette.accentGold;
        ctx.beginPath();
        ctx.arc(tx + miniSize / 2, ty + miniSize / 2, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'move') {
        ctx.fillStyle = palette.accentTeal;
        ctx.beginPath();
        ctx.arc(tx + miniSize / 2, ty + miniSize / 2, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'capture') {
        ctx.strokeStyle = palette.captureRing;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(tx + miniSize / 2, ty + miniSize / 2, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // Compact Legend
  let ly = gridOriginY + miniSize * 5 + 22;
  const legendItems: Array<{color: string; label: string; ring?: boolean}> = [
    {color: palette.accentTeal, label: 'Legal Move'},
    {color: palette.captureRing, label: 'Capturable Target', ring: true},
  ];
  if (level.threatZonesActive) {
    legendItems.push({color: '#E06452', label: 'Guarded Danger Zone'});
  } else if (level.enPassantIntro) {
    legendItems.push({color: palette.enPassantAccent, label: 'En Passant Square'});
  } else if (level.promotionEnabled) {
    legendItems.push({color: palette.accentGold, label: 'Promotion Rank'});
  }

  ctx.font = '500 13px "Space Grotesk", sans-serif';
  for (const item of legendItems) {
    if (item.ring) {
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(padX + 6, ly, 5.5, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.arc(padX + 6, ly, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = palette.textSecondary;
    ctx.fillText(item.label, padX + 20, ly + 1);
    ly += 22;
  }

  ctx.restore();
}

function drawOpeningLeftInfoCard(
  ctx: CanvasRenderingContext2D,
  rc: BoardRenderContext,
  op: OpeningRenderState,
) {
  const {level, palette} = rc;
  const {lesson, stepIndex, mistakes, board, coachFeedback} = op;
  const chapter = getChapterMeta(level.chapterId);
  const cardX = 28;
  const cardY = 56;
  const cardW = 304;
  const cardH = 656;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 20);
  ctx.fillStyle = palette.cardBg;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.cardBorder;
  ctx.stroke();

  let y = cardY + 26;
  const padX = cardX + 22;
  const innerW = cardW - 44;

  // Chapter Pill
  drawRoundedRect(ctx, padX, y, innerW, 28, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.fillStyle = chapter.accent;
  ctx.beginPath();
  ctx.arc(padX + 15, y + 14, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = '700 11.5px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.textSecondary;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    chapter.id === 12 || chapter.id === 13
      ? `BONUS  •  ${chapter.name.toUpperCase()}`
      : chapter.id === 14
        ? `CHAPTER 12  •  ${chapter.name.toUpperCase()}`
        : `CHAPTER ${chapter.id}  •  ${chapter.name.toUpperCase()}`,
    padX + 27,
    y + 14,
  );
  y += 42;

  // Stage code + Category pill + Playing Side pill
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.accentTeal;
  ctx.fillText(`STAGE ${level.code}`, padX, y);

  const isExam = Boolean(lesson.isExamLesson);
  const isHyper = !isExam && lesson.category === 'Hypermodern';
  const isCastling = !isExam && lesson.category === 'Castling';
  const isMate = !isExam && Boolean(lesson.isCheckmateLesson);
  const isTactics = !isExam && Boolean(lesson.isTacticsLesson);
  const isEndgame = !isExam && Boolean(lesson.isEndgameLesson);
  const isMiddlegame = !isExam && Boolean(lesson.isMiddlegameLesson);
  const isPositional = !isExam && lesson.category === 'Positional';
  const isComplexTactic = !isExam && lesson.category === 'Complex Tactic';
  const isCapstone = !isExam && lesson.category === 'Capstone';
  const isRepertoire = !isExam && Boolean(lesson.isRepertoireLesson);
  const isTrap = !isExam && lesson.category === 'Trap & Attack';
  const isWhiteRep = !isExam && lesson.category === 'White Repertoire';
  const isBlackRep = !isExam && lesson.category === 'Black Repertoire';
  const catLabel = isExam
    ? 'EXAM'
    : isTrap
      ? 'TRAP'
      : isWhiteRep
        ? 'WHITE REP'
        : isBlackRep
          ? 'BLACK REP'
          : lesson.category.toUpperCase();
  ctx.font = '700 10px "Space Grotesk", sans-serif';
  const catW = ctx.measureText(catLabel).width + 16;
  const catX = padX + innerW - catW;
  drawRoundedRect(ctx, catX, y - 10, catW, 20, 10);
  ctx.fillStyle = isExam
    ? 'rgba(230, 184, 92, 0.20)'
    : isHyper || isCapstone || isWhiteRep
      ? 'rgba(216, 162, 58, 0.22)'
      : isBlackRep
        ? 'rgba(130, 168, 206, 0.22)'
        : isComplexTactic || isTrap
          ? 'rgba(217, 107, 82, 0.22)'
          : isPositional || isMiddlegame
            ? 'rgba(169, 135, 224, 0.24)'
            : isEndgame
              ? 'rgba(87, 184, 148, 0.22)'
              : isTactics
                ? 'rgba(110, 156, 232, 0.22)'
                : isCastling || isMate
                  ? 'rgba(217, 107, 82, 0.22)'
                  : 'rgba(74, 179, 166, 0.20)';
  ctx.fill();
  ctx.strokeStyle = isExam
    ? 'rgba(230, 184, 92, 0.55)'
    : isHyper || isCapstone || isWhiteRep
      ? 'rgba(230, 184, 92, 0.55)'
      : isBlackRep
        ? 'rgba(164, 198, 230, 0.58)'
        : isComplexTactic || isTrap
          ? 'rgba(229, 130, 106, 0.58)'
          : isPositional || isMiddlegame
            ? 'rgba(191, 162, 238, 0.62)'
            : isEndgame
              ? 'rgba(116, 212, 176, 0.58)'
              : isTactics
                ? 'rgba(142, 180, 242, 0.58)'
                : isCastling || isMate
                  ? 'rgba(229, 130, 106, 0.58)'
                  : 'rgba(74, 179, 166, 0.50)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = isExam
    ? '#F5D689'
    : isHyper || isCapstone || isWhiteRep
      ? '#F2CB78'
      : isBlackRep
        ? '#D6E8F8'
        : isComplexTactic || isTrap
          ? '#F7B7AB'
          : isPositional || isMiddlegame
            ? '#DFCFFA'
            : isEndgame
              ? '#A9F0D4'
              : isTactics
                ? '#B7D1FA'
                : isCastling || isMate
                  ? '#F7B7AB'
                  : '#8CE0D4';
  ctx.textAlign = 'center';
  ctx.fillText(catLabel, catX + catW / 2, y);
  ctx.textAlign = 'left';
  y += 26;

  // Lesson Title
  const veryLongTitle = lesson.title.length > 32;
  const compactTitle = lesson.title.length > 22;
  ctx.font = veryLongTitle
    ? '700 18.5px "Fraunces", Georgia, serif'
    : compactTitle
      ? '700 21px "Fraunces", Georgia, serif'
      : '700 24px "Fraunces", Georgia, serif';
  ctx.fillStyle = palette.textPrimary;
  const titleLines = wrapTextLines(ctx, lesson.title, innerW).slice(0, 2);
  for (const line of titleLines) {
    ctx.fillText(line, padX, y);
    y += veryLongTitle ? 22 : compactTitle ? 25 : 29;
  }
  y += 4;

  // Playing Side Subtitle (+ active variation tag & completion count on multi-variation drills)
  const activeVar = lesson.variations?.find((v) => v.id === op.branchId);
  const completedIds = op.completedVariationIds ?? [];
  const totalVars = lesson.variations?.length ?? 0;
  const completedVarCount = lesson.variations
    ? lesson.variations.filter((v) => completedIds.includes(v.id)).length
    : 0;
  ctx.font = '600 11.5px "Space Grotesk", sans-serif';
  ctx.fillStyle =
    lesson.playerSide === 'black' ? '#E6B85C' : palette.textSecondary;
  const sideText = activeVar
    ? lesson.playerSide === 'black'
      ? 'Playing Black'
      : 'Playing White'
    : lesson.playerSide === 'black'
      ? 'Playing Black  •  Board Flipped'
      : 'Playing White  •  Full 8×8 Board';
  ctx.fillText(sideText, padX, y);
  if (activeVar) {
    const isVarDone = completedIds.includes(activeVar.id);
    const varBadgeText = `${isVarDone ? '✓ ' : ''}${activeVar.shortLabel ?? activeVar.label}`;
    const countText = `${completedVarCount}/${totalVars}`;
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    const vw = ctx.measureText(varBadgeText).width + 12;
    const cw = totalVars > 1 ? ctx.measureText(countText).width + 10 : 0;
    const gap = totalVars > 1 ? 4 : 0;
    const vx = padX + innerW - vw;
    drawRoundedRect(ctx, vx, y - 9, vw, 18, 9);
    ctx.fillStyle = isVarDone
      ? 'rgba(74, 179, 166, 0.24)'
      : 'rgba(224, 155, 74, 0.22)';
    ctx.fill();
    ctx.strokeStyle = isVarDone
      ? 'rgba(74, 179, 166, 0.72)'
      : 'rgba(224, 155, 74, 0.65)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = isVarDone ? '#C9F7EE' : '#FCE6C4';
    ctx.textAlign = 'center';
    ctx.fillText(varBadgeText, vx + vw / 2, y + 0.5);
    if (totalVars > 1) {
      const cx = vx - gap - cw;
      const allDone = completedVarCount >= totalVars;
      drawRoundedRect(ctx, cx, y - 9, cw, 18, 9);
      ctx.fillStyle = allDone
        ? 'rgba(74, 179, 166, 0.22)'
        : 'rgba(255, 255, 255, 0.08)';
      ctx.fill();
      ctx.strokeStyle = allDone
        ? 'rgba(74, 179, 166, 0.6)'
        : 'rgba(255, 255, 255, 0.18)';
      ctx.stroke();
      ctx.fillStyle = allDone ? '#A6F0E3' : '#CBD6DA';
      ctx.fillText(countText, cx + cw / 2, y + 0.5);
    }
    ctx.textAlign = 'left';
  }
  y += 20;

  // Divider
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(padX, y, innerW, 1);
  y += 18;

  // Step Progress & Mistakes Telemetry
  const stepCtx: OpeningStepContext = {
    stepIndex,
    board,
    playerHistoryUci: op.playerHistoryUci,
    playerSide: lesson.playerSide,
    branchId: op.branchId,
  };
  const activeTotalSteps = getLessonTotalSteps(lesson, stepCtx);
  const displayStep = Math.min(activeTotalSteps, stepIndex + 1);
  ctx.font = '600 11px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.textSecondary;
  ctx.fillText('LESSON STEP', padX, y);
  ctx.textAlign = 'right';
  ctx.fillText('MISTAKES', padX + innerW, y);
  y += 24;

  ctx.textAlign = 'left';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillStyle = palette.accentTeal;
  ctx.fillText(`Step ${displayStep} / ${activeTotalSteps}`, padX, y);

  ctx.textAlign = 'right';
  ctx.fillStyle =
    mistakes === 0
      ? palette.textPrimary
      : mistakes === 1
        ? palette.accentGold
        : '#E87361';
  ctx.fillText(`${mistakes}`, padX + innerW, y);
  ctx.textAlign = 'left';
  y += 22;

  // Current Star Rating Bar
  const currentStars = mistakes === 0 ? 3 : mistakes === 1 ? 2 : 1;
  drawRoundedRect(ctx, padX, y, innerW, 38, 11);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.font = '600 12.5px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.textSecondary;
  ctx.fillText('Current Rating', padX + 12, y + 19);
  ctx.textAlign = 'right';
  ctx.font = '700 17px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.accentGold;
  ctx.fillText(
    '★'.repeat(currentStars) + '☆'.repeat(3 - currentStars),
    padX + innerW - 12,
    y + 19,
  );
  ctx.textAlign = 'left';
  y += 50;

  // Move Notation Strip (Algebraic Notation — cleanly shows the latest 3 lines without overflowing the card)
  const logText = formatOpeningMoveLog(board.moveLog);
  ctx.font = '600 11.5px "JetBrains Mono", monospace';
  const allLogLines = wrapTextLines(ctx, logText, innerW - 22);
  const truncatedLog = allLogLines.length > 3;
  const logLines = allLogLines.slice(-3);
  const logLineStep = logLines.length >= 3 ? 15 : 17;
  const logBoxH = Math.max(46, 25 + logLines.length * logLineStep);
  drawRoundedRect(ctx, padX, y, innerW, logBoxH, 12);
  ctx.fillStyle = 'rgba(18, 24, 28, 0.55)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = '700 10px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.textSecondary;
  ctx.fillText(
    truncatedLog ? 'LATEST MOVES' : 'MOVES PLAYED',
    padX + 11,
    y + 13,
  );
  if (board.moveLog.length > 0) {
    const fullMoves = Math.ceil(board.moveLog.length / 2);
    ctx.textAlign = 'right';
    ctx.font = '700 9.5px "JetBrains Mono", monospace';
    ctx.fillStyle = palette.accentTeal;
    ctx.fillText(
      `${fullMoves} ${fullMoves === 1 ? 'MOVE' : 'MOVES'}`,
      padX + innerW - 11,
      y + 13,
    );
    ctx.textAlign = 'left';
  }
  ctx.font = '600 11.5px "JetBrains Mono", monospace';
  ctx.fillStyle = '#E8EDF0';
  let ly = y + 30;
  for (let li = 0; li < logLines.length; li++) {
    let lineText = logLines[li];
    if (truncatedLog && li === 0) {
      const prefixed = `… ${lineText}`;
      lineText =
        ctx.measureText(prefixed).width <= innerW - 20 ? prefixed : lineText;
    }
    ctx.fillText(lineText, padX + 11, ly);
    ly += logLineStep;
  }
  y += logBoxH + 12;

  // Principle Motto / Core Idea Box (Neutral prompt for untagged Club Readiness exams)
  const activeCoreIdeaText = isExam
    ? `${lesson.playerSide === 'black' ? 'Black' : 'White'} to move. Find the best continuation.`
    : lesson.getCoreIdea
      ? lesson.getCoreIdea(stepCtx)
      : lesson.motto;
  ctx.font = '500 12.5px "Space Grotesk", sans-serif';
  const mottoLines = wrapTextLines(ctx, activeCoreIdeaText, innerW - 22).slice(
    0,
    4,
  );
  const mottoStep = mottoLines.length >= 4 ? 16 : 17.5;
  const mottoH = Math.max(62, 30 + mottoLines.length * mottoStep);
  drawRoundedRect(ctx, padX, y, innerW, mottoH, 13);
  ctx.fillStyle = isExam
    ? 'rgba(230, 184, 92, 0.12)'
    : isHyper || isRepertoire
      ? 'rgba(224, 155, 74, 0.14)'
      : isMiddlegame
        ? 'rgba(169, 135, 224, 0.14)'
        : isEndgame
          ? 'rgba(87, 184, 148, 0.13)'
          : isTactics
            ? 'rgba(110, 156, 232, 0.13)'
            : 'rgba(74, 179, 166, 0.12)';
  ctx.fill();
  ctx.strokeStyle = isExam
    ? 'rgba(230, 184, 92, 0.42)'
    : isHyper || isRepertoire
      ? 'rgba(224, 155, 74, 0.44)'
      : isMiddlegame
        ? 'rgba(191, 162, 238, 0.42)'
        : isEndgame
          ? 'rgba(116, 212, 176, 0.40)'
          : isTactics
            ? 'rgba(142, 180, 242, 0.40)'
            : 'rgba(74, 179, 166, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.font = '700 10.5px "Space Grotesk", sans-serif';
  ctx.fillStyle = isExam
    ? '#F5D689'
    : isHyper || isRepertoire
      ? '#F2CB96'
      : isMiddlegame
        ? '#DFCFFA'
        : isEndgame
          ? '#8CE8C3'
          : isTactics
            ? '#9BC0FA'
            : isMate
              ? '#F2A08D'
              : palette.accentTeal;
  ctx.fillText(
    isExam
      ? 'EXAM PROMPT'
      : isRepertoire
        ? 'CORE IDEA'
        : isPositional
          ? 'POSITIONAL KEY'
          : isComplexTactic
            ? 'COMPLEX TACTIC KEY'
            : isEndgame
              ? 'ENDGAME KEY'
              : isTactics
                ? 'TACTICAL KEY'
                : isMate
                  ? 'CHECKMATE KEY'
                  : 'PRINCIPLE MOTTO',
    padX + 11,
    y + 16,
  );
  ctx.font = '500 12.5px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.textPrimary;
  let my = y + 32;
  for (const line of mottoLines) {
    ctx.fillText(line, padX + 11, my);
    my += mottoStep;
  }
  const mottoBottomY = y + mottoH;

  // Calm Coach Feedback / Praise / Hint Banner anchored cleanly at bottom of Left Card
  if (coachFeedback) {
    ctx.font = '600 12px "Space Grotesk", sans-serif';
    const fbLines = wrapTextLines(ctx, coachFeedback.text, innerW - 22).slice(
      0,
      5,
    );
    const lineStep = fbLines.length >= 4 ? 15.5 : 17;
    const fbH = Math.max(60, 26 + fbLines.length * lineStep + 6);
    const fbY = Math.max(
      mottoBottomY + 10,
      cardY + cardH - fbH - 14,
    );
    const isTip = coachFeedback.tone === 'tip';
    const isPraise = coachFeedback.tone === 'praise';

    drawRoundedRect(ctx, padX, fbY, innerW, fbH, 13);
    ctx.fillStyle = isTip
      ? 'rgba(212, 101, 82, 0.22)'
      : isPraise
        ? 'rgba(74, 179, 166, 0.20)'
        : 'rgba(230, 184, 92, 0.20)';
    ctx.fill();
    ctx.strokeStyle = isTip
      ? '#E57F6C'
      : isPraise
        ? palette.accentTeal
        : palette.accentGold;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '700 10px "Space Grotesk", sans-serif';
    ctx.fillStyle = isTip
      ? '#FFB8AA'
      : isPraise
        ? '#9DF0E4'
        : '#FCE6B4';
    const isStalemateWarning =
      !isExam && isTip && coachFeedback.text.toLowerCase().includes('stalemate');
    ctx.fillText(
      isExam
        ? isTip
          ? 'TRY AGAIN'
          : isPraise
            ? 'GOOD MOVE'
            : 'HINT'
        : isStalemateWarning
          ? 'STALEMATE TRAP'
          : isTip
            ? 'COACH TIP'
            : isPraise
              ? op.stalemateKingCoord
                ? '½–½ DRAW SAVED'
                : isEndgame
                  ? 'GREAT TECHNIQUE'
                  : isTactics
                    ? 'GREAT TACTIC'
                    : isMate || isRepertoire
                      ? 'GOOD MOVE'
                      : 'GOOD PRINCIPLE'
              : 'RECOMMENDED MOVE',
      padX + 11,
      fbY + 14,
    );

    ctx.font = '600 12px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#FAF8F3';
    let fy = fbY + 30;
    for (const fl of fbLines) {
      ctx.fillText(fl, padX + 11, fy);
      fy += lineStep;
    }
  } else if (op.awaitingOpponent) {
    const waitY = cardY + cardH - 52;
    drawRoundedRect(ctx, padX, waitY, innerW, 34, 10);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.font = '600 12px "Space Grotesk", sans-serif';
    ctx.fillStyle = palette.textSecondary;
    ctx.fillText('Opponent responding...', padX + 12, waitY + 17);
  }

  ctx.restore();
}

function drawOpeningRightGuideCard(
  ctx: CanvasRenderingContext2D,
  rc: BoardRenderContext,
  op: OpeningRenderState,
) {
  const {palette} = rc;
  const {lesson, stepIndex} = op;
  const cardX = 1044;
  const cardY = 56;
  const cardW = 304;
  const padX = cardX + 22;
  const innerW = cardW - 44;

  const stepCtx: OpeningStepContext = {
    stepIndex,
    board: op.board,
    playerHistoryUci: op.playerHistoryUci,
    playerSide: lesson.playerSide,
    branchId: op.branchId,
  };
  const activeTotalSteps = getLessonTotalSteps(lesson, stepCtx);
  const activeChecklist = lesson.getChecklist
    ? lesson.getChecklist(stepCtx)
    : lesson.checklist;
  const activePrompt =
    lesson.getStepPrompt?.(stepCtx) ??
    lesson.stepPrompts?.[Math.min(stepIndex, (lesson.stepPrompts?.length ?? 1) - 1)] ??
    null;

  // Map stepIndex to active checklist milestone index (keeps longer sequences compact & readable)
  const activeChecklistIdx = lesson.getChecklistIndex
    ? lesson.getChecklistIndex(stepIndex, stepCtx)
    : stepIndex;

  // Measure checklist & optional step prompt height cleanly so card stays well above corner buttons
  const twoColChecklist = activeChecklist.length >= 9;
  const ultraCompact = activeChecklist.length >= 7;
  const compactChecklist = activeChecklist.length >= 5;
  const singleStepH = ultraCompact ? 22 : compactChecklist ? 26 : 30;
  const multiStepH = ultraCompact ? 29 : compactChecklist ? 34 : 38;
  const twoColRowH = 26;
  let checklistH = 0;
  const checklistLinesList: string[][] = [];
  if (twoColChecklist) {
    const colRows = Math.ceil(activeChecklist.length / 2);
    checklistH = colRows * twoColRowH;
    for (let i = 0; i < activeChecklist.length; i++) {
      checklistLinesList.push([activeChecklist[i]]);
    }
  } else {
    for (let i = 0; i < activeChecklist.length; i++) {
      const active = i === activeChecklistIdx;
      ctx.font = active
        ? '600 12.5px "Space Grotesk", sans-serif'
        : '500 12px "Space Grotesk", sans-serif';
      const lines = wrapTextLines(ctx, activeChecklist[i], innerW - 26).slice(
        0,
        2,
      );
      checklistLinesList.push(lines);
      checklistH += lines.length > 1 ? multiStepH : singleStepH;
    }
  }

  let promptLines: string[] = [];
  let promptBoxH = 0;
  const promptLineStep = compactChecklist ? 15 : 16;
  if (activePrompt) {
    ctx.font = '500 12px "Space Grotesk", sans-serif';
    promptLines = wrapTextLines(ctx, activePrompt, innerW - 22).slice(
      0,
      compactChecklist ? 4 : 5,
    );
    promptBoxH = 24 + promptLines.length * promptLineStep + 8;
  }

  const cardH = activePrompt
    ? Math.max(312, 84 + checklistH + promptBoxH + 82)
    : 312;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 20);
  ctx.fillStyle = palette.cardBg;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.cardBorder;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  ctx.font = '700 11.5px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.textSecondary;
  ctx.fillText('LESSON PLAN', padX, cardY + 28);

  ctx.font = '700 20px "Fraunces", Georgia, serif';
  ctx.fillStyle = palette.textPrimary;
  ctx.fillText(
    lesson.isExamLesson
      ? 'Exam Progress'
      : lesson.isRepertoireLesson
        ? 'Opening Move Order'
        : lesson.category === 'Positional'
          ? 'Positional Goals'
          : lesson.category === 'Complex Tactic'
            ? 'Tactical Goals'
            : lesson.isEndgameLesson
              ? 'Endgame Goals'
              : lesson.isTacticsLesson
                ? 'Tactical Goals'
                : lesson.isCheckmateLesson
                  ? 'Checkmate Goals'
                  : lesson.category === 'Castling'
                    ? 'Castling Goals'
                    : 'Opening Goals',
    padX,
    cardY + 54,
  );

  // Interactive Step Checklist (crisp 2-column grid for 9-10 move sequences so prompt stays well above buttons)
  let cy = cardY + 86;
  if (twoColChecklist) {
    const colW = innerW / 2;
    const colRows = Math.ceil(activeChecklist.length / 2);
    for (let i = 0; i < activeChecklist.length; i++) {
      const colIdx = i < colRows ? 0 : 1;
      const rowIdx = i < colRows ? i : i - colRows;
      const ix = padX + colIdx * colW;
      const iy = cy + rowIdx * twoColRowH;
      const done = i < activeChecklistIdx;
      const active = i === activeChecklistIdx;

      ctx.beginPath();
      ctx.arc(ix + 8, iy, 7, 0, Math.PI * 2);
      if (done) {
        ctx.fillStyle = palette.accentTeal;
        ctx.fill();
        ctx.strokeStyle = '#152422';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(ix + 4.8, iy);
        ctx.lineTo(ix + 7.2, iy + 2.4);
        ctx.lineTo(ix + 11.5, iy - 2.6);
        ctx.stroke();
      } else if (active) {
        ctx.fillStyle = 'rgba(230, 184, 92, 0.24)';
        ctx.fill();
        ctx.strokeStyle = palette.accentGold;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = palette.accentGold;
        ctx.beginPath();
        ctx.arc(ix + 8, iy, 2.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }

      ctx.font = active
        ? '700 11.5px "JetBrains Mono", monospace'
        : '500 11px "JetBrains Mono", monospace';
      ctx.fillStyle = done
        ? '#8CE0D4'
        : active
          ? palette.textPrimary
          : palette.textSecondary;
      ctx.fillText(activeChecklist[i], ix + 20, iy + 0.5);
    }
    cy += colRows * twoColRowH + 2;
  } else {
    for (let i = 0; i < activeChecklist.length; i++) {
      const done = i < activeChecklistIdx;
      const active = i === activeChecklistIdx;

      ctx.beginPath();
      ctx.arc(padX + 9, cy, 8, 0, Math.PI * 2);
      if (done) {
        ctx.fillStyle = palette.accentTeal;
        ctx.fill();
        ctx.strokeStyle = '#152422';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padX + 5.5, cy);
        ctx.lineTo(padX + 8.2, cy + 2.8);
        ctx.lineTo(padX + 13, cy - 3);
        ctx.stroke();
      } else if (active) {
        ctx.fillStyle = 'rgba(230, 184, 92, 0.22)';
        ctx.fill();
        ctx.strokeStyle = palette.accentGold;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = palette.accentGold;
        ctx.beginPath();
        ctx.arc(padX + 9, cy, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.font = active
        ? '600 12.5px "Space Grotesk", sans-serif'
        : '500 12px "Space Grotesk", sans-serif';
      ctx.fillStyle = done
        ? '#8CE0D4'
        : active
          ? palette.textPrimary
          : palette.textSecondary;
      const lines = checklistLinesList[i];
      let lineY = lines.length > 1 ? cy - 6 : cy;
      for (const l of lines) {
        ctx.fillText(l, padX + 24, lineY);
        lineY += 15;
      }
      cy += lines.length > 1 ? multiStepH : singleStepH;
    }
  }

  // Active Step Coaching Prompt Box (when lesson defines stepPrompts)
  if (activePrompt && promptLines.length > 0) {
    const promptY = cy - 4;
    drawRoundedRect(ctx, padX, promptY, innerW, promptBoxH, 12);
    ctx.fillStyle = 'rgba(230, 184, 92, 0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(230, 184, 92, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const stepNum = Math.min(activeTotalSteps, stepIndex + 1);
    ctx.font = '700 10px "Space Grotesk", sans-serif';
    ctx.fillStyle = palette.accentGold;
    ctx.fillText(`STEP ${stepNum} PROMPT`, padX + 11, promptY + 13);

    ctx.font = '500 12px "Space Grotesk", sans-serif';
    ctx.fillStyle = '#F7F4EC';
    let py = promptY + 29;
    for (const pl of promptLines) {
      ctx.fillText(pl, padX + 11, py);
      py += promptLineStep;
    }
  }

  // Divider + Compact Legend at bottom of card
  const divY = cardY + cardH - 76;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(padX, divY, innerW, 1);

  let ly = divY + 20;
  const middlegameLegendLabel =
    lesson.id === '11-1'
      ? 'Highlighted column: Open c-file'
      : lesson.id === '11-2'
        ? 'Highlighted rank: 7th-rank domination'
        : lesson.id === '11-3'
          ? 'Protected outpost badge + pawn links'
          : lesson.id === '11-4'
            ? 'Highlighted tension: Pawn lever break'
            : lesson.id === '11-5'
              ? 'Diagonal highlight: Bishop swap'
              : lesson.id === '11-6'
                ? 'Dashed links: Overloaded Rook'
                : lesson.id === '11-7'
                  ? 'Decoy sacrifice → Royal Fork rays'
                  : lesson.id === '11-9'
                    ? 'Sacrifice h7 → Knight check → Mate'
                    : lesson.id === '11-10'
                      ? 'Open e-file: Simplify & convert'
                      : 'In-between check (Zwischenzug)';
  const tacticsLegendLabel =
    lesson.category === 'Fork'
      ? 'Dashed rays: Fork double-attack'
      : lesson.category === 'Pin'
        ? 'Dashed ray: Pin alignment line'
        : lesson.category === 'Skewer'
          ? 'Dashed ray: Skewer reverse pin'
          : lesson.category === 'Discovered Attack'
            ? 'Dashed rays: Discovery + attack line'
            : 'Dotted link: Key piece defender';
  const endgameLegendLabel = lesson.id === '10-hold-two'
    ? 'Freeze bracket + Rule of the Square'
    : lesson.getSquareOfPawn
      ? 'Shrinking box: Rule of the Square'
      : lesson.id === '10-rook-pawn-draw'
        ? 'Dark h8 corner vs. light-squared Bf5'
        : lesson.id === '10-key-squares'
          ? 'Glowing trio: Key squares c6, d6, e6'
          : lesson.id === '10-insufficient'
            ? 'Clear last pawns → K+B vs. K ½–½'
            : lesson.id === '10-avoid-stalemate'
              ? 'Safe checks → avoid Qf7?? stalemate'
              : lesson.id === '10-bishop-vs-pawn'
                ? 'd4 → h8 long diagonal control ray'
                : lesson.id === '10-knight-vs-pawn'
                  ? 'Check rays + b7 blockade square'
                  : lesson.id === '10-7'
                    ? 'Dashed link: Connected pawn pair'
                    : lesson.id === '10-outside'
                      ? 'a-file decoy pull + kingside raid path'
                      : lesson.id === '10-fox'
                        ? 'Chain targets: Sweep f7 → g6 → h5'
                        : lesson.id === '10-active-rook'
                          ? '7th-rank band + frozen Rb8 link'
                          : lesson.id === '10-8'
                            ? 'Rank 7 cutoff → escort pawn to =Q+'
                            : lesson.id === '10-9'
                              ? 'File highlight: Rook behind pawn'
                              : lesson.id === '10-10'
                                ? 'File highlight: Rook behind + check ray'
                                : lesson.showOppositionCue
                                  ? lesson.winByStalemateDraw
                                    ? 'Hold Opposition → ½–½ Stalemate Draw'
                                    : 'Dashed link: Direct King Opposition'
                                  : 'March King centrally to win material';
  const legendItems: Array<{color: string; label: string; ring?: boolean}> = [
    {color: palette.accentTeal, label: 'Select any of your pieces to move'},
    {
      color: lesson.isRepertoireLesson
        ? '#E09B4A'
        : lesson.isMiddlegameLesson
          ? '#C5A8F2'
          : lesson.isEndgameLesson
            ? '#6ED4AD'
            : lesson.isTacticsLesson
              ? '#8EB4F2'
              : lesson.isCheckmateLesson
                ? '#E88570'
                : palette.accentGold,
      label: lesson.isExamLesson
        ? 'Untagged position — solve it cold!'
        : lesson.isRepertoireLesson
          ? lesson.repertoireWing === 1
            ? 'Sharp trap — watch checkmate (#)!'
            : 'Follow exact repertoire move order'
        : lesson.isMiddlegameLesson
          ? middlegameLegendLabel
          : lesson.isEndgameLesson
            ? lesson.id === 'AE-1'
              ? 'Vertical f-file Rook fence'
              : lesson.id === 'AE-2'
                ? '4th-rank bridge & c4 shield'
                : lesson.id === 'AE-3'
                  ? 'Rank 6 barrier → back-rank checks'
                  : endgameLegendLabel
            : lesson.isTacticsLesson
              ? tacticsLegendLabel
              : lesson.showProtectedStaircaseLink
                ? 'Dashed link: Queen ↔ Rook defense'
                : lesson.showKingBox && lesson.showKnightDistanceCue
                  ? 'King Box + Knight-jump L-guide'
                  : lesson.showKingBox && lesson.showOppositionCue
                    ? 'King Box + Direct Opposition cue'
                    : lesson.showKingBox
                      ? 'Dashed box: Enemy King cut-off zone'
                    : lesson.showKnightDistanceCue
                      ? 'Dotted L-path: Knight’s-move distance'
                      : lesson.isCheckmateLesson
                        ? 'Deliver checkmate (#) to clear stage'
                        : lesson.showFianchettoDiagonals
                          ? 'Fianchetto long diagonal cue'
                          : lesson.castlingCorridor === 'queenside'
                            ? 'O-O-O Castling: King 2 squares left'
                            : 'O-O Castling: King 2 squares right',
      ring: true,
    },
  ];
  ctx.font = '500 12px "Space Grotesk", sans-serif';
  for (const item of legendItems) {
    if (item.ring) {
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(padX + 6, ly, 5, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.arc(padX + 6, ly, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = palette.textSecondary;
    ctx.fillText(item.label, padX + 18, ly + 1);
    ly += 24;
  }

  ctx.restore();
}

function drawOpeningBoardPiece(
  ctx: CanvasRenderingContext2D,
  rc: BoardRenderContext,
  color: ChessColor,
  pieceType: PieceType,
  drawTileX: number,
  drawTileY: number,
  tileSize: number,
  liftY: number,
  scale: number,
  isSelected: boolean,
  isDragging: boolean,
) {
  const {palette} = rc;
  const isWhite = color === 'white';
  const shadowScale = Math.max(0.58, 1 - liftY / 95);

  ctx.save();
  ctx.fillStyle = isDragging
    ? 'rgba(12, 18, 22, 0.34)'
    : 'rgba(12, 16, 20, 0.24)';
  ctx.beginPath();
  ctx.ellipse(
    drawTileX + tileSize / 2,
    drawTileY + tileSize * (isDragging ? 0.9 : 0.87),
    Math.max(4, tileSize * 0.29 * shadowScale),
    Math.max(2, tileSize * 0.095 * shadowScale),
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();

  if (isSelected || isDragging) {
    ctx.strokeStyle = palette.accentTeal;
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(
      drawTileX + tileSize / 2,
      drawTileY + tileSize * (isDragging ? 0.9 : 0.87),
      Math.max(5, tileSize * 0.35),
      Math.max(3, tileSize * 0.12),
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  }
  ctx.restore();

  const vSize = tileSize * 0.88 * scale;
  const vx = drawTileX + (tileSize - vSize) / 2;
  const vy = drawTileY + (tileSize - vSize) / 2 - liftY;
  ctx.save();
  if (isDragging) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 6;
  }
  const drawn = drawVectorPieceOnCanvas(
    ctx,
    rc.pieceSet,
    pieceType,
    color,
    vx,
    vy,
    vSize,
    vSize,
  );
  ctx.restore();
  if (!drawn) {
    drawPieceFallback(
      ctx,
      drawTileX + tileSize / 2,
      drawTileY + tileSize / 2 - liftY,
      tileSize * scale,
      pieceType,
      isWhite,
    );
  }
}

function renderOpeningScene(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  rc: BoardRenderContext,
  op: OpeningRenderState,
) {
  const {level, palette} = rc;
  const {lesson, board, flipped, selectedSquare, selectedLegalMoves} = op;
  const boardOnly = Boolean(rc.boardOnly);
  const metrics = getBoardMetrics(8, boardOnly);
  const {frameX, frameY, frameSize, gridX, gridY, gridSize, tileSize} = metrics;

  // 1. Background
  drawStudioBackdrop(
    ctx,
    canvasWidth,
    canvasHeight,
    rc.backdropId,
    palette,
    rc.assets,
    boardOnly,
  );
  if (!boardOnly) {
    // 2. Side Opening Info & Principle Guide Cards (desktop only)
    drawOpeningLeftInfoCard(ctx, rc, op);
    drawOpeningRightGuideCard(ctx, rc, op);
  }

  // 3. Chessboard Frame
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, frameX, frameY, frameSize, frameSize, 20);
  ctx.fillStyle = palette.frameOuter;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.frameBorder;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(gridX - 1.5, gridY - 1.5, gridSize + 3, gridSize + 3);
  ctx.restore();

  const viewCenter = (bRow: number, bCol: number) => {
    const v = boardToView(bRow, bCol, flipped);
    return tileCenter(metrics, v.vRow, v.vCol);
  };

  // 4. 8x8 Board Squares
  for (let vRow = 0; vRow < 8; vRow++) {
    for (let vCol = 0; vCol < 8; vCol++) {
      const bRow = flipped ? 7 - vRow : vRow;
      const bCol = flipped ? 7 - vCol : vCol;
      const tx = gridX + vCol * tileSize;
      const ty = gridY + vRow * tileSize;
      const isLight = (bRow + bCol) % 2 === 0;
      ctx.fillStyle = isLight ? palette.lightSquare : palette.darkSquare;
      ctx.fillRect(tx, ty, tileSize, tileSize);

      if (
        rc.lastMove &&
        ((bRow === rc.lastMove.fromRow && bCol === rc.lastMove.fromCol) ||
          (bRow === rc.lastMove.toRow && bCol === rc.lastMove.toCol))
      ) {
        ctx.fillStyle = palette.lastMoveTile;
        ctx.fillRect(tx, ty, tileSize, tileSize);
      }

      if (
        selectedSquare &&
        selectedSquare.row === bRow &&
        selectedSquare.col === bCol
      ) {
        ctx.fillStyle = palette.selectedTile;
        ctx.fillRect(tx, ty, tileSize, tileSize);
      }
    }
  }

  const suppressExamCues = Boolean(lesson.isExamLesson);

  // 4b. Subtle Principle Visual Cues: Center Control Box (d4, e4, d5, e5)
  if (!suppressExamCues && lesson.showCenterZone) {
    const cTopLeft = boardToView(flipped ? 4 : 3, flipped ? 4 : 3, flipped);
    const zx = gridX + cTopLeft.vCol * tileSize;
    const zy = gridY + cTopLeft.vRow * tileSize;
    ctx.save();
    ctx.fillStyle = 'rgba(230, 184, 92, 0.08)';
    ctx.fillRect(zx, zy, tileSize * 2, tileSize * 2);
    ctx.strokeStyle = 'rgba(230, 184, 92, 0.58)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(zx + 2, zy + 2, tileSize * 2 - 4, tileSize * 2 - 4);
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 4c. Subtle Principle Visual Cues: Fianchetto Long-Diagonal Lines (b2-g7 / g2-b7)
  if (!suppressExamCues && lesson.showFianchettoDiagonals) {
    const hasB2OrG7Bishop = board.pieces.some(
      (p) =>
        p.type === 'bishop' &&
        ((p.color === 'white' && p.row === 6 && p.col === 1) ||
          (p.color === 'black' && p.row === 1 && p.col === 6)),
    );
    const hasG2OrB7Bishop = board.pieces.some(
      (p) =>
        p.type === 'bishop' &&
        ((p.color === 'white' && p.row === 6 && p.col === 6) ||
          (p.color === 'black' && p.row === 1 && p.col === 1)),
    );
    ctx.save();
    ctx.lineCap = 'round';
    if (hasB2OrG7Bishop) {
      const a = viewCenter(6, 1); // b2
      const b = viewCenter(1, 6); // g7
      ctx.strokeStyle = 'rgba(230, 184, 92, 0.34)';
      ctx.lineWidth = Math.max(8, tileSize * 0.14);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    if (hasG2OrB7Bishop) {
      const a = viewCenter(6, 6); // g2
      const b = viewCenter(1, 1); // b7
      ctx.strokeStyle = 'rgba(74, 179, 166, 0.34)';
      ctx.lineWidth = Math.max(8, tileSize * 0.14);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4d. Subtle Castling Corridor Guide (e1-h1 / e8-h8 for O-O, a1-e1 / a8-e8 for O-O-O)
  if (!suppressExamCues && lesson.castlingCorridor) {
    const homeRow = lesson.playerSide === 'black' ? 0 : 7;
    const kingUnmoved = board.pieces.some(
      (p) =>
        p.color === lesson.playerSide &&
        p.type === 'king' &&
        p.row === homeRow &&
        p.col === 4 &&
        !p.hasMoved,
    );
    if (kingUnmoved) {
      const startCol = lesson.castlingCorridor === 'kingside' ? 4 : 0;
      const spanCols = lesson.castlingCorridor === 'kingside' ? 4 : 5;
      const vStart = boardToView(homeRow, startCol, flipped);
      const vEnd = boardToView(homeRow, startCol + spanCols - 1, flipped);
      const minCol = Math.min(vStart.vCol, vEnd.vCol);
      const laneX = gridX + minCol * tileSize;
      const laneY = gridY + vStart.vRow * tileSize;
      const laneW = spanCols * tileSize;
      ctx.save();
      ctx.fillStyle = 'rgba(230, 184, 92, 0.11)';
      ctx.fillRect(laneX, laneY, laneW, tileSize);
      ctx.strokeStyle = 'rgba(230, 184, 92, 0.62)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.strokeRect(laneX + 2.5, laneY + 2.5, laneW - 5, tileSize - 5);
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // 4e. Checkmate Guide: Protected Staircase Defense Link (8-3 Rook + Queen)
  if (!suppressExamCues && lesson.showProtectedStaircaseLink) {
    const wQueen = board.pieces.find(
      (p) => p.color === 'white' && p.type === 'queen',
    );
    const wRook = board.pieces.find(
      (p) => p.color === 'white' && p.type === 'rook',
    );
    if (wQueen && wRook) {
      const dr = wRook.row - wQueen.row;
      const dc = wRook.col - wQueen.col;
      const isDiagonal = Math.abs(dr) === Math.abs(dc) && dr !== 0;
      const isOrtho = (dr === 0 || dc === 0) && (dr !== 0 || dc !== 0);
      if (isDiagonal || isOrtho) {
        const qa = viewCenter(wQueen.row, wQueen.col);
        const rb = viewCenter(wRook.row, wRook.col);
        ctx.save();
        ctx.strokeStyle = isDiagonal
          ? 'rgba(74, 179, 166, 0.78)'
          : 'rgba(230, 184, 92, 0.78)';
        ctx.lineWidth = 3.2;
        ctx.setLineDash([7, 5]);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(qa.x, qa.y);
        ctx.lineTo(rb.x, rb.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Small endpoint anchor dots
        ctx.fillStyle = isDiagonal ? palette.accentTeal : palette.accentGold;
        ctx.beginPath();
        ctx.arc(qa.x, qa.y, 4.5, 0, Math.PI * 2);
        ctx.arc(rb.x, rb.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // 4f. Checkmate Guide: Shrinking "King Box" Cut-Off Zone (8-4 K+R, 8-5 K+Q)
  if (!suppressExamCues && lesson.showKingBox) {
    const bKing = board.pieces.find(
      (p) => p.color === 'black' && p.type === 'king',
    );
    const cutter = board.pieces.find(
      (p) =>
        p.color === 'white' && (p.type === 'rook' || p.type === 'queen'),
    );
    if (bKing && cutter) {
      // Frame the remaining cut-off ranks above the cutting Rook/Queen
      const maxBoxRow =
        cutter.row > bKing.row
          ? cutter.row - 1
          : Math.max(0, bKing.row);
      const vTopLeft = boardToView(0, 0, flipped);
      const vBottomRight = boardToView(maxBoxRow, 7, flipped);
      const minVRow = Math.min(vTopLeft.vRow, vBottomRight.vRow);
      const maxVRow = Math.max(vTopLeft.vRow, vBottomRight.vRow);
      const boxX = gridX;
      const boxY = gridY + minVRow * tileSize;
      const boxW = 8 * tileSize;
      const boxH = (maxVRow - minVRow + 1) * tileSize;

      ctx.save();
      ctx.fillStyle = 'rgba(74, 179, 166, 0.09)';
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.strokeStyle = 'rgba(74, 179, 166, 0.68)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(boxX + 3, boxY + 3, boxW - 6, boxH - 6);
      ctx.setLineDash([]);

      // Subtle micro-label in top-right of the King Box
      const badgeW = 64;
      const badgeH = 16;
      const bx = boxX + boxW - badgeW - 8;
      const by = boxY + 7;
      drawRoundedRect(ctx, bx, by, badgeW, badgeH, 8);
      ctx.fillStyle = 'rgba(26, 38, 42, 0.78)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(74, 179, 166, 0.55)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.fillStyle = '#9DE6DC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KING BOX', bx + badgeW / 2, by + badgeH / 2 + 0.5);
      ctx.restore();
    }
  }

  // 4g. Checkmate Guide: Dotted L-Shaped Knight-Distance Cue (8-5 transition & 8-6 K+Q Knight's Move)
  if (
    !suppressExamCues &&
    lesson.showKnightDistanceCue &&
    op.stepIndex >= (lesson.knightCueMinStep ?? 0)
  ) {
    const wQueen = board.pieces.find(
      (p) => p.color === 'white' && p.type === 'queen',
    );
    const bKing = board.pieces.find(
      (p) => p.color === 'black' && p.type === 'king',
    );
    if (wQueen && bKing) {
      const dr = bKing.row - wQueen.row;
      const dc = bKing.col - wQueen.col;
      const isKnightDist =
        (Math.abs(dr) === 2 && Math.abs(dc) === 1) ||
        (Math.abs(dr) === 1 && Math.abs(dc) === 2);
      if (isKnightDist) {
        const qa = viewCenter(wQueen.row, wQueen.col);
        const kb = viewCenter(bKing.row, bKing.col);
        // Elbow along the 2-square leg first for a clean right-angle Knight L
        const elbowRow =
          Math.abs(dr) === 2 ? bKing.row : wQueen.row;
        const elbowCol =
          Math.abs(dr) === 2 ? wQueen.col : bKing.col;
        const elbow = viewCenter(elbowRow, elbowCol);

        ctx.save();
        ctx.strokeStyle = 'rgba(230, 184, 92, 0.78)';
        ctx.lineWidth = 3;
        ctx.setLineDash([4, 5]);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(qa.x, qa.y);
        ctx.lineTo(elbow.x, elbow.y);
        ctx.lineTo(kb.x, kb.y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = palette.accentGold;
        ctx.beginPath();
        ctx.arc(elbow.x, elbow.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // 4g1. Chapter 11 Positional Visual Cues (Open File, 7th Rank, Outpost + Pawn Links, Pawn Lever, Swap Diagonal)
  if (!suppressExamCues && lesson.getPositionalCues) {
    const posCtx: OpeningStepContext = {
      stepIndex: op.stepIndex,
      board,
      playerHistoryUci: op.playerHistoryUci,
      playerSide: lesson.playerSide,
      branchId: op.branchId,
    };
    const posCues = lesson.getPositionalCues(posCtx);
    for (const cue of posCues) {
      ctx.save();
      if (cue.kind === 'openFile' && cue.fileCol !== undefined) {
        const startRank = cue.fromRank ?? 1;
        const endRank = cue.toRank ?? 8;
        const rowA = Math.max(0, Math.min(7, 8 - startRank));
        const rowB = Math.max(0, Math.min(7, 8 - endRank));
        const vA = boardToView(rowA, cue.fileCol, flipped);
        const vB = boardToView(rowB, cue.fileCol, flipped);
        const minVRow = Math.min(vA.vRow, vB.vRow);
        const maxVRow = Math.max(vA.vRow, vB.vRow);
        const fx = gridX + vA.vCol * tileSize;
        const fy = gridY + minVRow * tileSize;
        const fh = (maxVRow - minVRow + 1) * tileSize;
        const isCheckFile = cue.label === 'CHECK!';
        const isEndgameFile = Boolean(lesson.isEndgameLesson);
        ctx.fillStyle = isCheckFile
          ? 'rgba(232, 110, 86, 0.18)'
          : isEndgameFile
            ? 'rgba(87, 184, 148, 0.16)'
            : 'rgba(169, 135, 224, 0.16)';
        ctx.fillRect(fx, fy, tileSize, fh);
        ctx.strokeStyle = isCheckFile
          ? 'rgba(238, 128, 102, 0.82)'
          : isEndgameFile
            ? 'rgba(116, 212, 176, 0.72)'
            : 'rgba(191, 162, 238, 0.62)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 5]);
        ctx.strokeRect(fx + 2, fy + 2, tileSize - 4, fh - 4);
        ctx.setLineDash([]);
        if (cue.label) {
          ctx.font = '700 8.5px "JetBrains Mono", monospace';
          const bw = Math.max(46, ctx.measureText(cue.label).width + 10);
          const bh = 16;
          drawRoundedRect(ctx, fx + (tileSize - bw) / 2, fy + 6, bw, bh, 8);
          ctx.fillStyle = isCheckFile
            ? 'rgba(42, 20, 18, 0.90)'
            : isEndgameFile
              ? 'rgba(18, 34, 30, 0.90)'
              : 'rgba(28, 24, 38, 0.88)';
          ctx.fill();
          ctx.strokeStyle = isCheckFile
            ? 'rgba(238, 128, 102, 0.85)'
            : isEndgameFile
              ? 'rgba(116, 212, 176, 0.80)'
              : 'rgba(191, 162, 238, 0.7)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.fillStyle = isCheckFile
            ? '#FFD6CE'
            : isEndgameFile
              ? '#BDF5E0'
              : '#E9DEFC';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cue.label, fx + tileSize / 2, fy + 14.5);
        }
      } else if (cue.kind === 'connectedPair' && cue.sq && cue.toSq) {
        const aCoord = sqToCoord(cue.sq);
        const bCoord = sqToCoord(cue.toSq);
        const va = boardToView(aCoord.row, aCoord.col, flipped);
        const vb = boardToView(bCoord.row, bCoord.col, flipped);
        const pa = tileCenter(metrics, va.vRow, va.vCol);
        const pb = tileCenter(metrics, vb.vRow, vb.vCol);
        ctx.fillStyle = 'rgba(87, 184, 148, 0.16)';
        ctx.fillRect(
          gridX + va.vCol * tileSize,
          gridY + va.vRow * tileSize,
          tileSize,
          tileSize,
        );
        ctx.fillRect(
          gridX + vb.vCol * tileSize,
          gridY + vb.vRow * tileSize,
          tileSize,
          tileSize,
        );
        ctx.strokeStyle = 'rgba(116, 212, 176, 0.85)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(
          gridX + va.vCol * tileSize + 3,
          gridY + va.vRow * tileSize + 3,
          tileSize - 6,
          tileSize - 6,
        );
        ctx.strokeRect(
          gridX + vb.vCol * tileSize + 3,
          gridY + vb.vRow * tileSize + 3,
          tileSize - 6,
          tileSize - 6,
        );
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#74D4B0';
        ctx.beginPath();
        ctx.arc(pa.x, pa.y, 4.2, 0, Math.PI * 2);
        ctx.arc(pb.x, pb.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
        if (cue.label) {
          const mx = (pa.x + pb.x) / 2;
          const my = Math.min(pa.y, pb.y) - tileSize * 0.56;
          ctx.font = '700 8.5px "JetBrains Mono", monospace';
          const bw = Math.max(54, ctx.measureText(cue.label).width + 12);
          const bh = 16;
          const clampedX = Math.max(
            gridX + 4,
            Math.min(gridX + gridSize - bw - 4, mx - bw / 2),
          );
          const clampedY = Math.max(gridY + 4, my - bh / 2);
          drawRoundedRect(ctx, clampedX, clampedY, bw, bh, 8);
          ctx.fillStyle = 'rgba(18, 34, 30, 0.90)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(116, 212, 176, 0.82)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.fillStyle = '#C4F7E2';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cue.label, clampedX + bw / 2, clampedY + bh / 2 + 0.5);
        }
      } else if (cue.kind === 'rankHighlight' && cue.rankNum !== undefined) {
        const boardRow = 8 - cue.rankNum;
        const vLeft = boardToView(boardRow, 0, flipped);
        const rx = gridX;
        const ry = gridY + vLeft.vRow * tileSize;
        const isBarrier = cue.label?.includes('BARRIER');
        ctx.fillStyle = isBarrier
          ? 'rgba(87, 184, 148, 0.18)'
          : 'rgba(230, 184, 92, 0.15)';
        ctx.fillRect(rx, ry, tileSize * 8, tileSize);
        ctx.strokeStyle = isBarrier
          ? 'rgba(116, 212, 176, 0.78)'
          : 'rgba(230, 184, 92, 0.68)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([8, 5]);
        ctx.strokeRect(rx + 2, ry + 2, tileSize * 8 - 4, tileSize - 4);
        ctx.setLineDash([]);
        if (cue.label) {
          ctx.font = '700 9px "JetBrains Mono", monospace';
          const bw = Math.max(54, ctx.measureText(cue.label).width + 12);
          const bh = 16;
          drawRoundedRect(ctx, rx + tileSize * 8 - bw - 6, ry + 5, bw, bh, 8);
          ctx.fillStyle = isBarrier
            ? 'rgba(18, 34, 30, 0.90)'
            : 'rgba(32, 28, 20, 0.88)';
          ctx.fill();
          ctx.strokeStyle = isBarrier
            ? 'rgba(116, 212, 176, 0.82)'
            : 'rgba(230, 184, 92, 0.72)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.fillStyle = isBarrier ? '#C4F7E2' : '#FCE8B6';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cue.label, rx + tileSize * 8 - bw / 2 - 6, ry + 13.5);
        }
      } else if (cue.kind === 'outpost' && cue.sq) {
        const oc = sqToCoord(cue.sq);
        const ov = boardToView(oc.row, oc.col, flipped);
        const oCenter = tileCenter(metrics, ov.vRow, ov.vCol);
        const ox = gridX + ov.vCol * tileSize;
        const oy = gridY + ov.vRow * tileSize;
        ctx.fillStyle = 'rgba(169, 135, 224, 0.22)';
        ctx.fillRect(ox, oy, tileSize, tileSize);
        ctx.strokeStyle = 'rgba(191, 162, 238, 0.9)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(oCenter.x, oCenter.y, Math.max(8, tileSize * 0.42), 0, Math.PI * 2);
        ctx.stroke();
        if (cue.defendedBySqs) {
          for (const dSq of cue.defendedBySqs) {
            const dc = sqToCoord(dSq);
            const pDef = viewCenter(dc.row, dc.col);
            ctx.strokeStyle = 'rgba(116, 212, 176, 0.88)';
            ctx.lineWidth = 3;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.moveTo(pDef.x, pDef.y);
            ctx.lineTo(oCenter.x, oCenter.y);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.fillStyle = '#74D4B0';
            ctx.beginPath();
            ctx.arc(pDef.x, pDef.y, 4.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (cue.label) {
          ctx.font = '700 8.5px "JetBrains Mono", monospace';
          const bw = Math.max(46, ctx.measureText(cue.label).width + 10);
          const bh = 15;
          drawRoundedRect(ctx, oCenter.x - bw / 2, oy - bh + 5, bw, bh, 7.5);
          ctx.fillStyle = 'rgba(30, 24, 42, 0.92)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(191, 162, 238, 0.85)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.fillStyle = '#EFE6FF';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cue.label, oCenter.x, oy - bh / 2 + 5.5);
        }
      } else if (cue.kind === 'tension' && cue.sq && cue.toSq) {
        const aCoord = sqToCoord(cue.sq);
        const bCoord = sqToCoord(cue.toSq);
        const va = boardToView(aCoord.row, aCoord.col, flipped);
        const vb = boardToView(bCoord.row, bCoord.col, flipped);
        const pa = tileCenter(metrics, va.vRow, va.vCol);
        const pb = tileCenter(metrics, vb.vRow, vb.vCol);
        ctx.fillStyle = 'rgba(230, 184, 92, 0.18)';
        ctx.fillRect(gridX + va.vCol * tileSize, gridY + va.vRow * tileSize, tileSize, tileSize);
        ctx.fillStyle = 'rgba(229, 126, 108, 0.18)';
        ctx.fillRect(gridX + vb.vCol * tileSize, gridY + vb.vRow * tileSize, tileSize, tileSize);
        ctx.strokeStyle = 'rgba(230, 184, 92, 0.88)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
        ctx.setLineDash([]);
        if (cue.label) {
          const mx = (pa.x + pb.x) / 2;
          const my = (pa.y + pb.y) / 2;
          ctx.font = '700 8.5px "JetBrains Mono", monospace';
          const bw = Math.max(54, ctx.measureText(cue.label).width + 10);
          const bh = 15;
          drawRoundedRect(ctx, mx - bw / 2, my - bh / 2 - 14, bw, bh, 7.5);
          ctx.fillStyle = 'rgba(32, 26, 20, 0.90)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(230, 184, 92, 0.85)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.fillStyle = '#FCE6B4';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cue.label, mx, my - 13.5);
        }
      } else if (cue.kind === 'swapDiagonal' && cue.sq && cue.toSq) {
        const aCoord = sqToCoord(cue.sq);
        const bCoord = sqToCoord(cue.toSq);
        const pa = viewCenter(aCoord.row, aCoord.col);
        const pb = viewCenter(bCoord.row, bCoord.col);
        ctx.strokeStyle = 'rgba(191, 162, 238, 0.42)';
        ctx.lineWidth = Math.max(10, tileSize * 0.16);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(230, 184, 92, 0.82)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
        ctx.setLineDash([]);
        if (cue.label) {
          const mx = (pa.x + pb.x) / 2;
          const my = (pa.y + pb.y) / 2;
          ctx.font = '700 8.5px "JetBrains Mono", monospace';
          const bw = Math.max(66, ctx.measureText(cue.label).width + 10);
          const bh = 16;
          drawRoundedRect(ctx, mx - bw / 2, my - bh / 2, bw, bh, 8);
          ctx.fillStyle = 'rgba(28, 22, 38, 0.90)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(230, 184, 92, 0.8)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.fillStyle = '#F7E7C4';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cue.label, mx, my + 0.5);
        }
      } else if (cue.kind === 'chainPath' && cue.pathSqs && cue.pathSqs.length > 0) {
        const isTarget = cue.tone === 'target';
        const isLock = cue.tone === 'lock';
        const strokeCol = isTarget
          ? 'rgba(232, 130, 102, 0.86)'
          : isLock
            ? 'rgba(230, 184, 92, 0.88)'
            : 'rgba(116, 212, 176, 0.86)';
        const fillTint = isTarget
          ? 'rgba(232, 130, 102, 0.16)'
          : isLock
            ? 'rgba(230, 184, 92, 0.14)'
            : 'rgba(87, 184, 148, 0.16)';
        const pillBg = isTarget
          ? 'rgba(42, 22, 20, 0.90)'
          : isLock
            ? 'rgba(34, 28, 18, 0.90)'
            : 'rgba(18, 34, 30, 0.90)';
        const pillTextCol = isTarget
          ? '#FFD6CC'
          : isLock
            ? '#FCE8B6'
            : '#C4F7E2';

        const pts = cue.pathSqs.map((sq) => {
          const cc = sqToCoord(sq);
          const vv = boardToView(cc.row, cc.col, flipped);
          return {sq, v: vv, pt: tileCenter(metrics, vv.vRow, vv.vCol)};
        });

        for (const node of pts) {
          const nx = gridX + node.v.vCol * tileSize;
          const ny = gridY + node.v.vRow * tileSize;
          ctx.fillStyle = fillTint;
          ctx.fillRect(nx, ny, tileSize, tileSize);
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(nx + 3, ny + 3, tileSize - 6, tileSize - 6);
          ctx.setLineDash([]);
        }

        if (pts.length >= 2) {
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = 3;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.moveTo(pts[0].pt.x, pts[0].pt.y);
          for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i].pt.x, pts[i].pt.y);
          }
          ctx.stroke();
          ctx.setLineDash([]);

          const last = pts[pts.length - 1].pt;
          const prev = pts[pts.length - 2].pt;
          const ang = Math.atan2(last.y - prev.y, last.x - prev.x);
          const tipX = last.x - Math.cos(ang) * (tileSize * 0.22);
          const tipY = last.y - Math.sin(ang) * (tileSize * 0.22);
          ctx.fillStyle = strokeCol;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(
            tipX - Math.cos(ang - Math.PI / 5) * 10,
            tipY - Math.sin(ang - Math.PI / 5) * 10,
          );
          ctx.lineTo(
            tipX - Math.cos(ang + Math.PI / 5) * 10,
            tipY - Math.sin(ang + Math.PI / 5) * 10,
          );
          ctx.closePath();
          ctx.fill();
        }

        if (cue.label) {
          const midPt = pts[Math.floor(pts.length / 2)].pt;
          ctx.font = '700 8.5px "JetBrains Mono", monospace';
          const bw = Math.max(50, ctx.measureText(cue.label).width + 10);
          const bh = 15;
          const clampedX = Math.max(
            gridX + 4,
            Math.min(gridX + gridSize - bw - 4, midPt.x - bw / 2),
          );
          const clampedY = Math.max(
            gridY + 4,
            Math.min(gridY + gridSize - bh - 4, midPt.y - tileSize * 0.52),
          );
          drawRoundedRect(ctx, clampedX, clampedY, bw, bh, 7.5);
          ctx.fillStyle = pillBg;
          ctx.fill();
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.fillStyle = pillTextCol;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cue.label, clampedX + bw / 2, clampedY + bh / 2 + 0.5);
        }
      } else if (cue.kind === 'keySquares' && cue.pathSqs && cue.pathSqs.length > 0) {
        const nodes = cue.pathSqs.map((sq) => {
          const cc = sqToCoord(sq);
          const vv = boardToView(cc.row, cc.col, flipped);
          return {sq, v: vv, pt: tileCenter(metrics, vv.vRow, vv.vCol)};
        });
        for (const node of nodes) {
          const kx = gridX + node.v.vCol * tileSize;
          const ky = gridY + node.v.vRow * tileSize;
          ctx.fillStyle = 'rgba(230, 184, 92, 0.20)';
          ctx.fillRect(kx, ky, tileSize, tileSize);
          ctx.strokeStyle = 'rgba(242, 200, 108, 0.85)';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(kx + 3, ky + 3, tileSize - 6, tileSize - 6);
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(246, 212, 130, 0.88)';
          ctx.beginPath();
          ctx.arc(node.pt.x, node.pt.y, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
        if (cue.label) {
          const midNode = nodes[Math.floor(nodes.length / 2)];
          const my = gridY + midNode.v.vRow * tileSize - 9;
          ctx.font = '700 8.5px "JetBrains Mono", monospace';
          const bw = Math.max(66, ctx.measureText(cue.label).width + 12);
          const bh = 16;
          const clampedX = Math.max(
            gridX + 4,
            Math.min(gridX + gridSize - bw - 4, midNode.pt.x - bw / 2),
          );
          const clampedY = Math.max(gridY + 4, my);
          drawRoundedRect(ctx, clampedX, clampedY, bw, bh, 8);
          ctx.fillStyle = 'rgba(34, 28, 18, 0.92)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(242, 200, 108, 0.88)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.fillStyle = '#FCE8B6';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cue.label, clampedX + bw / 2, clampedY + bh / 2 + 0.5);
        }
      } else if (cue.kind === 'cornerDraw' && cue.sq) {
        const cc = sqToCoord(cue.sq);
        const cv = boardToView(cc.row, cc.col, flipped);
        const cx = gridX + cv.vCol * tileSize;
        const cy = gridY + cv.vRow * tileSize;
        ctx.fillStyle = 'rgba(87, 184, 148, 0.28)';
        ctx.fillRect(cx, cy, tileSize, tileSize);
        ctx.strokeStyle = '#6ED4AD';
        ctx.lineWidth = 3;
        ctx.strokeRect(cx + 2.5, cy + 2.5, tileSize - 5, tileSize - 5);
        if (cue.toSq) {
          const bc = sqToCoord(cue.toSq);
          const bv = boardToView(bc.row, bc.col, flipped);
          const bx = gridX + bv.vCol * tileSize;
          const by = gridY + bv.vRow * tileSize;
          ctx.fillStyle = 'rgba(230, 184, 92, 0.16)';
          ctx.fillRect(bx, by, tileSize, tileSize);
          ctx.strokeStyle = 'rgba(230, 184, 92, 0.78)';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(bx + 3, by + 3, tileSize - 6, tileSize - 6);
          ctx.setLineDash([]);
        }
        if (cue.label) {
          ctx.font = '700 8px "JetBrains Mono", monospace';
          const bw = Math.max(58, ctx.measureText(cue.label).width + 10);
          const bh = 15;
          const lx = Math.max(
            gridX + 4,
            Math.min(gridX + gridSize - bw - 4, cx + tileSize / 2 - bw / 2),
          );
          const ly =
            cy + tileSize + bh + 4 <= gridY + gridSize
              ? cy + tileSize + 2
              : Math.max(gridY + 4, cy - bh - 2);
          drawRoundedRect(ctx, lx, ly, bw, bh, 7.5);
          ctx.fillStyle = 'rgba(18, 36, 32, 0.92)';
          ctx.fill();
          ctx.strokeStyle = '#6ED4AD';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.fillStyle = '#C4F7E2';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cue.label, lx + bw / 2, ly + bh / 2 + 0.5);
        }
      } else if (cue.kind === 'freezeBracket' && cue.pathSqs && cue.pathSqs.length > 0) {
        let minCol = 7;
        let maxCol = 0;
        let minRow = 7;
        let maxRow = 0;
        for (const sq of cue.pathSqs) {
          const cc = sqToCoord(sq);
          const vv = boardToView(cc.row, cc.col, flipped);
          minCol = Math.min(minCol, vv.vCol);
          maxCol = Math.max(maxCol, vv.vCol);
          minRow = Math.min(minRow, vv.vRow);
          maxRow = Math.max(maxRow, vv.vRow);
        }
        const bx = gridX + minCol * tileSize + 2;
        const by = gridY + minRow * tileSize + 2;
        const bwBox = (maxCol - minCol + 1) * tileSize - 4;
        const bhBox = (maxRow - minRow + 1) * tileSize - 4;
        ctx.fillStyle = 'rgba(116, 194, 224, 0.14)';
        ctx.fillRect(bx, by, bwBox, bhBox);
        ctx.strokeStyle = 'rgba(130, 210, 240, 0.85)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(bx, by, bwBox, bhBox);
        ctx.setLineDash([]);
        if (cue.label) {
          ctx.font = '700 8.5px "JetBrains Mono", monospace';
          const pw = Math.max(46, ctx.measureText(cue.label).width + 10);
          const ph = 15;
          const lx = Math.max(
            gridX + 4,
            Math.min(gridX + gridSize - pw - 4, bx + bwBox / 2 - pw / 2),
          );
          const ly = Math.max(gridY + 4, by - ph - 3);
          drawRoundedRect(ctx, lx, ly, pw, ph, 7.5);
          ctx.fillStyle = 'rgba(16, 30, 38, 0.92)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(130, 210, 240, 0.85)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.fillStyle = '#CBEFFB';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cue.label, lx + pw / 2, ly + ph / 2 + 0.5);
        }
      } else if (cue.kind === 'diagonalRay' && cue.sq && cue.toSq) {
        const aCoord = sqToCoord(cue.sq);
        const bCoord = sqToCoord(cue.toSq);
        const pa = viewCenter(aCoord.row, aCoord.col);
        const pb = viewCenter(bCoord.row, bCoord.col);
        ctx.strokeStyle = 'rgba(87, 184, 148, 0.34)';
        ctx.lineWidth = Math.max(12, tileSize * 0.22);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();

        ctx.strokeStyle = '#6ED4AD';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
        ctx.setLineDash([]);

        const ang = Math.atan2(pb.y - pa.y, pb.x - pa.x);
        const tipX = pb.x - Math.cos(ang) * (tileSize * 0.2);
        const tipY = pb.y - Math.sin(ang) * (tileSize * 0.2);
        ctx.fillStyle = '#6ED4AD';
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(
          tipX - Math.cos(ang - Math.PI / 5) * 11,
          tipY - Math.sin(ang - Math.PI / 5) * 11,
        );
        ctx.lineTo(
          tipX - Math.cos(ang + Math.PI / 5) * 11,
          tipY - Math.sin(ang + Math.PI / 5) * 11,
        );
        ctx.closePath();
        ctx.fill();

        if (cue.label) {
          const mx = (pa.x + pb.x) / 2;
          const my = (pa.y + pb.y) / 2;
          ctx.font = '700 8.5px "JetBrains Mono", monospace';
          const bw = Math.max(54, ctx.measureText(cue.label).width + 12);
          const bh = 16;
          drawRoundedRect(ctx, mx - bw / 2, my - bh / 2, bw, bh, 8);
          ctx.fillStyle = 'rgba(18, 36, 32, 0.92)';
          ctx.fill();
          ctx.strokeStyle = '#6ED4AD';
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.fillStyle = '#C4F7E2';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(cue.label, mx, my + 0.5);
        }
      }
      ctx.restore();
    }
  }

  // 4g2. Chapter 9 & 11 Tactical Visual Cues (Fork rays, Pin/Skewer rays, Discovery rays, Defender/Overload/Swap links)
  if (!suppressExamCues && lesson.getTacticalCues) {
    const cueCtx: OpeningStepContext = {
      stepIndex: op.stepIndex,
      board,
      playerHistoryUci: op.playerHistoryUci,
      playerSide: lesson.playerSide,
      branchId: op.branchId,
    };
    const cues = lesson.getTacticalCues(cueCtx);
    for (const cue of cues) {
      const fromCoord = sqToCoord(cue.fromSq);
      const toCoord = sqToCoord(cue.toSq);
      const pFrom = viewCenter(fromCoord.row, fromCoord.col);
      const pTo = viewCenter(toCoord.row, toCoord.col);

      const strokeCol =
        cue.kind === 'fork'
          ? 'rgba(230, 184, 92, 0.85)'
          : cue.kind === 'pin' || cue.kind === 'shield'
            ? 'rgba(74, 179, 166, 0.90)'
            : cue.kind === 'skewer'
              ? 'rgba(232, 130, 102, 0.86)'
              : cue.kind === 'discovery'
                ? 'rgba(238, 178, 72, 0.88)'
                : cue.kind === 'overload'
                  ? 'rgba(229, 118, 98, 0.90)'
                  : cue.kind === 'swap'
                    ? 'rgba(191, 162, 238, 0.90)'
                    : cue.kind === 'attack'
                      ? 'rgba(229, 108, 92, 0.88)'
                      : 'rgba(229, 126, 108, 0.82)';

      const fillTint =
        cue.kind === 'fork'
          ? 'rgba(230, 184, 92, 0.16)'
          : cue.kind === 'pin' || cue.kind === 'shield'
            ? 'rgba(74, 179, 166, 0.22)'
            : cue.kind === 'skewer'
              ? 'rgba(232, 130, 102, 0.16)'
              : cue.kind === 'discovery'
                ? 'rgba(238, 178, 72, 0.18)'
                : cue.kind === 'overload'
                  ? 'rgba(229, 118, 98, 0.18)'
                  : cue.kind === 'swap'
                    ? 'rgba(191, 162, 238, 0.18)'
                    : cue.kind === 'attack'
                      ? 'rgba(229, 108, 92, 0.18)'
                      : 'rgba(229, 126, 108, 0.14)';

      ctx.save();

      // Optional subtle target square highlights
      if (cue.highlightSqs) {
        for (const hSq of cue.highlightSqs) {
          const hc = sqToCoord(hSq);
          const hv = boardToView(hc.row, hc.col, flipped);
          const hx = gridX + hv.vCol * tileSize;
          const hy = gridY + hv.vRow * tileSize;
          ctx.fillStyle = fillTint;
          ctx.fillRect(hx, hy, tileSize, tileSize);
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = 2.2;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(hx + 3, hy + 3, tileSize - 6, tileSize - 6);
          ctx.setLineDash([]);
        }
      }

      // Connecting tactical ray or defender link
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = cue.kind === 'defender' ? 2.8 : 3.4;
      ctx.lineCap = 'round';
      ctx.setLineDash(cue.kind === 'defender' ? [4, 5] : [8, 5]);
      ctx.beginPath();
      ctx.moveTo(pFrom.x, pFrom.y);
      ctx.lineTo(pTo.x, pTo.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Endpoint anchor dots
      ctx.fillStyle = strokeCol;
      ctx.beginPath();
      ctx.arc(pFrom.x, pFrom.y, 4.5, 0, Math.PI * 2);
      ctx.arc(pTo.x, pTo.y, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // Intermediate pinned/skewered node ring
      if (cue.throughSq) {
        const midCoord = sqToCoord(cue.throughSq);
        const pMid = viewCenter(midCoord.row, midCoord.col);
        ctx.fillStyle = '#1C252A';
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pMid.x, pMid.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Small directional arrowhead on discovery & simultaneous attack rays
      if (cue.kind === 'discovery' || cue.kind === 'attack') {
        const ang = Math.atan2(pTo.y - pFrom.y, pTo.x - pFrom.x);
        const tipX = pTo.x - Math.cos(ang) * (tileSize * 0.24);
        const tipY = pTo.y - Math.sin(ang) * (tileSize * 0.24);
        const headLen = 11;
        ctx.fillStyle = strokeCol;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(
          tipX - Math.cos(ang - Math.PI / 5) * headLen,
          tipY - Math.sin(ang - Math.PI / 5) * headLen,
        );
        ctx.lineTo(
          tipX - Math.cos(ang + Math.PI / 5) * headLen,
          tipY - Math.sin(ang + Math.PI / 5) * headLen,
        );
        ctx.closePath();
        ctx.fill();
      }

      // Optional crisp micro-pill badge at midpoint (or beside shield block square!)
      if (cue.label) {
        const anchorPt =
          cue.kind === 'shield' && cue.throughSq
            ? viewCenter(sqToCoord(cue.throughSq).row, sqToCoord(cue.throughSq).col)
            : {x: (pFrom.x + pTo.x) / 2, y: (pFrom.y + pTo.y) / 2};
        const mx = anchorPt.x;
        const my = anchorPt.y;
        ctx.font = '700 9px "JetBrains Mono", monospace';
        const bw = Math.max(38, ctx.measureText(cue.label).width + 12);
        const bh = 16;
        drawRoundedRect(ctx, mx - bw / 2, my - bh / 2, bw, bh, 8);
        ctx.fillStyle =
          cue.kind === 'shield'
            ? 'rgba(18, 42, 38, 0.94)'
            : 'rgba(22, 30, 36, 0.88)';
        ctx.fill();
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = cue.kind === 'shield' ? '#C4F7E2' : '#F7F4EC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cue.label, mx, my + 0.5);
      }

      ctx.restore();
    }
  }

  // 4g3. Chapter 10 Endgame Visual Cue: Rule of the Square (10-2, 10-5, 10-6)
  if (!suppressExamCues && lesson.getSquareOfPawn) {
    const sqCtx: OpeningStepContext = {
      stepIndex: op.stepIndex,
      board,
      playerHistoryUci: op.playerHistoryUci,
      playerSide: lesson.playerSide,
      branchId: op.branchId,
    };
    const sqCue = lesson.getSquareOfPawn(sqCtx);
    if (sqCue) {
      const pCoord = sqToCoord(sqCue.pawnSq);
      const dist = pCoord.row; // White pawns promote at row 0 (rank 8)
      if (dist > 0) {
        const minCol =
          sqCue.direction === 'right'
            ? pCoord.col
            : Math.max(0, pCoord.col - dist);
        const maxCol =
          sqCue.direction === 'right'
            ? Math.min(7, pCoord.col + dist)
            : pCoord.col;
        const farCol = sqCue.direction === 'right' ? maxCol : minCol;

        const vCornerA = boardToView(0, minCol, flipped);
        const vCornerB = boardToView(pCoord.row, maxCol, flipped);
        const minVRow = Math.min(vCornerA.vRow, vCornerB.vRow);
        const maxVRow = Math.max(vCornerA.vRow, vCornerB.vRow);
        const minVCol = Math.min(vCornerA.vCol, vCornerB.vCol);
        const maxVCol = Math.max(vCornerA.vCol, vCornerB.vCol);

        const boxX = gridX + minVCol * tileSize;
        const boxY = gridY + minVRow * tileSize;
        const boxW = (maxVCol - minVCol + 1) * tileSize;
        const boxH = (maxVRow - minVRow + 1) * tileSize;

        ctx.save();
        // Translucent geometric square tint + crisp dashed perimeter
        ctx.fillStyle = 'rgba(87, 184, 148, 0.14)';
        ctx.fillRect(boxX, boxY, boxW, boxH);
        ctx.strokeStyle = 'rgba(87, 184, 148, 0.86)';
        ctx.lineWidth = 2.6;
        ctx.setLineDash([8, 5]);
        ctx.strokeRect(boxX + 2.5, boxY + 2.5, boxW - 5, boxH - 5);
        ctx.setLineDash([]);

        // Faint diagonal line across the square (e.g., a4–e8 -> a5–d8 -> a6–c8 -> a7–b8)
        const pStart = viewCenter(pCoord.row, pCoord.col);
        const pFar = viewCenter(0, farCol);
        ctx.strokeStyle = 'rgba(230, 184, 92, 0.58)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(pStart.x, pStart.y);
        ctx.lineTo(pFar.x, pFar.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Subtle promotion-square & far-corner anchor dots
        const pPromo = viewCenter(0, pCoord.col);
        ctx.fillStyle = 'rgba(87, 184, 148, 0.9)';
        ctx.beginPath();
        ctx.arc(pPromo.x, pPromo.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(230, 184, 92, 0.85)';
        ctx.beginPath();
        ctx.arc(pFar.x, pFar.y, 4, 0, Math.PI * 2);
        ctx.fill();

        // Compact micro-pill strictly inside the square
        const pillText =
          boxW >= 140 ? (sqCue.label ?? 'RULE OF SQUARE') : 'SQUARE';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        const pillW = Math.min(
          boxW - 12,
          Math.max(48, ctx.measureText(pillText).width + 12),
        );
        const pillH = 16;
        const bx = boxX + boxW - pillW - 6;
        const by = boxY + 6;
        drawRoundedRect(ctx, bx, by, pillW, pillH, 8);
        ctx.fillStyle = 'rgba(22, 34, 32, 0.86)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(116, 212, 176, 0.72)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.fillStyle = '#B8F5DD';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pillText, bx + pillW / 2, by + pillH / 2 + 0.5);
        ctx.restore();
      }
    }
  }

  // 4g4. Chapter 10 Endgame Visual Cue: Direct King Opposition (10-3 & 10-4)
  if (!suppressExamCues && lesson.showOppositionCue) {
    const wKing = board.pieces.find(
      (p) => p.color === 'white' && p.type === 'king',
    );
    const bKing = board.pieces.find(
      (p) => p.color === 'black' && p.type === 'king',
    );
    if (wKing && bKing) {
      const sameFileOpp =
        wKing.col === bKing.col && Math.abs(wKing.row - bKing.row) === 2;
      const sameRankOpp =
        wKing.row === bKing.row && Math.abs(wKing.col - bKing.col) === 2;
      if (sameFileOpp || sameRankOpp) {
        const pW = viewCenter(wKing.row, wKing.col);
        const pB = viewCenter(bKing.row, bKing.col);
        const vW = boardToView(wKing.row, wKing.col, flipped);
        const vB = boardToView(bKing.row, bKing.col, flipped);

        ctx.save();
        // Subtle calm frames around both opposing Kings
        ctx.fillStyle = 'rgba(230, 184, 92, 0.14)';
        ctx.fillRect(
          gridX + vW.vCol * tileSize,
          gridY + vW.vRow * tileSize,
          tileSize,
          tileSize,
        );
        ctx.fillRect(
          gridX + vB.vCol * tileSize,
          gridY + vB.vRow * tileSize,
          tileSize,
          tileSize,
        );
        ctx.strokeStyle = 'rgba(230, 184, 92, 0.72)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(
          gridX + vW.vCol * tileSize + 3,
          gridY + vW.vRow * tileSize + 3,
          tileSize - 6,
          tileSize - 6,
        );
        ctx.strokeRect(
          gridX + vB.vCol * tileSize + 3,
          gridY + vB.vRow * tileSize + 3,
          tileSize - 6,
          tileSize - 6,
        );

        // Calm Opposition connector line between the two Kings
        ctx.strokeStyle = 'rgba(230, 184, 92, 0.85)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 5]);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pW.x, pW.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Centered OPPOSITION pill on the square between the two Kings
        const mx = (pW.x + pB.x) / 2;
        const my = (pW.y + pB.y) / 2;
        const label = 'OPPOSITION';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        const bw = ctx.measureText(label).width + 12;
        const bh = 17;
        drawRoundedRect(ctx, mx - bw / 2, my - bh / 2, bw, bh, 8.5);
        ctx.fillStyle = 'rgba(25, 32, 36, 0.90)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(230, 184, 92, 0.85)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.fillStyle = '#FCE6B4';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, mx, my + 0.5);
        ctx.restore();
      }
    }
  }

  // 4g5. Crisp Check (+) Highlight Ring when a King is currently in check (Bot Match)
  if (op.checkedKingCoord && !op.matedKingCoord) {
    const vChk = boardToView(
      op.checkedKingCoord.row,
      op.checkedKingCoord.col,
      flipped,
    );
    const kx = gridX + vChk.vCol * tileSize;
    const ky = gridY + vChk.vRow * tileSize;
    const kCenter = tileCenter(metrics, vChk.vRow, vChk.vCol);
    const rad = ctx.createRadialGradient(
      kCenter.x,
      kCenter.y,
      Math.max(2, tileSize * 0.08),
      kCenter.x,
      kCenter.y,
      Math.max(8, tileSize * 0.56),
    );
    rad.addColorStop(0, 'rgba(232, 94, 74, 0.56)');
    rad.addColorStop(0.65, 'rgba(232, 94, 74, 0.24)');
    rad.addColorStop(1, 'rgba(232, 94, 74, 0)');
    ctx.save();
    ctx.fillStyle = rad;
    ctx.fillRect(kx, ky, tileSize, tileSize);
    ctx.strokeStyle = 'rgba(232, 94, 74, 0.9)';
    ctx.lineWidth = 2.8;
    ctx.strokeRect(kx + 2, ky + 2, tileSize - 4, tileSize - 4);
    ctx.restore();
  }

  // 4h. Crisp Checkmate (#) Highlight Ring on the Mated Black King
  if (op.matedKingCoord) {
    const vMate = boardToView(
      op.matedKingCoord.row,
      op.matedKingCoord.col,
      flipped,
    );
    const mx = gridX + vMate.vCol * tileSize;
    const my = gridY + vMate.vRow * tileSize;
    const mCenter = tileCenter(metrics, vMate.vRow, vMate.vCol);
    const pulse = 0.5 + 0.5 * Math.sin(rc.time * 5.2);

    ctx.save();
    ctx.fillStyle = 'rgba(217, 86, 68, 0.28)';
    ctx.fillRect(mx, my, tileSize, tileSize);

    ctx.strokeStyle = '#E85E4A';
    ctx.lineWidth = 3.5;
    const ringR = Math.max(8, tileSize * (0.41 + pulse * 0.03));
    ctx.beginPath();
    ctx.arc(mCenter.x, mCenter.y, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp '#' Checkmate corner badge
    const bx = mx + tileSize - 13;
    const by = my + 13;
    ctx.fillStyle = '#D94E3B';
    ctx.beginPath();
    ctx.arc(bx, by, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFF5EE';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillStyle = '#FFF8F4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('#', bx, by + 0.5);
    ctx.restore();
  }

  // 4i. Calm Stalemate Draw (½–½) Highlight Ring & Badge (10-4 Draw Saved!)
  if (op.stalemateKingCoord) {
    const vStale = boardToView(
      op.stalemateKingCoord.row,
      op.stalemateKingCoord.col,
      flipped,
    );
    const sx = gridX + vStale.vCol * tileSize;
    const sy = gridY + vStale.vRow * tileSize;
    const sCenter = tileCenter(metrics, vStale.vRow, vStale.vCol);
    const pulse = 0.5 + 0.5 * Math.sin(rc.time * 4.5);

    ctx.save();
    ctx.fillStyle = 'rgba(87, 184, 148, 0.28)';
    ctx.fillRect(sx, sy, tileSize, tileSize);

    ctx.strokeStyle = '#6ED4AD';
    ctx.lineWidth = 3.5;
    const ringR = Math.max(8, tileSize * (0.41 + pulse * 0.03));
    ctx.beginPath();
    ctx.arc(sCenter.x, sCenter.y, ringR, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp '½–½' Stalemate Draw corner pill
    const pw = 32;
    const ph = 18;
    const bx = sx + tileSize - pw - 3;
    const by = sy + 3;
    drawRoundedRect(ctx, bx, by, pw, ph, 9);
    ctx.fillStyle = '#2E7D73';
    ctx.fill();
    ctx.strokeStyle = '#FCE6B4';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#FFFDF7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('½–½', bx + pw / 2, by + ph / 2 + 0.5);
    ctx.restore();
  }

  // Algebraic Coordinates (properly flipped for Black perspective!)
  if (getConfig('showCoordinates')) {
    ctx.save();
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillStyle = palette.coordColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 8; i++) {
      const fileLabel = flipped
        ? String.fromCharCode(104 - i) // h..a
        : String.fromCharCode(97 + i); // a..h
      const rankLabel = flipped ? String(i + 1) : String(8 - i);
      ctx.fillText(
        fileLabel,
        gridX + (i + 0.5) * tileSize,
        frameY + frameSize - 13,
      );
      ctx.fillText(rankLabel, frameX + 13, gridY + (i + 0.5) * tileSize);
    }
    ctx.restore();
  }

  // 5. Recent move subtle trail
  if (rc.lastTrail && rc.lastTrail.ttl > 0) {
    const a = viewCenter(rc.lastTrail.fromRow, rc.lastTrail.fromCol);
    const b = viewCenter(rc.lastTrail.toRow, rc.lastTrail.toCol);
    ctx.save();
    ctx.globalAlpha = Math.min(0.4, rc.lastTrail.ttl * 1.1);
    ctx.strokeStyle = palette.accentTeal;
    ctx.lineWidth = Math.max(4, tileSize * 0.08);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Selected Piece Legal Moves (including Castling "O-O" / "O-O-O" pill tags!)
  const isAnimating = Boolean(op.moveAnim || op.awaitingOpponent);
  if (!isAnimating && selectedSquare) {
    const pulse = 0.5 + 0.5 * Math.sin(rc.time * 4.5);
    if (rc.drag.active) {
      const vOrig = boardToView(
        selectedSquare.row,
        selectedSquare.col,
        flipped,
      );
      const ox = gridX + vOrig.vCol * tileSize;
      const oy = gridY + vOrig.vRow * tileSize;
      ctx.save();
      ctx.strokeStyle = palette.accentTeal;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.strokeRect(ox + 4, oy + 4, tileSize - 8, tileSize - 8);
      ctx.setLineDash([]);
      ctx.restore();
    }

    for (const m of selectedLegalMoves) {
      const vDest = boardToView(m.toRow, m.toCol, flipped);
      const tx = gridX + vDest.vCol * tileSize;
      const ty = gridY + vDest.vRow * tileSize;
      const center = tileCenter(metrics, vDest.vRow, vDest.vCol);
      const isDragHovered =
        rc.drag.active &&
        rc.drag.hoverRow === m.toRow &&
        rc.drag.hoverCol === m.toCol;
      const isMouseHovered =
        !rc.drag.active &&
        rc.hoverTile !== null &&
        rc.hoverTile.row === m.toRow &&
        rc.hoverTile.col === m.toCol;
      const isHovered = isDragHovered || isMouseHovered;

      if (isHovered) {
        ctx.save();
        ctx.fillStyle = m.isCapture
          ? palette.captureFill
          : isDragHovered
            ? 'rgba(46, 125, 115, 0.34)'
            : 'rgba(46, 125, 115, 0.20)';
        ctx.fillRect(tx, ty, tileSize, tileSize);
        ctx.strokeStyle = m.isCapture
          ? palette.captureRing
          : m.isCastle
            ? palette.accentGold
            : palette.accentTeal;
        ctx.lineWidth = isDragHovered ? 3.5 : 2.5;
        ctx.strokeRect(tx + 2.5, ty + 2.5, tileSize - 5, tileSize - 5);
        ctx.restore();
      }

      if (m.isCapture) {
        ctx.save();
        ctx.fillStyle = palette.captureFill;
        ctx.fillRect(tx, ty, tileSize, tileSize);
        ctx.strokeStyle = palette.captureRing;
        ctx.lineWidth = isHovered ? 4 : 3;
        const r = Math.max(4, tileSize * (0.37 + pulse * 0.02));
        ctx.beginPath();
        ctx.arc(center.x, center.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (m.isCastle) {
        // Prominent O-O / O-O-O Castling indicator pill
        ctx.save();
        ctx.fillStyle = 'rgba(230, 184, 92, 0.26)';
        ctx.fillRect(tx, ty, tileSize, tileSize);
        ctx.strokeStyle = palette.accentGold;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(tx + 3, ty + 3, tileSize - 6, tileSize - 6);

        const label = m.isCastle === 'kingside' ? 'O-O' : 'O-O-O';
        const pw = m.isCastle === 'kingside' ? 38 : 48;
        const ph = 20;
        drawRoundedRect(ctx, center.x - pw / 2, center.y - ph / 2, pw, ph, 10);
        ctx.fillStyle = palette.accentGold;
        ctx.fill();
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#1B2226';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, center.x, center.y + 0.5);
        ctx.restore();
      } else if (m.promotesTo) {
        // Prominent Auto-Promotion (=Q) indicator pill on rank 8
        ctx.save();
        ctx.fillStyle = 'rgba(230, 184, 92, 0.26)';
        ctx.fillRect(tx, ty, tileSize, tileSize);
        ctx.strokeStyle = palette.accentGold;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(tx + 3, ty + 3, tileSize - 6, tileSize - 6);

        const pw = 34;
        const ph = 20;
        drawRoundedRect(ctx, center.x - pw / 2, center.y - ph / 2, pw, ph, 10);
        ctx.fillStyle = palette.accentGold;
        ctx.fill();
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#1B2226';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(op.isFreePlayPromotion ? '↑Q+' : '=Q', center.x, center.y + 0.5);
        ctx.restore();
      } else {
        ctx.save();
        const dotR = Math.max(4, tileSize * (isHovered ? 0.175 : 0.135));
        ctx.fillStyle = palette.legalDot;
        ctx.beginPath();
        ctx.arc(center.x, center.y, dotR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = palette.legalDotRing;
        ctx.lineWidth = isHovered ? 2.5 : 2;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // 7. Error Tile Flash
  if (rc.errorTile && rc.errorTile.ttl > 0) {
    const vErr = boardToView(rc.errorTile.row, rc.errorTile.col, flipped);
    const tx = gridX + vErr.vCol * tileSize;
    const ty = gridY + vErr.vRow * tileSize;
    ctx.save();
    ctx.globalAlpha = Math.min(0.6, rc.errorTile.ttl * 2.2);
    ctx.fillStyle = '#D44D3D';
    ctx.fillRect(tx, ty, tileSize, tileSize);
    ctx.restore();
  }

  // 8. Hint From-Square & To-Square Highlight + Arrow (or origin-only Nudge ring in Step 1)
  if (op.hintRec && !isAnimating) {
    const vFrom = boardToView(op.hintRec.fromRow, op.hintRec.fromCol, flipped);
    const fx = gridX + vFrom.vCol * tileSize;
    const fy = gridY + vFrom.vRow * tileSize;

    if (op.hintRec.originOnly) {
      const pulse = 0.5 + 0.5 * Math.sin(rc.time * 4.5);
      const fromCenter = tileCenter(metrics, vFrom.vRow, vFrom.vCol);
      ctx.save();
      ctx.fillStyle = `rgba(230, 184, 92, ${0.18 + pulse * 0.14})`;
      ctx.fillRect(fx, fy, tileSize, tileSize);
      ctx.strokeStyle = palette.hintStroke;
      ctx.lineWidth = 3.5 + pulse * 1.2;
      ctx.strokeRect(fx + 2.5, fy + 2.5, tileSize - 5, tileSize - 5);
      ctx.strokeStyle = palette.accentTeal;
      ctx.globalAlpha = 0.58 + pulse * 0.36;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(
        fromCenter.x,
        fromCenter.y,
        Math.max(4, tileSize * (0.39 + pulse * 0.045)),
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.restore();
    } else {
      const vTo = boardToView(op.hintRec.toRow, op.hintRec.toCol, flipped);
      const tx = gridX + vTo.vCol * tileSize;
      const ty = gridY + vTo.vRow * tileSize;

      ctx.save();
      ctx.fillStyle = 'rgba(230, 184, 92, 0.22)';
      ctx.fillRect(fx, fy, tileSize, tileSize);
      ctx.strokeStyle = palette.hintStroke;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(fx + 2.5, fy + 2.5, tileSize - 5, tileSize - 5);

      ctx.fillStyle = palette.hintFill;
      ctx.fillRect(tx, ty, tileSize, tileSize);
      ctx.lineWidth = 4;
      ctx.strokeRect(tx + 3, ty + 3, tileSize - 6, tileSize - 6);
      ctx.restore();

      const fromCenter = tileCenter(metrics, vFrom.vRow, vFrom.vCol);
      const toCenter = tileCenter(metrics, vTo.vRow, vTo.vCol);
      drawHintArrow(
        ctx,
        fromCenter.x,
        fromCenter.y,
        toCenter.x,
        toCenter.y,
        palette.hintStroke,
        rc.time,
      );
    }
  }

  // 9. Keyboard Cursor Outline
  if (rc.cursor.visible) {
    const vCur = boardToView(rc.cursor.row, rc.cursor.col, flipped);
    const cx = gridX + vCur.vCol * tileSize;
    const cy = gridY + vCur.vRow * tileSize;
    ctx.save();
    ctx.strokeStyle = palette.cursorStroke;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(cx + 2, cy + 2, tileSize - 4, tileSize - 4);
    ctx.restore();
  }

  // 10. Y-Sorted Multi-Piece Rendering (All White & Black pieces, drag-lift, glide, castle rook slide!)
  interface DrawableItem {
    sortY: number;
    draw: () => void;
  }
  const items: DrawableItem[] = [];

  for (const p of board.pieces) {
    const isMovingMain = op.moveAnim?.pieceId === p.id;
    const isMovingCastleRook = op.moveAnim?.castleRook?.pieceId === p.id;
    const isSnapping = op.snapBack?.pieceId === p.id;
    const isSelected =
      selectedSquare !== null &&
      selectedSquare.row === p.row &&
      selectedSquare.col === p.col;
    const isDragging = rc.drag.active && isSelected && !isMovingMain;

    const vPos = boardToView(p.row, p.col, flipped);
    let drawX = gridX + vPos.vCol * tileSize;
    let drawY = gridY + vPos.vRow * tileSize;
    let liftY = 0;
    let scale = 1;
    let sortY = drawY + tileSize;

    if (isMovingMain && op.moveAnim) {
      const a = op.moveAnim;
      const t = Math.min(1, a.elapsed / Math.max(0.01, a.duration));
      const ease = 1 - Math.pow(1 - t, 3);
      const vFrom = boardToView(a.fromRow, a.fromCol, flipped);
      const vTo = boardToView(a.toRow, a.toCol, flipped);
      const fx =
        a.fromX !== undefined
          ? a.fromX - tileSize / 2
          : gridX + vFrom.vCol * tileSize;
      const fy =
        a.fromY !== undefined
          ? a.fromY - tileSize / 2
          : gridY + vFrom.vRow * tileSize;
      const tx = gridX + vTo.vCol * tileSize;
      const ty = gridY + vTo.vRow * tileSize;
      drawX = fx + (tx - fx) * ease;
      drawY = fy + (ty - fy) * ease;
      if (a.startLiftY !== undefined) {
        liftY = a.startLiftY * (1 - ease);
        scale = 1 + 0.05 * (1 - ease);
      } else if (a.isKnight) {
        const arcH = tileSize * (getConfig('knightArcHeightRatio') as number);
        liftY = Math.sin(t * Math.PI) * arcH;
      } else {
        liftY = Math.sin(t * Math.PI) * 5;
      }
      sortY = 90000 + drawY;
    } else if (isMovingCastleRook && op.moveAnim?.castleRook) {
      const a = op.moveAnim;
      const cr = a.castleRook!;
      const t = Math.min(1, a.elapsed / Math.max(0.01, a.duration));
      const ease = 1 - Math.pow(1 - t, 3);
      const vFrom = boardToView(cr.fromRow, cr.fromCol, flipped);
      const vTo = boardToView(cr.toRow, cr.toCol, flipped);
      const fx = gridX + vFrom.vCol * tileSize;
      const fy = gridY + vFrom.vRow * tileSize;
      const tx = gridX + vTo.vCol * tileSize;
      const ty = gridY + vTo.vRow * tileSize;
      drawX = fx + (tx - fx) * ease;
      drawY = fy + (ty - fy) * ease;
      liftY = Math.sin(t * Math.PI) * 4;
      sortY = 89000 + drawY;
    } else if (isDragging) {
      drawX = rc.drag.pointerX - tileSize / 2;
      drawY = rc.drag.pointerY - tileSize / 2;
      const baseLift = getConfig('dragLiftPx') as number;
      liftY = rc.drag.isTouch ? baseLift + 34 : 4;
      scale = rc.drag.isTouch ? 1.09 : 1.05;
      sortY = 99999;
    } else if (isSnapping && op.snapBack) {
      const sb = op.snapBack;
      const t = Math.min(1, sb.elapsed / Math.max(0.01, sb.duration));
      const ease = 1 - Math.pow(1 - t, 3);
      const vTo = boardToView(sb.toRow, sb.toCol, flipped);
      const fx = sb.fromX - tileSize / 2;
      const fy = sb.fromY - tileSize / 2;
      const tx = gridX + vTo.vCol * tileSize;
      const ty = gridY + vTo.vRow * tileSize;
      drawX = fx + (tx - fx) * ease;
      drawY = fy + (ty - fy) * ease;
      liftY = sb.startLiftY * (1 - ease);
      scale = 1 + 0.05 * (1 - ease);
      sortY = 99000;
    } else if (isSelected) {
      liftY = 3 + Math.sin(rc.time * 3.0) * 1.6;
      scale = 1.03;
      sortY = drawY + tileSize + 2;
    }

    items.push({
      sortY,
      draw: () =>
        drawOpeningBoardPiece(
          ctx,
          rc,
          p.color,
          p.type,
          drawX,
          drawY,
          tileSize,
          liftY,
          scale,
          isSelected,
          isDragging,
        ),
    });
  }

  items.sort((a, b) => a.sortY - b.sortY);
  for (const item of items) {
    item.draw();
  }

  // 11. Subtle Ripples & Particles
  for (const r of rc.ripples) {
    if (r.ttl <= 0) continue;
    const progress = 1 - r.ttl / Math.max(0.01, r.maxTtl);
    const radius = Math.max(1, r.radius + (r.maxRadius - r.radius) * progress);
    ctx.save();
    ctx.globalAlpha = Math.max(0, r.alpha * (1 - progress));
    ctx.strokeStyle = r.color;
    ctx.lineWidth = Math.max(1, 3.5 * (1 - progress));
    ctx.beginPath();
    ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const p of rc.particles) {
    if (p.ttl <= 0) continue;
    const ratio = p.ttl / Math.max(0.01, p.maxTtl);
    ctx.save();
    ctx.globalAlpha = Math.max(0, ratio);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(0.5, p.size * ratio), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 12. Chapter Progression Dot Strip under board (desktop only)
  if (!boardOnly) {
    const dotSpacing = 18;
    const totalW = (CHAPTERS.length - 1) * dotSpacing;
    const startDotX = frameX + frameSize / 2 - totalW / 2;
    const dotY = frameY + frameSize + 22;
    ctx.save();
    for (let i = 0; i < CHAPTERS.length; i++) {
      const ch = CHAPTERS[i];
      const active = ch.id === level.chapterId;
      ctx.fillStyle = active ? ch.accent : 'rgba(241, 238, 230, 0.32)';
      ctx.beginPath();
      ctx.arc(
        startDotX + i * dotSpacing,
        dotY,
        active ? 5 : 3.2,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }
}

export function renderBoardScene(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  rc: BoardRenderContext,
) {
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (rc.opening) {
    renderOpeningScene(ctx, canvasWidth, canvasHeight, rc, rc.opening);
    return;
  }

  const boardOnly = Boolean(rc.boardOnly);

  // 1. Background (bounded static scene -> camX = 0, camY = 0)
  drawStudioBackdrop(
    ctx,
    canvasWidth,
    canvasHeight,
    rc.backdropId,
    rc.palette,
    rc.assets,
    boardOnly,
  );
  if (!boardOnly) {
    // 2. Side Architectural Info & Pattern Cards (strictly outside chessboard bounds on desktop)
    drawLeftInfoCard(ctx, rc);
    drawRightDiagramCard(ctx, rc);
  }

  const {level, boardState, palette} = rc;
  const metrics = getBoardMetrics(level.boardSize, boardOnly);
  const {frameX, frameY, frameSize, gridX, gridY, gridSize, tileSize} = metrics;

  // 3. Chessboard Frame
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.36)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  drawRoundedRect(ctx, frameX, frameY, frameSize, frameSize, 20);
  ctx.fillStyle = palette.frameOuter;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.frameBorder;
  ctx.stroke();

  // Inner crisp trim around playable grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(gridX - 1.5, gridY - 1.5, gridSize + 3, gridSize + 3);
  ctx.restore();

  // 4. Board Squares + Threat Zones + Coordinates
  const threats =
    level.threatZonesActive && getConfig('showThreatOverlay')
      ? computeThreatSet(level, boardState.aliveMask)
      : null;

  for (let r = 0; r < level.boardSize; r++) {
    for (let c = 0; c < level.boardSize; c++) {
      const tx = gridX + c * tileSize;
      const ty = gridY + r * tileSize;
      const isLight = (r + c) % 2 === 0;
      ctx.fillStyle = isLight ? palette.lightSquare : palette.darkSquare;
      ctx.fillRect(tx, ty, tileSize, tileSize);

      // Last-move square highlight (high-contrast across all 4 board palettes)
      if (
        rc.lastMove &&
        ((r === rc.lastMove.fromRow && c === rc.lastMove.fromCol) ||
          (r === rc.lastMove.toRow && c === rc.lastMove.toCol))
      ) {
        ctx.fillStyle = palette.lastMoveTile;
        ctx.fillRect(tx, ty, tileSize, tileSize);
      }

      // Selected / active player square subtle tint
      if (r === boardState.playerRow && c === boardState.playerCol) {
        ctx.fillStyle = palette.selectedTile;
        ctx.fillRect(tx, ty, tileSize, tileSize);
      }

      // Promotion rank subtle top shimmer band
      if (level.promotionEnabled && r === 0 && boardState.playerPiece === 'pawn') {
        ctx.fillStyle = 'rgba(230, 184, 92, 0.22)';
        ctx.fillRect(tx, ty, tileSize, tileSize);
      }

      // King Threat Zones
      if (threats && isSquareThreatened(threats, r, c)) {
        drawThreatHatch(ctx, tx, ty, tileSize, palette);
      }
    }
  }

  // Coordinates along frame margin
  if (getConfig('showCoordinates')) {
    ctx.save();
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillStyle = palette.coordColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < level.boardSize; i++) {
      const fileLabel = String.fromCharCode(97 + i);
      const rankLabel = String(level.boardSize - i);
      ctx.fillText(fileLabel, gridX + (i + 0.5) * tileSize, frameY + frameSize - 13);
      ctx.fillText(rankLabel, frameX + 13, gridY + (i + 0.5) * tileSize);
    }
    ctx.restore();
  }

  // 5. Recent move faint trail
  if (rc.lastTrail && rc.lastTrail.ttl > 0) {
    const a = tileCenter(metrics, rc.lastTrail.fromRow, rc.lastTrail.fromCol);
    const b = tileCenter(metrics, rc.lastTrail.toRow, rc.lastTrail.toCol);
    ctx.save();
    ctx.globalAlpha = Math.min(0.45, rc.lastTrail.ttl * 1.1);
    ctx.strokeStyle = palette.accentTeal;
    ctx.lineWidth = Math.max(4, tileSize * 0.08);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Goal Ring Markers (animated spritesheet via SpriteRenderer!)
  if (level.goalSquares && level.goalSquares.length > 0) {
    const showGoal =
      level.mode === 'GOAL' ||
      (level.promotionEnabled && boardState.playerPiece === 'pawn');
    if (showGoal) {
      const goalSprite = rc.sprites.goals.studio;
      for (const g of level.goalSquares) {
        const gx = gridX + g.col * tileSize;
        const gy = gridY + g.row * tileSize;
        const pad = tileSize * 0.08;
        goalSprite.draw(
          ctx,
          rc.goalAnim,
          gx + pad,
          gy + pad,
          tileSize - pad * 2,
          tileSize - pad * 2,
          rc.assets,
        );
      }
    }
  }

  // 7. En Passant Visual Guide (dotted trail + EP badge)
  if (boardState.enPassant && level.enPassantIntro) {
    const ep = boardState.enPassant;
    const epCenter = tileCenter(metrics, ep.landRow, ep.landCol);
    const enemyCenter = tileCenter(
      metrics,
      level.enPassantIntro.toRow,
      level.enPassantIntro.toCol,
    );
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = palette.enPassantAccent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(enemyCenter.x, enemyCenter.y);
    ctx.lineTo(epCenter.x, epCenter.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // EP Pill
    const pw = 34;
    const ph = 18;
    drawRoundedRect(ctx, epCenter.x - pw / 2, epCenter.y + tileSize * 0.22, pw, ph, 9);
    ctx.fillStyle = palette.enPassantAccent;
    ctx.fill();
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#1E2428';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('EP', epCenter.x, epCenter.y + tileSize * 0.22 + ph / 2);
    ctx.restore();
  }

  // 8. Legal Move Dots, Hover Preview & Capturable Target Rings
  const isAnimating = Boolean(rc.moveAnim || rc.introAnim);
  if (!isAnimating) {
    // Origin tile ghost ring while dragging or clicking to select
    if (rc.drag.active || rc.selectPulse > 0) {
      const ox = gridX + boardState.playerCol * tileSize;
      const oy = gridY + boardState.playerRow * tileSize;
      const oc = tileCenter(metrics, boardState.playerRow, boardState.playerCol);
      ctx.save();
      if (rc.drag.active) {
        ctx.strokeStyle = palette.accentTeal;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 5]);
        ctx.strokeRect(ox + 4, oy + 4, tileSize - 8, tileSize - 8);
        ctx.setLineDash([]);

        // Origin-square ghost preview of the piece being dragged
        ctx.globalAlpha = 0.28;
        const gSize = tileSize * 0.86;
        drawVectorPieceOnCanvas(
          ctx,
          rc.pieceSet,
          boardState.playerPiece,
          'white',
          ox + (tileSize - gSize) / 2,
          oy + (tileSize - gSize) / 2,
          gSize,
          gSize,
        );
      }
      if (rc.selectPulse > 0) {
        const p = 1 - Math.min(1, rc.selectPulse / 0.28);
        ctx.globalAlpha = Math.max(0, 0.7 * (1 - p));
        ctx.strokeStyle = palette.accentTeal;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(
          oc.x,
          oc.y,
          Math.max(4, tileSize * (0.24 + p * 0.26)),
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
      ctx.restore();
    }

    const pulse = 0.5 + 0.5 * Math.sin(rc.time * 4.5);
    let dragHoverMatchedLegal = false;

    for (const m of rc.legalMoves) {
      const tx = gridX + m.col * tileSize;
      const ty = gridY + m.row * tileSize;
      const center = tileCenter(metrics, m.row, m.col);
      const isDragHovered =
        rc.drag.active && rc.drag.hoverRow === m.row && rc.drag.hoverCol === m.col;
      const isMouseHovered =
        !rc.drag.active &&
        rc.hoverTile !== null &&
        rc.hoverTile.row === m.row &&
        rc.hoverTile.col === m.col;
      const isHovered = isDragHovered || isMouseHovered;
      if (isDragHovered) dragHoverMatchedLegal = true;

      if (isHovered) {
        ctx.save();
        ctx.fillStyle = m.isCapture
          ? palette.captureFill
          : isDragHovered
            ? 'rgba(46, 125, 115, 0.34)'
            : 'rgba(46, 125, 115, 0.20)';
        ctx.fillRect(tx, ty, tileSize, tileSize);
        ctx.strokeStyle = m.isCapture
          ? m.isEnPassant
            ? palette.enPassantAccent
            : palette.captureRing
          : palette.accentTeal;
        ctx.lineWidth = isDragHovered ? 3.5 : 2.5;
        ctx.strokeRect(tx + 2.5, ty + 2.5, tileSize - 5, tileSize - 5);
        ctx.restore();
      }

      if (m.isCapture) {
        ctx.save();
        ctx.fillStyle = palette.captureFill;
        ctx.fillRect(tx, ty, tileSize, tileSize);

        // Pulsing crisp ring
        ctx.strokeStyle = m.isEnPassant ? palette.enPassantAccent : palette.captureRing;
        ctx.lineWidth = isHovered ? 4.5 : 3;
        const r = Math.max(4, tileSize * (0.37 + pulse * 0.025));
        ctx.beginPath();
        ctx.arc(center.x, center.y, r, 0, Math.PI * 2);
        ctx.stroke();

        // Subtle corner brackets (accessible shape affordance)
        const b = tileSize * 0.16;
        const ins = 5;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(tx + ins, ty + ins + b);
        ctx.lineTo(tx + ins, ty + ins);
        ctx.lineTo(tx + ins + b, ty + ins);
        ctx.moveTo(tx + tileSize - ins - b, ty + ins);
        ctx.lineTo(tx + tileSize - ins, ty + ins);
        ctx.lineTo(tx + tileSize - ins, ty + ins + b);
        ctx.moveTo(tx + ins, ty + tileSize - ins - b);
        ctx.lineTo(tx + ins, ty + tileSize - ins);
        ctx.lineTo(tx + ins + b, ty + tileSize - ins);
        ctx.moveTo(tx + tileSize - ins - b, ty + tileSize - ins);
        ctx.lineTo(tx + tileSize - ins, ty + tileSize - ins);
        ctx.lineTo(tx + tileSize - ins, ty + tileSize - ins - b);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        const dotR = Math.max(4, tileSize * (isHovered ? 0.175 : 0.135));
        ctx.fillStyle = palette.legalDot;
        ctx.beginPath();
        ctx.arc(center.x, center.y, dotR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = palette.legalDotRing;
        ctx.lineWidth = isHovered ? 2.5 : 2;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Subtle invalid-drop indicator when dragging over a non-legal in-bounds tile
    if (
      rc.drag.active &&
      !dragHoverMatchedLegal &&
      rc.drag.hoverRow >= 0 &&
      rc.drag.hoverCol >= 0 &&
      (rc.drag.hoverRow !== boardState.playerRow ||
        rc.drag.hoverCol !== boardState.playerCol)
    ) {
      const ix = gridX + rc.drag.hoverCol * tileSize;
      const iy = gridY + rc.drag.hoverRow * tileSize;
      ctx.save();
      ctx.strokeStyle = 'rgba(212, 101, 82, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(ix + 3, iy + 3, tileSize - 6, tileSize - 6);
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // 9. Error Tile Flash (clicking a guarded/illegal square)
  if (rc.errorTile && rc.errorTile.ttl > 0) {
    const tx = gridX + rc.errorTile.col * tileSize;
    const ty = gridY + rc.errorTile.row * tileSize;
    ctx.save();
    ctx.globalAlpha = Math.min(0.65, rc.errorTile.ttl * 2.2);
    ctx.fillStyle = '#D44D3D';
    ctx.fillRect(tx, ty, tileSize, tileSize);
    ctx.restore();
  }

  // 10. Hint Target Highlight + Directional Arrow
  if (rc.hintMove && !isAnimating) {
    const hx = gridX + rc.hintMove.toCol * tileSize;
    const hy = gridY + rc.hintMove.toRow * tileSize;
    ctx.save();
    ctx.fillStyle = palette.hintFill;
    ctx.fillRect(hx, hy, tileSize, tileSize);
    ctx.strokeStyle = palette.hintStroke;
    ctx.lineWidth = 4;
    ctx.strokeRect(hx + 3, hy + 3, tileSize - 6, tileSize - 6);
    ctx.restore();

    const pCenter = tileCenter(metrics, boardState.playerRow, boardState.playerCol);
    const hCenter = tileCenter(metrics, rc.hintMove.toRow, rc.hintMove.toCol);
    drawHintArrow(
      ctx,
      pCenter.x,
      pCenter.y,
      hCenter.x,
      hCenter.y,
      palette.hintStroke,
      rc.time,
    );
  }

  // 11. Keyboard Cursor Outline
  if (rc.cursor.visible) {
    const cx = gridX + rc.cursor.col * tileSize;
    const cy = gridY + rc.cursor.row * tileSize;
    ctx.save();
    ctx.strokeStyle = palette.cursorStroke;
    ctx.lineWidth = 3.5;
    ctx.strokeRect(cx + 2, cy + 2, tileSize - 4, tileSize - 4);
    ctx.restore();
  }

  // 12. Y-Sorted Pieces & Blockers (Oblique 3/4 Top-Down Depth Order!)
  interface DrawableItem {
    sortY: number;
    draw: () => void;
  }
  const items: DrawableItem[] = [];

  // Blockers
  for (const b of level.blockers) {
    const bx = gridX + b.col * tileSize;
    const by = gridY + b.row * tileSize;
    items.push({
      sortY: by + tileSize,
      draw: () => drawBlockerTile(ctx, bx, by, tileSize, rc.assets),
    });
  }

  // Enemies
  for (let i = 0; i < level.enemies.length; i++) {
    if ((boardState.aliveMask & (1 << i)) === 0) continue;
    const e = level.enemies[i];
    let ex = gridX + e.col * tileSize;
    let ey = gridY + e.row * tileSize;

    // En Passant opening intro glide
    if (rc.introAnim && rc.introAnim.enemyIndex === i) {
      const t = Math.min(1, rc.introAnim.elapsed / Math.max(0.01, rc.introAnim.duration));
      const ease = 1 - Math.pow(1 - t, 3);
      const fx = gridX + rc.introAnim.fromCol * tileSize;
      const fy = gridY + rc.introAnim.fromRow * tileSize;
      const tx = gridX + rc.introAnim.toCol * tileSize;
      const ty = gridY + rc.introAnim.toRow * tileSize;
      ex = fx + (tx - fx) * ease;
      ey = fy + (ty - fy) * ease;
    }

    const isProtected =
      Boolean(threats && isSquareThreatened(threats, e.row, e.col));

    items.push({
      sortY: ey + tileSize,
      draw: () => {
        // Crisp 2D vector piece set (Modern Flat, Classic Staunton, Study Diagram)
        const vSize = tileSize * 0.88;
        const vx = ex + (tileSize - vSize) / 2;
        const vy = ey + (tileSize - vSize) / 2;

        ctx.save();
        ctx.fillStyle = 'rgba(12, 16, 20, 0.14)';
        ctx.beginPath();
        ctx.ellipse(
          ex + tileSize / 2,
          ey + tileSize * 0.87,
          Math.max(4, tileSize * 0.29),
          Math.max(2, tileSize * 0.075),
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
        ctx.restore();

        const drawn = drawVectorPieceOnCanvas(
          ctx,
          rc.pieceSet,
          e.type,
          'black',
          vx,
          vy,
          vSize,
          vSize,
        );
        if (!drawn) {
          drawPieceFallback(
            ctx,
            ex + tileSize / 2,
            ey + tileSize / 2,
            tileSize,
            e.type,
            false,
          );
        }

        if (isProtected) {
          // Small protected-target coral ring at base
          ctx.save();
          ctx.strokeStyle = palette.captureRing;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(
            ex + tileSize / 2,
            ey + tileSize * 0.87,
            Math.max(5, tileSize * 0.34),
            Math.max(3, tileSize * 0.12),
            0,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
          ctx.restore();
        }
      },
    });
  }

  // Player Piece (handles idle, pickup press, live drag-lift, gentle snap-back, and smooth slide/Knight arc!)
  let playerX = gridX + boardState.playerCol * tileSize;
  let playerY = gridY + boardState.playerRow * tileSize;
  let liftY = 0;
  let pieceScale = 1;

  if (rc.moveAnim) {
    const t = Math.min(1, rc.moveAnim.elapsed / Math.max(0.01, rc.moveAnim.duration));
    const ease = 1 - Math.pow(1 - t, 3);
    const fx =
      rc.moveAnim.fromX !== undefined
        ? rc.moveAnim.fromX - tileSize / 2
        : gridX + rc.moveAnim.fromCol * tileSize;
    const fy =
      rc.moveAnim.fromY !== undefined
        ? rc.moveAnim.fromY - tileSize / 2
        : gridY + rc.moveAnim.fromRow * tileSize;
    const tx = gridX + rc.moveAnim.toCol * tileSize;
    const ty = gridY + rc.moveAnim.toRow * tileSize;
    playerX = fx + (tx - fx) * ease;
    playerY = fy + (ty - fy) * ease;
    if (rc.moveAnim.startLiftY !== undefined) {
      liftY = rc.moveAnim.startLiftY * (1 - ease);
      pieceScale = 1 + 0.06 * (1 - ease);
    } else if (rc.moveAnim.isKnight) {
      const arcH = tileSize * (getConfig('knightArcHeightRatio') as number);
      liftY = Math.sin(t * Math.PI) * arcH;
    } else {
      liftY = Math.sin(t * Math.PI) * 5;
    }
  } else if (rc.drag.active) {
    playerX = rc.drag.pointerX - tileSize / 2;
    playerY = rc.drag.pointerY - tileSize / 2;
    const baseLift = getConfig('dragLiftPx') as number;
    liftY = rc.drag.isTouch ? baseLift + 34 : 4;
    pieceScale = rc.drag.isTouch ? 1.09 : 1.05;
  } else if (rc.snapBack) {
    const t = Math.min(1, rc.snapBack.elapsed / Math.max(0.01, rc.snapBack.duration));
    const ease = 1 - Math.pow(1 - t, 3);
    const fx = rc.snapBack.fromX - tileSize / 2;
    const fy = rc.snapBack.fromY - tileSize / 2;
    const tx = gridX + boardState.playerCol * tileSize;
    const ty = gridY + boardState.playerRow * tileSize;
    playerX = fx + (tx - fx) * ease;
    playerY = fy + (ty - fy) * ease;
    liftY = rc.snapBack.startLiftY * (1 - ease) + 2 * ease;
    pieceScale = 1 + 0.06 * (1 - ease);
  } else {
    // Subtle breathing anticipation lift + gentle tactile pop on press/select
    const pressLift = rc.drag.pressed ? 6 : 0;
    const pulseLift = rc.selectPulse > 0 ? Math.sin((rc.selectPulse / 0.28) * Math.PI) * 5 : 0;
    liftY = 2 + Math.sin(rc.time * 2.6) * 1.8 + pressLift + pulseLift;
    pieceScale = rc.drag.pressed ? 1.04 : 1;
  }

  const playerPiece = rc.moveAnim ? rc.moveAnim.piece : boardState.playerPiece;
  const playerSortY =
    rc.drag.active || rc.snapBack !== null ? 99999 : playerY + tileSize + 2;

  items.push({
    sortY: playerSortY,
    draw: () => {
      // Ground contact shadow shrinks gently with lift
      const shadowScale = Math.max(0.58, 1 - liftY / 95);
      ctx.save();
      ctx.fillStyle = rc.drag.active
        ? 'rgba(12, 18, 22, 0.34)'
        : 'rgba(12, 18, 22, 0.28)';
      ctx.beginPath();
      ctx.ellipse(
        playerX + tileSize / 2,
        playerY + tileSize * (rc.drag.active ? 0.9 : 0.87),
        Math.max(4, tileSize * 0.31 * shadowScale),
        Math.max(2, tileSize * 0.11 * shadowScale),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();

      // Subtle teal selection halo under player piece (brighter on hover/press/drag)
      const isPlayerHovered =
        !rc.drag.active &&
        rc.hoverTile !== null &&
        rc.hoverTile.row === boardState.playerRow &&
        rc.hoverTile.col === boardState.playerCol;
      ctx.strokeStyle = palette.accentTeal;
      ctx.globalAlpha = rc.drag.active || rc.drag.pressed || isPlayerHovered ? 0.92 : 0.65;
      ctx.lineWidth = rc.drag.active || rc.drag.pressed || isPlayerHovered ? 2.8 : 2.2;
      ctx.beginPath();
      ctx.ellipse(
        playerX + tileSize / 2,
        playerY + tileSize * (rc.drag.active ? 0.9 : 0.87),
        Math.max(5, tileSize * (rc.drag.active ? 0.37 : 0.35)),
        Math.max(3, tileSize * 0.13),
        0,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
      ctx.restore();

      // Crisp 2D vector piece rendering (handles idle, selected, animating, and lifted drag!)
      const vSize = tileSize * 0.9 * pieceScale;
      const vx = playerX + (tileSize - vSize) / 2;
      const vy = playerY + (tileSize - vSize) / 2 - liftY;

      ctx.save();
      if (rc.drag.active) {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 6;
      }
      const drawn = drawVectorPieceOnCanvas(
        ctx,
        rc.pieceSet,
        playerPiece,
        'white',
        vx,
        vy,
        vSize,
        vSize,
      );
      ctx.restore();

      if (!drawn) {
        drawPieceFallback(
          ctx,
          playerX + tileSize / 2,
          playerY + tileSize / 2 - liftY,
          tileSize * pieceScale,
          playerPiece,
          true,
        );
      }
    },
  });

  items.sort((a, b) => a.sortY - b.sortY);
  for (const item of items) {
    item.draw();
  }

  // 13. Subtle Capture Ripples & Particles
  for (const r of rc.ripples) {
    if (r.ttl <= 0) continue;
    const progress = 1 - r.ttl / Math.max(0.01, r.maxTtl);
    const radius = Math.max(1, r.radius + (r.maxRadius - r.radius) * progress);
    ctx.save();
    ctx.globalAlpha = Math.max(0, r.alpha * (1 - progress));
    ctx.strokeStyle = r.color;
    ctx.lineWidth = Math.max(1, 3.5 * (1 - progress));
    ctx.beginPath();
    ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const p of rc.particles) {
    if (p.ttl <= 0) continue;
    const ratio = p.ttl / Math.max(0.01, p.maxTtl);
    ctx.save();
    ctx.globalAlpha = Math.max(0, ratio);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(0.5, p.size * ratio), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Keep CHAPTERS referenced cleanly for progression indicator strip under board (desktop only)
  if (!boardOnly) {
    const dotSpacing = 18;
    const totalW = (CHAPTERS.length - 1) * dotSpacing;
    const startDotX = frameX + frameSize / 2 - totalW / 2;
    const dotY = frameY + frameSize + 22;
    ctx.save();
    for (let i = 0; i < CHAPTERS.length; i++) {
      const ch = CHAPTERS[i];
      const active = ch.id === level.chapterId;
      ctx.fillStyle = active ? ch.accent : 'rgba(241, 238, 230, 0.32)';
      ctx.beginPath();
      ctx.arc(
        startDotX + i * dotSpacing,
        dotY,
        active ? 5 : 3.2,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }
}
