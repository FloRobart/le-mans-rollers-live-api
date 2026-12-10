import AppConfig from '@/config/AppConfig';
import * as logger from '@/core/utils/logger';

describe('logger', () => {
    beforeEach(() => {
        /* The tests run in silent mode: the logs are allowed here, then captured instead of displayed */
        jest.replaceProperty(AppConfig, 'app_env', 'dev');
        jest.useFakeTimers();
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('dates each line with the moment it is logged', () => {
        const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);

        jest.setSystemTime(new Date('2026-06-27T20:00:00Z'));
        logger.error('first failure');
        jest.setSystemTime(new Date('2026-06-27T21:30:00Z'));
        logger.error('second failure');

        expect(consoleError).toHaveBeenNthCalledWith(1, expect.stringContaining('2026-06-27T20:00:00.000Z'), 'first failure');
        expect(consoleError).toHaveBeenNthCalledWith(2, expect.stringContaining('2026-06-27T21:30:00.000Z'), 'second failure');
    });
});
