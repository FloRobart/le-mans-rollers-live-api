import axios, { AxiosError } from 'axios';
import { selectRaceresultLists } from '@/modules/live_edition/live_edition.raceresult.repository';

/* Extracts of the public pages of the 2026 event */
const EVENT_PAGE = '<html><script type="application/ld+json">{"@type":"Event","startDate":"2026-07-11","endDate":"2026-07-12"}</script></html>';
const CONFIG = {
    key: 'abc123',
    server: 'my4.raceresult.com',
    eventname: '24H Rollers du Mans',
    TabConfig: {
        StandardDetails: 'details1',
        Lists: [{ Name: '03-Qualifs|Classement Qualifs' }, { Name: '01 - chrono 24H|Classement Général' }],
    },
};
const RANKING_COLUMNS = ['BIB', 'ID', 'rank', 'AfficherNom', 'CustomFlag', 'TIME19', 'DistanceTotale', 'speed', 'time', 'category'];

/**
 * Replaces RaceResult: each address containing one of the keys receives its response, the others do not exist.
 */
function mockRaceresult(responses: Record<string, unknown>): void {
    jest.spyOn(axios, 'get').mockImplementation(async (url) => {
        const key = Object.keys(responses).find((candidate) => url.includes(candidate) || url.endsWith(candidate));
        if (!key) {
            throw new AxiosError('not found', undefined, undefined, undefined, { status: 404 } as AxiosError['response']);
        }

        return { data: responses[key] };
    });
}

describe('selectRaceresultLists', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('finds the day and the addresses from the number of the event', async () => {
        mockRaceresult({ '/results/config': CONFIG, 'my.raceresult.com/409130/': EVENT_PAGE });

        expect(await selectRaceresultLists('409130')).toEqual({
            eventName: '24H Rollers du Mans',
            raceDate: '2026-07-11',
            rankingUrl: 'https://my4.raceresult.com/409130/results/list?key=abc123&listname=01%20-%20chrono%2024H%7CClassement%20G%C3%A9n%C3%A9ral',
            lapsUrl: 'https://my4.raceresult.com/409130/details1/view',
        });
    });

    it('recognizes the ranking from its columns when its name changed', async () => {
        mockRaceresult({
            '/results/config': { ...CONFIG, TabConfig: { ...CONFIG.TabConfig, Lists: [{ Name: 'Inscrits' }, { Name: 'Scratch' }] } },
            'listname=Inscrits': { DataFields: ['BIB', 'ID', 'AfficherNom'] },
            'listname=Scratch': { DataFields: RANKING_COLUMNS },
        });

        const lists = await selectRaceresultLists('409130');

        expect(lists.rankingUrl).toMatch(/listname=Scratch$/);
        expect(lists.raceDate).toBeNull();
    });

    it('fails with a 404 error while the event has no ranking', async () => {
        mockRaceresult({ '/results/config': { ...CONFIG, TabConfig: { Lists: null } } });

        await expect(selectRaceresultLists('409130')).rejects.toMatchObject({ httpStatus: 404 });
    });

    it('fails with a 404 error for an unknown event', async () => {
        mockRaceresult({});

        await expect(selectRaceresultLists('1')).rejects.toMatchObject({ httpStatus: 404 });
    });
});
