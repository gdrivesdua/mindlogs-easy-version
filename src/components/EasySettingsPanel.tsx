import {
  Camera,
  Check,
  ChevronRight,
  Lock,
  Moon,
  Palette,
  RefreshCw,
  Save,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  convertUploadedFileToFaviconIco,
  type GeneratedFaviconResult,
} from '../lib/faviconGenerator';
import {
  EASY_MAIN_THEME_IDS,
  THEME_PALETTES,
  getEasyThemeName,
  type PaletteDefinition,
} from '../lib/palettes';
import {
  getPaletteUnlockStatus,
  type TeenProgressState,
} from '../lib/teenProgress';
import type {
  DevLogConfig,
  SiteLanguage,
  ThemeBackgroundMode,
  ThemePaletteId,
} from '../types/note';
import { EasyLogoSloganPicker } from './EasyLogoSloganPicker';

interface EasySettingsPanelProps {
  cfgDraft: DevLogConfig;
  isDark: boolean;
  en: boolean;
  teenProgress: TeenProgressState;
  proGateUnlocked: boolean;
  newAdminPass: string;
  onChangeNewAdminPass: (value: string) => void;
  savingConfig: boolean;
  configJustSaved: boolean;
  autoFaviconPreview: GeneratedFaviconResult | null;
  onSelectPalette: (paletteId: ThemePaletteId, bgMode?: ThemeBackgroundMode) => void;
  onLiveSiteAppearance: (
    patch: Partial<DevLogConfig['site']>,
    options?: { immediateRemote?: boolean }
  ) => void;
  onChangeLanguage: (lang: SiteLanguage) => void;
  onSubmitSettings: (e?: React.FormEvent) => void;
  onStatusMessage: (msg: string | null) => void;
}

export function EasySettingsPanel({
  cfgDraft,
  isDark,
  en,
  teenProgress,
  proGateUnlocked,
  newAdminPass,
  onChangeNewAdminPass,
  savingConfig,
  configJustSaved,
  autoFaviconPreview,
  onSelectPalette,
  onLiveSiteAppearance,
  onChangeLanguage,
  onSubmitSettings,
  onStatusMessage,
}: EasySettingsPanelProps) {
  const [moreThemesOpen, setMoreThemesOpen] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!moreThemesOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreThemesOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [moreThemesOpen]);

  const mainThemes = useMemo<PaletteDefinition[]>(() => {
    return EASY_MAIN_THEME_IDS.map((id) =>
      THEME_PALETTES.find((p) => p.id === id)
    ).filter((p): p is PaletteDefinition => Boolean(p));
  }, []);

  const { unlockedSecondaryThemes, lockedTeaserTheme } = useMemo(() => {
    const mainSet = new Set<ThemePaletteId>(EASY_MAIN_THEME_IDS);
    const unlocked: PaletteDefinition[] = [];
    let teaser: PaletteDefinition | null = null;

    for (const palette of THEME_PALETTES) {
      if (mainSet.has(palette.id)) continue;
      const status = getPaletteUnlockStatus(palette.id, teenProgress, proGateUnlocked);
      if (status.unlocked) {
        unlocked.push(palette);
      } else if (!teaser) {
        teaser = palette;
      }
    }

    return { unlockedSecondaryThemes: unlocked, lockedTeaserTheme: teaser };
  }, [proGateUnlocked, teenProgress]);

  const isMainThemeSelected = EASY_MAIN_THEME_IDS.includes(cfgDraft.site.palette);
  const activeAvatarSrc =
    cfgDraft.site.faviconUrl?.trim() || autoFaviconPreview?.dataUrl || '';
  const blogInitials = useMemo(() => {
    const raw = (cfgDraft.site.logoText || cfgDraft.site.author || 'ML').trim();
    const parts = raw.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
    }
    return raw.slice(0, 2).toUpperCase() || 'ML';
  }, [cfgDraft.site.author, cfgDraft.site.logoText]);

  const handlePhotoSelect = async (file: File | undefined) => {
    if (!file) return;
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      const converted = await convertUploadedFileToFaviconIco(file, en);
      onLiveSiteAppearance({ faviconUrl: converted.dataUrl }, { immediateRemote: true });
      onStatusMessage(
        en
          ? 'Profile photo updated!'
          : 'Foto profil berhasil dipasang!'
      );
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : en
          ? 'Could not use that image. Try a PNG or JPG photo.'
          : 'Foto gagal diproses. Coba pilih gambar PNG atau JPG.'
      );
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <>
      <form onSubmit={onSubmitSettings} className="space-y-6">
        {/* 1. PILIH WARNA FAVORITMU */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl ml-accent-soft-bg flex items-center justify-center shrink-0">
                <Palette className="w-5 h-5 ml-accent-text" />
              </div>
              <h3 className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white">
                {en ? 'Pick Your Favorite Color' : 'Pilih Warna Favoritmu'}
              </h3>
            </div>

            <div
              role="group"
              aria-label={en ? 'Background brightness' : 'Mode latar'}
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0"
            >
              <button
                type="button"
                onClick={() => onSelectPalette(cfgDraft.site.palette, 'light')}
                aria-pressed={!isDark}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors min-h-[40px] whitespace-nowrap ${
                  !isDark
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>{en ? 'Light' : 'Terang'}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectPalette(cfgDraft.site.palette, 'dark')}
                aria-pressed={isDark}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors min-h-[40px] whitespace-nowrap ${
                  isDark
                    ? 'bg-slate-950 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>{en ? 'Dark' : 'Gelap'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {mainThemes.map((palette) => {
              const isSelected = cfgDraft.site.palette === palette.id;
              const shortName = getEasyThemeName(palette.id, en);
              const dots = palette.colors.slice(0, 5);
              return (
                <button
                  key={palette.id}
                  type="button"
                  onClick={() => onSelectPalette(palette.id)}
                  aria-pressed={isSelected}
                  aria-label={shortName}
                  className={`relative flex flex-col items-center justify-center gap-3 px-3 py-4 rounded-2xl border-2 transition-all duration-200 min-h-[104px] text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ml-accent)] ${
                    isSelected
                      ? 'ml-accent-border bg-white dark:bg-slate-950 shadow-md scale-[1.03] ring-2 ring-[var(--ml-accent)]/25'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/45 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-900'
                  }`}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center text-white shadow-xs"
                      style={{ backgroundColor: 'var(--ml-accent)' }}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </span>
                  )}

                  <div className="flex items-center justify-center gap-1 sm:gap-1.5 pt-1">
                    {dots.map((hex, idx) => (
                      <span
                        key={`${palette.id}-${hex}-${idx}`}
                        className="w-5 h-5 sm:w-6 sm:h-6 rounded-full border border-slate-300/80 dark:border-slate-600/80 shadow-xs shrink-0"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>

                  <span className="text-sm font-display font-bold text-slate-900 dark:text-white tracking-tight">
                    {shortName}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setMoreThemesOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl ml-accent-text hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors min-h-[44px]"
            >
              <span>{en ? 'See more themes' : 'Lihat tema lainnya'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            {!isMainThemeSelected && (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {en ? 'Currently using:' : 'Sedang dipakai:'}{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {getEasyThemeName(cfgDraft.site.palette, en)}
                </strong>
              </span>
            )}
          </div>
        </section>

        {/* 2. BENTUK LOGO & SLOGAN BLOG */}
        <EasyLogoSloganPicker
          site={cfgDraft.site}
          isDark={isDark}
          en={en}
          onLiveSiteAppearance={onLiveSiteAppearance}
        />

        {/* 3. FOTO PROFIL & TENTANG KAMU */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl ml-accent-soft-bg flex items-center justify-center shrink-0">
                <User className="w-5 h-5 ml-accent-text" />
              </div>
              <h3 className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white">
                {en ? 'Profile Photo & About You' : 'Foto Profil & Tentang Kamu'}
              </h3>
            </div>

            <div
              role="group"
              aria-label={en ? 'Blog language' : 'Bahasa blog'}
              className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <button
                type="button"
                onClick={() => onChangeLanguage('id-ID')}
                aria-pressed={cfgDraft.site.language !== 'en-US'}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors min-h-[36px] ${
                  cfgDraft.site.language !== 'en-US'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Indonesia
              </button>
              <button
                type="button"
                onClick={() => onChangeLanguage('en-US')}
                aria-pressed={cfgDraft.site.language === 'en-US'}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors min-h-[36px] ${
                  cfgDraft.site.language === 'en-US'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* Foto Profil */}
          <div className="flex flex-wrap items-center gap-4 p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/40">
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center shrink-0 shadow-xs">
              {activeAvatarSrc ? (
                <img
                  src={activeAvatarSrc}
                  alt={en ? 'Profile photo' : 'Foto profil'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-lg font-display font-bold ml-accent-text">
                  {blogInitials}
                </span>
              )}
            </div>

            <div className="flex-1 min-w-[200px] space-y-2">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {en ? 'Profile Photo & Blog Icon' : 'Foto Profil & Ikon Blog'}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml,.ico,image/x-icon"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    void handlePhotoSelect(file);
                  }}
                />
                <button
                  type="button"
                  disabled={photoBusy}
                  onClick={() => photoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[44px] disabled:opacity-50 transition-colors"
                >
                  <Camera className="w-4 h-4" />
                  <span>
                    {photoBusy
                      ? en
                        ? 'Processing...'
                        : 'Memasang...'
                      : cfgDraft.site.faviconUrl?.trim()
                      ? en
                        ? 'Change Photo'
                        : 'Ganti Foto'
                      : en
                      ? 'Choose Photo'
                      : 'Pilih Foto'}
                  </span>
                </button>

                {cfgDraft.site.faviconUrl?.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoError(null);
                      onLiveSiteAppearance({ faviconUrl: '' }, { immediateRemote: true });
                      onStatusMessage(
                        en
                          ? 'Switched back to initial icon.'
                          : 'Kembali memakai ikon inisial otomatis.'
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 min-h-[44px] transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{en ? 'Use Initials' : 'Pakai Inisial'}</span>
                  </button>
                )}
              </div>
              {photoError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{photoError}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="easy-writer-name"
                className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                {en ? 'Your Name' : 'Nama Penulis'}
              </label>
              <input
                id="easy-writer-name"
                type="text"
                value={cfgDraft.site.author}
                onChange={(e) => onLiveSiteAppearance({ author: e.target.value })}
                placeholder={en ? 'Your name or nickname' : 'Nama atau panggilanmu'}
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 min-h-[46px]"
              />
            </div>

            <div>
              <label
                htmlFor="easy-blog-bio"
                className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5"
              >
                {en ? 'Short Bio' : 'Tentang Singkat Blog'}
              </label>
              <input
                id="easy-blog-bio"
                type="text"
                value={cfgDraft.site.description}
                onChange={(e) => onLiveSiteAppearance({ description: e.target.value })}
                placeholder={
                  en
                    ? 'Stories, hobbies, and favorite things...'
                    : 'Misal: Tempat nulis cerita harian, hobi, dan hal seru!'
                }
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 min-h-[46px]"
              />
            </div>
          </div>
        </section>

        {/* 3. KATA SANDI */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl ml-accent-soft-bg flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 ml-accent-text" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white">
                {en ? 'Password' : 'Kata Sandi'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {en
                  ? 'Leave empty if you do not want to change your password.'
                  : 'Kosongkan saja kalau tidak ingin mengganti kata sandi masuk.'}
              </p>
            </div>
          </div>

          <div className="max-w-md">
            <label
              htmlFor="easy-new-password"
              className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5"
            >
              {en ? 'New Password (min. 12 characters)' : 'Kata Sandi Baru (min. 12 karakter)'}
            </label>
            <input
              id="easy-new-password"
              type="password"
              value={newAdminPass}
              onChange={(e) => onChangeNewAdminPass(e.target.value)}
              placeholder={
                en ? 'Leave empty to keep current...' : 'Kosongkan jika tidak diganti...'
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 min-h-[46px]"
            />
          </div>
        </section>

        {/* SATU TOMBOL SIMPAN JELAS */}
        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={savingConfig}
            className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-bold rounded-xl shadow-sm transition-all min-h-[48px] disabled:opacity-60 ${
              configJustSaved
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'ml-cta-btn'
            }`}
          >
            {savingConfig ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : configJustSaved ? (
              <Check className="w-4 h-4" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>
              {savingConfig
                ? en
                  ? 'Saving...'
                  : 'Menyimpan...'
                : configJustSaved
                ? en
                  ? 'Saved!'
                  : 'Tersimpan!'
                : en
                ? 'Save Settings'
                : 'Simpan Pengaturan'}
            </span>
          </button>
        </div>
      </form>

      {/* BOTTOM SHEET / MODAL: LIHAT TEMA LAINNYA */}
      {moreThemesOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="easy-more-themes-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setMoreThemesOpen(false);
            }
          }}
        >
          <div className="w-full sm:max-w-2xl max-h-[85vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h4
                  id="easy-more-themes-title"
                  className="text-base sm:text-lg font-display font-bold text-slate-900 dark:text-white"
                >
                  {en ? 'More Color Themes' : 'Pilih Tema Warna Lainnya'}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {en
                    ? 'Tap any theme to try it right away.'
                    : 'Ketuk salah satu warna untuk langsung mencobanya.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoreThemesOpen(false)}
                aria-label={en ? 'Close' : 'Tutup'}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {unlockedSecondaryThemes.map((palette) => {
                const isSelected = cfgDraft.site.palette === palette.id;
                const shortName = getEasyThemeName(palette.id, en);
                const dots = palette.colors.slice(0, 5);
                return (
                  <button
                    key={palette.id}
                    type="button"
                    onClick={() => {
                      onSelectPalette(palette.id);
                      setMoreThemesOpen(false);
                    }}
                    aria-pressed={isSelected}
                    className={`relative flex flex-col items-center justify-center gap-2.5 px-3 py-4 rounded-2xl border-2 transition-all duration-200 min-h-[92px] text-center ${
                      isSelected
                        ? 'ml-accent-border bg-white dark:bg-slate-950 shadow-md scale-[1.03] ring-2 ring-[var(--ml-accent)]/25'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/45 hover:border-slate-300 dark:hover:border-slate-700'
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
                    <div className="flex items-center justify-center gap-1">
                      {dots.map((hex, idx) => (
                        <span
                          key={`${palette.id}-${hex}-${idx}`}
                          className="w-5 h-5 rounded-full border border-slate-300/80 dark:border-slate-600/80 shrink-0"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <span className="text-xs sm:text-sm font-display font-bold text-slate-900 dark:text-white">
                      {shortName}
                    </span>
                  </button>
                );
              })}

              {/* Maksimal 1 tema terkunci sebagai teaser lembut */}
              {lockedTeaserTheme && (
                <div
                  aria-disabled="true"
                  className="relative flex flex-col items-center justify-center gap-2 px-3 py-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/30 opacity-75 min-h-[92px] text-center"
                >
                  <div className="flex items-center justify-center gap-1 opacity-75">
                    {lockedTeaserTheme.colors.slice(0, 5).map((hex, idx) => (
                      <span
                        key={`teaser-${lockedTeaserTheme.id}-${hex}-${idx}`}
                        className="w-5 h-5 rounded-full border border-slate-300/80 dark:border-slate-600/80 shrink-0"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                  <div className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-300">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>{getEasyThemeName(lockedTeaserTheme.id, en)}</span>
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                    {en ? 'Keep writing to unlock' : 'Terus menulis untuk buka'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
