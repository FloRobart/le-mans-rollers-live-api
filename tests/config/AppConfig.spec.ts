import type AppConfig from '@/config/AppConfig';

import path from 'node:path';

/* Fake secret files, read in place: the tests write nothing on the disk */
const FIXTURES_DIRECTORY = path.join(__dirname, 'fixtures');

const EXPECTED_URI_START = 'postgresql://le_mans_rollers_live:';
const EXPECTED_URI_END = '@le-mans-rollers-live-database:5432/le_mans_rollers_live';

/**
 * Loads a fresh copy of AppConfig, because it reads the environment when it is imported.
 * @returns The configuration read from the current environment.
 */
function loadAppConfig(): typeof AppConfig {
    let appConfig!: typeof AppConfig;

    jest.isolateModules(() => {
        appConfig = require('@/config/AppConfig').default;
    });

    return appConfig;
}

describe('AppConfig', () => {
    const originalEnvironment = process.env;

    beforeEach(() => {
        process.env = { ...originalEnvironment };
        delete process.env.DB_PASSWORD;
        delete process.env.DB_PASSWORD_FILE;

        process.env.DB_SCHEME = 'postgresql';
        process.env.DB_USER = 'le_mans_rollers_live';
        process.env.DB_HOST = 'le-mans-rollers-live-database';
        process.env.DB_NAME = 'le_mans_rollers_live';

        /* Without this mock, dotenv would read the password from the .env file of the developer */
        jest.doMock('dotenv', () => ({ config: jest.fn() }));
    });

    afterEach(() => {
        process.env = originalEnvironment;
        jest.dontMock('dotenv');
    });

    describe('database password', () => {
        it('is read from the variable when no file is given', () => {
            process.env.DB_PASSWORD = 'from-variable';

            expect(loadAppConfig().db_uri).toBe(`${EXPECTED_URI_START}from-variable${EXPECTED_URI_END}`);
        });

        it('is read from the file rather than the variable, without its line break', () => {
            process.env.DB_PASSWORD = 'from-variable';
            process.env.DB_PASSWORD_FILE = path.join(FIXTURES_DIRECTORY, 'fake_db_password.txt');

            expect(loadAppConfig().db_uri).toBe(`${EXPECTED_URI_START}from-file${EXPECTED_URI_END}`);
        });

        it('stops the application when its file cannot be read', () => {
            process.env.DB_PASSWORD_FILE = path.join(FIXTURES_DIRECTORY, 'missing_db_password.txt');

            expect(() => loadAppConfig()).toThrow();
        });
    });
});
