import dotenv from 'dotenv';
import ms, { type StringValue } from 'ms';


dotenv.config();



interface AppConfigInterface {
    /* Application configuration */
    readonly app_name: string;
    readonly app_port: number;
    readonly host_name: string;
    readonly base_url: string;
    readonly app_env: string;
    readonly log_format: string;

    /* Database */
    readonly db_uri: string;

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


const config: AppConfigInterface = {
    /* Application configuration */
    app_name: "24h du mans rollers result-api",
    app_port: Number(process.env.APP_PORT) || 80,
    host_name: process.env.HOST_NAME || 'localhost',
    base_url: process.env.BASE_URL || 'http://localhost:' + (Number(process.env.APP_PORT) || 80),
    app_env: process.env.APP_ENV?.toLowerCase() || 'dev',
    log_format: process.env.LOG_FORMAT || 'combined',

    /* Database */
    db_uri: `${process.env.DB_SCHEME}://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:5432/${process.env.DB_NAME}`,

    /* Rate Limiting */
    request_limit_per_second: Math.round(Number(process.env.REQUEST_LIMIT_PER_SECOND)) || 10,
    request_limit_time: (ms((process.env.REQUEST_LIMIT_TIME as StringValue) || "30min") || (30 * 60 * 1000)),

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
