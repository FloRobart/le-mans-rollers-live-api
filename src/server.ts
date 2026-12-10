import http from 'http';
import app from './app';
import { Database } from './core/models/Database.model';
import AppConfig from './config/AppConfig';
import * as logger from './core/utils/logger';
import { createFavoritesTable } from './modules/favorites/favorites.repository';



const DATABASE_CONNECTION_TIMEOUT_MS = 5000;



/**
 * Connects the server to the database used to store the favorites of the users.
 *
 * The timing data does not need the database: when it is unavailable the server still starts,
 * only the favorites are disabled.
 */
async function connectDatabase(): Promise<void> {
    if (!AppConfig.is_database_configured) {
        logger.warning("Database not configured : favorites are disabled");
        return;
    }

    try {
        /* An unreachable database must not delay the start of the server for minutes */
        const database = new Database({ connectionString: AppConfig.db_uri, connectionTimeoutMillis: DATABASE_CONNECTION_TIMEOUT_MS });
        await database.connect();
        await createFavoritesTable();
        logger.success("Connected to database successfully");
    } catch (error) {
        logger.error("Database unavailable : favorites are disabled");
        logger.error(error);
    }
}



(async () => {
    /*========================*/
    /* Connection to Database */
    /*========================*/
    await connectDatabase();


    /*==================*/
    /* Écoute du server */
    /*==================*/
    const server = http.createServer(app);

    server.listen(AppConfig.app_port, AppConfig.host_name, () => {
        logger.success("Server running at PORT :", AppConfig.app_port, "!");
        logger.success("Server running at URL :", AppConfig.base_url, "!");
        logger.success("Server documentation running at URL :", AppConfig.base_url + "/api-docs", "!");
        logger.success("Timing data provider :", AppConfig.data_provider, "!");
    });

    server.on("error", (error: Error) => {
        logger.error("FAILED STARTING SERVER\n");
        logger.error(error);
        process.exit(1);
    });
})();
