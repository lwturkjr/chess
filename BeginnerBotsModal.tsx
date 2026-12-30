import {ArrowLeft, Play, Sparkles, X} from 'lucide-react';
import React, {useState} from 'react';
import {
  ADVANCED_BOT_PROFILES,
  BEGINNER_BOT_PROFILES,
  BeginnerBotProfile,
  BotTier,
  CLUB_REGULAR_BOT_IDS,
  getBotProfile,
  UNORTHODOX_BOT_PROFILES,
} from './beginnerBot';
import {
  BotId,
  BotStatsMap,
  formatBotWdlBadge,
} from './chapterProgression';
import {Color} from './chessRules';
import {BonusModeEmblem} from './RewardsModal';
import {gameAudio, MenuOverlay} from './utils/helper';

export type PlaySideChoice = 'white' | 'black' | 'random';

export interface BeginnerBotsModalProps {
  botStatsMap: BotStatsMap;
  initialBotId?: BotId;
  totalEarnedStars: number;
  requiredStars: number;
  unlockAll: boolean;
  onStartMatch: (
    botId: BotId,
    playerColor: Color,
    sideChoice: PlaySideChoice,
  ) => void;
  onClose: () => void;
  onBackToMap: () => void;
}

const SIDE_OPTIONS: ReadonlyArray<{id: PlaySideChoice; label: string}> = [
  {id: 'white', label: 'White'},
  {id: 'black', label: 'Black'},
  {id: 'random', label: 'Random'},
];

export default function BeginnerBotsModal({
  botStatsMap,
  initialBotId = 'curious_novice',
  totalEarnedStars,
  requiredStars,
  unlockAll,
  onStartMatch,
  onClose,
  onBackToMap,
}: BeginnerBotsModalProps) {
  const initialProfile = getBotProfile(initialBotId);
  const [activeTier, setActiveTier] = useState<BotTier>(initialProfile.tier);
  const [selectedBotId, setSelectedBotId] = useState<BotId>(initialBotId);
  const [sideChoice, setSideChoice] = useState<PlaySideChoice>('white');
  const realReached = totalEarnedStars >= requiredStars;

  const visibleBots =
    activeTier === 'beginner'
      ? BEGINNER_BOT_PROFILES
      : activeTier === 'unorthodox'
        ? UNORTHODOX_BOT_PROFILES
        : ADVANCED_BOT_PROFILES;
  const clubRegularSet = new Set<BotId>(CLUB_REGULAR_BOT_IDS);
  const nonRegularAdvancedBots = ADVANCED_BOT_PROFILES.filter(
    (b) => !clubRegularSet.has(b.id),
  );
  const clubRegularBots = CLUB_REGULAR_BOT_IDS.map((id) =>
    ADVANCED_BOT_PROFILES.find((b) => b.id === id),
  ).filter((b): b is BeginnerBotProfile => Boolean(b));
  const activeProfile = getBotProfile(selectedBotId);
  const activeStats = botStatsMap[selectedBotId];
  const activeTotalGames =
    activeStats.wins + activeStats.draws + activeStats.losses;

  const handleSelectTier = (tier: BotTier) => {
    if (tier === activeTier) return;
    gameAudio.playCrispClick();
    setActiveTier(tier);
    const tierBots =
      tier === 'beginner'
        ? BEGINNER_BOT_PROFILES
        : tier === 'unorthodox'
          ? UNORTHODOX_BOT_PROFILES
          : ADVANCED_BOT_PROFILES;
    if (!tierBots.some((b) => b.id === selectedBotId)) {
      setSelectedBotId(tierBots[0].id);
    }
  };

  const handlePlay = () => {
    gameAudio.playConfirmSelect();
    const resolved: Color =
      sideChoice === 'random'
        ? Math.random() < 0.5
          ? 'white'
          : 'black'
        : sideChoice;
    onStartMatch(selectedBotId, resolved, sideChoice);
  };

  return (
    <MenuOverlay
      tone="neutral"
      zIndex={54}
      layout="fill"
      backdropClassName="bg-black/75 backdrop-blur-sm">
      <div
        className="min-h-full w-full flex flex-col justify-end md:justify-center md:items-center p-0 md:p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            gameAudio.playCrispClick();
            onClose();
          }
        }}>
        {/* Bottom Sheet on Mobile (< md) / Centered Selection Drawer on Desktop (md+) */}
        <div className="w-full md:max-w-3xl max-h-[min(90dvh,calc(100dvh-16px))] rounded-t-3xl md:rounded-2xl bg-[#1F2830] border-t md:border border-[#6E9CE8]/45 shadow-2xl flex flex-col overflow-hidden">
          {/* Mobile Grab Handle */}
          <div className="md:hidden w-full flex justify-center pt-2 pb-0.5 shrink-0">
            <div className="w-10 h-1 rounded-full bg-white/20" />
          </div>

          {/* Header */}
          <div className="flex items-start justify-between gap-2.5 px-3.5 sm:px-5 pt-1.5 md:pt-3.5 pb-2.5 border-b border-white/10 shrink-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#6E9CE8]/18 border border-[#6E9CE8]/50 text-[#9BC0FA] flex items-center justify-center shrink-0">
                <BonusModeEmblem modeId="beginner_bots" size={23} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[#20362F] border border-[#57B894]/60 text-[#A8F0D2] whitespace-nowrap">
                    PLAYABLE · 8 Bots
                  </span>
                  {unlockAll && !realReached && (
                    <span className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[#E6B85C]/20 border border-[#E6B85C]/55 text-[#F7DA94] whitespace-nowrap">
                      Preview ON
                    </span>
                  )}
                </div>
                <h2 className="font-editorial text-lg sm:text-2xl [@media(max-height:450px)]:text-lg font-bold text-[#F5F2EB] leading-tight mt-0.5 truncate">
                  Bots
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onClose();
              }}
              aria-label="Close Bots selection"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#2B363E] hover:bg-[#35434D] border border-white/15 flex items-center justify-center text-[#F5F2EB] shrink-0 transition-colors">
              <X size={18} />
            </button>
          </div>

          {/* 3-Tab Tier Filter Bar (360px safe, single-line, >= 44px tap targets, opaque surfaces) */}
          <div className="shrink-0 px-2.5 sm:px-5 pt-2.5 pb-1.5 bg-[#1B232A] border-b border-white/8">
            <div
              role="tablist"
              aria-label="Bot categories"
              className="grid grid-cols-3 gap-1 bg-[#13191F] p-1 rounded-xl border border-white/10">
              <button
                type="button"
                role="tab"
                aria-selected={activeTier === 'beginner'}
                aria-label="Beginner (3)"
                data-testid="bots-tab-beginner"
                onClick={() => handleSelectTier('beginner')}
                className={`min-h-[44px] min-w-0 px-1.5 sm:px-2.5 py-1.5 rounded-lg text-[10.5px] min-[400px]:text-xs sm:text-sm font-bold flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                  activeTier === 'beginner'
                    ? 'bg-[#2E7D73] text-white border border-[#8CE0D4]/45 shadow-sm'
                    : 'bg-[#1A2229] text-[#B8C7D3] hover:text-white border border-transparent'
                }`}>
                <span>Beginner</span>
                <span className="font-mono-num text-[9.5px] sm:text-[10.5px] px-1 sm:px-1.5 py-0.5 rounded-full bg-black/25 shrink-0">
                  3
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTier === 'advanced'}
                aria-label="Advanced (4)"
                data-testid="bots-tab-advanced"
                onClick={() => handleSelectTier('advanced')}
                className={`min-h-[44px] min-w-0 px-1.5 sm:px-2.5 py-1.5 rounded-lg text-[10.5px] min-[400px]:text-xs sm:text-sm font-bold flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                  activeTier === 'advanced'
                    ? 'bg-[#6F539E] text-white border border-[#C9B3F2]/50 shadow-sm'
                    : 'bg-[#1A2229] text-[#B8C7D3] hover:text-white border border-transparent'
                }`}>
                <span>Advanced</span>
                <span className="font-mono-num text-[9.5px] sm:text-[10.5px] px-1 sm:px-1.5 py-0.5 rounded-full bg-black/25 shrink-0">
                  4
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTier === 'unorthodox'}
                aria-label="Unorthodox (1)"
                data-testid="bots-tab-unorthodox"
                onClick={() => handleSelectTier('unorthodox')}
                className={`min-h-[44px] min-w-0 px-1.5 sm:px-2.5 py-1.5 rounded-lg text-[10.5px] min-[400px]:text-xs sm:text-sm font-bold flex items-center justify-center gap-1 whitespace-nowrap transition-colors ${
                  activeTier === 'unorthodox'
                    ? 'bg-[#B45E2E] text-white border border-[#F5BC96]/50 shadow-sm'
                    : 'bg-[#1A2229] text-[#B8C7D3] hover:text-white border border-transparent'
                }`}>
                <span>Unorthodox</span>
                <span className="font-mono-num text-[9.5px] sm:text-[10.5px] px-1 sm:px-1.5 py-0.5 rounded-full bg-black/25 shrink-0">
                  1
                </span>
              </button>
            </div>
          </div>

          {/* Scrollable Body: Filtered Live Bot Cards */}
          <div className="flex-1 min-h-0 overflow-y-auto touch-auto px-3.5 sm:px-5 pt-3 pb-2.5 flex flex-col gap-2.5">
            {activeTier === 'beginner' || activeTier === 'unorthodox' ? (
              <div
                role="radiogroup"
                aria-label={
                  activeTier === 'unorthodox'
                    ? 'Choose an Unorthodox Bot opponent'
                    : 'Choose a Beginner Bot opponent'
                }
                className="flex flex-col gap-2.5">
                {visibleBots.map((bot) => {
                  const isSelected = selectedBotId === bot.id;
                  const rec = botStatsMap[bot.id];
                  return (
                    <button
                      key={bot.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      data-testid={`bot-card-${bot.id}`}
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setSelectedBotId(bot.id);
                      }}
                      className={`w-full text-left rounded-2xl border p-3 sm:p-3.5 [@media(max-height:450px)]:p-2.5 flex flex-col gap-2 transition-all active:scale-[0.99] min-h-[48px] ${
                        isSelected ? 'shadow-lg' : 'opacity-90 hover:opacity-100'
                      }`}
                      style={{
                        backgroundColor: isSelected ? bot.badgeBg : '#182026',
                        borderColor: isSelected
                          ? bot.accent
                          : 'rgba(255, 255, 255, 0.12)',
                        boxShadow: isSelected
                          ? `0 0 0 1px ${bot.accent}55`
                          : undefined,
                      }}>
                      <div className="flex items-start justify-between gap-2 w-full min-w-0">
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                          <div
                            className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: bot.avatarBg,
                              borderColor: bot.borderTint,
                              color: bot.textAccent,
                            }}>
                            <BonusModeEmblem modeId="beginner_bots" size={22} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#20362F] border border-[#57B894]/60 text-[#A8F0D2] whitespace-nowrap">
                                LIVE
                              </span>
                              <span
                                className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded bg-black/30 border whitespace-nowrap"
                                style={{
                                  borderColor: `${bot.accent}55`,
                                  color: bot.textAccent,
                                }}>
                                {bot.ratingLabel}
                              </span>
                              {isSelected && (
                                <span
                                  className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded text-[#10181F] whitespace-nowrap"
                                  style={{backgroundColor: bot.accent}}>
                                  Selected
                                </span>
                              )}
                            </div>
                            <h3 className="font-editorial text-base sm:text-lg font-bold text-[#F5F2EB] leading-snug truncate mt-0.5">
                              {bot.name}
                            </h3>
                          </div>
                        </div>

                        {/* Individual Persisted W · D · L Record Badge */}
                        <div className="shrink-0 rounded-xl bg-[#121920] border border-white/12 px-2 py-1 text-right">
                          <div className="text-[8.5px] font-bold uppercase tracking-wider text-[#8FA3B8]">
                            Record
                          </div>
                          <div className="font-mono-num text-[10.5px] sm:text-xs font-bold text-[#F5F2EB] whitespace-nowrap">
                            {formatBotWdlBadge(rec)}
                          </div>
                        </div>
                      </div>

                      <p className="w-full min-w-0 whitespace-normal break-words text-xs text-[#C6D4DF] leading-relaxed [@media(max-height:450px)]:hidden">
                        {bot.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div
                role="radiogroup"
                aria-label="Choose an Advanced Bot opponent"
                className="flex flex-col gap-3">
                {/* Tournament Tactician (1650) */}
                {nonRegularAdvancedBots.map((bot) => {
                  const isSelected = selectedBotId === bot.id;
                  const rec = botStatsMap[bot.id];
                  return (
                    <button
                      key={bot.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      data-testid={`bot-card-${bot.id}`}
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setSelectedBotId(bot.id);
                      }}
                      className={`w-full text-left rounded-2xl border p-3 sm:p-3.5 [@media(max-height:450px)]:p-2.5 flex flex-col gap-2 transition-all active:scale-[0.99] min-h-[48px] ${
                        isSelected ? 'shadow-lg' : 'opacity-90 hover:opacity-100'
                      }`}
                      style={{
                        backgroundColor: isSelected ? bot.badgeBg : '#182026',
                        borderColor: isSelected
                          ? bot.accent
                          : 'rgba(255, 255, 255, 0.12)',
                        boxShadow: isSelected
                          ? `0 0 0 1px ${bot.accent}55`
                          : undefined,
                      }}>
                      <div className="flex items-start justify-between gap-2 w-full min-w-0">
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
                          <div
                            className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: bot.avatarBg,
                              borderColor: bot.borderTint,
                              color: bot.textAccent,
                            }}>
                            <BonusModeEmblem modeId="beginner_bots" size={22} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#20362F] border border-[#57B894]/60 text-[#A8F0D2] whitespace-nowrap">
                                LIVE
                              </span>
                              <span
                                className="font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded bg-black/30 border whitespace-nowrap"
                                style={{
                                  borderColor: `${bot.accent}55`,
                                  color: bot.textAccent,
                                }}>
                                {bot.ratingLabel}
                              </span>
                              {isSelected && (
                                <span
                                  className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded text-[#10181F] whitespace-nowrap"
                                  style={{backgroundColor: bot.accent}}>
                                  Selected
                                </span>
                              )}
                            </div>
                            <h3 className="font-editorial text-base sm:text-lg font-bold text-[#F5F2EB] leading-snug truncate mt-0.5">
                              {bot.name}
                            </h3>
                          </div>
                        </div>

                        <div className="shrink-0 rounded-xl bg-[#121920] border border-white/12 px-2 py-1 text-right">
                          <div className="text-[8.5px] font-bold uppercase tracking-wider text-[#8FA3B8]">
                            Record
                          </div>
                          <div className="font-mono-num text-[10.5px] sm:text-xs font-bold text-[#F5F2EB] whitespace-nowrap">
                            {formatBotWdlBadge(rec)}
                          </div>
                        </div>
                      </div>

                      <p className="w-full min-w-0 whitespace-normal break-words text-xs text-[#C6D4DF] leading-relaxed [@media(max-height:450px)]:hidden">
                        {bot.description}
                      </p>
                    </button>
                  );
                })}

                {/* Club Regulars Boss Row (1950): Tony, Diego & Richard */}
                <section
                  aria-label="Club Regulars"
                  data-testid="club-regulars-section"
                  className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2 h-2 rounded-full bg-[#E6B85C] shrink-0" />
                      <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#E6EBF0] truncate">
                        Club Regulars
                      </h3>
                      <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#2A261E] border border-[#E6B85C]/40 text-[#F5D689] whitespace-nowrap shrink-0">
                        1950
                      </span>
                    </div>
                    <span className="text-[10px] text-[#94A6B8] whitespace-nowrap shrink-0">
                      3 tables
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {clubRegularBots.map((bot) => {
                      const isSelected = selectedBotId === bot.id;
                      const rec = botStatsMap[bot.id];
                      return (
                        <button
                          key={bot.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          data-testid={`bot-card-${bot.id}`}
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setSelectedBotId(bot.id);
                          }}
                          className={`w-full min-w-0 text-left rounded-2xl border p-3 [@media(max-height:450px)]:p-2.5 flex flex-col justify-between gap-2 transition-all active:scale-[0.99] min-h-[48px] ${
                            isSelected
                              ? 'shadow-lg'
                              : 'opacity-90 hover:opacity-100'
                          }`}
                          style={{
                            backgroundColor: isSelected
                              ? bot.badgeBg
                              : '#182026',
                            borderColor: isSelected
                              ? bot.accent
                              : 'rgba(255, 255, 255, 0.12)',
                            boxShadow: isSelected
                              ? `0 0 0 1px ${bot.accent}55`
                              : undefined,
                          }}>
                          <div className="flex flex-col gap-2 w-full min-w-0">
                            <div className="flex items-start justify-between gap-2 w-full min-w-0">
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div
                                  className="w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0"
                                  style={{
                                    backgroundColor: bot.avatarBg,
                                    borderColor: bot.borderTint,
                                    color: bot.textAccent,
                                  }}>
                                  <BonusModeEmblem
                                    modeId="beginner_bots"
                                    size={20}
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <h4 className="font-editorial text-base font-bold text-[#F5F2EB] leading-snug truncate">
                                    {bot.name}
                                  </h4>
                                  <div className="flex items-center gap-1 flex-wrap mt-0.5">
                                    <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#20362F] border border-[#57B894]/60 text-[#A8F0D2] whitespace-nowrap">
                                      LIVE
                                    </span>
                                    <span
                                      className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/30 border whitespace-nowrap"
                                      style={{
                                        borderColor: `${bot.accent}55`,
                                        color: bot.textAccent,
                                      }}>
                                      {bot.ratingLabel}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Mobile inline W·D·L record (stacked cleanly below on md+) */}
                              <div className="md:hidden shrink-0 rounded-xl bg-[#121920] border border-white/12 px-2 py-1 text-right">
                                <div className="text-[8.5px] font-bold uppercase tracking-wider text-[#8FA3B8]">
                                  Record
                                </div>
                                <div className="font-mono-num text-[10.5px] font-bold text-[#F5F2EB] whitespace-nowrap">
                                  {formatBotWdlBadge(rec)}
                                </div>
                              </div>
                            </div>

                            <p className="w-full min-w-0 whitespace-normal break-words text-xs text-[#C6D4DF] leading-relaxed [@media(max-height:450px)]:hidden">
                              {bot.description}
                            </p>
                          </div>

                          {/* Desktop compact footer row inside each Club Regulars card */}
                          <div className="hidden md:flex items-center justify-between gap-1.5 pt-2 border-t border-white/10 w-full min-w-0">
                            <span className="font-mono-num text-[10.5px] font-bold text-[#F5F2EB] whitespace-nowrap">
                              {formatBotWdlBadge(rec)}
                            </span>
                            {isSelected ? (
                              <span
                                className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded text-[#10181F] whitespace-nowrap shrink-0"
                                style={{backgroundColor: bot.accent}}>
                                Selected
                              </span>
                            ) : (
                              <span className="text-[9.5px] font-semibold text-[#8EA2B5] whitespace-nowrap shrink-0">
                                Record
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {/* Subtle Info Note */}
            <div className="rounded-xl bg-[#171F26] border border-white/8 px-3 py-2 text-[11px] text-[#9EB0BD] leading-snug [@media(max-height:450px)]:hidden">
              {activeTier === 'beginner'
                ? 'Full 8×8 rules active: castling, en passant, promotions (Q/R/B/N), stalemate, repetition & 50-move rule. Each bot tracks its own W/D/L record without altering campaign stars.'
                : activeTier === 'unorthodox'
                  ? 'Offbeat sidelines, f-pawn systems, and real club-night surprises. Standard Undo enabled, no special clock, and independent W/D/L record tracking.'
                  : 'Club Regulars share the same 1950 search core with distinct table styles: Tony enforces no takebacks, Diego offers a blunder nudge before replying, and Richard speeds up when the clock gets low.'}
            </div>
          </div>

          {/* Pinned Footer: Play As + Start Match + ← Level Map (always visible) */}
          <div
            className="shrink-0 px-3.5 sm:px-5 pt-2.5 [@media(max-height:450px)]:pt-2 border-t border-white/10 bg-[#1A2229] flex flex-col gap-2"
            style={{
              paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
            }}>
            <div className="flex flex-col sm:flex-row sm:items-end gap-2">
              <div className="flex flex-col gap-1 flex-1 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#9FB4C9] [@media(max-height:450px)]:hidden">
                  Play as
                </span>
                <div
                  role="radiogroup"
                  aria-label="Choose your color"
                  className="grid grid-cols-3 gap-1 bg-[#121922] p-1 rounded-xl border border-white/10">
                  {SIDE_OPTIONS.map((opt) => {
                    const active = sideChoice === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setSideChoice(opt.id);
                        }}
                        className={`min-h-[44px] sm:min-h-[40px] px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#6E9CE8] text-[#0E1928] shadow-sm'
                            : 'text-[#BFD0E2] hover:text-white hover:bg-white/5'
                        }`}>
                        {opt.id === 'white' && (
                          <span
                            className="w-3 h-3 rounded-full bg-[#F5F2EB] border border-black/30 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {opt.id === 'black' && (
                          <span
                            className="w-3 h-3 rounded-full bg-[#242C36] border border-white/45 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {opt.id === 'random' && (
                          <Sparkles size={12} className="shrink-0" />
                        )}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                autoFocus
                onClick={handlePlay}
                data-testid="play-bot-match"
                className="sm:self-end min-h-[48px] px-4 sm:px-5 py-2.5 rounded-xl bg-[#2E7D73] hover:bg-[#389488] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 border border-[#8CE0D4]/45 shadow-lg active:scale-[0.98] transition-all whitespace-nowrap shrink-0">
                <Play size={16} className="fill-white shrink-0" />
                <span>
                  {activeTotalGames > 0 ? 'Play' : 'Start'} ·{' '}
                  {activeProfile.ratingLabel}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onBackToMap();
              }}
              data-testid="bots-back-to-map"
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#2B363E] hover:bg-[#35434D] active:scale-[0.99] border border-white/18 text-[#F5F2EB] text-sm font-bold flex items-center justify-center gap-2 transition-all whitespace-nowrap">
              <ArrowLeft size={16} className="shrink-0 text-[#4AB3A6]" />
              <span>Level Map</span>
            </button>
          </div>
        </div>
      </div>
    </MenuOverlay>
  );
}
