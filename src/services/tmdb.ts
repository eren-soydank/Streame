import type { CastMember, Episode, MediaDetail, MediaItem, MediaType, Season } from '../types/media';

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG = 'https://image.tmdb.org/t/p';

const MOVIE_GENRES: Record<number, string> = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

const TV_GENRES: Record<number, string> = {
  10759: 'Action & Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  10762: 'Kids',
  9648: 'Mystery',
  10763: 'News',
  10764: 'Reality',
  10765: 'Sci-Fi & Fantasy',
  10766: 'Soap',
  10767: 'Talk',
  10768: 'War & Politics',
  37: 'Western',
};

export function getTmdbApiKey(): string {
  return import.meta.env.VITE_TMDB_API_KEY?.trim() ?? '';
}

export function isTmdbConfigured(): boolean {
  return Boolean(getTmdbApiKey());
}

interface TmdbListItem {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  genre_ids?: number[];
}

interface TmdbDetailResponse extends TmdbListItem {
  runtime?: number;
  episode_run_time?: number[];
  status?: string;
  tagline?: string;
  genres?: Array<{ id: number; name: string }>;
  external_ids?: { imdb_id?: string | null };
  credits?: {
    cast?: Array<{
      id: number;
      name: string;
      character?: string;
      profile_path?: string | null;
    }>;
    crew?: Array<{
      job?: string;
      name?: string;
    }>;
  };
  images?: {
    logos?: Array<{
      file_path: string;
      iso_639_1?: string | null;
      vote_average?: number;
    }>;
  };
  seasons?: Array<{
    season_number: number;
    name: string;
    episode_count: number;
    poster_path?: string | null;
  }>;
}

async function tmdbFetch<T>(path: string, params: Record<string, string> = {}, signal?: AbortSignal): Promise<T> {
  const apiKey = getTmdbApiKey();
  if (!apiKey) throw new Error('TMDB API key is not configured.');
  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set('api_key', apiKey);
  url.searchParams.set('language', 'en-US');
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }
  const res = await fetch(url.toString(), { signal });
  if (!res.ok) throw new Error(`TMDB request failed (${res.status})`);
  return (await res.json()) as T;
}

function imgUrl(path: string | null | undefined, size: string): string | undefined {
  return path ? `${TMDB_IMG}/${size}${path}` : undefined;
}

function normalizeTmdbItem(item: TmdbListItem, mediaType: 'movie' | 'tv'): MediaItem {
  const type: MediaType = mediaType === 'tv' ? 'series' : 'movie';
  const date = mediaType === 'tv' ? item.first_air_date : item.release_date;
  const genreMap = mediaType === 'tv' ? TV_GENRES : MOVIE_GENRES;

  return {
    id: `tmdb:${item.id}`,
    tmdbId: item.id,
    type,
    title: item.title || item.name || 'Untitled',
    year: date ? date.slice(0, 4) : undefined,
    rating:
      typeof item.vote_average === 'number' && item.vote_average > 0
        ? Math.round(item.vote_average * 10) / 10
        : undefined,
    poster: imgUrl(item.poster_path, 'w500'),
    backdrop: imgUrl(item.backdrop_path, 'w1280'),
    overview: item.overview || undefined,
    genres: (item.genre_ids ?? []).map((id) => genreMap[id]).filter(Boolean).slice(0, 3),
    source: 'tmdb',
  };
}

export async function getTmdbTrending(mediaType: 'movie' | 'tv', signal?: AbortSignal): Promise<MediaItem[]> {
  const data = await tmdbFetch<{ results: TmdbListItem[] }>(`/trending/${mediaType}/week`, {}, signal);
  return (data.results ?? []).map((r) => normalizeTmdbItem(r, mediaType));
}

export async function getTmdbPopular(mediaType: 'movie' | 'tv', signal?: AbortSignal): Promise<MediaItem[]> {
  const data = await tmdbFetch<{ results: TmdbListItem[] }>(`/${mediaType}/popular`, {}, signal);
  return (data.results ?? []).map((r) => normalizeTmdbItem(r, mediaType));
}

export async function getTmdbTopRated(mediaType: 'movie' | 'tv', signal?: AbortSignal): Promise<MediaItem[]> {
  const data = await tmdbFetch<{ results: TmdbListItem[] }>(`/${mediaType}/top_rated`, {}, signal);
  return (data.results ?? []).map((r) => normalizeTmdbItem(r, mediaType));
}

export async function searchTmdb(
  query: string,
  typeFilter: 'all' | 'movie' | 'series' = 'all',
  signal?: AbortSignal
): Promise<MediaItem[]> {
  if (typeFilter === 'movie') {
    const data = await tmdbFetch<{ results: TmdbListItem[] }>(
      '/search/movie',
      { query: query.trim(), include_adult: 'false' },
      signal
    );
    return (data.results ?? []).map((r) => normalizeTmdbItem(r, 'movie'));
  }

  if (typeFilter === 'series') {
    const data = await tmdbFetch<{ results: TmdbListItem[] }>(
      '/search/tv',
      { query: query.trim(), include_adult: 'false' },
      signal
    );
    return (data.results ?? []).map((r) => normalizeTmdbItem(r, 'tv'));
  }

  const data = await tmdbFetch<{ results: TmdbListItem[] }>(
    '/search/multi',
    { query: query.trim(), include_adult: 'false' },
    signal
  );
  return (data.results ?? [])
    .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
    .map((r) => normalizeTmdbItem(r, r.media_type === 'tv' ? 'tv' : 'movie'));
}

export async function getTmdbExternalIds(
  mediaType: 'movie' | 'tv',
  tmdbId: number,
  signal?: AbortSignal
): Promise<string | undefined> {
  const data = await tmdbFetch<{ imdb_id?: string | null }>(
    `/${mediaType}/${tmdbId}/external_ids`,
    {},
    signal
  );
  return data.imdb_id || undefined;
}

export async function findTmdbByImdbId(
  imdbId: string,
  signal?: AbortSignal
): Promise<{ tmdbId: number; mediaType: 'movie' | 'tv' } | null> {
  const data = await tmdbFetch<{
    movie_results?: Array<{ id: number }>;
    tv_results?: Array<{ id: number }>;
  }>(`/find/${encodeURIComponent(imdbId)}`, { external_source: 'imdb_id' }, signal);

  if (data.movie_results && data.movie_results.length > 0) {
    return { tmdbId: data.movie_results[0].id, mediaType: 'movie' };
  }
  if (data.tv_results && data.tv_results.length > 0) {
    return { tmdbId: data.tv_results[0].id, mediaType: 'tv' };
  }
  return null;
}

export async function getTmdbDetails(
  mediaType: 'movie' | 'tv',
  tmdbId: number,
  signal?: AbortSignal
): Promise<MediaDetail> {
  const data = await tmdbFetch<TmdbDetailResponse>(
    `/${mediaType}/${tmdbId}`,
    {
      append_to_response: 'credits,external_ids,images',
      include_image_language: 'en,null',
    },
    signal
  );

  const type: MediaType = mediaType === 'tv' ? 'series' : 'movie';
  const date = mediaType === 'tv' ? data.first_air_date : data.release_date;
  const imdbId = data.external_ids?.imdb_id || undefined;

  const logos = data.images?.logos ?? [];
  const englishLogo =
    logos.find((l) => l.iso_639_1 === 'en') ?? logos[0];

  const cast: CastMember[] = (data.credits?.cast ?? []).slice(0, 16).map((c) => ({
    id: String(c.id),
    name: c.name,
    character: c.character,
    profilePath: imgUrl(c.profile_path, 'w185'),
  }));

  const director = data.credits?.crew?.find((c) => c.job === 'Director')?.name;

  const seasons: Season[] | undefined =
    mediaType === 'tv' && Array.isArray(data.seasons)
      ? data.seasons
          .filter((s) => s.season_number > 0 && s.episode_count > 0)
          .sort((a, b) => a.season_number - b.season_number)
          .map((s) => ({
            seasonNumber: s.season_number,
            name: s.name || `Season ${s.season_number}`,
            episodeCount: s.episode_count,
            poster: imgUrl(s.poster_path, 'w300'),
          }))
      : undefined;

  const runtime =
    mediaType === 'movie'
      ? data.runtime
      : data.episode_run_time && data.episode_run_time.length > 0
        ? data.episode_run_time[0]
        : undefined;

  return {
    id: imdbId || `tmdb:${data.id}`,
    imdbId,
    tmdbId: data.id,
    type,
    title: data.title || data.name || 'Untitled',
    year: date ? date.slice(0, 4) : undefined,
    rating:
      typeof data.vote_average === 'number' && data.vote_average > 0
        ? Math.round(data.vote_average * 10) / 10
        : undefined,
    poster: imgUrl(data.poster_path, 'w500'),
    backdrop: imgUrl(data.backdrop_path, 'original') ?? imgUrl(data.backdrop_path, 'w1280'),
    logo: englishLogo ? imgUrl(englishLogo.file_path, 'w500') : undefined,
    overview: data.overview || undefined,
    genres: (data.genres ?? []).map((g) => g.name).slice(0, 4),
    runtime,
    status: data.status,
    tagline: data.tagline || undefined,
    cast,
    seasons,
    director,
    source: 'tmdb',
  };
}

export async function getTmdbLogo(
  mediaType: 'movie' | 'tv',
  tmdbId: number,
  signal?: AbortSignal
): Promise<string | undefined> {
  const data = await tmdbFetch<{
    logos?: Array<{
      file_path: string;
      iso_639_1?: string | null;
      vote_average?: number;
    }>;
  }>(`/${mediaType}/${tmdbId}/images`, { include_image_language: 'en,null' }, signal);

  const logos = data.logos ?? [];
  if (logos.length === 0) return undefined;
  const preferred =
    logos.find((l) => l.iso_639_1 === 'en') ??
    logos.find((l) => !l.iso_639_1) ??
    logos[0];
  return preferred ? imgUrl(preferred.file_path, 'w500') : undefined;
}

export async function getTmdbSeason(
  tmdbId: number,
  seasonNumber: number,
  imdbId?: string,
  signal?: AbortSignal
): Promise<Episode[]> {
  const data = await tmdbFetch<{
    episodes?: Array<{
      id: number;
      season_number: number;
      episode_number: number;
      name: string;
      overview?: string;
      still_path?: string | null;
      air_date?: string;
      runtime?: number;
    }>;
  }>(`/tv/${tmdbId}/season/${seasonNumber}`, {}, signal);

  return (data.episodes ?? []).map((ep) => ({
    id: imdbId
      ? `${imdbId}:${ep.season_number}:${ep.episode_number}`
      : `tmdb:${tmdbId}:${ep.season_number}:${ep.episode_number}`,
    seasonNumber: ep.season_number,
    episodeNumber: ep.episode_number,
    title: ep.name || `Episode ${ep.episode_number}`,
    overview: ep.overview || undefined,
    still: imgUrl(ep.still_path, 'w500'),
    airDate: ep.air_date || undefined,
    runtime: ep.runtime || undefined,
  }));
}
