import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckSquare,
  Copy,
  Download,
  Feather,
  FileText,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  IMPORT_MARKDOWN_TEMPLATE,
  IMPORT_MARKDOWN_TEMPLATE_EN,
} from '../lib/noteImporter';
import type { SiteLanguage } from '../types/note';

interface PromptBuilderDraft {
  var_akibat: string;
  var_maka: string;
  var_padahal: string;
  var_bahkan: string;
  var_tetapi: string;
  var_bahasa: string;
  var_proposaljudul: string;
  ruleFormatGuide: boolean;
  ruleSeoEeat: boolean;
  ruleNoH1: boolean;
  ruleSingleMdFile: boolean;
  humanTouchEnabled: boolean;
  humanFirstHandExp: boolean;
  humanAiCadence: boolean;
  humanClearStance: boolean;
  humanTypoEnabled: boolean;
  humanTypoMaxPerArticle: number;
}

interface PromptBuilderPanelProps {
  onBack: () => void;
  onOpenImport: () => void;
  language?: SiteLanguage;
  en: boolean;
}

const STORAGE_KEY = 'mindlog_prompt_builder_draft_v1';

const DEFAULT_DRAFT: PromptBuilderDraft = {
  var_akibat: '',
  var_maka: '',
  var_padahal: '',
  var_bahkan: '',
  var_tetapi: '',
  var_bahasa: 'Bahasa Indonesia',
  var_proposaljudul: '',
  ruleFormatGuide: true,
  ruleSeoEeat: true,
  ruleNoH1: true,
  ruleSingleMdFile: true,
  humanTouchEnabled: false,
  humanFirstHandExp: true,
  humanAiCadence: true,
  humanClearStance: true,
  humanTypoEnabled: true,
  humanTypoMaxPerArticle: 2,
};

const QUICK_LANGUAGES = ['Bahasa Indonesia', 'English', 'Basa Jawa', 'Bahasa Melayu'];

function clampTypoMax(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return 2;
  return Math.max(1, Math.min(5, Math.round(num)));
}

function loadSavedDraft(): PromptBuilderDraft {
  if (typeof window === 'undefined') return DEFAULT_DRAFT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DRAFT;
    const parsed = JSON.parse(raw) as Partial<PromptBuilderDraft> & {
      humanSentenceRhythm?: boolean;
      humanReflectiveTone?: boolean;
    };
    if (!parsed || typeof parsed !== 'object') return DEFAULT_DRAFT;
    return {
      var_akibat: typeof parsed.var_akibat === 'string' ? parsed.var_akibat : '',
      var_maka: typeof parsed.var_maka === 'string' ? parsed.var_maka : '',
      var_padahal: typeof parsed.var_padahal === 'string' ? parsed.var_padahal : '',
      var_bahkan: typeof parsed.var_bahkan === 'string' ? parsed.var_bahkan : '',
      var_tetapi: typeof parsed.var_tetapi === 'string' ? parsed.var_tetapi : '',
      var_bahasa:
        typeof parsed.var_bahasa === 'string' && parsed.var_bahasa.trim()
          ? parsed.var_bahasa
          : DEFAULT_DRAFT.var_bahasa,
      var_proposaljudul:
        typeof parsed.var_proposaljudul === 'string' ? parsed.var_proposaljudul : '',
      ruleFormatGuide:
        typeof parsed.ruleFormatGuide === 'boolean' ? parsed.ruleFormatGuide : true,
      ruleSeoEeat: typeof parsed.ruleSeoEeat === 'boolean' ? parsed.ruleSeoEeat : true,
      ruleNoH1: typeof parsed.ruleNoH1 === 'boolean' ? parsed.ruleNoH1 : true,
      ruleSingleMdFile:
        typeof parsed.ruleSingleMdFile === 'boolean' ? parsed.ruleSingleMdFile : true,
      humanTouchEnabled:
        typeof parsed.humanTouchEnabled === 'boolean' ? parsed.humanTouchEnabled : false,
      humanFirstHandExp:
        typeof parsed.humanFirstHandExp === 'boolean'
          ? parsed.humanFirstHandExp
          : typeof parsed.humanReflectiveTone === 'boolean'
          ? parsed.humanReflectiveTone
          : true,
      humanAiCadence:
        typeof parsed.humanAiCadence === 'boolean'
          ? parsed.humanAiCadence
          : typeof parsed.humanSentenceRhythm === 'boolean'
          ? parsed.humanSentenceRhythm
          : true,
      humanClearStance:
        typeof parsed.humanClearStance === 'boolean'
          ? parsed.humanClearStance
          : typeof parsed.humanReflectiveTone === 'boolean'
          ? parsed.humanReflectiveTone
          : true,
      humanTypoEnabled:
        typeof parsed.humanTypoEnabled === 'boolean' ? parsed.humanTypoEnabled : true,
      humanTypoMaxPerArticle: clampTypoMax(parsed.humanTypoMaxPerArticle),
    };
  } catch {
    return DEFAULT_DRAFT;
  }
}

async function copyTextWithFallback(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback di bawah
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export const PromptBuilderPanel: React.FC<PromptBuilderPanelProps> = ({
  onBack,
  onOpenImport,
  en,
}) => {
  const [draft, setDraft] = useState<PromptBuilderDraft>(() => loadSavedDraft());
  const [activeStep, setActiveStep] = useState<'all' | 1 | 2>('all');
  const [copiedStage, setCopiedStage] = useState<1 | 2 | null>(null);
  const [copyToast, setCopyToast] = useState<string | null>(null);

  const stage1Ref = useRef<HTMLElement | null>(null);
  const stage2Ref = useRef<HTMLElement | null>(null);
  const proposalStage2InputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // ignore storage quota errors
    }
  }, [draft]);

  const updateField = <K extends keyof PromptBuilderDraft>(
    key: K,
    value: PromptBuilderDraft[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const stage1Prompt = useMemo(() => {
    const akibat = draft.var_akibat.trim() || '[var_akibat]';
    const maka = draft.var_maka.trim() || '[var_maka]';
    const padahal = draft.var_padahal.trim() || '[var_padahal]';
    const bahkan = draft.var_bahkan.trim() || '[var_bahkan]';
    const tetapi = draft.var_tetapi.trim() || '[var_tetapi]';
    const bahasa = draft.var_bahasa.trim() || '[var_bahasa]';

    return [
      `Menurutmu akibat / dampak dari : ${akibat}`,
      `maka : ${maka}`,
      `Padahal, ${padahal},`,
      `bahkan ${bahkan}.`,
      '',
      `Tetapi, ${tetapi}.`,
      '',
      'Dari fenomena tersebut, coba buat dulu ide tema besarnya.',
      `Lalu buat 10 ide judul artikel yang terkait topik itu, dalam bahasa ${bahasa}, nanti aku pilah. Jangan bikin artikelnya dulu sebelum kusuruh.`,
    ].join('\n');
  }, [
    draft.var_akibat,
    draft.var_maka,
    draft.var_padahal,
    draft.var_bahkan,
    draft.var_tetapi,
    draft.var_bahasa,
  ]);

  const proposalTitleLines = useMemo(
    () =>
      draft.var_proposaljudul
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
    [draft.var_proposaljudul]
  );

  const stage2Prompt = useMemo(() => {
    const rawProposal = draft.var_proposaljudul.trim();
    const formattedProposal = !rawProposal
      ? '[var_proposaljudul]'
      : rawProposal.includes('\n')
      ? `\n${rawProposal}`
      : rawProposal;

    const lines: string[] = [];
    if (draft.ruleFormatGuide) {
      lines.push(
        'Saya sudah unggah file panduan format artikel yang ditetapkan oleh code pengimpor artikel.'
      );
    }

    lines.push(`Perintah buatmu, bikinkan artikel dari proposal judul-judul : ${formattedProposal},`);

    if (draft.ruleFormatGuide) {
      lines.push('dengan mematuhi pola format dari file .md yang saya unggah,');
    }

    if (draft.ruleSeoEeat && draft.ruleNoH1) {
      lines.push('dengan memperhatikan on-page SEO dan EEAT. Tidak perlu bikin tag H1.');
    } else if (draft.ruleSeoEeat) {
      lines.push('dengan memperhatikan on-page SEO dan EEAT.');
    } else if (draft.ruleNoH1) {
      lines.push('Tidak perlu bikin tag H1 di dalam isi artikel.');
    }

    if (draft.humanTouchEnabled) {
      const humanRules: string[] = [];
      const typoLimit = clampTypoMax(draft.humanTypoMaxPerArticle);

      if (draft.humanFirstHandExp) {
        humanRules.push(
          '- Pengalaman Nyata & Konteks Lokal (First-Hand Experience): gunakan detail konkret dan situasi sehari-hari yang familier (keluarga, kerja, keseharian sekitar) alih-alih contoh generik abstrak; akui pula keterbatasan atau trade-off (kapan sebuah cara berhasil, dan kapan cara yang sama justru gagal atau merepotkan).'
        );
      }

      if (draft.humanAiCadence) {
        humanRules.push(
          '- Pecah Pola "AI Cadence" (Ritme Kalimat & Transisi): campurkan kalimat pendek yang lugas dengan kalimat lebih panjang yang mengalir alami; hindari penumpukan frasa klise/robotik di awal paragraf ("Di era modern ini,", "Pada akhirnya,", "Selain itu,", "Tidak dapat dipungkiri") agar lompatan ke inti poin terasa natural; gunakan bahasa percakapan yang wajar dan membumi sesuai pembaca target.'
        );
      }

      if (draft.humanClearStance) {
        humanRules.push(
          '- Sudut Pandang & Sikap yang Jelas (Voice & Realitas Lapangan): ambil posisi atau keberpihakan argumen yang tegas dan beralasan (mana yang paling krusial), bukan sekadar merangkum pro-kontra secara datar; pertentangkan teori ideal dengan realitas di lapangan (selaras dengan alur kontras Akibat–Maka–Padahal–Bahkan–Tetapi dari Tahap 1).'
        );
      }

      if (draft.humanTypoEnabled) {
        humanRules.push(
          `- Luput 1 huruf (typo kecil manusiawi): selipkan maksimal ${typoLimit} kali per artikel secara wajar hanya pada kata umum di paragraf narasi.`
        );
      }

      if (humanRules.length > 0) {
        humanRules.push(
          '- Aturan Pengaman Kualitas (SEO & E-E-A-T): tetap jaga keakuratan dan struktur; JANGAN mengubah heading (H2/H3), istilah teknis/kode, angka/data, URL/tautan, nama merek, atau kata kunci utama (terutama saat menyelipkan luput 1 huruf), agar artikel tetap kredibel, rapi, dan terbaca wajar.'
        );
        lines.push('');
        lines.push('Tambahan Gaya Penulisan Humanis (Human Touch / Natural Imperfection):');
        lines.push(...humanRules);
      }
    }

    if (draft.ruleSingleMdFile) {
      lines.push(
        'Hasil kesemuanya taruh dalam 1 file .md , yang siap didownload dan nanti saya export ke code pengimpor artikle.'
      );
    }

    return lines.join('\n');
  }, [
    draft.var_proposaljudul,
    draft.ruleFormatGuide,
    draft.ruleSeoEeat,
    draft.ruleNoH1,
    draft.ruleSingleMdFile,
    draft.humanTouchEnabled,
    draft.humanFirstHandExp,
    draft.humanAiCadence,
    draft.humanClearStance,
    draft.humanTypoEnabled,
    draft.humanTypoMaxPerArticle,
  ]);

  const handleCopyPrompt = async (stage: 1 | 2) => {
    const text = stage === 1 ? stage1Prompt : stage2Prompt;
    const ok = await copyTextWithFallback(text);
    if (ok) {
      setCopiedStage(stage);
      setCopyToast(
        en
          ? `Stage ${stage} prompt copied to clipboard!`
          : `Prompt Tahap ${stage} berhasil disalin ke clipboard!`
      );
      window.setTimeout(() => {
        setCopiedStage((prev) => (prev === stage ? null : prev));
      }, 2200);
    }
  };

  const handleResetStage1 = () => {
    setDraft((prev) => ({
      ...prev,
      var_akibat: '',
      var_maka: '',
      var_padahal: '',
      var_bahkan: '',
      var_tetapi: '',
      var_bahasa: 'Bahasa Indonesia',
    }));
    setCopyToast(null);
  };

  const handleResetStage2 = () => {
    setDraft((prev) => ({
      ...prev,
      var_proposaljudul: '',
      ruleFormatGuide: true,
      ruleSeoEeat: true,
      ruleNoH1: true,
      ruleSingleMdFile: true,
      humanTouchEnabled: false,
      humanFirstHandExp: true,
      humanAiCadence: true,
      humanClearStance: true,
      humanTypoEnabled: true,
      humanTypoMaxPerArticle: 2,
    }));
    setCopyToast(null);
  };

  const handleSendToStage2 = () => {
    if (activeStep === 1) {
      setActiveStep(2);
    }
    window.setTimeout(() => {
      stage2Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      proposalStage2InputRef.current?.focus();
    }, 60);
  };

  const handleDownloadMdGuide = () => {
    const content = en ? IMPORT_MARKDOWN_TEMPLATE_EN : IMPORT_MARKDOWN_TEMPLATE;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'panduan-format-artikel-mindlog.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const stage1FilledCount = [
    draft.var_akibat,
    draft.var_maka,
    draft.var_padahal,
    draft.var_bahkan,
    draft.var_tetapi,
  ].filter((v) => v.trim().length > 0).length;

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{en ? 'Back to Notes' : 'Kembali ke Daftar Catatan'}</span>
            </button>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
              <Sparkles className="w-3 h-3" />
              <span>{en ? 'Auto-saved to Draft' : 'Tersimpan Otomatis Lokal'}</span>
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-display font-bold text-slate-900 dark:text-white pt-1">
            {en
              ? 'AI Prompt Builder — 2-Stage Article Workflow'
              : 'AI Prompt Builder — Mekanisme Pembuatan Artikel 2 Tahap'}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {en
              ? 'Compose a structured Stage 1 theme & 10-title ideation prompt, filter your preferred titles, then generate a clean single .md import prompt in Stage 2.'
              : 'Rangkai prompt ide tema & 10 judul berbasis argumen kontras di Tahap 1, pilah judul pilihan, lalu hasilkan prompt generasi artikel .md siap impor di Tahap 2.'}
          </p>
        </div>

        {/* View Stepper & Quick Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-1">
            {(
              [
                { id: 'all' as const, label: en ? 'Both Stages' : 'Semua Tahap' },
                { id: 1 as const, label: en ? 'Stage 1' : 'Tahap 1' },
                { id: 2 as const, label: en ? 'Stage 2' : 'Tahap 2' },
              ] as const
            ).map((stepItem) => (
              <button
                key={String(stepItem.id)}
                type="button"
                onClick={() => setActiveStep(stepItem.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  activeStep === stepItem.id
                    ? 'ml-accent-bg shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {stepItem.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleDownloadMdGuide}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={
              en
                ? 'Download sample .md guide format for the article importer'
                : 'Unduh file .md panduan format resmi code pengimpor artikel'
            }
          >
            <Download className="w-3.5 h-3.5 text-[var(--ml-accent-text)]" />
            <span>{en ? 'Download .md Guide' : 'Panduan Format .md'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg ml-cta-btn transition-opacity"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{en ? 'Open IMPORT' : 'Buka IMPORT'}</span>
          </button>
        </div>
      </div>

      {copyToast && (
        <div
          role="status"
          className="px-4 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35 text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2"
        >
          <span className="inline-flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{copyToast}</span>
          </span>
          <button
            type="button"
            onClick={() => setCopyToast(null)}
            className="text-[11px] underline underline-offset-2 opacity-80 hover:opacity-100"
          >
            {en ? 'Dismiss' : 'Tutup'}
          </button>
        </div>
      )}

      {/* TAHAP 1: PROPOSAL TEMA & 10 JUDUL */}
      {(activeStep === 'all' || activeStep === 1) && (
        <section
          ref={stage1Ref}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ml-accent-bg">
                  1
                </span>
                <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  {en
                    ? 'Stage 1 — Article Title Proposal Prompt Builder'
                    : 'Tahap 1 — Form Prompt Builder Proposal Judul Artikel'}
                </h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">
                  {stage1FilledCount}/5 {en ? 'vars' : 'variabel'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {en
                  ? 'Fill in the cause-and-contrast argument variables to generate a big theme idea and 10 article title proposals.'
                  : 'Isi 5 variabel argumen sebab-akibat & kontras serta bahasa output untuk meminta AI menyusun ide tema besar dan 10 ide judul artikel.'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleResetStage1}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{en ? 'Reset Stage 1' : 'Reset Tahap 1'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Column: 5 Variable Inputs + Language + var_proposaljudul */}
            <div className="lg:col-span-7 space-y-3.5">
              <div>
                <label
                  htmlFor="pb-var-akibat"
                  className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                >
                  <span>Akibat / Dampak dari</span>
                  <code className="text-[10px] font-mono text-slate-400">var_akibat</code>
                </label>
                <textarea
                  id="pb-var-akibat"
                  rows={2}
                  value={draft.var_akibat}
                  onChange={(e) => updateField('var_akibat', e.target.value)}
                  placeholder="Fenomena atau pemicu utama (misal: penggunaan gadget tanpa batas waktu pada anak usia dini)"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="pb-var-maka"
                  className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                >
                  <span>Maka</span>
                  <code className="text-[10px] font-mono text-slate-400">var_maka</code>
                </label>
                <textarea
                  id="pb-var-maka"
                  rows={2}
                  value={draft.var_maka}
                  onChange={(e) => updateField('var_maka', e.target.value)}
                  placeholder="Dampak langsung yang terjadi (misal: fokus belajar menurun dan emosi mudah meledak saat layar dimatikan)"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="pb-var-padahal"
                  className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                >
                  <span>Padahal</span>
                  <code className="text-[10px] font-mono text-slate-400">var_padahal</code>
                </label>
                <textarea
                  id="pb-var-padahal"
                  rows={2}
                  value={draft.var_padahal}
                  onChange={(e) => updateField('var_padahal', e.target.value)}
                  placeholder="Fakta/kondisi umum atau ekspektasi yang bertolak belakang (misal: masa kecil adalah periode emas membangun koneksi saraf dan empati)"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="pb-var-bahkan"
                  className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                >
                  <span>Bahkan</span>
                  <code className="text-[10px] font-mono text-slate-400">var_bahkan</code>
                </label>
                <textarea
                  id="pb-var-bahkan"
                  rows={2}
                  value={draft.var_bahkan}
                  onChange={(e) => updateField('var_bahkan', e.target.value)}
                  placeholder="Eskalasi atau kondisi ekstrem dari realitas tersebut (misal: obrolan hangat di meja makan keluarga pun tergantikan layar masing-masing)"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="pb-var-tetapi"
                  className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                >
                  <span>Tetapi</span>
                  <code className="text-[10px] font-mono text-slate-400">var_tetapi</code>
                </label>
                <textarea
                  id="pb-var-tetapi"
                  rows={2}
                  value={draft.var_tetapi}
                  onChange={(e) => updateField('var_tetapi', e.target.value)}
                  placeholder="Sudut pandang kontras, celah solusi, atau titik balik argumen (misal: teknologi tetap bermanfaat jika ada aturan screen time yang konsisten)"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="pb-var-bahasa"
                  className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                >
                  <span>Bahasa Output</span>
                  <code className="text-[10px] font-mono text-slate-400">var_bahasa</code>
                </label>
                <input
                  id="pb-var-bahasa"
                  type="text"
                  value={draft.var_bahasa}
                  onChange={(e) => updateField('var_bahasa', e.target.value)}
                  placeholder="Bahasa Indonesia"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                />
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  {QUICK_LANGUAGES.map((langOpt) => {
                    const active = draft.var_bahasa.trim().toLowerCase() === langOpt.toLowerCase();
                    return (
                      <button
                        key={langOpt}
                        type="button"
                        onClick={() => updateField('var_bahasa', langOpt)}
                        className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors ${
                          active
                            ? 'ml-accent-border bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {langOpt}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Live Prompt Preview Stage 1 + Proposal Judul Staging */}
            <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-display font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[var(--ml-accent-text)]" />
                    <span>{en ? 'Live Preview — Stage 1' : 'Live Preview Prompt Tahap 1'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyPrompt(1)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg ml-cta-btn transition-opacity"
                  >
                    {copiedStage === 1 ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copiedStage === 1
                        ? en
                          ? 'Copied!'
                          : 'Tersalin!'
                        : en
                        ? 'Copy Prompt'
                        : 'Salin Prompt'}
                    </span>
                  </button>
                </div>

                <pre className="whitespace-pre-wrap break-words text-xs font-mono leading-relaxed p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 max-h-[300px] overflow-y-auto">
                  {stage1Prompt}
                </pre>
              </div>

              {/* Bridging Input: var_proposaljudul */}
              <div className="rounded-xl border border-amber-200/90 dark:border-amber-800/60 bg-amber-50/75 dark:bg-amber-950/20 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="pb-var-proposaljudul-s1"
                    className="text-xs font-display font-bold text-amber-950 dark:text-amber-100"
                  >
                    {en
                      ? 'Selected Article Title(s) for Stage 2'
                      : 'Judul Terpilih dari Output Tahap 1'}
                  </label>
                  <code className="text-[10px] font-mono text-amber-800/80 dark:text-amber-300/80">
                    var_proposaljudul
                  </code>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  {en
                    ? 'Paste the selected title(s) from the AI response (one title per line). Automatically synced to Stage 2.'
                    : 'Tempel judul hasil pilahan Anda dari output AI Tahap 1 (bisa beberapa baris sekaligus). Otomatis tersimpan ke Tahap 2.'}
                </p>
                <textarea
                  id="pb-var-proposaljudul-s1"
                  rows={4}
                  value={draft.var_proposaljudul}
                  onChange={(e) => updateField('var_proposaljudul', e.target.value)}
                  placeholder={
                    '1. Judul Artikel Pertama\n2. Judul Artikel Kedua\n3. Judul Artikel Ketiga'
                  }
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-amber-300/80 dark:border-amber-800/70 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {proposalTitleLines.length}{' '}
                    {en ? 'title line(s) ready' : 'baris judul siap diproses'}
                  </span>
                  <button
                    type="button"
                    onClick={handleSendToStage2}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors"
                  >
                    <span>{en ? 'Use in Stage 2' : 'Lanjut ke Tahap 2'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAHAP 2: GENERASI ARTIKEL KE FILE .MD */}
      {(activeStep === 'all' || activeStep === 2) && (
        <section
          ref={stage2Ref}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ml-accent-bg">
                  2
                </span>
                <h3 className="text-base font-display font-bold text-slate-900 dark:text-white">
                  {en
                    ? 'Stage 2 — Article Generation Prompt Builder (Export .md)'
                    : 'Tahap 2 — Form Prompt Builder Generasi Artikel (Export .md)'}
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {en
                  ? 'Refine your chosen title(s), toggle technical checklists, and copy the Stage 2 prompt to generate a ready-to-import single .md file.'
                  : 'Tinjau atau edit daftar judul pilihan dari Tahap 1, pilih pengingat aturan teknis, lalu salin prompt Tahap 2 untuk menghasilkan 1 file .md siap impor.'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleResetStage2}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{en ? 'Reset Stage 2' : 'Reset Tahap 2'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Column: var_proposaljudul + Checklist Rules */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="pb-var-proposaljudul-s2"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    {en
                      ? 'Proposal Titles Input (Multi-line supported)'
                      : 'Input / Pratinjau Proposal Judul (Mendukung Multi-Baris)'}
                  </label>
                  <code className="text-[10px] font-mono text-slate-400">var_proposaljudul</code>
                </div>
                <textarea
                  ref={proposalStage2InputRef}
                  id="pb-var-proposaljudul-s2"
                  rows={5}
                  value={draft.var_proposaljudul}
                  onChange={(e) => updateField('var_proposaljudul', e.target.value)}
                  placeholder={
                    en
                      ? 'Enter one or more selected article titles (one per line)...'
                      : 'Masukkan satu atau beberapa judul terpilih dari Tahap 1 (satu judul per baris)...'
                  }
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                />
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {proposalTitleLines.length > 0
                    ? en
                      ? `${proposalTitleLines.length} title line(s) included in Stage 2 prompt.`
                      : `${proposalTitleLines.length} baris judul terdeteksi dan otomatis masuk ke prompt Tahap 2.`
                    : en
                    ? 'Tip: Fill this in Stage 1 or paste directly here.'
                    : 'Tip: Isi dari kolom hasil pilahan Tahap 1 atau ketik langsung di sini.'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-display font-bold text-slate-800 dark:text-slate-100">
                  <CheckSquare className="w-4 h-4 text-[var(--ml-accent-text)]" />
                  <span>
                    {en
                      ? 'Technical Rules Included in Prompt'
                      : 'Checklist Aturan Teknis (Otomatis Masuk ke Prompt)'}
                  </span>
                </div>

                <div className="space-y-2">
                  <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={draft.ruleFormatGuide}
                      onChange={(e) => updateField('ruleFormatGuide', e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-[var(--ml-accent)] focus:ring-[var(--ml-accent)]"
                    />
                    <span>
                      Mengacu pada file <code className="font-mono">.md</code> panduan format
                      pengimpor artikel yang diunggah pengguna.
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={draft.ruleSeoEeat}
                      onChange={(e) => updateField('ruleSeoEeat', e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-[var(--ml-accent)] focus:ring-[var(--ml-accent)]"
                    />
                    <span>
                      Menerapkan kaidah On-Page SEO dan E-E-A-T (Experience, Expertise,
                      Authoritativeness, Trustworthiness).
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={draft.ruleNoH1}
                      onChange={(e) => updateField('ruleNoH1', e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-[var(--ml-accent)] focus:ring-[var(--ml-accent)]"
                    />
                    <span>Tanpa tag H1 di dalam isi artikel.</span>
                  </label>

                  <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={draft.ruleSingleMdFile}
                      onChange={(e) => updateField('ruleSingleMdFile', e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-[var(--ml-accent)] focus:ring-[var(--ml-accent)]"
                    />
                    <span>
                      Menggabungkan seluruh artikel hasil generasi ke dalam satu file{' '}
                      <code className="font-mono">.md</code> tunggal yang siap diunduh untuk
                      diimpor ke code pengimpor artikel.
                    </span>
                  </label>
                </div>
              </div>

              {/* Sentuhan Humanis (Opsional) */}
              <div
                className={`rounded-xl border p-4 space-y-3 transition-colors ${
                  draft.humanTouchEnabled
                    ? 'border-amber-300 dark:border-amber-700/80 bg-amber-50/60 dark:bg-amber-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs font-display font-bold text-slate-900 dark:text-white">
                      <Feather className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span>
                        {en
                          ? 'Human Touch (Optional)'
                          : 'Sentuhan Humanis (Opsional)'}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded ${
                          draft.humanTouchEnabled
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {draft.humanTouchEnabled
                          ? en
                            ? 'Active in Prompt'
                            : 'Aktif di Prompt'
                          : en
                          ? 'Off'
                          : 'Nonaktif'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {en
                        ? 'Natural pacing, reflective perspective, and controlled human imperfection while keeping SEO & E-E-A-T intact.'
                        : 'Tambahkan ritme alami dan ketidaksempurnaan manusiawi terkontrol tanpa merusak SEO, fakta, atau struktur artikel.'}
                    </p>
                  </div>

                  {/* Main Toggle */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draft.humanTouchEnabled}
                    onClick={() => updateField('humanTouchEnabled', !draft.humanTouchEnabled)}
                    className="inline-flex items-center gap-2 shrink-0 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    <span
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                        draft.humanTouchEnabled
                          ? 'bg-amber-600 dark:bg-amber-500'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                          draft.humanTouchEnabled ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </span>
                    <span>
                      {en ? 'Enable Human Writing Style' : 'Aktifkan Gaya Penulisan Humanis'}
                    </span>
                  </button>
                </div>

                {draft.humanTouchEnabled && (
                  <div className="pt-2 border-t border-amber-200/80 dark:border-amber-800/50 space-y-3">
                    <div className="space-y-2.5">
                      {/* Pilar 1: Pengalaman Nyata & Konteks Lokal */}
                      <div className="rounded-lg border border-amber-200/70 dark:border-amber-800/50 bg-white/85 dark:bg-slate-900/70 p-3">
                        <label className="flex items-start gap-2.5 text-xs text-slate-800 dark:text-slate-200 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={draft.humanFirstHandExp}
                            onChange={(e) => updateField('humanFirstHandExp', e.target.checked)}
                            className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                          />
                          <div className="space-y-1">
                            <span className="font-semibold block">
                              1. Pengalaman Nyata &amp; Konteks Lokal (First-Hand Experience)
                            </span>
                            <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                              <li>
                                Gunakan detail konkret &amp; situasi sehari-hari yang familier (keluarga, kerja, keseharian sekitar) alih-alih contoh generik abstrak.
                              </li>
                              <li>
                                Akui keterbatasan atau <em>trade-off</em> (kapan sebuah cara berhasil, dan kapan cara yang sama justru gagal atau merepotkan).
                              </li>
                            </ul>
                          </div>
                        </label>
                      </div>

                      {/* Pilar 2: Pecah Pola "AI Cadence" */}
                      <div className="rounded-lg border border-amber-200/70 dark:border-amber-800/50 bg-white/85 dark:bg-slate-900/70 p-3">
                        <label className="flex items-start gap-2.5 text-xs text-slate-800 dark:text-slate-200 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={draft.humanAiCadence}
                            onChange={(e) => updateField('humanAiCadence', e.target.checked)}
                            className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                          />
                          <div className="space-y-1">
                            <span className="font-semibold block">
                              2. Pecah Pola &ldquo;AI Cadence&rdquo; (Ritme Kalimat &amp; Transisi)
                            </span>
                            <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                              <li>
                                Campurkan kalimat pendek yang lugas dengan kalimat lebih panjang yang mengalir alami.
                              </li>
                              <li>
                                Hindari penumpukan frasa klise/robotik di awal paragraf (&ldquo;Di era modern ini,&rdquo;, &ldquo;Pada akhirnya,&rdquo;, &ldquo;Selain itu,&rdquo;, &ldquo;Tidak dapat dipungkiri&rdquo;); biarkan lompatan ke inti poin terasa natural.
                              </li>
                              <li>
                                Gunakan bahasa percakapan yang wajar dan membumi sesuai pembaca target.
                              </li>
                            </ul>
                          </div>
                        </label>
                      </div>

                      {/* Pilar 3: Sudut Pandang & Sikap yang Jelas */}
                      <div className="rounded-lg border border-amber-200/70 dark:border-amber-800/50 bg-white/85 dark:bg-slate-900/70 p-3">
                        <label className="flex items-start gap-2.5 text-xs text-slate-800 dark:text-slate-200 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={draft.humanClearStance}
                            onChange={(e) => updateField('humanClearStance', e.target.checked)}
                            className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                          />
                          <div className="space-y-1">
                            <span className="font-semibold block">
                              3. Sudut Pandang &amp; Sikap yang Jelas (Voice &amp; Realitas Lapangan)
                            </span>
                            <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                              <li>
                                Ambil posisi atau keberpihakan argumen yang tegas dan beralasan (mana yang paling krusial), bukan sekadar merangkum pro-kontra secara datar.
                              </li>
                              <li>
                                Pertentangkan teori ideal dengan realitas di lapangan (selaras dengan alur kontras Akibat–Maka–Padahal–Bahkan–Tetapi dari Tahap 1).
                              </li>
                            </ul>
                          </div>
                        </label>
                      </div>

                      {/* 4. Luput 1 huruf (typo kecil manusiawi) */}
                      <div className="rounded-lg border border-amber-200/70 dark:border-amber-800/50 bg-white/85 dark:bg-slate-900/70 p-3 space-y-2">
                        <label className="flex items-start gap-2.5 text-xs text-slate-800 dark:text-slate-200 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={draft.humanTypoEnabled}
                            onChange={(e) => updateField('humanTypoEnabled', e.target.checked)}
                            className="mt-0.5 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                          />
                          <div className="space-y-0.5">
                            <span className="font-semibold block">
                              Luput 1 huruf (typo kecil manusiawi)
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                              Khusus pada kata umum di paragraf narasi (non-istilah teknis, non-merek) agar tidak mengganggu SEO maupun fakta.
                            </span>
                          </div>
                        </label>

                        {draft.humanTypoEnabled && (
                          <div className="pl-6 flex flex-wrap items-center gap-2">
                            <label
                              htmlFor="pb-human-typo-max"
                              className="text-[11px] font-medium text-slate-600 dark:text-slate-300"
                            >
                              Batas maksimal per artikel:
                            </label>
                            <div className="inline-flex items-center gap-1">
                              <input
                                id="pb-human-typo-max"
                                type="number"
                                min={1}
                                max={5}
                                value={draft.humanTypoMaxPerArticle}
                                onChange={(e) =>
                                  updateField(
                                    'humanTypoMaxPerArticle',
                                    clampTypoMax(e.target.value)
                                  )
                                }
                                className="w-16 px-2 py-1 text-xs font-mono text-center rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                              />
                              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                kali / artikel
                              </span>
                            </div>
                            <div className="inline-flex items-center gap-1">
                              {[1, 2, 3].map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => updateField('humanTypoMaxPerArticle', preset)}
                                  className={`px-2 py-0.5 text-[11px] font-mono rounded border transition-colors ${
                                    draft.humanTypoMaxPerArticle === preset
                                      ? 'border-amber-500 bg-amber-600 text-white'
                                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  {preset}x
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Aturan Pengaman Kualitas */}
                    <div className="rounded-lg border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/25 p-3 flex items-start gap-2 text-[11px] text-emerald-900 dark:text-emerald-200 leading-relaxed">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <strong className="font-semibold block">
                          Pengaman Kualitas SEO &amp; E-E-A-T Aktif:
                        </strong>
                        <span>
                          Heading (H2/H3), istilah teknis/kode, angka/data, URL/tautan, nama merek, dan kata kunci utama dikecualikan dari luput huruf agar artikel tetap kredibel dan aman di mesin pencari.
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Live Prompt Preview Stage 2 */}
            <div className="lg:col-span-5 space-y-3 lg:sticky lg:top-20">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-display font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[var(--ml-accent-text)]" />
                    <span>{en ? 'Live Preview — Stage 2' : 'Live Preview Prompt Tahap 2'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyPrompt(2)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg ml-cta-btn transition-opacity"
                  >
                    {copiedStage === 2 ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copiedStage === 2
                        ? en
                          ? 'Copied!'
                          : 'Tersalin!'
                        : en
                        ? 'Copy Prompt'
                        : 'Salin Prompt'}
                    </span>
                  </button>
                </div>

                <pre className="whitespace-pre-wrap break-words text-xs font-mono leading-relaxed p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 max-h-[340px] overflow-y-auto">
                  {stage2Prompt}
                </pre>

                <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <span>
                    {en
                      ? 'Upload the .md format guide with this prompt, then download and import the output.'
                      : 'Unggah file panduan .md bersama prompt ini, lalu impor file .md hasilnya.'}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenImport}
                    className="inline-flex items-center gap-1 font-semibold ml-accent-text hover:underline"
                  >
                    <Upload className="w-3 h-3" />
                    <span>{en ? 'Go to Importer' : 'Ke Pengimpor Artikel'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
