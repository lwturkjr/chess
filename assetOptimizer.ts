import {useEffect, useState} from 'react';
import {getConfig} from './constants';

export type DrawableImage = HTMLImageElement | HTMLCanvasElement;
export type AssetMap = Record<string, DrawableImage | null>;

export interface SpriteBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BakedSpriteMeta {
  frameWidth: number;
  frameHeight: number;
  totalFrames: number;
  contentBox: SpriteBox;
  anchor: 'grounded' | 'center';
}

export type AssetBakeSpec =
  | {
      kind: 'sprite';
      url: string;
      frameWidth: number;
      frameHeight: number;
      totalFrames: number;
      contentBox: SpriteBox;
      anchor: 'grounded' | 'center';
      /** Number of evenly spaced frames to sample (1 = Frame 0 only; <= 8 for animated strips). */
      sampleFrames: number;
      /** Target max dimension (width or height) in pixels. */
      maxDim: number;
    }
  | {
      kind: 'static';
      url: string;
      contentBox?: SpriteBox;
      /** Target max width in pixels (aspect ratio strictly preserved). */
      maxWidth: number;
    };

// WeakMap metadata keeps SpriteRenderer aware of baked frame geometry with zero leak risk.
const bakedMetaMap = new WeakMap<HTMLCanvasElement, BakedSpriteMeta>();

export function getBakedSpriteMeta(
  drawable: DrawableImage | null | undefined,
): BakedSpriteMeta | null {
  if (!drawable || typeof HTMLCanvasElement === 'undefined') return null;
  if (drawable instanceof HTMLCanvasElement) {
    return bakedMetaMap.get(drawable) ?? null;
  }
  return null;
}

export function isDrawableReady(
  el: DrawableImage | null | undefined,
): el is DrawableImage {
  if (!el) return false;
  if (typeof HTMLCanvasElement !== 'undefined' && el instanceof HTMLCanvasElement) {
    return el.width > 0 && el.height > 0;
  }
  const img = el as HTMLImageElement;
  return Boolean(img.complete && img.naturalWidth > 0 && img.naturalHeight > 0);
}

export function getDrawableSize(el: DrawableImage): {
  width: number;
  height: number;
} {
  if (typeof HTMLCanvasElement !== 'undefined' && el instanceof HTMLCanvasElement) {
    return {width: el.width, height: el.height};
  }
  const img = el as HTMLImageElement;
  return {width: img.naturalWidth, height: img.naturalHeight};
}

/**
 * Safely draws a baked canvas or loaded image onto a target box with geometric fallback.
 */
export function drawOptimizedAsset(
  ctx: CanvasRenderingContext2D,
  img: DrawableImage | null | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  fallbackDraw: (ctx: CanvasRenderingContext2D) => void,
): void {
  if (isDrawableReady(img)) {
    ctx.drawImage(img, x, y, w, h);
  } else {
    fallbackDraw(ctx);
  }
}

/**
 * Draws a static baked canvas or loaded image across the full viewport with solid fallback.
 */
export function drawOptimizedBackground(
  ctx: CanvasRenderingContext2D,
  bgImg: DrawableImage | null | undefined,
  canvasWidth: number,
  canvasHeight: number,
  fallbackColor = '#222222',
): void {
  if (isDrawableReady(bgImg)) {
    ctx.drawImage(bgImg, 0, 0, canvasWidth, canvasHeight);
  } else {
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }
}

function isCompactViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerWidth < 768;
}

function isCorpSsoHostUrl(url: string): boolean {
  try {
    const resolved = new URL(
      url,
      typeof window !== 'undefined'
        ? window.location.href
        : 'https://localhost/',
    );
    const host = resolved.hostname.toLowerCase();
    return (
      host.endsWith('.corp.google.com') ||
      host.endsWith('.corp.googleusercontent.com') ||
      host.endsWith('.googleplex.com')
    );
  } catch {
    return false;
  }
}

/**
 * Releases raw decoded image memory immediately after baking to a compact offscreen canvas.
 */
function releaseRawImage(img: HTMLImageElement): void {
  img.onload = null;
  img.onerror = null;
  try {
    img.src = '';
  } catch {
    // Ignore detached element assignment issues.
  }
}

/**
 * Progressively downscales a cropped region in crisp halving steps with high-quality
 * bilinear/bicubic smoothing to avoid aliasing/shimmering on steep reductions.
 */
function progressiveDownscale(
  source: HTMLImageElement | HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  targetW: number,
  targetH: number,
): HTMLCanvasElement {
  const dstW = Math.max(1, Math.round(targetW));
  const dstH = Math.max(1, Math.round(targetH));
  const srcW = Math.max(1, Math.round(sw));
  const srcH = Math.max(1, Math.round(sh));

  // Step 1: Isolate exact crop first so neighboring spritesheet frames never bleed in.
  let current = document.createElement('canvas');
  current.width = srcW;
  current.height = srcH;
  const c0 = current.getContext('2d');
  if (c0) {
    c0.imageSmoothingEnabled = true;
    c0.imageSmoothingQuality = 'high';
    c0.clearRect(0, 0, srcW, srcH);
    c0.drawImage(source, sx, sy, sw, sh, 0, 0, srcW, srcH);
  }

  let curW = srcW;
  let curH = srcH;

  // Step 2: Halve progressively while strictly more than 2x target dimensions.
  while (curW * 0.5 > dstW || curH * 0.5 > dstH) {
    const nextW = Math.max(dstW, Math.round(curW * 0.5));
    const nextH = Math.max(dstH, Math.round(curH * 0.5));
    if (nextW === curW && nextH === curH) break;

    const step = document.createElement('canvas');
    step.width = nextW;
    step.height = nextH;
    const sctx = step.getContext('2d');
    if (sctx) {
      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = 'high';
      sctx.clearRect(0, 0, nextW, nextH);
      sctx.drawImage(current, 0, 0, curW, curH, 0, 0, nextW, nextH);
    }

    // Reclaim scratch buffer right away.
    current.width = 0;
    current.height = 0;
    current = step;
    curW = nextW;
    curH = nextH;
  }

  if (curW === dstW && curH === dstH) {
    return current;
  }

  // Step 3: Final exact resize into target dimensions.
  const out = document.createElement('canvas');
  out.width = dstW;
  out.height = dstH;
  const octx = out.getContext('2d');
  if (octx) {
    octx.imageSmoothingEnabled = true;
    octx.imageSmoothingQuality = 'high';
    octx.clearRect(0, 0, dstW, dstH);
    octx.drawImage(current, 0, 0, curW, curH, 0, 0, dstW, dstH);
  }
  current.width = 0;
  current.height = 0;
  return out;
}

function bakeSpriteToCanvas(
  img: HTMLImageElement,
  spec: Extract<AssetBakeSpec, {kind: 'sprite'}>,
): HTMLCanvasElement | null {
  const fw = Math.max(1, spec.frameWidth);
  const fh = Math.max(1, spec.frameHeight);
  const box = spec.contentBox;
  const sxBase = Math.max(0, Math.min(box.x, fw - 1));
  const syBase = Math.max(0, Math.min(box.y, fh - 1));
  const sw = Math.max(1, Math.min(box.width, fw - sxBase));
  const sh = Math.max(1, Math.min(box.height, fh - syBase));

  if (img.naturalWidth < sxBase + sw || img.naturalHeight < syBase + sh) {
    return null;
  }

  const maxDim = Math.max(16, spec.maxDim);
  const scale = Math.min(1, maxDim / Math.max(sw, sh));
  const outW = Math.max(1, Math.round(sw * scale));
  const outH = Math.max(1, Math.round(sh * scale));

  const framesPerRow = Math.max(1, Math.floor(img.naturalWidth / fw));
  const totalAvailable = Math.max(1, spec.totalFrames);
  const requested = Math.max(1, Math.min(spec.sampleFrames, 8, totalAvailable));
  const indices: number[] = [];
  if (requested === 1) {
    indices.push(0);
  } else {
    for (let i = 0; i < requested; i++) {
      indices.push(Math.floor((i * totalAvailable) / requested));
    }
  }

  const baked = document.createElement('canvas');
  baked.width = outW * indices.length;
  baked.height = outH;
  const bctx = baked.getContext('2d');
  if (!bctx) return null;
  bctx.imageSmoothingEnabled = true;
  bctx.imageSmoothingQuality = 'high';
  bctx.clearRect(0, 0, baked.width, baked.height);

  for (let i = 0; i < indices.length; i++) {
    const fIdx = indices[i];
    const cellX = (fIdx % framesPerRow) * fw;
    const cellY = Math.floor(fIdx / framesPerRow) * fh;
    const frameCanvas = progressiveDownscale(
      img,
      cellX + sxBase,
      cellY + syBase,
      sw,
      sh,
      outW,
      outH,
    );
    bctx.drawImage(frameCanvas, i * outW, 0, outW, outH);
    frameCanvas.width = 0;
    frameCanvas.height = 0;
  }

  bakedMetaMap.set(baked, {
    frameWidth: outW,
    frameHeight: outH,
    totalFrames: indices.length,
    contentBox: {x: 0, y: 0, width: outW, height: outH},
    anchor: spec.anchor,
  });

  return baked;
}

function bakeStaticToCanvas(
  img: HTMLImageElement,
  spec: Extract<AssetBakeSpec, {kind: 'static'}>,
): HTMLCanvasElement {
  const box = spec.contentBox;
  const sx = box ? Math.max(0, Math.min(box.x, img.naturalWidth - 1)) : 0;
  const sy = box ? Math.max(0, Math.min(box.y, img.naturalHeight - 1)) : 0;
  const sw = box
    ? Math.max(1, Math.min(box.width, img.naturalWidth - sx))
    : img.naturalWidth;
  const sh = box
    ? Math.max(1, Math.min(box.height, img.naturalHeight - sy))
    : img.naturalHeight;

  const scale = Math.min(1, Math.max(32, spec.maxWidth) / Math.max(1, sw));
  const outW = Math.max(1, Math.round(sw * scale));
  const outH = Math.max(1, Math.round(sh * scale));

  return progressiveDownscale(img, sx, sy, sw, sh, outW, outH);
}

/**
 * Exact metadata-verified bake specs (derived from read_assets_metadata).
 * Zero legacy/composite/unused attack/other sheets are listed here.
 */
function getAssetBakeSpec(id: string): AssetBakeSpec | null {
  const compact = isCompactViewport();
  const blockerMaxW = compact
    ? (getConfig('blockerMaxWidthMobile') as number)
    : (getConfig('blockerMaxWidthDesktop') as number);
  const goalMaxW = compact
    ? (getConfig('goalMarkerMaxWidthMobile') as number)
    : (getConfig('goalMarkerMaxWidth') as number);
  const goalSampleFrames = compact ? 6 : 8;
  const bgMaxW = compact
    ? (getConfig('bgMaxWidthMobile') as number)
    : (getConfig('bgMaxWidthDesktop') as number);

  switch (id) {
    // Active Backdrop (cap <= 2048px desktop / <= 1440px mobile; natural 1376x768 is never upscaled)
    case 'studio_backdrop_bg':
      return {
        kind: 'static',
        url: 'assets/images/studio_backdrop_bg.png',
        maxWidth: bgMaxW,
      };

    // Active Static Blocker (<= 384px desktop / <= 256px mobile)
    case 'board_blocker':
      return {
        kind: 'static',
        url: 'assets/images/board_blocker.png',
        contentBox: {x: 0, y: 1, width: 771, height: 553},
        maxWidth: blockerMaxW,
      };

    // Active Goal Marker (8 evenly spaced frames desktop / 6 mobile, <= 384px / <= 256px)
    case 'goal_square_marker_idle':
      return {
        kind: 'sprite',
        url: 'assets/images/goal_square_marker_idle.png',
        frameWidth: 512,
        frameHeight: 512,
        totalFrames: 16,
        contentBox: {x: 42, y: 164, width: 430, height: 305},
        anchor: 'center',
        sampleFrames: goalSampleFrames,
        maxDim: goalMaxW,
      };

    default:
      return null;
  }
}

// ============================================================================
// SHARED BAKED ASSET CACHE (Single decode per asset; shared with thumbnails!)
// ============================================================================

type CacheStatus = 'loading' | 'loaded' | 'error';

interface CacheEntry {
  status: CacheStatus;
  canvas: HTMLCanvasElement | null;
  listeners: Set<(canvas: HTMLCanvasElement | null, status: CacheStatus) => void>;
}

const MAX_CONCURRENT_DECODES = 4;
const bakedCache = new Map<string, CacheEntry>();
const pendingQueue: Array<{id: string; url: string}> = [];
const queuedIds = new Set<string>();
let activeDecodes = 0;

function resolveEntry(
  id: string,
  canvas: HTMLCanvasElement | null,
  status: CacheStatus,
): void {
  const entry = bakedCache.get(id);
  if (!entry) return;
  entry.canvas = canvas;
  entry.status = status;
  const cbs = Array.from(entry.listeners);
  entry.listeners.clear();
  for (const cb of cbs) cb(canvas, status);
}

function pumpDecodeQueue(): void {
  while (activeDecodes < MAX_CONCURRENT_DECODES && pendingQueue.length > 0) {
    const job = pendingQueue.shift()!;
    queuedIds.delete(job.id);
    activeDecodes += 1;
    fetchBakeAndRelease(job.id, job.url, 0, !isCorpSsoHostUrl(job.url));
  }
}

function finishDecodeJob(): void {
  activeDecodes = Math.max(0, activeDecodes - 1);
  pumpDecodeQueue();
}

function fetchBakeAndRelease(
  id: string,
  url: string,
  attempt: number,
  useCors: boolean,
): void {
  if (typeof Image === 'undefined') {
    resolveEntry(id, null, 'error');
    finishDecodeJob();
    return;
  }

  const img = new Image();
  if (useCors) {
    img.crossOrigin = 'anonymous';
  } else {
    img.removeAttribute('crossorigin');
  }

  img.onload = () => {
    let baked: HTMLCanvasElement | null = null;
    try {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        const spec = getAssetBakeSpec(id);
        if (spec?.kind === 'sprite') {
          baked = bakeSpriteToCanvas(img, spec);
        } else if (spec?.kind === 'static') {
          baked = bakeStaticToCanvas(img, spec);
        } else {
          // Generic fallback bake (cap at 512px wide)
          const scale = Math.min(1, 512 / Math.max(1, img.naturalWidth));
          baked = progressiveDownscale(
            img,
            0,
            0,
            img.naturalWidth,
            img.naturalHeight,
            img.naturalWidth * scale,
            img.naturalHeight * scale,
          );
        }
      }
    } catch {
      baked = null;
    } finally {
      // IMMEDIATELY release raw 8192x512 / full-size decoded bitmap!
      releaseRawImage(img);
    }

    if (baked && baked.width > 0 && baked.height > 0) {
      resolveEntry(id, baked, 'loaded');
    } else {
      resolveEntry(id, null, 'error');
    }
    finishDecodeJob();
  };

  img.onerror = () => {
    releaseRawImage(img);
    if (useCors) {
      fetchBakeAndRelease(id, url, attempt + 1, false);
      return;
    }
    if (attempt < 3) {
      const delayMs = attempt === 1 ? 120 : 350;
      setTimeout(
        () => fetchBakeAndRelease(id, url, attempt + 1, false),
        delayMs,
      );
      return;
    }
    console.warn(`[AssetOptimizer] Failed to load & bake asset: ${id} (${url})`);
    resolveEntry(id, null, 'error');
    finishDecodeJob();
  };

  img.src = url;
}

export function getBakedAsset(id: string): HTMLCanvasElement | null {
  const entry = bakedCache.get(id);
  return entry?.status === 'loaded' ? entry.canvas : null;
}

/**
 * Ensures an asset is fetched, cropped, progressively downscaled, baked once into the
 * shared offscreen cache, and released from raw HTMLImageElement memory.
 */
export function ensureBakedAsset(
  id: string,
  url: string,
  onReady?: (canvas: HTMLCanvasElement) => void,
  onError?: () => void,
): () => void {
  const existing = bakedCache.get(id);
  if (existing) {
    if (existing.status === 'loaded') {
      if (existing.canvas) {
        onReady?.(existing.canvas);
      } else {
        onError?.();
      }
      return () => {};
    }
    if (existing.status === 'error') {
      onError?.();
      return () => {};
    }
    const listener = (
      canvas: HTMLCanvasElement | null,
      status: CacheStatus,
    ) => {
      if (status === 'loaded' && canvas) onReady?.(canvas);
      else onError?.();
    };
    existing.listeners.add(listener);
    return () => {
      existing.listeners.delete(listener);
    };
  }

  const entry: CacheEntry = {
    status: 'loading',
    canvas: null,
    listeners: new Set(),
  };
  const listener = (canvas: HTMLCanvasElement | null, status: CacheStatus) => {
    if (status === 'loaded' && canvas) onReady?.(canvas);
    else onError?.();
  };
  entry.listeners.add(listener);
  bakedCache.set(id, entry);

  if (!queuedIds.has(id)) {
    queuedIds.add(id);
    pendingQueue.push({id, url});
    pumpDecodeQueue();
  }

  return () => {
    entry.listeners.delete(listener);
  };
}

/**
 * Loads & bakes the core manifest (backdrop, blocker, goal marker) eagerly on mount.
 */
export function useOptimizedAssets(
  coreManifest: Record<string, string>,
): {assets: AssetMap; isReady: boolean} {
  const [assets, setAssets] = useState<AssetMap>(() => {
    const initial: AssetMap = {};
    for (const id of Object.keys(coreManifest)) {
      const cached = getBakedAsset(id);
      if (cached) initial[id] = cached;
    }
    return initial;
  });
  const [coreReady, setCoreReady] = useState(false);

  const coreStr = JSON.stringify(coreManifest);

  useEffect(() => {
    let cancelled = false;
    const manifest = JSON.parse(coreStr) as Record<string, string>;
    const entries = Object.entries(manifest);
    if (entries.length === 0) {
      setCoreReady(true);
      return;
    }

    let done = 0;
    const batch: AssetMap = {};
    const cleanups: Array<() => void> = [];

    const checkDone = (id: string, canvas: HTMLCanvasElement | null) => {
      if (cancelled) return;
      batch[id] = canvas;
      done += 1;
      if (done === entries.length) {
        setAssets((prev) => ({...prev, ...batch}));
        setCoreReady(true);
      }
    };

    for (const [id, url] of entries) {
      cleanups.push(
        ensureBakedAsset(
          id,
          url,
          (canvas) => checkDone(id, canvas),
          () => checkDone(id, null),
        ),
      );
    }

    return () => {
      cancelled = true;
      for (const fn of cleanups) fn();
    };
  }, [coreStr]);

  return {assets, isReady: coreReady};
}
