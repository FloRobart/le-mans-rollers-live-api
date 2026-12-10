import type { NextFunction, Request, Response } from 'express';

import { responseCache } from '@/core/middlewares/response_cache.middleware';

const MAX_AGE_MS = 2_000;

/**
 * Minimal Express response recording what is sent.
 */
function buildResponse() {
    const response = {
        statusCode: 200,
        sentBody: undefined as string | undefined,
        status(code: number) { response.statusCode = code; return response; },
        type(_contentType: string) { return response; },
        send(body: string) { response.sentBody = body; return response; },
        json(payload: unknown) { return response.send(JSON.stringify(payload)); },
    };

    return response;
}

/**
 * Sends a request through the middleware. The handler runs only when the cache cannot answer.
 * @returns The body sent to the client.
 */
function request(middleware: ReturnType<typeof responseCache>, url: string, handler: (res: Response) => void, method = 'GET') {
    const response = buildResponse();
    const next: NextFunction = () => handler(response as unknown as Response);

    middleware({ method, originalUrl: url } as Request, response as unknown as Response, next);

    return response.sentBody;
}

describe('responseCache', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date('2026-06-27T20:00:00Z'));
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('answers identical requests from the cache while the response is fresh', () => {
        const middleware = responseCache(MAX_AGE_MS);
        const handler = jest.fn((res: Response) => { res.json({ laps: 1 }); });

        expect(request(middleware, '/teams', handler)).toBe('{"laps":1}');
        expect(request(middleware, '/teams', handler)).toBe('{"laps":1}');
        expect(handler).toHaveBeenCalledTimes(1);
    });

    it('builds the response again once it expired', () => {
        const middleware = responseCache(MAX_AGE_MS);
        const handler = jest.fn((res: Response) => { res.json({ laps: handler.mock.calls.length }); });

        request(middleware, '/teams', handler);
        jest.advanceTimersByTime(MAX_AGE_MS);

        expect(request(middleware, '/teams', handler)).toBe('{"laps":2}');
    });

    it('caches each URL separately, query included', () => {
        const middleware = responseCache(MAX_AGE_MS);
        const handler = jest.fn((res: Response) => { res.json({}); });

        request(middleware, '/teams', handler);
        request(middleware, '/teams?race=14H', handler);

        expect(handler).toHaveBeenCalledTimes(2);
    });

    it('does not cache errors', () => {
        const middleware = responseCache(MAX_AGE_MS);
        const handler = jest.fn((res: Response) => { res.status(503).json({ error: 'unavailable' }); });

        request(middleware, '/teams', handler);
        request(middleware, '/teams', handler);

        expect(handler).toHaveBeenCalledTimes(2);
    });

    it('does not cache requests modifying data', () => {
        const middleware = responseCache(MAX_AGE_MS);
        const handler = jest.fn((res: Response) => { res.json({}); });

        request(middleware, '/favorites/12', handler, 'PUT');
        request(middleware, '/favorites/12', handler, 'PUT');

        expect(handler).toHaveBeenCalledTimes(2);
    });

    it('stops caching new URLs when it is full, instead of growing without limit', () => {
        const middleware = responseCache(MAX_AGE_MS);
        const handler = jest.fn((res: Response) => { res.json({}); });

        for (let index = 0; index < 500; index++) {
            request(middleware, `/teams?search=${index}`, handler);
        }

        request(middleware, '/teams?search=one-more', handler);
        request(middleware, '/teams?search=one-more', handler);

        expect(handler).toHaveBeenCalledTimes(502);
    });
});
