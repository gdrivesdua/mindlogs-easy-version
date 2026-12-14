import { normalizeAdSlotId, normalizePublisherId } from './adsense';
import { analyzeHtmlSnippet } from './customSnippets';

export const GATE2_ADSENSE_PROOF_KEY = 'mindlog_gate2_adsense_proof_v1';
export const GATE2_PROOF_EVENT = 'mindlog-gate2-proof-updated';

export interface StoredAdSenseProof {
  publisherId: string;
  proofType: 'script-snippet' | 'ads-txt';
  proofSnippet: string;
  verifiedAt: string;
}

export interface AdSenseProofValidationResult {
  valid: boolean;
  normalizedCaPub: string | null;
  proofType: 'script-snippet' | 'ads-txt' | null;
  issues: string[];
  detail: string;
}

const DUMMY_DIGIT_PATTERNS = [
  /^0+$/,
  /^1+$/,
  /^9+$/,
  /^(\d)\1{5,}$/,
  /^1234567890/,
  /^0123456789/,
  /^9876543210/,
  /1234567890123456/,
];

export function isDummyNumericId(digits: string): boolean {
  const clean = digits.replace(/\D/g, '');
  if (!clean) return true;
  if (DUMMY_DIGIT_PATTERNS.some((re) => re.test(clean))) return true;
  const uniqueDigits = new Set(clean.split(''));
  if (uniqueDigits.size <= 2) return true;
  return false;
}

export function isNonDummyAdSlotId(slotId: string): boolean {
  const clean = normalizeAdSlotId(slotId);
  if (!clean) return false;
  return !isDummyNumericId(clean);
}

export function validateAdSenseCodeProof(
  publisherIdInput: string,
  proofSnippetInput: string,
  en = false
): AdSenseProofValidationResult {
  const issues: string[] = [];
  const parsed = normalizePublisherId(publisherIdInput);
  const rawSnippet = String(proofSnippetInput || '').trim();

  if (!parsed) {
    issues.push(
      en
        ? 'Enter a valid Google AdSense Publisher ID (ca-pub- followed by 10–20 digits).'
        : 'Masukkan Publisher ID Google AdSense yang valid (format ca-pub- diikuti 10–20 digit angka).'
    );
  } else {
    const digits = parsed.pubOnly.replace('pub-', '');
    if (isDummyNumericId(digits)) {
      issues.push(
        en
          ? 'Placeholder or dummy Publisher IDs (like 1234567890123456 or repeating digits) cannot unlock AdSense monetization.'
          : 'Publisher ID contoh/dummy (seperti 1234567890123456 atau angka berulang) tidak dapat membuka fitur monetisasi AdSense.'
      );
    }
  }

  if (!rawSnippet) {
    issues.push(
      en
        ? 'Paste your official Google AdSense <script> tag (pagead2.googlesyndication.com) or verified ads.txt line as proof.'
        : 'Tempel kode resmi Google AdSense (<script> pagead2.googlesyndication.com) atau baris ads.txt resmi Anda sebagai bukti.'
    );
  }

  let detectedType: 'script-snippet' | 'ads-txt' | null = null;
  if (rawSnippet && parsed) {
    const hasScriptProof =
      /https?:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/i.test(rawSnippet) &&
      (rawSnippet.toLowerCase().includes(`client=${parsed.caPub}`) ||
        rawSnippet.toLowerCase().includes(`data-ad-client="${parsed.caPub}"`) ||
        rawSnippet.toLowerCase().includes(`data-ad-client='${parsed.caPub}'`) ||
        rawSnippet.toLowerCase().includes(parsed.caPub));

    const hasAdsTxtProof = new RegExp(
      `^google\\.com\\s*,\\s*${parsed.pubOnly}\\s*,\\s*(?:DIRECT|RESELLER)\\s*,\\s*f08c47fec0942fa0`,
      'im'
    ).test(rawSnippet);

    if (hasScriptProof) {
      detectedType = 'script-snippet';
    } else if (hasAdsTxtProof) {
      detectedType = 'ads-txt';
    } else {
      issues.push(
        en
          ? `The pasted proof snippet does not match "${parsed.caPub}". Include the official Google AdSense adsbygoogle.js script with client=${parsed.caPub} or the exact google.com, ${parsed.pubOnly}, DIRECT, f08c47fec0942fa0 ads.txt line.`
          : `Bukti kode yang ditempel tidak cocok dengan "${parsed.caPub}". Tempel skrip resmi adsbygoogle.js dengan client=${parsed.caPub} atau baris ads.txt tepat: google.com, ${parsed.pubOnly}, DIRECT, f08c47fec0942fa0.`
      );
    }
  }

  const valid = issues.length === 0 && Boolean(parsed) && Boolean(detectedType);
  return {
    valid,
    normalizedCaPub: parsed?.caPub || null,
    proofType: detectedType,
    issues,
    detail: valid
      ? en
        ? `Verified AdSense proof (${detectedType === 'script-snippet' ? 'Official Script' : 'ads.txt'}) for ${parsed!.caPub}.`
        : `Bukti kode AdSense terverifikasi (${detectedType === 'script-snippet' ? 'Skrip Resmi' : 'ads.txt'}) untuk ${parsed!.caPub}.`
      : issues[0] ||
        (en
          ? 'AdSense monetization stays locked until valid proof is verified.'
          : 'Monetisasi AdSense terkunci sampai bukti kode valid terverifikasi.'),
  };
}

export function getStoredAdSenseProof(): StoredAdSenseProof | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(GATE2_ADSENSE_PROOF_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAdSenseProof>;
    if (!parsed.publisherId || !parsed.proofSnippet) return null;
    const check = validateAdSenseCodeProof(parsed.publisherId, parsed.proofSnippet, false);
    if (!check.valid || !check.normalizedCaPub || !check.proofType) return null;
    return {
      publisherId: check.normalizedCaPub,
      proofType: check.proofType,
      proofSnippet: parsed.proofSnippet,
      verifiedAt: parsed.verifiedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveStoredAdSenseProof(
  publisherId: string,
  proofSnippet: string,
  en = false
): AdSenseProofValidationResult {
  const res = validateAdSenseCodeProof(publisherId, proofSnippet, en);
  if (res.valid && res.normalizedCaPub && res.proofType && typeof window !== 'undefined') {
    const payload: StoredAdSenseProof = {
      publisherId: res.normalizedCaPub,
      proofType: res.proofType,
      proofSnippet: proofSnippet.trim(),
      verifiedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(GATE2_ADSENSE_PROOF_KEY, JSON.stringify(payload));
      window.dispatchEvent(new CustomEvent(GATE2_PROOF_EVENT, { detail: payload }));
    } catch {
      // ignore
    }
  }
  return res;
}

export function clearStoredAdSenseProof(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(GATE2_ADSENSE_PROOF_KEY);
    window.dispatchEvent(new CustomEvent(GATE2_PROOF_EVENT, { detail: null }));
  } catch {
    // ignore
  }
}

export function hasVerifiedAdSenseGate2Proof(currentPublisherId: string): boolean {
  const parsed = normalizePublisherId(currentPublisherId);
  if (!parsed) return false;
  const stored = getStoredAdSenseProof();
  if (!stored) return false;
  return stored.publisherId === parsed.caPub;
}

// ============================================================================
// GATE 2: Custom Script Proof Validator
// ============================================================================
export interface CustomScriptProofResult {
  valid: boolean;
  issues: string[];
  summary: string[];
  hasVerifiedProvider: boolean;
}

const PLACEHOLDER_PATTERNS: RegExp[] = [
  /YOUR_[A-Z0-9_]+/i,
  /KODE_[A-Z0-9_]+/i,
  /G-XXXXXXXXXX/i,
  /GTM-XXXXXXX/i,
  /ca-pub-X+/i,
  /ca-pub-1234567890123456/i,
  /domainanda\.com/i,
  /yourdomain\.com/i,
  /\bEXAMPLE_TOKEN\b/i,
  /\bREPLACE_ME\b/i,
];

const OFFICIAL_PROVIDER_MARKERS: Array<{ label: string; test: RegExp }> = [
  { label: 'Google Site Verification', test: /name=["']google-site-verification["']/i },
  { label: 'Google Tag Manager / GA4', test: /googletagmanager\.com|gtag\(/i },
  { label: 'Google AdSense Official Script', test: /pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js/i },
  { label: 'Cloudflare Web Analytics', test: /static\.cloudflareinsights\.com\/beacon\.min\.js/i },
  { label: 'Plausible / Umami Analytics', test: /plausible\.io\/js|umami\./i },
];

export function validateCustomScriptProof(
  headHtml: string,
  bodyHtml: string,
  en = false
): CustomScriptProofResult {
  const head = String(headHtml || '').trim();
  const body = String(bodyHtml || '').trim();
  const combined = `${head}\n${body}`.trim();
  const issues: string[] = [];

  if (!combined) {
    issues.push(
      en
        ? 'Enter at least one verified <head> or <body> snippet before enabling Custom Script injection.'
        : 'Masukkan minimal satu kode <head> atau <body> yang terverifikasi sebelum mengaktifkan Custom Script.'
    );
    return { valid: false, issues, summary: [], hasVerifiedProvider: false };
  }

  for (const pat of PLACEHOLDER_PATTERNS) {
    if (pat.test(combined)) {
      issues.push(
        en
          ? 'Snippet still contains placeholder/dummy values (e.g. G-XXXXXXXXXX, YOUR_..., domainanda.com). Replace with your real code first.'
          : 'Kode masih mengandung contoh/placeholder (misal G-XXXXXXXXXX, YOUR_..., domainanda.com). Ganti dengan kode asli Anda terlebih dahulu.'
      );
      break;
    }
  }

  if (/javascript\s*:/i.test(combined)) {
    issues.push(
      en
        ? 'Unsafe javascript: URI detected. Remove unsafe URIs before activating.'
        : 'Terdeteksi URI javascript: yang tidak aman. Hapus sebelum mengaktifkan.'
    );
  }

  const headAnalysis = analyzeHtmlSnippet(head, 'head', en);
  const bodyAnalysis = analyzeHtmlSnippet(body, 'body', en);

  if (headAnalysis.warnings.length > 0 || bodyAnalysis.warnings.length > 0) {
    issues.push(...headAnalysis.warnings, ...bodyAnalysis.warnings);
  }

  const detectedProviders = OFFICIAL_PROVIDER_MARKERS.filter((m) => m.test.test(combined)).map(
    (m) => m.label
  );

  let hasHttpsExternalScript = false;
  let hasValidMetaOrStyleProof = false;

  if (typeof DOMParser !== 'undefined') {
    const tpl = document.createElement('template');
    tpl.innerHTML = combined;
    const scripts = Array.from(tpl.content.querySelectorAll('script'));
    for (const s of scripts) {
      const src = (s.getAttribute('src') || '').trim();
      if (src) {
        if (/^http:\/\//i.test(src)) {
          issues.push(
            en
              ? `External script "${src}" must use https:// instead of http://.`
              : `Skrip eksternal "${src}" wajib memakai protokol https://.`
          );
        } else if (
          /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(src) &&
          !/example\.com|localhost/i.test(src)
        ) {
          hasHttpsExternalScript = true;
        }
      }
    }

    const metas = Array.from(tpl.content.querySelectorAll('meta'));
    const links = Array.from(tpl.content.querySelectorAll('link'));
    const styles = Array.from(tpl.content.querySelectorAll('style'));
    if (
      metas.some((m) => Boolean(m.getAttribute('name') && m.getAttribute('content'))) ||
      links.some((l) => /^https:\/\//i.test(l.getAttribute('href') || '')) ||
      styles.some((st) => (st.textContent || '').includes('{'))
    ) {
      hasValidMetaOrStyleProof = true;
    }
  } else {
    hasHttpsExternalScript = /<script[^>]+src=["']https:\/\/[^"']+["']/i.test(combined);
    hasValidMetaOrStyleProof =
      /<meta[^>]+content=["'][^"']+["']/i.test(combined) ||
      /<style[^>]*>[\s\S]*\{[\s\S]*\}/i.test(combined);
  }

  const hasProofElement =
    detectedProviders.length > 0 || hasHttpsExternalScript || hasValidMetaOrStyleProof;

  if (!hasProofElement) {
    issues.push(
      en
        ? 'No verified script/verification element found. Provide an official HTTPS <script src="...">, verification <meta>, or valid <style> block.'
        : 'Belum ditemukan bukti skrip atau verifikasi valid. Gunakan <script src="https://..."> resmi, tag <meta> verifikasi, atau blok <style> yang valid.'
    );
  }

  const elementCounts: string[] = [];
  if (headAnalysis.scripts + bodyAnalysis.scripts > 0) {
    elementCounts.push(`${headAnalysis.scripts + bodyAnalysis.scripts} <script>`);
  }
  if (headAnalysis.metas > 0) {
    elementCounts.push(`${headAnalysis.metas} <meta>`);
  }
  if (headAnalysis.styles + bodyAnalysis.styles > 0) {
    elementCounts.push(`${headAnalysis.styles + bodyAnalysis.styles} <style>`);
  }
  if (headAnalysis.links + bodyAnalysis.links > 0) {
    elementCounts.push(`${headAnalysis.links + bodyAnalysis.links} <link>`);
  }

  const summary = [
    ...detectedProviders,
    ...(hasHttpsExternalScript && detectedProviders.length === 0
      ? [en ? 'Verified HTTPS External Script' : 'Skrip Eksternal HTTPS Valid']
      : []),
    ...elementCounts,
  ];

  return {
    valid: issues.length === 0 && hasProofElement,
    issues: Array.from(new Set(issues)),
    summary: Array.from(new Set(summary)),
    hasVerifiedProvider: detectedProviders.length > 0 || hasHttpsExternalScript,
  };
}
