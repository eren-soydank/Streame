import { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, X, Info } from 'lucide-react';

export interface ToastProps {
  message: string;
  variant?: 'success' | 'error' | 'info';
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
  durationMs?: number;
}

export function Toast({
  message,
  variant = 'info',
  actionLabel,
  onAction,
  onDismiss,
  durationMs = 4500,
}: ToastProps) {
  useEffect(() => {
    if (durationMs <= 0) return;
    const timer = window.setTimeout(onDismiss, durationMs);
    return () => window.clearTimeout(timer);
  }, [durationMs, onDismiss]);

  const Icon =
    variant === 'success'
      ? CheckCircle2
      : variant === 'error'
        ? AlertTriangle
        : Info;

  const borderClass =
    variant === 'success'
      ? 'border-emerald-500/35 bg-[#121c18]/95'
      : variant === 'error'
        ? 'border-amber-500/40 bg-[#1c1710]/95'
        : 'border-white/15 bg-[#1c1c24]/95';

  const iconClass =
    variant === 'success'
      ? 'text-emerald-400'
      : variant === 'error'
        ? 'text-amber-400'
        : 'text-sky-400';

  return (
    <div
      role="status"
      className={`fixed left-1/2 -translate-x-1/2 bottom-24 md:bottom-8 z-[60] max-w-[calc(100vw-2rem)] sm:max-w-md w-max flex items-center gap-3 px-4 py-3 rounded-2xl border backdrop-blur-xl shadow-2xl shadow-black/60 ${borderClass}`}
    >
      <Icon className={`w-4 h-4 shrink-0 ${iconClass}`} />
      <span className="text-xs sm:text-sm text-white/95 leading-snug">{message}</span>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white transition"
        >
          {actionLabel}
        </button>
      )}
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="shrink-0 p-1 rounded-full text-slate-400 hover:text-white transition"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
