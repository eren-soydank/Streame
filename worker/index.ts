interface Env {
  ALLOWED_ORIGINS?: string;
}

const STREMIO_PATH_PATTERN =
  /(^|\/)(manifest\.json|catalog\/|meta\/|stream\/|subtitles\/)/i;

const SUBTITLE_FILE_PATTERN = /(\.(srt|vtt|ass|ssa|sub)(\?|$))|(\/subtitles\/)|(\/download\/)/i;

function isPrivateOrDisallowedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');

  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '::' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return true;
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [, aStr, bStr] = ipv4Match;
    const a = Number(aStr);
    const b = Number(bStr);
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return true;
    }
  }

  if (host.includes(':')) {
    if (
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe80') ||
      host.startsWith('::ffff:')
    ) {
      return true;
    }
  }

  return false;
}

function resolveAllowedOrigin(request: Request, env: Env): string | null {
  const allowedRaw = (env.ALLOWED_ORIGINS || '*').trim();
  if (allowedRaw === '*') return '*';

  const origin = request.headers.get('Origin');
  if (!origin) return null;

  const list = allowedRaw
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return list.includes(origin.replace(/\/+$/, '')) ? origin : null;
}

function buildCorsHeaders(allowedOrigin: string): Headers {
  const headers = new Headers();
  headers.set('Access-Control-Allow-Origin', allowedOrigin);
  headers.set('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type, Accept, Range');
  headers.set('Access-Control-Max-Age', '86400');
  headers.set('Vary', 'Origin');
  return headers;
}

function jsonError(status: number, message: string, allowedOrigin: string): Response {
  const headers = buildCorsHeaders(allowedOrigin);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify({ error: message }), { status, headers });
}

function isAllowedTargetPath(parsed: URL, kind: string | null): boolean {
  const decodedPath = (() => {
    try {
      return decodeURIComponent(parsed.pathname);
    } catch {
      return parsed.pathname;
    }
  })();

  if (STREMIO_PATH_PATTERN.test(decodedPath)) {
    return true;
  }

  if (kind === 'subtitle' || SUBTITLE_FILE_PATTERN.test(parsed.pathname + parsed.search)) {
    return true;
  }

  return false;
}

function cacheHeaderFor(pathname: string, kind: string | null): string {
  const lower = pathname.toLowerCase();
  if (lower.includes('/stream/')) {
    return 'no-store';
  }
  if (kind === 'subtitle' || lower.includes('/subtitles/')) {
    return 'public, max-age=1800';
  }
  return 'public, max-age=300';
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const allowedOrigin = resolveAllowedOrigin(request, env);

    if (request.method === 'OPTIONS') {
      if (!allowedOrigin) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, { status: 204, headers: buildCorsHeaders(allowedOrigin) });
    }

    if (!allowedOrigin) {
      return jsonError(403, 'Origin not permitted.', 'null');
    }

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return jsonError(405, 'Method not allowed.', allowedOrigin);
    }

    const reqUrl = new URL(request.url);
    const targetParam = reqUrl.searchParams.get('url');
    const kind = reqUrl.searchParams.get('kind');

    if (!targetParam) {
      const headers = buildCorsHeaders(allowedOrigin);
      headers.set('Content-Type', 'application/json; charset=utf-8');
      return new Response(
        JSON.stringify({ status: 'ok', service: 'streame-cors-proxy' }),
        { status: 200, headers }
      );
    }

    let target: URL;
    try {
      target = new URL(targetParam);
    } catch {
      return jsonError(400, 'Invalid target URL.', allowedOrigin);
    }

    if (target.protocol !== 'https:') {
      return jsonError(400, 'Only HTTPS target URLs are allowed.', allowedOrigin);
    }

    if (isPrivateOrDisallowedHost(target.hostname)) {
      return jsonError(403, 'Target host is not permitted.', allowedOrigin);
    }

    if (!isAllowedTargetPath(target, kind)) {
      return jsonError(
        403,
        'Target path is not an allowed Stremio or subtitle endpoint.',
        allowedOrigin
      );
    }

    try {
      const upstream = await fetch(target.toString(), {
        method: request.method,
        redirect: 'follow',
        headers: {
          Accept: request.headers.get('Accept') || 'application/json, text/plain, */*',
          'User-Agent': 'Streame-PWA-Proxy/1.0',
        },
      });

      if (upstream.url) {
        try {
          const finalUrl = new URL(upstream.url);
          if (finalUrl.protocol !== 'https:' || isPrivateOrDisallowedHost(finalUrl.hostname)) {
            return jsonError(403, 'Redirect target is not permitted.', allowedOrigin);
          }
        } catch {
          return jsonError(502, 'Invalid upstream redirect URL.', allowedOrigin);
        }
      }

      const headers = buildCorsHeaders(allowedOrigin);
      const contentType = upstream.headers.get('Content-Type');
      if (contentType) headers.set('Content-Type', contentType);
      const contentEncoding = upstream.headers.get('Content-Encoding');
      if (contentEncoding) headers.set('Content-Encoding', contentEncoding);
      headers.set('Cache-Control', cacheHeaderFor(target.pathname, kind));

      return new Response(upstream.body, {
        status: upstream.status,
        statusText: upstream.statusText,
        headers,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Upstream request failed.';
      return jsonError(502, message, allowedOrigin);
    }
  },
};
