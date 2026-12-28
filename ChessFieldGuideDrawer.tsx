import {X} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  GLOSSARY_CATEGORIES,
  GLOSSARY_ENTRIES,
  GlossaryCategory,
  isGlossaryEntryUnlocked,
  NOTATION_EXAMPLES,
  NOTATION_MOVE_SYMBOLS,
  NOTATION_PIECE_LETTERS,
  TOTAL_GLOSSARY_COUNT,
} from './glossary';
import {gameAudio} from './utils/helper';

export type FieldGuideTab = 'glossary' | 'notation';

export function BookOpenIcon({
  size = 15,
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
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      <path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v14.5a2 2 0 0 0-2-1.5H4.5A2.5 2.5 0 0 1 2 15.5V5.5Z" />
      <path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v14.5a2 2 0 0 1 2-1.5h5.5A2.5 2.5 0 0 0 22 15.5V5.5Z" />
      <path d="M6 7.5h3" />
      <path d="M15 7.5h3" />
      <path d="M6 11h2.5" />
      <path d="M15 11h3" />
    </svg>
  );
}

function SearchIcon({
  size = 15,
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
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function LockMiniIcon({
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

const CATEGORY_BADGE_CLASSES: Record<GlossaryCategory, string> = {
  Fundamentals: 'bg-[#213634] text-[#8CE6D8] border-[#4AB3A6]/45',
  Openings: 'bg-[#362C1E] text-[#F5CB84] border-[#E09B4A]/45',
  Checkmates: 'bg-[#382321] text-[#F7B2A3] border-[#D96B52]/45',
  Tactics: 'bg-[#212D40] text-[#AFCBFA] border-[#6E9CE8]/45',
  Endgames: 'bg-[#1D352B] text-[#96E8C5] border-[#57B894]/45',
  Strategy: 'bg-[#2D233D] text-[#D9C7FA] border-[#A987E0]/45',
};

function CoordinateMiniBoard() {
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
  return (
    <div className="shrink-0 w-[132px] select-none" aria-label="Coordinate diagram highlighting e4">
      <div className="grid grid-cols-8 border border-[#5D6C74] rounded overflow-hidden">
        {ranks.map((rk, rIdx) =>
          files.map((fl, cIdx) => {
            const isLight = (rIdx + cIdx) % 2 === 0;
            const isE4 = fl === 'e' && rk === '4';
            const isFileE = fl === 'e' && !isE4;
            const isRank4 = rk === '4' && !isE4;
            return (
              <div
                key={`${fl}${rk}`}
                className="aspect-square flex items-center justify-center relative"
                style={{
                  backgroundColor: isE4
                    ? '#E6B85C'
                    : isLight
                      ? '#DCE1DF'
                      : '#6A837C',
                }}>
                {(isFileE || isRank4) && (
                  <span
                    className="absolute inset-0"
                    style={{backgroundColor: 'rgba(230, 184, 92, 0.28)'}}
                  />
                )}
                {isE4 && (
                  <span className="text-[7px] font-mono-num font-bold text-[#1A1F23] leading-none relative z-10">
                    e4
                  </span>
                )}
              </div>
            );
          }),
        )}
      </div>
      <div className="grid grid-cols-8 text-center mt-0.5 text-[8.5px] font-mono-num text-[#B5C6CC]">
        {files.map((f) => (
          <span
            key={f}
            className={f === 'e' ? 'text-[#E6B85C] font-bold' : ''}>
            {f}
          </span>
        ))}
      </div>
    </div>
  );
}

export interface ChessFieldGuideDrawerProps {
  isOpen: boolean;
  initialTab?: FieldGuideTab;
  completedChapterIds: ReadonlySet<number>;
  unlockAll: boolean;
  onClose: () => void;
}

export default function ChessFieldGuideDrawer({
  isOpen,
  initialTab = 'glossary',
  completedChapterIds,
  unlockAll,
  onClose,
}: ChessFieldGuideDrawerProps) {
  const [activeTab, setActiveTab] = useState<FieldGuideTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<
    'All' | GlossaryCategory
  >('All');
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  // Sync requested starting tab cleanly when opened
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Move focus softly into drawer when opened without disrupting board state
  useEffect(() => {
    if (!isOpen) return;
    const raf = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [isOpen]);

  const realUnlockedCount = useMemo(
    () =>
      GLOSSARY_ENTRIES.filter((entry) =>
        isGlossaryEntryUnlocked(entry, completedChapterIds, unlockAll),
      ).length,
    [completedChapterIds, unlockAll],
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GLOSSARY_ENTRIES.filter((entry) => {
      if (activeCategory !== 'All' && entry.category !== activeCategory) {
        return false;
      }
      if (!q) return true;
      const unlocked = isGlossaryEntryUnlocked(
        entry,
        completedChapterIds,
        unlockAll,
      );
      if (unlocked) {
        return (
          entry.term.toLowerCase().includes(q) ||
          (entry.pronunciation?.toLowerCase().includes(q) ?? false) ||
          entry.category.toLowerCase().includes(q) ||
          entry.definition.toLowerCase().includes(q) ||
          entry.example.toLowerCase().includes(q) ||
          entry.tip.toLowerCase().includes(q)
        );
      }
      // Never leak locked definitions/tips through search queries
      return (
        entry.term.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        `ch. ${entry.unlockChapter}`.includes(q) ||
        `chapter ${entry.unlockChapter}`.includes(q)
      );
    });
  }, [activeCategory, searchQuery, completedChapterIds, unlockAll]);

  const visibleUnlockedCount = useMemo(
    () =>
      filteredEntries.filter((e) =>
        isGlossaryEntryUnlocked(e, completedChapterIds, unlockAll),
      ).length,
    [filteredEntries, completedChapterIds, unlockAll],
  );

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chess Field Guide"
      data-overlay-container=""
      data-playground-modal="true"
      className="fixed inset-0 z-[60] flex flex-col justify-end md:flex-row md:justify-end">
      {/* Opaque-tinted calm backdrop (click outside to dismiss) */}
      <div
        onClick={() => {
          gameAudio.playCrispClick();
          onClose();
        }}
        className="fixed inset-0 bg-[#0D1317]/65 transition-opacity"
        aria-hidden="true"
      />

      <style>{`
        @keyframes fieldGuideSlideRight {
          from { transform: translateX(100%); opacity: 0.96; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes fieldGuideSlideUp {
          from { transform: translateY(100%); opacity: 0.96; }
          to { transform: translateY(0); opacity: 1; }
        }
        .field-guide-panel {
          animation: fieldGuideSlideUp 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @media (min-width: 768px) {
          .field-guide-panel {
            animation: fieldGuideSlideRight 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          }
        }
      `}</style>

      {/* Solid Opaque Matte Slide-Over Reference Drawer */}
      <aside
        style={{
          backgroundColor: '#1E272D',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
        className="field-guide-panel relative z-10 w-full max-h-[86dvh] md:max-h-none md:h-full md:w-[380px] md:max-w-[92vw] rounded-t-2xl md:rounded-none border-t md:border-t-0 md:border-l border-[#52626B] shadow-[0_-12px_40px_rgba(0,0,0,0.55)] md:shadow-[-12px_0_40px_rgba(0,0,0,0.55)] flex flex-col overflow-hidden text-[#F5F2EB]">
        {/* Mobile grab handle */}
        <div className="md:hidden w-full flex justify-center pt-2 pb-0.5 shrink-0 bg-[#1B2328]">
          <div className="w-10 h-1 rounded-full bg-[#4F6069]" />
        </div>

        {/* Drawer Header */}
        <div className="shrink-0 px-3.5 pt-2.5 pb-2.5 md:pt-3.5 bg-[#1B2328] border-b border-[#34424A] flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#273A38] border border-[#4AB3A6]/50 text-[#72DCD0] flex items-center justify-center shrink-0">
                <BookOpenIcon size={18} />
              </div>
              <div className="min-w-0">
                <h2 className="font-editorial text-lg font-bold text-[#F7F4EE] leading-tight truncate">
                  Chess Field Guide
                </h2>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[10.5px] font-mono-num font-semibold text-[#E6B85C]">
                    {realUnlockedCount} / {TOTAL_GLOSSARY_COUNT} unlocked
                  </span>
                  {unlockAll && (
                    <span className="text-[9.5px] font-mono-num px-1.5 py-0.5 rounded bg-[#3A3122] border border-[#E6B85C]/45 text-[#F6D68E]">
                      All ON
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                onClose();
              }}
              aria-label="Close Chess Field Guide"
              className="shrink-0 min-w-[44px] min-h-[44px] rounded-xl bg-[#2A363E] hover:bg-[#36454F] active:bg-[#3F505C] border border-[#4B5D66] text-[#F5F2EB] flex items-center justify-center transition-colors">
              <X size={18} />
            </button>
          </div>

          {/* 2 Clear Top Tabs: Glossary | Notation */}
          <div
            role="tablist"
            aria-label="Field Guide sections"
            className="grid grid-cols-2 gap-1.5 bg-[#13191D] p-1 rounded-xl border border-[#2F3B42]">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'glossary'}
              onClick={() => {
                gameAudio.playCrispClick();
                setActiveTab('glossary');
              }}
              className={`min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                activeTab === 'glossary'
                  ? 'bg-[#2E7D73] text-white shadow-sm'
                  : 'text-[#B5C6CC] hover:text-white hover:bg-[#222C33]'
              }`}>
              <span>Glossary</span>
              <span
                className={`text-[10px] font-mono-num px-1.5 py-0.5 rounded ${
                  activeTab === 'glossary'
                    ? 'bg-[#1D524C] text-[#D8F7F2]'
                    : 'bg-[#1E272D] text-[#8FA2AA]'
                }`}>
                {realUnlockedCount}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'notation'}
              onClick={() => {
                gameAudio.playCrispClick();
                setActiveTab('notation');
              }}
              className={`min-h-[44px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                activeTab === 'notation'
                  ? 'bg-[#2E7D73] text-white shadow-sm'
                  : 'text-[#B5C6CC] hover:text-white hover:bg-[#222C33]'
              }`}>
              <span>Notation</span>
              <span
                className={`text-[10px] font-mono-num px-1.5 py-0.5 rounded ${
                  activeTab === 'notation'
                    ? 'bg-[#1D524C] text-[#D8F7F2]'
                    : 'bg-[#1E272D] text-[#8FA2AA]'
                }`}>
                e4
              </span>
            </button>
          </div>
        </div>

        {/* Tab Body */}
        {activeTab === 'glossary' ? (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#1E272D]">
            {/* Sticky Search & Category Filter Chips */}
            <div className="shrink-0 px-3.5 pt-2.5 pb-2 border-b border-[#2F3B42] bg-[#1E272D] flex flex-col gap-2">
              <div className="relative w-full">
                <SearchIcon
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8DA0A8] pointer-events-none"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search terms, notation, or tips..."
                  aria-label="Search glossary terms"
                  className="w-full min-h-[44px] pl-9 pr-9 py-2 rounded-xl bg-[#131A1F] border border-[#3B4B54] focus:border-[#4AB3A6] focus:outline-none text-xs text-[#F5F2EB] placeholder:text-[#7E929B]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[34px] min-h-[34px] rounded-lg hover:bg-[#243037] text-[#9EB0B8] flex items-center justify-center">
                    <X size={14} />
                  </button>
                )}
              </div>

              <div
                role="tablist"
                aria-label="Filter glossary by category"
                className="w-full overflow-x-auto touch-auto flex items-center gap-1.5 pb-0.5">
                {GLOSSARY_CATEGORIES.map((cat) => {
                  const isActive = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setActiveCategory(cat);
                      }}
                      className={`shrink-0 min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-[#E6B85C] border-[#F0CA7B] text-[#1A1610]'
                          : 'bg-[#26323A] hover:bg-[#31404A] border-[#3B4B54] text-[#C6D4D9]'
                      }`}>
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Stacked Entry Cards */}
            <div className="flex-1 min-h-0 overflow-y-auto touch-auto px-3.5 py-3 flex flex-col gap-2.5">
              {filteredEntries.length === 0 ? (
                <div className="rounded-xl bg-[#161E23] border border-[#324048] p-4 text-center flex flex-col gap-1.5">
                  <div className="text-xs font-bold text-[#E6ECEF]">
                    No matching terms
                  </div>
                  <p className="text-[11px] text-[#9FB0B8]">
                    Try another keyword or clear the category filter.
                  </p>
                </div>
              ) : (
                <>
                  {(searchQuery.trim() || activeCategory !== 'All') && (
                    <div className="text-[10.5px] font-mono-num text-[#92A6AE] px-0.5">
                      Showing {filteredEntries.length} ({visibleUnlockedCount}{' '}
                      unlocked)
                    </div>
                  )}

                  {filteredEntries.map((entry) => {
                    const unlocked = isGlossaryEntryUnlocked(
                      entry,
                      completedChapterIds,
                      unlockAll,
                    );
                    if (!unlocked) {
                      return (
                        <div
                          key={entry.id}
                          className="rounded-xl bg-[#171F24] border border-[#2D3940] px-3 py-2.5 flex items-center justify-between gap-2 min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-6 h-6 rounded-lg bg-[#20292F] border border-[#324048] text-[#7D9099] flex items-center justify-center shrink-0">
                              <LockMiniIcon size={11} />
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#9EB0B8] truncate">
                                {entry.term}
                              </div>
                              <div className="text-[10px] text-[#73858E] truncate">
                                {entry.category}
                              </div>
                            </div>
                          </div>
                          <span className="shrink-0 px-2 py-0.5 rounded-md bg-[#20292F] border border-[#34424A] font-mono-num text-[10px] font-semibold text-[#9CB0B9] whitespace-nowrap inline-flex items-center gap-1">
                            <LockMiniIcon size={9} />
                            <span>
                              {entry.unlockChapter === 13
                                ? 'Clear AE Wing 1'
                                : `Complete Ch. ${entry.unlockChapter}`}
                            </span>
                          </span>
                        </div>
                      );
                    }

                    return (
                      <article
                        key={entry.id}
                        className="rounded-xl bg-[#253037] border border-[#3A4A53] p-3 flex flex-col gap-2">
                        <div className="flex items-start justify-between gap-2 min-w-0">
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-[#F7F4EE] leading-snug">
                              {entry.term}
                            </h3>
                            {entry.pronunciation && (
                              <div className="text-[11px] italic text-[#9FDAD1] mt-0.5">
                                ({entry.pronunciation})
                              </div>
                            )}
                          </div>
                          <span
                            className={`shrink-0 px-1.5 py-0.5 rounded-md border text-[9.5px] font-bold uppercase tracking-wider whitespace-nowrap ${
                              CATEGORY_BADGE_CLASSES[entry.category]
                            }`}>
                            {entry.category}
                          </span>
                        </div>

                        <p className="text-xs text-[#E1E8EB] leading-relaxed">
                          {entry.definition}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md bg-[#141B20] border border-[#34444D] font-mono-num text-[11px] font-semibold text-[#F6D58B] whitespace-nowrap">
                            {entry.example}
                          </span>
                          <span className="text-[10px] font-mono-num text-[#8FA2AA]">
                            {entry.unlockChapter === 0
                              ? 'Starter'
                              : `Ch. ${entry.unlockChapter}`}
                          </span>
                        </div>

                        <div className="rounded-lg bg-[#1A2626] border border-[#2F534E] px-2.5 py-1.5 text-[11px] text-[#CBEAE5] leading-snug">
                          {entry.tip}
                        </div>
                      </article>
                    );
                  })}
                </>
              )}
            </div>
          </div>
        ) : (
          /* NOTATION CHEAT-SHEET TAB (Always Unlocked from frame 0!) */
          <div className="flex-1 min-h-0 overflow-y-auto touch-auto px-3.5 py-3 flex flex-col gap-3 bg-[#1E272D]">
            {/* 1. Piece Letters */}
            <section className="rounded-xl bg-[#253037] border border-[#3A4A53] p-3 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#72DCD0]">
                  Piece Letters
                </h3>
                <span className="text-[10px] font-mono-num text-[#9FB0B8]">
                  Always Capital
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {NOTATION_PIECE_LETTERS.map((item) => (
                  <div
                    key={item.piece}
                    className="rounded-lg bg-[#192126] border border-[#314048] px-2.5 py-2 flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-md bg-[#2E7D73] text-white font-mono-num font-bold text-sm flex items-center justify-center shrink-0">
                      {item.letter}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#F5F2EB] leading-tight">
                        {item.piece}
                      </div>
                      <div className="text-[10px] text-[#9FB0B8] leading-tight truncate">
                        {item.note}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 2. Board Coordinates */}
            <section className="rounded-xl bg-[#253037] border border-[#3A4A53] p-3 flex flex-col gap-2">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#72DCD0]">
                Coordinates (File + Rank)
              </h3>
              <div className="flex flex-col min-[360px]:flex-row items-center min-[360px]:items-start gap-3">
                <CoordinateMiniBoard />
                <div className="flex-1 min-w-0 flex flex-col gap-1.5 text-xs text-[#DCE4E8] leading-snug">
                  <div>
                    <span className="font-bold text-[#F5F2EB]">Files a–h:</span>{' '}
                    left to right from White’s view.
                  </div>
                  <div>
                    <span className="font-bold text-[#F5F2EB]">Ranks 1–8:</span>{' '}
                    bottom to top from White’s view.
                  </div>
                  <div className="rounded-lg bg-[#161E23] border border-[#34444D] px-2 py-1.5 text-[11px] font-mono-num text-[#F6D58B]">
                    file + rank → <strong className="text-white">e4</strong>
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Move & Special Symbols */}
            <section className="rounded-xl bg-[#253037] border border-[#3A4A53] p-3 flex flex-col gap-2">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#72DCD0]">
                Move Symbols &amp; Special Moves
              </h3>
              <div className="flex flex-col gap-1.5">
                {NOTATION_MOVE_SYMBOLS.map((row) => (
                  <div
                    key={row.symbol}
                    className="rounded-lg bg-[#192126] border border-[#314048] px-2.5 py-2 flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded bg-[#2B373F] border border-[#445660] font-mono-num text-[11px] font-bold text-[#F6D58B] whitespace-nowrap">
                          {row.symbol}
                        </span>
                        <span className="text-xs font-bold text-[#F5F2EB]">
                          {row.meaning}
                        </span>
                      </div>
                      {row.note && (
                        <div className="text-[10.5px] text-[#9FB0B8] mt-1 leading-snug">
                          {row.note}
                        </div>
                      )}
                    </div>
                    <span className="shrink-0 font-mono-num text-[10.5px] text-[#8CE6D8] bg-[#142322] border border-[#2D504B] px-1.5 py-0.5 rounded whitespace-nowrap">
                      {row.example}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. Three Decoded Readable Examples */}
            <section className="rounded-xl bg-[#253037] border border-[#3A4A53] p-3 flex flex-col gap-2.5">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#72DCD0]">
                How to Read a Move (3 Examples)
              </h3>
              {NOTATION_EXAMPLES.map((ex) => (
                <div
                  key={ex.notation}
                  className="rounded-lg bg-[#182026] border border-[#32424B] p-2.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-[#2E7D73]/25 border border-[#4AB3A6]/50 font-mono-num text-xs font-bold text-[#F7F4EE]">
                      {ex.notation}
                    </span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#E6B85C]">
                      {ex.label}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    {ex.tokens.map((tok, i) => (
                      <div
                        key={`${ex.notation}-${i}`}
                        className="flex items-baseline gap-2 text-[11px] leading-snug">
                        <span className="min-w-[26px] font-mono-num font-bold text-[#F6D58B] shrink-0">
                          {tok.token}
                        </span>
                        <span className="text-[#DCE4E8]">{tok.meaning}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}
      </aside>
    </div>
  );
}
