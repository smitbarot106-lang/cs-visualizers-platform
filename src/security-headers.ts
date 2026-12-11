import { GENERATED_CSP } from './generated/csp';

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Strict-Transport-Security': 'max-age=31536000',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
  'Content-Security-Policy': GENERATED_CSP,
};

export function applySecurityHeaders(headers: Headers): void {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, value);
  }
}

export function shouldRedirectToHttps(request: Request): string | null {
  const url = new URL(request.url);
  const forwardedProto = request.headers.get('x-forwarded-proto');
  const isLoopback = url.hostname === '127.0.0.1' || url.hostname === 'localhost';

  if (isLoopback && forwardedProto !== 'http') {
    return null;
  }

  if (url.protocol === 'http:' || forwardedProto === 'http') {
    url.protocol = 'https:';
    return url.toString();
  }

  return null;
}
