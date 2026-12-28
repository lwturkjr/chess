import {PieceType} from './chessLevels';

export type PieceSetId = 'staunton' | 'flat' | 'diagram';
export type VectorPieceSetId = PieceSetId;
export type PieceSide = 'white' | 'black';

export interface PieceSetMeta {
  id: PieceSetId;
  name: string;
  subtitle: string;
}

export const PIECE_SETS: PieceSetMeta[] = [
  {
    id: 'flat',
    name: 'Modern Flat',
    subtitle: 'Clean solid silhouettes',
  },
  {
    id: 'staunton',
    name: 'Classic Staunton',
    subtitle: 'Crisp traditional contours',
  },
  {
    id: 'diagram',
    name: 'Study Diagram',
    subtitle: 'Minimalist book print style',
  },
];

export function isValidPieceSet(value: unknown): value is PieceSetId {
  return value === 'staunton' || value === 'flat' || value === 'diagram';
}

export function getPieceSetMeta(id: PieceSetId): PieceSetMeta {
  return PIECE_SETS.find((s) => s.id === id) ?? PIECE_SETS[0];
}

interface StyleColors {
  fill: string;
  stroke: string;
  strokeWidth: number;
  detailStroke: string;
  detailWidth: number;
  detailFill: string;
  outerHalo?: string;
}

function getStyleColors(
  setId: VectorPieceSetId,
  side: PieceSide,
): StyleColors {
  if (setId === 'staunton') {
    if (side === 'white') {
      return {
        fill: '#FFFFFF',
        stroke: '#1A1E24',
        strokeWidth: 1.55,
        detailStroke: '#1A1E24',
        detailWidth: 1.25,
        detailFill: '#1A1E24',
      };
    }
    return {
      fill: '#23272F',
      stroke: '#111419',
      strokeWidth: 1.5,
      detailStroke: '#ECEFF4',
      detailWidth: 1.25,
      detailFill: '#ECEFF4',
      outerHalo: 'rgba(255, 255, 255, 0.22)',
    };
  }

  if (setId === 'flat') {
    if (side === 'white') {
      return {
        fill: '#FAF9F5',
        stroke: '#262E36',
        strokeWidth: 1.35,
        detailStroke: '#262E36',
        detailWidth: 1.55,
        detailFill: '#262E36',
      };
    }
    return {
      fill: '#222831',
      stroke: '#13171D',
      strokeWidth: 1.25,
      detailStroke: '#F2F4F7',
      detailWidth: 1.55,
      detailFill: '#F2F4F7',
      outerHalo: 'rgba(245, 247, 250, 0.34)',
    };
  }

  // 'diagram' — crisp print-book diagram style
  if (side === 'white') {
    return {
      fill: '#FFFFFF',
      stroke: '#14171B',
      strokeWidth: 1.9,
      detailStroke: '#14171B',
      detailWidth: 1.35,
      detailFill: '#14171B',
    };
  }
  return {
    fill: '#16191E',
    stroke: '#16191E',
    strokeWidth: 1.4,
    detailStroke: '#FFFFFF',
    detailWidth: 1.35,
    detailFill: '#FFFFFF',
    outerHalo: 'rgba(255, 255, 255, 0.28)',
  };
}

/**
 * Generates crisp, self-contained inner SVG elements on a 45x45 viewBox
 * for Classic Staunton, Modern Flat, and Study Diagram sets.
 */
function buildPieceInnerSvg(
  setId: VectorPieceSetId,
  piece: PieceType,
  side: PieceSide,
  colorOverride?: StyleColors,
): string {
  const c = colorOverride ?? getStyleColors(setId, side);
  const isFlat = setId === 'flat';
  const isDiagram = setId === 'diagram';
  const isBlack = side === 'black';

  // Soft outer rim for dark pieces so they separate cleanly on dark board squares
  const haloOpen = c.outerHalo
    ? `<g stroke="${c.outerHalo}" stroke-width="${(c.strokeWidth + 1.5).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round" fill="none">`
    : '';
  const haloClose = c.outerHalo ? '</g>' : '';

  const baseGroupOpen = `<g fill="${c.fill}" stroke="${c.stroke}" stroke-width="${c.strokeWidth}" stroke-linejoin="round" stroke-linecap="round">`;
  const detailOpen = `<g fill="none" stroke="${c.detailStroke}" stroke-width="${c.detailWidth}" stroke-linecap="round" stroke-linejoin="round">`;

  switch (piece) {
    case 'pawn': {
      const silhouette = `
        <path d="M 10.5 39.5 L 34.5 39.5 C 34.5 36.2 31.8 34.2 28.6 33.4 C 27.1 29.5 26.2 25.4 26.5 21.8 L 28.4 20.6 C 28.8 20.3 28.8 19.3 28.2 19.0 L 25.6 18.2 C 27.3 17.0 28.2 15.1 28.2 13.0 C 28.2 9.8 25.65 7.2 22.5 7.2 C 19.35 7.2 16.8 9.8 16.8 13.0 C 16.8 15.1 17.7 17.0 19.4 18.2 L 16.8 19.0 C 16.2 19.3 16.2 20.3 16.6 20.6 L 18.5 21.8 C 18.8 25.4 17.9 29.5 16.4 33.4 C 13.2 34.2 10.5 36.2 10.5 39.5 Z" />
      `;
      if (isFlat) {
        return `${haloOpen}${silhouette}${haloClose}${baseGroupOpen}${silhouette}</g>`;
      }
      const details = isDiagram
        ? `
          <path d="M 18.0 21.2 C 20.8 22.0 24.2 22.0 27.0 21.2" />
          <path d="M 15.6 33.8 C 19.8 34.8 25.2 34.8 29.4 33.8" />
          <path d="M 12.6 37.0 L 32.4 37.0" />
        `
        : `
          <path d="M 17.8 20.9 C 20.8 21.8 24.2 21.8 27.2 20.9" />
          <path d="M 15.8 33.7 C 19.8 34.8 25.2 34.8 29.2 33.7" />
          <path d="M 12.2 36.8 L 32.8 36.8" />
          ${
            !isBlack
              ? '<path d="M 19.6 11.4 C 20.2 10.0 21.6 9.3 23.2 9.5" stroke="#B7C0C8" stroke-width="1.15" />'
              : ''
          }
        `;
      return `${haloOpen}${silhouette}${haloClose}${baseGroupOpen}${silhouette}</g>${detailOpen}${details}</g>`;
    }

    case 'rook': {
      const silhouette = `
        <path d="M 9.5 39.5 L 35.5 39.5 L 35.5 35.8 L 32.8 33.5 L 30.8 31.2 L 30.2 17.5 L 33.5 14.5 L 33.5 7.5 L 28.5 7.5 L 28.5 11.2 L 25.0 11.2 L 25.0 7.5 L 20.0 7.5 L 20.0 11.2 L 16.5 11.2 L 16.5 7.5 L 11.5 7.5 L 11.5 14.5 L 14.8 17.5 L 14.2 31.2 L 12.2 33.5 L 9.5 35.8 Z" />
      `;
      if (isFlat) {
        const flatAccent = isBlack
          ? `<path d="M 12.2 35.9 L 32.8 35.9" stroke="${c.detailStroke}" stroke-width="1.2" stroke-opacity="0.45" />`
          : '';
        return `${haloOpen}${silhouette}${haloClose}${baseGroupOpen}${silhouette}</g>${flatAccent}`;
      }
      const details = `
        <path d="M 12.8 14.5 L 32.2 14.5" />
        <path d="M 15.4 17.5 L 29.6 17.5" />
        <path d="M 14.8 31.2 L 30.2 31.2" />
        <path d="M 12.6 33.8 L 32.4 33.8" />
        <path d="M 11.0 36.5 L 34.0 36.5" />
      `;
      return `${haloOpen}${silhouette}${haloClose}${baseGroupOpen}${silhouette}</g>${detailOpen}${details}</g>`;
    }

    case 'knight': {
      const silhouette = `
        <path d="M 9.8 39.5 L 35.4 39.5 C 35.4 37.0 34.4 35.2 33.2 34.2 C 34.8 28.4 35.4 20.8 32.0 14.8 C 29.8 11.0 26.5 9.2 23.4 8.8 L 21.8 5.8 C 21.4 5.2 20.4 5.3 20.0 6.0 L 18.4 9.2 C 15.8 10.6 13.4 13.0 11.6 16.2 L 8.9 20.3 C 8.2 21.4 8.5 22.9 9.5 23.6 L 11.8 24.8 C 12.8 25.3 14.1 24.9 14.7 23.9 L 15.8 22.1 C 16.9 21.6 18.4 20.7 19.6 19.6 C 18.7 23.0 16.8 25.6 14.2 28.6 C 12.6 30.5 11.8 32.6 11.8 34.6 C 10.5 35.5 9.8 37.2 9.8 39.5 Z" />
      `;
      if (isFlat) {
        const flatCutouts = `
          <circle cx="16.4" cy="14.5" r="1.45" fill="${c.detailFill}" stroke="none" />
          <path d="M 11.2 21.4 L 12.3 20.4" stroke="${c.detailStroke}" stroke-width="1.3" stroke-linecap="round" />
        `;
        return `${haloOpen}${silhouette}${haloClose}${baseGroupOpen}${silhouette}</g>${flatCutouts}`;
      }
      const details = isDiagram
        ? `
          <path d="M 22.2 10.6 C 27.2 11.8 30.8 16.2 31.6 23.2 C 32.1 27.4 31.4 31.0 30.2 34.2" />
          <path d="M 14.0 22.4 C 16.4 21.8 18.8 20.2 20.4 18.2" />
          <path d="M 12.2 34.6 L 33.0 34.6" />
          <path d="M 11.4 37.1 L 33.8 37.1" />
        `
        : `
          <path d="M 22.8 10.6 C 27.6 12.0 31.1 16.6 31.8 23.4 C 32.2 27.4 31.5 31.0 30.2 34.0" />
          <path d="M 14.4 22.4 C 16.6 21.8 18.9 20.2 20.4 18.2" />
          <path d="M 12.2 34.6 L 32.8 34.6" />
          <path d="M 11.2 37.1 L 33.8 37.1" />
        `;
      const eyeAndNostril = `
        <circle cx="16.2" cy="14.4" r="1.35" fill="${c.detailFill}" stroke="none" />
        <ellipse cx="11.0" cy="21.4" rx="0.95" ry="0.65" transform="rotate(-35 11.0 21.4)" fill="${c.detailFill}" stroke="none" />
      `;
      return `${haloOpen}${silhouette}${haloClose}${baseGroupOpen}${silhouette}</g>${detailOpen}${details}</g>${eyeAndNostril}`;
    }

    case 'bishop': {
      const silhouette = `
        <path d="M 22.5 5.2 C 21.1 5.2 20.0 6.3 20.0 7.7 C 20.0 8.6 20.5 9.4 21.2 9.8 C 16.4 12.2 13.4 16.8 13.8 22.0 C 14.1 25.0 15.8 27.2 17.4 28.8 L 15.8 30.6 C 15.4 31.0 15.6 31.8 16.2 32.0 L 17.6 32.4 C 15.6 34.2 12.4 35.6 9.6 36.8 L 10.5 39.5 C 14.5 38.6 18.6 37.8 22.5 37.8 C 26.4 37.8 30.5 38.6 34.5 39.5 L 35.4 36.8 C 32.6 35.6 29.4 34.2 27.4 32.4 L 28.8 32.0 C 29.4 31.8 29.6 31.0 29.2 30.6 L 27.6 28.8 C 29.2 27.2 30.9 25.0 31.2 22.0 C 31.6 16.8 28.6 12.2 23.8 9.8 C 24.5 9.4 25.0 8.6 25.0 7.7 C 25.0 6.3 23.9 5.2 22.5 5.2 Z" />
      `;
      if (isFlat) {
        // Bold unmistakable diagonal mitre notch
        const notch = `
          <path d="M 28.4 13.8 L 21.4 20.8" stroke="${c.detailStroke}" stroke-width="2.1" stroke-linecap="round" />
          <path d="M 16.8 30.8 C 20.4 31.8 24.6 31.8 28.2 30.8" stroke="${c.detailStroke}" stroke-width="1.25" stroke-opacity="${isBlack ? '0.65' : '0.45'}" fill="none" />
        `;
        return `${haloOpen}${silhouette}${haloClose}${baseGroupOpen}${silhouette}</g>${notch}`;
      }
      const details = isDiagram
        ? `
          <path d="M 28.2 13.8 L 21.4 20.6" stroke-width="1.8" />
          <path d="M 22.5 15.2 L 22.5 21.8" />
          <path d="M 19.5 18.5 L 25.5 18.5" />
          <path d="M 17.5 28.8 C 20.6 29.8 24.4 29.8 27.5 28.8" />
          <path d="M 17.2 32.2 C 20.5 33.2 24.5 33.2 27.8 32.2" />
          <path d="M 14.0 36.2 C 18.8 35.0 26.2 35.0 31.0 36.2" />
        `
        : `
          <path d="M 28.3 13.8 L 21.6 20.5" stroke-width="1.85" />
          <path d="M 19.6 18.8 L 25.4 18.8" />
          <path d="M 22.5 15.8 L 22.5 21.8" />
          <path d="M 17.4 28.8 C 20.6 29.8 24.4 29.8 27.6 28.8" />
          <path d="M 17.2 32.2 C 20.5 33.2 24.5 33.2 27.8 32.2" />
          <path d="M 13.8 36.4 C 19.0 35.1 26.0 35.1 31.2 36.4" />
        `;
      return `${haloOpen}${silhouette}${haloClose}${baseGroupOpen}${silhouette}</g>${detailOpen}${details}</g>`;
    }

    case 'queen': {
      const crownBody = `
        <path d="M 11.2 39.2 C 18.2 40.6 26.8 40.6 33.8 39.2 L 34.4 35.2 L 32.2 31.6 L 37.2 16.0 L 30.8 24.2 L 29.8 12.2 L 25.2 23.0 L 22.5 10.5 L 19.8 23.0 L 15.2 12.2 L 14.2 24.2 L 7.8 16.0 L 12.8 31.6 L 10.6 35.2 Z" />
      `;
      const pearls = `
        <circle cx="7.0" cy="14.2" r="2.0" />
        <circle cx="14.8" cy="10.2" r="2.0" />
        <circle cx="22.5" cy="8.4" r="2.15" />
        <circle cx="30.2" cy="10.2" r="2.0" />
        <circle cx="38.0" cy="14.2" r="2.0" />
      `;
      const silhouette = `${crownBody}${pearls}`;
      if (isFlat) {
        const flatBand = `
          <path d="M 12.6 31.8 C 18.8 33.3 26.2 33.3 32.4 31.8" stroke="${c.detailStroke}" stroke-width="1.35" stroke-opacity="${isBlack ? '0.68' : '0.45'}" fill="none" />
        `;
        return `${haloOpen}${silhouette}${haloClose}${baseGroupOpen}${silhouette}</g>${flatBand}`;
      }
      const details = `
        <path d="M 13.0 31.6 C 18.8 33.1 26.2 33.1 32.0 31.6" />
        <path d="M 11.6 34.6 C 18.4 36.2 26.6 36.2 33.4 34.6" />
        <path d="M 11.4 37.3 C 18.4 38.8 26.6 38.8 33.6 37.3" />
      `;
      return `${haloOpen}${silhouette}${haloClose}${baseGroupOpen}${silhouette}</g>${detailOpen}${details}</g>`;
    }

    case 'king': {
      const cross = `
        <path d="M 21.0 12.2 L 21.0 8.8 L 17.8 8.8 L 17.8 6.4 L 21.0 6.4 L 21.0 4.0 L 24.0 4.0 L 24.0 6.4 L 27.2 6.4 L 27.2 8.8 L 24.0 8.8 L 24.0 12.2 Z" />
      `;
      const body = `
        <path d="M 11.2 39.2 C 18.2 40.6 26.8 40.6 33.8 39.2 L 34.2 35.0 L 32.0 31.2 C 35.8 27.6 37.4 22.8 35.6 18.4 C 34.2 15.0 30.4 13.8 27.0 15.4 C 25.4 16.1 24.5 17.2 24.1 17.8 C 24.8 14.8 24.4 12.4 22.5 11.8 C 20.6 12.4 20.2 14.8 20.9 17.8 C 20.5 17.2 19.6 16.1 18.0 15.4 C 14.6 13.8 10.8 15.0 9.4 18.4 C 7.6 22.8 9.2 27.6 13.0 31.2 L 10.8 35.0 Z" />
      `;
      const silhouette = `${cross}${body}`;
      if (isFlat) {
        const flatBand = `
          <path d="M 13.0 31.4 C 18.8 32.9 26.2 32.9 32.0 31.4" stroke="${c.detailStroke}" stroke-width="1.4" stroke-opacity="${isBlack ? '0.68' : '0.45'}" fill="none" />
        `;
        return `${haloOpen}${silhouette}${haloClose}${baseGroupOpen}${silhouette}</g>${flatBand}`;
      }
      const details = `
        <path d="M 22.5 13.4 L 22.5 30.8" />
        <path d="M 13.8 29.6 C 11.2 25.8 11.2 20.4 13.8 18.2 C 16.4 16.0 20.2 18.0 21.8 22.0" />
        <path d="M 31.2 29.6 C 33.8 25.8 33.8 20.4 31.2 18.2 C 28.6 16.0 24.8 18.0 23.2 22.0" />
        <path d="M 13.0 31.4 C 18.8 32.9 26.2 32.9 32.0 31.4" />
        <path d="M 11.6 34.6 C 18.4 36.2 26.6 36.2 33.4 34.6" />
        <path d="M 11.4 37.3 C 18.4 38.8 26.6 38.8 33.6 37.3" />
      `;
      return `${haloOpen}${silhouette}${haloClose}${baseGroupOpen}${silhouette}</g>${detailOpen}${details}</g>`;
    }
  }
}

export function getPieceSvgMarkup(
  setId: VectorPieceSetId,
  piece: PieceType,
  side: PieceSide,
): string {
  const inner = buildPieceInnerSvg(setId, piece, side);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" width="256" height="256">${inner}</svg>`;
}

export function getPieceSvgInnerMarkup(
  setId: VectorPieceSetId,
  piece: PieceType,
  side: PieceSide,
): string {
  return buildPieceInnerSvg(setId, piece, side);
}

// ============================================================================
// HIGH-DPI OFFSCREEN BITMAP CACHE (60 FPS Canvas Rendering)
// ============================================================================

const BITMAP_RESOLUTION = 256;
const bitmapCache = new Map<string, HTMLCanvasElement>();
const loadingKeys = new Set<string>();

function cacheKey(
  setId: VectorPieceSetId,
  piece: PieceType,
  side: PieceSide,
): string {
  return `${setId}:${side}:${piece}`;
}

function requestPieceBitmap(
  setId: VectorPieceSetId,
  piece: PieceType,
  side: PieceSide,
): HTMLCanvasElement | null {
  const key = cacheKey(setId, piece, side);
  const existing = bitmapCache.get(key);
  if (existing) return existing;

  if (loadingKeys.has(key) || typeof Image === 'undefined') {
    return null;
  }
  loadingKeys.add(key);

  const svg = getPieceSvgMarkup(setId, piece, side);
  const dataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const img = new Image();
  img.onload = () => {
    loadingKeys.delete(key);
    try {
      const offscreen = document.createElement('canvas');
      offscreen.width = BITMAP_RESOLUTION;
      offscreen.height = BITMAP_RESOLUTION;
      const octx = offscreen.getContext('2d');
      if (octx) {
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = 'high';
        octx.clearRect(0, 0, BITMAP_RESOLUTION, BITMAP_RESOLUTION);
        octx.drawImage(img, 0, 0, BITMAP_RESOLUTION, BITMAP_RESOLUTION);
        bitmapCache.set(key, offscreen);
      }
    } catch {
      // Fallback handled gracefully by caller
    }
  };
  img.onerror = () => {
    loadingKeys.delete(key);
  };
  img.src = dataUri;

  return null;
}

const ALL_VECTOR_SETS: VectorPieceSetId[] = ['staunton', 'flat', 'diagram'];
const ALL_PIECES: PieceType[] = [
  'pawn',
  'rook',
  'knight',
  'bishop',
  'queen',
  'king',
];
const ALL_SIDES: PieceSide[] = ['white', 'black'];

let preloaded = false;

/**
 * Eagerly rasterizes all 36 vector piece variants (3 sets x 6 pieces x 2 sides)
 * into 256x256 offscreen canvases so live-switching is instantaneous at 60 FPS.
 */
export function preloadAllVectorPieceSets(): void {
  if (preloaded || typeof document === 'undefined') return;
  preloaded = true;
  for (const setId of ALL_VECTOR_SETS) {
    for (const side of ALL_SIDES) {
      for (const piece of ALL_PIECES) {
        requestPieceBitmap(setId, piece, side);
      }
    }
  }
}

/**
 * Draws a cached Retina/high-DPI vector piece onto a 2D canvas context.
 * Returns true if the rasterized bitmap was drawn, false if still decoding.
 */
export function drawVectorPieceOnCanvas(
  ctx: CanvasRenderingContext2D,
  setId: VectorPieceSetId,
  piece: PieceType,
  side: PieceSide,
  x: number,
  y: number,
  width: number,
  height: number,
): boolean {
  const bmp = requestPieceBitmap(setId, piece, side);
  if (!bmp || bmp.width <= 0 || bmp.height <= 0) {
    return false;
  }
  ctx.drawImage(bmp, x, y, width, height);
  return true;
}
