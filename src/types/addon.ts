import type { MediaType } from './media';

export interface StremioResourceObject {
  name: string;
  types?: string[];
  idPrefixes?: string[];
}

export type StremioResource = string | StremioResourceObject;

export interface StremioCatalogDef {
  type: string;
  id: string;
  name?: string;
}

export interface StremioManifest {
  id: string;
  version: string;
  name: string;
  description?: string;
  logo?: string;
  background?: string;
  resources: StremioResource[];
  types: string[];
  idPrefixes?: string[];
  catalogs?: StremioCatalogDef[];
}

export interface InstalledAddon {
  id: string;
  manifestUrl: string;
  baseUrl: string;
  manifest: StremioManifest;
  enabled: boolean;
  installedAt: number;
}

export interface StremioStreamBehaviorHints {
  notWebReady?: boolean;
  bingeGroup?: string;
  filename?: string;
  videoSize?: number;
  proxyHeaders?: {
    request?: Record<string, string>;
    response?: Record<string, string>;
  };
}

export interface StremioStream {
  name?: string;
  title?: string;
  description?: string;
  url?: string;
  infoHash?: string;
  fileIdx?: number;
  externalUrl?: string;
  ytId?: string;
  behaviorHints?: StremioStreamBehaviorHints;
}

export type StreamResolution = '4K' | '1080p' | '720p' | '480p' | 'Unknown';

export interface ParsedStream {
  id: string;
  raw: StremioStream;
  addonId: string;
  addonName: string;
  addonLogo?: string;
  url?: string;
  infoHash?: string;
  magnetUrl?: string;
  isDirectPlayable: boolean;
  isTorrentOnly: boolean;
  resolution: StreamResolution;
  resolutionRank: number;
  hdrFormats: string[];
  hasHdrOrDv: boolean;
  sizeBytes: number;
  sizeLabel?: string;
  isCached: boolean;
  debridTag?: string;
  codec?: string;
  audioTags: string[];
  seeders?: number;
  displayTitle: string;
  subtitleText: string;
  filename?: string;
  notWebReady: boolean;
}

export interface AddonStreamError {
  addonId: string;
  addonName: string;
  message: string;
  status?: number;
  isRateLimited?: boolean;
}

export interface SubtitleTrack {
  id: string;
  url: string;
  lang: string;
  label: string;
  addonName?: string;
}

export interface PlayerNavigationState {
  mediaId: string;
  imdbId?: string;
  tmdbId?: number;
  type: MediaType;
  title: string;
  poster?: string;
  backdrop?: string;
  season?: number;
  episode?: number;
  episodeTitle?: string;
  streamUrl: string;
  streamName?: string;
  subtitles?: SubtitleTrack[];
  resumeTime?: number;
}
