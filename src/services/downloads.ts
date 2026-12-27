import type { MediaType } from '../types/media';

const ALLOWED_EXTENSIONS = new Set(['.mkv', '.mp4', '.mov', '.webm', '.m4v', '.avi']);

function sanitizeSegment(value: string): string {
  return value
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectExtension(rawFilename?: string, streamUrl?: string): string {
  const candidates = [rawFilename, streamUrl].filter((v): v is string => Boolean(v));
  for (const candidate of candidates) {
    const clean = candidate.split('?')[0].split('#')[0];
    const match = clean.match(/(\.[a-z0-9]{2,5})$/i);
    if (match) {
      const ext = match[1].toLowerCase();
      if (ALLOWED_EXTENSIONS.has(ext)) return ext;
    }
  }
  return '.mp4';
}

export interface BuildDownloadFilenameInput {
  title: string;
  mediaType: MediaType;
  season?: number;
  episode?: number;
  quality?: string;
  rawFilename?: string;
  streamUrl: string;
}

export function buildDownloadFilename(input: BuildDownloadFilenameInput): string {
  const parts: string[] = [];
  const cleanTitle = sanitizeSegment(input.title) || 'Streame Video';
  parts.push(cleanTitle);

  if (
    input.mediaType === 'series' &&
    typeof input.season === 'number' &&
    typeof input.episode === 'number'
  ) {
    const s = String(input.season).padStart(2, '0');
    const e = String(input.episode).padStart(2, '0');
    parts.push(`S${s}E${e}`);
  }

  if (input.quality && input.quality !== 'Unknown') {
    const cleanQuality = sanitizeSegment(input.quality);
    if (cleanQuality) parts.push(cleanQuality);
  }

  const ext = detectExtension(input.rawFilename, input.streamUrl);
  return `${parts.join(' - ')}${ext}`;
}

export function triggerDirectDownload(streamUrl: string, filename: string): void {
  const anchor = document.createElement('a');
  anchor.href = streamUrl;
  anchor.download = filename;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iphone|ipad|ipod/i.test(ua)) return true;
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
}
