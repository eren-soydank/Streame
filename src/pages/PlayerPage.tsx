import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import type { MediaType } from '../types/media';
import type { PlayerNavigationState, SubtitleTrack } from '../types/addon';
import { useUserData } from '../context/UserDataContext';
import { fetchSubtitles } from '../services/addons';
import { VideoPlayer } from '../components/VideoPlayer';

export function PlayerPage() {
  const { type: rawType, id: rawId } = useParams<{ type: string; id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { saveProgress, getProgress, addons, settings } = useUserData();

  const navState = (location.state as PlayerNavigationState | null) ?? null;
  const type: MediaType = rawType === 'series' ? 'series' : 'movie';
  const mediaId = navState?.mediaId || (rawId ? decodeURIComponent(rawId) : '');

  const [subtitles, setSubtitles] = useState<SubtitleTrack[]>(navState?.subtitles ?? []);

  useEffect(() => {
    if (navState?.subtitles && navState.subtitles.length > 0) return;
    const imdbId = navState?.imdbId || (mediaId.startsWith('tt') ? mediaId : undefined);
    if (!imdbId) return;

    const controller = new AbortController();
    fetchSubtitles(
      addons,
      type,
      imdbId,
      navState?.season,
      navState?.episode,
      settings.customProxyUrl,
      controller.signal
    )
      .then((tracks) => setSubtitles(tracks))
      .catch(() => {});
    return () => controller.abort();
  }, [navState, mediaId, type, addons, settings.customProxyUrl]);

  const savedProgress = navState
    ? getProgress(navState.type, navState.mediaId, navState.season, navState.episode)
    : undefined;

  const handleProgress = useCallback(
    (currentTime: number, duration: number) => {
      if (!navState) return;
      saveProgress({
        id: navState.mediaId,
        imdbId: navState.imdbId,
        tmdbId: navState.tmdbId,
        type: navState.type,
        title: navState.title,
        poster: navState.poster,
        backdrop: navState.backdrop,
        season: navState.season,
        episode: navState.episode,
        episodeTitle: navState.episodeTitle,
        currentTime,
        duration,
        streamUrl: navState.streamUrl,
        streamName: navState.streamName,
      });
    },
    [navState, saveProgress]
  );

  if (!navState?.streamUrl) {
    return (
      <div className="min-h-[100dvh] pt-safe pb-safe pl-safe pr-safe bg-[#0b0b0f] flex flex-col items-center justify-center px-6 text-center">
        <p className="text-lg font-semibold text-white">No stream selected</p>
        <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-sm">
          Choose a direct HTTPS stream from the title details page to start watching.
        </p>
        <button
          type="button"
          onClick={() => navigate(mediaId ? `/title/${type}/${encodeURIComponent(mediaId)}` : '/')}
          className="mt-5 min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#e50914] hover:bg-[#f6121d] text-white text-sm font-semibold transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Title
        </button>
      </div>
    );
  }

  const subtitleLabel =
    navState.type === 'series' && navState.season && navState.episode
      ? `S${navState.season} E${navState.episode}${navState.episodeTitle ? ` · ${navState.episodeTitle}` : ''}`
      : navState.streamName;

  return (
    <VideoPlayer
      src={navState.streamUrl}
      title={navState.title}
      subtitleLabel={subtitleLabel}
      poster={navState.backdrop || navState.poster}
      subtitles={subtitles}
      customProxyUrl={settings.customProxyUrl}
      resumeTime={navState.resumeTime ?? savedProgress?.currentTime ?? 0}
      onBack={() => navigate(-1)}
      onProgress={handleProgress}
    />
  );
}
