import { TeamsMockRepository } from '@/modules/teams/repositories/teams.mock.repository';

const TEST_FILES = {
    rankingFile: 'datas/teams.mock.test.json',
    lapsFile: 'datas/teams_laps.mock.test.json',
};

/* 00:00:00 on the clock of the timing system, in Paris summer time */
const TIME_ORIGIN = new Date('2026-06-27T00:00:00+02:00');

describe('TeamsMockRepository', () => {
    const repository = new TeamsMockRepository(TEST_FILES, TIME_ORIGIN);

    it('reads every team of every race', async () => {
        const snapshot = await repository.selectSnapshot();

        expect(snapshot.teams.map((team) => `${team.race}/${team.dossard}`)).toEqual([
            '14H/1', '14H/1096', '14H/9036', '6H/3018', '6H/3001', '6H/7020',
        ]);
    });

    it('returns the same snapshot as long as the data does not change', async () => {
        expect(await repository.selectSnapshot()).toBe(await repository.selectSnapshot());
    });

    it('deduces the start of each race from the total race time of its teams', async () => {
        const { races } = await repository.selectSnapshot();

        /* 36:05:48.21 - 14:05:45 = 22:00:03.21, 22:00:03.23 and 22:00:03.22 for the three teams: median 22:00:03.22 */
        expect(races).toEqual([
            { id: '14H', startAt: new Date('2026-06-27T22:00:03.220+02:00') },
            /* Only two teams have up to date laps: 30:00:02.90 and 30:00:03.11, median 30:00:03.005 */
            { id: '6H', startAt: new Date('2026-06-28T06:00:03.005+02:00') },
        ]);
    });

    it('converts the passage clocks into real dates, past midnight included', async () => {
        const { lapsByPidTeam } = await repository.selectSnapshot();
        const laps = lapsByPidTeam.get('1') ?? [];

        expect(laps).toHaveLength(134);
        expect(laps[1]).toEqual({ lapNumber: 2, passageAt: new Date('2026-06-27T22:12:58.680+02:00'), lapTimeMs: 385_800 });
        expect(laps[133].passageAt).toEqual(new Date('2026-06-28T12:05:48.210+02:00'));
    });

    it('recomputes the first lap time, reported by RaceResult as the passage clock', async () => {
        const { lapsByPidTeam } = await repository.selectSnapshot();

        /* 22:06:32.88 - 22:00:03.22 */
        expect(lapsByPidTeam.get('1')?.[0].lapTimeMs).toBe(389_660);
    });

    it('leaves the first lap time unknown when the lap was completed before the start of the race', async () => {
        const { lapsByPidTeam } = await repository.selectSnapshot();

        expect(lapsByPidTeam.get('303')?.[0]).toEqual({
            lapNumber: 1,
            passageAt: new Date('2026-06-27T22:08:45.370+02:00'),
            lapTimeMs: null,
        });
    });

    it('fails with a 503 error when a file is missing', async () => {
        const brokenRepository = new TeamsMockRepository({ ...TEST_FILES, rankingFile: 'datas/missing.json' }, TIME_ORIGIN);

        await expect(brokenRepository.selectSnapshot()).rejects.toMatchObject({ httpStatus: 503 });
    });
});
