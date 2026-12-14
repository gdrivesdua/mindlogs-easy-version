import { Check, ChevronRight, Sparkles, Type, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { extractLogoMonogram } from '../lib/logoThemes';
import { THEME_PALETTES } from '../lib/palettes';
import type {
  DevLogConfig,
  LogoFontId,
  LogoSloganLayoutId,
  LogoStyleMode,
  LogoWordmarkMode,
} from '../types/note';
import { BrandLogo } from './BrandLogo';

interface EasyLogoSloganPickerProps {
  site: DevLogConfig['site'];
  isDark: boolean;
  en: boolean;
  onLiveSiteAppearance: (
    patch: Partial<DevLogConfig['site']>,
    options?: { immediateRemote?: boolean }
  ) => void;
}

interface EasyLogoShapeOption {
  id: LogoStyleMode;
  labelId: string;
  labelEn: string;
  font: LogoFontId;
  wordmarkMode: LogoWordmarkMode;
}

const MAIN_EASY_LOGO_SHAPES: EasyLogoShapeOption[] = [
  {
    id: 'auto',
    labelId: 'Otomatis',
    labelEn: 'Auto Match',
    font: 'auto',
    wordmarkMode: 'solid',
  },
  {
    id: 'monogram-emblem',
    labelId: 'Lencana Inisial',
    labelEn: 'Initial Badge',
    font: 'outfit',
    wordmarkMode: 'solid',
  },
  {
    id: 'modern-tech',
    labelId: 'Kotak Modern',
    labelEn: 'Modern Box',
    font: 'bricolage',
    wordmarkMode: 'dual-tone',
  },
  {
    id: 'saas-gradient',
    labelId: 'Gradasi Warna',
    labelEn: 'Color Gradient',
    font: 'bricolage',
    wordmarkMode: 'dual-tone',
  },
  {
    id: 'boxed-stamp',
    labelId: 'Stempel Kotak',
    labelEn: 'Stamp Box',
    font: 'condensed',
    wordmarkMode: 'solid',
  },
  {
    id: 'terminal-badge',
    labelId: 'Gaya Koding',
    labelEn: 'Coder Style',
    font: 'mono',
    wordmarkMode: 'solid',
  },
];

const EXTRA_EASY_LOGO_SHAPES: EasyLogoShapeOption[] = [
  {
    id: 'pill-soft-emblem',
    labelId: 'Lencana Lembut',
    labelEn: 'Soft Badge',
    font: 'outfit',
    wordmarkMode: 'solid',
  },
  {
    id: 'editorial-minimalist',
    labelId: 'Minimalis Titik',
    labelEn: 'Clean Dot',
    font: 'bricolage',
    wordmarkMode: 'editorial-mix',
  },
  {
    id: 'editorial-split-rule',
    labelId: 'Garis Majalah',
    labelEn: 'Magazine Line',
    font: 'fraunces',
    wordmarkMode: 'editorial-mix',
  },
];

const QUICK_SLOGAN_IDEAS_ID = [
  'Catatan harian & cerita seruku',
  'Semua tentang hobi & karyaku',
  'Belajar, main, dan berkarya',
  'Tempat ide kecil jadi nyata',
  'Jurnal kreatif & cerita ringan',
];

const QUICK_SLOGAN_IDEAS_EN = [
  'Daily stories & cool ideas',
  'All about my hobbies & projects',
  'Learn, play, and create',
  'Where small ideas come alive',
  'My creative journal & notes',
];

const EASY_SLOGAN_POSITIONS: Array<{
  id: LogoSloganLayoutId;
  labelId: string;
  labelEn: string;
}> = [
  { id: 'stacked-below', labelId: 'Di Bawah', labelEn: 'Below' },
  { id: 'kicker-above', labelId: 'Di Atas', labelEn: 'Above' },
  { id: 'accent-tag-inline', labelId: 'Label Warna', labelEn: 'Color Tag' },
  { id: 'hidden', labelId: 'Tanpa Slogan', labelEn: 'No Slogan' },
];

function EasyShapeMiniPreview({
  styleId,
  primary,
  secondary,
  monogram,
}: {
  styleId: LogoStyleMode;
  primary: string;
  secondary: string;
  monogram: string;
}) {
  switch (styleId) {
    case 'monogram-emblem':
      return (
        <svg viewBox="0 0 92 38" className="w-full h-9" fill="none" aria-hidden="true">
          <rect x="6" y="7" width="24" height="24" rx="7" fill={primary} />
          <text
            x="18"
            y="22"
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="800"
            fill="#ffffff"
            fontFamily="sans-serif"
          >
            {monogram}
          </text>
          <rect x="35" y="13" width="46" height="7" rx="2.5" fill="currentColor" fillOpacity="0.88" />
          <rect x="35" y="23" width="28" height="3.5" rx="1.75" fill={secondary} fillOpacity="0.82" />
        </svg>
      );
    case 'modern-tech':
      return (
        <svg viewBox="0 0 92 38" className="w-full h-9" fill="none" aria-hidden="true">
          <rect x="6" y="10" width="16" height="16" rx="4.5" fill={primary} />
          <rect x="27" y="13" width="44" height="9" rx="2.5" fill="currentColor" fillOpacity="0.88" />
          <circle cx="76" cy="19.5" r="3.2" fill={secondary} />
        </svg>
      );
    case 'saas-gradient':
      return (
        <svg viewBox="0 0 92 38" className="w-full h-9" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="easyLogoGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={primary} />
              <stop offset="100%" stopColor={secondary} />
            </linearGradient>
          </defs>
          <rect x="6" y="9" width="16" height="16" rx="5" fill="url(#easyLogoGrad)" />
          <rect x="27" y="12" width="54" height="8" rx="2.5" fill="url(#easyLogoGrad)" />
          <line
            x1="27"
            y1="26"
            x2="81"
            y2="26"
            stroke="url(#easyLogoGrad)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'boxed-stamp':
      return (
        <svg viewBox="0 0 92 38" className="w-full h-9" fill="none" aria-hidden="true">
          <rect x="9" y="10" width="70" height="21" rx="3" fill={secondary} />
          <rect
            x="6"
            y="7"
            width="70"
            height="21"
            rx="3"
            fill="var(--ml-canvas, #ffffff)"
            stroke="currentColor"
            strokeWidth="1.7"
          />
          <rect x="13" y="14.5" width="5.5" height="5.5" fill={primary} />
          <rect x="23" y="14" width="43" height="7" rx="2" fill="currentColor" fillOpacity="0.9" />
        </svg>
      );
    case 'terminal-badge':
      return (
        <svg viewBox="0 0 92 38" className="w-full h-9" fill="none" aria-hidden="true">
          <rect
            x="6"
            y="8"
            width="80"
            height="22"
            rx="6"
            fill={primary}
            fillOpacity="0.12"
            stroke={primary}
            strokeOpacity="0.45"
          />
          <path
            d="M14 15L18.5 19L14 23"
            stroke={primary}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line x1="21" y1="23" x2="26" y2="23" stroke={primary} strokeWidth="2" strokeLinecap="round" />
          <rect x="31" y="16" width="39" height="6" rx="1.5" fill="currentColor" fillOpacity="0.84" />
          <rect x="74" y="14" width="4" height="10" rx="1" fill={secondary} />
        </svg>
      );
    case 'pill-soft-emblem':
      return (
        <svg viewBox="0 0 92 38" className="w-full h-9" fill="none" aria-hidden="true">
          <rect
            x="6"
            y="8"
            width="80"
            height="22"
            rx="8"
            fill={primary}
            fillOpacity="0.13"
            stroke={primary}
            strokeOpacity="0.35"
          />
          <circle cx="18" cy="19" r="5" stroke={primary} strokeWidth="2.2" />
          <circle cx="18" cy="19" r="2" fill={secondary} />
          <rect x="28" y="15.5" width="46" height="7" rx="2" fill="currentColor" fillOpacity="0.86" />
        </svg>
      );
    case 'editorial-minimalist':
      return (
        <svg viewBox="0 0 92 38" className="w-full h-9" fill="none" aria-hidden="true">
          <circle cx="11" cy="17" r="4.2" fill={primary} />
          <rect x="20" y="13" width="54" height="8" rx="2" fill="currentColor" fillOpacity="0.88" />
          <line x1="6" y1="28" x2="68" y2="28" stroke={secondary} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'editorial-split-rule':
      return (
        <svg viewBox="0 0 92 38" className="w-full h-9" fill="none" aria-hidden="true">
          <line x1="6" y1="8" x2="80" y2="8" stroke={primary} strokeWidth="2.2" />
          <rect x="6" y="14" width="58" height="9" rx="2" fill="currentColor" fillOpacity="0.88" />
          <line x1="6" y1="29" x2="80" y2="29" stroke={secondary} strokeOpacity="0.55" strokeWidth="1.4" />
        </svg>
      );
    case 'auto':
    default:
      return (
        <svg viewBox="0 0 92 38" className="w-full h-9" fill="none" aria-hidden="true">
          <rect
            x="6"
            y="9"
            width="16"
            height="16"
            rx="4"
            fill={primary}
            fillOpacity="0.2"
            stroke={primary}
            strokeWidth="1.6"
          />
          <circle cx="14" cy="17" r="3.2" fill={secondary} />
          <rect x="27" y="12.5" width="48" height="7" rx="2" fill="currentColor" fillOpacity="0.86" />
          <rect x="27" y="23" width="34" height="3.5" rx="1.75" fill="currentColor" fillOpacity="0.34" />
        </svg>
      );
  }
}

function EasySloganPositionDiagram({
  layoutId,
  primary,
  secondary,
}: {
  layoutId: LogoSloganLayoutId;
  primary: string;
  secondary: string;
}) {
  switch (layoutId) {
    case 'kicker-above':
      return (
        <svg viewBox="0 0 88 32" className="w-full h-8" fill="none" aria-hidden="true">
          <rect x="6" y="5" width="36" height="4" rx="1.5" fill={primary} />
          <rect x="6" y="13" width="58" height="11" rx="2.5" fill="currentColor" fillOpacity="0.88" />
        </svg>
      );
    case 'accent-tag-inline':
      return (
        <svg viewBox="0 0 88 32" className="w-full h-8" fill="none" aria-hidden="true">
          <rect x="6" y="11" width="30" height="9" rx="2.5" fill="currentColor" fillOpacity="0.88" />
          <rect
            x="41"
            y="9"
            width="41"
            height="13"
            rx="4"
            fill={secondary}
            fillOpacity="0.16"
            stroke={secondary}
            strokeOpacity="0.5"
          />
          <rect x="46" y="14" width="31" height="3.5" rx="1.5" fill={secondary} />
        </svg>
      );
    case 'hidden':
      return (
        <svg viewBox="0 0 88 32" className="w-full h-8" fill="none" aria-hidden="true">
          <rect x="6" y="10" width="54" height="12" rx="3" fill="currentColor" fillOpacity="0.88" />
          <circle cx="67" cy="16" r="3" fill={primary} />
        </svg>
      );
    case 'stacked-below':
    default:
      return (
        <svg viewBox="0 0 88 32" className="w-full h-8" fill="none" aria-hidden="true">
          <rect x="6" y="6" width="56" height="11" rx="2.5" fill="currentColor" fillOpacity="0.88" />
          <rect x="6" y="21" width="40" height="4.5" rx="1.5" fill={secondary} fillOpacity="0.8" />
        </svg>
      );
  }
}

export function EasyLogoSloganPicker({
  site,
  isDark,
  en,
  onLiveSiteAppearance,
}: EasyLogoSloganPickerProps) {
  const [moreShapesOpen, setMoreShapesOpen] = useState(false);

  useEffect(() => {
    if (!moreShapesOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreShapesOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moreShapesOpen]);

  const activePalette = useMemo(
    () => THEME_PALETTES.find((p) => p.id === site.palette) || THEME_PALETTES[0],
    [site.palette]
  );
  const primaryColor = activePalette.colors[1] || '#0284C7';
  const secondaryColor = activePalette.colors[2] || primaryColor;
  const monogram = useMemo(
    () => extractLogoMonogram(site.logoText || site.title || 'Mind Log'),
    [site.logoText, site.title]
  );

  const quickIdeas = en ? QUICK_SLOGAN_IDEAS_EN : QUICK_SLOGAN_IDEAS_ID;
  const currentShapeId: LogoStyleMode = site.logoStyle || 'auto';
  const currentSloganLayout: LogoSloganLayoutId = site.logoSloganLayout || 'stacked-below';
  const isMainShapeSelected = MAIN_EASY_LOGO_SHAPES.some((s) => s.id === currentShapeId);
  const activeExtraShape = EXTRA_EASY_LOGO_SHAPES.find((s) => s.id === currentShapeId);

  const handleSelectShape = (shape: EasyLogoShapeOption) => {
    onLiveSiteAppearance(
      {
        logoStyle: shape.id,
        logoFont: shape.font,
        logoWordmarkMode: shape.wordmarkMode,
      },
      { immediateRemote: true }
    );
  };

  const handleSelectSloganIdea = (idea: string) => {
    onLiveSiteAppearance(
      {
        logoSlogan: idea,
        logoSloganLayout: currentSloganLayout === 'hidden' ? 'stacked-below' : currentSloganLayout,
      },
      { immediateRemote: true }
    );
  };

  return (
    <>
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 sm:p-6 space-y-6 shadow-xs">
        {/* Header Seksi */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl ml-accent-soft-bg flex items-center justify-center shrink-0">
              <Type className="w-5 h-5 ml-accent-text" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white">
                {en ? 'Pick Your Blog Logo & Slogan' : 'Pilih Bentuk Logo & Slogan'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {en
                  ? 'Tap any shape or slogan below to see it live right away!'
                  : 'Ketuk salah satu bentuk atau slogan di bawah — langsung kelihatan hasilnya!'}
              </p>
            </div>
          </div>
        </div>

        {/* Live Preview Strip + Input Nama Blog */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/85 dark:bg-slate-950/65 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3.5 shadow-2xs">
            <div className="min-w-0 flex-1">
              <BrandLogo
                logoText={site.logoText}
                logoSlogan={site.logoSlogan}
                palette={site.palette}
                logoStyle={site.logoStyle}
                logoFont={site.logoFont}
                logoSloganLayout={site.logoSloganLayout}
                logoSloganFont={site.logoSloganFont}
                logoWordmarkMode={site.logoWordmarkMode}
                alwaysShowSloganPreview
                previewTheme={isDark ? 'dark' : 'light'}
              />
            </div>
            <div
              aria-hidden="true"
              className="hidden sm:flex items-center gap-4 text-xs font-medium text-slate-400 dark:text-slate-500 shrink-0 select-none"
            >
              <span>{en ? 'Notes' : 'Catatan'}</span>
              <span>{en ? 'About' : 'Tentang'}</span>
              <span>{en ? 'Contact' : 'Kontak'}</span>
            </div>
          </div>

          <div>
            <label
              htmlFor="easy-blog-name"
              className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5"
            >
              {en ? 'Blog Name (shown in logo)' : 'Nama Blog (muncul di logo)'}
            </label>
            <input
              id="easy-blog-name"
              type="text"
              value={site.logoText}
              onChange={(e) =>
                onLiveSiteAppearance({
                  logoText: e.target.value,
                  title: e.target.value.trim() || 'Mind Log',
                })
              }
              placeholder={en ? 'Example: My Story Space' : 'Misal: Catatan Nadya'}
              className="w-full px-3.5 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-[46px] focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
            />
          </div>
        </div>

        {/* Langkah 1: 6 Bentuk Logo Visual 1-Ketuk */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {en ? '1. Pick a logo shape' : '1. Pilih bentuk logo'}
            </p>
            {!isMainShapeSelected && activeExtraShape && (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {en ? 'Active:' : 'Dipakai:'}{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {en ? activeExtraShape.labelEn : activeExtraShape.labelId}
                </strong>
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {MAIN_EASY_LOGO_SHAPES.map((shape) => {
              const isSelected = currentShapeId === shape.id;
              const label = en ? shape.labelEn : shape.labelId;
              return (
                <button
                  key={shape.id}
                  type="button"
                  onClick={() => handleSelectShape(shape)}
                  aria-pressed={isSelected}
                  aria-label={label}
                  className={`relative flex flex-col items-center justify-center gap-2 px-3 py-3.5 rounded-2xl border-2 transition-all duration-150 min-h-[94px] text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ml-accent)] ${
                    isSelected
                      ? 'ml-accent-border bg-white dark:bg-slate-950 shadow-md scale-[1.02] ring-2 ring-[var(--ml-accent)]/25 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/45 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-900'
                  }`}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center text-white shadow-xs"
                      style={{ backgroundColor: 'var(--ml-accent)' }}
                    >
                      <Check className="w-3 h-3" strokeWidth={3} />
                    </span>
                  )}

                  <div className="w-full pt-1">
                    <EasyShapeMiniPreview
                      styleId={shape.id}
                      primary={primaryColor}
                      secondary={secondaryColor}
                      monogram={monogram}
                    />
                  </div>

                  <span className="text-xs font-display font-bold leading-tight whitespace-nowrap">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>

          <div>
            <button
              type="button"
              onClick={() => setMoreShapesOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl ml-accent-text hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors min-h-[42px]"
            >
              <span>{en ? 'See more logo shapes' : 'Lihat bentuk logo lainnya'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Langkah 2: Slogan Blog + 1-Ketuk Ide + Posisi Sederhana */}
        <div className="space-y-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="space-y-2.5">
            <label
              htmlFor="easy-blog-slogan"
              className="block text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              {en ? '2. Blog Slogan (short & catchy)' : '2. Slogan di bawah/samping logo'}
            </label>

            <div className="relative">
              <input
                id="easy-blog-slogan"
                type="text"
                value={site.logoSlogan}
                onChange={(e) =>
                  onLiveSiteAppearance({
                    logoSlogan: e.target.value,
                    logoSloganLayout:
                      e.target.value.trim() && currentSloganLayout === 'hidden'
                        ? 'stacked-below'
                        : currentSloganLayout,
                  })
                }
                placeholder={
                  en
                    ? 'Example: Daily stories & cool ideas'
                    : 'Misal: Catatan harian & cerita seruku'
                }
                className="w-full pl-3.5 pr-11 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-[46px] focus:outline-none focus:ring-2 focus:ring-[var(--ml-accent)]"
              />
              {site.logoSlogan.trim() && (
                <button
                  type="button"
                  onClick={() => onLiveSiteAppearance({ logoSlogan: '' }, { immediateRemote: true })}
                  aria-label={en ? 'Clear slogan' : 'Hapus teks slogan'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* 1-Tap Ide Slogan Instan */}
            <div className="space-y-2">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 ml-accent-text shrink-0" />
                <span>
                  {en ? 'Tap one to use right away:' : 'Bingung mikir? Ketuk salah satu:'}
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                {quickIdeas.map((idea) => {
                  const isActive = site.logoSlogan.trim() === idea;
                  return (
                    <button
                      key={idea}
                      type="button"
                      onClick={() => handleSelectSloganIdea(idea)}
                      aria-pressed={isActive}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border transition-colors min-h-[40px] text-left ${
                        isActive
                          ? 'ml-accent-border ml-accent-soft-bg ml-accent-text'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/60 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                      <span>{idea}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4 Pilihan Posisi Slogan Visual */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {en ? '3. Where should the slogan sit?' : '3. Posisi slogan di logo'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {EASY_SLOGAN_POSITIONS.map((pos) => {
                const isSelected = currentSloganLayout === pos.id;
                const label = en ? pos.labelEn : pos.labelId;
                return (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() =>
                      onLiveSiteAppearance({ logoSloganLayout: pos.id }, { immediateRemote: true })
                    }
                    aria-pressed={isSelected}
                    className={`relative flex flex-col items-center justify-center gap-1.5 px-3 py-3 rounded-2xl border-2 transition-all duration-150 min-h-[82px] text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ml-accent)] ${
                      isSelected
                        ? 'ml-accent-border bg-white dark:bg-slate-950 shadow-sm ring-2 ring-[var(--ml-accent)]/20 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/45 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full flex items-center justify-center text-white"
                        style={{ backgroundColor: 'var(--ml-accent)' }}
                      >
                        <Check className="w-2.5 h-2.5" strokeWidth={3} />
                      </span>
                    )}
                    <EasySloganPositionDiagram
                      layoutId={pos.id}
                      primary={primaryColor}
                      secondary={secondaryColor}
                    />
                    <span className="text-xs font-bold whitespace-nowrap">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Modal Bentuk Logo Tambahan */}
      {moreShapesOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="easy-more-shapes-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMoreShapesOpen(false);
          }}
        >
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h4
                  id="easy-more-shapes-title"
                  className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white"
                >
                  {en ? 'More Logo Shapes' : 'Bentuk Logo Lainnya'}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {en
                    ? 'Tap one to try it in your header right away.'
                    : 'Ketuk salah satu bentuk untuk langsung dicoba.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoreShapesOpen(false)}
                aria-label={en ? 'Close' : 'Tutup'}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {EXTRA_EASY_LOGO_SHAPES.map((shape) => {
                const isSelected = currentShapeId === shape.id;
                const label = en ? shape.labelEn : shape.labelId;
                return (
                  <button
                    key={shape.id}
                    type="button"
                    onClick={() => {
                      handleSelectShape(shape);
                      setMoreShapesOpen(false);
                    }}
                    aria-pressed={isSelected}
                    className={`relative flex flex-col items-center justify-center gap-2.5 px-3 py-4 rounded-2xl border-2 transition-all duration-150 min-h-[96px] text-center ${
                      isSelected
                        ? 'ml-accent-border bg-white dark:bg-slate-950 shadow-md ring-2 ring-[var(--ml-accent)]/25 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/45 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center text-white"
                        style={{ backgroundColor: 'var(--ml-accent)' }}
                      >
                        <Check className="w-3 h-3" strokeWidth={3} />
                      </span>
                    )}
                    <div className="w-full pt-1">
                      <EasyShapeMiniPreview
                        styleId={shape.id}
                        primary={primaryColor}
                        secondary={secondaryColor}
                        monogram={monogram}
                      />
                    </div>
                    <span className="text-xs font-display font-bold whitespace-nowrap">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
