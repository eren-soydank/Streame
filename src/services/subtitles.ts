import { fetchViaProxy } from './proxy';

const LANGUAGE_MAP: Record<string, string> = {
  en: 'English',
  eng: 'English',
  es: 'Spanish',
  spa: 'Spanish',
  fr: 'French',
  fra: 'French',
  fre: 'French',
  de: 'German',
  deu: 'German',
  ger: 'German',
  it: 'Italian',
  ita: 'Italian',
  pt: 'Portuguese',
  por: 'Portuguese',
  pob: 'Portuguese (BR)',
  'pt-br': 'Portuguese (BR)',
  tr: 'Turkish',
  tur: 'Turkish',
  nl: 'Dutch',
  nld: 'Dutch',
  dut: 'Dutch',
  pl: 'Polish',
  pol: 'Polish',
  ru: 'Russian',
  rus: 'Russian',
  uk: 'Ukrainian',
  ukr: 'Ukrainian',
  ar: 'Arabic',
  ara: 'Arabic',
  he: 'Hebrew',
  heb: 'Hebrew',
  ja: 'Japanese',
  jpn: 'Japanese',
  ko: 'Korean',
  kor: 'Korean',
  zh: 'Chinese',
  zho: 'Chinese',
  chi: 'Chinese',
  hi: 'Hindi',
  hin: 'Hindi',
  sv: 'Swedish',
  swe: 'Swedish',
  no: 'Norwegian',
  nor: 'Norwegian',
  da: 'Danish',
  dan: 'Danish',
  fi: 'Finnish',
  fin: 'Finnish',
  el: 'Greek',
  ell: 'Greek',
  gre: 'Greek',
  cs: 'Czech',
  ces: 'Czech',
  cze: 'Czech',
  ro: 'Romanian',
  ron: 'Romanian',
  rum: 'Romanian',
  hu: 'Hungarian',
  hun: 'Hungarian',
  th: 'Thai',
  tha: 'Thai',
  vi: 'Vietnamese',
  vie: 'Vietnamese',
  id: 'Indonesian',
  ind: 'Indonesian',
};

export function formatLanguageLabel(langCode: string): string {
  const normalized = langCode.trim().toLowerCase();
  if (LANGUAGE_MAP[normalized]) return LANGUAGE_MAP[normalized];
  const short = normalized.split(/[-_]/)[0];
  if (LANGUAGE_MAP[short]) return LANGUAGE_MAP[short];
  return normalized.length <= 3 ? normalized.toUpperCase() : langCode;
}

export function srtToVtt(srt: string): string {
  const cleaned = srt
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();

  if (!cleaned) return 'WEBVTT\n\n';
  if (cleaned.startsWith('WEBVTT')) return cleaned;

  const converted = cleaned.replace(
    /(\d{2}:\d{2}:\d{2}),(\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}),(\d{3})/g,
    '$1.$2 --> $3.$4'
  );

  return `WEBVTT\n\n${converted}\n`;
}

export async function fetchSubtitleAsVttBlobUrl(
  subtitleUrl: string,
  customProxyUrl?: string,
  signal?: AbortSignal
): Promise<string> {
  const res = await fetchViaProxy(subtitleUrl, {
    customProxyUrl,
    kind: 'subtitle',
    signal,
    accept: 'text/vtt, text/plain, */*',
  });

  if (!res.ok) {
    throw new Error(`Unable to download subtitle (HTTP ${res.status}).`);
  }

  const text = await res.text();
  const vttContent = srtToVtt(text);
  const blob = new Blob([vttContent], { type: 'text/vtt;charset=utf-8' });
  return URL.createObjectURL(blob);
}
