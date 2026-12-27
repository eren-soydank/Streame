import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  ExternalLink,
  Copy,
  Trash2,
  Cloud,
  HardDrive,
  Info,
  HardDriveDownload,
} from 'lucide-react';
import { useUserData } from '../context/UserDataContext';
import { openInExternalPlayer, copyTextSafe } from '../services/externalPlayer';
import {
  isIosDevice,
  openUrlInNewBrowserContext,
  triggerDirectDownload,
} from '../services/downloads';
import { Toast } from '../components/Toast';
import type { DownloadItem } from '../types/media';

function formatDateAdded(timestamp: number): string {
  if (!timestamp) return '';
  const diffMs = Date.now() - timestamp;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function DownloadCardImage({
  src,
  alt,
}: {
  src?: string;
  alt: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  if (!src || errored) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#1a1a1a] text-neutral-500">
        <Download className="w-6 h-6" />
      </div>
    );
  }

  return (
    <>
      {!loaded && <div className="absolute inset-0 skeleton" aria-hidden="true" />}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => {
          setErrored(true);
          setLoaded(true);
        }}
        className={`w-full h-full object-cover transition-opacity duration-500 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </>
  );
}

function DownloadCard({
  item,
  onSaveFile,
  onCopyUrl,
  onRemove,
}: {
  item: DownloadItem;
  onSaveFile: (item: DownloadItem) => void;
  onCopyUrl: (item: DownloadItem) => void;
  onRemove: (item: DownloadItem) => void;
}) {
  const episodeTag =
    item.mediaType === 'series' &&
    typeof item.season === 'number' &&
    typeof item.episode === 'number'
      ? `S${String(item.season).padStart(2, '0')} E${String(item.episode).padStart(2, '0')}`
      : null;

  const detailPath =
    item.mediaType === 'series' &&
    typeof item.season === 'number' &&
    typeof item.episode === 'number'
      ? `/title/${item.mediaType}/${encodeURIComponent(item.mediaId)}?season=${item.season}&episode=${item.episode}`
      : `/title/${item.mediaType}/${encodeURIComponent(item.mediaId)}`;

  return (
    <article className="rounded-lg bg-[#141414] border border-white/[0.08] overflow-hidden flex flex-col">
      <div className="flex gap-3.5 p-3.5 sm:p-4">
        <Link
          to={detailPath}
          className="relative w-20 sm:w-24 aspect-[2/3] rounded-md overflow-hidden bg-[#1a1a1a] ring-1 ring-white/[0.08] shrink-0 block"
        >
          <DownloadCardImage src={item.poster || item.backdrop} alt={item.title} />
        </Link>

        <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
          <div className="min-w-0">
            <Link
              to={detailPath}
              className="text-sm sm:text-base font-bold text-white hover:text-neutral-200 transition line-clamp-2"
            >
              {item.title}
            </Link>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {episodeTag && (
                <span className="px-2 py-0.5 rounded bg-[#242424] text-white text-[10px] font-semibold border border-white/[0.08]">
                  {episodeTag}
                </span>
              )}
              {item.quality && item.quality !== 'Unknown' && (
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    item.quality === '4K'
                      ? 'bg-white text-black border-white'
                      : 'bg-[#242424] text-neutral-200 border-white/[0.08]'
                  }`}
                >
                  {item.quality}
                </span>
              )}
              {item.sizeLabel && (
                <span className="px-2 py-0.5 rounded bg-[#1a1a1a] text-neutral-300 text-[10px] font-medium">
                  {item.sizeLabel}
                </span>
              )}
            </div>

            {item.episodeTitle && (
              <p className="mt-1.5 text-xs text-neutral-400 truncate">{item.episodeTitle}</p>
            )}
          </div>

          <div className="min-w-0 space-y-0.5">
            <p className="text-[11px] text-neutral-400 truncate font-mono" title={item.filename}>
              {item.filename}
            </p>
            <p className="text-[11px] text-neutral-500">
              Added {formatDateAdded(item.downloadedAt)}
              {item.addonName ? ` · ${item.addonName}` : ''}
            </p>
          </div>
        </div>
      </div>

      <div className="px-3.5 sm:px-4 pb-3.5 pt-2.5 border-t border-white/[0.06] flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => openInExternalPlayer('outplayer', item.streamUrl)}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-md bg-white hover:bg-neutral-200 text-black text-xs font-semibold active:scale-95 transition"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Outplayer
        </button>

        <button
          type="button"
          onClick={() => openInExternalPlayer('vlc', item.streamUrl)}
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-md bg-[#242424] hover:bg-[#333333] border border-white/[0.08] text-white text-xs font-semibold active:scale-95 transition"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          VLC
        </button>

        <button
          type="button"
          onClick={() => onSaveFile(item)}
          aria-label="Save file again"
          className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-md bg-[#1a1a1a] hover:bg-[#242424] border border-white/[0.08] text-neutral-200 hover:text-white text-xs font-medium active:scale-95 transition"
        >
          <HardDriveDownload className="w-3.5 h-3.5" />
          <span>Save File</span>
        </button>

        <button
          type="button"
          onClick={() => onCopyUrl(item)}
          aria-label="Copy stream URL"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-md bg-[#1a1a1a] hover:bg-[#242424] border border-white/[0.08] text-neutral-300 hover:text-white text-xs font-medium active:scale-95 transition"
        >
          <Copy className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Copy URL</span>
        </button>

        <button
          type="button"
          onClick={() => onRemove(item)}
          aria-label={`Remove ${item.title} from Downloads`}
          className="ml-auto min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-md bg-[#1a1a1a] hover:bg-[#242424] border border-white/[0.08] text-neutral-400 hover:text-[#e50914] text-xs font-medium active:scale-95 transition"
        >
          <Trash2 className="w-4 h-4" />
          <span className="hidden sm:inline">Remove</span>
        </button>
      </div>
    </article>
  );
}

export function DownloadsPage() {
  const { downloads, removeDownload, syncStatus } = useUserData();
  const [toast, setToast] = useState<{
    message: string;
    variant: 'success' | 'error' | 'info';
    actionLabel?: string;
    onAction?: () => void;
    secondaryActionLabel?: string;
    onSecondaryAction?: () => void;
    durationMs?: number;
  } | null>(null);

  const showIosHint = useMemo(() => isIosDevice(), []);

  const sortedDownloads = useMemo(
    () => [...downloads].sort((a, b) => (b.downloadedAt || 0) - (a.downloadedAt || 0)),
    [downloads]
  );

  const handleSaveFile = (item: DownloadItem) => {
    const { isIosStandalone } = triggerDirectDownload(item.streamUrl, item.filename);
    if (isIosStandalone) {
      setToast({
        message: 'Opening in Safari sheet. Copy the URL or open directly if the page stays blank.',
        variant: 'info',
        durationMs: 9000,
        actionLabel: 'Copy Download URL',
        onAction: () => {
          void copyTextSafe(item.streamUrl).then((ok) =>
            setToast({
              message: ok ? 'Download URL copied to clipboard' : 'Unable to copy download URL',
              variant: ok ? 'success' : 'error',
            })
          );
        },
        secondaryActionLabel: 'Open in Safari',
        onSecondaryAction: () => {
          openUrlInNewBrowserContext(item.streamUrl);
        },
      });
      return;
    }

    setToast({
      message: 'Download started — check your browser Downloads.',
      variant: 'success',
    });
  };

  const handleCopyUrl = (item: DownloadItem) => {
    void copyTextSafe(item.streamUrl).then((ok) =>
      setToast({
        message: ok ? 'Stream URL copied to clipboard' : 'Unable to copy stream URL',
        variant: ok ? 'success' : 'error',
      })
    );
  };

  const handleRemove = (item: DownloadItem) => {
    removeDownload(item.id);
    setToast({ message: `Removed ${item.title}`, variant: 'info' });
  };

  return (
    <div className="pt-[calc(4.5rem+env(safe-area-inset-top,0px))] md:pt-24 max-w-[1600px] mx-auto page-gutter pb-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white">Downloads</h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            {sortedDownloads.length} {sortedDownloads.length === 1 ? 'item' : 'items'} saved
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#141414] border border-white/[0.08] text-xs text-neutral-300 w-fit">
          {syncStatus === 'synced' ? (
            <>
              <Cloud className="w-3.5 h-3.5 text-neutral-200" />
              <span>Cloud Synced</span>
            </>
          ) : syncStatus === 'syncing' ? (
            <>
              <Cloud className="w-3.5 h-3.5 text-neutral-400 animate-pulse" />
              <span>Syncing...</span>
            </>
          ) : (
            <>
              <HardDrive className="w-3.5 h-3.5 text-neutral-400" />
              <span>Local</span>
            </>
          )}
        </div>
      </div>

      {showIosHint && (
        <div className="rounded-lg bg-[#141414] border border-white/[0.08] px-4 py-3 flex items-start gap-2.5 text-xs text-neutral-300 leading-relaxed">
          <Info className="w-4 h-4 text-[#e50914] shrink-0 mt-0.5" />
          <p>
            To play offline without internet, save the downloaded file from Safari/Files directly
            into VLC or Outplayer (Share → Open in VLC/Outplayer).
          </p>
        </div>
      )}

      {sortedDownloads.length === 0 ? (
        <div className="rounded-lg bg-[#141414] border border-white/[0.08] flex flex-col items-center justify-center py-20 px-6 text-center">
          <div className="w-16 h-16 rounded-xl bg-[#1a1a1a] border border-white/[0.08] flex items-center justify-center mb-4">
            <Download className="w-7 h-7 text-neutral-400" />
          </div>
          <h2 className="text-lg font-semibold text-white">No downloads yet</h2>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1.5 max-w-sm">
            Tap Download on any stream to start saving the file and keep it here for quick access
            to Outplayer, VLC, or re-downloading.
          </p>
          <Link
            to="/"
            className="mt-5 min-h-[44px] inline-flex items-center px-6 py-2.5 rounded-md bg-[#e50914] hover:bg-[#f40612] text-white text-sm font-semibold transition"
          >
            Explore Titles
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 md:gap-4">
          {sortedDownloads.map((item) => (
            <DownloadCard
              key={item.id}
              item={item}
              onSaveFile={handleSaveFile}
              onCopyUrl={handleCopyUrl}
              onRemove={handleRemove}
            />
          ))}
        </div>
      )}

      {toast && (
        <Toast
          message={toast.message}
          variant={toast.variant}
          actionLabel={toast.actionLabel}
          onAction={toast.onAction}
          secondaryActionLabel={toast.secondaryActionLabel}
          onSecondaryAction={toast.onSecondaryAction}
          durationMs={toast.durationMs}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  );
}
