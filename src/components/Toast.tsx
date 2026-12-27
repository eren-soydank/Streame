import { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, X, Info } from 'lucide-react';

export interface ToastProps {
  message: string;
  variant?: 'success' | 'error' | 'info';
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  onDismiss: () => void;
  durationMs?: number;
}

export function Toast({
  message,
  variant = 'info',
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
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

  const hasActions = Boolean(
    (actionLabel && onAction) || (secondaryActionLabel && onSecondaryAction)
  );

  return (
    <div
      role="status"
      className={`fixed left-1/2 -translate-x-1/2 bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] md:bottom-8 z-[60] w-[calc(100vw-2rem)] sm:w-max sm:max-w-lg rounded-lg border backdrop-blur-xl shadow-2xl shadow-black/80 px-4 py-2.5 ${borderClass}`}
    >
      <div className="flex items-start sm:items-center gap-2.5">
        <Icon className={`w-4 h-4 shrink-0 mt-0.5 sm:mt-0 ${iconClass}`} />
        <span className="flex-1 min-w-0 text-xs sm:text-sm text-white leading-snug break-words">
          {message}
        </span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="shrink-0 w-9 h-9 -mr-1.5 -my-1 flex items-center justify-center rounded-md text-neutral-400 hover:text-white transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {hasActions && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 pl-6.5">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="min-h-[38px] text-xs font-semibold px-3 py-1.5 rounded-md bg-white hover:bg-neutral-200 text-black transition"
            >
              {actionLabel}
            </button>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="min-h-[38px] text-xs font-semibold px-3 py-1.5 rounded-md bg-[#242424] hover:bg-[#333333] border border-white/[0.1] text-white transition"
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
