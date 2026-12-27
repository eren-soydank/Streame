import type { DefaultPlayerOption } from '../types/settings';

export interface PlayerOptionInfo {
  id: DefaultPlayerOption;
  label: string;
  shortLabel: string;
  description: string;
}

export const DEFAULT_PLAYER_OPTIONS: PlayerOptionInfo[] = [
  {
    id: 'inline',
    label: 'Inline Player (Web)',
    shortLabel: 'Inline',
    description: 'Built-in HTML5 / HLS player with subtitles and progress sync.',
  },
  {
    id: 'outplayer',
    label: 'Outplayer (iOS)',
    shortLabel: 'Outplayer',
    description: 'Opens direct streams in Outplayer with full MKV, HDR & surround support.',
  },
  {
    id: 'vlc',
    label: 'VLC (iOS)',
    shortLabel: 'VLC',
    description: 'Opens direct streams in VLC for iOS for broad codec compatibility.',
  },
];

const ALLOWED_EXTERNAL_SCHEMES = ['outplayer://', 'vlc-x-callback://', 'vlc://'] as const;

export function isValidHttpStreamUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildOutplayerUrl(streamUrl: string): string {
  return `outplayer://${streamUrl.trim()}`;
}

export function buildVlcUrl(streamUrl: string): string {
  return `vlc-x-callback://x-callback-url/stream?url=${encodeURIComponent(streamUrl.trim())}`;
}

export function buildVlcFallbackUrl(streamUrl: string): string {
  return `vlc://${streamUrl.trim()}`;
}

function triggerCustomScheme(schemeUrl: string): void {
  const isAllowedScheme = ALLOWED_EXTERNAL_SCHEMES.some((prefix) =>
    schemeUrl.toLowerCase().startsWith(prefix)
  );
  if (!isAllowedScheme) {
    return;
  }

  try {
    const anchor = document.createElement('a');
    anchor.href = schemeUrl;
    anchor.rel = 'noopener noreferrer';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    window.setTimeout(() => {
      if (anchor.parentNode) {
        anchor.parentNode.removeChild(anchor);
      }
    }, 0);
  } catch {
    try {
      window.location.assign(schemeUrl);
    } catch {
      // Ignore unsupported URL scheme errors without disturbing the SPA route
    }
  }
}

export function openInExternalPlayer(
  player: 'outplayer' | 'vlc',
  streamUrl: string
): boolean {
  const cleanUrl = streamUrl.trim();
  if (!isValidHttpStreamUrl(cleanUrl)) {
    return false;
  }

  if (player === 'outplayer') {
    triggerCustomScheme(buildOutplayerUrl(cleanUrl));
    return true;
  }

  try {
    triggerCustomScheme(buildVlcUrl(cleanUrl));
    return true;
  } catch {
    triggerCustomScheme(buildVlcFallbackUrl(cleanUrl));
    return true;
  }
}

export async function copyTextSafe(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }
}
