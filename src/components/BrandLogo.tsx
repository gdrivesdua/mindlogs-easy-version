import type { CSSProperties } from 'react';
import {
  extractLogoMonogram,
  resolveLogoFontFamily,
  resolveLogoSloganTypography,
  splitWordmarkAccent,
} from '../lib/logoThemes';
import { resolveLogoVariant } from '../lib/palettes';
import type {
  LogoFontId,
  LogoSloganFontId,
  LogoSloganLayoutId,
  LogoStyleMode,
  LogoWordmarkMode,
  ThemePaletteId,
} from '../types/note';

export interface BrandLogoProps {
  logoText: string;
  logoSlogan?: string;
  palette: ThemePaletteId;
  logoStyle: LogoStyleMode;
  logoFont?: LogoFontId;
  logoSloganLayout?: LogoSloganLayoutId;
  logoSloganFont?: LogoSloganFontId;
  logoWordmarkMode?: LogoWordmarkMode;
  compactMobile?: boolean;
  alwaysShowSloganPreview?: boolean;
  previewTheme?: 'light' | 'dark';
  className?: string;
}

export function BrandLogo({
  logoText,
  logoSlogan = '',
  palette,
  logoStyle,
  logoFont = 'auto',
  logoSloganLayout = 'stacked-below',
  logoSloganFont = 'auto',
  logoWordmarkMode = 'solid',
  compactMobile = false,
  alwaysShowSloganPreview = false,
  previewTheme,
  className = '',
}: BrandLogoProps) {
  const variant = resolveLogoVariant(palette, logoStyle);
  const displayText = (logoText || '').trim() || 'Mind Log';
  const trimmedSlogan = (logoSlogan || '').trim();
  const effectiveSloganLayout: LogoSloganLayoutId =
    trimmedSlogan && logoSloganLayout !== 'hidden' ? logoSloganLayout : 'hidden';

  const logoFontFamily = resolveLogoFontFamily(logoFont, variant);
  const sloganTypo = resolveLogoSloganTypography(logoSloganFont, logoFont, variant);
  const { lead, accent } = splitWordmarkAccent(displayText);
  const monogram = extractLogoMonogram(displayText);

  const cssVars = {
    '--ml-logo-font': logoFontFamily,
    '--ml-slogan-font': sloganTypo.cssFamily,
  } as CSSProperties;

  const wordmarkColor =
    previewTheme === 'dark'
      ? '#f8fafc'
      : previewTheme === 'light'
      ? '#0f172a'
      : undefined;

  const sloganColor =
    effectiveSloganLayout === 'kicker-above' || effectiveSloganLayout === 'accent-tag-inline'
      ? undefined
      : previewTheme === 'dark'
      ? '#cbd5e1'
      : previewTheme === 'light'
      ? '#475569'
      : undefined;

  return (
    <span
      data-logo-variant={variant}
      data-slogan-layout={effectiveSloganLayout}
      data-compact={compactMobile ? 'true' : undefined}
      data-preview={alwaysShowSloganPreview ? 'true' : undefined}
      style={cssVars}
      className={`ml-logo text-left ${className}`.trim()}
    >
      <span
        className="ml-logo-wordmark"
        data-wordmark-mode={logoWordmarkMode}
        style={
          wordmarkColor && variant !== 'auto-terminal' && variant !== 'terminal-badge'
            ? { color: wordmarkColor }
            : undefined
        }
      >
        {variant === 'monogram-emblem' && (
          <span className="ml-logo-monogram" aria-hidden="true">
            {monogram}
          </span>
        )}
        <span className="ml-logo-text">
          {logoWordmarkMode === 'solid' || !lead ? (
            displayText
          ) : (
            <>
              <span className="ml-logo-lead-part">{lead}</span>
              <span className="ml-logo-accent-part">{accent}</span>
            </>
          )}
        </span>
      </span>

      {trimmedSlogan && effectiveSloganLayout !== 'hidden' && (
        <span className="ml-logo-slogan-wrap">
          {effectiveSloganLayout === 'inline-divider' && (
            <span className="ml-logo-slogan-sep" aria-hidden="true">
              |
            </span>
          )}
          {effectiveSloganLayout === 'inline-slash' && (
            <span className="ml-logo-slogan-sep" aria-hidden="true">
              /
            </span>
          )}
          <span
            className="ml-logo-slogan"
            style={{
              fontStyle: sloganTypo.isItalic ? 'italic' : undefined,
              textTransform: sloganTypo.isUppercase ? 'uppercase' : undefined,
              letterSpacing: sloganTypo.isUppercase ? '0.07em' : undefined,
              color: sloganColor,
            }}
          >
            {trimmedSlogan}
          </span>
        </span>
      )}
    </span>
  );
}
