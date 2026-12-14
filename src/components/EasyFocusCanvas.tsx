import {
  ArrowLeft,
  Bold,
  CheckSquare,
  Eye,
  Heading2,
  ImagePlus,
  Italic,
  Lightbulb,
  Lock,
  MoreHorizontal,
  PenLine,
  Quote,
  RotateCcw,
  SlidersHorizontal,
  StickyNote,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { renderSafeMarkdownHtml, splitContentSegments } from '../lib/markdown';
import type { PasteSourceHint } from '../lib/smartPaste';
import {
  EASY_SPARK_CARDS,
  type DailyPromptItem,
  type EasySparkCard,
} from '../lib/writingPrompts';
import type { SiteLanguage } from '../types/note';
import { LockedBlockCard } from './LockedBlockCard';

interface EasyFocusCanvasProps {
  en: boolean;
  language: SiteLanguage;
  title: string;
  contentMd: string;
  wordCount: number;
  saving: boolean;
  uploadingImage: boolean;
  canUndo: boolean;
  isSecretPrivate: boolean;
  proModeActive: boolean;
  todayPrompt: DailyPromptItem;
  showSparkCards: boolean;
  mobilePane: 'write' | 'preview';
  feedback: { type: 'info' | 'error'; text: string } | null;
  undoSnapshotAvailable: boolean;
  pasteHint: { source: Exclude<PasteSourceHint, 'plain'>; rawClip: string } | null;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onChangeTitle: (val: string) => void;
  onChangeContent: (
    nextValue: string,
    selStart: number,
    selEnd: number,
    options?: { discrete?: boolean; insertedNewline?: boolean }
  ) => void;
  onUndo: () => void;
  onRedo: () => void;
  onWrapSelection: (before: string, after: string, fallbackText: string) => void;
  onInsertAtCursor: (snippet: string) => void;
  onImageFiles: (files: FileList | File[]) => void;
  onTextareaPaste: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void;
  onConvertLastPaste: () => void;
  onOpenFormatModal: (prefillClip?: string) => void;
  onDismissPasteHint: () => void;
  onOpenLockModal: () => void;
  onUndoFormat: () => void;
  onDismissFeedback: () => void;
  onSelectMobilePane: (pane: 'write' | 'preview') => void;
  onApplySparkCard: (card: EasySparkCard, mode: 'replace' | 'insert') => void;
  onToggleSparkCards: (show: boolean) => void;
  onRequestExit: () => void;
  onOpenPublishDrawer: () => void;
  onSwitchToProMode: () => void;
}

const CARD_TONE_STYLES: Record<EasySparkCard['tone'], string> = {
  sky: 'border-sky-200 dark:border-sky-800/80 bg-sky-50/85 dark:bg-sky-950/35 hover:border-sky-400 dark:hover:border-sky-600 text-sky-950 dark:text-sky-100',
  violet:
    'border-violet-200 dark:border-violet-800/80 bg-violet-50/85 dark:bg-violet-950/35 hover:border-violet-400 dark:hover:border-violet-600 text-violet-950 dark:text-violet-100',
  amber:
    'border-amber-200 dark:border-amber-800/80 bg-amber-50/90 dark:bg-amber-950/35 hover:border-amber-400 dark:hover:border-amber-600 text-amber-950 dark:text-amber-100',
  emerald:
    'border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/85 dark:bg-emerald-950/35 hover:border-emerald-400 dark:hover:border-emerald-600 text-emerald-950 dark:text-emerald-100',
};

export function EasyFocusCanvas({
  en,
  language,
  title,
  contentMd,
  wordCount,
  saving,
  uploadingImage,
  canUndo,
  isSecretPrivate,
  proModeActive,
  todayPrompt,
  showSparkCards,
  mobilePane,
  feedback,
  undoSnapshotAvailable,
  pasteHint,
  textareaRef,
  fileInputRef,
  onChangeTitle,
  onChangeContent,
  onUndo,
  onRedo,
  onWrapSelection,
  onInsertAtCursor,
  onImageFiles,
  onTextareaPaste,
  onConvertLastPaste,
  onOpenFormatModal,
  onDismissPasteHint,
  onOpenLockModal,
  onUndoFormat,
  onDismissFeedback,
  onSelectMobilePane,
  onApplySparkCard,
  onToggleSparkCards,
  onRequestExit,
  onOpenPublishDrawer,
  onSwitchToProMode,
}: EasyFocusCanvasProps) {
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [ideaModalOpen, setIdeaModalOpen] = useState(false);
  const [pendingReplaceCard, setPendingReplaceCard] = useState<EasySparkCard | null>(null);
  const [sparkPulseId, setSparkPulseId] = useState<string | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!moreMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [moreMenuOpen]);

  useEffect(() => {
    if (!ideaModalOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIdeaModalOpen(false);
        setPendingReplaceCard(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [ideaModalOpen]);

  const previewSegments = splitContentSegments(contentMd);
  const isBodyEmpty = !contentMd.trim();
  const showingSparks = showSparkCards && isBodyEmpty;

  const triggerGentleSparkFeedback = (cardId: string) => {
    setSparkPulseId(cardId);
    window.setTimeout(() => setSparkPulseId(null), 180);
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(12);
      }
    } catch {
      // ignore unsupported vibrate errors
    }
  };

  const handleSparkCardSelect = (card: EasySparkCard, mode: 'replace' | 'insert') => {
    triggerGentleSparkFeedback(card.id);
    onApplySparkCard(card, mode);
    setIdeaModalOpen(false);
    setPendingReplaceCard(null);
  };

  const handleIdeaButtonClick = () => {
    if (isBodyEmpty) {
      onSelectMobilePane('write');
      onToggleSparkCards(true);
      return;
    }
    setPendingReplaceCard(null);
    setIdeaModalOpen(true);
  };

  const handleFreeWriteClick = () => {
    onToggleSparkCards(false);
    onSelectMobilePane('write');
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  return (
    <div className="min-h-[100dvh] flex flex-col ml-canvas text-slate-900 dark:text-slate-100">
      {/* Sticky Top Focus Bar (52px) */}
      <header className="sticky top-0 z-30 h-[52px] border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md px-3 sm:px-5 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={onRequestExit}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[40px] rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Dashboard</span>
        </button>

        <div className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
          {wordCount.toLocaleString()} {en ? 'words' : 'kata'}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleIdeaButtonClick}
            aria-label={en ? 'Ideas' : 'Ide'}
            title={en ? 'Ideas' : 'Ide'}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors shrink-0"
          >
            <Lightbulb className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={onOpenPublishDrawer}
            className="min-h-[40px] px-4 py-2 text-xs font-display font-bold rounded-xl ml-cta-btn hover:opacity-95 disabled:opacity-60 transition-opacity whitespace-nowrap shrink-0"
          >
            {en ? 'Finish & Save' : 'Selesai & Simpan'}
          </button>
        </div>
      </header>

      {/* Mobile Sticky Write | Preview Toggle (44px, combined sticky = 96px <= 15% mobile height) */}
      <div className="md:hidden sticky top-[52px] z-20 h-11 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md px-3 flex items-center shrink-0">
        <div className="w-full grid grid-cols-2 gap-1 p-0.5 rounded-xl bg-slate-100 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => onSelectMobilePane('write')}
            aria-pressed={mobilePane === 'write'}
            className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 text-xs font-display font-bold rounded-lg transition-all whitespace-nowrap ${
              mobilePane === 'write'
                ? 'ml-accent-bg shadow-xs border-b-2 border-black/20 dark:border-white/40'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <PenLine className="w-3.5 h-3.5" />
            <span>{en ? 'Write' : 'Tulis'}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectMobilePane('preview')}
            aria-pressed={mobilePane === 'preview'}
            className={`min-h-[36px] inline-flex items-center justify-center gap-1.5 text-xs font-display font-bold rounded-lg transition-all whitespace-nowrap ${
              mobilePane === 'preview'
                ? 'ml-accent-bg shadow-xs border-b-2 border-black/20 dark:border-white/40'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{en ? 'Preview' : 'Pratinjau'}</span>
          </button>
        </div>
      </div>

      {/* Editorial Title + 1-Row Core Story Toolbar (6 controls max) */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] px-4 sm:px-6 lg:px-8 pt-4 pb-3 space-y-3 shrink-0">
        <div className="max-w-7xl mx-auto">
          <input
            type="text"
            value={title}
            onChange={(e) => onChangeTitle(e.target.value)}
            placeholder={en ? 'Give it a catchy title…' : 'Kasih judul yang menarik…'}
            aria-label={en ? 'Story Title' : 'Judul Tulisan'}
            className="w-full bg-transparent text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:outline-none text-balance"
          />

          <div className="mt-3 relative flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
              {/* Baris/Kelompok 1: Urungkan & Gaya Teks */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onUndo}
                  disabled={!canUndo}
                  aria-label={en ? 'Undo' : 'Urungkan'}
                  title={en ? 'Undo (Ctrl+Z)' : 'Urungkan (Ctrl+Z)'}
                  className="min-h-[40px] px-2.5 inline-flex items-center gap-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0"
                >
                  <Undo2 className="w-4 h-4 shrink-0" />
                  <span>{en ? 'Undo' : 'Urungkan'}</span>
                </button>

                <span className="h-5 w-px bg-slate-200 dark:bg-slate-800 mx-0.5 shrink-0" aria-hidden="true" />

                <button
                  type="button"
                  onClick={() => onWrapSelection('**', '**', en ? 'bold text' : 'teks tebal')}
                  aria-label={en ? 'Bold' : 'Tebal'}
                  title={en ? 'Bold' : 'Tebal'}
                  className="min-h-[40px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Bold className="w-4 h-4 shrink-0" />
                  <span>{en ? 'Bold' : 'Tebal'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onWrapSelection('*', '*', en ? 'italic text' : 'teks miring')}
                  aria-label={en ? 'Italic' : 'Miring'}
                  title={en ? 'Italic' : 'Miring'}
                  className="min-h-[40px] px-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Italic className="w-4 h-4 shrink-0" />
                  <span>{en ? 'Italic' : 'Miring'}</span>
                </button>
              </div>

              <span className="hidden sm:inline-block h-5 w-px bg-slate-200 dark:bg-slate-800 mx-0.5 shrink-0" aria-hidden="true" />

              {/* Baris/Kelompok 2: Media, Kutipan & Menu Lainnya */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  aria-label={en ? 'Add Photo' : 'Foto'}
                  title={en ? 'Add Photo' : 'Tambah Foto'}
                  className="min-h-[40px] px-2.5 inline-flex items-center gap-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                >
                  <ImagePlus className="w-4 h-4 shrink-0" />
                  <span>
                    {uploadingImage ? (en ? 'Uploading…' : 'Mengunggah…') : en ? 'Photo' : 'Foto'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onInsertAtCursor(
                      en ? '\n> Write a cool quote here\n' : '\n> Tulis kutipan seru di sini\n'
                    )
                  }
                  aria-label={en ? 'Quote' : 'Kutipan'}
                  title={en ? 'Quote' : 'Kutipan'}
                  className="min-h-[40px] px-2.5 inline-flex items-center gap-1.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Quote className="w-4 h-4 shrink-0" />
                  <span>{en ? 'Quote' : 'Kutipan'}</span>
                </button>

                {/* ⋯ Overflow Menu */}
                <div ref={moreMenuRef} className="sm:relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setMoreMenuOpen((prev) => !prev)}
                    aria-expanded={moreMenuOpen}
                    aria-label={en ? 'More tools' : 'Alat lainnya'}
                    title={en ? 'More tools' : 'Lainnya'}
                    className={`min-w-[40px] min-h-[40px] px-2.5 inline-flex items-center justify-center gap-1 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      moreMenuOpen
                        ? 'bg-slate-900 text-white dark:bg-slate-700'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>

                  {moreMenuOpen && (
                    <div
                      role="menu"
                      className="absolute left-0 top-full mt-1.5 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-1.5 z-40 space-y-0.5"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onWrapSelection('## ', '', en ? 'Subtitle' : 'Subjudul');
                        }}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                      >
                        <Heading2 className="w-4 h-4 text-slate-500 shrink-0" />
                        <span>{en ? 'Section Heading' : 'Subjudul'}</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onInsertAtCursor(en ? '\n- [ ] Fun task\n' : '\n- [ ] Daftar tugas seru\n');
                        }}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                      >
                        <CheckSquare className="w-4 h-4 text-slate-500 shrink-0" />
                        <span>Checklist</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onInsertAtCursor(
                            en
                              ? '\n> **Note:** Highlight something important here!\n'
                              : '\n> **Catatan:** Tulis hal penting di sini!\n'
                          );
                        }}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                      >
                        <StickyNote className="w-4 h-4 text-slate-500 shrink-0" />
                        <span>{en ? 'Note Box' : 'Kotak Catatan'}</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onOpenLockModal();
                        }}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl text-left text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 flex items-center gap-2.5"
                      >
                        <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="block">{en ? 'Secret Section' : 'Tulisan Rahasia'}</span>
                          <span className="block text-[10px] font-normal opacity-80">
                            {en ? 'Optional 4-digit PIN lock' : 'Kunci PIN 4 digit opsional'}
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          onOpenFormatModal();
                        }}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                      >
                        <Wand2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                        <span>{en ? 'Tidy Up Text' : 'Rapikan Tulisan'}</span>
                      </button>

                      {proModeActive && (
                        <>
                          <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMoreMenuOpen(false);
                              onSwitchToProMode();
                            }}
                            className="w-full min-h-[40px] px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                          >
                            <SlidersHorizontal className="w-4 h-4 shrink-0" />
                            <span>{en ? 'Switch to Pro Editor' : 'Beralih ke Mode Pro'}</span>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {isSecretPrivate && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 whitespace-nowrap shrink-0">
                <Lock className="w-3.5 h-3.5" />
                <span>{en ? 'Only you can read' : 'Hanya kamu yang bisa baca'}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Inline Feedback / Paste Hint Strips */}
      {(feedback || pasteHint) && (
        <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 px-4 sm:px-6 lg:px-8 py-2 space-y-2 shrink-0">
          {feedback && (
            <div
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`max-w-7xl mx-auto px-3.5 py-2 rounded-xl border text-xs font-medium flex flex-wrap items-center justify-between gap-2 ${
                feedback.type === 'error'
                  ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-300'
                  : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
              }`}
            >
              <span>{feedback.text}</span>
              <div className="flex items-center gap-2">
                {feedback.type === 'info' && undoSnapshotAvailable && (
                  <button
                    type="button"
                    onClick={onUndoFormat}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-400/60 dark:border-emerald-700 bg-white/80 dark:bg-slate-900/80 text-emerald-800 dark:text-emerald-200 font-semibold"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{en ? 'Undo' : 'Urungkan'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onDismissFeedback}
                  aria-label={en ? 'Close notice' : 'Tutup pesan'}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {pasteHint && (
            <div className="max-w-7xl mx-auto px-3.5 py-2 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-blue-900 dark:text-blue-200">
                {en
                  ? 'Pasted text can be tidied up into neat paragraphs automatically.'
                  : 'Teks yang baru ditempel bisa langsung dirapikan biar enak dibaca.'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onConvertLastPaste}
                  className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-500"
                >
                  {en ? 'Tidy Now' : 'Rapikan Langsung'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFormatModal(pasteHint.rawClip)}
                  className="px-2.5 py-1 rounded-lg border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-200 font-medium"
                >
                  {en ? 'Preview' : 'Lihat Hasil'}
                </button>
                <button
                  type="button"
                  onClick={onDismissPasteHint}
                  className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  {en ? 'Dismiss' : 'Abaikan'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 50/50 Split Writing & Instant Live Preview Canvas */}
      <div className="flex-1 max-w-7xl w-full mx-auto grid grid-cols-1 md:grid-cols-2 md:divide-x divide-slate-200 dark:divide-slate-800">
        {/* LEFT PANE: Writing Canvas / 60s Spark Cards */}
        <section
          aria-label={en ? 'Writing Area' : 'Area Menulis'}
          className={`${
            mobilePane === 'write' ? 'flex' : 'hidden md:flex'
          } flex-col bg-white dark:bg-[#0B1120]`}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.length) {
              onImageFiles(e.dataTransfer.files);
            }
          }}
        >
          {showingSparks ? (
            <div className="p-4 sm:p-6 lg:p-8 flex-1 flex flex-col justify-center space-y-5 max-w-xl mx-auto w-full">
              <div className="space-y-1">
                <p className="text-xs font-display font-bold ml-accent-text">
                  {en ? 'Start in 10 seconds' : 'Mulai dalam 10 detik'}
                </p>
                <h2 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-white text-balance">
                  {en
                    ? 'Pick one starter below to jump straight into writing'
                    : 'Pilih satu pemantik di bawah untuk langsung mulai cerita'}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {EASY_SPARK_CARDS.map((card) => {
                  const headline = en ? card.headlineEn : card.headlineId;
                  const subline = card.isDailyQuest
                    ? en
                      ? todayPrompt.titleEn
                      : todayPrompt.titleId
                    : en
                    ? card.sublineEn
                    : card.sublineId;
                  const privateLabel = card.isSecretPrivate
                    ? en
                      ? card.privateNoteLabelEn
                      : card.privateNoteLabelId
                    : null;
                  const isPulsing = sparkPulseId === card.id;

                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => handleSparkCardSelect(card, 'replace')}
                      className={`text-left p-4 rounded-2xl border transition-all duration-150 flex flex-col justify-between gap-3 min-h-[124px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ml-accent)] ${
                        CARD_TONE_STYLES[card.tone]
                      } ${isPulsing ? 'scale-[0.98] opacity-85' : 'hover:-translate-y-0.5'}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-2xl leading-none" aria-hidden="true">
                          {card.emoji}
                        </span>
                        {privateLabel && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold opacity-85">
                            <Lock className="w-3 h-3 shrink-0" />
                            <span>{privateLabel}</span>
                          </span>
                        )}
                      </div>

                      <div className="space-y-1">
                        <span className="block text-sm font-display font-bold leading-snug">
                          {headline}
                        </span>
                        <span className="block text-xs opacity-80 line-clamp-2 leading-relaxed">
                          {subline}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={handleFreeWriteClick}
                  className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white underline underline-offset-4 transition-colors"
                >
                  {en ? 'Or just start typing freely' : 'Atau langsung ketik bebas aja'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col">
              {isSecretPrivate && (
                <div className="sm:hidden px-4 pt-3 flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>{en ? 'Only you can read this' : 'Hanya kamu yang bisa baca'}</span>
                </div>
              )}
              <textarea
                ref={textareaRef}
                value={contentMd}
                onChange={(e) => {
                  const target = e.target;
                  const nativeEvt = e.nativeEvent as InputEvent | undefined;
                  const inputType = nativeEvt?.inputType || '';
                  const insertedNewline =
                    inputType === 'insertLineBreak' ||
                    inputType === 'insertParagraph' ||
                    (nativeEvt?.data ? nativeEvt.data.includes('\n') : false);
                  const discrete =
                    inputType === 'insertFromPaste' ||
                    inputType === 'insertFromDrop' ||
                    inputType === 'deleteByCut';
                  onChangeContent(
                    target.value,
                    target.selectionStart ?? target.value.length,
                    target.selectionEnd ?? target.value.length,
                    { discrete, insertedNewline }
                  );
                }}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && !e.altKey) {
                    const key = e.key.toLowerCase();
                    if (key === 'z' && !e.shiftKey) {
                      e.preventDefault();
                      onUndo();
                    } else if ((key === 'z' && e.shiftKey) || (key === 'y' && !e.shiftKey)) {
                      e.preventDefault();
                      onRedo();
                    }
                  }
                }}
                onPaste={onTextareaPaste}
                placeholder={en ? 'Continue your story here…' : 'Lanjutkan ceritamu di sini…'}
                className="w-full flex-1 min-h-[380px] md:min-h-[520px] p-4 sm:p-6 lg:p-8 text-[15px] sm:text-base leading-relaxed bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none resize-none"
              />
            </div>
          )}
        </section>

        {/* RIGHT PANE: Instant Live Preview */}
        <section
          aria-label={en ? 'Live Preview' : 'Pratinjau Langsung'}
          className={`${
            mobilePane === 'preview' ? 'flex' : 'hidden md:flex'
          } flex-col bg-slate-50/75 dark:bg-slate-900/45 p-5 sm:p-6 lg:p-8 overflow-y-auto`}
        >
          <div className="max-w-[68ch] w-full mx-auto space-y-4">
            <p className="text-[11px] font-display font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {en ? 'Live Preview' : 'Pratinjau Langsung'}
            </p>

            <h2
              className={`text-2xl sm:text-3xl font-display font-bold text-balance ${
                title.trim()
                  ? 'text-slate-900 dark:text-white'
                  : 'text-slate-300 dark:text-slate-600'
              }`}
            >
              {title.trim() || (en ? 'Your story title…' : 'Judul ceritamu…')}
            </h2>

            {isBodyEmpty ? (
              <p className="text-sm text-slate-400 dark:text-slate-500 leading-relaxed pt-2">
                {en
                  ? 'Your story preview appears live right here as soon as you type.'
                  : 'Hasil tulisanmu langsung muncul rapi di sini saat kamu mengetik.'}
              </p>
            ) : (
              <div className="space-y-3 pt-1">
                {previewSegments.map((seg, idx) =>
                  seg.type === 'locked' && seg.lockedBlock ? (
                    <LockedBlockCard
                      key={`${seg.lockedBlock.id}-${idx}`}
                      block={seg.lockedBlock}
                      language={language}
                    />
                  ) : (
                    <div
                      key={`easy-prev-${idx}`}
                      className="devlog-prose"
                      dangerouslySetInnerHTML={{ __html: renderSafeMarkdownHtml(seg.content) }}
                    />
                  )
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) onImageFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Safe Idea Chooser Modal When Text Already Exists */}
      {ideaModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={en ? 'Story Ideas' : 'Butuh Ide Tambahan?'}
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/55 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIdeaModalOpen(false);
              setPendingReplaceCard(null);
            }
          }}
        >
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[85dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  {pendingReplaceCard
                    ? en
                      ? 'Replace your current text?'
                      : 'Ganti tulisan yang sekarang?'
                    : en
                    ? 'Need Another Idea?'
                    : 'Butuh Ide Tambahan?'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {pendingReplaceCard
                    ? en
                      ? 'Your current paragraphs will be replaced with this new starter. Are you sure?'
                      : 'Teks yang sudah kamu ketik bakal diganti dengan ide baru ini. Yakin?'
                    : en
                    ? 'Insert into your current cursor position or replace with a fresh starter.'
                    : 'Kamu bisa sisipkan ide di posisi kursor atau ganti dengan ide baru.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIdeaModalOpen(false);
                  setPendingReplaceCard(null);
                }}
                aria-label={en ? 'Close' : 'Tutup'}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {pendingReplaceCard ? (
              <div className="space-y-3 pt-1">
                <div className={`p-3.5 rounded-xl border ${CARD_TONE_STYLES[pendingReplaceCard.tone]}`}>
                  <p className="text-sm font-display font-bold">
                    {pendingReplaceCard.emoji}{' '}
                    {en ? pendingReplaceCard.headlineEn : pendingReplaceCard.headlineId}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setPendingReplaceCard(null)}
                    className="min-h-[40px] px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    {en ? 'Cancel' : 'Batal'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSparkCardSelect(pendingReplaceCard, 'replace')}
                    className="min-h-[40px] px-4 py-2 text-xs font-semibold rounded-xl bg-amber-600 hover:bg-amber-700 text-white"
                  >
                    {en ? 'Yes, Replace Text' : 'Ya, Ganti Tulisan'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {EASY_SPARK_CARDS.map((card) => (
                  <div
                    key={card.id}
                    className={`p-3.5 rounded-2xl border ${CARD_TONE_STYLES[card.tone]} space-y-2.5`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="text-xl leading-none" aria-hidden="true">
                        {card.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-display font-bold">
                          {en ? card.headlineEn : card.headlineId}
                        </p>
                        <p className="text-[11px] opacity-80">
                          {card.isDailyQuest
                            ? en
                              ? todayPrompt.titleEn
                              : todayPrompt.titleId
                            : en
                            ? card.sublineEn
                            : card.sublineId}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSparkCardSelect(card, 'insert')}
                        className="min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-xl bg-white/90 dark:bg-slate-900/90 text-slate-900 dark:text-white border border-current/15 hover:bg-white dark:hover:bg-slate-900"
                      >
                        {en ? 'Insert at Cursor' : 'Sisipkan ide di posisi kursor'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingReplaceCard(card)}
                        className="min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-xl border border-current/25 hover:bg-black/5 dark:hover:bg-white/10"
                      >
                        {en ? 'Replace with this idea' : 'Ganti dengan ide baru'}
                      </button>
                    </div>
                  </div>
                ))}

                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setIdeaModalOpen(false)}
                    className="min-h-[40px] px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    {en ? 'Cancel' : 'Batal'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
