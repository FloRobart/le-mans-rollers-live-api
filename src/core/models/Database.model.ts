import pg from 'pg';
import * as logger from "../utils/logger";
import { AppError } from './AppError.model';



/* Short enough for a restarted database to be used again almost at once */
const RECONNECTION_DELAY_MS = 5000;



/*=========================*/
/* Abstract Database Model */
/*=========================*/
/**
 * Database schema defining the IDatabase interface and Query type.
 */
export interface IDatabase {
    connect(): Promise<void>;
    close(): Promise<void>;
}

/**
 * Query type representing a database query with text and optional values.
 */
export type Query = {
    text: string;
    values: (string | number | boolean | null)[] | undefined;
};

/**
 * Abstract Database class implementing the IDatabase interface.
 * This class provides methods to connect to, close, and execute queries on the database.
 * @abstract
 * @implements {IDatabase}
 * @method connect - Connects to the database.
 * @method close - Closes the database connection.
 * @method static execute - Executes a query on the database.
 */
export abstract class ADatabase implements IDatabase {
    protected static client: pg.Client | null = null;

    abstract connect(): Promise<void>;
    abstract close(): Promise<void>;

    /**
     * Executes a query on the database
     * @async
     * @param query The query to execute
     * @returns Array of rows returned by the query or an empty array if no rows are returned or an error occurs
     * @throws AppError if the database is not connected or if the query fails
     */
    static async execute<T = any>(query: Query): Promise<T[]> {
        try {
            if (!this.client) throw new AppError('Database not connected', 503);
            const res = await this.client.query(query.text, query.values);
            if (res.rows === null) { throw new AppError('Database query failed'); }

            return res.rows || [];
        } catch (error) {
            if (error instanceof AppError) throw error;

            logger.error('DATABASE QUERY ERROR :', error);
            throw new AppError("Database unknown error");
        }
    }
}



/*================*/
/* Database Model */
/*================*/
/**
 * Database class to manage PostgreSQL connections and queries.
 *
 * The connection is opened again by itself when it is lost, or when the database was unavailable at first.
 * Meanwhile, the queries fail at once with a 503 error.
 * @extends ADatabase
 * @method connect - Connects to the database.
 * @method close - Closes the database connection.
 * @method static execute - Executes a query on the database.
 * @example
 * const db = new Database('postgresql://user:password@localhost:5432/mydb');
 * const rows = await Database.execute({ text: 'SELECT * FROM mytable', values: [] });
 */
export class Database extends ADatabase {
    private static reconnectionTimer: NodeJS.Timeout | null = null;

    constructor(private dburi: string | object) { super(); }

    /**
     * Connects the server to the database. After a failure, new attempts are made in the background.
     * @async
     * @param dburi The database URI
     * @example dburi = "postgresql://<user>:<password>@<host>:<port>/<db_name>"
     * @returns true if connected successfully, otherwise false
     */
    async connect(): Promise<void> {
        if (Database.client) return;

        try {
            await this.openConnection();
        } catch (error) {
            this.scheduleReconnection();
            throw new AppError('Database connection failed');
        }
    }

    /**
     * Closes the database connection
     * @async
     * @returns boolean true if the connection was closed successfully, otherwise false
     */
    async close(): Promise<void> {
        if (Database.reconnectionTimer) {
            clearTimeout(Database.reconnectionTimer);
            Database.reconnectionTimer = null;
        }

        const client = Database.client;
        if (!client) return;

        /* Forgotten first, so that this wanted disconnection is not taken for a lost connection */
        Database.client = null;

        try {
            await client.end();
        } catch (error) {
            throw new AppError('Database disconnection failed');
        }
    }

    /**
     * Opens a new connection. A client whose connection is lost cannot be used again: each attempt needs a new one.
     */
    private async openConnection(): Promise<void> {
        const client = new pg.Client(this.dburi);

        /* Without this listener, a lost connection would stop the whole application */
        client.on('error', (error: Error) => logger.error('DATABASE ERROR :', error.message));
        client.on('end', () => this.handleConnectionEnd(client));

        await client.connect();
        Database.client = client;
    }

    private handleConnectionEnd(client: pg.Client): void {
        logger.info('DATABASE CONNECTION CLOSED');

        const isConnectionLost = Database.client === client;
        if (isConnectionLost) {
            Database.client = null;
            this.scheduleReconnection();
        }
    }

    /**
     * Tries to connect again after a delay, as many times as needed.
     */
    private scheduleReconnection(): void {
        if (Database.reconnectionTimer) return;

        Database.reconnectionTimer = setTimeout(() => this.reconnect(), RECONNECTION_DELAY_MS);
    }

    private async reconnect(): Promise<void> {
        Database.reconnectionTimer = null;

        try {
            await this.connect();
            logger.success('Reconnected to database successfully');
        } catch {
            /* Not logged: the loss of the connection already was, and connect() scheduled the next attempt */
        }
    }
}