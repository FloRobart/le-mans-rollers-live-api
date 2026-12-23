import { liveEditionSettingsExternalSchema } from '@/modules/live_edition/live_edition.schema';

const VALID_SETTINGS = {
    eventId: '24h-rollers-2027',
    eventName: '24 Heures Rollers',
    raceDate: '2027-06-26',
    rankingUrl: 'https://my4.raceresult.com/500000/results/list?key=abc&listname=01%7CClassement',
    lapsUrl: '',
};

describe('live edition settings', () => {
    it('accepts settings without laps list', () => {
        expect(liveEditionSettingsExternalSchema.safeParse(VALID_SETTINGS).success).toBe(true);
    });

    it.each([
        ['another server', { rankingUrl: 'https://example.com/list' }],
        ['a server imitating RaceResult', { rankingUrl: 'https://raceresult.com.example.com/list' }],
        ['a server of the private network', { lapsUrl: 'http://127.0.0.1:26001/' }],
        ['an unencrypted address', { rankingUrl: 'http://my4.raceresult.com/list' }],
        ['a missing ranking list', { rankingUrl: '' }],
        ['a day that does not exist', { raceDate: '2027-02-30' }],
        ['an identifier with spaces', { eventId: '24h rollers' }],
    ])('refuses %s', (_case, change) => {
        expect(liveEditionSettingsExternalSchema.safeParse({ ...VALID_SETTINGS, ...change }).success).toBe(false);
    });
});
