import { Eye, EyeOff, KeyRound, ShieldCheck, X, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isDevPreviewEnvironment } from '../lib/config';
import { hashAdminPassphrase, verifyAdminPassphrase } from '../lib/crypto';
import { isEnglishLang } from '../lib/i18n';
import { verifyD1Secret, verifyGitHubToken } from '../lib/storage/adapter';
import type { AdminSession, DevLogConfig } from '../types/note';

const LOCAL_ADMIN_HASH_KEY = 'devlog_local_admin_hash';
const LOGIN_GUARD_KEY = 'editor_room_login_guard_v1';
const LOCKOUT_STEPS_SEC = [30, 60, 180, 600]; // 30s, 1m, 3m, 10m

interface LoginGuardState {
  failures: number;
  lockedUntil: number;
}

function readLoginGuard(): LoginGuardState {
  if (typeof window === 'undefined') return { failures: 0, lockedUntil: 0 };
  try {
    const raw = window.localStorage.getItem(LOGIN_GUARD_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LoginGuardState>;
      return {
        failures: Number(parsed.failures || 0),
        lockedUntil: Number(parsed.lockedUntil || 0),
      };
    }
  } catch {
    // ignore
  }
  return { failures: 0, lockedUntil: 0 };
}

function recordLocalFailure(): LoginGuardState {
  const prev = readLoginGuard();
  const nextFailures = prev.failures + 1;
  let lockedUntil = 0;
  if (nextFailures >= 3) {
    const stepIdx = Math.min(nextFailures - 3, LOCKOUT_STEPS_SEC.length - 1);
    lockedUntil = Date.now() + LOCKOUT_STEPS_SEC[stepIdx] * 1000;
  }
  const next = { failures: nextFailures, lockedUntil };
  try {
    window.localStorage.setItem(LOGIN_GUARD_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

function resetLocalFailures(): void {
  try {
    window.localStorage.removeItem(LOGIN_GUARD_KEY);
  } catch {
    // ignore
  }
}

interface AdminLoginModalProps {
  config: DevLogConfig;
  onClose: () => void;
  onAuthenticated: (session: AdminSession, rememberInLocalStorage: boolean) => void;
  onOpenGuide?: () => void;
}

export function AdminLoginModal({
  config,
  onClose,
  onAuthenticated,
  onOpenGuide,
}: AdminLoginModalProps) {
  const en = isEnglishLang(config.site.language);
  const isD1Mode = config.storageMode === 'd1' && Boolean(config.d1.workerUrl.trim());
  const isGitHubConfigured =
    config.storageMode === 'github' &&
    Boolean(config.github.owner.trim() && config.github.repo.trim());

  const existingHash =
    config.admin.passwordHash.trim() ||
    (typeof window !== 'undefined' ? window.localStorage.getItem(LOCAL_ADMIN_HASH_KEY) || '' : '');

  const allowPassphraseTab = !isD1Mode && (!isGitHubConfigured || Boolean(existingHash));

  const [authTab, setAuthTab] = useState<'passphrase' | 'github-pat'>(
    isGitHubConfigured ? 'github-pat' : 'passphrase'
  );
  const [secretInput, setSecretInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [rememberToken, setRememberToken] = useState(false);
  const [showDeveloperAuth, setShowDeveloperAuth] = useState(
    () => isD1Mode || isGitHubConfigured
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const devPreview = isDevPreviewEnvironment();
  const [lockRemainingSec, setLockRemainingSec] = useState<number>(() => {
    if (devPreview) {
      resetLocalFailures();
      return 0;
    }
    const g = readLoginGuard();
    return g.lockedUntil > Date.now() ? Math.ceil((g.lockedUntil - Date.now()) / 1000) : 0;
  });

  useEffect(() => {
    if (devPreview || lockRemainingSec <= 0) return;
    const timer = window.setInterval(() => {
      const g = readLoginGuard();
      const rem = g.lockedUntil > Date.now() ? Math.ceil((g.lockedUntil - Date.now()) / 1000) : 0;
      setLockRemainingSec(rem);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [devPreview, lockRemainingSec]);

  const isFirstRunPassphraseSetup =
    !isD1Mode && allowPassphraseTab && authTab === 'passphrase' && !existingHash;

  const handleInstantDevEnter = () => {
    resetLocalFailures();
    onAuthenticated(
      {
        authenticated: true,
        method: 'local-setup',
      },
      false
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!devPreview) {
      const guard = readLoginGuard();
      if (guard.lockedUntil > Date.now()) {
        const rem = Math.ceil((guard.lockedUntil - Date.now()) / 1000);
        setLockRemainingSec(rem);
        setErrorMsg(
          en
            ? `Too many failed attempts. Wait ${rem} seconds before retrying.`
            : `Terlalu banyak percobaan gagal. Tunggu ${rem} detik sebelum mencoba lagi.`
        );
        return;
      }
    }

    if (!secretInput.trim()) {
      setErrorMsg(en ? 'Credential field cannot be empty.' : 'Kolom kredensial tidak boleh kosong.');
      return;
    }

    setLoading(true);
    try {
      if (isD1Mode) {
        await verifyD1Secret(config.d1.workerUrl, secretInput.trim(), en);
        resetLocalFailures();
        onAuthenticated(
          {
            authenticated: true,
            method: 'd1-secret',
            d1Token: secretInput.trim(),
          },
          rememberToken
        );
        return;
      }

      if (authTab === 'github-pat' || !allowPassphraseTab) {
        const user = await verifyGitHubToken(secretInput.trim(), en);
        resetLocalFailures();
        onAuthenticated(
          {
            authenticated: true,
            method: 'github-pat',
            githubToken: secretInput.trim(),
            githubUser: user.login,
          },
          rememberToken
        );
        return;
      }

      // Passphrase mode (PBKDF2 210k iterasi)
      if (isFirstRunPassphraseSetup) {
        if (secretInput.length < 12) {
          throw new Error(
            en
              ? 'Initial Writing Studio password must be at least 12 characters.'
              : 'Password Ruang Tulis pertama kali minimal 12 karakter.'
          );
        }
        if (secretInput !== confirmInput) {
          throw new Error(
            en ? 'Password confirmation does not match.' : 'Konfirmasi password tidak cocok.'
          );
        }
        const hash = await hashAdminPassphrase(secretInput);
        window.localStorage.setItem(LOCAL_ADMIN_HASH_KEY, hash);
        resetLocalFailures();
        onAuthenticated(
          {
            authenticated: true,
            method: 'local-setup',
          },
          rememberToken
        );
        return;
      }

      const valid = await verifyAdminPassphrase(secretInput, existingHash);
      if (!valid) {
        throw new Error(en ? 'Incorrect Writing Studio password.' : 'Password Ruang Tulis salah.');
      }

      resetLocalFailures();
      onAuthenticated(
        {
          authenticated: true,
          method: 'passphrase',
        },
        rememberToken
      );
    } catch (err) {
      if (!devPreview) {
        const nextGuard = recordLocalFailure();
        if (nextGuard.lockedUntil > Date.now()) {
          const rem = Math.ceil((nextGuard.lockedUntil - Date.now()) / 1000);
          setLockRemainingSec(rem);
        }
      }
      setErrorMsg(
        err instanceof Error
          ? err.message
          : en
          ? 'Authentication failed.'
          : 'Autentikasi gagal.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-login-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h2 id="admin-login-title" className="text-lg font-display font-bold text-slate-900 dark:text-white">
                {isFirstRunPassphraseSetup
                  ? en
                    ? 'Create Writing Studio Password'
                    : 'Buat Password Ruang Tulis'
                  : en
                  ? 'Sign in to Writing Studio'
                  : 'Masuk ke Ruang Tulis'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isD1Mode
                  ? en
                    ? 'Connected to Cloudflare D1 Worker'
                    : 'Terhubung ke Cloudflare D1 Worker'
                  : isGitHubConfigured
                  ? `Repo: ${config.github.owner}/${config.github.repo}`
                  : en
                  ? 'Your private writing space in this browser'
                  : 'Ruang menulis pribadi di browser ini'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={en ? 'Close dialog' : 'Tutup dialog'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {devPreview && (
          <div className="mb-5 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/90 dark:bg-emerald-950/40 space-y-2.5">
            <p className="text-xs font-medium text-emerald-900 dark:text-emerald-200 leading-relaxed">
              {en
                ? 'Quick preview mode ready! Enter your Writing Studio right away.'
                : 'Mode pratinjau cepat siap! Kamu bisa langsung masuk ke Ruang Tulis.'}
            </p>
            <button
              type="button"
              onClick={handleInstantDevEnter}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors min-h-[40px]"
            >
              <Zap className="w-4 h-4" />
              <span>
                {en
                  ? 'Open Writing Studio Now'
                  : 'Masuk ke Ruang Tulis Sekarang'}
              </span>
            </button>
          </div>
        )}

        {!isD1Mode && allowPassphraseTab && !isGitHubConfigured && (
          <div className="mb-3 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setShowDeveloperAuth((prev) => {
                  const next = !prev;
                  if (!next) setAuthTab('passphrase');
                  return next;
                });
                setErrorMsg(null);
              }}
              className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 underline underline-offset-2"
            >
              {showDeveloperAuth
                ? en
                  ? 'Hide Developer Options'
                  : 'Sembunyikan Opsi Pengembang'
                : en
                ? 'Developer Options (GitHub PAT)'
                : 'Opsi Pengembang (GitHub PAT)'}
            </button>
          </div>
        )}

        {!isD1Mode && allowPassphraseTab && (isGitHubConfigured || showDeveloperAuth) && (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 mb-5">
            <button
              type="button"
              onClick={() => {
                setAuthTab('passphrase');
                setErrorMsg(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                authTab === 'passphrase'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {en ? 'Local Password' : 'Password Lokal'}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('github-pat');
                setErrorMsg(null);
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                authTab === 'github-pat'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              GitHub PAT
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isFirstRunPassphraseSetup && (
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed p-3 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              {en
                ? 'Create a unique password (min. 12 characters) so only you can write and change your blog settings on this device.'
                : 'Buat password unik (min. 12 karakter) supaya cuma kamu yang bisa menulis dan mengubah tampilan blog di perangkat ini.'}
            </p>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {isD1Mode
                ? 'Worker Secret Token (ADMIN_SECRET)'
                : authTab === 'github-pat' || !allowPassphraseTab
                ? 'GitHub Fine-Grained Personal Access Token'
                : isFirstRunPassphraseSetup
                ? en
                  ? 'New Writing Studio Password (min. 12 chars)'
                  : 'Password Ruang Tulis Baru (min. 12 karakter)'
                : en
                ? 'Writing Studio Password'
                : 'Password Ruang Tulis'}
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showSecret ? 'text' : 'password'}
                value={secretInput}
                onChange={(e) => setSecretInput(e.target.value)}
                placeholder={
                  authTab === 'github-pat' && !isD1Mode
                    ? en
                      ? 'github_pat_... or ghp_...'
                      : 'github_pat_... atau ghp_...'
                    : en
                    ? 'Enter password...'
                    : 'Masukkan password...'
                }
                autoFocus
                className="w-full pl-9 pr-10 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[42px]"
              />
              <button
                type="button"
                onClick={() => setShowSecret((prev) => !prev)}
                aria-label={
                  showSecret
                    ? en
                      ? 'Hide'
                      : 'Sembunyikan'
                    : en
                    ? 'Show'
                    : 'Tampilkan'
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {isFirstRunPassphraseSetup && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {en ? 'Confirm Writing Studio Password' : 'Ulangi Password Ruang Tulis'}
              </label>
              <input
                type={showSecret ? 'text' : 'password'}
                value={confirmInput}
                onChange={(e) => setConfirmInput(e.target.value)}
                placeholder={en ? 'Re-type password...' : 'Ketik ulang password...'}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600 min-h-[42px]"
              />
            </div>
          )}

          {(authTab === 'github-pat' || !allowPassphraseTab || isD1Mode) && (
            <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberToken}
                onChange={(e) => setRememberToken(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-600"
              />
              <span>
                {en ? (
                  <>
                    Remember token in this browser (<code className="font-mono">localStorage</code>). When unchecked, the token is kept only for the active tab (<code className="font-mono">sessionStorage</code>).
                  </>
                ) : (
                  <>
                    Ingat token di browser ini (<code className="font-mono">localStorage</code>). Jika tidak dicentang, token hanya disimpan di sesi tab aktif (<code className="font-mono">sessionStorage</code>).
                  </>
                )}
              </span>
            </label>
          )}

          {lockRemainingSec > 0 && (
            <p role="alert" className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              {en
                ? `Anti-brute-force protection active: wait ${lockRemainingSec} seconds before retrying.`
                : `Proteksi anti-brute-force aktif: tunggu ${lockRemainingSec} detik sebelum mencoba kembali.`}
            </p>
          )}

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-red-700 dark:text-red-400">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 min-h-[42px]"
            >
              {en ? 'Cancel' : 'Batal'}
            </button>
            <button
              type="submit"
              disabled={loading || lockRemainingSec > 0}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-slate-900 text-white dark:bg-blue-600 hover:opacity-90 disabled:opacity-60 min-h-[42px]"
            >
              {loading
                ? en
                  ? 'Verifying...'
                  : 'Memverifikasi...'
                : lockRemainingSec > 0
                ? en
                  ? `Locked (${lockRemainingSec}s)`
                  : `Terkunci (${lockRemainingSec}d)`
                : isFirstRunPassphraseSetup
                ? en
                  ? 'Save & Sign In'
                  : 'Simpan & Masuk'
                : en
                ? 'Open Writing Studio'
                : 'Masuk Ruang Tulis'}
            </button>
          </div>
        </form>

        {onOpenGuide && (
          <div className="mt-4 pt-3.5 border-t border-slate-200 dark:border-slate-800 text-center">
            <button
              type="button"
              onClick={onOpenGuide}
              className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-4"
            >
              {en
                ? 'Setting up your own blog for the first time? Open Setup Wizard'
                : 'Baru pertama pasang blog sendiri? Buka Panduan Instalasi Mode Easy'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
