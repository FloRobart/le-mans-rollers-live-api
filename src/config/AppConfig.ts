import dotenv from 'dotenv';
import fs from 'node:fs';
import ms, { type StringValue } from 'ms';
import { parseClockToMilliseconds } from '../core/utils/duration';


dotenv.config();



/**
 * Source of the timing data.
 * - mock: static files captured from RaceResult (final results of a finished event).
 * - replay: same files, replayed in real time to simulate a race in progress.
 * - raceresult: live data fetched from the RaceResult servers.
 */
export type DataProvider = 'mock' | 'replay' | 'raceresult';

const DATA_PROVIDERS: DataProvider[] = ['mock', 'replay', 'raceresult'];

interface AppConfigInterface {
    /* Application configuration */
    readonly app_name: string;
    readonly app_port: number;
    readonly host_name: string;
    readonly base_url: string;
    readonly app_env: string;
    readonly log_format: string;

    /* Event */
    readonly event_id: string;
    readonly event_name: string;
    readonly event_year: number;

    /* Timing data */
    readonly data_provider: DataProvider;
    readonly race_time_origin: Date;
    readonly race_start_clocks: Map<string, number>;
    readonly ranking_refresh_interval: number;
    readonly laps_refresh_interval: number;
    readonly raceresult_ranking_url: string;
    readonly raceresult_laps_url: string;
    readonly mock_ranking_file: string;
    readonly mock_laps_file: string;
    readonly replay_start_offset: number;

    /* Database */
    readonly is_database_configured: boolean;
    readonly db_uri: string;
    readonly results_save_interval: number;

    /* Rate Limiting */
    readonly request_limit_per_second: number;
    readonly request_limit_time: number;

    /* Authentication */
    readonly auth_app_url: string;

    /* CORS */
    readonly corsOptions: {
        origin: string[];
        methods: string[];
        credentials: boolean;
        allowedHeaders: string[];
    };
}



/**
 * Reads a duration from the environment ("10s", "30min", "2h").
 * @param value The raw environment value.
 * @param fallback The duration used when the value is missing or invalid.
 * @returns The duration in milliseconds.
 */
function parseDuration(value: string | undefined, fallback: StringValue): number {
    const duration = value ? ms(value as StringValue) : undefined;

    return typeof duration === 'number' && duration >= 0 ? duration : ms(fallback);
}

/**
 * Reads a date from the environment.
 * @param value The raw environment value, formatted as an ISO 8601 date.
 * @param fallback The ISO 8601 date used when the value is missing or invalid.
 * @returns The parsed date.
 */
function parseDate(value: string | undefined, fallback: string): Date {
    const date = new Date(value || fallback);

    return Number.isNaN(date.getTime()) ? new Date(fallback) : date;
}

/**
 * Reads the start of the races from the environment.
 * @param value The raw environment value, formatted as "14H=22:00:02,6H=30:00:02".
 * @returns The start of each race in milliseconds on the clock of the timing system. Invalid entries are ignored.
 */
function parseRaceStartClocks(value: string | undefined): Map<string, number> {
    const raceStartClocks = new Map<string, number>();

    for (const entry of (value ?? '').split(',')) {
        const [raceId, clock] = entry.split('=').map((part) => part.trim());
        const clockMs = clock ? parseClockToMilliseconds(clock) : null;

        if (raceId && clockMs !== null) {
            raceStartClocks.set(raceId, clockMs);
        }
    }

    return raceStartClocks;
}

/**
 * Reads the timing data provider from the environment.
 * @param value The raw environment value.
 * @returns The requested provider, or the mock provider when the value is missing or unknown.
 */
function parseDataProvider(value: string | undefined): DataProvider {
    const provider = value?.toLowerCase() as DataProvider;

    return DATA_PROVIDERS.includes(provider) ? provider : 'mock';
}

/**
 * Reads a secret from the file named by the variable <name>_FILE, otherwise from the variable <name>.
 * Production uses a file, so that the secret does not appear in "docker inspect".
 * A file that cannot be read stops the application: it must not start without its secrets.
 * @param name The name of the variable holding the secret in development.
 * @returns The value of the secret, or an empty string if it is not set.
 */
function readSecret(name: string): string {
    const secretFile = process.env[`${name}_FILE`];

    if (secretFile) {
        return fs.readFileSync(secretFile, 'utf8').trim();
    }

    return process.env[name] || '';
}



const raceTimeOrigin = parseDate(process.env.RACE_TIME_ORIGIN, '2026-06-27T00:00:00+02:00');

const config: AppConfigInterface = {
    /* Application configuration */
    app_name: "Le Mans Rollers Live API",
    app_port: Number(process.env.APP_PORT) || 80,
    host_name: process.env.HOST_NAME || 'localhost',
    base_url: process.env.BASE_URL || 'http://localhost:' + (Number(process.env.APP_PORT) || 80),
    app_env: process.env.APP_ENV?.toLowerCase() || 'dev',
    log_format: process.env.LOG_FORMAT || 'combined',

    /* Event */
    event_id: process.env.EVENT_ID || 'event',
    event_name: process.env.EVENT_NAME || '24 Heures Rollers',

    /* The edition is identified by the year of its race day, which has to be configured anyway for the live timing */
    event_year: raceTimeOrigin.getUTCFullYear(),

    /* Timing data */
    data_provider: parseDataProvider(process.env.DATA_PROVIDER),
    race_time_origin: raceTimeOrigin,
    race_start_clocks: parseRaceStartClocks(process.env.RACE_START_CLOCKS),
    ranking_refresh_interval: parseDuration(process.env.RANKING_REFRESH_INTERVAL, '10s'),
    laps_refresh_interval: parseDuration(process.env.LAPS_REFRESH_INTERVAL, '30s'),
    raceresult_ranking_url: process.env.RACERESULT_RANKING_URL || '',
    raceresult_laps_url: process.env.RACERESULT_LAPS_URL || '',
    mock_ranking_file: process.env.MOCK_RANKING_FILE || 'datas/teams.mock.json',
    mock_laps_file: process.env.MOCK_LAPS_FILE || 'datas/teams_laps.mock.json',
    replay_start_offset: parseDuration(process.env.REPLAY_START_OFFSET, '2h'),

    /* Database */
    is_database_configured: Boolean(process.env.DB_HOST && process.env.DB_NAME && process.env.DB_USER),
    db_uri: `${process.env.DB_SCHEME}://${process.env.DB_USER}:${readSecret('DB_PASSWORD')}@${process.env.DB_HOST}:5432/${process.env.DB_NAME}`,
    results_save_interval: parseDuration(process.env.RESULTS_SAVE_INTERVAL, '1min'),

    /* Rate Limiting */
    request_limit_per_second: Math.round(Number(process.env.REQUEST_LIMIT_PER_SECOND)) || 10,
    request_limit_time: parseDuration(process.env.REQUEST_LIMIT_TIME, '30min'),

    /* Authentication */
    auth_app_url: process.env.AUTH_APP_URL || 'http://localhost:26001',

    /* CORS */
    corsOptions: {
        origin: (process.env.CORS_ALLOWED_ORIGINS || '').split(',').map(origin => origin.trim()),
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        credentials: true,
        allowedHeaders: ['Content-Type', 'Authorization'],
    },
};


export default config;
