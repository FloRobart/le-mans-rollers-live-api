import { Request, Response, NextFunction } from "express";



/**
 * Middleware allowing browsers and proxies to reuse a response for a short time.
 *
 * Public timing data is identical for every client: a shared cache placed in front of the API
 * can then answer most of the requests without reaching it.
 * @param maxAgeSeconds Duration during which a response can be reused.
 * @returns Express middleware setting the Cache-Control header.
 */
export const publicCacheControl = (maxAgeSeconds: number) => (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Cache-Control", `public, max-age=${Math.max(0, Math.floor(maxAgeSeconds))}`);
    next();
};

/**
 * Middleware forbidding any cache to store a response, for personal or constantly changing data.
 */
export const noStoreCacheControl = (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader("Cache-Control", "no-store");
    next();
};
