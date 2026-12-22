export type DebridProvider =
  | 'none'
  | 'real-debrid'
  | 'alldebrid'
  | 'torbox'
  | 'premiumize';

export interface DebridSettings {
  provider: DebridProvider;
  apiKey: string;
  cachedOnlyDefault: boolean;
  preferredQuality: 'all' | '4K' | '1080p' | '720p';
}

export type DefaultPlayerOption = 'inline' | 'outplayer' | 'vlc';

export interface AppSettings {
  debrid: DebridSettings;
  customProxyUrl: string;
  defaultPlayer: DefaultPlayerOption;
}

export type StreamSortOption = 'quality' | 'size-desc' | 'size-asc';

export interface StreamFilterState {
  cachedOnly: boolean;
  resolution: 'all' | '4K' | '1080p' | '720p';
  hdrOnly: boolean;
  sortBy: StreamSortOption;
}

export const DEFAULT_SETTINGS: AppSettings = {
  debrid: {
    provider: 'none',
    apiKey: '',
    cachedOnlyDefault: false,
    preferredQuality: 'all',
  },
  customProxyUrl: '',
  defaultPlayer: 'inline',
};
