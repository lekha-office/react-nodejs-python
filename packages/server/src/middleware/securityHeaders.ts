import helmet from 'helmet';
import type { RequestHandler } from 'express';

export const securityHeaders: RequestHandler = helmet({
  frameguard: false,
  crossOriginOpenerPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", 'https://cdn.tailwindcss.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: [
        "'self'",
        'blob:',
        'https://cdn.tailwindcss.com',
        'https://fonts.googleapis.com',
        'https://fonts.gstatic.com',
      ],
      workerSrc: ["'self'", 'blob:'],
      frameAncestors: [
        "'self'",
        'https://aistudio.google.com',
        'https://*.google.com',
        'https://*.googleusercontent.com',
        'https://*.run.app',
      ],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      upgradeInsecureRequests: null,
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
});

export function setZeroCacheHeaders(res: { setHeader: (name: string, value: string) => void }): void {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Surrogate-Control', 'no-store');
}

export const apiZeroCacheMiddleware: RequestHandler = (req, res, next) => {
  const pathname = (req.path || '').toLowerCase();
  if (
    pathname.startsWith('/api') ||
    pathname === '/app-config' ||
    pathname === '/health' ||
    pathname === '/ready'
  ) {
    setZeroCacheHeaders(res);
  }
  next();
};
