import {
  Play,
  Zap,
  HardDrive,
  Copy,
  Users,
  AlertTriangle,
  ExternalLink,
  Download,
} from 'lucide-react';
import type { MediaType } from '../types/media';
import type { ParsedStream } from '../types/addon';
import type { DefaultPlayerOption } from '../types/settings';
import { openInExternalPlayer } from '../services/externalPlayer';
import { buildDownloadFilename, triggerDirectDownload } from '../services/downloads';
import { useUserData } from '../context/UserDataContext';

export interface StreamMediaContext {
  id: string;
  imdbId?: string;
  tmdbId?: number;
  type: MediaType;
  title: string;
  poster?: string;
  backdrop?: string;
  season?: number;
  episode?: number;
  episodeTitle?: string;
}

export interface DownloadStartedInfo {
  streamUrl: string;
  filename: string;
  isIosStandalone: boolean;
}

interface StreamListProps {
  streams: ParsedStream[];
  defaultPlayer: DefaultPlayerOption;
  mediaContext: StreamMediaContext;
  onPlayStream: (stream: ParsedStream) => void;
  onCopyMagnet: (stream: ParsedStream) => void;
  onCopyUrl: (stream: ParsedStream) => void;
  onDownloadStarted?: (info: DownloadStartedInfo) => void;
}

export function StreamList({
  streams,
  defaultPlayer,
  mediaContext,
  onPlayStream,
  onCopyMagnet,
  onCopyUrl,
  onDownloadStarted,
}: StreamListProps) {
  const { updateContinueWatching, getProgress, addDownload } = useUserData();

  const handleDownload = (stream: ParsedStream) => {
    if (!stream.url) return;
    const filename = buildDownloadFilename({
      title: mediaContext.title,
      mediaType: mediaContext.type,
      season: mediaContext.season,
      episode: mediaContext.episode,
      quality: stream.resolution,
      rawFilename: stream.filename || stream.displayTitle,
      streamUrl: stream.url,
    });

    const result = triggerDirectDownload(stream.url, filename);
    addDownload({
      mediaId: mediaContext.id,
      mediaType: mediaContext.type,
      imdbId: mediaContext.imdbId,
      tmdbId: mediaContext.tmdbId,
      title: mediaContext.title,
      poster: mediaContext.poster,
      backdrop: mediaContext.backdrop,
      season: mediaContext.season,
      episode: mediaContext.episode,
      episodeTitle: mediaContext.episodeTitle,
      quality: stream.resolution !== 'Unknown' ? stream.resolution : undefined,
      sizeLabel: stream.sizeLabel,
      addonName: stream.addonName,
      streamUrl: stream.url,
      filename,
    });
    onDownloadStarted?.({
      streamUrl: stream.url,
      filename,
      isIosStandalone: result.isIosStandalone,
    });
  };

  const launchExternal = (player: 'outplayer' | 'vlc', stream: ParsedStream) => {
    if (!stream.url) return;
    const existing = getProgress(
      mediaContext.type,
      mediaContext.id,
      mediaContext.season,
      mediaContext.episode
    );
    updateContinueWatching({
      id: mediaContext.id,
      imdbId: mediaContext.imdbId,
      tmdbId: mediaContext.tmdbId,
      type: mediaContext.type,
      title: mediaContext.title,
      poster: mediaContext.poster,
      backdrop: mediaContext.backdrop,
      season: mediaContext.season,
      episode: mediaContext.episode,
      episodeTitle: mediaContext.episodeTitle,
      currentTime: existing?.currentTime ?? 0,
      duration: existing?.duration ?? 0,
      streamUrl: stream.url,
      streamName: `${stream.resolution !== 'Unknown' ? `${stream.resolution} · ` : ''}${stream.addonName}`,
    });
    openInExternalPlayer(player, stream.url);
  };

  if (streams.length === 0) {
    return (
      <div className="rounded-lg bg-[#141414] border border-white/[0.08] p-8 text-center">
        <p className="text-sm font-semibold text-white">No streams match your filters</p>
        <p className="text-xs text-neutral-400 mt-1">
          Try clearing the resolution, HDR, or Cached filters above.
        </p>
      </div>
    );
  }

  const primaryLabel =
    defaultPlayer === 'outplayer'
      ? 'Outplayer'
      : defaultPlayer === 'vlc'
        ? 'VLC'
        : 'Play';

  return (
    <div className="space-y-2.5">
      {streams.map((stream) => {
        const playable = stream.isDirectPlayable && Boolean(stream.url);

        return (
          <div
            key={stream.id}
            className={`group rounded-lg border p-3.5 sm:p-4 transition ${
              playable
                ? 'bg-[#141414] border-white/[0.08] hover:bg-[#1a1a1a] hover:border-white/20'
                : 'bg-[#0a0a0a] border-white/[0.06] opacity-70'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {stream.resolution !== 'Unknown' && (
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        stream.resolution === '4K'
                          ? 'bg-white text-black border-white'
                          : 'bg-[#242424] text-neutral-200 border-white/[0.08]'
                      }`}
                    >
                      {stream.resolution}
                    </span>
                  )}

                  {stream.hdrFormats.map((hdr) => (
                    <span
                      key={hdr}
                      className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#242424] text-neutral-200 border border-white/[0.08]"
                    >
                      {hdr}
                    </span>
                  ))}

                  {stream.isCached && (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-[#1a1a1a] text-white border border-white/20">
                      <Zap className="w-2.5 h-2.5 text-[#e50914]" />
                      {stream.debridTag || 'Cached'}
                    </span>
                  )}

                  {playable && !stream.isCached && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#1a1a1a] text-neutral-300 border border-white/[0.08]">
                      Direct HTTPS
                    </span>
                  )}

                  {stream.isTorrentOnly && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-[#1a1a1a] text-neutral-400 border border-white/[0.08]">
                      <AlertTriangle className="w-2.5 h-2.5" />
                      Raw Torrent
                    </span>
                  )}

                  {stream.sizeLabel && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-[#1a1a1a] text-neutral-300">
                      <HardDrive className="w-2.5 h-2.5 text-neutral-500" />
                      {stream.sizeLabel}
                    </span>
                  )}

                  {stream.codec && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#1a1a1a] text-neutral-400">
                      {stream.codec}
                    </span>
                  )}

                  {stream.audioTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#1a1a1a] text-neutral-400"
                    >
                      {tag}
                    </span>
                  ))}

                  {typeof stream.seeders === 'number' && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-neutral-500 ml-0.5">
                      <Users className="w-2.5 h-2.5" />
                      {stream.seeders}
                    </span>
                  )}
                </div>

                <div>
                  <p className="text-xs sm:text-sm font-semibold text-white line-clamp-2 break-all sm:break-words">
                    {stream.displayTitle}
                  </p>
                  <p className="text-[11px] text-neutral-400 mt-0.5 truncate">
                    {stream.addonName}
                    {stream.subtitleText && stream.subtitleText !== stream.addonName
                      ? ` · ${stream.subtitleText}`
                      : ''}
                  </p>
                </div>

                {stream.isTorrentOnly && (
                  <p className="text-[10px] text-neutral-500">
                    Browsers cannot play raw infoHash torrents directly. Configure a Debrid provider in Settings for direct links.
                  </p>
                )}
              </div>

              <div className="shrink-0 flex items-center">
                {playable ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (defaultPlayer === 'outplayer' || defaultPlayer === 'vlc') {
                        launchExternal(defaultPlayer, stream);
                        return;
                      }
                      onPlayStream(stream);
                    }}
                    aria-label={`Play with ${primaryLabel}`}
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 rounded-md bg-white hover:bg-neutral-200 active:scale-95 text-black text-xs font-semibold transition"
                  >
                    <Play className="w-4 h-4 fill-black" />
                    <span className="hidden sm:inline">{primaryLabel}</span>
                  </button>
                ) : stream.magnetUrl ? (
                  <button
                    type="button"
                    onClick={() => onCopyMagnet(stream)}
                    title="Copy magnet link"
                    aria-label="Copy magnet link"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-md bg-[#242424] hover:bg-[#333333] text-neutral-200 text-xs font-semibold transition"
                  >
                    <Copy className="w-4 h-4" />
                    <span className="hidden sm:inline">Magnet</span>
                  </button>
                ) : null}
              </div>
            </div>

            {playable && stream.url && (
              <div className="mt-3 pt-2.5 border-t border-white/[0.06] flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => launchExternal('outplayer', stream)}
                  className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1a1a1a] hover:bg-[#242424] border border-white/[0.08] text-[11px] font-medium text-neutral-300 hover:text-white active:scale-95 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                  Outplayer
                </button>
                <button
                  type="button"
                  onClick={() => launchExternal('vlc', stream)}
                  className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1a1a1a] hover:bg-[#242424] border border-white/[0.08] text-[11px] font-medium text-neutral-300 hover:text-white active:scale-95 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                  VLC
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload(stream)}
                  aria-label="Download stream"
                  className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1a1a1a] hover:bg-[#242424] border border-white/[0.08] text-[11px] font-medium text-neutral-300 hover:text-white active:scale-95 transition"
                >
                  <Download className="w-4 h-4 sm:w-3 sm:h-3" />
                  <span className="hidden sm:inline">Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => onCopyUrl(stream)}
                  aria-label="Copy stream URL"
                  className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1a1a1a] hover:bg-[#242424] border border-white/[0.08] text-[11px] font-medium text-neutral-300 hover:text-white active:scale-95 transition"
                >
                  <Copy className="w-4 h-4 sm:w-3 sm:h-3" />
                  <span className="hidden sm:inline">Copy URL</span>
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
