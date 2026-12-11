import { describe, it, expect } from 'vitest';
import { shouldRedirectToHttps, SECURITY_HEADERS } from '../src/security-headers';
import worker from '../src/worker';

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
});
