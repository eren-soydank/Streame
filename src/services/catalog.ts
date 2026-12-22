import type { Episode, HomeCatalogs, MediaDetail, MediaItem, MediaType } from '../types/media';
import { getCinemetaCatalog, getCinemetaMeta } from './cinemeta';
import {
  findTmdbByImdbId,
  getTmdbDetails,
  getTmdbExternalIds,
  getTmdbLogo,
  getTmdbPopular,
  getTmdbSeason,
  getTmdbTopRated,
  getTmdbTrending,
  isTmdbConfigured,
  searchTmdb,
} from './tmdb';

const CACHE_TTL_MS = 5 * 60 * 1000;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry<unknown>>();

function getCached<T>(key: string): T | undefined {
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return undefined;
  }
  return entry.value as T;
}

function setCached<T>(key: string, value: T): T {
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
  return value;
}

function dedupeById(items: MediaItem[]): MediaItem[] {
  const seen = new Set<string>();
  const out: MediaItem[] = [];
  for (const item of items) {
    const key = `${item.type}:${item.id}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

export async function getHomeCatalogs(signal?: AbortSignal): Promise<HomeCatalogs> {
  const cacheKey = 'home-catalogs';
  const cached = getCached<HomeCatalogs>(cacheKey);
  if (cached) return cached;

  if (isTmdbConfigured()) {
    try {
      const [trendingMovies, popularSeries, topMovies, topSeries] = await Promise.all([
        getTmdbTrending('movie', signal),
        getTmdbPopular('tv', signal),
        getTmdbTopRated('movie', signal),
        getTmdbTopRated('tv', signal),
      ]);

      const topRated = dedupeById(
        topMovies.slice(0, 10).flatMap((m, i) => (topSeries[i] ? [m, topSeries[i]] : [m]))
      );

      const rawHero = trendingMovies.filter((m) => m.backdrop).slice(0, 5);
      const baseHero = rawHero.length > 0 ? rawHero : trendingMovies.slice(0, 5);
      const logoResults = await Promise.allSettled(
        baseHero.map((item) =>
          item.tmdbId
            ? getTmdbLogo(item.type === 'series' ? 'tv' : 'movie', item.tmdbId, signal)
            : Promise.resolve(undefined)
        )
      );
      const heroItems = baseHero.map((item, idx) => {
        const res = logoResults[idx];
        return res.status === 'fulfilled' && res.value ? { ...item, logo: res.value } : item;
      });

      const result: HomeCatalogs = {
        heroItems,
        trendingMovies: trendingMovies.slice(0, 20),
        popularSeries: popularSeries.slice(0, 20),
        topRated: topRated.slice(0, 20),
        source: 'tmdb',
      };
      return setCached(cacheKey, result);
    } catch {
      // Fallback cleanly to Cinemeta when TMDB fails
    }
  }

  const [trendingMovies, popularSeries, topMovies, topSeries] = await Promise.all([
    getCinemetaCatalog('movie', 'top', undefined, signal),
    getCinemetaCatalog('series', 'top', undefined, signal),
    getCinemetaCatalog('movie', 'imdbRating', undefined, signal),
    getCinemetaCatalog('series', 'imdbRating', undefined, signal),
  ]);

  const topRated = dedupeById(
    topMovies.slice(0, 10).flatMap((m, i) => (topSeries[i] ? [m, topSeries[i]] : [m]))
  );
  const heroItems = [...trendingMovies.slice(0, 3), ...popularSeries.slice(0, 2)];

  const result: HomeCatalogs = {
    heroItems,
    trendingMovies: trendingMovies.slice(0, 20),
    popularSeries: popularSeries.slice(0, 20),
    topRated: topRated.slice(0, 20),
    source: 'cinemeta',
  };
  return setCached(cacheKey, result);
}

export async function searchCatalog(
  query: string,
  typeFilter: 'all' | 'movie' | 'series' = 'all',
  signal?: AbortSignal
): Promise<MediaItem[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const cacheKey = `search:${typeFilter}:${trimmed.toLowerCase()}`;
  const cached = getCached<MediaItem[]>(cacheKey);
  if (cached) return cached;

  if (isTmdbConfigured()) {
    try {
      const results = await searchTmdb(trimmed, typeFilter, signal);
      return setCached(cacheKey, results);
    } catch {
      // Fall back to Cinemeta search
    }
  }

  const tasks: Promise<MediaItem[]>[] = [];
  if (typeFilter === 'all' || typeFilter === 'movie') {
    tasks.push(getCinemetaCatalog('movie', 'top', trimmed, signal).catch(() => []));
  }
  if (typeFilter === 'all' || typeFilter === 'series') {
    tasks.push(getCinemetaCatalog('series', 'top', trimmed, signal).catch(() => []));
  }

  const groups = await Promise.all(tasks);
  const merged = dedupeById(groups.flat());
  return setCached(cacheKey, merged);
}

export async function resolveImdbId(
  type: MediaType,
  id: string,
  signal?: AbortSignal
): Promise<string | undefined> {
  if (id.startsWith('tt')) return id;

  if (id.startsWith('tmdb:') && isTmdbConfigured()) {
    const tmdbId = Number(id.slice(5));
    if (Number.isFinite(tmdbId)) {
      try {
        return await getTmdbExternalIds(type === 'series' ? 'tv' : 'movie', tmdbId, signal);
      } catch {
        return undefined;
      }
    }
  }

  return undefined;
}

export async function getMediaDetail(
  type: MediaType,
  rawId: string,
  signal?: AbortSignal
): Promise<MediaDetail | null> {
  const id = decodeURIComponent(rawId);
  const cacheKey = `detail:${type}:${id}`;
  const cached = getCached<MediaDetail>(cacheKey);
  if (cached) return cached;

  const tmdbMediaType = type === 'series' ? 'tv' : 'movie';

  if (id.startsWith('tmdb:') && isTmdbConfigured()) {
    const tmdbId = Number(id.slice(5));
    if (Number.isFinite(tmdbId)) {
      try {
        const detail = await getTmdbDetails(tmdbMediaType, tmdbId, signal);
        if (!detail.imdbId) {
          detail.imdbId = await getTmdbExternalIds(tmdbMediaType, tmdbId, signal).catch(
            () => undefined
          );
        }
        if (detail.imdbId && type === 'series' && (!detail.seasons || detail.seasons.length === 0)) {
          const fallback = await getCinemetaMeta(type, detail.imdbId, signal).catch(() => null);
          if (fallback?.seasons) detail.seasons = fallback.seasons;
        }
        return setCached(cacheKey, detail);
      } catch {
        // Fallback below
      }
    }
  }

  if (id.startsWith('tt')) {
    if (isTmdbConfigured()) {
      try {
        const match = await findTmdbByImdbId(id, signal);
        if (match) {
          const detail = await getTmdbDetails(match.mediaType, match.tmdbId, signal);
          detail.id = id;
          detail.imdbId = id;
          return setCached(cacheKey, detail);
        }
      } catch {
        // Fall through to Cinemeta
      }
    }

    const cinemetaDetail = await getCinemetaMeta(type, id, signal);
    if (cinemetaDetail) {
      return setCached(cacheKey, cinemetaDetail);
    }
  }

  return null;
}

export async function getSeasonEpisodes(
  detail: MediaDetail,
  seasonNumber: number,
  signal?: AbortSignal
): Promise<Episode[]> {
  const cacheKey = `season:${detail.id}:${seasonNumber}`;
  const cached = getCached<Episode[]>(cacheKey);
  if (cached) return cached;

  const existingSeason = detail.seasons?.find((s) => s.seasonNumber === seasonNumber);
  if (existingSeason?.episodes && existingSeason.episodes.length > 0) {
    return setCached(cacheKey, existingSeason.episodes);
  }

  if (detail.tmdbId && isTmdbConfigured()) {
    try {
      const episodes = await getTmdbSeason(detail.tmdbId, seasonNumber, detail.imdbId, signal);
      if (episodes.length > 0) return setCached(cacheKey, episodes);
    } catch {
      // Fallback to Cinemeta
    }
  }

  if (detail.imdbId) {
    try {
      const meta = await getCinemetaMeta('series', detail.imdbId, signal);
      const season = meta?.seasons?.find((s) => s.seasonNumber === seasonNumber);
      if (season?.episodes) return setCached(cacheKey, season.episodes);
    } catch {
      // Ignore
    }
  }

  return [];
}
