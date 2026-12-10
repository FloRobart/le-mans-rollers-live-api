import { AppError } from '@/core/models/AppError.model';
import { TimedCache } from '@/core/models/TimedCache.model';

const TIME_TO_LIVE_MS = 10_000;

describe('TimedCache', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.setSystemTime(new Date('2026-06-27T20:00:00Z'));
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('loads the value only once while it is fresh', async () => {
        const load = jest.fn().mockResolvedValue('value');
        const cache = new TimedCache('test', TIME_TO_LIVE_MS, load);

        await cache.get();
        jest.advanceTimersByTime(TIME_TO_LIVE_MS - 1);

        expect(await cache.get()).toBe('value');
        expect(load).toHaveBeenCalledTimes(1);
    });

    it('shares a single load between simultaneous callers', async () => {
        const load = jest.fn().mockResolvedValue('value');
        const cache = new TimedCache('test', TIME_TO_LIVE_MS, load);

        await Promise.all([cache.get(), cache.get(), cache.get()]);

        expect(load).toHaveBeenCalledTimes(1);
    });

    it('serves the previous value while an expired value is refreshed in the background', async () => {
        const load = jest.fn().mockResolvedValueOnce('first').mockResolvedValueOnce('second');
        const cache = new TimedCache('test', TIME_TO_LIVE_MS, load);

        await cache.get();
        jest.advanceTimersByTime(TIME_TO_LIVE_MS + 1);

        expect(await cache.get()).toBe('first');
        expect(await cache.get()).toBe('second');
        expect(load).toHaveBeenCalledTimes(2);
    });

    it('waits for the refresh when the value is too old to be served', async () => {
        const load = jest.fn().mockResolvedValueOnce('first').mockResolvedValueOnce('second');
        const cache = new TimedCache('test', TIME_TO_LIVE_MS, load);

        await cache.get();
        jest.advanceTimersByTime(TIME_TO_LIVE_MS * 10);

        expect(await cache.get()).toBe('second');
    });

    it('keeps serving the previous value when a refresh fails, without retrying before the next period', async () => {
        const load = jest.fn().mockResolvedValueOnce('first').mockRejectedValue(new Error('source down'));
        const cache = new TimedCache('test', TIME_TO_LIVE_MS, load);

        await cache.get();
        jest.advanceTimersByTime(TIME_TO_LIVE_MS * 10);

        expect(await cache.get()).toBe('first');
        expect(await cache.get()).toBe('first');
        expect(load).toHaveBeenCalledTimes(2);
    });

    it('fails with a 503 error when the source fails and no previous value exists', async () => {
        const cache = new TimedCache('test', TIME_TO_LIVE_MS, jest.fn().mockRejectedValue(new Error('source down')));

        await expect(cache.get()).rejects.toMatchObject({ httpStatus: 503 });
        await expect(cache.get()).rejects.toBeInstanceOf(AppError);
    });
});
