import * as Service from '@/modules/event/event.service';

/* The service reads the small test files configured in tests/setup.ts */

/* Year of RACE_TIME_ORIGIN in tests/setup.ts: the live edition */
const LIVE_YEAR = 2026;

describe('selectEvent', () => {
    it('describes the event and its races', async () => {
        const event = await Service.selectEvent(LIVE_YEAR);

        expect(event).toMatchObject({
            id: 'test-event',
            year: LIVE_YEAR,
            name: 'Test event',
            isLive: true,
            refreshIntervalSeconds: 10,
            lapLengthKm: 4.185,
        });

        /* The duration of a race is read from its label: "14H" lasts 14 hours */
        expect(event.races).toEqual([
            { id: '14H', startAt: new Date('2026-06-27T22:00:03.220+02:00'), durationMs: 50_400_000, teamsCount: 3 },
            { id: '6H', startAt: new Date('2026-06-28T06:00:03.005+02:00'), durationMs: 21_600_000, teamsCount: 3 },
        ]);
    });

    it('provides the time of the server to let clients correct their clock', async () => {
        const before = Date.now();
        const event = await Service.selectEvent(LIVE_YEAR);

        expect(event.serverTime.getTime()).toBeGreaterThanOrEqual(before);
        expect(event.serverTime.getTime()).toBeLessThanOrEqual(Date.now());
    });
});
