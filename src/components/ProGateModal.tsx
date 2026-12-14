import {
  CheckCircle2,
  GraduationCap,
  Lock,
  ShieldCheck,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  PRO_READINESS_QUIZ,
  markProQuizPassedAndUnlock,
  setRequestedExperienceMode,
  type ProReadinessEvaluation,
} from '../lib/teenProgress';
import { triggerCelebration } from './ConfettiCelebration';

interface ProGateModalProps {
  isOpen: boolean;
  onClose: () => void;
  proReadiness: ProReadinessEvaluation;
  proModeActive: boolean;
  en: boolean;
  onModeChanged?: (mode: 'newbie' | 'advanced') => void;
}

export function ProGateModal({
  isOpen,
  onClose,
  proReadiness,
  proModeActive,
  en,
  onModeChanged,
}: ProGateModalProps) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizFeedback, setQuizFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const canTakeQuiz =
    proReadiness.params1to4Met && proReadiness.levelInfo.current.level >= 3;
  const allAnswered = PRO_READINESS_QUIZ.every(
    (q) => typeof answers[q.id] === 'number'
  );

  const handleSubmitQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canTakeQuiz) {
      setQuizFeedback({
        type: 'err',
        text: en
          ? 'Complete requirements 1–4 and reach Level 3 (250 XP) first before submitting the readiness quiz.'
          : 'Selesaikan dulu syarat 1–4 dan capai Level 3 (250 XP) sebelum mengirim Kuis Kesiapan Mode Pro.',
      });
      return;
    }

    if (!allAnswered) {
      setQuizFeedback({
        type: 'err',
        text: en
          ? 'Please answer all 3 questions before submitting.'
          : 'Jawab semua 3 pertanyaan terlebih dahulu sebelum mengirim.',
      });
      return;
    }

    const wrongQuestions = PRO_READINESS_QUIZ.filter(
      (q) => answers[q.id] !== q.correctIndex
    );
    if (wrongQuestions.length > 0) {
      setQuizFeedback({
        type: 'err',
        text: en
          ? `${wrongQuestions.length} answer(s) need another look. Think about privacy, clean structure, and using real verified codes.`
          : `${wrongQuestions.length} jawaban masih kurang tepat. Ingat soal privasi Catatan Rahasia, kerapian judul, dan keamanan kode asli!`,
      });
      return;
    }

    markProQuizPassedAndUnlock();
    setRequestedExperienceMode('advanced', true);
    onModeChanged?.('advanced');
    triggerCelebration({
      title: en ? 'Mode Pro Unlocked!' : 'Mode Pro Terbuka!',
      subtitle: en
        ? 'You earned +50 XP and the Pro Graduate badge!'
        : 'Kamu meraih +50 XP dan Lencana Lulusan Mode Pro!',
      emoji: '🎓',
    });
    setQuizFeedback({
      type: 'ok',
      text: en
        ? 'All 3 answers are correct! Mode Pro is now unlocked and active.'
        : 'Semua 3 jawaban benar! Mode Pro sekarang sudah terbuka dan aktif.',
    });
  };

  const handleSwitchMode = (mode: 'newbie' | 'advanced') => {
    const applied = setRequestedExperienceMode(mode, proReadiness.proGateUnlocked);
    onModeChanged?.(applied);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pro-gate-title"
        className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden my-auto max-h-[90vh] flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-lg ml-accent-bg flex items-center justify-center shrink-0 mt-0.5">
              {proReadiness.proGateUnlocked ? (
                <Unlock className="w-4 h-4" />
              ) : (
                <GraduationCap className="w-4 h-4" />
              )}
            </div>
            <div>
              <h2
                id="pro-gate-title"
                className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white"
              >
                {proReadiness.proGateUnlocked
                  ? en
                    ? 'Mode Pro Unlocked — Choose Your Experience'
                    : 'Mode Pro Terbuka — Pilih Tampilan Kerja'
                  : en
                  ? 'Path to Mode Pro (5 Measured Requirements)'
                  : 'Jalur Menuju Mode Pro (5 Syarat Terukur)'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                {proReadiness.proGateUnlocked
                  ? en
                    ? 'You can switch freely between cozy Mode Easy and full Mode Pro anytime.'
                    : 'Kamu sudah siap dan bisa berpindah bebas antara Mode Easy dan Mode Pro kapan saja.'
                  : en
                  ? `Progress: ${proReadiness.passedCount}/5 requirements completed so Mode Pro stays fun instead of overwhelming.`
                  : `Progres: ${proReadiness.passedCount}/5 syarat terpenuhi supaya Mode Pro terasa seru dan tidak membingungkan.`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={en ? 'Close modal' : 'Tutup jendela'}
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors duration-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {proReadiness.proGateUnlocked && (
            <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/85 dark:bg-emerald-950/30 p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-950 dark:text-emerald-100 space-y-1">
                  <p className="font-bold">
                    {proReadiness.isDeveloperBypass && !proReadiness.allFiveMet
                      ? en
                        ? 'Developer Session Active (GitHub PAT / Worker Secret)'
                        : 'Sesi Pengembang Aktif (GitHub PAT / Worker Secret)'
                      : en
                      ? 'All 5 Mode Easy Milestones & Readiness Quiz Passed!'
                      : 'Semua 5 Syarat Mode Easy & Kuis Kesiapan Sudah Lulus!'}
                  </p>
                  <p className="opacity-90 leading-relaxed">
                    {en
                      ? 'Note: Inside Mode Pro, AdSense Monetization & Custom Scripts still remain safely locked until you verify real, non-dummy official codes (Gate 2).'
                      : 'Catatan: Di dalam Mode Pro, fitur AdSense & Custom Script tetap terkunci aman sampai kamu memasukkan bukti kode resmi yang valid (Gerbang Ke-2).'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleSwitchMode('newbie')}
                  className={`p-3 rounded-xl border text-left transition-colors duration-200 ${
                    !proModeActive
                      ? 'border-emerald-600 bg-white dark:bg-slate-900 ring-2 ring-emerald-500/30'
                      : 'border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 hover:bg-white dark:hover:bg-slate-900'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {en ? 'Mode Easy (Cozy & Visual)' : 'Mode Easy (Santai & Visual)'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {en
                      ? 'Clean blocks, live preview, streaks, and popularity milestones.'
                      : 'Blok visual, pratinjau langsung, streak, dan target pembaca.'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleSwitchMode('advanced')}
                  className={`p-3 rounded-xl border text-left transition-colors duration-200 ${
                    proModeActive
                      ? 'border-blue-600 bg-white dark:bg-slate-900 ring-2 ring-blue-500/30'
                      : 'border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/60 hover:bg-white dark:hover:bg-slate-900'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {en ? 'Mode Pro (Full Controls)' : 'Mode Pro (Kontrol Lengkap)'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {en
                      ? 'SEO Inspector, JSON-LD, Markdown, Import, Worker & AdSense.'
                      : 'Inspektor SEO, JSON-LD, Markdown penuh, Impor, Worker & AdSense.'}
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* 5 Parameter Pillars */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {en ? '5 Mastery Checkpoints' : '5 Parameter Kesiapan Terukur'}
            </h3>

            {proReadiness.pillars.map((pillar) => (
              <div
                key={pillar.id}
                className={`rounded-xl border p-3.5 space-y-2 transition-colors duration-200 ${
                  pillar.passed
                    ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/50 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {en ? pillar.titleEn : pillar.titleId}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                      {en ? pillar.summaryEn : pillar.summaryId}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 tabular-nums ${
                      pillar.passed
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {pillar.passed ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <span>{pillar.progressPct}%</span>
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-md bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-md transition-all duration-200 ${
                        pillar.passed ? 'bg-emerald-500' : 'ml-accent-bg'
                      }`}
                      style={{ width: `${pillar.progressPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 tabular-nums shrink-0">
                    {en ? pillar.currentLabelEn : pillar.currentLabelId}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* 3-Question Readiness Quiz */}
          {!proReadiness.proGateUnlocked && (
            <form
              onSubmit={handleSubmitQuiz}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-4 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 ml-accent-text shrink-0" />
                  <h3 className="text-sm font-display font-bold text-slate-900 dark:text-white">
                    {en ? 'Pro Readiness Mini-Quiz (3 Questions)' : 'Kuis Kesiapan Mode Pro (3 Soal)'}
                  </h3>
                </div>
                {!canTakeQuiz && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      {en
                        ? 'Finish checks 1–4 + Level 3 first'
                        : 'Selesaikan syarat 1–4 + Level 3 dulu'}
                    </span>
                  </span>
                )}
              </div>

              {quizFeedback && (
                <div
                  role={quizFeedback.type === 'err' ? 'alert' : 'status'}
                  className={`px-3.5 py-2.5 rounded-lg border text-xs font-medium ${
                    quizFeedback.type === 'err'
                      ? 'border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-300'
                      : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                  }`}
                >
                  {quizFeedback.text}
                </div>
              )}

              <div className="space-y-4">
                {PRO_READINESS_QUIZ.map((q, qIdx) => {
                  const opts = en ? q.optionsEn : q.optionsId;
                  return (
                    <fieldset key={q.id} className="space-y-2">
                      <legend className="text-xs font-bold text-slate-900 dark:text-white">
                        {qIdx + 1}. {en ? q.questionEn : q.questionId}
                      </legend>
                      <div className="space-y-1.5">
                        {opts.map((optText, oIdx) => {
                          const selected = answers[q.id] === oIdx;
                          return (
                            <label
                              key={oIdx}
                              className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors duration-200 ${
                                selected
                                  ? 'border-[var(--ml-accent)] bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-medium'
                                  : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-900'
                              }`}
                            >
                              <input
                                type="radio"
                                name={q.id}
                                checked={selected}
                                onChange={() => {
                                  setQuizFeedback(null);
                                  setAnswers((prev) => ({ ...prev, [q.id]: oIdx }));
                                }}
                                className="mt-0.5"
                              />
                              <span>{optText}</span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {canTakeQuiz
                    ? en
                      ? 'All milestones ready — pass this 3/3 quiz to unlock Mode Pro!'
                      : 'Semua syarat dasar siap — jawab benar 3/3 soal untuk membuka Mode Pro!'
                    : en
                    ? 'You can preview the questions now; submission unlocks once checks 1–4 & Level 3 are met.'
                    : 'Kamu bisa melihat soalnya sekarang; tombol buka kunci aktif setelah syarat 1–4 & Level 3 tercapai.'}
                </p>

                <button
                  type="submit"
                  disabled={!canTakeQuiz}
                  className="px-4 py-2 text-xs font-semibold rounded-lg ml-cta-btn disabled:opacity-50 min-h-[40px] transition-opacity duration-200"
                >
                  {en ? 'Unlock Mode Pro (+50 XP)' : 'Verifikasi & Buka Mode Pro (+50 XP)'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
