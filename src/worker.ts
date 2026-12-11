import { applySecurityHeaders, shouldRedirectToHttps } from './security-headers';

export interface Env {
  ASSETS: {
    fetch: (request: Request | string) => Promise<Response>;
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const httpsTarget = shouldRedirectToHttps(request);
    if (httpsTarget) {
      const redirectHeaders = new Headers({ Location: httpsTarget });
      applySecurityHeaders(redirectHeaders);
      return new Response(null, { status: 301, headers: redirectHeaders });
    }

    const assetResponse = await env.ASSETS.fetch(request);
    const headers = new Headers(assetResponse.headers);
    applySecurityHeaders(headers);

    // Cache content-hashed Astro bundles long-term in browsers to avoid redundant Worker revalidations.
    const pathname = new URL(request.url).pathname;
    if (assetResponse.ok && pathname.startsWith('/_astro/')) {
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    }

    return new Response(assetResponse.body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers,
    });
  },
};
