import {
  ArrowUpDown,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Lightbulb,
  MoreHorizontal,
  PenLine,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { recordMicroProgressAction, type TeenProgressState } from '../lib/teenProgress';
import { getDailyPromptForDate, getLocalDateKey } from '../lib/writingPrompts';
import type { Note } from '../types/note';
import type { EditorPromptDraft } from './NoteEditor';

interface EasyArticleListViewProps {
  notes: Note[];
  progress: TeenProgressState;
  en: boolean;
  onWriteNewStory: () => void;
  onStartPromptDraft: (draft: EditorPromptDraft) => void;
  onOpenStoryEditor: (note: Note) => void;
  onOpenNotePublic: (slug: string) => void;
  onDeleteNote: (note: Note) => void;
}

const EASY_CARDS_PER_PAGE = 8;

function formatShortStoryDate(iso: string, en: boolean): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(en ? 'en-US' : 'id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

export function EasyArticleListView({
  notes,
  progress,
  en,
  onWriteNewStory,
  onStartPromptDraft,
  onOpenStoryEditor,
  onOpenNotePublic,
  onDeleteNote,
}: EasyArticleListViewProps) {
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [openMenuSlug, setOpenMenuSlug] = useState<string | null>(null);
  const [confirmDeleteSlug, setConfirmDeleteSlug] = useState<string | null>(null);

  const sortContainerRef = useRef<HTMLDivElement | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const todayKey = useMemo(() => getLocalDateKey(), []);
  const dailyPrompt = useMemo(() => getDailyPromptForDate(todayKey, 0), [todayKey]);
  const promptCompletedToday = progress.completedPromptDates.includes(todayKey);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (sortContainerRef.current && target && !sortContainerRef.current.contains(target)) {
        setSortMenuOpen(false);
      }
      const el = e.target as HTMLElement | null;
      if (el && !el.closest('[data-story-card-menu]')) {
        setOpenMenuSlug(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const filteredAndSortedNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? notes.filter(
          (n) =>
            n.title.toLowerCase().includes(q) ||
            n.summary.toLowerCase().includes(q) ||
            n.tags.some((t) => t.toLowerCase().includes(q))
        )
      : notes;

    return [...filtered].sort((a, b) =>
      sortOrder === 'newest'
        ? b.updatedAt.localeCompare(a.updatedAt)
        : a.updatedAt.localeCompare(b.updatedAt)
    );
  }, [notes, searchQuery, sortOrder]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedNotes.length / EASY_CARDS_PER_PAGE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const visibleNotes = filteredAndSortedNotes.slice(
    (safePage - 1) * EASY_CARDS_PER_PAGE,
    safePage * EASY_CARDS_PER_PAGE
  );

  const handleStartChallenge = () => {
    recordMicroProgressAction('prompt');
    onStartPromptDraft({
      title: en ? dailyPrompt.titleEn : dailyPrompt.titleId,
      contentMd: en ? dailyPrompt.starterEn : dailyPrompt.starterId,
      moodId: dailyPrompt.suggestedMood,
      tags: dailyPrompt.suggestedTags,
      promptDate: todayKey,
    });
  };

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const startLongPress = (slug: string) => {
    clearLongPress();
    longPressTriggeredRef.current = false;
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      setOpenMenuSlug(null);
      setConfirmDeleteSlug(slug);
    }, 550);
  };

  return (
    <div className="space-y-6 pb-20 sm:pb-4">
      {/* 1. SATU TOMBOL UTAMA BESAR DI ATAS (Desktop & Tablet) */}
      <div className="hidden sm:block">
        <button
          type="button"
          onClick={onWriteNewStory}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-7 py-4 text-base font-display font-bold rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white shadow-md shadow-emerald-600/20 min-h-[58px] transition-all"
        >
          <PenLine className="w-5 h-5 shrink-0" />
          <span>{en ? 'Write New Story' : 'Tulis Cerita Baru'}</span>
        </button>
      </div>

      {/* 2. TANTANGAN IDE HARI INI (Disederhanakan) */}
      <section
        aria-label={en ? "Today's Story Challenge" : 'Tantangan Ide Hari Ini'}
        className="rounded-2xl border border-amber-200/90 dark:border-amber-800/50 bg-amber-50/75 dark:bg-amber-950/20 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Lightbulb className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
              {en ? "Today's Idea Challenge" : 'Tantangan Ide Hari Ini'}
            </p>
            <h2 className="text-base font-display font-bold text-slate-900 dark:text-white mt-0.5">
              {en ? dailyPrompt.titleEn : dailyPrompt.titleId}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
              {en ? dailyPrompt.promptEn : dailyPrompt.promptId}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleStartChallenge}
          className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-100 dark:bg-amber-900/50 text-amber-950 dark:text-amber-100 hover:bg-amber-200/80 dark:hover:bg-amber-900/70 min-h-[46px] shrink-0 transition-colors"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>
            {promptCompletedToday
              ? en
                ? 'Use this idea again'
                : 'Pakai ide ini lagi'
              : en
              ? 'Start writing now (+20 XP)'
              : 'Mulai tulis sekarang (+20 XP)'}
          </span>
        </button>
      </section>

      {/* 3. DAFTAR CERITA SAYA */}
      <section aria-labelledby="easy-stories-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="easy-stories-heading"
            className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white"
          >
            {en ? 'Stories I have written' : 'Cerita yang sudah saya tulis'}
          </h2>

          {notes.length > 0 && (
            <div ref={sortContainerRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setSortMenuOpen((v) => !v)}
                aria-expanded={sortMenuOpen}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[40px] transition-colors"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span>{en ? 'Sort' : 'Urutkan'}</span>
              </button>

              {sortMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-1.5 w-40 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-1.5 z-20"
                >
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={sortOrder === 'newest'}
                    onClick={() => {
                      setSortOrder('newest');
                      setPage(1);
                      setSortMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-lg min-h-[38px] ${
                      sortOrder === 'newest'
                        ? 'ml-accent-soft-bg ml-accent-text'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{en ? 'Newest' : 'Terbaru'}</span>
                    {sortOrder === 'newest' && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={sortOrder === 'oldest'}
                    onClick={() => {
                      setSortOrder('oldest');
                      setPage(1);
                      setSortMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-lg min-h-[38px] ${
                      sortOrder === 'oldest'
                        ? 'ml-accent-soft-bg ml-accent-text'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{en ? 'Oldest' : 'Terlama'}</span>
                    {sortOrder === 'oldest' && <Check className="w-3.5 h-3.5" />}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {notes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/80 dark:bg-slate-900/50 p-8 sm:p-10 text-center space-y-2">
            <BookOpen className="w-8 h-8 mx-auto text-slate-400 dark:text-slate-500" />
            <p className="text-sm sm:text-base font-medium text-slate-700 dark:text-slate-200">
              {en
                ? "No stories yet. Let's write your first one!"
                : 'Belum ada cerita. Yuk tulis yang pertama!'}
            </p>
          </div>
        ) : visibleNotes.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-8 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {en
                ? 'No stories found with that word.'
                : 'Belum ada cerita yang cocok dengan kata pencarianmu.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setPage(1);
              }}
              className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 min-h-[40px]"
            >
              {en ? 'Show all stories' : 'Tampilkan semua cerita'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
            {visibleNotes.map((n) => {
              const isPublished = n.status === 'published';
              const shortDate = formatShortStoryDate(n.updatedAt, en);
              const menuOpen = openMenuSlug === n.slug;
              const confirmingDelete = confirmDeleteSlug === n.slug;

              return (
                <article
                  key={n.slug}
                  onPointerDown={(e) => {
                    const target = e.target as HTMLElement;
                    if (target.closest('button')) return;
                    startLongPress(n.slug);
                  }}
                  onPointerUp={clearLongPress}
                  onPointerMove={clearLongPress}
                  onPointerCancel={clearLongPress}
                  className="relative rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/85 p-4 sm:p-5 flex flex-col justify-between gap-4 min-h-[144px] sm:min-h-[148px] shadow-xs hover:shadow-md transition-shadow"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                            isPublished
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70'
                              : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
                          }`}
                        >
                          {isPublished
                            ? en
                              ? 'Published'
                              : 'Sudah terbit'
                            : en
                            ? 'Not finished'
                            : 'Belum selesai'}
                        </span>
                        {shortDate && (
                          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                            {shortDate}
                          </span>
                        )}
                      </div>

                      <div data-story-card-menu className="relative shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuSlug((prev) => (prev === n.slug ? null : n.slug))
                          }
                          aria-expanded={menuOpen}
                          aria-label={en ? `More options for ${n.title}` : `Menu cerita ${n.title}`}
                          className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {menuOpen && (
                          <div
                            role="menu"
                            className="absolute right-0 mt-1 w-44 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-1.5 z-20 space-y-0.5"
                          >
                            {isPublished && (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenuSlug(null);
                                  onOpenNotePublic(n.slug);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[38px]"
                              >
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                <span>{en ? 'Read on blog' : 'Baca di blog'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setOpenMenuSlug(null);
                                setConfirmDeleteSlug(n.slug);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 min-h-[38px]"
                            >
                              <Trash2 className="w-3.5 h-3.5 shrink-0" />
                              <span>{en ? 'Delete' : 'Hapus'}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <h3 className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white leading-snug line-clamp-2 break-words">
                      {n.title}
                    </h3>
                  </div>

                  {confirmingDelete ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-red-200/80 dark:border-red-900/50">
                      <span className="text-xs font-semibold text-red-700 dark:text-red-300">
                        {en ? 'Delete this story?' : 'Hapus cerita ini?'}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSlug(null)}
                          className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 min-h-[40px]"
                        >
                          {en ? 'Cancel' : 'Batal'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteSlug(null);
                            onDeleteNote(n);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-2 text-xs font-bold rounded-xl bg-red-600 hover:bg-red-700 text-white min-h-[40px]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{en ? 'Delete' : 'Hapus'}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (longPressTriggeredRef.current) {
                          longPressTriggeredRef.current = false;
                          return;
                        }
                        onOpenStoryEditor(n);
                      }}
                      className="w-full sm:w-auto sm:self-start inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold rounded-xl ml-cta-btn min-h-[46px] transition-opacity"
                    >
                      <span>{en ? 'Open' : 'Buka'}</span>
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Paginasi Ringkas jika kartu banyak */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-40 min-h-[42px]"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{en ? 'Previous' : 'Sebelumnya'}</span>
            </button>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 disabled:opacity-40 min-h-[42px]"
            >
              <span>{en ? 'Next' : 'Berikutnya'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* 4. TOMBOL KECIL "CARI CERITA..." DI BAWAH DAFTAR HANYA JIKA DAFTAR PANJANG (> 5) */}
        {notes.length > 5 && (
          <div className="pt-2">
            {!searchOpen && !searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px] transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{en ? 'Find a story…' : 'Cari cerita…'}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 max-w-md">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(1);
                    }}
                    placeholder={en ? 'Search story title...' : 'Cari judul cerita...'}
                    aria-label={en ? 'Search story title' : 'Cari judul cerita'}
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 min-h-[44px]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchOpen(false);
                    setPage(1);
                  }}
                  aria-label={en ? 'Close search' : 'Tutup pencarian'}
                  className="w-11 h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 6. STICKY BOTTOM BAR MOBILE: TULIS CERITA BARU */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200/90 dark:border-slate-800/90 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.08)]">
        <button
          type="button"
          onClick={onWriteNewStory}
          className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 text-base font-display font-bold rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white shadow-md shadow-emerald-600/20 min-h-[52px] transition-all"
        >
          <PenLine className="w-5 h-5 shrink-0" />
          <span>{en ? 'Write New Story' : 'Tulis Cerita Baru'}</span>
        </button>
      </div>
    </div>
  );
}
