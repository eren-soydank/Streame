import type { DebridProvider } from '../types/settings';

export interface DebridProviderInfo {
  id: Exclude<DebridProvider, 'none'>;
  name: string;
  shortCode: string;
  torrentioKey: string;
  apiKeyUrl: string;
  description: string;
}

export const DEBRID_PROVIDERS: DebridProviderInfo[] = [
  {
    id: 'real-debrid',
    name: 'Real-Debrid',
    shortCode: 'RD',
    torrentioKey: 'realdebrid',
    apiKeyUrl: 'https://real-debrid.com/apitoken',
    description: 'High-speed cached HTTPS streaming across most Stremio addons.',
  },
  {
    id: 'alldebrid',
    name: 'AllDebrid',
    shortCode: 'AD',
    torrentioKey: 'alldebrid',
    apiKeyUrl: 'https://alldebrid.com/apikeys/',
    description: 'Broad hoster and torrent caching with fast CDN links.',
  },
  {
    id: 'torbox',
    name: 'TorBox',
    shortCode: 'TB',
    torrentioKey: 'torbox',
    apiKeyUrl: 'https://torbox.app/settings',
    description: 'Modern Debrid service with concurrent multi-IP support.',
  },
  {
    id: 'premiumize',
    name: 'Premiumize',
    shortCode: 'PM',
    torrentioKey: 'premiumize',
    apiKeyUrl: 'https://www.premiumize.me/account',
    description: 'Cloud storage and cached streaming with WebDAV support.',
  },
];

export function getDebridProviderInfo(provider: DebridProvider): DebridProviderInfo | undefined {
  if (provider === 'none') return undefined;
  return DEBRID_PROVIDERS.find((p) => p.id === provider);
}

export function buildTorrentioDebridUrl(provider: DebridProvider, apiKey: string): string | null {
  const info = getDebridProviderInfo(provider);
  const key = apiKey.trim();
  if (!info || !key) return null;
  return `https://torrentio.strem.fun/sort=qualitysize|${info.torrentioKey}=${encodeURIComponent(key)}/manifest.json`;
}

export function buildConfiguredAddonUrl(
  baseManifestUrl: string,
  provider: DebridProvider,
  apiKey: string
): string | null {
  const info = getDebridProviderInfo(provider);
  const key = apiKey.trim();
  if (!info || !key) return null;

  if (baseManifestUrl.includes('torrentio.strem.fun')) {
    return buildTorrentioDebridUrl(provider, key);
  }
  return baseManifestUrl;
}
