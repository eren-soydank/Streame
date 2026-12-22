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

export function buildOutplayerUrl(streamUrl: string): string {
  return `outplayer://${streamUrl}`;
}

export function buildVlcUrl(streamUrl: string): string {
  return `vlc-x-callback://x-callback-url/stream?url=${encodeURIComponent(streamUrl)}`;
}

export function buildVlcFallbackUrl(streamUrl: string): string {
  return `vlc://${streamUrl}`;
}

export function openInExternalPlayer(
  player: 'outplayer' | 'vlc',
  streamUrl: string
): void {
  if (player === 'outplayer') {
    window.location.href = buildOutplayerUrl(streamUrl);
    return;
  }

  try {
    window.location.href = buildVlcUrl(streamUrl);
  } catch {
    window.location.href = buildVlcFallbackUrl(streamUrl);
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
