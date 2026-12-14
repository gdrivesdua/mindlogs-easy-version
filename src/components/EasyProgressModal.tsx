import {
  Award,
  BarChart3,
  Check,
  ExternalLink,
  Flame,
  Lock,
  MessageSquareText,
  Palette,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { useEffect, useMemo } from 'react';
import {
  WRITER_BADGES,
  getEffectiveDisplayStreak,
  getWriterLevel,
  syncComputedWriterBadges,
  type ProReadinessEvaluation,
  type TeenProgressState,
} from '../lib/teenProgress';
import type { Note } from '../types/note';

interface EasyProgressModalProps {
  open: boolean;
  onClose: () => void;
  notes: Note[];
  publishedCount: number;
  humanViews: number;
  progress: TeenProgressState;
  proReadiness: ProReadinessEvaluation;
  en: boolean;
  onOpenStats: () => void;
  onOpenComments: () => void;
  onOpenSettings: () => void;
  onOpenProGate: () => void;
}

export function EasyProgressModal({
  open,
  onClose,
  notes,
  publishedCount,
  humanViews,
  progress,
  proReadiness,
  en,
  onOpenStats,
  onOpenComments,
  onOpenSettings,
  onOpenProGate,
}: EasyProgressModalProps) {
  useEffect(() => {
    syncComputedWriterBadges(notes, humanViews, proReadiness.proGateUnlocked);
  }, [notes, humanViews, proReadiness.proGateUnlocked]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const levelInfo = useMemo(() => getWriterLevel(progress.xp), [progress.xp]);
  const displayStreak = useMemo(() => getEffectiveDisplayStreak(progress), [progress]);
  const unlockedSet = useMemo(
    () => new Set(progress.unlockedBadges),
    [progress.unlockedBadges]
  );

  if (!open) return null;

  const canSeeExtraFeatures = publishedCount >= 3 || proReadiness.proGateUnlocked;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="easy-progress-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-2xl max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl ml-accent-soft-bg flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 ml-accent-text" />
            </div>
            <div>
              <h2
                id="easy-progress-modal-title"
                className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white"
              >
                {en ? 'My Writing Progress' : 'Progres Menulisku'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {en
                  ? 'Every story you write helps you grow!'
                  : 'Setiap cerita yang kamu tulis bikin perjalananmu makin seru!'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={en ? 'Close' : 'Tutup'}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Level, XP & Streak */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-display font-bold text-slate-900 dark:text-white">
              Lv.{levelInfo.current.level} ·{' '}
              {en ? levelInfo.current.titleEn : levelInfo.current.titleId}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
              <Flame className="w-3.5 h-3.5 shrink-0" />
              <span>
                {displayStreak} {en ? 'day streak' : 'hari beruntun'}
              </span>
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="h-2.5 rounded-md bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-md ml-accent-bg transition-all duration-200"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>
                {progress.xp} XP
                {levelInfo.current.nextXp !== null ? ` / ${levelInfo.current.nextXp} XP` : ''}
              </span>
              <span>
                {humanViews === 0
                  ? en
                    ? 'No readers yet'
                    : 'Belum ada yang baca'
                  : en
                  ? `${humanViews} readers`
                  : `${humanViews} pembaca`}
              </span>
            </div>
          </div>
        </div>

        {/* Lencana */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              <span>{en ? 'Badges' : 'Lencana'}</span>
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {unlockedSet.size} / {WRITER_BADGES.length}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {WRITER_BADGES.map((badge) => {
              const unlocked = unlockedSet.has(badge.id);
              return (
                <div
                  key={badge.id}
                  className={`rounded-xl border p-3 flex items-start gap-2.5 ${
                    unlocked
                      ? 'border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/25'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 opacity-65'
                  }`}
                >
                  <span
                    className={`text-xl leading-none shrink-0 mt-0.5 ${
                      unlocked ? '' : 'grayscale opacity-50'
                    }`}
                    aria-hidden="true"
                  >
                    {badge.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {en ? badge.nameEn : badge.nameId}
                      </p>
                      {unlocked && (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                      {en ? badge.descEn : badge.descId}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Progressive Disclosure: Fitur tambahan muncul setelah >= 3 cerita terbit */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
            >
              <Palette className="w-3.5 h-3.5 ml-accent-text" />
              <span>{en ? 'Theme & Profile' : 'Warna & Profil'}</span>
            </button>

            {canSeeExtraFeatures && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenStats();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
                >
                  <BarChart3 className="w-3.5 h-3.5 ml-accent-text" />
                  <span>{en ? 'Popularity' : 'Cerita Populer'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenComments();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
                >
                  <MessageSquareText className="w-3.5 h-3.5 ml-accent-text" />
                  <span>{en ? 'Comments' : 'Komentar'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenProGate();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 min-h-[42px]"
                >
                  {proReadiness.proGateUnlocked ? (
                    <Unlock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" />
                  )}
                  <span>{en ? 'Extra Features' : 'Fitur tambahan'}</span>
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </button>
              </>
            )}
          </div>

          {!canSeeExtraFeatures && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {en
                ? 'Write 3 published stories to unlock extra features like reader stats & comments.'
                : 'Terbitkan 3 cerita pertamamu untuk membuka fitur tambahan seperti statistik pembaca & komentar.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
