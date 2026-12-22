import type { Episode, MediaDetail, MediaItem, MediaType, Season } from '../types/media';

const CINEMETA_BASE = 'https://v3-cinemeta.strem.io';

interface CinemetaMetaRaw {
  id?: string;
  imdb_id?: string;
  type?: string;
  name?: string;
  poster?: string;
  background?: string;
  logo?: string;
  description?: string;
  genres?: string[];
  genre?: string[];
  releaseInfo?: string;
  year?: string | number;
  imdbRating?: string | number;
  runtime?: string;
  cast?: string[];
  director?: string[];
  videos?: Array<{
    id?: string;
    title?: string;
    name?: string;
    season?: number;
    episode?: number;
    number?: number;
    overview?: string;
    thumbnail?: string;
    released?: string;
  }>;
}

function parseYear(raw?: string | number): string | undefined {
  if (raw === undefined || raw === null) return undefined;
  const match = String(raw).match(/\d{4}/);
  return match ? match[0] : undefined;
}

function parseRating(raw?: string | number): number | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const num = Number(raw);
  return Number.isFinite(num) && num > 0 ? Math.round(num * 10) / 10 : undefined;
}

function parseRuntimeMinutes(raw?: string): number | undefined {
  if (!raw) return undefined;
  const match = raw.match(/(\d+)/);
  return match ? Number(match[1]) : undefined;
}

function normalizeItem(meta: CinemetaMetaRaw, fallbackType: MediaType): MediaItem | null {
  const id = meta.id || meta.imdb_id;
  if (!id || !meta.name) return null;
  const type: MediaType = meta.type === 'series' ? 'series' : meta.type === 'movie' ? 'movie' : fallbackType;

  return {
    id,
    imdbId: id.startsWith('tt') ? id : meta.imdb_id,
    type,
    title: meta.name,
    year: parseYear(meta.releaseInfo ?? meta.year),
    rating: parseRating(meta.imdbRating),
    poster: meta.poster || `https://images.metahub.space/poster/medium/${id}/img`,
    backdrop: meta.background || `https://images.metahub.space/background/medium/${id}/img`,
    logo: meta.logo || undefined,
    overview: meta.description,
    genres: meta.genres ?? meta.genre ?? [],
    source: 'cinemeta',
  };
}

export async function getCinemetaCatalog(
  type: MediaType,
  catalogId: 'top' | 'imdbRating',
  search?: string,
  signal?: AbortSignal
): Promise<MediaItem[]> {
  const path = search
    ? `/catalog/${type}/top/search=${encodeURIComponent(search.trim())}.json`
    : `/catalog/${type}/${catalogId}.json`;

  const res = await fetch(`${CINEMETA_BASE}${path}`, { signal });
  if (!res.ok) {
    throw new Error(`Cinemeta request failed (${res.status})`);
  }

  const data = (await res.json()) as { metas?: CinemetaMetaRaw[] };
  const metas = Array.isArray(data.metas) ? data.metas : [];
  return metas
    .map((m) => normalizeItem(m, type))
    .filter((item): item is MediaItem => item !== null);
}

export async function getCinemetaMeta(
  type: MediaType,
  imdbId: string,
  signal?: AbortSignal
): Promise<MediaDetail | null> {
  const res = await fetch(`${CINEMETA_BASE}/meta/${type}/${encodeURIComponent(imdbId)}.json`, {
    signal,
  });
  if (!res.ok) return null;

  const data = (await res.json()) as { meta?: CinemetaMetaRaw };
  const meta = data.meta;
  if (!meta) return null;

  const base = normalizeItem(meta, type);
  if (!base) return null;

  const cast = (meta.cast ?? []).slice(0, 16).map((name, idx) => ({
    id: `${base.id}-cast-${idx}`,
    name,
  }));

  let seasons: Season[] | undefined;
  if (type === 'series' && Array.isArray(meta.videos) && meta.videos.length > 0) {
    const grouped = new Map<number, Episode[]>();
    for (const v of meta.videos) {
      const seasonNumber = typeof v.season === 'number' ? v.season : 0;
      const episodeNumber = typeof v.episode === 'number' ? v.episode : typeof v.number === 'number' ? v.number : 0;
      if (seasonNumber <= 0 || episodeNumber <= 0) continue;
      const list = grouped.get(seasonNumber) ?? [];
      list.push({
        id: v.id || `${base.id}:${seasonNumber}:${episodeNumber}`,
        seasonNumber,
        episodeNumber,
        title: v.title || v.name || `Episode ${episodeNumber}`,
        overview: v.overview,
        still: v.thumbnail,
        airDate: v.released ? v.released.slice(0, 10) : undefined,
      });
      grouped.set(seasonNumber, list);
    }

    seasons = Array.from(grouped.entries())
      .sort(([a], [b]) => a - b)
      .map(([seasonNumber, episodes]) => {
        const sorted = episodes.sort((a, b) => a.episodeNumber - b.episodeNumber);
        return {
          seasonNumber,
          name: `Season ${seasonNumber}`,
          episodeCount: sorted.length,
          episodes: sorted,
        };
      });
  }

  return {
    ...base,
    runtime: parseRuntimeMinutes(meta.runtime),
    cast,
    seasons,
    director: meta.director?.[0],
  };
}
