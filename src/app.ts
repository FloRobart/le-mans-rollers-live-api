import express from 'express';
import { Request } from 'express';
import { errorHandler } from './core/middlewares/error.middleware';
import fs from 'node:fs';
import AppConfig from './config/AppConfig';
import { limiter } from './core/middlewares/rate_limiter.middleware';
import cors from 'cors';
import compression from 'compression';
import { defaultRouteHandler } from './core/middlewares/default_route.middleware';
import path from 'node:path';
import helmet from 'helmet';
import { helmetOptions } from './core/middlewares/helmet_http_headers.middleware';
import editionsRoutes from './modules/editions/editions.routes';
import eventRoutes from './modules/event/event.routes';
import teamsRoutes from './modules/teams/teams.routes';
import favoritesRoutes from './modules/favorites/favorites.routes';
import liveEditionRoutes from './modules/live_edition/live_edition.routes';
import { adminValidator } from './core/middlewares/admin_validator.middleware';
import { authorizationValidator } from './core/middlewares/auth_validator.middleware';
import { noStoreCacheControl, publicCacheControl } from './core/middlewares/cache_control.middleware';
import { responseCache } from './core/middlewares/response_cache.middleware';
import morgan from 'morgan';



/* Browsers and proxies can reuse public timing data for half a refresh period: fresh enough for a live ranking */
const TIMING_DATA_MAX_AGE_SECONDS = AppConfig.ranking_refresh_interval / 1000 / 2;

/* The API itself reuses a response for the clients asking for it at the same moment */
const TIMING_DATA_RESPONSE_CACHE_MS = 2000;

/* The list of the editions changes once a year, when the results of a new edition start being saved */
const EDITIONS_MAX_AGE_SECONDS = 60;

const app = express();



/* Cross Origin Resource Sharing (CORS) */
app.use(cors(AppConfig.corsOptions));

/* Security headers (Helmet) */
app.use(helmet(helmetOptions));

/* Trust proxy in production */
if (AppConfig.app_env.includes('prod')) {
    app.set('trust proxy', 1);
}

/* Response compression: the ranking is 8 times lighter once compressed */
app.use(compression());

/* Rate Limiter */
app.use(limiter);

/* Body parser */
app.use(express.json());

/* Health Check */
app.get('/', (_req, res) => { res.status(200).send('HEALTH CHECK') });

/* Favicon */
app.get("/favicon.ico", (_req, res) => {
    res.sendFile(path.join(process.cwd(), "public", "icons", "favicon.ico"));
});

/* Static public files */
app.use(express.static(path.join(process.cwd(), "public")));

/* Swagger setup for API documentation in development environment */
if (AppConfig.app_env.includes('dev')) {
    const swaggerUi = require('swagger-ui-express');
    const swaggerJsDoc = require('swagger-jsdoc');
    const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
    const swaggerOptions = {
        swaggerDefinition: {
            openapi: '3.0.0',
            info: {
                title: AppConfig.app_name,
                version: packageJson.version,
                description: `${AppConfig.app_name} documentation`,
            },
        },
        apis: [
            `${__dirname}/modules/**/*.ts`,
            `${__dirname}/modules/**/*.js`,
            `${__dirname}/swagger/**/*.ts`,
            `${__dirname}/swagger/**/*.js`,
        ],
    };

    const swaggerUiOptions = {
        explorer: false,
        swaggerOptions: {
            deepLinking: false,
        },
    };

    const swaggerDocs = swaggerJsDoc(swaggerOptions);
    app.use('/api-docs', morgan(AppConfig.log_format), swaggerUi.serve, swaggerUi.setup(swaggerDocs, swaggerUiOptions));
    app.get('/api-docs.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.send(swaggerDocs);
    });
}


/* Logger */
morgan.token("remote-user", (req: Request) => {
    const bodyUserEmail = (req as any)?.body?.user?.email;
    const reqUserEmail = (req as any)?.user?.email;
    return bodyUserEmail || reqUserEmail || "Unknown User";
});
app.use(morgan(AppConfig.log_format));


/* Public Routes */
app.use('/editions', publicCacheControl(EDITIONS_MAX_AGE_SECONDS), editionsRoutes);
app.use('/event', noStoreCacheControl, eventRoutes);
app.use('/teams', publicCacheControl(TIMING_DATA_MAX_AGE_SECONDS), responseCache(TIMING_DATA_RESPONSE_CACHE_MS), teamsRoutes);

/* Authenticated Routes */
app.use('/favorites', noStoreCacheControl, authorizationValidator, favoritesRoutes);

/* Administrators Routes */
app.use('/admin/live-edition', noStoreCacheControl, adminValidator, liveEditionRoutes);


/* Default Route Handler (404) */
app.use(defaultRouteHandler);

/* Error Handler */
app.use(errorHandler);



export default app;
