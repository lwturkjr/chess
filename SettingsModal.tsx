import {
  HelpCircle,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {StyleTriggerIcon} from './AppearanceModal';
import {progressToSaveData, SavedProgress} from './chapterProgression';
import {getPieceSetMeta, PieceSetId} from './chessPieceSets';
import {BACKDROP_THEMES, BackdropId, BOARD_PALETTES, BoardPaletteId} from './constants';
import {
  BLOCKED_STORAGE_NOTICE_TEXT,
  computeSaveSummaryStats,
  copySaveCodeToClipboard,
  downloadSaveFile,
  encodeSaveCode,
  importSaveData,
  resetAllProgress,
  SquareOneSaveData,
  StorageMode,
  validateAndParseSave,
} from './saveManager';
import {gameAudio, MenuOverlay} from './utils/helper';

function DownloadMiniSvg({size = 14}: {size?: number}) {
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
      aria-hidden="true"
      className="shrink-0">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function UploadMiniSvg({size = 14}: {size?: number}) {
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
      aria-hidden="true"
      className="shrink-0">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function CopyMiniSvg({size = 14}: {size?: number}) {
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
      aria-hidden="true"
      className="shrink-0">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckMiniSvg({size = 14}: {size?: number}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function AlertMiniSvg({size = 14, className = ''}: {size?: number; className?: string}) {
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
      aria-hidden="true"
      className={`shrink-0 ${className}`}>
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

function LockMiniSvg({size = 14, unlocked = false, className = ''}: {size?: number; unlocked?: boolean; className?: string}) {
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
      aria-hidden="true"
      className={`shrink-0 ${className}`}>
      <rect x="4" y="11" width="16" height="10" rx="2.5" />
      {unlocked ? (
        <path d="M8 11V7a4 4 0 0 1 7.4-2.1" />
      ) : (
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      )}
    </svg>
  );
}

function SpeechBubbleMiniSvg({size = 14, muted = false, className = ''}: {size?: number; muted?: boolean; className?: string}) {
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
      aria-hidden="true"
      className={`shrink-0 ${className}`}>
      <path d="M21 12a8 8 0 0 1-8 8H7l-4 2 1.2-3.6A8 8 0 1 1 21 12Z" />
      {muted ? (
        <line x1="4" y1="4" x2="20" y2="20" />
      ) : (
        <>
          <circle cx="9" cy="12" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="15" cy="12" r="0.8" fill="currentColor" stroke="none" />
        </>
      )}
    </svg>
  );
}

export interface SettingsModalProps {
  progress: SavedProgress;
  pieceSet: PieceSetId;
  boardPalette: BoardPaletteId;
  backdropId: BackdropId;
  sfxMuted: boolean;
  musicMuted: boolean;
  botQuipsEnabled?: boolean;
  storageAvailable: boolean;
  storageMode: StorageMode;
  unlockAll?: boolean;
  onToggleUnlockAll?: () => void;
  onOpenHowToPlay?: () => void;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
  onToggleBotQuips?: () => void;
  onOpenStyleSelector: () => void;
  onHydrateSave: (
    data: SquareOneSaveData,
    reason: 'import' | 'reset',
  ) => void;
  onStorageStatusChange?: () => void;
  onClose: () => void;
}

type StatusTone = 'success' | 'error' | 'info';

export default function SettingsModal({
  progress,
  pieceSet,
  boardPalette,
  backdropId,
  sfxMuted,
  musicMuted,
  botQuipsEnabled = true,
  storageAvailable,
  storageMode,
  unlockAll = false,
  onToggleUnlockAll,
  onOpenHowToPlay,
  onToggleSfx,
  onToggleMusic,
  onToggleBotQuips,
  onOpenStyleSelector,
  onHydrateSave,
  onStorageStatusChange,
  onClose,
}: SettingsModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const exportTimerRef = useRef<number | null>(null);

  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>(
    'idle',
  );
  const [exportSaved, setExportSaved] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteInput, setPasteInput] = useState('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    tone: StatusTone;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (exportTimerRef.current !== null) {
        window.clearTimeout(exportTimerRef.current);
      }
    };
  }, []);

  const currentSaveData = useMemo(() => {
    const merged: SavedProgress = {
      ...progress,
      sfxMuted,
      musicMuted,
      audioMuted: sfxMuted && musicMuted,
      soundEnabled: !(sfxMuted && musicMuted),
      botQuipsEnabled,
    };
    return progressToSaveData(merged);
  }, [progress, sfxMuted, musicMuted, botQuipsEnabled]);

  const stats = useMemo(
    () => computeSaveSummaryStats(currentSaveData),
    [currentSaveData],
  );

  const pieceMeta = getPieceSetMeta(pieceSet);
  const paletteMeta = BOARD_PALETTES[boardPalette];
  const backdropMeta = BACKDROP_THEMES[backdropId];

  const handleExportDownload = () => {
    const ok = downloadSaveFile(currentSaveData);
    onStorageStatusChange?.();
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
    }
    if (ok) {
      gameAudio.playConfirmSelect();
      setExportSaved(true);
      setStatusMessage({
        text: 'Downloaded square-one-save.json backup.',
        tone: 'success',
      });
      exportTimerRef.current = window.setTimeout(() => {
        setExportSaved(false);
        exportTimerRef.current = null;
      }, 2200);
    } else {
      gameAudio.playErrorBuzz();
      setStatusMessage({
        text: 'File download unavailable — try Copy Save Code instead.',
        tone: 'error',
      });
    }
  };

  const handleCopyCode = async () => {
    try {
      const code = encodeSaveCode(currentSaveData);
      const ok = await copySaveCodeToClipboard(code);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (ok) {
        gameAudio.playConfirmSelect();
        setCopyState('copied');
        setStatusMessage({
          text: 'Save code copied to clipboard!',
          tone: 'success',
        });
      } else {
        gameAudio.playErrorBuzz();
        setCopyState('error');
        setStatusMessage({
          text: 'Could not access clipboard — use Export Save (.json) instead.',
          tone: 'error',
        });
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopyState('idle');
        copyTimerRef.current = null;
      }, 2200);
    } catch {
      gameAudio.playErrorBuzz();
      setStatusMessage({
        text: 'Unable to encode save code in this browser.',
        tone: 'error',
      });
    }
  };

  const applyImportString = (rawText: string) => {
    const result = validateAndParseSave(rawText);
    if (!result.ok) {
      gameAudio.playErrorBuzz();
      setStatusMessage({text: result.error, tone: 'error'});
      return;
    }
    const persisted = importSaveData(result.data);
    onStorageStatusChange?.();
    setShowResetConfirm(false);
    setPasteInput('');
    setShowPasteBox(false);
    gameAudio.playConfirmSelect();
    setStatusMessage({
      text: 'Save imported — progress updated!',
      tone: 'success',
    });
    onHydrateSave(persisted, 'import');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Clear value so picking the exact same file again still triggers onChange.
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      gameAudio.playErrorBuzz();
      setStatusMessage({
        text: 'Save file is too large — your current progress was kept.',
        tone: 'error',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      applyImportString(content);
    };
    reader.onerror = () => {
      gameAudio.playErrorBuzz();
      setStatusMessage({
        text: 'Could not read that file — your current progress was kept.',
        tone: 'error',
      });
    };
    reader.readAsText(file);
  };

  const handleConfirmReset = () => {
    const fresh = resetAllProgress({preserveAudioSettings: true});
    onStorageStatusChange?.();
    setShowResetConfirm(false);
    setShowPasteBox(false);
    setPasteInput('');
    gameAudio.playConfirmSelect();
    setStatusMessage({
      text: 'Progress reset to fresh defaults.',
      tone: 'info',
    });
    onHydrateSave(fresh, 'reset');
  };

  return (
    <MenuOverlay
      tone="neutral"
      zIndex={58}
      backdropClassName="bg-black/80 backdrop-blur-sm">
      <div
        className="w-full max-w-md max-h-[min(90dvh,calc(100dvh-16px))] overflow-y-auto touch-auto flex flex-col bg-[#212A30] border border-[#C9C4B6]/35 rounded-2xl p-4 sm:p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-2 shadow-2xl"
        style={{
          paddingBottom: 'calc(14px + env(safe-area-inset-bottom, 0px))',
        }}>
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#2E7D73]/25 border border-[#4AB3A6]/50 text-[#72DCD0] flex items-center justify-center shrink-0">
              <Settings size={18} />
            </div>
            <div className="min-w-0">
              <h2 className="font-editorial text-xl sm:text-2xl [@media(max-height:450px)]:text-lg font-bold text-[#F5F2EB] leading-tight">
                Settings
              </h2>
              <p className="text-[11px] text-[#9FB0B8] [@media(max-height:450px)]:hidden truncate">
                Audio, appearance &amp; account-free backups
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              onClose();
            }}
            aria-label="Close Settings"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#2B363E] hover:bg-[#35434D] border border-white/15 flex items-center justify-center text-[#F5F2EB] shrink-0 transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Persistent Blocked-Storage Warning inside Settings */}
        {!storageAvailable && (
          <div
            role="alert"
            className="w-full rounded-xl bg-[#2F261A] border border-[#E6B85C]/55 px-3 py-2.5 text-xs text-[#FBE6B8] flex items-start gap-2 leading-snug">
            <AlertMiniSvg size={15} className="text-[#E6B85C] mt-0.5" />
            <span className="min-w-0">{BLOCKED_STORAGE_NOTICE_TEXT}</span>
          </div>
        )}

        {/* Audio Preferences */}
        <section className="flex flex-col gap-1.5">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8C6CC]">
            Audio
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onToggleSfx}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                !sfxMuted
                  ? 'bg-[#1E3330] border-[#4AB3A6]/55 text-[#E5F9F5]'
                  : 'bg-[#1A2227] border-white/12 text-[#B8C6CC]'
              }`}>
              {sfxMuted ? (
                <VolumeX size={15} className="text-[#D46552] shrink-0" />
              ) : (
                <Volume2 size={15} className="text-[#4AB3A6] shrink-0" />
              )}
              <span className="whitespace-nowrap">
                SFX: {sfxMuted ? 'Off' : 'On'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleMusic}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                !musicMuted
                  ? 'bg-[#1E3330] border-[#4AB3A6]/55 text-[#E5F9F5]'
                  : 'bg-[#1A2227] border-white/12 text-[#B8C6CC]'
              }`}>
              {musicMuted ? (
                <VolumeX size={15} className="text-[#D46552] shrink-0" />
              ) : (
                <Volume2 size={15} className="text-[#4AB3A6] shrink-0" />
              )}
              <span className="whitespace-nowrap">
                Music: {musicMuted ? 'Off' : 'On'}
              </span>
            </button>
          </div>

          {onToggleBotQuips && (
            <button
              type="button"
              role="switch"
              aria-checked={botQuipsEnabled}
              onClick={() => {
                gameAudio.playCrispClick();
                onToggleBotQuips();
              }}
              data-testid="settings-bot-quips-toggle"
              className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-colors ${
                botQuipsEnabled
                  ? 'bg-[#1E3330] border-[#4AB3A6]/55 text-[#E5F9F5]'
                  : 'bg-[#1A2227] border-white/12 text-[#B8C6CC]'
              }`}>
              <span className="flex items-center gap-2 min-w-0">
                <SpeechBubbleMiniSvg
                  size={15}
                  muted={!botQuipsEnabled}
                  className={botQuipsEnabled ? 'text-[#4AB3A6]' : 'text-[#D46552]'}
                />
                <span className="truncate">Bot Quips</span>
              </span>
              <span
                className={`shrink-0 px-2 py-0.5 rounded-full border text-[10px] font-mono-num font-bold whitespace-nowrap ${
                  botQuipsEnabled
                    ? 'bg-[#2E7D73]/30 border-[#4AB3A6]/55 text-[#A8F3E6]'
                    : 'bg-[#263038] border-white/15 text-[#9FB0B8]'
                }`}>
                {botQuipsEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
          )}
        </section>

        {/* Quick Style / Theme Link */}
        <section className="flex flex-col gap-1.5">
          <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8C6CC]">
            Theme &amp; Pieces
          </h3>
          <button
            type="button"
            onClick={() => {
              gameAudio.playCrispClick();
              onOpenStyleSelector();
            }}
            className="w-full min-h-[46px] px-3 py-2 rounded-xl bg-[#1A2227] hover:bg-[#253038] border border-white/15 flex items-center justify-between gap-2 text-left transition-colors">
            <div className="flex items-center gap-2.5 min-w-0">
              <StyleTriggerIcon boardPalette={boardPalette} size={18} />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#F5F2EB] truncate">
                  {pieceMeta.name} · {paletteMeta.name}
                </div>
                <div className="text-[10.5px] text-[#98A8B0] truncate">
                  {backdropMeta.name} backdrop
                </div>
              </div>
            </div>
            <span className="shrink-0 px-2 py-1 rounded-lg bg-[#2B363E] border border-white/12 text-[11px] font-bold text-[#72DCD0] whitespace-nowrap">
              Change
            </span>
          </button>
        </section>

        {/* Progression Options & Help (moved out of main header to keep title bar calm) */}
        {(onToggleUnlockAll || onOpenHowToPlay) && (
          <section className="flex flex-col gap-1.5">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8C6CC]">
              Study &amp; Progression
            </h3>
            <div className="flex flex-col gap-2">
              {onToggleUnlockAll && (
                <button
                  type="button"
                  role="switch"
                  aria-checked={unlockAll}
                  aria-label={
                    unlockAll
                      ? 'Unlock All Chapters is ON. Tap to restore chapter lock progression.'
                      : 'Unlock All Chapters is OFF. Tap to unlock all chapters and bonus modes.'
                  }
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onToggleUnlockAll();
                  }}
                  className={`w-full min-h-[46px] px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-left transition-colors ${
                    unlockAll
                      ? 'bg-[#2E271A] border-[#E6B85C]/65 text-[#F9DF9F]'
                      : 'bg-[#1A2227] hover:bg-[#253038] border-white/15 text-[#DCE5E9]'
                  }`}>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <LockMiniSvg
                      size={15}
                      unlocked={unlockAll}
                      className={unlockAll ? 'text-[#E6B85C]' : 'text-[#94A4AB]'}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold leading-tight truncate">
                        Unlock All Stages
                      </div>
                      <div className="text-[10.5px] text-[#98A8B0] leading-tight truncate">
                        Preview any chapter or bot (keeps real stars)
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full border text-[10px] font-mono-num font-bold whitespace-nowrap ${
                      unlockAll
                        ? 'bg-[#E6B85C]/22 border-[#E6B85C]/65 text-[#FCE3A6]'
                        : 'bg-[#263038] border-white/15 text-[#9FB0B8]'
                    }`}>
                    {unlockAll ? 'ON' : 'OFF'}
                  </span>
                </button>
              )}

              {onOpenHowToPlay && (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    onOpenHowToPlay();
                  }}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#1A2227] hover:bg-[#253038] border border-white/15 text-xs font-semibold text-[#F5F2EB] flex items-center justify-between gap-2 transition-colors">
                  <span className="flex items-center gap-2">
                    <HelpCircle size={15} className="text-[#4AB3A6] shrink-0" />
                    <span>How to Play</span>
                  </span>
                  <span className="text-[10.5px] font-semibold text-[#9FB0B8]">
                    Open →
                  </span>
                </button>
              )}
            </div>
          </section>
        )}

        {/* Progress & Save Data Section */}
        <section className="rounded-xl bg-[#171F24] border border-white/12 p-3 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D7E0E3]">
              Progress &amp; Save Data
            </h3>
            <span
              data-testid="storage-mode-badge"
              className={`px-2 py-0.5 rounded-full border text-[10px] font-mono-num font-bold whitespace-nowrap ${
                storageMode === 'localStorage'
                  ? 'bg-[#1B3330] border-[#4AB3A6]/55 text-[#9FF0E2]'
                  : 'bg-[#332919] border-[#E6B85C]/55 text-[#F8DA90]'
              }`}>
              {storageMode === 'localStorage'
                ? 'Save Active · Local'
                : 'Temporary Memory'}
            </span>
          </div>

          {/* Live Compact Summary Pill */}
          <div className="w-full rounded-lg bg-[#12181C] border border-white/10 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] font-mono-num">
            <span className="text-[#E6B85C] font-bold whitespace-nowrap">
              {stats.totalStars}★
            </span>
            <span className="text-[#6E7F88]">·</span>
            <span className="text-[#DCE5E9] whitespace-nowrap">
              {stats.completedLevels} levels
            </span>
            <span className="text-[#6E7F88]">·</span>
            <span className="text-[#9FDAD1] whitespace-nowrap">
              {stats.totalBotGames} bot{' '}
              {stats.totalBotGames === 1 ? 'game' : 'games'}
            </span>
          </div>

          {/* Export Save Row */}
          <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleExportDownload}
              data-testid="export-save-btn"
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                exportSaved
                  ? 'bg-[#1D3E37] border-[#4AB3A6]/70 text-[#B4F7EA]'
                  : 'bg-[#2E7D73] hover:bg-[#389488] border-[#96DCD2]/40 text-white'
              }`}>
              {exportSaved ? (
                <>
                  <CheckMiniSvg size={14} />
                  <span>Exported!</span>
                </>
              ) : (
                <>
                  <DownloadMiniSvg size={14} />
                  <span>Export Save</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyCode}
              data-testid="copy-save-code-btn"
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                copyState === 'copied'
                  ? 'bg-[#1D3E37] border-[#4AB3A6]/70 text-[#B4F7EA]'
                  : copyState === 'error'
                    ? 'bg-[#3A2220] border-[#E57F6C]/65 text-[#FFD7D1]'
                    : 'bg-[#2B363E] hover:bg-[#35434D] border-white/15 text-[#F5F2EB]'
              }`}>
              {copyState === 'copied' ? (
                <>
                  <CheckMiniSvg size={14} />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <CopyMiniSvg size={14} />
                  <span>Copy Save Code</span>
                </>
              )}
            </button>
          </div>

          {/* Import Save Row */}
          <div className="grid grid-cols-1 min-[340px]:grid-cols-2 gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Import save JSON file"
            />
            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                fileInputRef.current?.click();
              }}
              data-testid="import-json-btn"
              className="min-h-[44px] px-3 py-2 rounded-xl bg-[#243440] hover:bg-[#2E4252] border border-[#6E9CE8]/40 text-xs font-bold text-[#DCEAFE] flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors">
              <UploadMiniSvg size={14} />
              <span>Import .json</span>
            </button>

            <button
              type="button"
              onClick={() => {
                gameAudio.playCrispClick();
                setShowPasteBox((prev) => !prev);
                setShowResetConfirm(false);
              }}
              aria-expanded={showPasteBox}
              data-testid="toggle-paste-code-btn"
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                showPasteBox
                  ? 'bg-[#2B3C48] border-[#6E9CE8]/65 text-white'
                  : 'bg-[#2B363E] hover:bg-[#35434D] border-white/15 text-[#F5F2EB]'
              }`}>
              <span>{showPasteBox ? 'Hide Code Box' : 'Paste Save Code'}</span>
            </button>
          </div>

          {/* Collapsible Paste Save Code Textarea */}
          {showPasteBox && (
            <div className="rounded-xl bg-[#12181D] border border-white/12 p-2.5 flex flex-col gap-2">
              <label
                htmlFor="sq1-paste-save-input"
                className="text-[10.5px] font-semibold text-[#B4C4CC]">
                Paste a <span className="font-mono-num text-[#E6B85C]">SQ1:</span>{' '}
                code or raw <span className="font-mono-num">.json</span> save:
              </label>
              <textarea
                id="sq1-paste-save-input"
                rows={3}
                value={pasteInput}
                onChange={(e) => setPasteInput(e.target.value)}
                placeholder="SQ1:... or { &quot;schemaVersion&quot;: 1, ... }"
                className="w-full rounded-lg bg-[#0C1115] border border-[#34444E] focus:border-[#4AB3A6] focus:outline-none p-2 font-mono-num text-[11px] text-[#E6EEF2] placeholder:text-[#697B85] resize-y touch-auto"
              />
              <button
                type="button"
                onClick={() => applyImportString(pasteInput)}
                data-testid="load-pasted-code-btn"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#2E7D73] hover:bg-[#389488] border border-[#96DCD2]/40 text-xs font-bold text-white transition-colors">
                Load Code
              </button>
            </div>
          )}

          {/* Inline Import / Export / Reset Status Feedback */}
          {statusMessage && (
            <div
              role="status"
              aria-live="polite"
              data-testid="save-status-message"
              className={`rounded-xl px-3 py-2 border text-xs leading-snug ${
                statusMessage.tone === 'success'
                  ? 'bg-[#19332F] border-[#4AB3A6]/55 text-[#CCF7EF]'
                  : statusMessage.tone === 'error'
                    ? 'bg-[#36201E] border-[#E57F6C]/60 text-[#FFDCD5]'
                    : 'bg-[#222E36] border-[#6E9CE8]/45 text-[#DCE9F5]'
              }`}>
              {statusMessage.text}
            </div>
          )}

          {/* Guarded Reset Progress */}
          <div className="pt-1 border-t border-white/10 flex flex-col gap-2">
            {!showResetConfirm ? (
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setShowResetConfirm(true);
                  setShowPasteBox(false);
                }}
                data-testid="reset-progress-btn"
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#2C2020] hover:bg-[#3A2928] border border-[#E57F6C]/35 text-xs font-bold text-[#F5B7AD] transition-colors">
                Reset Progress
              </button>
            ) : (
              <div className="rounded-xl bg-[#2F1E1D] border border-[#E57F6C]/60 p-2.5 flex flex-col gap-2">
                <p className="text-xs font-semibold text-[#FFE0DA] leading-snug">
                  Wipe all stars, bot records, and unlocks?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setShowResetConfirm(false);
                    }}
                    className="min-h-[44px] px-3 rounded-xl bg-[#3A434B] hover:bg-[#46515B] text-xs font-bold text-[#F5F2EB] border border-white/15">
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    data-testid="confirm-reset-progress-btn"
                    className="min-h-[44px] px-3 rounded-xl bg-[#D46552] hover:bg-[#E17360] text-xs font-bold text-white border border-white/15">
                    Confirm Reset
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Footer Done CTA */}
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
