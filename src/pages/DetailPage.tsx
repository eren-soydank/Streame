import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Star,
  Clock,
  Plus,
  Check,
  Subtitles,
  Play,
  Calendar,
  User as UserIcon,
  Loader2,
  Puzzle,
  AlertCircle,
} from 'lucide-react';
import type { Episode, MediaDetail, MediaType } from '../types/media';
import type {
  AddonStreamError,
  ParsedStream,
  PlayerNavigationState,
  SubtitleTrack,
} from '../types/addon';
import type { StreamFilterState } from '../types/settings';
import { getMediaDetail, getSeasonEpisodes } from '../services/catalog';
import { fetchStreams, fetchSubtitles } from '../services/addons';
import { filterAndSortStreams, parseStream } from '../services/streamParser';
import { copyTextSafe, openInExternalPlayer } from '../services/externalPlayer';
import { useUserData } from '../context/UserDataContext';
import { StreamFilters } from '../components/StreamFilters';
import { StreamList } from '../components/StreamList';
import { Toast } from '../components/Toast';

function formatRuntime(mins?: number): string | undefined {
  if (!mins || mins <= 0) return undefined;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function DetailPage() {
  const { type: rawType, id: rawId } = useParams<{ type: string; id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const type: MediaType = rawType === 'series' ? 'series' : 'movie';
  const id = rawId ? decodeURIComponent(rawId) : '';

  const [detail, setDetail] = useState<MediaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const initialSeason = Number(searchParams.get('season')) || 1;
  const initialEpisode = Number(searchParams.get('episode')) || 1;
  const [selectedSeason, setSelectedSeason] = useState<number>(initialSeason);
  const [selectedEpisode, setSelectedEpisode] = useState<number>(initialEpisode);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [episodesLoading, setEpisodesLoading] = useState(false);

  const { isInWatchlist, toggleWatchlist, getProgress, addons, settings } = useUserData();

  const [parsedStreams, setParsedStreams] = useState<ParsedStream[]>([]);
  const [streamsLoading, setStreamsLoading] = useState(false);
  const [streamErrors, setStreamErrors] = useState<AddonStreamError[]>([]);
  const [matchingStreamAddons, setMatchingStreamAddons] = useState(0);
  const [subtitles, setSubtitles] = useState<SubtitleTrack[]>([]);
  const [toast, setToast] = useState<{ message: string; variant: 'success' | 'error' | 'info' } | null>(null);

  const [filters, setFilters] = useState<StreamFilterState>({
    cachedOnly: settings.debrid.cachedOnlyDefault,
    resolution: settings.debrid.preferredQuality,
    hdrOnly: false,
    sortBy: 'quality',
  });

  const filteredStreams = useMemo(
    () => filterAndSortStreams(parsedStreams, filters),
    [parsedStreams, filters]
  );

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    getMediaDetail(type, id, controller.signal)
      .then((data) => {
        if (!data) {
          setError('Title not found.');
          setLoading(false);
          return;
        }
        setDetail(data);
        if (type === 'series' && data.seasons && data.seasons.length > 0) {
          const validSeason = data.seasons.find((s) => s.seasonNumber === initialSeason)
            ? initialSeason
            : data.seasons[0].seasonNumber;
          setSelectedSeason(validSeason);
        }
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Unable to load details.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [type, id, initialSeason]);

  useEffect(() => {
    if (!detail || detail.type !== 'series') return;
    const controller = new AbortController();
    setEpisodesLoading(true);

    getSeasonEpisodes(detail, selectedSeason, controller.signal)
      .then((list) => {
        setEpisodes(list);
        setSelectedEpisode((prev) =>
          list.length > 0 && !list.some((ep) => ep.episodeNumber === prev)
            ? list[0].episodeNumber
            : prev
        );
        setEpisodesLoading(false);
      })
      .catch(() => {
        setEpisodes([]);
        setEpisodesLoading(false);
      });

    return () => controller.abort();
  }, [detail, selectedSeason]);

  useEffect(() => {
    if (!detail) return;
    const imdbId = detail.imdbId || (detail.id.startsWith('tt') ? detail.id : undefined);
    if (!imdbId) {
      setParsedStreams([]);
      setSubtitles([]);
      setStreamErrors([]);
      setMatchingStreamAddons(0);
      return;
    }

    const controller = new AbortController();
    setStreamsLoading(true);
    setStreamErrors([]);

    const seasonArg = detail.type === 'series' ? selectedSeason : undefined;
    const episodeArg = detail.type === 'series' ? selectedEpisode : undefined;

    fetchStreams(
      addons,
      detail.type,
      imdbId,
      seasonArg,
      episodeArg,
      settings.customProxyUrl,
      controller.signal
    )
      .then(({ batches, errors, matchingCount }) => {
        setMatchingStreamAddons(matchingCount);
        setStreamErrors(errors);
        const flat = batches.flatMap((b) =>
          b.streams.map((stream, idx) => parseStream(stream, b.addon, idx))
        );
        setParsedStreams(flat);
        setStreamsLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setParsedStreams([]);
        setStreamsLoading(false);
      });

    fetchSubtitles(
      addons,
      detail.type,
      imdbId,
      seasonArg,
      episodeArg,
      settings.customProxyUrl,
      controller.signal
    )
      .then((tracks) => setSubtitles(tracks))
      .catch(() => {});

    return () => controller.abort();
  }, [detail, selectedSeason, selectedEpisode, addons, settings.customProxyUrl]);

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-[#0b0b0f]">
        <div className="w-full h-[50dvh] skeleton" />
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 -mt-16 relative z-10 space-y-4">
          <div className="h-9 w-72 max-w-full rounded-xl skeleton" />
          <div className="h-4 w-56 max-w-full rounded skeleton" />
          <div className="h-20 w-full max-w-2xl rounded-xl skeleton" />
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="pt-[calc(6rem+env(safe-area-inset-top,0px))] px-4 md:px-8 max-w-[1440px] mx-auto text-center">
        <p className="text-lg font-semibold text-white">{error || 'Title unavailable'}</p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mt-4 min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-medium transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Go Back
        </button>
      </div>
    );
  }

  const saved = isInWatchlist(detail.type, detail.id);
  const currentEpisode =
    detail.type === 'series'
      ? episodes.find((ep) => ep.episodeNumber === selectedEpisode)
      : undefined;
  const runtimeLabel = formatRuntime(detail.runtime);
  const activeProgress = getProgress(
    detail.type,
    detail.id,
    detail.type === 'series' ? selectedSeason : undefined,
    detail.type === 'series' ? selectedEpisode : undefined
  );

  return (
    <div className="pb-12">
      <div className="relative w-full min-h-[52dvh] md:min-h-[62dvh] flex items-end overflow-hidden bg-[#0b0b0f]">
        {detail.backdrop || detail.poster ? (
          <img
            src={detail.backdrop || detail.poster}
            alt={detail.title}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#2a0b10] to-[#0b0b0f]" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0f] via-[#0b0b0f]/55 to-[#0b0b0f]/35" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b0b0f]/90 via-[#0b0b0f]/35 to-transparent" />

        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="absolute top-[calc(4.25rem+env(safe-area-inset-top,0px))] md:top-20 left-4 md:left-8 z-20 w-11 h-11 flex items-center justify-center rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-md border border-white/15 text-white transition"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 md:px-8 pb-8 pt-[calc(8rem+env(safe-area-inset-top,0px))]">
          <div className="flex flex-col md:flex-row md:items-end gap-6">
            {detail.poster && (
              <img
                src={detail.poster}
                alt={detail.title}
                className="hidden md:block w-44 lg:w-52 rounded-2xl shadow-2xl shadow-black/70 ring-1 ring-white/15 shrink-0"
              />
            )}

            <div className="max-w-2xl">
              {detail.logo ? (
                <img
                  src={detail.logo}
                  alt={detail.title}
                  className="max-h-20 md:max-h-24 w-auto object-contain mb-3 drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]"
                />
              ) : (
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
                  {detail.title}
                </h1>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-200">
                {detail.rating && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/55 backdrop-blur-md text-amber-300 font-semibold">
                    <Star className="w-3 h-3 fill-amber-300" />
                    {detail.rating.toFixed(1)}
                  </span>
                )}
                {detail.year && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 backdrop-blur-md">
                    <Calendar className="w-3 h-3 text-slate-300" />
                    {detail.year}
                  </span>
                )}
                {runtimeLabel && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 backdrop-blur-md">
                    <Clock className="w-3 h-3 text-slate-300" />
                    {runtimeLabel}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 backdrop-blur-md">
                  <Subtitles className="w-3 h-3 text-slate-300" />
                  {subtitles.length > 0 ? `${subtitles.length} Subtitles` : 'Subtitles'}
                </span>
                {(detail.genres ?? []).map((g) => (
                  <span
                    key={g}
                    className="px-2 py-0.5 rounded-md bg-white/[0.07] text-slate-200"
                  >
                    {g}
                  </span>
                ))}
              </div>

              {detail.tagline && (
                <p className="mt-3 text-sm italic text-slate-300">{detail.tagline}</p>
              )}

              {detail.overview && (
                <p className="mt-3 text-sm md:text-[15px] text-slate-200/90 leading-relaxed">
                  {detail.overview}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#streams-section"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#e50914] hover:bg-[#f6121d] active:scale-[0.98] text-white font-semibold text-sm shadow-lg shadow-red-950/50 transition"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>
                    {activeProgress
                      ? detail.type === 'series'
                        ? `Resume S${selectedSeason} E${selectedEpisode}`
                        : 'Resume'
                      : detail.type === 'series'
                        ? `Play S${selectedSeason} E${selectedEpisode}`
                        : 'Browse Streams'}
                  </span>
                </a>

                <button
                  type="button"
                  onClick={() =>
                    toggleWatchlist({
                      id: detail.id,
                      imdbId: detail.imdbId,
                      tmdbId: detail.tmdbId,
                      type: detail.type,
                      title: detail.title,
                      year: detail.year,
                      rating: detail.rating,
                      poster: detail.poster,
                      backdrop: detail.backdrop,
                    })
                  }
                  className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl backdrop-blur-md font-semibold text-sm border transition active:scale-[0.98] ${
                    saved
                      ? 'bg-white/20 border-white/30 text-white'
                      : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
                  }`}
                >
                  {saved ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>{saved ? 'In Watchlist' : 'Watchlist'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 md:px-8 space-y-10 mt-6">
        {detail.type === 'series' && detail.seasons && detail.seasons.length > 0 && (
          <section>
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="text-lg md:text-xl font-bold tracking-tight">Episodes</h2>
              <span className="text-xs text-slate-400">
                {currentEpisode ? `Selected: S${selectedSeason} E${currentEpisode.episodeNumber}` : ''}
              </span>
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-3">
              {detail.seasons.map((season) => (
                <button
                  key={season.seasonNumber}
                  type="button"
                  onClick={() => setSelectedSeason(season.seasonNumber)}
                  className={`shrink-0 min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold transition border ${
                    selectedSeason === season.seasonNumber
                      ? 'bg-[#e50914] border-[#e50914] text-white'
                      : 'bg-[#1c1c24] border-white/[0.06] text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {season.name}
                </button>
              ))}
            </div>

            {episodesLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-24 rounded-xl skeleton" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-2">
                {episodes.map((ep) => {
                  const isActive = ep.episodeNumber === selectedEpisode;
                  const epProgress = getProgress('series', detail.id, ep.seasonNumber, ep.episodeNumber);
                  const epPct =
                    epProgress && epProgress.duration > 0
                      ? Math.min(100, (epProgress.currentTime / epProgress.duration) * 100)
                      : 0;

                  return (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => setSelectedEpisode(ep.episodeNumber)}
                      className={`text-left w-full min-h-[72px] flex gap-3 p-2.5 rounded-2xl border transition ${
                        isActive
                          ? 'bg-[#221417] border-[#e50914]/70 ring-1 ring-[#e50914]/40'
                          : 'bg-[#1c1c24] border-white/[0.06] hover:border-white/20'
                      }`}
                    >
                      <div className="relative w-24 sm:w-32 aspect-video rounded-xl overflow-hidden bg-[#141418] shrink-0">
                        {ep.still || detail.backdrop ? (
                          <img
                            src={ep.still || detail.backdrop}
                            alt={ep.title}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-slate-500">
                            E{ep.episodeNumber}
                          </div>
                        )}
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-semibold text-white">
                          E{ep.episodeNumber}
                        </span>
                        {epPct > 0 && (
                          <div className="absolute bottom-0 inset-x-0 h-1 bg-white/25">
                            <div className="h-full bg-[#e50914]" style={{ width: `${epPct}%` }} />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 py-0.5">
                        <p className="text-xs sm:text-sm font-semibold text-white line-clamp-1">
                          {ep.title}
                        </p>
                        <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                          {ep.runtime && <span>{ep.runtime}m</span>}
                          {ep.airDate && <span>{ep.airDate}</span>}
                        </div>
                        {ep.overview && (
                          <p className="text-[11px] text-slate-400 line-clamp-2 mt-1 leading-snug">
                            {ep.overview}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        <section id="streams-section" className="scroll-mt-24 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg md:text-xl font-bold tracking-tight">
              Available Streams
              {detail.type === 'series' ? ` · S${selectedSeason} E${selectedEpisode}` : ''}
            </h2>
          </div>

          {!detail.imdbId && !detail.id.startsWith('tt') ? (
            <div className="rounded-2xl bg-[#1c1c24] border border-white/[0.06] p-6 text-sm text-slate-400">
              No IMDb ID could be resolved for this title. Stremio stream addons require an IMDb ID.
            </div>
          ) : streamsLoading ? (
            <div className="rounded-2xl bg-[#1c1c24] border border-white/[0.06] p-6 flex items-center gap-3 text-sm text-slate-300">
              <Loader2 className="w-4 h-4 animate-spin text-[#e50914]" />
              <span>Searching enabled addons for streams...</span>
            </div>
          ) : matchingStreamAddons === 0 ? (
            <div className="rounded-2xl bg-[#1c1c24] border border-white/[0.06] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Puzzle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-white">No stream addons enabled</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Install a Stremio stream addon (such as Torrentio, MediaFusion, or Comet) to fetch streams.
                  </p>
                </div>
              </div>
              <Link
                to="/addons"
                className="shrink-0 min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#e50914] hover:bg-[#f6121d] text-white text-xs font-semibold transition text-center"
              >
                Manage Addons
              </Link>
            </div>
          ) : parsedStreams.length === 0 ? (
            <div className="rounded-2xl bg-[#1c1c24] border border-white/[0.06] p-5 text-sm text-slate-400 space-y-3">
              <p>
                {streamErrors.some((err) => err.isRateLimited)
                  ? 'Stream lookup was rate limited by an addon.'
                  : 'No streams were returned for this selection.'}
              </p>
              {streamErrors.map((err) => (
                <div
                  key={err.addonId}
                  className={`flex items-start gap-2.5 rounded-xl p-3 text-xs border ${
                    err.isRateLimited
                      ? 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                      : 'bg-white/[0.03] border-white/[0.08] text-slate-300'
                  }`}
                >
                  <AlertCircle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      err.isRateLimited ? 'text-amber-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="min-w-0 break-words leading-snug">
                    {err.isRateLimited ? err.message : `${err.addonName}: ${err.message}`}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <StreamFilters
                filters={filters}
                onChange={setFilters}
                totalCount={parsedStreams.length}
                visibleCount={filteredStreams.length}
              />

              {streamErrors.length > 0 && (
                <div className="space-y-2">
                  {streamErrors.map((err) => (
                    <div
                      key={err.addonId}
                      className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs border ${
                        err.isRateLimited
                          ? 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                          : 'bg-white/[0.03] border-white/[0.08] text-slate-300'
                      }`}
                    >
                      <AlertCircle
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          err.isRateLimited ? 'text-amber-400' : 'text-slate-400'
                        }`}
                      />
                      <span className="min-w-0 break-words leading-snug">
                        {err.isRateLimited ? err.message : `${err.addonName}: ${err.message}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <StreamList
                streams={filteredStreams}
                defaultPlayer={settings.defaultPlayer}
                mediaContext={{
                  id: detail.id,
                  imdbId: detail.imdbId,
                  tmdbId: detail.tmdbId,
                  type: detail.type,
                  title: detail.title,
                  poster: detail.poster,
                  backdrop: detail.backdrop,
                  season: detail.type === 'series' ? selectedSeason : undefined,
                  episode: detail.type === 'series' ? selectedEpisode : undefined,
                  episodeTitle: currentEpisode?.title,
                }}
                onPlayStream={(stream) => {
                  if (!stream.url) return;
                  if (settings.defaultPlayer === 'outplayer') {
                    openInExternalPlayer('outplayer', stream.url);
                    return;
                  }
                  if (settings.defaultPlayer === 'vlc') {
                    openInExternalPlayer('vlc', stream.url);
                    return;
                  }
                  const state: PlayerNavigationState = {
                    mediaId: detail.id,
                    imdbId: detail.imdbId,
                    tmdbId: detail.tmdbId,
                    type: detail.type,
                    title: detail.title,
                    poster: detail.poster,
                    backdrop: detail.backdrop,
                    season: detail.type === 'series' ? selectedSeason : undefined,
                    episode: detail.type === 'series' ? selectedEpisode : undefined,
                    episodeTitle: currentEpisode?.title,
                    streamUrl: stream.url,
                    streamName: `${stream.resolution !== 'Unknown' ? `${stream.resolution} · ` : ''}${stream.addonName}`,
                    subtitles,
                    resumeTime: activeProgress?.currentTime ?? 0,
                  };
                  navigate(`/watch/${detail.type}/${encodeURIComponent(detail.id)}`, { state });
                }}
                onCopyMagnet={(stream) => {
                  if (!stream.magnetUrl) return;
                  void copyTextSafe(stream.magnetUrl).then((ok) =>
                    setToast({
                      message: ok
                        ? 'Magnet link copied to clipboard'
                        : 'Unable to copy magnet link',
                      variant: ok ? 'success' : 'error',
                    })
                  );
                }}
                onCopyUrl={(stream) => {
                  if (!stream.url) return;
                  void copyTextSafe(stream.url).then((ok) =>
                    setToast({
                      message: ok
                        ? 'Stream URL copied to clipboard'
                        : 'Unable to copy stream URL',
                      variant: ok ? 'success' : 'error',
                    })
                  );
                }}
              />
            </div>
          )}
        </section>

        {detail.cast.length > 0 && (
          <section>
            <h2 className="text-lg md:text-xl font-bold tracking-tight mb-4">Cast</h2>
            <div className="flex gap-3 md:gap-4 overflow-x-auto no-scrollbar pb-2">
              {detail.cast.map((member) => (
                <div key={member.id} className="shrink-0 w-24 sm:w-28 text-center">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 mx-auto rounded-full overflow-hidden bg-[#1c1c24] ring-1 ring-white/10 flex items-center justify-center">
                    {member.profilePath ? (
                      <img
                        src={member.profilePath}
                        alt={member.name}
                        loading="lazy"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <UserIcon className="w-7 h-7 text-slate-500" />
                    )}
                  </div>
                  <p className="mt-2 text-xs font-medium text-white truncate">{member.name}</p>
                  {member.character && (
                    <p className="text-[10px] text-slate-400 truncate">{member.character}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {toast && (
        <Toast
          message={toast.message}
          variant={toast.variant}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  );
}
