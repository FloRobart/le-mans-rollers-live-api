import { TeamsReplayRepository } from '@/modules/teams/repositories/teams.replay.repository';

const TEST_FILES = {
    rankingFile: 'datas/teams.mock.test.json',
    lapsFile: 'datas/teams_laps.mock.test.json',
};

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const SERVER_START = new Date('2027-07-03T16:00:00Z');

describe('TeamsReplayRepository', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.setSystemTime(SERVER_START);
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('starts the first race when the server starts', async () => {
        const repository = new TeamsReplayRepository(0, TEST_FILES);
        const { races, teams } = await repository.selectSnapshot();

        expect(races[0]).toEqual({ id: '14H', startAt: SERVER_START });
        expect(teams.every((team) => team.lapsCount === 0 && team.generalRank === null)).toBe(true);
    });

    it('shows only the laps completed at the current point of the race', async () => {
        const repository = new TeamsReplayRepository(0, TEST_FILES);

        /* The leader completes its first lap 6:29.66 after the start and its second one 6:25.80 later */
        jest.setSystemTime(SERVER_START.getTime() + 7 * MINUTE_MS);
        const snapshot = await repository.selectSnapshot();
        const leader = snapshot.teams.find((team) => team.dossard === '1');

        expect(leader).toMatchObject({ lapsCount: 1, generalRank: 1, categoryRank: 1, distanceKm: 4.185, totalTimeMs: 389_000 });
        expect(snapshot.lapsByPidTeam.get('1')).toEqual([
            { lapNumber: 1, passageAt: new Date(SERVER_START.getTime() + 389_660), lapTimeMs: 389_660 },
        ]);
    });

    it('recomputes the ranking as the race goes on', async () => {
        const repository = new TeamsReplayRepository(0, TEST_FILES);

        jest.setSystemTime(SERVER_START.getTime() + 2 * HOUR_MS);
        const { teams } = await repository.selectSnapshot();
        const firstRaceRanking = teams.filter((team) => team.race === '14H').map((team) => `${team.generalRank}:${team.dossard}`);

        /* After 2 hours the two solo skaters completed a single lap each, dossard 1096 before dossard 9036 */
        expect(firstRaceRanking[0]).toBe('1:1');
        expect(firstRaceRanking.slice(1)).toEqual(['2:1096', '3:9036']);
    });

    it('can begin after a part of the race has already elapsed', async () => {
        const repository = new TeamsReplayRepository(2 * HOUR_MS, TEST_FILES);
        const { races, teams } = await repository.selectSnapshot();

        expect(races[0].startAt).toEqual(new Date(SERVER_START.getTime() - 2 * HOUR_MS));
        expect(teams.find((team) => team.dossard === '1')?.lapsCount).toBeGreaterThan(15);
    });

    it('builds a single frame per second', async () => {
        const repository = new TeamsReplayRepository(0, TEST_FILES);
        const firstFrame = await repository.selectSnapshot();

        jest.setSystemTime(SERVER_START.getTime() + 500);
        expect(await repository.selectSnapshot()).toBe(firstFrame);

        jest.setSystemTime(SERVER_START.getTime() + 1_500);
        expect(await repository.selectSnapshot()).not.toBe(firstFrame);
    });
});
