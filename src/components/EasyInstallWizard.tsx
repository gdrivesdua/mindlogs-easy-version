import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Globe,
  KeyRound,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  INSTALL_SCENARIOS,
  PREREQ_MODULES,
  buildAllowedOriginCsv,
  buildExpectedBlogUrl,
  createDefaultWizardState,
  generateStrongAdminSecret,
  generateWizardConfigJs,
  generateWranglerHelperScript,
  getScenarioById,
  getSchemaSqlSource,
  getWorkerJsSource,
  loadWizardState,
  resolveScenarioFromQuiz,
  runLiveInstallationDiagnostics,
  saveWizardState,
  type DiagnosticCheckItem,
  type InstallScenarioId,
  type SetupWizardPersistedState,
} from '../lib/setupWizard';

interface EasyInstallWizardProps {
  en: boolean;
  onOpenAdmin: () => void;
}

function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function EasyInstallWizard({ en, onOpenAdmin }: EasyInstallWizardProps) {
  const [state, setState] = useState<SetupWizardPersistedState>(() => loadWizardState());
  const [showAllScenarios, setShowAllScenarios] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [generatedSecret, setGeneratedSecret] = useState<string>(() =>
    generateStrongAdminSecret(36)
  );
  const [showCustomDomainGuide, setShowCustomDomainGuide] = useState(false);

  // Live diagnostics state
  const [diagRunning, setDiagRunning] = useState(false);
  const [diagResults, setDiagResults] = useState<DiagnosticCheckItem[] | null>(null);

  // Optional one-off GitHub PAT permission tester (never persisted)
  const [patTestInput, setPatTestInput] = useState('');
  const [patTesting, setPatTesting] = useState(false);
  const [patTestResult, setPatTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    saveWizardState(state);
  }, [state]);

  const scenario = useMemo(
    () => getScenarioById(state.selectedScenario),
    [state.selectedScenario]
  );

  const activeModules = useMemo(
    () => scenario.modules.map((id) => PREREQ_MODULES[id]),
    [scenario.modules]
  );

  const allStepIds = useMemo(
    () => activeModules.flatMap((m) => m.steps.map((s) => s.id)),
    [activeModules]
  );

  const completedCount = useMemo(
    () => allStepIds.filter((id) => state.completedStepIds.includes(id)).length,
    [allStepIds, state.completedStepIds]
  );

  const prereqPct =
    allStepIds.length > 0 ? Math.round((completedCount / allStepIds.length) * 100) : 0;

  const generatedConfigJs = useMemo(
    () => generateWizardConfigJs(state.selectedScenario, state.form, en ? 'en-US' : 'id-ID'),
    [en, state.form, state.selectedScenario]
  );

  const allowedOriginCsv = useMemo(
    () => buildAllowedOriginCsv(state.selectedScenario, state.form),
    [state.form, state.selectedScenario]
  );

  const expectedBlogUrl = useMemo(
    () => buildExpectedBlogUrl(state.selectedScenario, state.form),
    [state.form, state.selectedScenario]
  );

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const toggleStepDone = (stepId: string) => {
    setState((prev) => {
      const exists = prev.completedStepIds.includes(stepId);
      const nextCompleted = exists
        ? prev.completedStepIds.filter((s) => s !== stepId)
        : [...prev.completedStepIds, stepId];
      return { ...prev, completedStepIds: nextCompleted };
    });
  };

  const updateQuiz = (patch: Partial<SetupWizardPersistedState['quiz']>) => {
    setState((prev) => {
      const nextQuiz = { ...prev.quiz, ...patch };
      const resolved = resolveScenarioFromQuiz(nextQuiz);
      return {
        ...prev,
        quiz: nextQuiz,
        selectedScenario: resolved,
        domainPlatformHost:
          getScenarioById(resolved).usesCloudflarePages ? 'cloudflare-pages' : 'github-pages',
      };
    });
    setDiagResults(null);
  };

  const selectScenarioManually = (scenarioId: InstallScenarioId) => {
    setState((prev) => ({
      ...prev,
      selectedScenario: scenarioId,
      domainPlatformHost:
        getScenarioById(scenarioId).usesCloudflarePages ? 'cloudflare-pages' : 'github-pages',
    }));
    setDiagResults(null);
  };

  const updateForm = (patch: Partial<SetupWizardPersistedState['form']>) => {
    setState((prev) => ({
      ...prev,
      form: { ...prev.form, ...patch },
    }));
  };

  const setStage = (stage: 0 | 1 | 2 | 3) => {
    setState((prev) => ({ ...prev, activeStage: stage }));
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleResetWizard = () => {
    const fresh = createDefaultWizardState();
    setState(fresh);
    setDiagResults(null);
    setPatTestResult(null);
    setPatTestInput('');
  };

  const handleRunDiagnostics = async () => {
    setDiagRunning(true);
    try {
      const res = await runLiveInstallationDiagnostics(state.selectedScenario, state.form, en);
      setDiagResults(res);
    } finally {
      setDiagRunning(false);
    }
  };

  const handleTestGitHubPat = async () => {
    const token = patTestInput.trim();
    if (!token) {
      setPatTestResult({
        ok: false,
        message: en ? 'Paste your github_pat_... token first.' : 'Tempel dulu token github_pat_... kamu.',
      });
      return;
    }
    setPatTesting(true);
    setPatTestResult(null);
    try {
      const userRes = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
        },
      });
      if (!userRes.ok) {
        setPatTestResult({
          ok: false,
          message: en
            ? 'GitHub rejected this token. Check for typos or make sure it is not expired.'
            : 'Token ditolak oleh GitHub. Cek apakah ada huruf terpotong atau token sudah kedaluwarsa.',
        });
        return;
      }
      const userData = (await userRes.json()) as { login?: string };
      const owner = state.form.githubOwner.trim() || userData.login || '';
      const repo = state.form.githubRepo.trim() || 'mind-log';

      if (owner) {
        const repoRes = await fetch(
          `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'application/vnd.github+json',
            },
          }
        );
        if (!repoRes.ok) {
          setPatTestResult({
            ok: false,
            message: en
              ? `Token belongs to @${userData.login}, but could not access ${owner}/${repo}. Check "Only select repositories" in token settings.`
              : `Token valid milik @${userData.login}, tetapi belum bisa membuka repo ${owner}/${repo}. Pastikan repo itu sudah dipilih di pengaturan token.`,
          });
          return;
        }
        const repoData = (await repoRes.json()) as { permissions?: { push?: boolean } };
        if (repoData.permissions && repoData.permissions.push === false) {
          setPatTestResult({
            ok: false,
            message: en
              ? 'Token can read the repo, but cannot write yet! Set Repository permissions → Contents to "Read and write".'
              : 'Token baru bisa membaca, belum bisa menulis! Ubah izin Contents menjadi "Read and write" di GitHub.',
          });
          return;
        }
      }

      setPatTestResult({
        ok: true,
        message: en
          ? `Awesome! Token works for @${userData.login} and is ready to sign in to Writing Studio.`
          : `Mantap! Token milik @${userData.login} aktif dan siap dipakai masuk ke Ruang Tulis.`,
      });
    } catch {
      setPatTestResult({
        ok: false,
        message: en
          ? 'Could not reach GitHub API. Check your internet connection.'
          : 'Gagal menghubungi GitHub. Periksa koneksi internetmu.',
      });
    } finally {
      setPatTesting(false);
    }
  };

  const githubEditConfigUrl = useMemo(() => {
    const owner = state.form.githubOwner.trim();
    const repo = state.form.githubRepo.trim() || 'mind-log';
    if (!owner) return null;
    return `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/edit/main/public/config.js`;
  }, [state.form.githubOwner, state.form.githubRepo]);

  const stages = [
    { id: 0 as const, labelId: '1. Pilih Jalur', labelEn: '1. Choose Path' },
    { id: 1 as const, labelId: '2. Prasarana', labelEn: '2. Prerequisites' },
    { id: 2 as const, labelId: '3. File Config', labelEn: '3. Config File' },
    { id: 3 as const, labelId: '4. Cek & Terbit', labelEn: '4. Check & Launch' },
  ];

  return (
    <div className="space-y-6">
      {/* Stage Navigation Bar */}
      <div className="p-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5" role="tablist">
          {stages.map((st) => {
            const active = state.activeStage === st.id;
            return (
              <button
                key={st.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStage(st.id)}
                className={`px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors min-h-[44px] whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ml-accent)] ${
                  active
                    ? 'ml-cta-btn shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                }`}
              >
                {en ? st.labelEn : st.labelId}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Scenario Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 text-xs">
        <div className="min-w-0">
          <p className="font-display font-bold text-slate-900 dark:text-white truncate">
            {en ? scenario.titleEn : scenario.titleId}
          </p>
          <p className="text-slate-500 dark:text-slate-400 mt-0.5">
            {scenario.hostingLabel} · {scenario.storageLabel} ·{' '}
            <span className="tabular-nums">
              {completedCount}/{allStepIds.length} {en ? 'prereqs ready' : 'prasarana siap'}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetWizard}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium min-h-[38px]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{en ? 'Start Over' : 'Ulangi dari Awal'}</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* STAGE 0: 10-Second Quiz + Scenario Selector */}
      {/* ===================================================================== */}
      {state.activeStage === 0 && (
        <section className="space-y-6">
          <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 space-y-6">
            <div>
              <h2 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-white">
                {en
                  ? 'Pick Your Setup Path in 10 Seconds'
                  : 'Pilih Jalur Pasang Blog dalam 10 Detik'}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {en
                  ? 'Answer 2 quick questions so we hide the complicated options and only show what you actually need.'
                  : 'Jawab 2 pertanyaan ringan ini supaya kamu tidak pusing melihat pilihan teknis yang tidak perlu.'}
              </p>
            </div>

            {/* Question 1 */}
            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {en
                  ? '1. What website address do you want to use first?'
                  : '1. Mau pakai alamat website yang mana dulu?'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => updateQuiz({ domainChoice: 'free', hideGithubChoice: false })}
                  className={`text-left p-4 rounded-xl border transition-colors min-h-[44px] ${
                    !state.quiz.hideGithubChoice && state.quiz.domainChoice === 'free'
                      ? 'border-blue-600 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {en ? 'Free address (Recommended)' : 'Alamat gratis dulu (Direkomendasikan)'}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {en
                      ? 'Example: yourname.github.io — free, no credit card, instant start.'
                      : 'Contoh: namamu.github.io — gratis 100%, tanpa kartu bank, langsung mulai.'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => updateQuiz({ domainChoice: 'custom', hideGithubChoice: false })}
                  className={`text-left p-4 rounded-xl border transition-colors min-h-[44px] ${
                    !state.quiz.hideGithubChoice && state.quiz.domainChoice === 'custom'
                      ? 'border-blue-600 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {en
                      ? 'Fast Cloudflare CDN / Own Domain'
                      : 'Pakai Cloudflare cepat / punya domain sendiri'}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {en
                      ? 'Use namamu.pages.dev or your own .com / .web.id domain + Private repo.'
                      : 'Bisa pakai namamu.pages.dev atau domain .web.id/.com milikmu + repo Private.'}
                  </p>
                </button>
              </div>
            </div>

            {/* Question 2 */}
            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {en
                  ? '2. How simple do you want the setup to be?'
                  : '2. Seberapa simpel cara pasangnya yang kamu mau?'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => updateQuiz({ featureChoice: 'simple', hideGithubChoice: false })}
                  className={`text-left p-4 rounded-xl border transition-colors min-h-[44px] ${
                    !state.quiz.hideGithubChoice && state.quiz.featureChoice === 'simple'
                      ? 'border-blue-600 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {en ? 'Simplest (No Database Setup)' : 'Paling Simpel (Tanpa Setup Database)'}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {en
                      ? 'Stories save directly to GitHub. Secret locked blocks stay encrypted!'
                      : 'Cerita tersimpan rapi di GitHub. Blok tulisan rahasia tetap terenkripsi aman!'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => updateQuiz({ featureChoice: 'complete', hideGithubChoice: false })}
                  className={`text-left p-4 rounded-xl border transition-colors min-h-[44px] ${
                    !state.quiz.hideGithubChoice && state.quiz.featureChoice === 'complete'
                      ? 'border-blue-600 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {en ? 'Full Features (Cloudflare D1)' : 'Fitur Lengkap (Pakai Database D1)'}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    {en
                      ? 'Includes hidden drafts, reader stats, comments, and fast live theme saves.'
                      : 'Punya draft tersembunyi, statistik pembaca, komentar, & simpan tema instan.'}
                  </p>
                </button>
              </div>
            </div>

            {/* Optional Local Direct Upload toggle */}
            <label className="flex items-start gap-2.5 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/40 cursor-pointer">
              <input
                type="checkbox"
                checked={state.quiz.hideGithubChoice}
                onChange={(e) => updateQuiz({ hideGithubChoice: e.target.checked })}
                className="mt-0.5 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-600"
              />
              <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {en
                  ? 'I do not want a GitHub account at all — I have Node.js on a laptop and want to build & Direct Upload to Cloudflare (Model C).'
                  : 'Aku tidak mau pakai akun GitHub sama sekali — aku pakai laptop dengan Node.js dan mau Direct Upload ke Cloudflare (Model C).'}
              </span>
            </label>
          </div>

          {/* Recommended Result Box */}
          <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <p className="text-xs font-semibold ml-accent-text">
                  {en ? scenario.badgeEn : scenario.badgeId}
                </p>
                <h3 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-white">
                  {en ? scenario.titleEn : scenario.titleId}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {en ? scenario.subtitleEn : scenario.subtitleId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStage(1)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl ml-cta-btn min-h-[46px] whitespace-nowrap shrink-0"
              >
                <span>{en ? 'Start Prerequisites' : 'Mulai Siapkan Prasarana'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
              <div>
                <p className="text-slate-500 dark:text-slate-400">
                  {en ? 'Website Host' : 'Tempat Website'}
                </p>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {scenario.hostingLabel}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">
                  {en ? 'Story Storage' : 'Tempat Simpan Cerita'}
                </p>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                  {scenario.storageLabel}
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">
                  {en ? 'Cost & Blocks' : 'Biaya & Jumlah Langkah'}
                </p>
                <p className="font-semibold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {en ? scenario.costLabelEn : scenario.costLabelId} · {allStepIds.length}{' '}
                  {en ? 'steps' : 'langkah'}
                </p>
              </div>
            </div>
          </div>

          {/* Manual override for all 5 scenarios */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setShowAllScenarios((v) => !v)}
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-4"
            >
              {showAllScenarios
                ? en
                  ? 'Hide all 5 platform scenarios'
                  : 'Sembunyikan daftar 5 skenario platform'
                : en
                ? 'Or inspect and pick from all 5 platform scenarios directly'
                : 'Atau lihat dan pilih langsung dari 5 skenario platform'}
            </button>

            {showAllScenarios && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {INSTALL_SCENARIOS.map((item) => {
                  const selected = item.id === state.selectedScenario;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectScenarioManually(item.id)}
                      className={`text-left p-4 rounded-xl border transition-colors ${
                        selected
                          ? 'border-blue-600 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold ml-accent-text">
                          {en ? item.badgeEn : item.badgeId}
                        </span>
                        {selected && (
                          <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-sm font-display font-bold text-slate-900 dark:text-white mt-1">
                        {en ? item.titleEn : item.titleId}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {en ? item.subtitleEn : item.subtitleId}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* STAGE 1: Modular Prerequisite Blocks (Balok Prasarana) */}
      {/* ===================================================================== */}
      {state.activeStage === 1 && (
        <section className="space-y-6">
          {/* Progress header */}
          <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-display font-bold text-slate-900 dark:text-white">
                  {en
                    ? 'Step 2: Prepare Accounts & Tools (Prerequisites)'
                    : 'Tahap 2: Siapkan Tempat & Peralatan (Prasarana)'}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {en
                    ? 'Your checkboxes save automatically in this browser. Pause anytime while waiting for email verification or builds.'
                    : 'Centanganmu tersimpan otomatis di browser ini. Kamu boleh berhenti dulu saat menunggu verifikasi email lalu lanjut lagi nanti.'}
                </p>
              </div>
              <span className="text-sm font-display font-bold ml-accent-text tabular-nums">
                {prereqPct}% ({completedCount}/{allStepIds.length})
              </span>
            </div>

            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full ml-accent-bg transition-all duration-200"
                style={{ width: `${prereqPct}%` }}
              />
            </div>
          </div>

          {/* Render only modules required by selected scenario */}
          <div className="space-y-5">
            {activeModules.map((mod, modIdx) => {
              const modDoneCount = mod.steps.filter((s) =>
                state.completedStepIds.includes(s.id)
              ).length;
              const modAllDone = modDoneCount === mod.steps.length;

              return (
                <div
                  key={mod.id}
                  className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {en ? `Module ${modIdx + 1} of ${activeModules.length}` : `Modul ${modIdx + 1} dari ${activeModules.length}`}{' '}
                        · {en ? mod.sharedNoteEn : mod.sharedNoteId}
                      </p>
                      <h3 className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white mt-0.5">
                        {en ? mod.titleEn : mod.titleId}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {en ? mod.summaryEn : mod.summaryId}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums ${
                        modAllDone
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {modAllDone && <CheckCircle2 className="w-4 h-4" />}
                      <span>
                        {modDoneCount}/{mod.steps.length} {en ? 'done' : 'siap'}
                      </span>
                    </span>
                  </div>

                  {/* Steps inside module */}
                  <div className="space-y-4">
                    {mod.steps.map((step) => {
                      const done = state.completedStepIds.includes(step.id);
                      return (
                        <div
                          key={step.id}
                          className={`p-4 rounded-xl border transition-colors space-y-3 ${
                            done
                              ? 'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/40 dark:bg-emerald-950/20'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="space-y-1.5 flex-1">
                              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                                {en ? step.titleEn : step.titleId}
                              </h4>
                              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                {en ? step.detailEn : step.detailId}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleStepDone(step.id)}
                              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors min-h-[42px] whitespace-nowrap shrink-0 ${
                                done
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <Check className="w-4 h-4" />
                              <span>
                                {done
                                  ? en
                                    ? 'Ready'
                                    : 'Sudah Siap'
                                  : en
                                  ? 'Mark Ready'
                                  : 'Tandai Siap'}
                              </span>
                            </button>
                          </div>

                          {/* Patience note ("Pengukur Sabar") */}
                          {(step.patienceNoteId || step.patienceNoteEn) && (
                            <div className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900/70 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                              <Clock className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                              <span>
                                <strong>{en ? 'Patience Tip: ' : 'Pengukur Sabar: '}</strong>
                                {en ? step.patienceNoteEn : step.patienceNoteId}
                              </span>
                            </div>
                          )}

                          {/* Anti-mistake warning */}
                          {(step.warningId || step.warningEn) && (
                            <div className="flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200 bg-amber-50/90 dark:bg-amber-950/40 p-2.5 rounded-lg border border-amber-200 dark:border-amber-800/70">
                              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                              <span>{en ? step.warningEn : step.warningId}</span>
                            </div>
                          )}

                          {/* External deep-link */}
                          {step.externalUrl && (
                            <div>
                              <a
                                href={step.externalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[40px]"
                              >
                                <ExternalLink className="w-3.5 h-3.5 ml-accent-text" />
                                <span>
                                  {en
                                    ? step.externalLabelEn || 'Open Page'
                                    : step.externalLabelId || 'Buka Halaman'}
                                </span>
                              </a>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Special Inline Helper Tools for Balok D (D1 + Worker) */}
                  {mod.id === 'cloudflare-d1-worker' && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-4">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {en
                          ? '1-Click Ready Files & Secret Generator (So you never make a typo):'
                          : 'Alat Bantu 1-Klik (Supaya tidak salah salin kode atau lupa password):'}
                      </p>

                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleCopy('schema', getSchemaSqlSource())}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
                        >
                          {copiedId === 'schema' ? (
                            <Check className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Copy className="w-4 h-4 ml-accent-text" />
                          )}
                          <span>
                            {copiedId === 'schema'
                              ? en
                                ? 'schema.sql Copied!'
                                : 'schema.sql Disalin!'
                              : en
                              ? 'Copy schema.sql'
                              : 'Salin schema.sql'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => downloadTextFile('schema.sql', getSchemaSqlSource())}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
                        >
                          <Download className="w-4 h-4" />
                          <span>{en ? 'Download schema.sql' : 'Unduh schema.sql'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy('worker', getWorkerJsSource())}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
                        >
                          {copiedId === 'worker' ? (
                            <Check className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Copy className="w-4 h-4 ml-accent-text" />
                          )}
                          <span>
                            {copiedId === 'worker'
                              ? en
                                ? 'worker.js Copied!'
                                : 'worker.js Disalin!'
                              : en
                              ? 'Copy worker.js'
                              : 'Salin worker.js'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => downloadTextFile('worker.js', getWorkerJsSource())}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
                        >
                          <Download className="w-4 h-4" />
                          <span>{en ? 'Download worker.js' : 'Unduh worker.js'}</span>
                        </button>
                      </div>

                      {/* Random ADMIN_SECRET generator */}
                      <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                            <KeyRound className="w-3.5 h-3.5 ml-accent-text" />
                            <span>
                              {en
                                ? 'Random 36-char ADMIN_SECRET Generator'
                                : 'Generator Password ADMIN_SECRET Acak (36 Karakter)'}
                            </span>
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setGeneratedSecret(generateStrongAdminSecret(36))}
                              className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline"
                            >
                              {en ? 'Regenerate' : 'Acak Ulang'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopy('secret', generatedSecret)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg ml-cta-btn min-h-[34px]"
                            >
                              {copiedId === 'secret' ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {copiedId === 'secret'
                                  ? en
                                    ? 'Copied'
                                    : 'Tersalin'
                                  : en
                                  ? 'Copy'
                                  : 'Salin'}
                              </span>
                            </button>
                          </div>
                        </div>
                        <code className="block font-mono text-xs break-all p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 select-all">
                          {generatedSecret}
                        </code>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {en
                            ? 'Save this secret safely in your notes or password manager — it is only generated in your browser and never sent anywhere.'
                            : 'Simpan password ini di catatan amanmu. Password ini hanya dibuat di browsermu dan tidak dikirim ke mana pun.'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Helper script for Model C (Local Build + Direct Upload) */}
                  {mod.id === 'local-build-upload' && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {en
                          ? 'Optional for mentors/laptops: download a ready-to-run Wrangler helper script.'
                          : 'Opsional untuk mentor/laptop: unduh skrip bantu setup otomatis berbasis Wrangler CLI.'}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            'setup-mindlog.sh',
                            generateWranglerHelperScript(state.form)
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[40px]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{en ? 'Download setup-mindlog.sh' : 'Unduh setup-mindlog.sh'}</span>
                      </button>
                    </div>
                  )}

                  {/* Quick preview inside Balok H (worker-cors-sync) */}
                  {mod.id === 'worker-cors-sync' && (
                    <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {en
                            ? 'Your Computed ALLOWED_ORIGIN Value:'
                            : 'Nilai ALLOWED_ORIGIN Otomatis untuk Worker-mu:'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy('cors-inline', allowedOriginCsv)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg ml-cta-btn min-h-[34px]"
                        >
                          {copiedId === 'cors-inline' ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{copiedId === 'cors-inline' ? 'Tersalin' : 'Salin'}</span>
                        </button>
                      </div>
                      <code className="block font-mono text-xs break-all p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200">
                        {allowedOriginCsv}
                      </code>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {en
                          ? 'Fill your Pages URL or GitHub username in Step 3 so this value updates automatically.'
                          : 'Lengkapi username GitHub / URL Pages kamu di Tahap 3 supaya nilai di atas otomatis terisi tepat.'}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStage(0)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[44px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{en ? 'Change Path' : 'Ubah Jalur'}</span>
            </button>
            <button
              type="button"
              onClick={() => setStage(2)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl ml-cta-btn min-h-[44px]"
            >
              <span>{en ? 'Continue: Generate Config File' : 'Lanjut: Buat File Config'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* STAGE 2: Zero-Typo Config & ALLOWED_ORIGIN Generator */}
      {/* ===================================================================== */}
      {state.activeStage === 2 && (
        <section className="space-y-6">
          <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 space-y-5">
            <div>
              <h2 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-white">
                {en
                  ? 'Step 3: Fill Your Details & Download Ready Config'
                  : 'Tahap 3: Isi Data Singkat & Ambil File Config Siap Pakai'}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {en
                  ? 'No manual code editing needed. Fill in the simple fields below and copy/download your generated config.js.'
                  : 'Tidak perlu mengetik kode JavaScript manual. Isi kotak biasa di bawah ini, lalu salin atau unduh file config.js hasilnya.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {en ? 'Blog Name' : 'Nama Blogmu'}
                </label>
                <input
                  type="text"
                  value={state.form.blogTitle}
                  onChange={(e) => updateForm({ blogTitle: e.target.value })}
                  placeholder="Catatanku"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {en ? 'Your Writer Name' : 'Nama Penulis'}
                </label>
                <input
                  type="text"
                  value={state.form.authorName}
                  onChange={(e) => updateForm({ authorName: e.target.value })}
                  placeholder="Budi"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-[44px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {en ? 'Short Blog Slogan (Optional)' : 'Slogan Singkat Blog (Opsional)'}
                </label>
                <input
                  type="text"
                  value={state.form.blogSlogan}
                  onChange={(e) => updateForm({ blogSlogan: e.target.value })}
                  placeholder={en ? 'Stories, ideas, and daily notes' : 'Cerita, ide, dan catatan seruku'}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-[44px]"
                />
              </div>

              {scenario.usesGitHubRepo && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      {en ? 'Your GitHub Username' : 'Username GitHub Kamu'}
                    </label>
                    <input
                      type="text"
                      value={state.form.githubOwner}
                      onChange={(e) => updateForm({ githubOwner: e.target.value.trim() })}
                      placeholder="contoh: budi-kreatif"
                      className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-[44px]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      {en ? 'Forked Repository Name' : 'Nama Repo Hasil Fork'}
                    </label>
                    <input
                      type="text"
                      value={state.form.githubRepo}
                      onChange={(e) => updateForm({ githubRepo: e.target.value.trim() })}
                      placeholder="mind-log"
                      className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-[44px]"
                    />
                  </div>
                </>
              )}

              {scenario.usesD1 && (
                <div className={scenario.usesCloudflarePages ? '' : 'sm:col-span-2'}>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {en ? 'Cloudflare Worker URL' : 'Alamat URL Cloudflare Worker'}
                  </label>
                  <input
                    type="url"
                    value={state.form.workerUrl}
                    onChange={(e) => updateForm({ workerUrl: e.target.value })}
                    placeholder="https://mindlog-api.akunmu.workers.dev"
                    className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-[44px]"
                  />
                </div>
              )}

              {scenario.usesCloudflarePages && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {en ? 'Cloudflare Pages URL (*.pages.dev)' : 'Alamat Cloudflare Pages (*.pages.dev)'}
                  </label>
                  <input
                    type="url"
                    value={state.form.pagesUrl}
                    onChange={(e) => updateForm({ pagesUrl: e.target.value })}
                    placeholder="https://catatan-budi.pages.dev"
                    className="w-full px-3.5 py-2.5 text-sm font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-[44px]"
                  />
                </div>
              )}
            </div>

            {/* Security reminder */}
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/60 dark:bg-emerald-950/25 text-xs text-emerald-900 dark:text-emerald-200">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
              <span>
                {en
                  ? 'Safe by design: this generated config.js never contains passwords, ADMIN_SECRET, or GitHub tokens, so it is safe to commit.'
                  : 'Aman untuk diunggah: file config.js buatan wizard ini tidak berisi password, ADMIN_SECRET, ataupun token GitHub.'}
              </span>
            </div>
          </div>

          {/* Generated public/config.js Box */}
          <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  {scenario.usesD1
                    ? en
                      ? 'Generated public/config.js (6-Line D1 Bootstrap)'
                      : 'File public/config.js Siap Pakai (Bootstrap Singkat D1)'
                    : en
                    ? 'Generated public/config.js (GitHub Storage)'
                    : 'File public/config.js Siap Pakai (Penyimpanan GitHub)'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {scenario.usesLocalBuild
                    ? en
                      ? 'Save this into your local folder as public/config.js before running npm run build.'
                      : 'Simpan file ini ke dalam folder public/config.js di komputermu sebelum menjalankan npm run build.'
                    : en
                    ? 'Replace the entire content of public/config.js in your GitHub repository with this output, then click Commit changes.'
                    : 'Ganti seluruh isi file public/config.js di repo GitHub kamu dengan kode di bawah ini, lalu klik Commit changes.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy('configjs', generatedConfigJs)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-xl ml-cta-btn min-h-[42px]"
                >
                  {copiedId === 'configjs' ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>
                    {copiedId === 'configjs'
                      ? en
                        ? 'Copied!'
                        : 'Berhasil Disalin!'
                      : en
                      ? 'Copy config.js'
                      : 'Salin config.js'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => downloadTextFile('config.js', generatedConfigJs)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
                >
                  <Download className="w-4 h-4" />
                  <span>{en ? 'Download config.js' : 'Unduh config.js'}</span>
                </button>

                {githubEditConfigUrl && !scenario.usesLocalBuild && (
                  <a
                    href={githubEditConfigUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
                  >
                    <ExternalLink className="w-3.5 h-3.5 ml-accent-text" />
                    <span>{en ? 'Edit in GitHub' : 'Buka File di GitHub'}</span>
                  </a>
                )}
              </div>
            </div>

            <pre className="max-h-72 overflow-auto p-4 rounded-xl bg-slate-950 text-slate-100 text-xs font-mono leading-relaxed">
              <code>{generatedConfigJs}</code>
            </pre>
          </div>

          {/* D1 Extras: Clean ALLOWED_ORIGIN + Pages Env Var Alternative */}
          {scenario.usesD1 && (
            <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                    {en
                      ? 'Clean ALLOWED_ORIGIN for Worker (Anti-CORS Error)'
                      : 'Nilai ALLOWED_ORIGIN Bersih untuk Worker (Anti Error CORS)'}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    {en
                      ? 'Automatically removes trailing slashes and repo subpaths (like /mind-log) so Cloudflare Worker never blocks your blog.'
                      : 'Otomatis membuang garis miring dan nama repo di belakang (seperti /mind-log) supaya Worker tidak menolak akses blogmu.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('allowed-origin', allowedOriginCsv)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl ml-cta-btn min-h-[40px]"
                >
                  {copiedId === 'allowed-origin' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedId === 'allowed-origin'
                      ? en
                        ? 'Copied!'
                        : 'Tersalin!'
                      : en
                      ? 'Copy ALLOWED_ORIGIN'
                      : 'Salin ALLOWED_ORIGIN'}
                  </span>
                </button>
              </div>

              <code className="block font-mono text-xs sm:text-sm break-all p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100">
                {allowedOriginCsv}
              </code>

              {scenario.usesCloudflarePages && !scenario.usesLocalBuild && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {en
                      ? 'Alternative (Without editing GitHub config.js): Cloudflare Pages Environment Variables'
                      : 'Cara Alternatif (Tanpa edit config.js di GitHub): Environment Variables di Cloudflare Pages'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                      <span className="truncate">VITE_STORAGE_MODE = d1</span>
                      <button
                        type="button"
                        onClick={() => handleCopy('env-mode', 'd1')}
                        className="text-blue-600 dark:text-blue-400 font-sans font-semibold shrink-0"
                      >
                        {copiedId === 'env-mode' ? '✓' : en ? 'Copy' : 'Salin'}
                      </button>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                      <span className="truncate">
                        VITE_D1_WORKER_URL = {state.form.workerUrl || 'https://...workers.dev'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy('env-url', state.form.workerUrl.trim())}
                        className="text-blue-600 dark:text-blue-400 font-sans font-semibold shrink-0"
                      >
                        {copiedId === 'env-url' ? '✓' : en ? 'Copy' : 'Salin'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStage(1)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[44px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{en ? 'Back to Prerequisites' : 'Kembali ke Prasarana'}</span>
            </button>
            <button
              type="button"
              onClick={() => setStage(3)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl ml-cta-btn min-h-[44px]"
            >
              <span>{en ? 'Continue: Check & Launch' : 'Lanjut: Cek & Terbitkan'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* STAGE 3: Live Diagnostic Detective + Launch + Optional Custom Domain */}
      {/* ===================================================================== */}
      {state.activeStage === 3 && (
        <section className="space-y-6">
          {/* Live Error Detective */}
          <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-semibold ml-accent-text">
                  <Wrench className="w-4 h-4" />
                  <span>{en ? 'Automatic Error Detective' : 'Detektif Cek Error Otomatis'}</span>
                </div>
                <h2 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-white">
                  {en
                    ? 'Test Everything Before Your First Login'
                    : 'Tes Apakah Semua Pengaturan Sudah Nyambung'}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  {en
                    ? 'Click the button below to test your real GitHub repository, config.js safety, or Cloudflare Worker & D1 connection right from this browser.'
                    : 'Klik tombol di bawah untuk menguji repo GitHub, keamanan file config.js, atau sambungan Cloudflare Worker & D1 secara langsung.'}
                </p>
              </div>

              <button
                type="button"
                disabled={diagRunning}
                onClick={handleRunDiagnostics}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl ml-cta-btn min-h-[46px] disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 ${diagRunning ? 'animate-spin' : ''}`} />
                <span>
                  {diagRunning
                    ? en
                      ? 'Checking...'
                      : 'Sedang Mengecek...'
                    : en
                    ? 'Check My Setup Now'
                    : 'Periksa Instalasi Sekarang'}
                </span>
              </button>
            </div>

            {diagResults && (
              <div className="space-y-3">
                {diagResults.map((item) => (
                  <div
                    key={item.id}
                    className={`p-4 rounded-xl border space-y-1.5 ${
                      item.status === 'ok'
                        ? 'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/50 dark:bg-emerald-950/20'
                        : item.status === 'warn'
                        ? 'border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/25'
                        : 'border-red-200 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/25'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {item.status === 'ok' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : item.status === 'warn' ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                      )}
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        {en ? item.labelEn : item.labelId} ·{' '}
                        <span className="font-semibold">
                          {item.status === 'ok'
                            ? en
                              ? 'Passed'
                              : 'Berhasil'
                            : item.status === 'warn'
                            ? en
                              ? 'Needs Attention'
                              : 'Perlu Dicek'
                            : en
                            ? 'Not Ready'
                            : 'Belum Siap'}
                        </span>
                      </p>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                      {en ? item.messageEn : item.messageId}
                    </p>
                    {(item.fixHintId || item.fixHintEn) && (
                      <p className="text-xs font-medium text-slate-600 dark:text-slate-300 pt-1">
                        <strong>{en ? 'How to fix: ' : 'Cara perbaiki: '}</strong>
                        {en ? item.fixHintEn : item.fixHintId}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Optional GitHub PAT temporary tester (for GitHub storage paths) */}
            {scenario.storageMode === 'github' && (
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/40 space-y-3">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {en
                      ? 'Optional Check: Test Your GitHub Token Permission (Not Saved)'
                      : 'Tes Tambahan (Opsional): Uji Izin Token GitHub-mu (Tidak Disimpan)'}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    {en
                      ? 'Make sure your Fine-Grained PAT can actually write to your repo before going to your live blog.'
                      : 'Pastikan token github_pat_... milikmu benar-benar sudah punya izin tulis ke repo sebelum kamu membuka blog barumu.'}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="password"
                    value={patTestInput}
                    onChange={(e) => setPatTestInput(e.target.value)}
                    placeholder="github_pat_..."
                    className="flex-1 px-3.5 py-2 text-xs font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 min-h-[42px]"
                  />
                  <button
                    type="button"
                    disabled={patTesting}
                    onClick={handleTestGitHubPat}
                    className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[42px] whitespace-nowrap"
                  >
                    {patTesting
                      ? en
                        ? 'Testing...'
                        : 'Menguji...'
                      : en
                      ? 'Test Token'
                      : 'Uji Token'}
                  </button>
                </div>
                {patTestResult && (
                  <p
                    className={`text-xs font-medium flex items-center gap-1.5 ${
                      patTestResult.ok
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-700 dark:text-red-400'
                    }`}
                  >
                    {patTestResult.ok ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{patTestResult.message}</span>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Launch & First Login Card */}
          <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl ml-accent-soft-bg flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 ml-accent-text" />
              </div>
              <div className="space-y-1 flex-1">
                <h3 className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white">
                  {en ? 'Open Your New Blog & Write Your First Story!' : 'Buka Blog Barumu & Mulai Menulis!'}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {scenario.storageMode === 'github'
                    ? en
                      ? 'Open your new blog address below, click "Writing Studio" in the top-right corner, choose GitHub PAT, and paste your token to start writing.'
                      : 'Buka alamat blogmu di bawah, klik tombol "Ruang Tulis" di pojok kanan atas, lalu masuk menggunakan token GitHub PAT dari Tahap 2.'
                    : en
                    ? 'Open your new blog address below, click "Writing Studio" in the top-right corner, and enter the ADMIN_SECRET you set in your Cloudflare Worker.'
                    : 'Buka alamat blogmu di bawah, klik tombol "Ruang Tulis" di pojok kanan atas, lalu masuk menggunakan ADMIN_SECRET yang sudah kamu pasang di Cloudflare Worker.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800">
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {en ? 'Your Expected Blog Address:' : 'Perkiraan Alamat Blogmu:'}
                </p>
                <p className="text-sm font-mono font-semibold text-slate-900 dark:text-white truncate">
                  {expectedBlogUrl}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={expectedBlogUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl ml-cta-btn min-h-[42px]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{en ? 'Open My Blog' : 'Buka Blog Saya'}</span>
                </a>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[42px]"
                >
                  <span>{en ? 'Open Writing Studio Here' : 'Coba Ruang Tulis Di Sini'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Optional Next Mission: Custom Domain (Separated after free URL works) */}
          <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Globe className="w-5 h-5 ml-accent-text shrink-0" />
                <div>
                  <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                    {en
                      ? 'Optional Bonus: Connect Your Own Custom Domain Later'
                      : 'Misi Lanjutan Opsional: Pasang Nama Domain Sendiri'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {en
                      ? 'Only do this after your free blog URL above already works smoothly.'
                      : 'Lakukan bagian ini nanti saja setelah blogmu sudah berhasil jalan di alamat gratis di atas.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomDomainGuide((v) => !v)}
                className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[40px]"
              >
                {showCustomDomainGuide
                  ? en
                    ? 'Hide Domain Guide'
                    : 'Tutup Panduan Domain'
                  : en
                  ? 'Show Domain Guide'
                  : 'Buka Panduan Domain'}
              </button>
            </div>

            {showCustomDomainGuide && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      {en ? 'Where is your blog hosted?' : 'Blogmu di-host di mana?'}
                    </label>
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                      <button
                        type="button"
                        onClick={() =>
                          setState((p) => ({ ...p, domainPlatformHost: 'github-pages' }))
                        }
                        className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                          state.domainPlatformHost === 'github-pages'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        GitHub Pages
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setState((p) => ({ ...p, domainPlatformHost: 'cloudflare-pages' }))
                        }
                        className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                          state.domainPlatformHost === 'cloudflare-pages'
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Cloudflare Pages
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      {en ? 'Your Custom Domain' : 'Nama Domain Milikmu'}
                    </label>
                    <input
                      type="text"
                      value={state.form.customDomain}
                      onChange={(e) => updateForm({ customDomain: e.target.value })}
                      placeholder="contoh: catatanbudi.web.id"
                      className="w-full px-3.5 py-2 text-sm font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-[42px]"
                    />
                  </div>
                </div>

                {state.domainPlatformHost === 'github-pages' ? (
                  <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    <li>
                      {en
                        ? 'At your domain registrar (Namecheap, Rumahweb, etc.), point a CNAME record (for subdomain) to '
                        : 'Di panel tempat beli domain (Rumahweb, Niagahoster, dll.), buat CNAME (untuk subdomain) mengarah ke '}
                      <code className="font-mono text-xs">
                        {(state.form.githubOwner.trim() || 'username').toLowerCase()}.github.io
                      </code>
                      {en
                        ? ', or 4 A records (185.199.108.153 – 185.199.111.153) for a root domain.'
                        : ', atau 4 record A (185.199.108.153 – 185.199.111.153) untuk domain utama.'}
                    </li>
                    <li>
                      {en
                        ? 'In your GitHub repo → Settings → Pages → Custom domain, type your domain, click Save, and wait for "Enforce HTTPS" to become clickable.'
                        : 'Di repo GitHub → Settings → Pages → Custom domain, ketik domainmu, klik Save, lalu tunggu sampai centang "Enforce HTTPS" aktif.'}
                    </li>
                    {scenario.usesD1 && (
                      <li>
                        {en
                          ? 'Because you use D1, update ALLOWED_ORIGIN in your Cloudflare Worker with the new value below:'
                          : 'Karena kamu memakai D1, perbarui variabel ALLOWED_ORIGIN di Cloudflare Worker dengan nilai baru ini:'}{' '}
                        <code className="font-mono text-xs">{allowedOriginCsv}</code>
                      </li>
                    )}
                  </ol>
                ) : (
                  <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    <li>
                      {en
                        ? 'Add your domain to Cloudflare Dashboard → Websites → Add a domain (Free plan), then change your domain Nameservers at your registrar to the 2 Cloudflare Nameservers.'
                        : 'Daftarkan domainmu di Cloudflare Dashboard → Websites → Add a domain (paket Free), lalu ganti Nameserver di panel domainmu dengan 2 alamat Nameserver Cloudflare.'}
                    </li>
                    <li>
                      {en
                        ? 'Wait until domain status is Active (5–30 min), then open your Cloudflare Pages project (NOT Worker!) → Custom domains → Set up a custom domain.'
                        : 'Tunggu status domain menjadi Active (5–30 menit), lalu buka proyek Cloudflare Pages (BUKAN Worker!) → tab Custom domains → Set up a custom domain.'}
                    </li>
                    {scenario.usesD1 && (
                      <li>
                        {en
                          ? 'Update ALLOWED_ORIGIN in your Cloudflare Worker so your new custom domain is allowed:'
                          : 'Jangan lupa perbarui ALLOWED_ORIGIN di Worker supaya domain barumu diizinkan:'}{' '}
                        <code className="font-mono text-xs">{allowedOriginCsv}</code>
                      </li>
                    )}
                  </ol>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStage(2)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[44px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{en ? 'Back to Config File' : 'Kembali ke File Config'}</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
