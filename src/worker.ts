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

    return new Response(assetResponse.body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers,
    });
  },
};
