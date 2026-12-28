import {Trophy, X} from 'lucide-react';
import React, {useState} from 'react';
import {PieceType} from './chessLevels';
import {
  getPieceSvgInnerMarkup,
  isValidPieceSet,
  PIECE_SETS,
  PieceSetId,
  PieceSide,
} from './chessPieceSets';
import {
  BACKDROP_THEME_LIST,
  BackdropId,
  BOARD_PALETTE_LIST,
  BOARD_PALETTES,
  BoardPaletteId,
} from './constants';
import {
  BACKDROP_COSTS,
  BOARD_PALETTE_COSTS,
  isBackdropUnlocked,
  isBoardPaletteUnlocked,
  isPieceSetUnlocked,
  PIECE_SET_COSTS,
} from './starRewards';
import {gameAudio, MenuOverlay} from './utils/helper';

function CheckMiniSvg({size = 12}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function LockMiniSvg({size = 10}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2.5" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

/**
 * Unified single-piece icon renderer for DOM UI (Chapter Map, Sub-Level Drawer,
 * Mobile Bottom Sheet, Promotion Picker, and Style Selector previews).
 * Renders crisp resolution-independent inline SVG for 'flat', 'staunton', and
 * 'diagram' (safely falling back to 'flat' for any unrecognized legacy ID).
 */
export function ChessPieceIcon({
  piece,
  side = 'white',
  pieceSet,
  size = 32,
  className = '',
}: {
  piece: PieceType;
  side?: PieceSide;
  pieceSet: PieceSetId;
  size?: number;
  className?: string;
}) {
  const safeSetId: PieceSetId = isValidPieceSet(pieceSet) ? pieceSet : 'flat';
  const innerSvg = getPieceSvgInnerMarkup(safeSetId, piece, side);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 45 45"
      className={`select-none pointer-events-none shrink-0 ${className}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{__html: innerSvg}}
    />
  );
}

/**
 * Compact 2x2 board swatch icon used inside top-header "Style" buttons.
 */
export function StyleTriggerIcon({
  boardPalette,
  size = 15,
}: {
  boardPalette: BoardPaletteId;
  size?: number;
}) {
  const pal = BOARD_PALETTES[boardPalette];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className="shrink-0 rounded-[3px] overflow-hidden border border-white/25"
      aria-hidden="true">
      <rect x="0" y="0" width="8" height="8" fill={pal.lightSquare} />
      <rect x="8" y="0" width="8" height="8" fill={pal.darkSquare} />
      <rect x="0" y="8" width="8" height="8" fill={pal.darkSquare} />
      <rect x="8" y="8" width="8" height="8" fill={pal.lightSquare} />
    </svg>
  );
}

export interface AppearanceModalProps {
  pieceSet: PieceSetId;
  boardPalette: BoardPaletteId;
  backdropId: BackdropId;
  totalEarnedStars: number;
  unlockAll: boolean;
  onSelectPieceSet: (setId: PieceSetId) => void;
  onSelectBoardPalette: (paletteId: BoardPaletteId) => void;
  onSelectBackdrop: (backdropId: BackdropId) => void;
  onOpenRewards?: () => void;
  onClose: () => void;
}

export default function AppearanceModal({
  pieceSet,
  boardPalette,
  backdropId,
  totalEarnedStars,
  unlockAll,
  onSelectPieceSet,
  onSelectBoardPalette,
  onSelectBackdrop,
  onOpenRewards,
  onClose,
}: AppearanceModalProps) {
  const activePalette = BOARD_PALETTES[boardPalette];
  const [lockHint, setLockHint] = useState<string | null>(null);

  const handleLockedTap = (itemName: string, cost: number) => {
    gameAudio.playErrorBuzz();
    setLockHint(
      `${itemName} unlocks at ${cost}★ (you have ${totalEarnedStars}★). Earn ${cost - totalEarnedStars} more ★!`,
    );
  };

  return (
    <MenuOverlay
      tone="neutral"
      zIndex={48}
      backdropClassName="bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-lg max-h-[min(90dvh,calc(100dvh-16px))] overflow-y-auto touch-auto flex flex-col bg-[#212A30] border border-[#C9C4B6]/35 rounded-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-2 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div>
            <h2 className="font-editorial text-xl sm:text-2xl [@media(max-height:450px)]:text-lg font-bold text-[#F5F2EB] leading-tight">
              Chess Set &amp; Board Style
            </h2>
            <p className="text-[11px] sm:text-xs text-[#9FB0B8] [@media(max-height:450px)]:hidden">
              Switch pieces, board colors &amp; studio backdrops — locked items
              unlock with stars.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              onClose();
            }}
            aria-label="Close Chess Set & Board Style"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#2B363E] hover:bg-[#35434D] border border-white/15 flex items-center justify-center text-[#F5F2EB] shrink-0 transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Locked Item Hint Banner */}
        {lockHint && (
          <div className="rounded-xl bg-[#2B251D] border border-[#E6B85C]/45 px-3 py-2 text-xs text-[#F5E0BA] flex items-center justify-between gap-2">
            <span>{lockHint}</span>
            {onOpenRewards && (
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  onOpenRewards();
                }}
                className="shrink-0 min-h-[32px] px-2.5 py-1 rounded-lg bg-[#E6B85C]/20 hover:bg-[#E6B85C]/30 border border-[#E6B85C]/50 text-[#F7DC9B] text-[11px] font-bold whitespace-nowrap">
                Rewards
              </button>
            )}
          </div>
        )}

        {/* Piece Set Selector */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8C6CC]">
              {PIECE_SETS.length} Piece Sets
            </span>
            <span className="text-[10px] font-mono-num text-[#E6B85C]">
              ★ {totalEarnedStars} earned
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {PIECE_SETS.map((setMeta) => {
              const cost = PIECE_SET_COSTS[setMeta.id];
              const isUnlocked = isPieceSetUnlocked(
                setMeta.id,
                totalEarnedStars,
                unlockAll,
              );
              const isSelected = pieceSet === setMeta.id;
              return (
                <button
                  key={setMeta.id}
                  type="button"
                  onClick={() => {
                    if (!isUnlocked) {
                      handleLockedTap(setMeta.name, cost);
                      return;
                    }
                    setLockHint(null);
                    if (pieceSet !== setMeta.id) {
                      gameAudio.playConfirmSelect();
                      onSelectPieceSet(setMeta.id);
                    } else {
                      gameAudio.playCrispClick();
                    }
                  }}
                  aria-pressed={isSelected}
                  className={`relative rounded-xl border p-2.5 [@media(max-height:450px)]:p-2 text-left flex sm:flex-col items-center sm:items-stretch gap-2.5 sm:gap-1.5 min-h-[48px] transition-all active:scale-[0.98] ${
                    !isUnlocked
                      ? 'bg-[#171E23] border-white/10 opacity-80'
                      : isSelected
                        ? 'bg-[#26383B] border-[#4AB3A6] ring-1 ring-[#4AB3A6]/50 shadow-md'
                        : 'bg-[#1A2227] hover:bg-[#222C32] border-white/12'
                  }`}>
                  {/* Live Mini Preview Strip */}
                  <div className="w-[74px] sm:w-full h-11 [@media(max-height:450px)]:h-9 rounded-lg overflow-hidden border border-black/25 grid grid-cols-2 shrink-0 relative">
                    <div
                      className={`flex items-center justify-center ${!isUnlocked ? 'grayscale opacity-55' : ''}`}
                      style={{backgroundColor: activePalette.darkSquare}}>
                      <ChessPieceIcon
                        piece="knight"
                        side="white"
                        pieceSet={setMeta.id}
                        size={32}
                      />
                    </div>
                    <div
                      className={`flex items-center justify-center ${!isUnlocked ? 'grayscale opacity-55' : ''}`}
                      style={{backgroundColor: activePalette.lightSquare}}>
                      <ChessPieceIcon
                        piece="pawn"
                        side="black"
                        pieceSet={setMeta.id}
                        size={30}
                      />
                    </div>
                    {!isUnlocked && (
                      <span className="absolute top-1 right-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/75 border border-white/15 font-mono-num text-[9.5px] font-bold text-[#E6B85C]">
                        <LockMiniSvg size={9} />
                        {cost}★
                      </span>
                    )}
                  </div>

                  {/* Set Name + Status Badge */}
                  <div className="flex items-center justify-between gap-1.5 min-w-0 flex-1 sm:flex-initial">
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-[#F5F2EB] leading-tight truncate">
                        {setMeta.name}
                      </div>
                      <div className="text-[10px] text-[#98A8B0] leading-tight truncate [@media(max-height:450px)]:hidden">
                        {!isUnlocked
                          ? `Unlock at ${cost}★`
                          : cost === 0
                            ? 'Starter • 0★'
                            : unlockAll && totalEarnedStars < cost
                              ? `Preview (${cost}★)`
                              : setMeta.subtitle}
                      </div>
                    </div>
                    {isSelected && isUnlocked && (
                      <span className="w-5 h-5 rounded-full bg-[#4AB3A6] text-[#142322] flex items-center justify-center shrink-0">
                        <CheckMiniSvg size={12} />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Board Palette Selector */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8C6CC]">
              Board Palette
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {BOARD_PALETTE_LIST.map((pal) => {
              const cost = BOARD_PALETTE_COSTS[pal.id];
              const isUnlocked = isBoardPaletteUnlocked(
                pal.id,
                totalEarnedStars,
                unlockAll,
              );
              const isSelected = boardPalette === pal.id;
              return (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => {
                    if (!isUnlocked) {
                      handleLockedTap(pal.name, cost);
                      return;
                    }
                    setLockHint(null);
                    if (boardPalette !== pal.id) {
                      gameAudio.playConfirmSelect();
                      onSelectBoardPalette(pal.id);
                    } else {
                      gameAudio.playCrispClick();
                    }
                  }}
                  aria-pressed={isSelected}
                  className={`rounded-xl border p-2 flex sm:flex-col items-center sm:items-stretch gap-2 transition-all active:scale-[0.98] ${
                    !isUnlocked
                      ? 'bg-[#171E23] border-white/10 opacity-80'
                      : isSelected
                        ? 'bg-[#26383B] border-[#4AB3A6] ring-1 ring-[#4AB3A6]/50 shadow-md'
                        : 'bg-[#1A2227] hover:bg-[#222C32] border-white/12'
                  }`}>
                  {/* 2x2 Mini Checkerboard Swatch */}
                  <div className="w-9 h-9 sm:w-full sm:h-10 [@media(max-height:450px)]:h-8 rounded-lg overflow-hidden border border-black/30 grid grid-cols-2 grid-rows-2 shrink-0 relative">
                    <div
                      className={!isUnlocked ? 'opacity-55' : ''}
                      style={{backgroundColor: pal.lightSquare}}
                    />
                    <div
                      className={!isUnlocked ? 'opacity-55' : ''}
                      style={{backgroundColor: pal.darkSquare}}
                    />
                    <div
                      className={!isUnlocked ? 'opacity-55' : ''}
                      style={{backgroundColor: pal.darkSquare}}
                    />
                    <div
                      className={!isUnlocked ? 'opacity-55' : ''}
                      style={{backgroundColor: pal.lightSquare}}
                    />
                    {!isUnlocked && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/45 font-mono-num text-[9.5px] font-bold text-[#F5D689] gap-0.5">
                        <LockMiniSvg size={9} />
                        {cost}★
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-1 min-w-0 flex-1 sm:flex-initial">
                    <span className="text-[11px] font-bold text-[#F5F2EB] leading-tight truncate">
                      {pal.name}
                    </span>
                    {isSelected && isUnlocked && (
                      <span className="w-4 h-4 rounded-full bg-[#4AB3A6] text-[#142322] flex items-center justify-center shrink-0">
                        <CheckMiniSvg size={10} />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Studio Backdrop Selector */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8C6CC]">
              Studio Backdrop
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {BACKDROP_THEME_LIST.map((theme) => {
              const cost = BACKDROP_COSTS[theme.id];
              const isUnlocked = isBackdropUnlocked(
                theme.id,
                totalEarnedStars,
                unlockAll,
              );
              const isSelected = backdropId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => {
                    if (!isUnlocked) {
                      handleLockedTap(theme.name, cost);
                      return;
                    }
                    setLockHint(null);
                    if (backdropId !== theme.id) {
                      gameAudio.playConfirmSelect();
                      onSelectBackdrop(theme.id);
                    } else {
                      gameAudio.playCrispClick();
                    }
                  }}
                  aria-pressed={isSelected}
                  className={`rounded-xl border p-2 flex sm:flex-col items-center sm:items-stretch gap-2 transition-all active:scale-[0.98] ${
                    !isUnlocked
                      ? 'bg-[#171E23] border-white/10 opacity-80'
                      : isSelected
                        ? 'bg-[#26383B] border-[#4AB3A6] ring-1 ring-[#4AB3A6]/50 shadow-md'
                        : 'bg-[#1A2227] hover:bg-[#222C32] border-white/12'
                  }`}>
                  <div
                    className="w-9 h-9 sm:w-full sm:h-10 [@media(max-height:450px)]:h-8 rounded-lg overflow-hidden border border-white/15 flex items-center justify-center shrink-0 relative"
                    style={{
                      backgroundImage: theme.cssOverlayPattern
                        ? `${theme.cssOverlayPattern}, ${theme.swatchCss}`
                        : theme.swatchCss,
                    }}>
                    <div
                      className={`w-5 h-5 sm:w-6 sm:h-6 rounded-[3px] border border-white/40 grid grid-cols-2 grid-rows-2 overflow-hidden shadow ${!isUnlocked ? 'opacity-45' : ''}`}>
                      <div style={{backgroundColor: activePalette.lightSquare}} />
                      <div style={{backgroundColor: activePalette.darkSquare}} />
                      <div style={{backgroundColor: activePalette.darkSquare}} />
                      <div style={{backgroundColor: activePalette.lightSquare}} />
                    </div>
                    {!isUnlocked && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/50 font-mono-num text-[9.5px] font-bold text-[#F5D689] gap-0.5">
                        <LockMiniSvg size={9} />
                        {cost}★
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-1 min-w-0 flex-1 sm:flex-initial">
                    <span className="text-[11px] font-bold text-[#F5F2EB] leading-tight truncate">
                      {theme.name}
                    </span>
                    {isSelected && isUnlocked && (
                      <span className="w-4 h-4 rounded-full bg-[#4AB3A6] text-[#142322] flex items-center justify-center shrink-0">
                        <CheckMiniSvg size={10} />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer CTAs */}
        <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 sm:flex sm:items-center gap-2">
          {onOpenRewards && (
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onOpenRewards();
              }}
              className="min-h-[48px] px-4 py-2 rounded-xl bg-[#2B363E] hover:bg-[#35434D] text-[#F5F2EB] font-bold text-xs sm:text-sm border border-white/15 flex items-center justify-center gap-1.5 sm:shrink-0 transition-colors">
              <Trophy size={15} className="text-[#E6B85C]" />
              <span>Rewards</span>
            </button>
          )}
          <button
            type="button"
            autoFocus
            onClick={() => {
              gameAudio.playCrispClick();
              onClose();
            }}
            className="w-full sm:flex-1 min-h-[48px] px-4 py-2 rounded-xl bg-[#2E7D73] hover:bg-[#389488] text-white font-bold text-sm sm:text-base transition-colors border border-white/15">
            Done
          </button>
        </div>
      </div>
    </MenuOverlay>
  );
}
