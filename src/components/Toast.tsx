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
    variant === 'error'
      ? 'border-[#e50914]/45 bg-[#141414]/95'
      : 'border-white/[0.12] bg-[#141414]/95';

  const iconClass =
    variant === 'error'
      ? 'text-[#e50914]'
      : variant === 'success'
        ? 'text-white'
        : 'text-neutral-300';

  return (
    <div
      role="status"
      className={`fixed left-1/2 -translate-x-1/2 bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] md:bottom-8 z-[60] w-[calc(100vw-2rem)] sm:w-max sm:max-w-md flex items-center gap-2.5 px-4 py-2.5 rounded-lg border backdrop-blur-xl shadow-2xl shadow-black/80 ${borderClass}`}
    >
      <Icon className={`w-4 h-4 shrink-0 ${iconClass}`} />
      <span className="flex-1 min-w-0 text-xs sm:text-sm text-white leading-snug break-words">
        {message}
      </span>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="shrink-0 min-h-[36px] text-xs font-semibold px-3 py-1 rounded-md bg-[#242424] hover:bg-[#333333] text-white transition"
        >
          {actionLabel}
        </button>
      )}
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="shrink-0 w-9 h-9 -mr-1.5 flex items-center justify-center rounded-md text-neutral-400 hover:text-white transition"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
