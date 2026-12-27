export type MediaType = 'movie' | 'series';

export interface MediaItem {
  id: string;
  imdbId?: string;
  tmdbId?: number;
  type: MediaType;
  title: string;
  year?: string;
  rating?: number;
  poster?: string;
  backdrop?: string;
  logo?: string;
  overview?: string;
  genres?: string[];
  source: 'tmdb' | 'cinemeta';
}

export interface CastMember {
  id: string;
  name: string;
  character?: string;
  profilePath?: string;
}

export interface Episode {
  id: string;
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  overview?: string;
  still?: string;
  airDate?: string;
  runtime?: number;
}

export interface Season {
  seasonNumber: number;
  name: string;
  episodeCount: number;
  poster?: string;
  episodes?: Episode[];
}

export interface MediaDetail extends MediaItem {
  runtime?: number;
  status?: string;
  tagline?: string;
  cast: CastMember[];
  seasons?: Season[];
  director?: string;
}

export interface WatchlistItem {
  id: string;
  imdbId?: string;
  tmdbId?: number;
  type: MediaType;
  title: string;
  year?: string;
  rating?: number;
  poster?: string;
  backdrop?: string;
  addedAt: number;
}

export interface ContinueWatchingItem {
  key: string;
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
  currentTime: number;
  duration: number;
  streamUrl?: string;
  streamName?: string;
  updatedAt: number;
}

export interface DownloadItem {
  id: string;
  mediaId: string;
  mediaType: MediaType;
  imdbId?: string;
  tmdbId?: number;
  title: string;
  poster?: string;
  backdrop?: string;
  season?: number;
  episode?: number;
  episodeTitle?: string;
  quality?: string;
  sizeLabel?: string;
  addonName?: string;
  streamUrl: string;
  filename: string;
  downloadedAt: number;
}

export interface HomeCatalogs {
  heroItems: MediaItem[];
  trendingMovies: MediaItem[];
  popularSeries: MediaItem[];
  topRated: MediaItem[];
  source: 'tmdb' | 'cinemeta';
}
