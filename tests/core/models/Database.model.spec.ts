import { EventEmitter } from 'node:events';
import { Database } from '@/core/models/Database.model';

const RECONNECTION_DELAY_MS = 5000;

const QUERY = { text: 'SELECT 1', values: [] };

/**
 * PostgreSQL client without network: the test decides whether its connection succeeds and when it is lost.
 */
class FakeClient extends EventEmitter {
    static instances: FakeClient[] = [];
    static isDatabaseAvailable = true;

    query = jest.fn().mockResolvedValue({ rows: [{ value: 1 }] });

    constructor() {
        super();
        FakeClient.instances.push(this);
    }

    async connect(): Promise<void> {
        if (!FakeClient.isDatabaseAvailable) {
            throw new Error('ECONNREFUSED');
        }
    }

    async end(): Promise<void> {
        this.emit('end');
    }

    /** Same events as "pg" when the server closes the connection. */
    loseConnection(): void {
        this.emit('error', new Error('Connection terminated unexpectedly'));
        this.emit('end');
    }
}

jest.mock('pg', () => ({
    __esModule: true,
    default: { get Client() { return FakeClient; } },
}));

describe('Database', () => {
    const database = new Database('postgresql://test');

    beforeEach(() => {
        jest.useFakeTimers();
        FakeClient.instances = [];
        FakeClient.isDatabaseAvailable = true;
    });

    afterEach(async () => {
        await database.close();
        jest.useRealTimers();
    });

    it('connects again after a lost connection', async () => {
        await database.connect();
        FakeClient.instances[0].loseConnection();

        await expect(Database.execute(QUERY)).rejects.toMatchObject({ httpStatus: 503 });

        await jest.advanceTimersByTimeAsync(RECONNECTION_DELAY_MS);

        expect(FakeClient.instances).toHaveLength(2);
        await expect(Database.execute(QUERY)).resolves.toEqual([{ value: 1 }]);
    });

    it('keeps trying while the database is unavailable at the start', async () => {
        FakeClient.isDatabaseAvailable = false;
        await expect(database.connect()).rejects.toThrow('Database connection failed');

        await jest.advanceTimersByTimeAsync(RECONNECTION_DELAY_MS * 3);
        expect(FakeClient.instances).toHaveLength(4);

        FakeClient.isDatabaseAvailable = true;
        await jest.advanceTimersByTimeAsync(RECONNECTION_DELAY_MS);

        await expect(Database.execute(QUERY)).resolves.toEqual([{ value: 1 }]);
    });

    it('does not connect again after a wanted disconnection', async () => {
        await database.connect();
        await database.close();

        await jest.advanceTimersByTimeAsync(RECONNECTION_DELAY_MS * 2);

        expect(FakeClient.instances).toHaveLength(1);
    });

    it('stops trying once it is closed', async () => {
        FakeClient.isDatabaseAvailable = false;
        await expect(database.connect()).rejects.toThrow('Database connection failed');
        await database.close();

        await jest.advanceTimersByTimeAsync(RECONNECTION_DELAY_MS * 2);

        expect(FakeClient.instances).toHaveLength(1);
    });
});
