import {
  Award,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Flame,
  Lightbulb,
  Lock,
  PenLine,
  RefreshCw,
  Sparkles,
  Unlock,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  WRITER_BADGES,
  getEffectiveDisplayStreak,
  getWriterLevel,
  recordMicroProgressAction,
  syncComputedWriterBadges,
  type ProReadinessEvaluation,
  type TeenProgressState,
} from '../lib/teenProgress';
import {
  getDailyPromptForDate,
  getLocalDateKey,
} from '../lib/writingPrompts';
import type { Note } from '../types/note';
import type { EditorPromptDraft } from './NoteEditor';

interface WriterProgressHubProps {
  notes: Note[];
  humanViews: number;
  progress: TeenProgressState;
  proReadiness: ProReadinessEvaluation;
  proModeActive: boolean;
  en: boolean;
  onStartPromptDraft: (draft: EditorPromptDraft) => void;
  onOpenNewBlankNote: () => void;
  onOpenStats: () => void;
  onOpenProGate: () => void;
}

export function WriterProgressHub({
  notes,
  humanViews,
  progress,
  proReadiness,
  proModeActive,
  en,
  onStartPromptDraft,
  onOpenNewBlankNote,
  onOpenStats,
  onOpenProGate,
}: WriterProgressHubProps) {
  const [badgesOpen, setBadgesOpen] = useState(false);
  const [promptOffset, setPromptOffset] = useState(0);

  const todayKey = useMemo(() => getLocalDateKey(), []);
  const dailyPrompt = useMemo(
    () => getDailyPromptForDate(todayKey, promptOffset),
    [todayKey, promptOffset]
  );

  // Sync earned badges from notes, human readers, and Gate 1 unlock state
  useEffect(() => {
    syncComputedWriterBadges(notes, humanViews, proReadiness.proGateUnlocked);
  }, [notes, humanViews, proReadiness.proGateUnlocked]);

  const levelInfo = useMemo(() => getWriterLevel(progress.xp), [progress.xp]);
  const displayStreak = useMemo(() => getEffectiveDisplayStreak(progress), [progress]);
  const promptCompletedToday = progress.completedPromptDates.includes(todayKey);
  const unlockedSet = useMemo(
    () => new Set(progress.unlockedBadges),
    [progress.unlockedBadges]
  );

  const handleStartTodayPrompt = () => {
    recordMicroProgressAction('prompt');
    onStartPromptDraft({
      title: en ? dailyPrompt.titleEn : dailyPrompt.titleId,
      contentMd: en ? dailyPrompt.starterEn : dailyPrompt.starterId,
      moodId: dailyPrompt.suggestedMood,
      tags: dailyPrompt.suggestedTags,
      promptDate: todayKey,
    });
  };

  return (
    <section
      aria-label={en ? 'Writer progress & daily prompt' : 'Progres penulis & ide harian'}
      className="mb-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-4 sm:p-5 space-y-4"
    >
      {/* Top Level, XP, Streak & Pro Gate Trigger */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 text-sm font-display font-bold text-slate-900 dark:text-white">
              <Sparkles className="w-4 h-4 ml-accent-text shrink-0" />
              <span>
                Lv.{levelInfo.current.level} ·{' '}
                {en ? levelInfo.current.titleEn : levelInfo.current.titleId}
              </span>
            </span>
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
              {progress.xp} XP
              {levelInfo.current.nextXp !== null && (
                <span className="text-slate-400 dark:text-slate-500 font-normal">
                  {' '}
                  / {levelInfo.current.nextXp} XP
                </span>
              )}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
              <Flame className="w-3.5 h-3.5 shrink-0" />
              <span>
                {displayStreak} {en ? 'day streak' : 'hari beruntun'}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-2 rounded-md bg-slate-100 dark:bg-slate-800 overflow-hidden max-w-md">
              <div
                className="h-full rounded-md ml-accent-bg transition-all duration-200"
                style={{ width: `${levelInfo.progressPct}%` }}
              />
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
              {levelInfo.current.nextXp !== null
                ? en
                  ? `${levelInfo.xpToNext} XP to Lv.${levelInfo.current.level + 1}`
                  : `${levelInfo.xpToNext} XP lagi ke Lv.${levelInfo.current.level + 1}`
                : en
                ? 'Max Level Reached'
                : 'Level Maksimal!'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenNewBlankNote}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg ml-cta-btn min-h-[40px] transition-opacity duration-200"
          >
            <PenLine className="w-3.5 h-3.5" />
            <span>{en ? 'Write New' : 'Tulis Baru'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px] transition-colors duration-200 tabular-nums"
          >
            <BarChart3 className="w-3.5 h-3.5 ml-accent-text" />
            <span>
              {humanViews} {en ? 'Readers' : 'Pembaca'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setBadgesOpen((v) => !v)}
            aria-expanded={badgesOpen}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[40px] transition-colors duration-200 tabular-nums"
          >
            <Award className="w-3.5 h-3.5 text-amber-500" />
            <span>
              {en
                ? `Badges (${unlockedSet.size}/${WRITER_BADGES.length})`
                : `Lencana (${unlockedSet.size}/${WRITER_BADGES.length})`}
            </span>
            {badgesOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenProGate}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border min-h-[40px] transition-colors duration-200 tabular-nums ${
              proModeActive
                ? 'border-blue-400 dark:border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-200'
                : proReadiness.proGateUnlocked
                ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
                : 'border-slate-300 dark:border-slate-700 bg-slate-100/90 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700'
            }`}
          >
            {proReadiness.proGateUnlocked ? (
              <Unlock className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3.5 h-3.5" />
            )}
            <span>
              {proModeActive
                ? en
                  ? 'Mode Pro: ON'
                  : 'Mode Pro: Aktif'
                : proReadiness.proGateUnlocked
                ? en
                  ? 'Switch to Mode Pro'
                  : 'Buka Mode Pro ✓'
                : en
                ? `Mode Pro (${proReadiness.passedCount}/5)`
                : `Mode Pro (${proReadiness.passedCount}/5)`}
            </span>
          </button>
        </div>
      </div>

      {/* Collapsible Badge & Sticker Collection */}
      {badgesOpen && (
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {en
                ? 'Writer Sticker & Badge Collection'
                : 'Koleksi Stiker & Lencana Penulis'}
            </p>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {unlockedSet.size} / {WRITER_BADGES.length}{' '}
              {en ? 'collected' : 'terkumpul'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {WRITER_BADGES.map((badge) => {
              const unlocked = unlockedSet.has(badge.id);
              return (
                <div
                  key={badge.id}
                  className={`rounded-xl border p-3 flex items-start gap-2.5 transition-colors duration-200 ${
                    unlocked
                      ? 'border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/25'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 opacity-70'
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
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {en ? badge.nameEn : badge.nameId}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug mt-0.5">
                      {en ? badge.descEn : badge.descId}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Daily Writing Prompt Strip */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>{en ? "Today's Story Idea" : 'Tantangan Ide Hari Ini'}</span>
              <span>·</span>
              <span
                className={
                  promptCompletedToday
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-amber-700 dark:text-amber-300'
                }
              >
                {promptCompletedToday
                  ? en
                    ? 'Bonus claimed today ✓'
                    : 'Bonus +20 XP hari ini selesai ✓'
                  : en
                  ? '+20 bonus XP on publish'
                  : 'Bonus +20 XP saat terbit'}
              </span>
            </div>
            <p className="text-sm font-display font-bold text-slate-900 dark:text-white mt-0.5">
              {en ? dailyPrompt.titleEn : dailyPrompt.titleId}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
              {en ? dailyPrompt.promptEn : dailyPrompt.promptId}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPromptOffset((n) => n + 1)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px] transition-colors duration-200"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{en ? 'Swap Idea' : 'Ganti Ide'}</span>
          </button>

          <button
            type="button"
            onClick={handleStartTodayPrompt}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-100/90 dark:bg-amber-950/50 text-amber-950 dark:text-amber-200 hover:bg-amber-200/80 dark:hover:bg-amber-900/60 min-h-[40px] transition-colors duration-200"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {promptCompletedToday
                ? en
                  ? 'Write With This'
                  : 'Pakai Ide Ini'
                : en
                ? 'Start Writing (+20 XP)'
                : 'Mulai Tulis (+20 XP)'}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
