import type { NextConfig } from 'next';

/**
 * Security headers for a local-only, no-backend app: every asset, image,
 * GIF and font is same-origin (system font stack, no analytics, no CDNs, no
 * external requests in the source), so the CSP can stay same-origin.
 *
 * The two unavoidable allowances, in production too:
 * - script-src 'unsafe-inline': this site is statically prerendered and Next
 *   inlines its bootstrap / flight-data scripts into every HTML page. A
 *   nonce CSP would require per-request middleware and give up static
 *   rendering; hashes change per page and per build. So the CSP still blocks
 *   external scripts, plugins, framing, base-tag and form hijacking, but it
 *   is NOT a complete XSS defence — React's escaping (no innerHTML anywhere
 *   in the app) and the localStorage sanitizer carry that load.
 * - style-src 'unsafe-inline': React inline style attributes (progress bars,
 *   timer ring, animation delays) and Next's inline 404 styles.
 * 'unsafe-eval' and websocket connect-src exist only in development, for
 * React Refresh / HMR. Three.js WebGL shaders need neither.
 * data:/blob: images cover Next image placeholders and locally generated
 * export blobs; nothing user-supplied is ever used as an image URL.
 */
export function contentSecurityPolicy(isProduction: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isProduction ? '' : " 'unsafe-eval'"}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${isProduction ? '' : ' ws: wss:'}`,
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "object-src 'none'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(isProduction ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
}

export function securityHeaders(isProduction: boolean): { key: string; value: string }[] {
  return [
    { key: 'Content-Security-Policy', value: contentSecurityPolicy(isProduction) },
    // Legacy twin of frame-ancestors 'none' for older browsers.
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'no-referrer' },
    {
      key: 'Permissions-Policy',
      value:
        'camera=(), microphone=(), geolocation=(), payment=(), usb=(), accelerometer=(), gyroscope=(), magnetometer=(), browsing-topics=()',
    },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
    { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
    // No Cross-Origin-Embedder-Policy: nothing here needs cross-origin
    // isolation, and COEP is the header most likely to break images/embeds.
    // HSTS only in production, and without includeSubDomains/preload: this
    // app does not get to make HTTPS promises for sibling subdomains of
    // whatever domain it is deployed on. Browsers ignore it over plain HTTP.
    ...(isProduction
      ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }]
      : []),
  ];
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders(process.env.NODE_ENV === 'production'),
      },
    ];
  },
};

export default nextConfig;
