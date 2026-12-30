import {Sparkles, Star, Trophy, X} from 'lucide-react';
import React, {useState} from 'react';
import {ChessPieceIcon} from './AppearanceModal';
import {BotMatchRecord, formatBotWdlBadge} from './chapterProgression';
import {PIECE_SETS, PieceSetId} from './chessPieceSets';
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
  BONUS_MODE_PLACEHOLDERS,
  BonusModeId,
  BonusModePlaceholder,
  CHAPTER_12_REQUIRED_STARS,
  getNextUnlockMilestone,
  isBackdropUnlocked,
  isBoardPaletteUnlocked,
  isPieceSetUnlocked,
  isRewardUnlocked,
  MAX_CAMPAIGN_STARS,
  PIECE_SET_COSTS,
} from './starRewards';
import {gameAudio, MenuOverlay} from './utils/helper';

export function LockMiniSvg({
  size = 12,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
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
      className={className}
      aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2.5" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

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

export function BonusModeEmblem({
  modeId,
  size = 24,
  className = '',
}: {
  modeId: BonusModeId;
  size?: number;
  className?: string;
}) {
  if (modeId === 'advanced_endgames') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true">
        {/* Clean geometric Rook battlements + endgame pawn bridge motif */}
        <path d="M8 6.5V11H24V6.5" />
        <path d="M12.5 6.5V8.8M19.5 6.5V8.8" />
        <path
          d="M9.5 11H22.5L21 21.5H11L9.5 11Z"
          fill="currentColor"
          fillOpacity="0.18"
        />
        <rect
          x="6.5"
          y="22.8"
          width="19"
          height="3"
          rx="1.2"
          fill="currentColor"
          fillOpacity="0.34"
        />
        <circle cx="16" cy="16" r="2.2" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (modeId === 'advanced_checkmates') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true">
        <path
          d="M6 22L8 11L13 15.5L16 9L19 15.5L24 11L26 22H6Z"
          fill="currentColor"
          fillOpacity="0.20"
        />
        <rect
          x="6.5"
          y="23.8"
          width="19"
          height="2.8"
          rx="1.2"
          fill="currentColor"
          fillOpacity="0.34"
        />
        <path d="M16 3.8V7.2" />
        <path d="M14.3 5.5H17.7" />
        <circle cx="8" cy="9.8" r="1.3" fill="currentColor" stroke="none" />
        <circle cx="24" cy="9.8" r="1.3" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (modeId === 'beginner_bots') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true">
        <path d="M16 5V8.5" />
        <circle cx="16" cy="4.2" r="1.4" fill="currentColor" stroke="none" />
        <rect
          x="7"
          y="9.5"
          width="18"
          height="14"
          rx="4"
          fill="currentColor"
          fillOpacity="0.18"
        />
        <circle cx="12.5" cy="16" r="1.8" fill="currentColor" stroke="none" />
        <circle cx="19.5" cy="16" r="1.8" fill="currentColor" stroke="none" />
        <path d="M12.5 20H19.5" />
        <path d="M4.5 14.5V18.5" />
        <path d="M27.5 14.5V18.5" />
        <path d="M11 26.5H21" />
      </svg>
    );
  }
  // endless_puzzles — calm geometric infinity/streak emblem
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      <path
        d="M11.2 11.4C7.7 11.4 5 13.5 5 16C5 18.5 7.7 20.6 11.2 20.6C14.8 20.6 17.2 11.4 20.8 11.4C24.3 11.4 27 13.5 27 16C27 18.5 24.3 20.6 20.8 20.6C17.2 20.6 14.8 11.4 11.2 11.4Z"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <circle cx="10.2" cy="16" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="21.8" cy="16" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}

function RepertoireMiniEmblem({
  size = 24,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      <path
        d="M5 7.5C5 6.4 5.9 5.5 7 5.5H23.5C24.6 5.5 25.5 6.4 25.5 7.5V24.5C25.5 25.6 24.6 26.5 23.5 26.5H7C5.9 26.5 5 25.6 5 24.5V7.5Z"
        fill="currentColor"
        fillOpacity="0.14"
      />
      <path d="M10.5 26.5V5.5" />
      <path d="M14.5 11.5L18.2 15L22 10.5" />
      <circle cx="14.5" cy="11.5" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="18.2" cy="15" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="22" cy="10.5" r="1.5" fill="currentColor" stroke="none" />
      <path d="M14.5 20H21.5" />
    </svg>
  );
}

function StarProgressBar({
  current,
  target,
  accent,
}: {
  current: number;
  target: number;
  accent: string;
}) {
  const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 100;
  return (
    <div className="w-full h-2 rounded-full bg-black/35 border border-white/10 overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-300"
        style={{width: `${pct}%`, backgroundColor: accent}}
      />
    </div>
  );
}

export function BonusModePreviewModal({
  mode,
  totalEarnedStars,
  unlockAll,
  onClose,
  onOpenRewards,
  onOpenAdvancedEndgames,
  onOpenBeginnerBots,
}: {
  mode: BonusModePlaceholder;
  totalEarnedStars: number;
  unlockAll: boolean;
  onClose: () => void;
  onOpenRewards?: () => void;
  onOpenAdvancedEndgames?: () => void;
  onOpenBeginnerBots?: () => void;
}) {
  const isUnlocked = isRewardUnlocked(
    mode.requiredStars,
    totalEarnedStars,
    unlockAll,
  );
  const isBotsMode = mode.id === 'beginner_bots';
  const realReached = totalEarnedStars >= mode.requiredStars;
  const remaining = Math.max(0, mode.requiredStars - totalEarnedStars);
  const playableLabel = mode.playableBotsCount
    ? `PLAYABLE · ${mode.playableBotsCount} ${mode.playableBotsCount === 1 ? 'Bot' : 'Bots'}`
    : `PLAYABLE · ${mode.playableDrillsCount ?? 2} Drills`;

  return (
    <MenuOverlay
      tone="neutral"
      zIndex={56}
      backdropClassName="bg-black/80 backdrop-blur-sm">
      <div
        className={`w-full ${
          mode.roadmapSections ? 'max-w-lg' : 'max-w-md'
        } max-h-[min(85dvh,calc(100dvh-16px))] overflow-y-auto touch-auto flex flex-col bg-[#202930] border rounded-2xl p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-2 shadow-2xl`}
        style={{borderColor: mode.borderTint}}>
        {/* Header */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0"
              style={{
                backgroundColor: mode.bgTint,
                borderColor: mode.borderTint,
                color: mode.accent,
              }}>
              <BonusModeEmblem modeId={mode.id} size={26} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span
                  className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border"
                  style={
                    mode.isPlayable
                      ? {
                          backgroundColor: mode.bgTint,
                          borderColor: mode.borderTint,
                          color: mode.accent,
                        }
                      : {
                          backgroundColor: 'rgba(255,255,255,0.1)',
                          borderColor: 'rgba(255,255,255,0.15)',
                          color: '#DCE6EA',
                        }
                  }>
                  {mode.isPlayable ? playableLabel : 'Coming Soon'}
                </span>
                {isUnlocked && (
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border"
                    style={{
                      backgroundColor: mode.bgTint,
                      borderColor: mode.borderTint,
                      color: mode.accent,
                    }}>
                    {realReached ? 'Unlocked' : 'Preview ON'}
                  </span>
                )}
              </div>
              <h3 className="font-editorial text-xl sm:text-2xl [@media(max-height:450px)]:text-lg font-bold text-[#F5F2EB] leading-tight mt-0.5">
                {mode.name}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              onClose();
            }}
            aria-label="Close Bonus Mode Preview"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#2B363E] hover:bg-[#35434D] border border-white/15 flex items-center justify-center text-[#F5F2EB] shrink-0">
            <X size={18} />
          </button>
        </div>

        {/* Description */}
        <p className="text-xs sm:text-sm text-[#CFD9DE] leading-relaxed">
          {mode.description}
        </p>

        {/* Live Star Progress */}
        <div
          className="rounded-xl border p-3 flex flex-col gap-2"
          style={{
            backgroundColor: isUnlocked ? mode.bgTint : 'rgba(18, 24, 29, 0.72)',
            borderColor: isUnlocked ? mode.borderTint : 'rgba(255,255,255,0.12)',
          }}>
          <div className="flex items-center justify-between gap-2 text-xs font-mono-num">
            <span className="font-bold text-[#F5F2EB] flex items-center gap-1.5">
              {isUnlocked ? (
                <Sparkles size={13} className="text-[#E6B85C]" />
              ) : (
                <LockMiniSvg size={13} className="text-[#94A5AE]" />
              )}
              <span>
                {isUnlocked
                  ? mode.isPlayable
                    ? isBotsMode
                      ? `Unlocked — ${mode.playableBotsCount ?? 3} Bots Ready!`
                      : `Unlocked — ${mode.playableDrillsCount ?? 2} Drills Ready!`
                    : 'Unlocked — Coming Soon!'
                  : `${Math.min(totalEarnedStars, mode.requiredStars)} / ${mode.requiredStars} ★`}
              </span>
            </span>
            {!isUnlocked && (
              <span className="text-[11px] text-[#E6B85C] font-semibold">
                {remaining} more ★
              </span>
            )}
          </div>
          <StarProgressBar
            current={isUnlocked ? mode.requiredStars : totalEarnedStars}
            target={mode.requiredStars}
            accent={isUnlocked ? mode.accent : '#E6B85C'}
          />
          <div className="text-[11px] text-[#B7C6CC]">
            {isUnlocked
              ? unlockAll && !realReached
                ? `Preview unlocked via Unlock All (real progress: ${totalEarnedStars}/${mode.requiredStars} ★).`
                : mode.isPlayable
                  ? isBotsMode
                    ? 'All 8 bots are live: Beginner (Curious Novice 450, Tactical Learner 850, Club Challenger 1200), Advanced (Tournament Tactician 1650 + Club Regulars: Tony, Diego & Richard · 1950), and Unorthodox (Lloyd 1500)!'
                    : 'Wing 1 (Rook Endgames) is live now! Wings 2 & 3 are coming soon.'
                  : 'You reached the star milestone! This bonus mode is in development.'
              : `Earn ${mode.requiredStars} total stars across Chapters 1–12 & Bonus Vault using calm in-game mastery.`}
          </div>
        </div>

        {/* Full 3-Section Curriculum Roadmap (Advanced Endgames) OR Compact Highlights */}
        {mode.roadmapSections && mode.roadmapSections.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            {mode.roadmapSections.map((section) => (
              <div
                key={section.title}
                className="rounded-xl bg-[#182026] border border-white/10 p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 border-b border-white/8 pb-1.5">
                  <div
                    className="text-[11px] font-bold uppercase tracking-wider"
                    style={{color: mode.accent}}>
                    {section.title}
                  </div>
                  <span
                    className={`text-[9.5px] font-mono-num font-bold shrink-0 px-1.5 py-0.5 rounded border ${
                      section.isLive
                        ? 'bg-[#20362F] border-[#57B894]/60 text-[#A8F0D2]'
                        : 'bg-white/6 border-white/10 text-[#8FA1A9]'
                    }`}>
                    {section.statusLabel ?? `${section.topics.length} topics`}
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  {section.topics.map((topic) => (
                    <div key={topic.title} className="flex items-start gap-2">
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0 mt-1.5"
                        style={{backgroundColor: mode.accent}}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#F3F0E8] leading-snug">
                          {topic.title}
                        </div>
                        <p className="text-[11px] text-[#B2C2C9] leading-snug mt-0.5">
                          {topic.description}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl bg-[#182026] border border-white/10 p-3 flex flex-col gap-1.5 [@media(max-height:450px)]:hidden">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#90A2AA]">
              Planned Highlights
            </div>
            {mode.highlights.map((item) => (
              <div
                key={item}
                className="flex items-center gap-2 text-xs text-[#DCE5E9]">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{backgroundColor: mode.accent}}
                />
                <span>{item}</span>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2">
          {isBotsMode && isUnlocked && onOpenBeginnerBots ? (
            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playConfirmSelect();
                onClose();
                onOpenBeginnerBots();
              }}
              className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-[#6E9CE8] hover:bg-[#82ABF0] text-[#0E1928] font-bold text-sm border border-[#C2DAFF]/60 transition-colors">
              Open Bots ({mode.playableBotsCount ?? 8})
            </button>
          ) : mode.isPlayable && isUnlocked && onOpenAdvancedEndgames ? (
            <button
              type="button"
              autoFocus
              onClick={() => {
                gameAudio.playConfirmSelect();
                onClose();
                onOpenAdvancedEndgames();
              }}
              className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-[#57B894] hover:bg-[#66C7A3] text-[#0E241C] font-bold text-sm border border-[#A8F0D2]/60 transition-colors">
              Open Wing 1 (2 Drills)
            </button>
          ) : null}
          {onOpenRewards && (
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onClose();
                onOpenRewards();
              }}
              className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-[#2B363E] hover:bg-[#35434D] text-[#F5F2EB] border border-white/15 text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors">
              <Trophy size={15} className="text-[#E6B85C]" />
              <span>View All Rewards</span>
            </button>
          )}
          <button
            type="button"
            autoFocus={
              !(
                (isBotsMode && isUnlocked && onOpenBeginnerBots) ||
                (!isBotsMode &&
                  mode.isPlayable &&
                  isUnlocked &&
                  onOpenAdvancedEndgames)
              )
            }
            onClick={() => {
              gameAudio.playCrispClick();
              onClose();
            }}
            className="w-full min-h-[46px] px-4 py-2 rounded-xl bg-[#2E7D73] hover:bg-[#389488] text-white font-bold text-sm border border-white/15 transition-colors">
            Got It
          </button>
        </div>
      </div>
    </MenuOverlay>
  );
}

type RewardsTab = 'all' | 'pieces' | 'boards' | 'backdrops';

export interface RewardsModalProps {
  totalEarnedStars: number;
  advancedEndgamesStars?: number;
  beginnerBotsStats?: BotMatchRecord;
  unlockAll: boolean;
  pieceSet: PieceSetId;
  boardPalette: BoardPaletteId;
  backdropId: BackdropId;
  onSelectPieceSet: (setId: PieceSetId) => void;
  onSelectBoardPalette: (paletteId: BoardPaletteId) => void;
  onSelectBackdrop: (backdropId: BackdropId) => void;
  onSelectBonusMode?: (mode: BonusModePlaceholder) => void;
  onJumpToChapter12?: () => void;
  onOpenAdvancedEndgames?: () => void;
  onOpenBeginnerBots?: () => void;
  onClose: () => void;
}

export default function RewardsModal({
  totalEarnedStars,
  advancedEndgamesStars = 0,
  beginnerBotsStats,
  unlockAll,
  pieceSet,
  boardPalette,
  backdropId,
  onSelectPieceSet,
  onSelectBoardPalette,
  onSelectBackdrop,
  onSelectBonusMode,
  onJumpToChapter12,
  onOpenAdvancedEndgames,
  onOpenBeginnerBots,
  onClose,
}: RewardsModalProps) {
  const [activeTab, setActiveTab] = useState<RewardsTab>('all');
  const activePalette = BOARD_PALETTES[boardPalette];
  const nextMilestone = getNextUnlockMilestone(totalEarnedStars);
  const ch12Unlocked = isRewardUnlocked(
    CHAPTER_12_REQUIRED_STARS,
    totalEarnedStars,
    unlockAll,
  );
  const ch12RealReached = totalEarnedStars >= CHAPTER_12_REQUIRED_STARS;

  const showPieces = activeTab === 'all' || activeTab === 'pieces';
  const showBoards = activeTab === 'all' || activeTab === 'boards';
  const showBackdrops = activeTab === 'all' || activeTab === 'backdrops';

  return (
    <MenuOverlay
      tone="neutral"
      zIndex={52}
      backdropClassName="bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-3xl max-h-[min(90dvh,calc(100dvh-16px))] overflow-y-auto touch-auto flex flex-col bg-[#1F282E] border border-[#E6B85C]/30 rounded-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 gap-3.5 [@media(max-height:450px)]:gap-2.5 shadow-2xl">
        {/* Header + Total Star Progress */}
        <div className="flex flex-col gap-2.5 border-b border-white/10 pb-3">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#E6B85C]/18 border border-[#E6B85C]/45 flex items-center justify-center text-[#E6B85C] shrink-0">
                <Trophy size={20} />
              </div>
              <div className="min-w-0">
                <h2 className="font-editorial text-xl sm:text-2xl [@media(max-height:450px)]:text-lg font-bold text-[#F5F2EB] leading-tight">
                  Star Rewards &amp; Milestones
                </h2>
                <p className="text-[11px] sm:text-xs text-[#9FB0B8] truncate">
                  Unlock styles, backdrops, chapters &amp; bonus modes purely by
                  earning stars.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onClose();
              }}
              aria-label="Close Rewards modal"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#2B363E] hover:bg-[#35434D] border border-white/15 flex items-center justify-center text-[#F5F2EB] shrink-0 transition-colors">
              <X size={18} />
            </button>
          </div>

          {/* Total Progress Meter */}
          <div className="rounded-xl bg-[#161E23] border border-white/10 px-3 py-2.5 flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono-num font-bold text-[#E6B85C] flex items-center gap-1.5">
                <Star size={13} className="fill-[#E6B85C] text-[#E6B85C]" />
                {totalEarnedStars} / {MAX_CAMPAIGN_STARS} Stars Earned
              </span>
              <span className="text-[11px] text-[#B4C4CC]">
                {nextMilestone ? (
                  <>
                    Next:{' '}
                    <strong className="text-[#F5F2EB]">
                      {nextMilestone.name}
                    </strong>{' '}
                    at{' '}
                    <span className="font-mono-num text-[#E6B85C] font-semibold">
                      {nextMilestone.requiredStars}★
                    </span>{' '}
                    ({nextMilestone.requiredStars - totalEarnedStars} left)
                  </>
                ) : (
                  <span className="text-[#6BD1C3] font-semibold">
                    All star milestones reached!
                  </span>
                )}
              </span>
            </div>
            <StarProgressBar
              current={totalEarnedStars}
              target={MAX_CAMPAIGN_STARS}
              accent="#E6B85C"
            />
            {unlockAll && (
              <div className="text-[10.5px] text-[#F4D58D] flex items-center gap-1.5 pt-0.5">
                <Sparkles size={12} className="shrink-0" />
                <span>
                  Unlock All debug toggle is ON — all items are previewable
                  without altering your real stars or saved choices.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* ================================================================ */}
        {/* MODES & CHAPTERS SECTION                                         */}
        {/* ================================================================ */}
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#CBD7DC]">
              Modes &amp; Chapters
            </h3>
            <span className="text-[10px] font-mono-num text-[#8CA0A8]">
              {1 + BONUS_MODE_PLACEHOLDERS.length} Milestones
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {/* Opening Repertoire (Bonus Vault · 80★) */}
            <div
              className={`sm:col-span-2 rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${
                ch12Unlocked
                  ? 'bg-[#2B241D] border-[#E09B4A]/55'
                  : 'bg-[#182026] border-white/12'
              }`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                      ch12Unlocked
                        ? 'bg-[#3A2E20] border-[#E09B4A]/60 text-[#F7CF9A]'
                        : 'bg-[#13191D] border-white/10 text-[#7E8F98]'
                    }`}>
                    <RepertoireMiniEmblem size={22} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[9.5px] font-mono-num font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#E09B4A]/20 border border-[#E09B4A]/45 text-[#FCE2B8]">
                        Bonus Vault • 20 Drills
                      </span>
                      {ch12Unlocked && (
                        <span className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#2E7D73]/30 border border-[#4AB3A6]/55 text-[#A8F3E6]">
                          {ch12RealReached ? 'Unlocked' : 'Preview ON'}
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-sm text-[#F5F2EB] leading-snug truncate mt-0.5">
                      Opening Repertoire
                    </div>
                  </div>
                </div>
                {!ch12Unlocked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#13191D] border border-white/12 font-mono-num text-[10px] font-bold text-[#E6B85C] shrink-0">
                    <LockMiniSvg size={10} />
                    {CHAPTER_12_REQUIRED_STARS}★
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[10.5px] font-mono-num text-[#B5C4CA]">
                  <span>
                    {ch12Unlocked
                      ? 'Ready to play!'
                      : `${Math.min(totalEarnedStars, CHAPTER_12_REQUIRED_STARS)} / ${CHAPTER_12_REQUIRED_STARS} ★`}
                  </span>
                  {!ch12Unlocked && (
                    <span className="text-[#E6B85C]">
                      {CHAPTER_12_REQUIRED_STARS - totalEarnedStars} more ★
                    </span>
                  )}
                </div>
                <StarProgressBar
                  current={
                    ch12Unlocked ? CHAPTER_12_REQUIRED_STARS : totalEarnedStars
                  }
                  target={CHAPTER_12_REQUIRED_STARS}
                  accent={ch12Unlocked ? '#E09B4A' : '#E6B85C'}
                />
              </div>

              {ch12Unlocked && onJumpToChapter12 && (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playConfirmSelect();
                    onJumpToChapter12();
                  }}
                  className="w-full min-h-[44px] px-3 py-1.5 rounded-lg bg-[#E09B4A] hover:bg-[#EBAD64] text-[#1A140D] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors">
                  <span>Open Opening Repertoire</span>
                </button>
              )}
            </div>

            {/* 4 Bonus Modes (Advanced Endgames & Beginner Bots LIVE; remaining 2 Coming Soon) */}
            {BONUS_MODE_PLACEHOLDERS.map((mode) => {
              const unlocked = isRewardUnlocked(
                mode.requiredStars,
                totalEarnedStars,
                unlockAll,
              );
              const realReached = totalEarnedStars >= mode.requiredStars;
              const isPlayableLive = Boolean(mode.isPlayable);
              const isBotsMode = mode.id === 'beginner_bots';
              const aeMaxStars = (mode.playableDrillsCount ?? 2) * 3;
              const hasBotGames =
                beginnerBotsStats &&
                beginnerBotsStats.wins +
                  beginnerBotsStats.draws +
                  beginnerBotsStats.losses >
                  0;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    if (isBotsMode && unlocked && onOpenBeginnerBots) {
                      gameAudio.playConfirmSelect();
                      onOpenBeginnerBots();
                    } else if (
                      !isBotsMode &&
                      isPlayableLive &&
                      unlocked &&
                      onOpenAdvancedEndgames
                    ) {
                      gameAudio.playConfirmSelect();
                      onOpenAdvancedEndgames();
                    } else {
                      gameAudio.playCrispClick();
                      onSelectBonusMode?.(mode);
                    }
                  }}
                  className="rounded-xl border p-3 text-left flex flex-col justify-between gap-2 transition-all active:scale-[0.99] hover:border-white/30"
                  style={{
                    backgroundColor: unlocked
                      ? mode.bgTint
                      : 'rgba(24, 32, 38, 0.92)',
                    borderColor: unlocked
                      ? mode.borderTint
                      : 'rgba(255, 255, 255, 0.12)',
                  }}>
                  <div className="flex items-start justify-between gap-2 w-full">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl border flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: unlocked
                            ? mode.bgTint
                            : 'rgba(19, 25, 29, 0.9)',
                          borderColor: unlocked
                            ? mode.borderTint
                            : 'rgba(255,255,255,0.1)',
                          color: unlocked ? mode.accent : '#7E8F98',
                        }}>
                        <BonusModeEmblem modeId={mode.id} size={21} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border whitespace-nowrap"
                            style={
                              isPlayableLive
                                ? isBotsMode
                                  ? {
                                      backgroundColor: 'rgba(110, 156, 232, 0.2)',
                                      borderColor: 'rgba(110, 156, 232, 0.58)',
                                      color: '#C2DAFF',
                                    }
                                  : {
                                      backgroundColor: 'rgba(87, 184, 148, 0.2)',
                                      borderColor: 'rgba(87, 184, 148, 0.55)',
                                      color: '#A8F0D2',
                                    }
                                : {
                                    backgroundColor: 'rgba(255,255,255,0.1)',
                                    borderColor: 'rgba(255,255,255,0.15)',
                                    color: '#DCE6EA',
                                  }
                            }>
                            {isPlayableLive
                              ? isBotsMode
                                ? `PLAYABLE · ${mode.playableBotsCount ?? 3} ${(mode.playableBotsCount ?? 3) === 1 ? 'Bot' : 'Bots'}`
                                : `PLAYABLE · ${mode.playableDrillsCount ?? 2} Drills`
                              : 'Coming Soon'}
                          </span>
                          {unlocked && (
                            <span
                              className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border"
                              style={{
                                borderColor: mode.borderTint,
                                color: mode.accent,
                              }}>
                              {realReached ? 'Unlocked' : 'Preview'}
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-sm text-[#F5F2EB] leading-snug truncate mt-0.5">
                          {mode.name}
                        </div>
                      </div>
                    </div>

                    {!unlocked && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#13191D] border border-white/12 font-mono-num text-[10px] font-bold text-[#E6B85C] shrink-0">
                        <LockMiniSvg size={10} />
                        {mode.requiredStars}★
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] text-[#AEBFC6] leading-snug line-clamp-2">
                    {mode.shortTeaser}
                  </p>

                  <div className="w-full flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[10px] font-mono-num">
                      <span
                        className={
                          unlocked
                            ? 'font-bold text-[#F5F2EB]'
                            : 'text-[#B5C4CA]'
                        }>
                        {unlocked
                          ? isBotsMode
                            ? `${hasBotGames && beginnerBotsStats ? `${formatBotWdlBadge(beginnerBotsStats)} · ` : ''}Open Bots`
                            : isPlayableLive
                              ? `${advancedEndgamesStars} / ${aeMaxStars}★ · Open Drills`
                              : 'Unlocked — Coming Soon!'
                          : `★ ${Math.min(totalEarnedStars, mode.requiredStars)}/${mode.requiredStars}`}
                      </span>
                      {!unlocked && (
                        <span className="text-[#E6B85C]">
                          {mode.requiredStars - totalEarnedStars} left
                        </span>
                      )}
                    </div>
                    <StarProgressBar
                      current={
                        !isBotsMode && isPlayableLive && unlocked
                          ? advancedEndgamesStars
                          : unlocked
                            ? mode.requiredStars
                            : totalEarnedStars
                      }
                      target={
                        !isBotsMode && isPlayableLive && unlocked
                          ? aeMaxStars
                          : mode.requiredStars
                      }
                      accent={unlocked ? mode.accent : '#E6B85C'}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* ================================================================ */}
        {/* COSMETIC UNLOCKS SECTION (Tabs + Mini Previews + Equip Buttons)  */}
        {/* ================================================================ */}
        <section className="flex flex-col gap-2.5 pt-1 border-t border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#CBD7DC]">
              Cosmetic Unlocks
            </h3>

            <div
              role="tablist"
              aria-label="Cosmetic categories"
              className="flex flex-wrap items-center gap-1 bg-[#141B20] p-1 rounded-xl border border-white/10">
              {(
                [
                  {id: 'all' as const, label: 'All'},
                  {id: 'pieces' as const, label: 'Pieces'},
                  {id: 'boards' as const, label: 'Boards'},
                  {id: 'backdrops' as const, label: 'Backdrops'},
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setActiveTab(tab.id);
                    }}
                    className={`min-h-[36px] px-3 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
                      isActive
                        ? 'bg-[#2E7D73] text-white shadow-sm'
                        : 'text-[#B2C2C8] hover:text-white hover:bg-white/5'
                    }`}>
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Piece Sets */}
          {showPieces && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#90A2AA]">
                  Piece Sets
                </div>
                <span className="text-[10px] font-mono-num text-[#8CA0A8]">
                  {PIECE_SETS.length} Piece Sets
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {PIECE_SETS.map((setMeta) => {
                  const cost = PIECE_SET_COSTS[setMeta.id];
                  const unlocked = isPieceSetUnlocked(
                    setMeta.id,
                    totalEarnedStars,
                    unlockAll,
                  );
                  const equipped = pieceSet === setMeta.id;
                  const realOwned = totalEarnedStars >= cost;
                  return (
                    <div
                      key={setMeta.id}
                      className={`rounded-xl border p-2.5 flex sm:flex-col items-center sm:items-stretch justify-between gap-2.5 sm:gap-2 ${
                        equipped
                          ? 'bg-[#233537] border-[#4AB3A6] ring-1 ring-[#4AB3A6]/45'
                          : unlocked
                            ? 'bg-[#192126] border-white/15'
                            : 'bg-[#151C21] border-white/8 opacity-85'
                      }`}>
                      <div className="flex sm:flex-col items-center sm:items-stretch gap-2.5 sm:gap-1.5 min-w-0 flex-1 sm:flex-initial">
                        <div className="w-[74px] sm:w-full h-11 rounded-lg overflow-hidden border border-black/25 grid grid-cols-2 shrink-0 relative">
                          <div
                            className={`flex items-center justify-center ${!unlocked ? 'grayscale opacity-55' : ''}`}
                            style={{backgroundColor: activePalette.darkSquare}}>
                            <ChessPieceIcon
                              piece="knight"
                              side="white"
                              pieceSet={setMeta.id}
                              size={32}
                            />
                          </div>
                          <div
                            className={`flex items-center justify-center ${!unlocked ? 'grayscale opacity-55' : ''}`}
                            style={{backgroundColor: activePalette.lightSquare}}>
                            <ChessPieceIcon
                              piece="pawn"
                              side="black"
                              pieceSet={setMeta.id}
                              size={30}
                            />
                          </div>
                          {!unlocked && (
                            <span className="absolute top-1 right-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/75 border border-white/15 font-mono-num text-[9.5px] font-bold text-[#E6B85C]">
                              <LockMiniSvg size={9} />
                              {cost}★
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#F5F2EB] truncate">
                            {setMeta.name}
                          </div>
                          <div className="text-[10px] font-mono-num text-[#92A5AD]">
                            {cost === 0
                              ? 'Starter • 0★'
                              : unlocked
                                ? realOwned
                                  ? `${cost}★ Unlocked`
                                  : `Preview (${cost}★)`
                                : `${Math.min(totalEarnedStars, cost)}/${cost} ★`}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          if (!unlocked) return;
                          gameAudio.playConfirmSelect();
                          onSelectPieceSet(setMeta.id);
                        }}
                        className={`shrink-0 sm:w-full min-h-[40px] min-w-[78px] sm:min-w-0 px-2.5 sm:px-2 py-1 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors ${
                          equipped
                            ? 'bg-[#4AB3A6] text-[#112422]'
                            : unlocked
                              ? 'bg-[#2B3740] hover:bg-[#364550] text-[#F5F2EB] border border-white/15'
                              : 'bg-[#1D252B] text-[#7E9098] border border-white/8 cursor-not-allowed'
                        }`}>
                        {equipped ? (
                          <>
                            <CheckMiniSvg size={11} />
                            <span>Equipped</span>
                          </>
                        ) : unlocked ? (
                          <span>Equip</span>
                        ) : (
                          <>
                            <LockMiniSvg size={10} />
                            <span>{cost}★</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Board Palettes */}
          {showBoards && (
            <div className="flex flex-col gap-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#90A2AA]">
                Boards
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {BOARD_PALETTE_LIST.map((pal) => {
                  const cost = BOARD_PALETTE_COSTS[pal.id];
                  const unlocked = isBoardPaletteUnlocked(
                    pal.id,
                    totalEarnedStars,
                    unlockAll,
                  );
                  const equipped = boardPalette === pal.id;
                  const realOwned = totalEarnedStars >= cost;
                  return (
                    <div
                      key={pal.id}
                      className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 ${
                        equipped
                          ? 'bg-[#233537] border-[#4AB3A6] ring-1 ring-[#4AB3A6]/45'
                          : unlocked
                            ? 'bg-[#192126] border-white/15'
                            : 'bg-[#151C21] border-white/8 opacity-85'
                      }`}>
                      <div className="flex flex-col gap-1.5">
                        <div className="w-full h-11 rounded-lg overflow-hidden border border-black/30 grid grid-cols-2 grid-rows-2 relative">
                          <div
                            className={!unlocked ? 'opacity-60' : ''}
                            style={{backgroundColor: pal.lightSquare}}
                          />
                          <div
                            className={!unlocked ? 'opacity-60' : ''}
                            style={{backgroundColor: pal.darkSquare}}
                          />
                          <div
                            className={!unlocked ? 'opacity-60' : ''}
                            style={{backgroundColor: pal.darkSquare}}
                          />
                          <div
                            className={!unlocked ? 'opacity-60' : ''}
                            style={{backgroundColor: pal.lightSquare}}
                          />
                          {!unlocked && (
                            <span className="absolute top-1 right-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/75 border border-white/15 font-mono-num text-[9.5px] font-bold text-[#E6B85C]">
                              <LockMiniSvg size={9} />
                              {cost}★
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#F5F2EB] truncate">
                            {pal.name}
                          </div>
                          <div className="text-[10px] font-mono-num text-[#92A5AD]">
                            {cost === 0
                              ? 'Starter'
                              : unlocked
                                ? realOwned
                                  ? `${cost}★ Unlocked`
                                  : `Preview (${cost}★)`
                                : `${Math.min(totalEarnedStars, cost)}/${cost} ★`}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          if (!unlocked) return;
                          gameAudio.playConfirmSelect();
                          onSelectBoardPalette(pal.id);
                        }}
                        className={`w-full min-h-[40px] px-2 py-1 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors ${
                          equipped
                            ? 'bg-[#4AB3A6] text-[#112422]'
                            : unlocked
                              ? 'bg-[#2B3740] hover:bg-[#364550] text-[#F5F2EB] border border-white/15'
                              : 'bg-[#1D252B] text-[#7E9098] border border-white/8 cursor-not-allowed'
                        }`}>
                        {equipped ? (
                          <>
                            <CheckMiniSvg size={11} />
                            <span>Equipped</span>
                          </>
                        ) : unlocked ? (
                          <span>Equip</span>
                        ) : (
                          <>
                            <LockMiniSvg size={10} />
                            <span>{cost}★</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Studio Backdrops */}
          {showBackdrops && (
            <div className="flex flex-col gap-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#90A2AA]">
                Studio Backdrops
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {BACKDROP_THEME_LIST.map((theme) => {
                  const cost = BACKDROP_COSTS[theme.id];
                  const unlocked = isBackdropUnlocked(
                    theme.id,
                    totalEarnedStars,
                    unlockAll,
                  );
                  const equipped = backdropId === theme.id;
                  const realOwned = totalEarnedStars >= cost;
                  return (
                    <div
                      key={theme.id}
                      className={`rounded-xl border p-2.5 flex flex-col justify-between gap-2 ${
                        equipped
                          ? 'bg-[#233537] border-[#4AB3A6] ring-1 ring-[#4AB3A6]/45'
                          : unlocked
                            ? 'bg-[#192126] border-white/15'
                            : 'bg-[#151C21] border-white/8 opacity-85'
                      }`}>
                      <div className="flex flex-col gap-1.5">
                        <div
                          className="w-full h-11 rounded-lg overflow-hidden border border-white/15 flex items-center justify-center relative"
                          style={{
                            backgroundImage: theme.cssOverlayPattern
                              ? `${theme.cssOverlayPattern}, ${theme.swatchCss}`
                              : theme.swatchCss,
                          }}>
                          {/* Subtle mini board frame silhouette */}
                          <div
                            className={`w-7 h-7 rounded-[3px] border border-white/40 grid grid-cols-2 grid-rows-2 overflow-hidden shadow-md ${!unlocked ? 'opacity-50' : ''}`}>
                            <div style={{backgroundColor: activePalette.lightSquare}} />
                            <div style={{backgroundColor: activePalette.darkSquare}} />
                            <div style={{backgroundColor: activePalette.darkSquare}} />
                            <div style={{backgroundColor: activePalette.lightSquare}} />
                          </div>
                          {!unlocked && (
                            <span className="absolute top-1 right-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-black/75 border border-white/15 font-mono-num text-[9.5px] font-bold text-[#E6B85C]">
                              <LockMiniSvg size={9} />
                              {cost}★
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#F5F2EB] truncate">
                            {theme.name}
                          </div>
                          <div className="text-[10px] font-mono-num text-[#92A5AD]">
                            {cost === 0
                              ? 'Starter'
                              : unlocked
                                ? realOwned
                                  ? `${cost}★ Unlocked`
                                  : `Preview (${cost}★)`
                                : `${Math.min(totalEarnedStars, cost)}/${cost} ★`}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          if (!unlocked) return;
                          gameAudio.playConfirmSelect();
                          onSelectBackdrop(theme.id);
                        }}
                        className={`w-full min-h-[40px] px-2 py-1 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-colors ${
                          equipped
                            ? 'bg-[#4AB3A6] text-[#112422]'
                            : unlocked
                              ? 'bg-[#2B3740] hover:bg-[#364550] text-[#F5F2EB] border border-white/15'
                              : 'bg-[#1D252B] text-[#7E9098] border border-white/8 cursor-not-allowed'
                        }`}>
                        {equipped ? (
                          <>
                            <CheckMiniSvg size={11} />
                            <span>Equipped</span>
                          </>
                        ) : unlocked ? (
                          <span>Equip</span>
                        ) : (
                          <>
                            <LockMiniSvg size={10} />
                            <span>{cost}★</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Footer CTA */}
        <button
          type="button"
          autoFocus
          onClick={() => {
            gameAudio.playCrispClick();
            onClose();
          }}
          className="w-full min-h-[48px] px-4 py-2 rounded-xl bg-[#2E7D73] hover:bg-[#389488] text-white font-bold text-sm sm:text-base transition-colors border border-white/15">
          Done
        </button>
      </div>
    </MenuOverlay>
  );
}
