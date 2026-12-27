import type { MediaType } from '../types/media';
import { isValidHttpStreamUrl } from './externalPlayer';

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

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/iphone|ipad|ipod/i.test(ua)) return true;
  return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return Boolean(
    nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches
  );
}

export function isIosStandalonePwa(): boolean {
  return isIosDevice() && isStandalonePwa();
}

/**
 * Opens a direct HTTP/HTTPS URL strictly in a separate browser context (new tab /
 * SFSafariViewController sheet on iOS PWA) without ever replacing the SPA window.
 */
export function openUrlInNewBrowserContext(url: string): boolean {
  const cleanUrl = url.trim();
  if (!isValidHttpStreamUrl(cleanUrl)) {
    return false;
  }

  try {
    const opened = window.open(cleanUrl, '_blank', 'noopener,noreferrer');
    if (opened) {
      return true;
    }
  } catch {
    // Fall through to temporary _blank anchor
  }

  const anchor = document.createElement('a');
  anchor.href = cleanUrl;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  window.setTimeout(() => {
    if (anchor.parentNode) {
      anchor.parentNode.removeChild(anchor);
    }
  }, 0);
  return true;
}

export interface TriggerDownloadResult {
  started: boolean;
  isIosStandalone: boolean;
}

export function triggerDirectDownload(
  streamUrl: string,
  filename: string
): TriggerDownloadResult {
  const cleanUrl = streamUrl.trim();
  if (!isValidHttpStreamUrl(cleanUrl)) {
    return { started: false, isIosStandalone: isIosStandalonePwa() };
  }

  // On iOS Home Screen standalone PWA, clicking an <a download> to a cross-origin CDN
  // (e.g. tb-cdn.st) hijacks the standalone WebView and leaves the app on a white screen.
  // Open it in a separate browser context (Safari sheet) so the SPA remains intact underneath.
  if (isIosStandalonePwa()) {
    openUrlInNewBrowserContext(cleanUrl);
    return { started: true, isIosStandalone: true };
  }

  const anchor = document.createElement('a');
  anchor.href = cleanUrl;
  anchor.download = filename;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  window.setTimeout(() => {
    if (anchor.parentNode) {
      anchor.parentNode.removeChild(anchor);
    }
  }, 0);
  return { started: true, isIosStandalone: false };
}
