import type { MediaType } from '../types/media';
import type {
  AddonStreamError,
  InstalledAddon,
  StremioManifest,
  StremioResource,
  StremioStream,
  SubtitleTrack,
} from '../types/addon';
import { fetchViaProxy } from './proxy';
import { formatLanguageLabel } from './subtitles';

const STREAM_CACHE_TTL_MS = 2 * 60 * 1000;

interface StreamCacheEntry {
  streams: StremioStream[];
  expiresAt: number;
}

const streamCache = new Map<string, StreamCacheEntry>();
const inFlightStreams = new Map<string, Promise<StremioStream[]>>();

class AddonHttpError extends Error {
  status: number;
  isRateLimited: boolean;

  constructor(message: string, status: number, isRateLimited = false) {
    super(message);
    this.name = 'AddonHttpError';
    this.status = status;
    this.isRateLimited = isRateLimited;
  }
}

function buildRateLimitMessage(addonName: string, retryAfterHeader: string | null): string {
  const retryAfter = retryAfterHeader?.trim();
  const suffix = retryAfter ? ` Retry after ${retryAfter}s.` : ' Please wait a moment before trying again.';
  return `Rate limited by ${addonName} (HTTP 429).${suffix}`;
}

export function normalizeManifestUrl(raw: string): string {
  let trimmed = raw.trim();
  if (!trimmed) throw new Error('Please enter a Stremio addon manifest URL.');

  if (trimmed.startsWith('stremio://')) {
    trimmed = `https://${trimmed.slice('stremio://'.length)}`;
  } else if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }

  const parsed = new URL(trimmed);
  if (!parsed.pathname.endsWith('/manifest.json')) {
    parsed.pathname = `${parsed.pathname.replace(/\/+$/, '')}/manifest.json`;
  }
  return parsed.toString();
}

export function getAddonBaseUrl(manifestUrl: string): string {
  return manifestUrl.replace(/\/manifest\.json(\?.*)?$/i, '').replace(/\/+$/, '');
}

export function getResourceName(resource: StremioResource): string {
  return typeof resource === 'string' ? resource : resource.name;
}

export function addonSupportsResource(
  manifest: StremioManifest,
  resourceName: string,
  type?: MediaType,
  id?: string
): boolean {
  const resources = Array.isArray(manifest.resources) ? manifest.resources : [];
  for (const res of resources) {
    if (typeof res === 'string') {
      if (res !== resourceName) continue;
      if (type && Array.isArray(manifest.types) && !manifest.types.includes(type)) continue;
      if (
        id &&
        Array.isArray(manifest.idPrefixes) &&
        manifest.idPrefixes.length > 0 &&
        !manifest.idPrefixes.some((p) => id.startsWith(p))
      ) {
        continue;
      }
      return true;
    }

    if (res && typeof res === 'object' && res.name === resourceName) {
      const allowedTypes = res.types ?? manifest.types ?? [];
      if (type && allowedTypes.length > 0 && !allowedTypes.includes(type)) continue;
      const prefixes = res.idPrefixes ?? manifest.idPrefixes ?? [];
      if (id && prefixes.length > 0 && !prefixes.some((p) => id.startsWith(p))) continue;
      return true;
    }
  }
  return false;
}

export async function fetchAddonManifest(
  rawUrl: string,
  customProxyUrl?: string
): Promise<InstalledAddon> {
  const manifestUrl = normalizeManifestUrl(rawUrl);
  const res = await fetchViaProxy(manifestUrl, {
    customProxyUrl,
    kind: 'addon',
    preferDirect: true,
  });

  if (res.status === 429) {
    const retryAfter = res.headers.get('Retry-After')?.trim();
    throw new AddonHttpError(
      `Rate limited by addon server (HTTP 429).${retryAfter ? ` Retry after ${retryAfter}s.` : ' Please wait a moment and try again.'}`,
      429,
      true
    );
  }

  if (!res.ok) {
    throw new AddonHttpError(`Failed to fetch manifest (HTTP ${res.status}).`, res.status);
  }

  const manifest = (await res.json()) as Partial<StremioManifest>;
  if (!manifest || !manifest.id || !manifest.name || !Array.isArray(manifest.resources)) {
    throw new Error('URL did not return a valid Stremio addon manifest.');
  }

  const normalizedManifest: StremioManifest = {
    id: String(manifest.id),
    version: String(manifest.version || '1.0.0'),
    name: String(manifest.name),
    description: manifest.description,
    logo: manifest.logo,
    background: manifest.background,
    resources: manifest.resources,
    types: Array.isArray(manifest.types) ? manifest.types : ['movie', 'series'],
    idPrefixes: manifest.idPrefixes,
    catalogs: manifest.catalogs,
  };

  return {
    id: `${normalizedManifest.id}::${manifestUrl}`,
    manifestUrl,
    baseUrl: getAddonBaseUrl(manifestUrl),
    manifest: normalizedManifest,
    enabled: true,
    installedAt: Date.now(),
  };
}

export interface AddonStreamBatch {
  addon: InstalledAddon;
  streams: StremioStream[];
}

function getCachedStreams(endpoint: string): StremioStream[] | undefined {
  const entry = streamCache.get(endpoint);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    streamCache.delete(endpoint);
    return undefined;
  }
  return entry.streams;
}

async function fetchAddonStreamsCached(
  addon: InstalledAddon,
  endpoint: string,
  customProxyUrl?: string
): Promise<StremioStream[]> {
  const cached = getCachedStreams(endpoint);
  if (cached) return cached;

  const existing = inFlightStreams.get(endpoint);
  if (existing) return existing;

  const request = (async () => {
    const res = await fetchViaProxy(endpoint, {
      customProxyUrl,
      kind: 'addon',
      preferDirect: true,
    });

    if (res.status === 429) {
      throw new AddonHttpError(
        buildRateLimitMessage(addon.manifest.name, res.headers.get('Retry-After')),
        429,
        true
      );
    }

    if (!res.ok) {
      throw new AddonHttpError(`HTTP ${res.status}`, res.status);
    }

    const data = (await res.json()) as { streams?: StremioStream[] };
    const streams = Array.isArray(data.streams) ? data.streams : [];
    streamCache.set(endpoint, {
      streams,
      expiresAt: Date.now() + STREAM_CACHE_TTL_MS,
    });
    return streams;
  })();

  inFlightStreams.set(endpoint, request);
  try {
    return await request;
  } finally {
    inFlightStreams.delete(endpoint);
  }
}

export async function fetchStreams(
  addons: InstalledAddon[],
  type: MediaType,
  imdbId: string,
  season?: number,
  episode?: number,
  customProxyUrl?: string,
  signal?: AbortSignal
): Promise<{ batches: AddonStreamBatch[]; errors: AddonStreamError[]; matchingCount: number }> {
  const streamId =
    type === 'series' && season !== undefined && episode !== undefined
      ? `${imdbId}:${season}:${episode}`
      : imdbId;

  const matching = addons.filter(
    (addon) =>
      addon.enabled && addonSupportsResource(addon.manifest, 'stream', type, imdbId)
  );

  if (matching.length === 0) {
    return { batches: [], errors: [], matchingCount: 0 };
  }

  const results = await Promise.allSettled(
    matching.map(async (addon): Promise<AddonStreamBatch> => {
      const endpoint = `${addon.baseUrl}/stream/${type}/${encodeURIComponent(streamId)}.json`;
      const streams = await fetchAddonStreamsCached(addon, endpoint, customProxyUrl);
      return { addon, streams };
    })
  );

  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const batches: AddonStreamBatch[] = [];
  const errors: AddonStreamError[] = [];

  results.forEach((result, idx) => {
    const addon = matching[idx];
    if (result.status === 'fulfilled') {
      batches.push(result.value);
    } else {
      const reason = result.reason;
      const isHttpErr = reason instanceof AddonHttpError;
      errors.push({
        addonId: addon.id,
        addonName: addon.manifest.name,
        message: reason instanceof Error ? reason.message : 'Request failed',
        status: isHttpErr ? reason.status : undefined,
        isRateLimited: isHttpErr ? reason.isRateLimited : false,
      });
    }
  });

  return { batches, errors, matchingCount: matching.length };
}

interface RawSubtitle {
  id?: string;
  url?: string;
  lang?: string;
}

export async function fetchSubtitles(
  addons: InstalledAddon[],
  type: MediaType,
  imdbId: string,
  season?: number,
  episode?: number,
  customProxyUrl?: string,
  signal?: AbortSignal
): Promise<SubtitleTrack[]> {
  const subtitleId =
    type === 'series' && season !== undefined && episode !== undefined
      ? `${imdbId}:${season}:${episode}`
      : imdbId;

  const matching = addons.filter(
    (addon) =>
      addon.enabled && addonSupportsResource(addon.manifest, 'subtitles', type, imdbId)
  );

  if (matching.length === 0) return [];

  const results = await Promise.allSettled(
    matching.map(async (addon) => {
      const endpoint = `${addon.baseUrl}/subtitles/${type}/${encodeURIComponent(subtitleId)}.json`;
      const res = await fetchViaProxy(endpoint, {
        customProxyUrl,
        kind: 'addon',
        signal,
        preferDirect: true,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { subtitles?: RawSubtitle[] };
      const list = Array.isArray(data.subtitles) ? data.subtitles : [];
      return list
        .filter((s): s is RawSubtitle & { url: string } => Boolean(s.url && /^https?:\/\//i.test(s.url)))
        .map((s, idx): SubtitleTrack => {
          const lang = (s.lang || 'und').toLowerCase();
          return {
            id: `${addon.id}:${s.id || idx}:${lang}`,
            url: s.url,
            lang,
            label: formatLanguageLabel(lang),
            addonName: addon.manifest.name,
          };
        });
    })
  );

  const tracks: SubtitleTrack[] = [];
  for (const r of results) {
    if (r.status === 'fulfilled') {
      tracks.push(...r.value);
    }
  }

  return tracks;
}
