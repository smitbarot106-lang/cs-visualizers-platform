import { describe, it, expect } from 'vitest';
import { shouldRedirectToHttps, SECURITY_HEADERS } from '../src/security-headers';
import worker from '../src/worker';
import vercelConfig from '../vercel.json';

describe('Worker Transport & Security Headers', () => {
  it('redirects plaintext HTTP production requests to HTTPS with 301', async () => {
    const req = new Request('http://cs-visualizers-platform.smitbarot106.workers.dev/visualizers/sorting/?q=1');
    expect(shouldRedirectToHttps(req)).toBe('https://cs-visualizers-platform.smitbarot106.workers.dev/visualizers/sorting/?q=1');

    const res = await worker.fetch(req, {
      ASSETS: {
        fetch: async () => new Response('should not reach assets'),
      },
    });
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('https://cs-visualizers-platform.smitbarot106.workers.dev/visualizers/sorting/?q=1');
    expect(res.headers.get('Strict-Transport-Security')).toBe('max-age=31536000');
  });

  it('redirects proxy-forwarded HTTP requests to HTTPS', () => {
    const req = new Request('https://127.0.0.1:8787/', {
      headers: { 'x-forwarded-proto': 'http' },
    });
    expect(shouldRedirectToHttps(req)).toBe('https://127.0.0.1:8787/');
  });

  it('allows loopback HTTP requests without redirect for local dev', () => {
    const req = new Request('http://127.0.0.1:8787/');
    expect(shouldRedirectToHttps(req)).toBeNull();
  });

  it('attaches strict security headers to served HTTPS asset responses', async () => {
    const req = new Request('https://cs-visualizers-platform.smitbarot106.workers.dev/');
    const res = await worker.fetch(req, {
      ASSETS: {
        fetch: async () => new Response('<html>ok</html>', { status: 200, headers: { 'Content-Type': 'text/html' } }),
      },
    });
    expect(res.status).toBe(200);
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
      expect(res.headers.get(k)).toBe(v);
    }
    const csp = res.headers.get('Content-Security-Policy') || '';
    expect(csp).not.toContain("'unsafe-inline'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain('https://static.cloudflareinsights.com');
  });

  it('sets immutable cache-control for hashed /_astro/ assets while keeping HTML revalidation', async () => {
    const hashedReq = new Request('https://cs-visualizers-platform.smitbarot106.workers.dev/_astro/app.1234abcd.js');
    const hashedRes = await worker.fetch(hashedReq, {
      ASSETS: {
        fetch: async () =>
          new Response('console.log(1)', {
            status: 200,
            headers: { 'Content-Type': 'application/javascript', 'Cache-Control': 'public, max-age=0, must-revalidate' },
          }),
      },
    });
    expect(hashedRes.status).toBe(200);
    expect(hashedRes.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable');
    expect(hashedRes.headers.get('X-Frame-Options')).toBe('DENY');

    const htmlReq = new Request('https://cs-visualizers-platform.smitbarot106.workers.dev/');
    const htmlRes = await worker.fetch(htmlReq, {
      ASSETS: {
        fetch: async () =>
          new Response('<html>ok</html>', {
            status: 200,
            headers: { 'Content-Type': 'text/html', 'Cache-Control': 'public, max-age=0, must-revalidate' },
          }),
      },
    });
    expect(htmlRes.headers.get('Cache-Control')).toBe('public, max-age=0, must-revalidate');
  });

  it('keeps vercel.json security headers aligned with Worker SECURITY_HEADERS', () => {
    const rootRule = vercelConfig.headers.find((h) => h.source === '/(.*)');
    expect(rootRule).toBeDefined();
    const headerMap = Object.fromEntries((rootRule?.headers ?? []).map((x) => [x.key, x.value]));
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
      expect(headerMap[k]).toBe(v);
    }
  });
});
