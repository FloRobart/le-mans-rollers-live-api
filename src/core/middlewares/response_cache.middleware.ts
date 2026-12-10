import { Request, Response, NextFunction } from "express";



/* Bounds the memory used by the cache, whatever the number of different URLs requested */
const MAXIMUM_CACHED_RESPONSES = 500;

type cachedResponse = { body: string; expiresAt: number };



/**
 * Middleware reusing the response of a GET request for the identical requests received shortly after.
 *
 * During a race every client asks for the same data every few seconds: building, validating and
 * serializing the response once for all of them divides the work of the server by the number of clients.
 * Only successful JSON responses are cached, each URL (query included) having its own entry.
 * @param maxAgeMs Duration during which a response is reused.
 * @returns Express middleware answering from the cache when possible.
 */
export const responseCache = (maxAgeMs: number) => {
    const cachedResponses = new Map<string, cachedResponse>();

    const storeResponse = (cacheKey: string, body: string) => {
        if (cachedResponses.size >= MAXIMUM_CACHED_RESPONSES) {
            deleteExpiredResponses(cachedResponses);
        }

        /* A full cache means unusually varied requests: they are simply answered without being cached */
        if (cachedResponses.size < MAXIMUM_CACHED_RESPONSES) {
            cachedResponses.set(cacheKey, { body, expiresAt: Date.now() + maxAgeMs });
        }
    };

    return (req: Request, res: Response, next: NextFunction) => {
        if (req.method !== "GET") {
            next();
            return;
        }

        const cacheKey = req.originalUrl;
        const cached = cachedResponses.get(cacheKey);
        if (cached && Date.now() < cached.expiresAt) {
            res.status(200).type("application/json").send(cached.body);
            return;
        }

        res.json = (payload: unknown) => {
            const body = JSON.stringify(payload);
            if (res.statusCode === 200) {
                storeResponse(cacheKey, body);
            }

            return res.type("application/json").send(body);
        };

        next();
    };
};

function deleteExpiredResponses(cachedResponses: Map<string, cachedResponse>): void {
    const now = Date.now();

    for (const [cacheKey, cached] of cachedResponses) {
        if (cached.expiresAt <= now) {
            cachedResponses.delete(cacheKey);
        }
    }
}
