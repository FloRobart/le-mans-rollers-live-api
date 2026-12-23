import { parseLapsList, TeamsRaceresultRepository } from '@/modules/teams/repositories/teams.raceresult.repository';

const TIME_ORIGIN = new Date('2026-06-27T00:00:00Z');
const FLAG = '[img:https://chronoconsult.fr/resultat/flags/fr_black.png]';

/**
 * RaceResult repository whose lists are provided by the test instead of the network.
 */
class InMemoryRaceresultRepository extends TeamsRaceresultRepository {
    constructor(
        private readonly rankingList: unknown,
        private readonly lapsList: unknown | Error,
        raceStartClocks: Map<string, number> = new Map(),
    ) {
        super({ timeOrigin: TIME_ORIGIN, raceStartClocks, rankingTimeToLiveMs: 10_000, lapsTimeToLiveMs: 30_000 });
    }

    protected async fetchRankingList(): Promise<unknown> {
        return this.rankingList;
    }

    protected async loadLapClocks(): ReturnType<TeamsRaceresultRepository['loadLapClocks']> {
        if (this.lapsList instanceof Error) {
            throw this.lapsList;
        }

        return parseLapsList(this.lapsList);
    }
}

function buildRankingRow(dossard: string, lapsCount: string, totalTime: string): string[] {
    return [dossard, dossard, '1.', `TEAM ${dossard}`, FLAG, lapsCount, '8.370', '30.00', totalTime, '24h SOLO Homme (1.)'];
}

describe('TeamsRaceresultRepository', () => {
    /* The race starts at 10:00:00: team 1 is up to date, the ranking of team 2 is one lap ahead of its laps */
    const rankingList = {
        data: {
            '#1_24H': [
                buildRankingRow('1', '2', '00:20:00'),
                buildRankingRow('2', '3', '00:31:00'),
            ],
        },
    };

    const lapsList = {
        data: {
            '#1_1///TEAM 1///2 Tours': [
                ['1', '1', '1', '10:10:00.00', '10:10:00.00'],
                ['1', '1', '2', '10:20:00.00', '10:00.00'],
            ],
            '#2_2///TEAM 2///2 Tours': [
                ['2', '2', '1', '10:09:00.00', '10:09:00.00'],
                ['2', '2', '2', '10:19:30.50', '10:30.50'],
            ],
        },
    };

    it('adds the lap already counted by the ranking but still missing from the laps list', async () => {
        const repository = new InMemoryRaceresultRepository(rankingList, lapsList);
        const { lapsByPidTeam } = await repository.selectSnapshot();

        /* Start 10:00:00 + total time 00:31:00, 11:29.5 after the previous passage */
        expect(lapsByPidTeam.get('2')?.[2]).toEqual({
            lapNumber: 3,
            passageAt: new Date('2026-06-27T10:31:00.000Z'),
            lapTimeMs: 689_500,
        });
    });

    it('does not add any lap to a team whose laps are up to date', async () => {
        const repository = new InMemoryRaceresultRepository(rankingList, lapsList);
        const { lapsByPidTeam } = await repository.selectSnapshot();

        expect(lapsByPidTeam.get('1')).toHaveLength(2);
    });

    it('ignores the rows with an unexpected format and keeps the others', async () => {
        const rankingWithBrokenRow = { data: { '#1_24H': [['broken'], ...rankingList.data['#1_24H']] } };
        const repository = new InMemoryRaceresultRepository(rankingWithBrokenRow, lapsList);

        expect((await repository.selectSnapshot()).teams.map((team) => team.dossard)).toEqual(['1', '2']);
    });

    it('still provides the ranking when the laps list is unavailable', async () => {
        const repository = new InMemoryRaceresultRepository(rankingList, new Error('laps down'));
        const snapshot = await repository.selectSnapshot();

        expect(snapshot.teams).toHaveLength(2);
        expect(snapshot.races).toEqual([{ id: '24H', startAt: null }]);
        expect(snapshot.lapsByPidTeam.get('1')).toEqual([]);
        expect(snapshot.areLapsAvailable).toBe(false);
    });

    it('tells that the laps are available when the laps list is empty', async () => {
        const repository = new InMemoryRaceresultRepository(rankingList, { data: [] });

        expect((await repository.selectSnapshot()).areLapsAvailable).toBe(true);
    });

    it('uses the configured start of a race when the laps list is unavailable', async () => {
        const tenOClockMs = 10 * 3_600_000;
        const repository = new InMemoryRaceresultRepository(rankingList, new Error('laps down'), new Map([['24H', tenOClockMs]]));
        const { races, lapsByPidTeam } = await repository.selectSnapshot();

        expect(races).toEqual([{ id: '24H', startAt: new Date('2026-06-27T10:00:00.000Z') }]);

        /* Two laps of this team are missing: only a single missing lap can be deduced from the ranking */
        expect(lapsByPidTeam.get('1')).toEqual([]);
    });

    it('prefers the start deduced from the laps over the configured one', async () => {
        const repository = new InMemoryRaceresultRepository(rankingList, lapsList, new Map([['24H', 0]]));

        expect((await repository.selectSnapshot()).races).toEqual([{ id: '24H', startAt: new Date('2026-06-27T10:00:00.000Z') }]);
    });

    it('fails with a 503 error when the ranking list has an unexpected structure', async () => {
        const repository = new InMemoryRaceresultRepository({ error: 'invalid key' }, lapsList);

        await expect(repository.selectSnapshot()).rejects.toMatchObject({ httpStatus: 503 });
    });
});
