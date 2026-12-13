import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckSquare,
  Clock,
  Copy,
  Download,
  Edit3,
  Feather,
  FileText,
  PenTool,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  IMPORT_MARKDOWN_TEMPLATE,
  IMPORT_MARKDOWN_TEMPLATE_EN,
} from '../lib/noteImporter';
import type { Note, SiteLanguage } from '../types/note';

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
  columnistBriefEnabled: boolean;
  var_bidang: string;
  var_target_reader1: string;
  var_target_reader2: string;
  var_topic: string;
  var_A: string;
  var_B: string;
  var_berbagai_segi_vital: string;
  columnistIncludeAntiCadence: boolean;
  columnistIncludeStructure: boolean;
  stage3DraftText: string;
  stage3RuleDeepen: boolean;
  stage3RuleRhythm: boolean;
  stage3RuleCleanAi: boolean;
  stage3RulePreserveFacts: boolean;
  stage3ActionPrimary: string;
  stage3ActionSecondary: string;
  stage3Tones: string[];
  stage3Persona: string;
  stage3Expertise: string;
  stage3AddBullets: boolean;
  stage3BulletsStyle: string;
  stage3AddTable: boolean;
  stage3TableStyle: string;
  stage3AddQuotes: boolean;
  stage3QuoteStyle: string;
  stage3AddImage: boolean;
  stage3ImageSize: 'kecil' | 'sedang' | 'thumbnail';
  stage3ImageSourceRule: string;
  stage3OutputFormat: 'markdown' | 'plain text' | 'html';
  stage3DirectCopyNoWrapper: boolean;
  stage3SelectedNoteSlug: string;
  stage3RecentNoteSlugs: string[];
}

export interface Stage3PolishRequest {
  nonce: number;
  title: string;
  contentMd: string;
  slug?: string;
  fromEditor?: boolean;
}

interface PromptBuilderPanelProps {
  onBack: () => void;
  onBackToEditor?: () => void;
  onOpenNoteInEditor?: (note: Note) => void;
  onOpenImport: () => void;
  stage3Preset?: Stage3PolishRequest | null;
  notes?: Note[];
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
  columnistBriefEnabled: true,
  var_bidang: '',
  var_target_reader1: '',
  var_target_reader2: '',
  var_topic: '',
  var_A: '',
  var_B: '',
  var_berbagai_segi_vital: '',
  columnistIncludeAntiCadence: true,
  columnistIncludeStructure: true,
  stage3DraftText: '',
  stage3RuleDeepen: true,
  stage3RuleRhythm: true,
  stage3RuleCleanAi: true,
  stage3RulePreserveFacts: true,
  stage3ActionPrimary: 'Sunting ulang',
  stage3ActionSecondary: 'kembangkan',
  stage3Tones: ['hidup', 'bernas', 'natural'],
  stage3Persona: 'editor',
  stage3Expertise: 'pendidikan dasar',
  stage3AddBullets: true,
  stage3BulletsStyle: 'point-point',
  stage3AddTable: true,
  stage3TableStyle: 'tabel',
  stage3AddQuotes: true,
  stage3QuoteStyle: 'quotes/highlight',
  stage3AddImage: true,
  stage3ImageSize: 'kecil',
  stage3ImageSourceRule: 'boleh hanya url dari luar website',
  stage3OutputFormat: 'markdown',
  stage3DirectCopyNoWrapper: true,
  stage3SelectedNoteSlug: '',
  stage3RecentNoteSlugs: [],
};

const QUICK_LANGUAGES = ['Bahasa Indonesia', 'English', 'Basa Jawa', 'Bahasa Melayu'];

const STAGE3_ACTION_PRIMARY_OPTIONS = [
  'Sunting ulang',
  'Perbaiki alur',
  'Rombak struktur',
  'Ringkas & rapikan',
  'Audit & poles',
];

const STAGE3_ACTION_SECONDARY_OPTIONS = [
  { value: 'kembangkan', labelId: 'dan kembangkan', labelEn: 'and expand' },
  { value: 'perdalam argumennya', labelId: 'dan perdalam argumennya', labelEn: 'and deepen arguments' },
  { value: 'perkaya contoh nyatanya', labelId: 'dan perkaya contoh nyatanya', labelEn: 'and enrich real examples' },
  { value: 'pertajam sudut pandangnya', labelId: 'dan pertajam sudut pandangnya', labelEn: 'and sharpen perspective' },
  { value: '', labelId: 'tanpa pengembangan tambahan', labelEn: 'without extra expansion' },
];

const STAGE3_TONE_OPTIONS = [
  'hidup',
  'bernas',
  'natural',
  'mengalir',
  'empatik',
  'kritis',
  'ringkas',
  'persuasif',
  'informatif',
];

const STAGE3_PERSONA_OPTIONS = [
  'editor',
  'kolumnis',
  'jurnalis',
  'praktisi',
  'penulis esai',
  'mentor',
];

const STAGE3_QUICK_EXPERTISE = [
  'pendidikan dasar',
  'parenting & keluarga',
  'teknologi & software',
  'keuangan pribadi',
  'kesehatan',
  'bisnis & UMKM',
  'literasi digital',
];

const STAGE3_IMAGE_SOURCE_OPTIONS = [
  'boleh hanya url dari luar website',
  'gunakan URL gambar berlisensi bebas (Wikimedia/Unsplash) yang relevan',
  'cukup beri saran penempatan & deskripsi gambar (tanpa URL acak)',
];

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
      columnistBriefEnabled:
        typeof parsed.columnistBriefEnabled === 'boolean' ? parsed.columnistBriefEnabled : true,
      var_bidang: typeof parsed.var_bidang === 'string' ? parsed.var_bidang : '',
      var_target_reader1:
        typeof parsed.var_target_reader1 === 'string' ? parsed.var_target_reader1 : '',
      var_target_reader2:
        typeof parsed.var_target_reader2 === 'string' ? parsed.var_target_reader2 : '',
      var_topic: typeof parsed.var_topic === 'string' ? parsed.var_topic : '',
      var_A: typeof parsed.var_A === 'string' ? parsed.var_A : '',
      var_B: typeof parsed.var_B === 'string' ? parsed.var_B : '',
      var_berbagai_segi_vital:
        typeof parsed.var_berbagai_segi_vital === 'string'
          ? parsed.var_berbagai_segi_vital
          : '',
      columnistIncludeAntiCadence:
        typeof parsed.columnistIncludeAntiCadence === 'boolean'
          ? parsed.columnistIncludeAntiCadence
          : true,
      columnistIncludeStructure:
        typeof parsed.columnistIncludeStructure === 'boolean'
          ? parsed.columnistIncludeStructure
          : true,
      stage3DraftText:
        typeof parsed.stage3DraftText === 'string' ? parsed.stage3DraftText : '',
      stage3RuleDeepen:
        typeof parsed.stage3RuleDeepen === 'boolean' ? parsed.stage3RuleDeepen : true,
      stage3RuleRhythm:
        typeof parsed.stage3RuleRhythm === 'boolean' ? parsed.stage3RuleRhythm : true,
      stage3RuleCleanAi:
        typeof parsed.stage3RuleCleanAi === 'boolean' ? parsed.stage3RuleCleanAi : true,
      stage3RulePreserveFacts:
        typeof parsed.stage3RulePreserveFacts === 'boolean'
          ? parsed.stage3RulePreserveFacts
          : true,
      stage3ActionPrimary:
        typeof parsed.stage3ActionPrimary === 'string' && parsed.stage3ActionPrimary.trim()
          ? parsed.stage3ActionPrimary
          : DEFAULT_DRAFT.stage3ActionPrimary,
      stage3ActionSecondary:
        typeof parsed.stage3ActionSecondary === 'string'
          ? parsed.stage3ActionSecondary
          : DEFAULT_DRAFT.stage3ActionSecondary,
      stage3Tones:
        Array.isArray(parsed.stage3Tones) && parsed.stage3Tones.length > 0
          ? parsed.stage3Tones.filter((t): t is string => typeof t === 'string' && Boolean(t.trim()))
          : DEFAULT_DRAFT.stage3Tones,
      stage3Persona:
        typeof parsed.stage3Persona === 'string' && parsed.stage3Persona.trim()
          ? parsed.stage3Persona
          : DEFAULT_DRAFT.stage3Persona,
      stage3Expertise:
        typeof parsed.stage3Expertise === 'string'
          ? parsed.stage3Expertise
          : DEFAULT_DRAFT.stage3Expertise,
      stage3AddBullets:
        typeof parsed.stage3AddBullets === 'boolean'
          ? parsed.stage3AddBullets
          : DEFAULT_DRAFT.stage3AddBullets,
      stage3BulletsStyle:
        typeof parsed.stage3BulletsStyle === 'string' && parsed.stage3BulletsStyle.trim()
          ? parsed.stage3BulletsStyle
          : DEFAULT_DRAFT.stage3BulletsStyle,
      stage3AddTable:
        typeof parsed.stage3AddTable === 'boolean'
          ? parsed.stage3AddTable
          : DEFAULT_DRAFT.stage3AddTable,
      stage3TableStyle:
        typeof parsed.stage3TableStyle === 'string' && parsed.stage3TableStyle.trim()
          ? parsed.stage3TableStyle
          : DEFAULT_DRAFT.stage3TableStyle,
      stage3AddQuotes:
        typeof parsed.stage3AddQuotes === 'boolean'
          ? parsed.stage3AddQuotes
          : DEFAULT_DRAFT.stage3AddQuotes,
      stage3QuoteStyle:
        typeof parsed.stage3QuoteStyle === 'string' && parsed.stage3QuoteStyle.trim()
          ? parsed.stage3QuoteStyle
          : DEFAULT_DRAFT.stage3QuoteStyle,
      stage3AddImage:
        typeof parsed.stage3AddImage === 'boolean'
          ? parsed.stage3AddImage
          : DEFAULT_DRAFT.stage3AddImage,
      stage3ImageSize:
        parsed.stage3ImageSize === 'sedang' || parsed.stage3ImageSize === 'thumbnail'
          ? parsed.stage3ImageSize
          : 'kecil',
      stage3ImageSourceRule:
        typeof parsed.stage3ImageSourceRule === 'string' && parsed.stage3ImageSourceRule.trim()
          ? parsed.stage3ImageSourceRule
          : DEFAULT_DRAFT.stage3ImageSourceRule,
      stage3OutputFormat:
        parsed.stage3OutputFormat === 'plain text' || parsed.stage3OutputFormat === 'html'
          ? parsed.stage3OutputFormat
          : 'markdown',
      stage3DirectCopyNoWrapper:
        typeof parsed.stage3DirectCopyNoWrapper === 'boolean'
          ? parsed.stage3DirectCopyNoWrapper
          : DEFAULT_DRAFT.stage3DirectCopyNoWrapper,
      stage3SelectedNoteSlug:
        typeof parsed.stage3SelectedNoteSlug === 'string'
          ? parsed.stage3SelectedNoteSlug.trim()
          : '',
      stage3RecentNoteSlugs: Array.isArray(parsed.stage3RecentNoteSlugs)
        ? Array.from(
            new Set(
              parsed.stage3RecentNoteSlugs
                .filter((s): s is string => typeof s === 'string' && Boolean(s.trim()))
                .map((s) => s.trim())
            )
          ).slice(0, 8)
        : [],
    };
  } catch {
    return DEFAULT_DRAFT;
  }
}

function pushStage3RecentSlug(prevList: string[], slug: string): string[] {
  const clean = slug.trim();
  if (!clean) return prevList;
  return [clean, ...prevList.filter((item) => item !== clean)].slice(0, 8);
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
  onBackToEditor,
  onOpenNoteInEditor,
  onOpenImport,
  stage3Preset = null,
  notes = [],
  en,
}) => {
  const [draft, setDraft] = useState<PromptBuilderDraft>(() => loadSavedDraft());
  const [activeStep, setActiveStep] = useState<'all' | 1 | 2 | 3>(() =>
    stage3Preset ? 3 : 'all'
  );
  const [copiedStage, setCopiedStage] = useState<1 | 2 | 3 | null>(null);
  const [copyToast, setCopyToast] = useState<string | null>(null);
  const [selectedNoteSlug, setSelectedNoteSlug] = useState<string>(
    () => stage3Preset?.slug || loadSavedDraft().stage3SelectedNoteSlug || ''
  );
  const [stage3NoteQuery, setStage3NoteQuery] = useState('');
  const [stage3StatusFilter, setStage3StatusFilter] = useState<'all' | 'draft' | 'published'>('all');

  const stage1Ref = useRef<HTMLElement | null>(null);
  const stage2Ref = useRef<HTMLElement | null>(null);
  const stage3Ref = useRef<HTMLElement | null>(null);
  const proposalStage2InputRef = useRef<HTMLTextAreaElement | null>(null);
  const stage3TextInputRef = useRef<HTMLTextAreaElement | null>(null);
  const lastAppliedPresetNonceRef = useRef<number | null>(null);

  useEffect(() => {
    if (!stage3Preset) return;
    if (lastAppliedPresetNonceRef.current === stage3Preset.nonce) return;
    lastAppliedPresetNonceRef.current = stage3Preset.nonce;

    const textWithTitle = stage3Preset.title.trim()
      ? `${stage3Preset.title.trim()}\n\n${stage3Preset.contentMd || ''}`.trim()
      : stage3Preset.contentMd || '';
    const presetSlug = (stage3Preset.slug || '').trim();

    setDraft((prev) => ({
      ...prev,
      stage3DraftText: textWithTitle,
      stage3SelectedNoteSlug: presetSlug,
      stage3RecentNoteSlugs: pushStage3RecentSlug(prev.stage3RecentNoteSlugs, presetSlug),
    }));
    setSelectedNoteSlug(presetSlug);
    setActiveStep(3);

    const timer = window.setTimeout(() => {
      stage3Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      stage3TextInputRef.current?.focus();
    }, 90);
    return () => window.clearTimeout(timer);
  }, [stage3Preset]);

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

    if (draft.columnistBriefEnabled) {
      const bidang = draft.var_bidang.trim() || '[var_bidang]';
      const bahasa = draft.var_bahasa.trim() || '[var_bahasa]';
      const reader1 = draft.var_target_reader1.trim() || '[var_target_reader1]';
      const reader2 = draft.var_target_reader2.trim() || '[var_target_reader2]';
      const topic =
        draft.var_topic.trim() ||
        '[var_topic : masukkan topik, misal: memilih SMA umum vs. SMK strategis di era AI]';
      const sideA = draft.var_A.trim() || '[var_A]';
      const sideB = draft.var_B.trim() || '[var_B]';
      const segiVital = draft.var_berbagai_segi_vital.trim() || '[var_berbagai_segi_vital]';

      lines.push('');
      lines.push(
        `Tulis sebagai kolumnis bidang ${bidang} yang realistis, empatik, dan tajam—bukan motivator klise atau ensiklopedia kaku. Gunakan bahasa ${bahasa} yang luwes, jernih, dan membumi untuk ${reader1} serta pembaca ${reader2}.`
      );
      lines.push('');
      lines.push('Konteks & Sudut Pandang:');
      lines.push(`Bahas topik: ${topic}.`);
      lines.push(
        `Jangan beri jawaban hitam-putih yang simplistis. Tunjukkan paradoks dan trade-off nyata: kapan ${sideA} unggul, kapan ${sideB} lebih masuk akal, dan apa jebakan tersembunyi di masing-masing pilihan ${segiVital}`
      );

      if (draft.columnistIncludeAntiCadence) {
        lines.push('');
        lines.push('Aturan Gaya & Ritme (Anti-"AI Cadence"):');
        lines.push(
          '- Panjang target sekitar 900–1.100 kata agar setiap klaim punya penjelasan konkret, bukan sekadar daftar poin dangkal.'
        );
        lines.push(
          '- Variasikan panjang kalimat secara alami: selingi kalimat analitis yang agak panjang dengan kalimat pendek yang lugas untuk memberi napas baca.'
        );
        lines.push(
          '- Dilarang keras membuka paragraf dengan transisi klise seperti "Di era modern ini,", "Tidak dapat dipungkiri,", "Seiring perkembangan zaman,", "Pada akhirnya,", atau "Selain itu,".'
        );
        lines.push(
          '- Sisipkan 1–2 skenario atau situasi sehari-hari yang konkret (misalnya dinamika diskusi keluarga, tekanan biaya, atau perbedaan cara belajar anak) tanpa mengarang data statistik palsu.'
        );
        lines.push(
          '- Akui keterbatasan atau ketidakpastian di lapangan secara jujur agar tulisan terasa matang dan manusiawi.'
        );
      }

      if (draft.columnistIncludeStructure) {
        lines.push('');
        lines.push('Struktur:');
        lines.push('- Pembuka yang langsung menyentuh ketegangan masalah.');
        lines.push('- Subjudul (##) yang informatif dan spesifik (bukan label kosong).');
        lines.push(
          '- Penutup yang memberi kerangka keputusan praktis, bukan khotbah penutup yang menggurui.'
        );
      }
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
      lines.push('');
      lines.push(
        'Hasil kesemuanya taruh dalam 1 file .md , yang siap didownload dan nanti saya export ke code pengimpor artikle.'
      );
    }

    return lines.join('\n');
  }, [
    draft.var_proposaljudul,
    draft.var_bahasa,
    draft.ruleFormatGuide,
    draft.ruleSeoEeat,
    draft.ruleNoH1,
    draft.ruleSingleMdFile,
    draft.columnistBriefEnabled,
    draft.var_bidang,
    draft.var_target_reader1,
    draft.var_target_reader2,
    draft.var_topic,
    draft.var_A,
    draft.var_B,
    draft.var_berbagai_segi_vital,
    draft.columnistIncludeAntiCadence,
    draft.columnistIncludeStructure,
    draft.humanTouchEnabled,
    draft.humanFirstHandExp,
    draft.humanAiCadence,
    draft.humanClearStance,
    draft.humanTypoEnabled,
    draft.humanTypoMaxPerArticle,
  ]);

  const stage3Prompt = useMemo(() => {
    const actionPrimary = draft.stage3ActionPrimary.trim() || 'Sunting ulang';
    const actionSecondary = draft.stage3ActionSecondary.trim();
    const actionPhrase = actionSecondary
      ? `${actionPrimary} dan ${actionSecondary}`
      : actionPrimary;

    const cleanTones = draft.stage3Tones.map((t) => t.trim()).filter(Boolean);
    const tonePhrase =
      cleanTones.length === 0
        ? 'hidup, bernas, dan natural'
        : cleanTones.length === 1
        ? cleanTones[0]
        : cleanTones.length === 2
        ? `${cleanTones[0]} dan ${cleanTones[1]}`
        : `${cleanTones.slice(0, -1).join(', ')}, dan ${cleanTones[cleanTones.length - 1]}`;

    const persona = draft.stage3Persona.trim() || 'editor';
    const expertise = draft.stage3Expertise.trim();
    const expertiseClause = expertise ? ` dalam bidang ${expertise}` : '';

    const leadSentences: string[] = [
      `${actionPhrase} artikel berikut agar terasa lebih ${tonePhrase} seperti tulisan ${persona} manusia berpengalaman${expertiseClause}.`,
    ];

    if (draft.stage3AddBullets) {
      const style = draft.stage3BulletsStyle.trim() || 'point-point';
      leadSentences.push(
        `Berikan ${style} di masalah yang bisa dicerna lebih mudah dengan point.`
      );
    }
    if (draft.stage3AddTable) {
      const style = draft.stage3TableStyle.trim() || 'tabel';
      leadSentences.push(
        `Berikan ${style} di masalah yang lebih mudah dicerna dengan tabel.`
      );
    }
    if (draft.stage3AddQuotes) {
      const style = draft.stage3QuoteStyle.trim() || 'quotes/highlight';
      leadSentences.push(
        `Berikan ${style} di masalah yang lebih mudah diingat dengan quotes/highlight.`
      );
    }
    if (draft.stage3AddImage) {
      const imgSize = draft.stage3ImageSize || 'kecil';
      const imgRule =
        draft.stage3ImageSourceRule.trim() || 'boleh hanya url dari luar website';
      leadSentences.push(
        `Berikan gambar berukuran ${imgSize} di masalah yang lebih mudah dicerna dengan gambar. Gambar ${imgRule}.`
      );
    }

    const lines: string[] = [
      'Tugas untuk AI:',
      leadSentences.join(' '),
      '',
      'Instruksi Penyuntingan:',
    ];

    const instructions: string[] = [];
    if (draft.stage3RuleDeepen) {
      instructions.push(
        '- Perdalam argumen: Kembangkan bagian yang masih terlalu ringkas atau umum dengan alasan sebab-akibat yang lebih spesifik dan contoh situasi nyata yang masuk akal.'
      );
    }
    if (draft.stage3RuleRhythm) {
      instructions.push(
        '- Perbaiki ritme kalimat: Pecah kalimat yang terlalu panjang dan berbelit, serta gabungkan kalimat pendek yang terpotong-potong agar alurnya mengalir enak saat dibaca bersuara.'
      );
    }
    if (draft.stage3RuleCleanAi) {
      instructions.push(
        '- Bersihkan pola AI: Hapus pengulangan ide yang tidak menambah nilai, kurangi kata sifat berlebihan, dan ganti frasa transisi yang kaku menjadi penghubung yang lebih wajar.'
      );
    }
    if (draft.stage3RulePreserveFacts) {
      instructions.push(
        '- Pertahankan fakta & makna: Jangan mengubah inti posisi argumen atau menambahkan klaim/angka yang tidak berdasar.'
      );
    }

    if (instructions.length > 0) {
      lines.push(...instructions);
    } else {
      lines.push('- Sunting agar lebih natural, jernih, dan enak dibaca tanpa mengubah fakta.');
    }

    lines.push('');
    lines.push(
      `Output tanggapanmu harus berformat : ${draft.stage3OutputFormat} yang bisa dicopy paste langsung tanpa editing ke form text editor kembali.`
    );
    if (draft.stage3DirectCopyNoWrapper) {
      lines.push(
        'Catatan output: Berikan langsung isi artikel hasil suntingan saja tanpa kata pengantar, tanpa catatan penutup, dan tanpa pembungkus blok kode (```). Tidak perlu membuat heading H1 (#).'
      );
    }

    lines.push('');
    lines.push('Teks:');
    lines.push(draft.stage3DraftText.trim() || '[tempel draf artikel di sini]');

    return lines.join('\n');
  }, [
    draft.stage3ActionPrimary,
    draft.stage3ActionSecondary,
    draft.stage3Tones,
    draft.stage3Persona,
    draft.stage3Expertise,
    draft.stage3AddBullets,
    draft.stage3BulletsStyle,
    draft.stage3AddTable,
    draft.stage3TableStyle,
    draft.stage3AddQuotes,
    draft.stage3QuoteStyle,
    draft.stage3AddImage,
    draft.stage3ImageSize,
    draft.stage3ImageSourceRule,
    draft.stage3RuleDeepen,
    draft.stage3RuleRhythm,
    draft.stage3RuleCleanAi,
    draft.stage3RulePreserveFacts,
    draft.stage3OutputFormat,
    draft.stage3DirectCopyNoWrapper,
    draft.stage3DraftText,
  ]);

  const sortedNotesForStage3 = useMemo(() => {
    return [...notes].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'draft' ? -1 : 1;
      return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
    });
  }, [notes]);

  const activeStage3NoteSlug = selectedNoteSlug || draft.stage3SelectedNoteSlug || '';

  const selectedStage3Note = useMemo(() => {
    if (!activeStage3NoteSlug) return null;
    return notes.find((n) => n.slug === activeStage3NoteSlug) || null;
  }, [notes, activeStage3NoteSlug]);

  const recentStage3Notes = useMemo(() => {
    return draft.stage3RecentNoteSlugs
      .map((slug) => notes.find((n) => n.slug === slug))
      .filter((n): n is Note => Boolean(n));
  }, [draft.stage3RecentNoteSlugs, notes]);

  const filteredNotesForStage3 = useMemo(() => {
    const q = stage3NoteQuery.trim().toLowerCase();
    return sortedNotesForStage3.filter((n) => {
      if (stage3StatusFilter !== 'all' && n.status !== stage3StatusFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.slug.toLowerCase().includes(q) ||
        (n.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [sortedNotesForStage3, stage3NoteQuery, stage3StatusFilter]);

  const dropdownNotesSlice = useMemo(() => {
    const maxDropdownOptions = 250;
    const recentSlugs = new Set(recentStage3Notes.map((n) => n.slug));
    const list = filteredNotesForStage3
      .filter((n) => !recentSlugs.has(n.slug))
      .slice(0, maxDropdownOptions);
    if (
      selectedStage3Note &&
      !recentSlugs.has(selectedStage3Note.slug) &&
      !list.some((n) => n.slug === selectedStage3Note.slug)
    ) {
      list.unshift(selectedStage3Note);
    }
    return list;
  }, [filteredNotesForStage3, recentStage3Notes, selectedStage3Note]);

  const stage3DraftWordCount = useMemo(() => {
    const trimmed = draft.stage3DraftText.trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).filter(Boolean).length;
  }, [draft.stage3DraftText]);

  const handleCopyPrompt = async (stage: 1 | 2 | 3) => {
    const text =
      stage === 1 ? stage1Prompt : stage === 2 ? stage2Prompt : stage3Prompt;
    const ok = await copyTextWithFallback(text);
    if (ok) {
      if (stage === 3 && activeStage3NoteSlug) {
        setDraft((prev) => ({
          ...prev,
          stage3SelectedNoteSlug: activeStage3NoteSlug,
          stage3RecentNoteSlugs: pushStage3RecentSlug(
            prev.stage3RecentNoteSlugs,
            activeStage3NoteSlug
          ),
        }));
      }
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
      columnistBriefEnabled: true,
      var_bidang: '',
      var_target_reader1: '',
      var_target_reader2: '',
      var_topic: '',
      var_A: '',
      var_B: '',
      var_berbagai_segi_vital: '',
      columnistIncludeAntiCadence: true,
      columnistIncludeStructure: true,
    }));
    setCopyToast(null);
  };

  const handleResetStage3 = () => {
    setDraft((prev) => ({
      ...prev,
      stage3DraftText: '',
      stage3RuleDeepen: true,
      stage3RuleRhythm: true,
      stage3RuleCleanAi: true,
      stage3RulePreserveFacts: true,
      stage3ActionPrimary: DEFAULT_DRAFT.stage3ActionPrimary,
      stage3ActionSecondary: DEFAULT_DRAFT.stage3ActionSecondary,
      stage3Tones: DEFAULT_DRAFT.stage3Tones,
      stage3Persona: DEFAULT_DRAFT.stage3Persona,
      stage3Expertise: DEFAULT_DRAFT.stage3Expertise,
      stage3AddBullets: DEFAULT_DRAFT.stage3AddBullets,
      stage3BulletsStyle: DEFAULT_DRAFT.stage3BulletsStyle,
      stage3AddTable: DEFAULT_DRAFT.stage3AddTable,
      stage3TableStyle: DEFAULT_DRAFT.stage3TableStyle,
      stage3AddQuotes: DEFAULT_DRAFT.stage3AddQuotes,
      stage3QuoteStyle: DEFAULT_DRAFT.stage3QuoteStyle,
      stage3AddImage: DEFAULT_DRAFT.stage3AddImage,
      stage3ImageSize: DEFAULT_DRAFT.stage3ImageSize,
      stage3ImageSourceRule: DEFAULT_DRAFT.stage3ImageSourceRule,
      stage3OutputFormat: DEFAULT_DRAFT.stage3OutputFormat,
      stage3DirectCopyNoWrapper: DEFAULT_DRAFT.stage3DirectCopyNoWrapper,
      stage3SelectedNoteSlug: '',
    }));
    setSelectedNoteSlug('');
    setCopyToast(null);
  };

  const toggleStage3Tone = (tone: string) => {
    setDraft((prev) => {
      const exists = prev.stage3Tones.includes(tone);
      if (exists && prev.stage3Tones.length <= 1) {
        return prev;
      }
      return {
        ...prev,
        stage3Tones: exists
          ? prev.stage3Tones.filter((t) => t !== tone)
          : [...prev.stage3Tones, tone],
      };
    });
  };

  const applyStage3ScenarioPreset = (
    preset: 'editorial-lengkap' | 'esai-naratif' | 'panduan-scannable' | 'ringkas-plain'
  ) => {
    setDraft((prev) => {
      switch (preset) {
        case 'esai-naratif':
          return {
            ...prev,
            stage3ActionPrimary: 'Sunting ulang',
            stage3ActionSecondary: 'pertajam sudut pandangnya',
            stage3Tones: ['hidup', 'mengalir', 'empatik', 'natural'],
            stage3Persona: 'kolumnis',
            stage3AddBullets: false,
            stage3AddTable: false,
            stage3AddQuotes: true,
            stage3QuoteStyle: 'quotes/highlight',
            stage3AddImage: false,
            stage3OutputFormat: 'markdown',
          };
        case 'panduan-scannable':
          return {
            ...prev,
            stage3ActionPrimary: 'Audit & poles',
            stage3ActionSecondary: 'perkaya contoh nyatanya',
            stage3Tones: ['bernas', 'informatif', 'ringkas'],
            stage3Persona: 'praktisi',
            stage3AddBullets: true,
            stage3BulletsStyle: 'point-point',
            stage3AddTable: true,
            stage3TableStyle: 'tabel perbandingan',
            stage3AddQuotes: true,
            stage3QuoteStyle: 'quotes/highlight',
            stage3AddImage: true,
            stage3ImageSize: 'kecil',
            stage3ImageSourceRule: 'boleh hanya url dari luar website',
            stage3OutputFormat: 'markdown',
          };
        case 'ringkas-plain':
          return {
            ...prev,
            stage3ActionPrimary: 'Ringkas & rapikan',
            stage3ActionSecondary: '',
            stage3Tones: ['natural', 'ringkas'],
            stage3Persona: 'editor',
            stage3AddBullets: false,
            stage3AddTable: false,
            stage3AddQuotes: false,
            stage3AddImage: false,
            stage3OutputFormat: 'plain text',
          };
        default:
          return {
            ...prev,
            stage3ActionPrimary: 'Sunting ulang',
            stage3ActionSecondary: 'kembangkan',
            stage3Tones: ['hidup', 'bernas', 'natural'],
            stage3Persona: 'editor',
            stage3AddBullets: true,
            stage3BulletsStyle: 'point-point',
            stage3AddTable: true,
            stage3TableStyle: 'tabel',
            stage3AddQuotes: true,
            stage3QuoteStyle: 'quotes/highlight',
            stage3AddImage: true,
            stage3ImageSize: 'kecil',
            stage3ImageSourceRule: 'boleh hanya url dari luar website',
            stage3OutputFormat: 'markdown',
          };
      }
    });
  };

  const handleLoadNoteToStage3 = (slug: string) => {
    const cleanSlug = slug.trim();
    setSelectedNoteSlug(cleanSlug);
    if (!cleanSlug) {
      setDraft((prev) => ({
        ...prev,
        stage3SelectedNoteSlug: '',
      }));
      return;
    }
    const found = notes.find((n) => n.slug === cleanSlug);
    if (!found) return;
    const textWithTitle = found.title?.trim()
      ? `${found.title.trim()}\n\n${found.contentMd || ''}`.trim()
      : found.contentMd || '';
    setDraft((prev) => ({
      ...prev,
      stage3DraftText: textWithTitle,
      stage3SelectedNoteSlug: cleanSlug,
      stage3RecentNoteSlugs: pushStage3RecentSlug(prev.stage3RecentNoteSlugs, cleanSlug),
    }));
  };

  const handleSendToStage2 = () => {
    if (activeStep === 1 || activeStep === 3) {
      setActiveStep(2);
    }
    window.setTimeout(() => {
      stage2Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      proposalStage2InputRef.current?.focus();
    }, 60);
  };

  const handleGoToStage3 = () => {
    if (activeStep !== 'all' && activeStep !== 3) {
      setActiveStep(3);
    }
    window.setTimeout(() => {
      stage3Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      stage3TextInputRef.current?.focus();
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
            {onBackToEditor && (
              <button
                type="button"
                onClick={onBackToEditor}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg ml-cta-btn transition-opacity"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{en ? 'Back to Article Editor' : 'Kembali ke Editor Artikel'}</span>
              </button>
            )}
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
              ? 'AI Prompt Builder — 3-Stage Article Workflow'
              : 'AI Prompt Builder — Mekanisme Pembuatan Artikel 3 Tahap'}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {en
              ? 'Compose Stage 1 title proposals, generate a single .md import prompt in Stage 2, and polish AI drafts into crisp human-edited prose in Stage 3.'
              : 'Rangkai proposal tema & 10 judul di Tahap 1, buat prompt generasi artikel .md di Tahap 2, lalu poles draf hasil AI agar lebih bernas dan natural di Tahap 3.'}
          </p>
        </div>

        {/* View Stepper & Quick Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-1">
            {(
              [
                { id: 'all' as const, label: en ? 'All Stages' : 'Semua Tahap' },
                { id: 1 as const, label: en ? 'Stage 1' : 'Tahap 1' },
                { id: 2 as const, label: en ? 'Stage 2' : 'Tahap 2' },
                { id: 3 as const, label: en ? 'Stage 3' : 'Tahap 3' },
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

              {/* Brief Kolumnis, Konteks & Aturan Anti-"AI Cadence" */}
              <div
                className={`rounded-xl border p-4 space-y-3.5 transition-colors ${
                  draft.columnistBriefEnabled
                    ? 'border-[var(--ml-accent)]/40 bg-slate-50/90 dark:bg-slate-950/75'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs font-display font-bold text-slate-900 dark:text-white">
                      <PenTool className="w-4 h-4 text-[var(--ml-accent-text)]" />
                      <span>
                        {en
                          ? 'Columnist Persona, Context & Anti-"AI Cadence" Brief'
                          : 'Brief Kolumnis, Konteks & Aturan Anti-"AI Cadence"'}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded ${
                          draft.columnistBriefEnabled
                            ? 'ml-accent-soft-bg'
                            : 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {draft.columnistBriefEnabled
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
                        ? 'Define columnist field, target readers, A vs B trade-offs, target word count (900–1,100), and sharp ## article structure.'
                        : 'Atur persona kolumnis, pembaca sasaran, paradoks & trade-off pilihan A vs B, aturan gaya 900–1.100 kata, serta struktur artikel.'}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={draft.columnistBriefEnabled}
                    onClick={() =>
                      updateField('columnistBriefEnabled', !draft.columnistBriefEnabled)
                    }
                    className="inline-flex items-center gap-2 shrink-0 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    <span
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                        draft.columnistBriefEnabled
                          ? 'bg-[var(--ml-accent)]'
                          : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                          draft.columnistBriefEnabled ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </span>
                    <span>
                      {en ? 'Include Columnist Brief' : 'Sertakan Brief Kolumnis'}
                    </span>
                  </button>
                </div>

                {draft.columnistBriefEnabled && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="pb-var-bidang"
                          className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                        >
                          <span>Bidang Kolumnis</span>
                          <code className="text-[10px] font-mono text-slate-400">var_bidang</code>
                        </label>
                        <input
                          id="pb-var-bidang"
                          type="text"
                          value={draft.var_bidang}
                          onChange={(e) => updateField('var_bidang', e.target.value)}
                          placeholder="Misal: pendidikan & strategi karier"
                          className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="pb-var-bahasa-s2"
                          className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                        >
                          <span>Bahasa (Sinkron Tahap 1)</span>
                          <code className="text-[10px] font-mono text-slate-400">var_bahasa</code>
                        </label>
                        <input
                          id="pb-var-bahasa-s2"
                          type="text"
                          value={draft.var_bahasa}
                          onChange={(e) => updateField('var_bahasa', e.target.value)}
                          placeholder="Bahasa Indonesia"
                          className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="pb-var-reader1"
                          className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                        >
                          <span>Target Pembaca 1</span>
                          <code className="text-[10px] font-mono text-slate-400">
                            var_target_reader1
                          </code>
                        </label>
                        <input
                          id="pb-var-reader1"
                          type="text"
                          value={draft.var_target_reader1}
                          onChange={(e) => updateField('var_target_reader1', e.target.value)}
                          placeholder="Misal: orang tua siswa"
                          className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="pb-var-reader2"
                          className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                        >
                          <span>Target Pembaca 2</span>
                          <code className="text-[10px] font-mono text-slate-400">
                            var_target_reader2
                          </code>
                        </label>
                        <input
                          id="pb-var-reader2"
                          type="text"
                          value={draft.var_target_reader2}
                          onChange={(e) => updateField('var_target_reader2', e.target.value)}
                          placeholder="Misal: siswa SMP/SMA yang menimbang masa depan"
                          className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="pb-var-topic"
                        className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                      >
                        <span>Topik Utama</span>
                        <code className="text-[10px] font-mono text-slate-400">var_topic</code>
                      </label>
                      <input
                        id="pb-var-topic"
                        type="text"
                        value={draft.var_topic}
                        onChange={(e) => updateField('var_topic', e.target.value)}
                        placeholder="Masukkan topik, misal: memilih SMA umum vs. SMK strategis di era AI"
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="pb-var-a"
                          className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                        >
                          <span>Pilihan / Sisi A</span>
                          <code className="text-[10px] font-mono text-slate-400">var_A</code>
                        </label>
                        <input
                          id="pb-var-a"
                          type="text"
                          value={draft.var_A}
                          onChange={(e) => updateField('var_A', e.target.value)}
                          placeholder="Misal: SMA umum"
                          className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="pb-var-b"
                          className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                        >
                          <span>Pilihan / Sisi B</span>
                          <code className="text-[10px] font-mono text-slate-400">var_B</code>
                        </label>
                        <input
                          id="pb-var-b"
                          type="text"
                          value={draft.var_B}
                          onChange={(e) => updateField('var_B', e.target.value)}
                          placeholder="Misal: SMK strategis"
                          className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="pb-var-segi-vital"
                        className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1"
                      >
                        <span>Jebakan &amp; Segi Vital yang Dibandingkan</span>
                        <code className="text-[10px] font-mono text-slate-400">
                          var_berbagai_segi_vital
                        </code>
                      </label>
                      <textarea
                        id="pb-var-segi-vital"
                        rows={2}
                        value={draft.var_berbagai_segi_vital}
                        onChange={(e) => updateField('var_berbagai_segi_vital', e.target.value)}
                        placeholder="Misal: (dari sisi biaya, kesiapan kerja, fleksibilitas kuliah, hingga risiko keusangan keahlian)."
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                      />
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/70 p-3">
                        <label className="flex items-start gap-2.5 text-xs text-slate-800 dark:text-slate-200 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={draft.columnistIncludeAntiCadence}
                            onChange={(e) =>
                              updateField('columnistIncludeAntiCadence', e.target.checked)
                            }
                            className="mt-0.5 rounded border-slate-300 text-[var(--ml-accent)] focus:ring-[var(--ml-accent)]"
                          />
                          <div className="space-y-1">
                            <span className="font-semibold block">
                              Aturan Gaya &amp; Ritme (Anti-&ldquo;AI Cadence&rdquo;)
                            </span>
                            <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                              <li>Target 900–1.100 kata dengan penjelasan konkret.</li>
                              <li>Variasikan kalimat analitis panjang dan kalimat pendek lugas.</li>
                              <li>
                                Larang pembuka klise (&ldquo;Di era modern ini,&rdquo;, &ldquo;Tidak dapat dipungkiri,&rdquo;, &ldquo;Pada akhirnya,&rdquo;, dll.).
                              </li>
                              <li>
                                Sisipkan 1–2 skenario sehari-hari konkret tanpa statistik palsu &amp; akui keterbatasan di lapangan.
                              </li>
                            </ul>
                          </div>
                        </label>
                      </div>

                      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-900/70 p-3">
                        <label className="flex items-start gap-2.5 text-xs text-slate-800 dark:text-slate-200 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={draft.columnistIncludeStructure}
                            onChange={(e) =>
                              updateField('columnistIncludeStructure', e.target.checked)
                            }
                            className="mt-0.5 rounded border-slate-300 text-[var(--ml-accent)] focus:ring-[var(--ml-accent)]"
                          />
                          <div className="space-y-1">
                            <span className="font-semibold block">
                              Struktur Kolumnis (Pembuka, Subjudul ##, Penutup Praktis)
                            </span>
                            <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                              <li>Pembuka yang langsung menyentuh ketegangan masalah.</li>
                              <li>Subjudul (<code className="font-mono">##</code>) yang informatif dan spesifik.</li>
                              <li>Penutup berupa kerangka keputusan praktis, bukan khotbah menggurui.</li>
                            </ul>
                          </div>
                        </label>
                      </div>
                    </div>
                  </div>
                )}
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
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={onOpenImport}
                      className="inline-flex items-center gap-1 font-semibold ml-accent-text hover:underline"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{en ? 'Go to Importer' : 'Ke Pengimpor Artikel'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleGoToStage3}
                      className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-300 hover:underline"
                    >
                      <span>{en ? 'Polish in Stage 3' : 'Poles di Tahap 3'}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAHAP 3: POLES & SUNTING DRAF ARTIKEL HASIL AI */}
      {(activeStep === 'all' || activeStep === 3) && (
        <section
          ref={stage3Ref}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ml-accent-bg">
                  3
                </span>
                <h3 className="text-base font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>
                    {en
                      ? 'Stage 3 — Polish & Human-Edit AI Draft (Post-Stage 2)'
                      : 'Tahap 3 — Poles & Sunting Draf Artikel Hasil AI'}
                  </span>
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {en
                  ? 'If your draft is out (e.g., from your imported .md drafts) and you want to deepen arguments while breaking stiff AI cadence, load or paste it below.'
                  : 'Kalau drafnya sudah keluar (misal dari daftar artikel draft hasil import file .md) dan Anda ingin menaikkan kedalaman sekaligus memecah kekakuan ritmenya.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {selectedStage3Note && onOpenNoteInEditor && (
                <button
                  type="button"
                  onClick={() => onOpenNoteInEditor(selectedStage3Note)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg ml-cta-btn transition-opacity"
                  title={selectedStage3Note.title}
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>
                    {en ? 'Open Selected Article in Editor' : 'Edit Artikel Terpilih'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={handleResetStage3}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{en ? 'Reset Stage 3' : 'Reset Tahap 3'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Column: Draft Picker + Draft Text + Editing Checklist */}
            <div className="lg:col-span-7 space-y-4">
              {sortedNotesForStage3.length > 0 && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="pb-stage3-note-picker"
                      className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <Wand2 className="w-3.5 h-3.5 text-[var(--ml-accent-text)]" />
                      <span>
                        {en
                          ? 'Quick-Load Draft from Notes List (.md Import)'
                          : 'Pilih Artikel / Draft yang Akan Dipoles'}
                      </span>
                    </label>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      {filteredNotesForStage3.length.toLocaleString()} /{' '}
                      {sortedNotesForStage3.length.toLocaleString()}{' '}
                      {en ? 'notes' : 'artikel'}
                    </span>
                  </div>

                  {/* Cari Cepat + Filter Status untuk ribuan artikel */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={stage3NoteQuery}
                        onChange={(e) => setStage3NoteQuery(e.target.value)}
                        placeholder={
                          en
                            ? 'Search title, slug, or #tag...'
                            : 'Cari kata kunci judul, slug, atau tag...'
                        }
                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                      />
                    </div>
                    <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shrink-0">
                      {(
                        [
                          { id: 'all', label: en ? 'All' : 'Semua' },
                          { id: 'draft', label: 'Draft' },
                          { id: 'published', label: en ? 'Published' : 'Terbit' },
                        ] as const
                      ).map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setStage3StatusFilter(st.id)}
                          className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                            stage3StatusFilter === st.id
                              ? 'ml-accent-bg'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <select
                    id="pb-stage3-note-picker"
                    value={activeStage3NoteSlug}
                    onChange={(e) => handleLoadNoteToStage3(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                  >
                    <option value="">
                      {en
                        ? '— Select an article/draft to load into Teks —'
                        : '— Pilih draf / artikel untuk dimuat ke kotak Teks —'}
                    </option>
                    {recentStage3Notes.length > 0 && (
                      <optgroup
                        label={
                          en
                            ? 'Recently Worked On in Stage 3'
                            : 'Terakhir Dipilih / Diproses di Tahap 3'
                        }
                      >
                        {recentStage3Notes.map((n) => (
                          <option key={`recent-${n.slug}`} value={n.slug}>
                            ★ [{n.status === 'draft' ? 'DRAFT' : en ? 'PUB' : 'TERBIT'}] {n.title}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup
                      label={
                        filteredNotesForStage3.length > 250
                          ? en
                            ? `Matching Articles (first 250 of ${filteredNotesForStage3.length})`
                            : `Daftar Artikel (250 teratas dari ${filteredNotesForStage3.length} — gunakan pencarian di atas)`
                          : en
                          ? 'Matching Articles'
                          : 'Daftar Artikel'
                      }
                    >
                      {dropdownNotesSlice.map((n) => (
                        <option key={n.slug} value={n.slug}>
                          [{n.status === 'draft' ? 'DRAFT' : en ? 'PUB' : 'TERBIT'}] {n.title}
                        </option>
                      ))}
                    </optgroup>
                  </select>

                  {/* Active Target Article + Direct Jump to Editor */}
                  {selectedStage3Note && onOpenNoteInEditor && (
                    <div className="rounded-lg border border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/90 dark:bg-emerald-950/35 px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                          <span>
                            {en ? 'Active Target Article' : 'Artikel Target yang Sedang Diproses'}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900/80 border border-emerald-200 dark:border-emerald-800 font-mono">
                            {selectedStage3Note.status === 'draft'
                              ? 'DRAFT'
                              : en
                              ? 'PUBLISHED'
                              : 'TERBIT'}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate mt-0.5">
                          {selectedStage3Note.title}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenNoteInEditor(selectedStage3Note)}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg ml-cta-btn shrink-0 shadow-2xs"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>
                          {en ? 'Open & Edit in Editor' : 'Langsung Edit Artikel Ini'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Riwayat Artikel Terakhir Diproses (anti lupa di antara ribuan artikel) */}
                  {recentStage3Notes.length > 0 && (
                    <div className="pt-1 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        <Clock className="w-3.5 h-3.5 text-[var(--ml-accent-text)]" />
                        <span>
                          {en
                            ? 'Recent Stage 3 History (1-click reload or jump to editor):'
                            : 'Riwayat Cepat Terakhir Diproses (tidak perlu ingat judul di ribuan artikel):'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {recentStage3Notes.map((rn) => {
                          const isCurrent = rn.slug === activeStage3NoteSlug;
                          return (
                            <div
                              key={`chip-${rn.slug}`}
                              className={`inline-flex items-center rounded-lg border text-[11px] overflow-hidden max-w-full ${
                                isCurrent
                                  ? 'border-[var(--ml-accent)] bg-white dark:bg-slate-900 ring-1 ring-[var(--ml-accent)]'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleLoadNoteToStage3(rn.slug)}
                                title={
                                  en
                                    ? `Load "${rn.title}" to Stage 3`
                                    : `Muat "${rn.title}" ke kotak Teks Tahap 3`
                                }
                                className="px-2.5 py-1 text-left font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 truncate max-w-[210px]"
                              >
                                <span className="text-[10px] font-mono text-slate-400 mr-1">
                                  {rn.status === 'draft' ? '[D]' : '[T]'}
                                </span>
                                {rn.title}
                              </button>
                              {onOpenNoteInEditor && (
                                <button
                                  type="button"
                                  onClick={() => onOpenNoteInEditor(rn)}
                                  title={
                                    en
                                      ? `Edit "${rn.title}" in Editor`
                                      : `Buka editor untuk "${rn.title}"`
                                  }
                                  className="px-2 py-1 border-l border-slate-200 dark:border-slate-700 text-[var(--ml-accent-text)] hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 font-semibold shrink-0"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>{en ? 'Edit' : 'Edit'}</span>
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="pb-stage3-draft-text"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    {en ? 'Article Draft Text (Teks)' : 'Draf Artikel yang Akan Disunting (Teks)'}
                  </label>
                  <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                    {stage3DraftWordCount.toLocaleString()} {en ? 'words' : 'kata'} ·{' '}
                    {draft.stage3DraftText.length.toLocaleString()} {en ? 'chars' : 'karakter'}
                  </span>
                </div>
                <textarea
                  ref={stage3TextInputRef}
                  id="pb-stage3-draft-text"
                  rows={10}
                  value={draft.stage3DraftText}
                  onChange={(e) => updateField('stage3DraftText', e.target.value)}
                  placeholder={
                    en
                      ? 'Paste the Stage 2 article draft here (or select one from the dropdown above)...'
                      : 'Tempel draf artikel hasil Tahap 2 di sini (atau pilih langsung dari daftar catatan di atas)...'
                  }
                  className="w-full px-3 py-2.5 text-xs sm:text-sm font-mono leading-relaxed rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                />
              </div>

              {/* Skenario Penyuntingan, Keahlian Bidang, Elemen Visual & Format Output */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-display font-bold text-slate-900 dark:text-white">
                    <Sparkles className="w-4 h-4 text-[var(--ml-accent-text)]" />
                    <span>
                      {en
                        ? 'Scenario, Domain Expertise & Output Format'
                        : 'Skenario Penyuntingan, Bidang Keahlian & Format Output'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        {
                          id: 'editorial-lengkap',
                          label: en ? 'Full Editorial' : 'Editorial Lengkap',
                        },
                        {
                          id: 'esai-naratif',
                          label: en ? 'Narrative Essay' : 'Esai Naratif',
                        },
                        {
                          id: 'panduan-scannable',
                          label: en ? 'Scannable Guide' : 'Panduan + Tabel',
                        },
                        {
                          id: 'ringkas-plain',
                          label: en ? 'Clean Plain Text' : 'Ringkas Plain Text',
                        },
                      ] as const
                    ).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyStage3ScenarioPreset(preset.id)}
                        className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-[var(--ml-accent)] hover:text-[var(--ml-accent-text)] transition-colors"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 1. Aksi Utama + Aksi Tambahan */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="pb-stage3-action-primary"
                      className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1"
                    >
                      {en ? 'Primary Editing Action' : 'Tindakan Utama'}
                    </label>
                    <select
                      id="pb-stage3-action-primary"
                      value={draft.stage3ActionPrimary}
                      onChange={(e) => updateField('stage3ActionPrimary', e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      {STAGE3_ACTION_PRIMARY_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="pb-stage3-action-secondary"
                      className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1"
                    >
                      {en ? 'Follow-up Action' : 'Pengembangan Lanjutan'}
                    </label>
                    <select
                      id="pb-stage3-action-secondary"
                      value={draft.stage3ActionSecondary}
                      onChange={(e) => updateField('stage3ActionSecondary', e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      {STAGE3_ACTION_SECONDARY_OPTIONS.map((opt) => (
                        <option key={opt.value || 'none'} value={opt.value}>
                          {en ? opt.labelEn : opt.labelId}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 2. Karakter Rasa Tulisan (multi-select) */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    {en
                      ? 'Desired Tone & Feel (select one or more)'
                      : 'Karakter Rasa Tulisan (pilih satu atau lebih)'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {STAGE3_TONE_OPTIONS.map((tone) => {
                      const active = draft.stage3Tones.includes(tone);
                      return (
                        <button
                          key={tone}
                          type="button"
                          onClick={() => toggleStage3Tone(tone)}
                          className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors ${
                            active
                              ? 'ml-accent-bg border-transparent shadow-2xs'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                          }`}
                        >
                          {tone}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Peran Penulis + Input Form Bidang Keahlian */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="pb-stage3-persona"
                      className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-1"
                    >
                      {en ? 'Experienced Human Persona' : 'Peran Manusia Berpengalaman'}
                    </label>
                    <select
                      id="pb-stage3-persona"
                      value={draft.stage3Persona}
                      onChange={(e) => updateField('stage3Persona', e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    >
                      {STAGE3_PERSONA_OPTIONS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-7 space-y-1.5">
                    <label
                      htmlFor="pb-stage3-expertise"
                      className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                    >
                      {en ? 'Domain / Field of Expertise' : 'Dalam Bidang (Isian Form Bebas)'}
                    </label>
                    <input
                      id="pb-stage3-expertise"
                      type="text"
                      value={draft.stage3Expertise}
                      onChange={(e) => updateField('stage3Expertise', e.target.value)}
                      placeholder={
                        en ? 'e.g. elementary education...' : 'Misal: pendidikan dasar...'
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
                    />
                    <div className="flex flex-wrap gap-1">
                      {STAGE3_QUICK_EXPERTISE.map((item) => {
                        const matched =
                          draft.stage3Expertise.trim().toLowerCase() === item.toLowerCase();
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => updateField('stage3Expertise', item)}
                            className={`px-2 py-0.5 text-[10px] rounded border transition-colors ${
                              matched
                                ? 'ml-accent-bg border-transparent'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                            }`}
                          >
                            {item}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 4. Elemen Pelengkap Konten (Poin, Tabel, Quotes/Highlight, Gambar) */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                  <span className="block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    {en
                      ? 'Content Clarity Elements (include where helpful)'
                      : 'Elemen Penyajian Masalah yang Mudah Dicerna'}
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* Point-point */}
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1.5">
                      <label className="flex items-start gap-2 text-xs text-slate-800 dark:text-slate-100 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={draft.stage3AddBullets}
                          onChange={(e) => updateField('stage3AddBullets', e.target.checked)}
                          className="mt-0.5 rounded border-slate-300 text-[var(--ml-accent)] focus:ring-[var(--ml-accent)]"
                        />
                        <span>
                          <strong>Point-point:</strong> untuk bagian yang lebih mudah dicerna
                          dengan daftar poin.
                        </span>
                      </label>
                      {draft.stage3AddBullets && (
                        <select
                          aria-label={en ? 'Bullet list style' : 'Jenis daftar poin'}
                          value={draft.stage3BulletsStyle}
                          onChange={(e) => updateField('stage3BulletsStyle', e.target.value)}
                          className="w-full px-2.5 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                        >
                          <option value="point-point">point-point</option>
                          <option value="daftar poin bernomor">daftar poin bernomor</option>
                          <option value="checklist langkah praktis">checklist langkah praktis</option>
                        </select>
                      )}
                    </div>

                    {/* Tabel */}
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1.5">
                      <label className="flex items-start gap-2 text-xs text-slate-800 dark:text-slate-100 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={draft.stage3AddTable}
                          onChange={(e) => updateField('stage3AddTable', e.target.checked)}
                          className="mt-0.5 rounded border-slate-300 text-[var(--ml-accent)] focus:ring-[var(--ml-accent)]"
                        />
                        <span>
                          <strong>Tabel:</strong> untuk perbandingan/data yang lebih mudah dicerna
                          dengan tabel.
                        </span>
                      </label>
                      {draft.stage3AddTable && (
                        <select
                          aria-label={en ? 'Table style' : 'Jenis tabel'}
                          value={draft.stage3TableStyle}
                          onChange={(e) => updateField('stage3TableStyle', e.target.value)}
                          className="w-full px-2.5 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                        >
                          <option value="tabel">tabel</option>
                          <option value="tabel perbandingan">tabel perbandingan</option>
                          <option value="tabel ringkasan praktis">tabel ringkasan praktis</option>
                        </select>
                      )}
                    </div>

                    {/* Quotes / Highlight */}
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1.5">
                      <label className="flex items-start gap-2 text-xs text-slate-800 dark:text-slate-100 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={draft.stage3AddQuotes}
                          onChange={(e) => updateField('stage3AddQuotes', e.target.checked)}
                          className="mt-0.5 rounded border-slate-300 text-[var(--ml-accent)] focus:ring-[var(--ml-accent)]"
                        />
                        <span>
                          <strong>Quotes / Highlight:</strong> untuk inti gagasan yang perlu mudah
                          diingat pembaca.
                        </span>
                      </label>
                      {draft.stage3AddQuotes && (
                        <select
                          aria-label={en ? 'Quote/highlight style' : 'Jenis quotes/highlight'}
                          value={draft.stage3QuoteStyle}
                          onChange={(e) => updateField('stage3QuoteStyle', e.target.value)}
                          className="w-full px-2.5 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                        >
                          <option value="quotes/highlight">quotes/highlight</option>
                          <option value="blockquote kutipan penting">
                            blockquote kutipan penting
                          </option>
                          <option value="highlight poin kunci">highlight poin kunci</option>
                        </select>
                      )}
                    </div>

                    {/* Gambar */}
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 space-y-1.5">
                      <label className="flex items-start gap-2 text-xs text-slate-800 dark:text-slate-100 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={draft.stage3AddImage}
                          onChange={(e) => updateField('stage3AddImage', e.target.checked)}
                          className="mt-0.5 rounded border-slate-300 text-[var(--ml-accent)] focus:ring-[var(--ml-accent)]"
                        />
                        <span>
                          <strong>Gambar:</strong> sisipkan gambar pendukung di bagian yang lebih
                          mudah dipahami secara visual.
                        </span>
                      </label>
                      {draft.stage3AddImage && (
                        <div className="space-y-1.5 pt-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                              {en ? 'Size:' : 'Ukuran:'}
                            </span>
                            {(['kecil', 'sedang', 'thumbnail'] as const).map((sz) => (
                              <button
                                key={sz}
                                type="button"
                                onClick={() => updateField('stage3ImageSize', sz)}
                                className={`px-2 py-0.5 text-[10px] font-medium rounded border transition-colors ${
                                  draft.stage3ImageSize === sz
                                    ? 'ml-accent-bg border-transparent'
                                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {sz}
                              </button>
                            ))}
                          </div>
                          <select
                            aria-label={en ? 'External image URL rule' : 'Aturan sumber gambar'}
                            value={draft.stage3ImageSourceRule}
                            onChange={(e) => updateField('stage3ImageSourceRule', e.target.value)}
                            className="w-full px-2.5 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                          >
                            {STAGE3_IMAGE_SOURCE_OPTIONS.map((rule) => (
                              <option key={rule} value={rule}>
                                Gambar {rule}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* 5. Format Output Copy-Paste Langsung */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      {en
                        ? 'Response Output Format (Direct Copy-Paste to Editor)'
                        : 'Format Output Tanggapan AI (Siap Copy-Paste ke Text Editor)'}
                    </span>
                    <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                      {(
                        [
                          { id: 'markdown', label: 'Markdown' },
                          { id: 'plain text', label: 'Plain Text' },
                          { id: 'html', label: 'HTML' },
                        ] as const
                      ).map((fmt) => (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => updateField('stage3OutputFormat', fmt.id)}
                          className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors ${
                            draft.stage3OutputFormat === fmt.id
                              ? 'ml-accent-bg shadow-2xs'
                              : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {fmt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={draft.stage3DirectCopyNoWrapper}
                      onChange={(e) =>
                        updateField('stage3DirectCopyNoWrapper', e.target.checked)
                      }
                      className="mt-0.5 rounded border-slate-300 text-[var(--ml-accent)] focus:ring-[var(--ml-accent)]"
                    />
                    <span>
                      {en
                        ? 'Instruct AI to output clean article body directly (no intro/outro chatter, no ``` code wrapper, no H1).'
                        : 'Minta AI mengeluarkan isi artikel langsung tanpa pengantar/penutup, tanpa bungkus ```, dan tanpa tag H1.'}
                    </span>
                  </label>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-display font-bold text-slate-800 dark:text-slate-100">
                  <CheckSquare className="w-4 h-4 text-[var(--ml-accent-text)]" />
                  <span>
                    {en
                      ? 'Editorial Polishing Instructions'
                      : 'Instruksi Penyuntingan (Otomatis Masuk ke Prompt Tahap 3)'}
                  </span>
                </div>

                <div className="space-y-2">
                  <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={draft.stage3RuleDeepen}
                      onChange={(e) => updateField('stage3RuleDeepen', e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-[var(--ml-accent)] focus:ring-[var(--ml-accent)]"
                    />
                    <span>
                      <strong>Perdalam argumen:</strong> Kembangkan bagian yang masih terlalu
                      ringkas atau umum dengan alasan sebab-akibat yang lebih spesifik dan contoh
                      situasi nyata yang masuk akal.
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={draft.stage3RuleRhythm}
                      onChange={(e) => updateField('stage3RuleRhythm', e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-[var(--ml-accent)] focus:ring-[var(--ml-accent)]"
                    />
                    <span>
                      <strong>Perbaiki ritme kalimat:</strong> Pecah kalimat yang terlalu panjang
                      dan berbelit, serta gabungkan kalimat pendek yang terpotong-potong agar alurnya
                      mengalir enak saat dibaca bersuara.
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={draft.stage3RuleCleanAi}
                      onChange={(e) => updateField('stage3RuleCleanAi', e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-[var(--ml-accent)] focus:ring-[var(--ml-accent)]"
                    />
                    <span>
                      <strong>Bersihkan pola AI:</strong> Hapus pengulangan ide yang tidak menambah
                      nilai, kurangi kata sifat berlebihan, dan ganti frasa transisi yang kaku
                      menjadi penghubung yang lebih wajar.
                    </span>
                  </label>

                  <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={draft.stage3RulePreserveFacts}
                      onChange={(e) => updateField('stage3RulePreserveFacts', e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 text-[var(--ml-accent)] focus:ring-[var(--ml-accent)]"
                    />
                    <span>
                      <strong>Pertahankan fakta &amp; makna:</strong> Jangan mengubah inti posisi
                      argumen atau menambahkan klaim/angka yang tidak berdasar.
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* Right Column: Live Prompt Preview Stage 3 */}
            <div className="lg:col-span-5 space-y-3 lg:sticky lg:top-20">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-display font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[var(--ml-accent-text)]" />
                    <span>{en ? 'Live Preview — Stage 3' : 'Live Preview Prompt Tahap 3'}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyPrompt(3)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg ml-cta-btn transition-opacity"
                  >
                    {copiedStage === 3 ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {copiedStage === 3
                        ? en
                          ? 'Copied!'
                          : 'Tersalin!'
                        : en
                        ? 'Copy Prompt'
                        : 'Salin Prompt'}
                    </span>
                  </button>
                </div>

                <pre className="whitespace-pre-wrap break-words text-xs font-mono leading-relaxed p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 max-h-[420px] overflow-y-auto">
                  {stage3Prompt}
                </pre>

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {en
                    ? 'Copy this prompt to polish your draft, then paste the refined result back into your note editor.'
                    : 'Salin prompt ini ke AI untuk memoles draf, lalu tempel hasil akhirnya kembali ke editor catatan Anda.'}
                </p>

                {selectedStage3Note && onOpenNoteInEditor && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                    <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      {en ? 'Target article:' : 'Artikel tujuan:'}{' '}
                      <strong className="text-slate-900 dark:text-white">
                        {selectedStage3Note.title}
                      </strong>
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenNoteInEditor(selectedStage3Note)}
                      className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-semibold rounded-lg ml-cta-btn transition-opacity"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>
                        {en
                          ? 'Done with AI? Edit This Article Now'
                          : 'Sudah dapat hasil AI? Edit Artikel Ini Sekarang'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
