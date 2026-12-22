import type {
  InstalledAddon,
  ParsedStream,
  StreamResolution,
  StremioStream,
} from '../types/addon';
import type { StreamFilterState } from '../types/settings';

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(gb >= 10 ? 1 : 2)} GB`;
  const mb = bytes / (1024 * 1024);
  return `${Math.round(mb)} MB`;
}

function parseSize(text: string, videoSize?: number): { bytes: number; label?: string } {
  const match = text.match(/(\d+(?:[.,]\d+)?)\s*(TB|GB|MB)/i);
  if (match) {
    const num = Number(match[1].replace(',', '.'));
    const unit = match[2].toUpperCase();
    if (Number.isFinite(num) && num > 0) {
      const bytes =
        unit === 'TB'
          ? num * 1024 ** 4
          : unit === 'GB'
            ? num * 1024 ** 3
            : num * 1024 ** 2;
      return {
        bytes,
        label: `${num % 1 === 0 ? num : Number(num.toFixed(1))} ${unit}`,
      };
    }
  }

  if (typeof videoSize === 'number' && videoSize > 0) {
    return { bytes: videoSize, label: formatBytes(videoSize) };
  }

  return { bytes: 0, label: undefined };
}

function parseResolution(text: string): { resolution: StreamResolution; rank: number } {
  if (/\b(2160p|4k|uhd)\b/i.test(text)) return { resolution: '4K', rank: 4 };
  if (/\b(1080p|fhd|full\s*hd)\b/i.test(text)) return { resolution: '1080p', rank: 3 };
  if (/\b(720p|hd)\b/i.test(text)) return { resolution: '720p', rank: 2 };
  if (/\b(480p|sd)\b/i.test(text)) return { resolution: '480p', rank: 1 };
  return { resolution: 'Unknown', rank: 0 };
}

function parseHdrFormats(text: string): string[] {
  const formats: string[] = [];
  if (/\b(dolby[\s._-]*vision|dovi|dv)\b/i.test(text)) formats.push('DV');
  if (/\bhdr10\+/i.test(text)) formats.push('HDR10+');
  else if (/\bhdr10\b/i.test(text)) formats.push('HDR10');
  else if (/\bhdr\b/i.test(text)) formats.push('HDR');
  return formats;
}

function parseCodec(text: string): string | undefined {
  if (/\b(hevc|x265|h\.?265)\b/i.test(text)) return 'HEVC';
  if (/\bav1\b/i.test(text)) return 'AV1';
  if (/\b(avc|x264|h\.?264)\b/i.test(text)) return 'H.264';
  return undefined;
}

function parseAudioTags(text: string): string[] {
  const tags: string[] = [];
  if (/\batmos\b/i.test(text)) tags.push('Atmos');
  if (/\btruehd\b/i.test(text)) tags.push('TrueHD');
  if (/\b(ddp|dd\+|eac3|e-ac-3)\b/i.test(text)) tags.push('DDP');
  if (/\bdts(?:-hd)?\b/i.test(text)) tags.push('DTS');
  if (/\b(7\.1)\b/.test(text)) tags.push('7.1');
  else if (/\b(5\.1)\b/.test(text)) tags.push('5.1');
  return tags.slice(0, 3);
}

function parseDebridTag(text: string): { tag?: string; cached: boolean } {
  const bracketMatch = text.match(/\[(RD|AD|TB|PM|DL|ED|OC)(\+)?\]/i);
  if (bracketMatch) {
    const code = bracketMatch[1].toUpperCase();
    const isPlus = Boolean(bracketMatch[2]);
    return { tag: `${code}${isPlus ? '+' : ''}`, cached: isPlus };
  }
  const hasBolt = /⚡|instant|cached/i.test(text);
  return { tag: undefined, cached: hasBolt };
}

function parseSeeders(text: string): number | undefined {
  const match = text.match(/👤\s*(\d+)/);
  if (match) return Number(match[1]);
  const wordMatch = text.match(/\bseed(?:er)?s?:?\s*(\d+)/i);
  return wordMatch ? Number(wordMatch[1]) : undefined;
}

export function buildMagnetUrl(infoHash: string, title?: string): string {
  const dn = title ? `&dn=${encodeURIComponent(title)}` : '';
  return `magnet:?xt=urn:btih:${infoHash}${dn}`;
}

export function parseStream(raw: StremioStream, addon: InstalledAddon, index: number): ParsedStream {
  const combined = [
    raw.name ?? '',
    raw.title ?? '',
    raw.description ?? '',
    raw.behaviorHints?.filename ?? '',
  ]
    .filter(Boolean)
    .join('\n');

  const isDirectPlayable = Boolean(raw.url && /^https?:\/\//i.test(raw.url));
  const isTorrentOnly = !isDirectPlayable && Boolean(raw.infoHash);
  const { resolution, rank } = parseResolution(combined);
  const hdrFormats = parseHdrFormats(combined);
  const { bytes, label } = parseSize(combined, raw.behaviorHints?.videoSize);
  const debrid = parseDebridTag(combined);
  const isCached = debrid.cached || (isDirectPlayable && !raw.infoHash && !debrid.tag);
  const codec = parseCodec(combined);
  const audioTags = parseAudioTags(combined);
  const seeders = parseSeeders(combined);

  const lines = (raw.title || raw.description || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const displayTitle =
    raw.behaviorHints?.filename ||
    lines[0] ||
    raw.name?.replace(/\n/g, ' · ') ||
    'Stream';

  const subtitleText =
    lines.length > 1
      ? lines.slice(1).join(' · ')
      : raw.name
        ? raw.name.replace(/\n/g, ' · ')
        : addon.manifest.name;

  return {
    id: `${addon.id}:${index}:${raw.infoHash || raw.url || displayTitle}`,
    raw,
    addonId: addon.id,
    addonName: addon.manifest.name,
    addonLogo: addon.manifest.logo,
    url: isDirectPlayable ? raw.url : undefined,
    infoHash: raw.infoHash,
    magnetUrl: raw.infoHash ? buildMagnetUrl(raw.infoHash, displayTitle) : undefined,
    isDirectPlayable,
    isTorrentOnly,
    resolution,
    resolutionRank: rank,
    hdrFormats,
    hasHdrOrDv: hdrFormats.length > 0,
    sizeBytes: bytes,
    sizeLabel: label,
    isCached,
    debridTag: debrid.tag,
    codec,
    audioTags,
    seeders,
    displayTitle,
    subtitleText,
    filename: raw.behaviorHints?.filename,
    notWebReady: Boolean(raw.behaviorHints?.notWebReady),
  };
}

export function filterAndSortStreams(
  streams: ParsedStream[],
  filters: StreamFilterState
): ParsedStream[] {
  let result = streams.filter((s) => {
    if (filters.cachedOnly && !(s.isCached || s.isDirectPlayable)) return false;
    if (filters.resolution !== 'all' && s.resolution !== filters.resolution) return false;
    if (filters.hdrOnly && !s.hasHdrOrDv) return false;
    return true;
  });

  result = [...result].sort((a, b) => {
    if (a.isDirectPlayable !== b.isDirectPlayable) {
      return a.isDirectPlayable ? -1 : 1;
    }

    if (filters.sortBy === 'size-desc') {
      return b.sizeBytes - a.sizeBytes;
    }
    if (filters.sortBy === 'size-asc') {
      if (a.sizeBytes === 0 && b.sizeBytes > 0) return 1;
      if (b.sizeBytes === 0 && a.sizeBytes > 0) return -1;
      return a.sizeBytes - b.sizeBytes;
    }

    if (b.resolutionRank !== a.resolutionRank) return b.resolutionRank - a.resolutionRank;
    if (a.isCached !== b.isCached) return a.isCached ? -1 : 1;
    if (a.hasHdrOrDv !== b.hasHdrOrDv) return a.hasHdrOrDv ? -1 : 1;
    return b.sizeBytes - a.sizeBytes;
  });

  return result;
}
