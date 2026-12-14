import { PartyPopper, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { isEnglishLang } from '../lib/i18n';
import type { SiteLanguage } from '../types/note';

export const CELEBRATION_EVENT = 'mindlog-celebrate';

export interface CelebrationPayload {
  title: string;
  subtitle?: string;
  emoji?: string;
}

export function triggerCelebration(payload: CelebrationPayload): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<CelebrationPayload>(CELEBRATION_EVENT, { detail: payload }));
}

interface ConfettiPiece {
  id: number;
  leftPct: number;
  delayMs: number;
  durationMs: number;
  color: string;
  sizePx: number;
  rotateDeg: number;
}

const CONFETTI_COLORS = [
  '#2563eb',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#06b6d4',
];

function createConfettiPieces(count = 36): ConfettiPiece[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: idx,
    leftPct: Math.round(((idx + 0.5) / count) * 96 + ((idx % 3) - 1) * 1.5),
    delayMs: (idx % 7) * 45,
    durationMs: 1300 + (idx % 5) * 180,
    color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
    sizePx: 7 + (idx % 4) * 2,
    rotateDeg: (idx * 47) % 360,
  }));
}

interface ConfettiCelebrationProps {
  language?: SiteLanguage;
}

export function ConfettiCelebration({ language = 'id-ID' }: ConfettiCelebrationProps) {
  const en = isEnglishLang(language);
  const [active, setActive] = useState<CelebrationPayload | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const syncMotion = () => setReducedMotion(Boolean(mq?.matches));
    syncMotion();
    mq?.addEventListener?.('change', syncMotion);

    let clearTimer: number | null = null;
    const onCelebrate = (event: Event) => {
      const custom = event as CustomEvent<CelebrationPayload>;
      const detail = custom.detail || {
        title: en ? 'Awesome job!' : 'Keren banget!',
      };
      setActive(detail);
      setPieces(mq?.matches ? [] : createConfettiPieces(36));
      if (clearTimer !== null) window.clearTimeout(clearTimer);
      clearTimer = window.setTimeout(() => {
        setActive(null);
      }, 3800);
    };

    window.addEventListener(CELEBRATION_EVENT, onCelebrate);
    return () => {
      window.removeEventListener(CELEBRATION_EVENT, onCelebrate);
      mq?.removeEventListener?.('change', syncMotion);
      if (clearTimer !== null) window.clearTimeout(clearTimer);
    };
  }, [en]);

  if (!active) return null;

  return (
    <>
      {!reducedMotion && pieces.length > 0 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[70] pointer-events-none overflow-hidden"
        >
          <style>{`
            @keyframes mindlog-confetti-fall {
              0% {
                transform: translate3d(0, -16px, 0) rotate(0deg);
                opacity: 1;
              }
              80% {
                opacity: 1;
              }
              100% {
                transform: translate3d(0, 92vh, 0) rotate(420deg);
                opacity: 0;
              }
            }
          `}</style>
          {pieces.map((p) => (
            <span
              key={p.id}
              style={{
                left: `${Math.max(2, Math.min(98, p.leftPct))}%`,
                top: '-12px',
                width: `${p.sizePx}px`,
                height: `${Math.round(p.sizePx * 1.35)}px`,
                backgroundColor: p.color,
                transform: `rotate(${p.rotateDeg}deg)`,
                animation: `mindlog-confetti-fall ${p.durationMs}ms cubic-bezier(0.22, 0.72, 0.35, 1) ${p.delayMs}ms forwards`,
              }}
              className="absolute rounded-xs"
            />
          ))}
        </div>
      )}

      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-5 right-4 sm:right-6 z-[75] max-w-sm rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900 px-4 py-3.5 shadow-xl flex items-start gap-3 transition-all duration-150"
      >
        <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center shrink-0 text-lg">
          {active.emoji ? (
            <span aria-hidden="true">{active.emoji}</span>
          ) : (
            <PartyPopper className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-display font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <span>{active.title}</span>
            <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          </p>
          {active.subtitle && (
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {active.subtitle}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setActive(null)}
          aria-label={en ? 'Close notice' : 'Tutup notifikasi'}
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors shrink-0"
        >
          <span aria-hidden="true" className="text-sm leading-none">&times;</span>
        </button>
      </div>
    </>
  );
}
