/* Environment of the tests, set before the configuration of the application is loaded */

/* No log during the tests */
process.env.APP_ENV = 'silent';

/* Timing data read from small files, so that expected values can be checked by hand */
process.env.DATA_PROVIDER = 'mock';
process.env.MOCK_RANKING_FILE = 'datas/teams.mock.test.json';
process.env.MOCK_LAPS_FILE = 'datas/teams_laps.mock.test.json';
process.env.RACE_TIME_ORIGIN = '2026-06-27T00:00:00+02:00';

/* No database, whatever the .env file of the developer: the tests needing it replace it with mocks */
process.env.DB_HOST = '';

process.env.EVENT_ID = 'test-event';
process.env.EVENT_NAME = 'Test event';
process.env.RANKING_REFRESH_INTERVAL = '10s';
