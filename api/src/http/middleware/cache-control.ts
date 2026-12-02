import type { RequestHandler } from 'express';

// Lets the browser keep an answer, so a reload can show it while the server is still waking up.
// `private` because the figures are salaries: no shared cache may keep them.
export function cacheFor(seconds: number, staleSeconds: number): RequestHandler {
  const value = `private, max-age=${seconds}, stale-while-revalidate=${staleSeconds}`;
  return (_req, res, next) => {
    res.set('Cache-Control', value);
    next();
  };
}
