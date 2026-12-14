import {
  Check,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Flame,
  Globe2,
  Lock,
  Plus,
  Rocket,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { WRITING_MOODS } from '../lib/teenProgress';
import { buildFirstSentenceTitleSuggestion } from '../lib/writingPrompts';
import type { Note, NoteStatus } from '../types/note';

const QUICK_POPULAR_TOPICS = ['cerita', 'hobi', 'game', 'belajar', 'musik', 'jurnal'];

interface EasyPublishDrawerProps {
  open: boolean;
  en: boolean;
  saving: boolean;
  title: string;
  contentMd: string;
  wordCount: number;
  status: NoteStatus;
  selectedMoodId: string;
  tags: string[];
  tagInput: string;
  isSecretPrivate: boolean;
  savedOutcome: {
    note: Note;
    xpEarned: number;
    streak: number;
    leveledUpTitle?: string;
  } | null;
  errorMessage: string | null;
  onChangeTitle: (next: string) => void;
  onChangeStatus: (next: NoteStatus) => void;
  onChangeMood: (moodId: string) => void;
  onToggleTag: (tag: string) => void;
  onChangeTagInput: (val: string) => void;
  onAddCustomTag: (raw: string) => void;
  onConfirmSave: (overrideStatus?: NoteStatus) => void;
  onReturnToNotes: () => void;
  onClose: () => void;
}

export function EasyPublishDrawer({
  open,
  en,
  saving,
  title,
  contentMd,
  wordCount,
  status,
  selectedMoodId,
  tags,
  tagInput,
  isSecretPrivate,
  savedOutcome,
  errorMessage,
  onChangeTitle,
  onChangeStatus,
  onChangeMood,
  onToggleTag,
  onChangeTagInput,
  onAddCustomTag,
  onConfirmSave,
  onReturnToNotes,
  onClose,
}: EasyPublishDrawerProps) {
  const hasAutoFilledMeta = Boolean(selectedMoodId) && tags.length > 0;
  const [metaExpanded, setMetaExpanded] = useState<boolean>(() => !hasAutoFilledMeta);
  const [showCustomTopicInput, setShowCustomTopicInput] = useState(false);

  useEffect(() => {
    if (open && !savedOutcome) {
      setMetaExpanded(!(Boolean(selectedMoodId) && tags.length > 0));
      setShowCustomTopicInput(false);
    }
  }, [open, savedOutcome, selectedMoodId, tags.length]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        if (savedOutcome) {
          onReturnToNotes();
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, saving, savedOutcome, onClose, onReturnToNotes]);

  if (!open) return null;

  const activeMood = WRITING_MOODS.find((m) => m.id === selectedMoodId);
  const needsTitle = !title.trim();
  const suggestedTitle = buildFirstSentenceTitleSuggestion(contentMd, en);

  const metaSummaryText = (() => {
    const moodPart = activeMood
      ? `${en ? 'Mood' : 'Suasana'}: ${activeMood.emoji} ${en ? activeMood.labelEn : activeMood.labelId}`
      : en
      ? 'Mood: Optional'
      : 'Suasana: Opsional';
    const topicPart =
      tags.length > 0
        ? tags
            .slice(0, 3)
            .map((t) => `#${t}`)
            .join(' ')
        : en
        ? 'No topics yet'
        : 'Belum ada topik';
    return `${moodPart} · ${topicPart}`;
  })();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={en ? 'Ready to Save or Publish' : 'Siap Diterbitkan!'}
      className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/55 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) {
          if (savedOutcome) {
            onReturnToNotes();
          } else {
            onClose();
          }
        }
      }}
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden">
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
        </div>

        {savedOutcome ? (
          <div className="p-6 sm:p-7 space-y-5 text-center overflow-y-auto">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center text-2xl">
              {savedOutcome.note.status === 'published' ? '🚀' : '🔒'}
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white text-balance">
                {savedOutcome.note.status === 'published'
                  ? en
                    ? 'Your Story Is Live!'
                    : 'Ceritamu Berhasil Terbit!'
                  : en
                  ? 'Saved Safely as Draft!'
                  : 'Tersimpan Aman di Draft!'}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {savedOutcome.note.status === 'published'
                  ? en
                    ? `"${savedOutcome.note.title}" is now ready for friends to read.`
                    : `"${savedOutcome.note.title}" sekarang sudah bisa dibaca di blogmu.`
                  : en
                  ? `"${savedOutcome.note.title}" stays private and ready whenever you want to continue.`
                  : `"${savedOutcome.note.title}" tersimpan pribadi dan bisa kamu lanjutkan kapan saja.`}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-4 py-3 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
              {savedOutcome.xpEarned > 0 && (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>+{savedOutcome.xpEarned} XP</span>
                </span>
              )}
              {savedOutcome.streak > 0 && (
                <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                  <Flame className="w-4 h-4 shrink-0" />
                  <span>
                    {savedOutcome.streak} {en ? 'day streak' : 'hari beruntun'}
                  </span>
                </span>
              )}
              {savedOutcome.leveledUpTitle && (
                <span className="inline-flex items-center gap-1.5 ml-accent-text">
                  <span>🎉 {savedOutcome.leveledUpTitle}</span>
                </span>
              )}
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={onReturnToNotes}
                className="w-full min-h-[48px] px-5 py-3 text-sm font-display font-bold rounded-xl ml-cta-btn hover:opacity-95 transition-opacity"
              >
                {en ? 'Back to My Stories' : 'Kembali ke Tulisan Saya'}
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="px-5 sm:px-6 pt-3 sm:pt-5 pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white truncate">
                  {en ? 'Ready to Share?' : 'Siap Diterbitkan!'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {wordCount.toLocaleString()} {en ? 'words written' : 'kata sudah ditulis'}
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                aria-label={en ? 'Close drawer' : 'Tutup laci'}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
              {errorMessage && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs font-medium text-red-800 dark:text-red-300"
                >
                  {errorMessage}
                </div>
              )}

              {/* Friendly Empty-Title Helper */}
              {needsTitle && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/75 dark:bg-amber-950/25 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="easy-drawer-title"
                      className="text-xs font-display font-bold text-slate-900 dark:text-white"
                    >
                      {en ? 'Give your story a quick title first' : 'Kasih judul dulu yuk'}
                    </label>
                    {contentMd.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={() => onChangeTitle(suggestedTitle)}
                        className="text-xs font-semibold text-amber-800 dark:text-amber-300 underline underline-offset-2 hover:opacity-80"
                      >
                        {en ? 'Use from first sentence' : 'Pakai dari kalimat pertama'}
                      </button>
                    )}
                  </div>
                  <input
                    id="easy-drawer-title"
                    type="text"
                    value={title}
                    onChange={(e) => onChangeTitle(e.target.value)}
                    placeholder={en ? 'Give it a catchy title…' : 'Kasih judul yang menarik…'}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500 min-h-[44px]"
                  />
                </div>
              )}

              {/* Smart Accordion for Mood & Topics */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setMetaExpanded((prev) => !prev)}
                  aria-expanded={metaExpanded}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-100/70 dark:hover:bg-slate-900/70 transition-colors min-h-[48px]"
                >
                  <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                    {metaSummaryText}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold ml-accent-text shrink-0">
                    <span>{metaExpanded ? (en ? 'Hide' : 'Tutup') : en ? 'Change' : 'Ubah'}</span>
                    {metaExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                {metaExpanded && (
                  <div className="px-4 pb-4 pt-2 border-t border-slate-200/80 dark:border-slate-800 space-y-4">
                    {/* Mood Buttons (48-52px height) */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {en ? 'How does this story feel?' : 'Suasana Hati Tulisan Ini'}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {WRITING_MOODS.map((mood) => {
                          const active = selectedMoodId === mood.id;
                          return (
                            <button
                              key={mood.id}
                              type="button"
                              onClick={() => onChangeMood(active ? '' : mood.id)}
                              aria-pressed={active}
                              className={`min-h-[48px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors ${
                                active
                                  ? 'ml-accent-bg border-transparent shadow-xs'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <span className="text-base leading-none" aria-hidden="true">
                                {mood.emoji}
                              </span>
                              <span className="truncate">{en ? mood.labelEn : mood.labelId}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Popular Topics (5-6 items + custom toggle, max 4) */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          {en ? 'Pick topics (up to 4)' : 'Pilih Topik (maks. 4)'}
                        </p>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {tags.length}/4
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {QUICK_POPULAR_TOPICS.map((topic) => {
                          const active = tags.includes(topic);
                          return (
                            <button
                              key={topic}
                              type="button"
                              onClick={() => onToggleTag(topic)}
                              aria-pressed={active}
                              className={`min-h-[40px] px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-slate-900 text-white dark:bg-blue-600 border-transparent'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              #{topic}
                            </button>
                          );
                        })}

                        {tags
                          .filter((t) => !QUICK_POPULAR_TOPICS.includes(t))
                          .map((customT) => (
                            <button
                              key={customT}
                              type="button"
                              onClick={() => onToggleTag(customT)}
                              className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-900 text-white dark:bg-blue-600 whitespace-nowrap"
                            >
                              <span>#{customT}</span>
                              <X className="w-3.5 h-3.5" />
                            </button>
                          ))}

                        {!showCustomTopicInput && tags.length < 4 && (
                          <button
                            type="button"
                            onClick={() => setShowCustomTopicInput(true)}
                            className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900 whitespace-nowrap"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{en ? 'Other topic' : 'Topik lain'}</span>
                          </button>
                        )}
                      </div>

                      {showCustomTopicInput && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            autoFocus
                            value={tagInput}
                            onChange={(e) => onChangeTagInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ',') {
                                e.preventDefault();
                                if (tags.length < 4 && tagInput.trim()) {
                                  onAddCustomTag(tagInput);
                                }
                              }
                            }}
                            placeholder={en ? 'Type topic name…' : 'Ketik nama topik…'}
                            className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white min-h-[40px]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (tags.length < 4 && tagInput.trim()) {
                                onAddCustomTag(tagInput);
                              }
                              setShowCustomTopicInput(false);
                            }}
                            className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-900 text-white dark:bg-blue-600 min-h-[40px]"
                          >
                            {en ? 'Add' : 'Tambah'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Secret private note reassurance */}
              {isSecretPrivate && status === 'draft' && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/75 dark:bg-amber-950/25 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                  <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>
                    {en
                      ? 'Private mode is ready — saved as Draft so only you can read it.'
                      : 'Mode pribadi aktif — simpan sebagai Draft agar hanya kamu yang bisa baca.'}
                  </span>
                </div>
              )}

              {/* Two High-Contrast Save Option Cards */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    onChangeStatus('published');
                    onConfirmSave('published');
                  }}
                  className={`w-full text-left p-4 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 min-h-[68px] disabled:opacity-60 ${
                    status === 'published'
                      ? 'border-emerald-600 bg-emerald-600 text-white shadow-md'
                      : 'border-emerald-500/60 dark:border-emerald-700 bg-emerald-50/85 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100 hover:bg-emerald-600 hover:text-white hover:border-emerald-600'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        status === 'published'
                          ? 'bg-white/20 text-white'
                          : 'bg-emerald-600 text-white'
                      }`}
                    >
                      <Globe2 className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-sm font-display font-bold">
                        {saving && status === 'published'
                          ? en
                            ? 'Publishing your story…'
                            : 'Sedang menerbitkan…'
                          : en
                          ? 'Publish Now'
                          : 'Terbitkan Sekarang'}
                      </span>
                      <span
                        className={`block text-xs mt-0.5 ${
                          status === 'published'
                            ? 'text-emerald-50'
                            : 'text-emerald-800/80 dark:text-emerald-200/80'
                        }`}
                      >
                        {en
                          ? 'Friends can read it + earn full XP'
                          : 'Bisa dibaca orang lain + dapat XP'}
                      </span>
                    </div>
                  </div>
                  {status === 'published' ? (
                    <Rocket className="w-5 h-5 shrink-0" />
                  ) : (
                    <Check className="w-5 h-5 opacity-70 shrink-0" />
                  )}
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    onChangeStatus('draft');
                    onConfirmSave('draft');
                  }}
                  className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between gap-3 min-h-[64px] disabled:opacity-60 ${
                    status === 'draft'
                      ? 'border-slate-900 dark:border-slate-300 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white ring-1 ring-slate-900/15 dark:ring-white/20'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/70 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                      <EyeOff className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-sm font-display font-bold">
                        {saving && status === 'draft'
                          ? en
                            ? 'Saving draft…'
                            : 'Menyimpan draft…'
                          : en
                          ? 'Save as Draft'
                          : 'Simpan sebagai Draft'}
                      </span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {en
                          ? 'Stays private, finish it anytime later'
                          : 'Masih rahasia, bisa dilanjut nanti'}
                      </span>
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

interface EasyExitConfirmModalProps {
  open: boolean;
  en: boolean;
  saving: boolean;
  onSaveFirst: () => void;
  onContinueWriting: () => void;
  onDiscardAndExit: () => void;
}

export function EasyExitConfirmModal({
  open,
  en,
  saving,
  onSaveFirst,
  onContinueWriting,
  onDiscardAndExit,
}: EasyExitConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={en ? 'Leave Writing Canvas' : 'Keluar dari Ruang Tulis'}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onContinueWriting();
      }}
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4">
        <div className="space-y-1.5">
          <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
            {en ? 'Hold on — save your story?' : 'Sebentar — simpan dulu?'}
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {en
              ? 'Your story has not been saved yet. Want to save it first or throw it away?'
              : 'Tulisanmu belum disimpan. Mau simpan dulu atau buang?'}
          </p>
        </div>

        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            disabled={saving}
            onClick={onSaveFirst}
            className="w-full min-h-[44px] px-4 py-2.5 text-xs font-display font-bold rounded-xl ml-cta-btn hover:opacity-95 disabled:opacity-60"
          >
            {en ? 'Save First' : 'Simpan Dulu'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onContinueWriting}
            className="w-full min-h-[44px] px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {en ? 'Keep Writing' : 'Lanjut Menulis'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onDiscardAndExit}
            className="w-full min-h-[40px] px-4 py-2 text-xs font-semibold rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
          >
            {en ? 'Throw Away' : 'Buang Tulisan'}
          </button>
        </div>
      </div>
    </div>
  );
}
