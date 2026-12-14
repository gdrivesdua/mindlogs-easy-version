import {
  CheckCircle2,
  ExternalLink,
  Flame,
  Lock,
  PenLine,
  RefreshCw,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { useMemo } from 'react';
import {
  evaluatePopularityMilestones,
  getNoteMood,
  type ProReadinessEvaluation,
} from '../lib/teenProgress';
import type { Note, VaultStats } from '../types/note';

interface EasyPopularityStatsViewProps {
  notes: Note[];
  stats: VaultStats | null;
  loading: boolean;
  proReadiness: ProReadinessEvaluation;
  en: boolean;
  onRefresh: () => void;
  onOpenNotePublic: (slug: string) => void;
  onOpenNewNote: () => void;
  onOpenProGate: () => void;
}

export function EasyPopularityStatsView({
  notes,
  stats,
  loading,
  proReadiness,
  en,
  onRefresh,
  onOpenNotePublic,
  onOpenNewNote,
  onOpenProGate,
}: EasyPopularityStatsViewProps) {
  const humanViews = Math.max(0, Number(stats?.humanViews ?? 0));
  const publishedNotes = useMemo(
    () => notes.filter((n) => n.status === 'published'),
    [notes]
  );

  const milestones = useMemo(
    () => evaluatePopularityMilestones(humanViews),
    [humanViews]
  );

  const popularRows = useMemo(() => {
    const viewMap = new Map<string, number>();
    for (const row of stats?.topNotes || []) {
      viewMap.set(row.slug, Math.max(0, Number(row.humanViews ?? 0)));
    }
    return [...publishedNotes]
      .map((note) => ({
        note,
        views: viewMap.get(note.slug) ?? 0,
        mood: getNoteMood(note),
      }))
      .sort((a, b) => b.views - a.views || b.note.updatedAt.localeCompare(a.note.updatedAt))
      .slice(0, 8);
  }, [publishedNotes, stats?.topNotes]);

  return (
    <div className="space-y-6">
      {/* Header & Refresh */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 ml-accent-text shrink-0" />
            <h2 className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white">
              {en ? 'Reader Popularity & Milestones' : 'Popularitas & Target Pembaca'}
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {en
              ? 'Counts real human visitors reading your published stories so you can reach Popular Publication milestones.'
              : 'Menghitung pembaca manusia asli yang membuka tulisanmu untuk mengejar target Publikasi Populer.'}
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 min-h-[40px] transition-colors duration-200"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{en ? 'Refresh' : 'Muat Ulang'}</span>
        </button>
      </div>

      {/* 3 Human-Friendly Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-1.5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {en ? 'Total Human Readers' : 'Total Pembaca Manusia'}
          </p>
          <p className="text-3xl font-display font-bold text-slate-900 dark:text-white tabular-nums">
            {humanViews.toLocaleString(en ? 'en-US' : 'id-ID')}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {en ? 'Only real readers are counted here' : 'Hanya menghitung pembaca manusia asli'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-1.5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {en ? 'Published Stories' : 'Tulisan Sudah Terbit'}
          </p>
          <p className="text-3xl font-display font-bold text-slate-900 dark:text-white tabular-nums">
            {publishedNotes.length}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {en
              ? 'More consistent posts attract more readers'
              : 'Makin rutin terbit, makin banyak pembaca baru'}
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/75 dark:bg-amber-950/25 p-5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span>
              {milestones.nextMilestone
                ? en
                  ? 'Next Target'
                  : 'Target Berikutnya'
                : en
                ? 'Top Milestone'
                : 'Pencapaian Tertinggi'}
            </span>
          </div>
          <p className="text-xl font-display font-bold text-slate-900 dark:text-white">
            {milestones.nextMilestone ? (
              <>
                {milestones.nextMilestone.emoji}{' '}
                {en ? milestones.nextMilestone.titleEn : milestones.nextMilestone.titleId}
              </>
            ) : (
              <>👑 {en ? '500 Rising Star!' : 'Bintang Muda 500!'}</>
            )}
          </p>
          <p className="text-[11px] text-amber-900/80 dark:text-amber-200/85 tabular-nums">
            {milestones.nextMilestone
              ? en
                ? `${Math.max(0, milestones.nextMilestone.target - humanViews)} more readers to reach ${milestones.nextMilestone.target}`
                : `${Math.max(0, milestones.nextMilestone.target - humanViews)} pembaca lagi untuk tembus ${milestones.nextMilestone.target}`
              : en
              ? 'You unlocked every reader milestone!'
              : 'Semua target pembaca sudah berhasil kamu capai!'}
          </p>
        </div>
      </div>

      {/* Milestone Ladder */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              {en ? 'Popularity Milestone Ladder' : 'Tangga Pencapaian Publikasi Populer'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {en
                ? 'Reach 100 readers to earn your Popular Publication badge!'
                : 'Capai 100 pembaca manusia untuk meraih lencana Publikasi Populer!'}
            </p>
          </div>
          <span className="text-xs font-semibold ml-accent-text tabular-nums">
            {milestones.progressToNextPct}%
          </span>
        </div>

        <div className="h-2.5 w-full rounded-md bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-md ml-accent-bg transition-all duration-200"
            style={{ width: `${milestones.progressToNextPct}%` }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {milestones.steps.map((step) => {
            const isPopularMilestone = step.target === 100;
            return (
              <div
                key={step.target}
                className={`rounded-xl border p-3.5 space-y-1 transition-colors duration-200 ${
                  step.reached
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/75 dark:bg-emerald-950/30'
                    : isPopularMilestone
                    ? 'border-amber-300 dark:border-amber-800/70 bg-amber-50/60 dark:bg-amber-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-lg leading-none" aria-hidden="true">
                    {step.emoji}
                  </span>
                  {step.reached ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                      {step.target}
                    </span>
                  )}
                </div>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {en ? step.titleEn : step.titleId}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {step.reached
                    ? en
                      ? 'Achieved!'
                      : 'Tercapai!'
                    : en
                    ? `Target: ${step.target} readers`
                    : `Target: ${step.target} pembaca`}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Most Read Notes */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-500 shrink-0" />
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
              {en ? 'Your Most Read Stories' : 'Tulisan Paling Banyak Dibaca'}
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {popularRows.length} {en ? 'stories' : 'tulisan'}
          </span>
        </div>

        {popularRows.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {en
                ? 'Publish your first story so readers can discover and react to it!'
                : 'Terbitkan tulisan pertamamu supaya teman-teman bisa membaca dan memberi reaksi!'}
            </p>
            <button
              type="button"
              onClick={onOpenNewNote}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg ml-cta-btn min-h-[40px]"
            >
              <PenLine className="w-3.5 h-3.5" />
              <span>{en ? 'Write a Story Now' : 'Tulis Cerita Sekarang'}</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {popularRows.map((row, idx) => (
              <div
                key={row.note.slug}
                className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors duration-200"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 text-xs font-bold text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenNotePublic(row.note.slug)}
                      className="inline-flex items-center gap-1.5 text-sm font-display font-semibold text-slate-900 dark:text-slate-100 hover:text-[var(--ml-accent-text)] text-left truncate max-w-full"
                    >
                      <span className="truncate">{row.note.title}</span>
                      <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                    </button>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {row.mood
                        ? `${row.mood.emoji} ${en ? row.mood.labelEn : row.mood.labelId} · `
                        : ''}
                      {new Date(row.note.updatedAt).toLocaleDateString(
                        en ? 'en-US' : 'id-ID'
                      )}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                    {row.views.toLocaleString(en ? 'en-US' : 'id-ID')}
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                    {en ? 'readers' : 'pembaca'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Mode Pro Milestone Teaser */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
          {proReadiness.proGateUnlocked ? (
            <Sparkles className="w-4 h-4 ml-accent-text shrink-0" />
          ) : (
            <Lock className="w-4 h-4 text-slate-400 shrink-0" />
          )}
          <span>
            {proReadiness.proGateUnlocked
              ? en
                ? 'Want detailed daily traffic, bot crawler insights, and SEO logs? Switch to Mode Pro anytime.'
                : 'Ingin lihat detail grafik harian, bot mesin pencari, dan arsip lengkap? Kamu sudah bisa buka Mode Pro.'
              : en
              ? `Keep writing! Complete ${proReadiness.passedCount}/5 Mode Easy milestones to unlock advanced analytics in Mode Pro.`
              : `Terus berkarya! Selesaikan ${proReadiness.passedCount}/5 syarat Mode Easy untuk membuka statistik lanjutan di Mode Pro.`}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenProGate}
          className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px] transition-colors duration-200"
        >
          {proReadiness.proGateUnlocked
            ? en
              ? 'Open Mode Pro'
              : 'Buka Mode Pro'
            : en
            ? `See 5 Requirements (${proReadiness.passedCount}/5)`
            : `Lihat 5 Syarat (${proReadiness.passedCount}/5)`}
        </button>
      </div>
    </div>
  );
}
