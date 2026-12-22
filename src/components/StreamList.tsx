import { Play, Zap, HardDrive, Copy, Users, AlertTriangle, ExternalLink } from 'lucide-react';
import type { MediaType } from '../types/media';
import type { ParsedStream } from '../types/addon';
import type { DefaultPlayerOption } from '../types/settings';
import { openInExternalPlayer } from '../services/externalPlayer';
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

interface StreamListProps {
  streams: ParsedStream[];
  defaultPlayer: DefaultPlayerOption;
  mediaContext: StreamMediaContext;
  onPlayStream: (stream: ParsedStream) => void;
  onCopyMagnet: (stream: ParsedStream) => void;
  onCopyUrl: (stream: ParsedStream) => void;
}

function resolutionBadgeClass(resolution: ParsedStream['resolution']): string {
  switch (resolution) {
    case '4K':
      return 'bg-amber-500/20 text-amber-200 border-amber-400/35';
    case '1080p':
      return 'bg-sky-500/20 text-sky-200 border-sky-400/35';
    case '720p':
      return 'bg-slate-500/20 text-slate-200 border-slate-400/30';
    default:
      return 'bg-white/10 text-slate-300 border-white/10';
  }
}

export function StreamList({
  streams,
  defaultPlayer,
  mediaContext,
  onPlayStream,
  onCopyMagnet,
  onCopyUrl,
}: StreamListProps) {
  const { updateContinueWatching, getProgress } = useUserData();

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
      <div className="rounded-2xl bg-[#1c1c24] border border-white/[0.06] p-8 text-center">
        <p className="text-sm font-semibold text-white">No streams match your filters</p>
        <p className="text-xs text-slate-400 mt-1">
          Try clearing the resolution, HDR, or Cached Only filters above.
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
            className={`group rounded-2xl border p-3.5 sm:p-4 transition ${
              playable
                ? 'bg-[#1c1c24] border-white/[0.08] hover:border-[#e50914]/60 hover:bg-[#221a1d]'
                : 'bg-[#15151b] border-white/[0.05] opacity-75'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {stream.resolution !== 'Unknown' && (
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${resolutionBadgeClass(
                        stream.resolution
                      )}`}
                    >
                      {stream.resolution}
                    </span>
                  )}

                  {stream.hdrFormats.map((hdr) => (
                    <span
                      key={hdr}
                      className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-500/20 text-purple-200 border border-purple-400/35"
                    >
                      {hdr}
                    </span>
                  ))}

                  {stream.isCached && (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/35">
                      <Zap className="w-2.5 h-2.5" />
                      {stream.debridTag || 'Cached'}
                    </span>
                  )}

                  {playable && !stream.isCached && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                      Direct HTTPS
                    </span>
                  )}

                  {stream.isTorrentOnly && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-500/15 text-amber-200 border border-amber-500/25">
                      <AlertTriangle className="w-2.5 h-2.5" />
                      Raw Torrent
                    </span>
                  )}

                  {stream.sizeLabel && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-white/[0.07] text-slate-200">
                      <HardDrive className="w-2.5 h-2.5 text-slate-400" />
                      {stream.sizeLabel}
                    </span>
                  )}

                  {stream.codec && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-white/[0.06] text-slate-300">
                      {stream.codec}
                    </span>
                  )}

                  {stream.audioTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-white/[0.06] text-slate-300"
                    >
                      {tag}
                    </span>
                  ))}

                  {typeof stream.seeders === 'number' && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] text-slate-400 ml-0.5">
                      <Users className="w-2.5 h-2.5" />
                      {stream.seeders}
                    </span>
                  )}
                </div>

                <div>
                  <p className="text-xs sm:text-sm font-semibold text-white line-clamp-2 break-all sm:break-words">
                    {stream.displayTitle}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                    {stream.addonName}
                    {stream.subtitleText && stream.subtitleText !== stream.addonName
                      ? ` · ${stream.subtitleText}`
                      : ''}
                  </p>
                </div>

                {stream.isTorrentOnly && (
                  <p className="text-[10px] text-amber-300/80">
                    Browsers cannot play raw infoHash torrents directly. Configure a Debrid provider in Settings for cached HTTPS links.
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
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-4 rounded-xl bg-[#e50914] hover:bg-[#f6121d] active:scale-95 text-white text-xs font-semibold shadow-lg shadow-red-950/40 transition"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span className="hidden sm:inline">{primaryLabel}</span>
                  </button>
                ) : stream.magnetUrl ? (
                  <button
                    type="button"
                    onClick={() => onCopyMagnet(stream)}
                    title="Copy magnet link"
                    aria-label="Copy magnet link"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 text-xs font-semibold transition"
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
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/15 border border-white/[0.08] text-[11px] font-semibold text-slate-200 hover:text-white active:scale-95 transition"
                >
                  <ExternalLink className="w-3 h-3 text-slate-300" />
                  Outplayer
                </button>
                <button
                  type="button"
                  onClick={() => launchExternal('vlc', stream)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/15 border border-white/[0.08] text-[11px] font-semibold text-slate-200 hover:text-white active:scale-95 transition"
                >
                  <ExternalLink className="w-3 h-3 text-orange-400" />
                  VLC
                </button>
                <button
                  type="button"
                  onClick={() => onCopyUrl(stream)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/15 border border-white/[0.08] text-[11px] font-semibold text-slate-200 hover:text-white active:scale-95 transition"
                >
                  <Copy className="w-3 h-3 text-slate-300" />
                  Copy URL
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
