import * as logger from "../utils/logger";
import { AppError } from "./AppError.model";



/* A value older than this number of time-to-live periods is never served without waiting for a refresh */
const MAXIMUM_STALE_PERIODS = 3;



/**
 * Keeps the result of a costly loading function in memory and refreshes it when it expires.
 *
 * The cache protects the data source: whatever the number of callers, the source is loaded
 * at most once per time-to-live period, and never twice at the same time.
 *
 * When a refresh fails, the previous value keeps being served so that callers are not affected
 * by a temporary failure of the data source.
 * @example
 * const rankingCache = new TimedCache("ranking", 10_000, () => fetchRanking());
 * const ranking = await rankingCache.get();
 */
export class TimedCache<T> {
    private entry: { value: T; loadedAt: number } | null = null;
    private nextRefreshAt = 0;
    private pendingRefresh: Promise<T> | null = null;

    /**
     * @param name Name of the cached data, used in logs.
     * @param timeToLiveMs Duration during which a loaded value is considered fresh.
     * @param load Function loading a fresh value from the data source.
     */
    constructor(
        private readonly name: string,
        private readonly timeToLiveMs: number,
        private readonly load: () => Promise<T>,
    ) {}

    /**
     * Retrieves the cached value, refreshing it first when it expired.
     * @returns The cached value.
     * @throws AppError with status 503 when the data source failed and no previous value exists.
     */
    async get(): Promise<T> {
        if (Date.now() < this.nextRefreshAt) {
            return this.getEntryValue();
        }

        const refresh = this.refresh();

        /* Callers are not kept waiting when a recent value exists: the refresh completes in the background */
        if (this.entry && this.isRecent(this.entry.loadedAt)) {
            return this.entry.value;
        }

        return refresh;
    }

    /**
     * Loads a fresh value, sharing the same load between simultaneous callers.
     */
    private refresh(): Promise<T> {
        if (this.pendingRefresh) {
            return this.pendingRefresh;
        }

        this.pendingRefresh = this.load()
            .then((freshValue) => this.store(freshValue))
            .catch((error: unknown) => this.recoverFromFailedRefresh(error))
            .finally(() => { this.pendingRefresh = null; });

        return this.pendingRefresh;
    }

    private store(freshValue: T): T {
        this.entry = { value: freshValue, loadedAt: Date.now() };
        this.nextRefreshAt = Date.now() + this.timeToLiveMs;

        return freshValue;
    }

    private recoverFromFailedRefresh(error: unknown): T {
        /* Only the message is logged: a network error object embeds the whole request, credentials included */
        logger.error(`Failed to refresh "${this.name}" :`, error instanceof Error ? error.message : error);

        /* Waiting a full period before the next attempt avoids hammering a failing data source */
        this.nextRefreshAt = Date.now() + this.timeToLiveMs;

        return this.getEntryValue();
    }

    private getEntryValue(): T {
        if (!this.entry) {
            throw new AppError("Timing data is temporarily unavailable", 503);
        }

        return this.entry.value;
    }

    private isRecent(loadedAt: number): boolean {
        return Date.now() - loadedAt <= this.timeToLiveMs * MAXIMUM_STALE_PERIODS;
    }
}
