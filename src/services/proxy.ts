export type ProxyResourceKind = 'addon' | 'subtitle';

export function getActiveProxyUrl(customProxyUrl?: string): string {
  const custom = customProxyUrl?.trim();
  const envUrl = import.meta.env.VITE_CORS_PROXY_URL?.trim();
  return (custom || envUrl || '').replace(/\/+$/, '');
}

export function buildProxiedUrl(
  targetUrl: string,
  customProxyUrl?: string,
  kind: ProxyResourceKind = 'addon'
): string {
  const proxyBase = getActiveProxyUrl(customProxyUrl);
  if (!proxyBase) return targetUrl;

  const separator = proxyBase.includes('?') ? '&' : '?';
  const kindParam = kind === 'subtitle' ? '&kind=subtitle' : '';
  return `${proxyBase}${separator}url=${encodeURIComponent(targetUrl)}${kindParam}`;
}

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

export async function fetchViaProxy(
  targetUrl: string,
  options: {
    customProxyUrl?: string;
    kind?: ProxyResourceKind;
    signal?: AbortSignal;
    accept?: string;
    preferDirect?: boolean;
  } = {}
): Promise<Response> {
  const headers = options.accept ? { Accept: options.accept } : undefined;
  const preferDirect = options.preferDirect !== false;
  const proxyBase = getActiveProxyUrl(options.customProxyUrl);

  if (preferDirect) {
    try {
      return await fetch(targetUrl, {
        mode: 'cors',
        signal: options.signal,
        headers,
      });
    } catch (err) {
      if (isAbortError(err) || options.signal?.aborted) {
        throw err;
      }
      if (!proxyBase) {
        throw err;
      }
      // Direct fetch failed due to CORS/network error; fall back to configured proxy once.
    }
  }

  const url = buildProxiedUrl(targetUrl, options.customProxyUrl, options.kind ?? 'addon');
  return fetch(url, {
    signal: options.signal,
    headers,
  });
}

export interface ProxyTestResult {
  ok: boolean;
  latencyMs: number;
  message: string;
}

export async function testProxyConnection(proxyUrl: string): Promise<ProxyTestResult> {
  const trimmed = proxyUrl.trim().replace(/\/+$/, '');
  if (!trimmed) {
    return { ok: false, latencyMs: 0, message: 'Enter a Cloudflare Worker proxy URL first.' };
  }

  try {
    new URL(trimmed);
  } catch {
    return { ok: false, latencyMs: 0, message: 'Proxy URL must be a valid https:// URL.' };
  }

  const probeTarget = 'https://v3-cinemeta.strem.io/manifest.json';
  const start = performance.now();
  try {
    const res = await fetchViaProxy(probeTarget, {
      customProxyUrl: trimmed,
      kind: 'addon',
      preferDirect: false,
    });
    const latencyMs = Math.round(performance.now() - start);
    if (!res.ok) {
      return { ok: false, latencyMs, message: `Proxy returned HTTP ${res.status}.` };
    }
    const json = (await res.json()) as { id?: string; name?: string };
    if (json && json.name) {
      return {
        ok: true,
        latencyMs,
        message: `Connected via proxy (${json.name} · ${latencyMs} ms).`,
      };
    }
    return { ok: true, latencyMs, message: `Connected (${latencyMs} ms).` };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - start);
    return {
      ok: false,
      latencyMs,
      message: err instanceof Error ? err.message : 'Unable to reach proxy URL.',
    };
  }
}
