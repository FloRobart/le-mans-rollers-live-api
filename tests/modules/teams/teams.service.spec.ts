import { AppError } from '@/core/models/AppError.model';
import * as Service from '@/modules/teams/teams.service';

/* The service reads the small test files configured in tests/setup.ts */

describe('selectTeams', () => {
    it('returns every team in the order of the ranking when no criteria is given', async () => {
        const { data, pagination } = await Service.selectTeams(undefined, undefined, undefined);

        expect(data.map((team) => team.dossard)).toEqual(['1', '1096', '9036', '3018', '3001', '7020']);
        expect(pagination).toEqual({ page: 1, limit: 6, totalItems: 6, totalPages: 1, hasNextPage: false, hasPreviousPage: false });
    });

    it('completes each team with the statistics of its laps', async () => {
        const { data } = await Service.selectTeams({ dossard: '1' }, undefined, undefined);

        expect(data[0]).toMatchObject({
            lastPassageAt: new Date('2026-06-28T12:05:48.210+02:00'),
            lastLapTimeMs: 454_870,
            bestLapTimeMs: 342_470,
        });
    });

    it('filters on a text ignoring case and accents', async () => {
        const { data } = await Service.selectTeams({ race: '6h', category: '12H jeunes' }, undefined, undefined);

        expect(data.map((team) => team.dossard)).toEqual(['3018', '3001']);
    });

    it('filters on a minimum', async () => {
        const { data } = await Service.selectTeams({ minLapsCount: 45, minAverageSpeed: 31 }, undefined, undefined);

        expect(data.map((team) => team.dossard)).toEqual(['1']);
    });

    it('filters on the country code', async () => {
        expect((await Service.selectTeams({ nationality: 'hk' }, undefined, undefined)).data.map((team) => team.dossard)).toEqual(['3001']);
    });

    it('paginates the matching teams', async () => {
        const { data, pagination } = await Service.selectTeams(undefined, undefined, { page: 2, limit: 4 });

        expect(data.map((team) => team.dossard)).toEqual(['3001', '7020']);
        expect(pagination).toMatchObject({ totalItems: 6, totalPages: 2, hasNextPage: false, hasPreviousPage: true });
    });
});

describe('selectTeams search', () => {
    async function search(query: string): Promise<string[]> {
        const { data } = await Service.selectTeams(undefined, { search: query }, undefined);

        return data.map((team) => team.dossard);
    }

    it('finds a team from the beginning of its dossard', async () => {
        expect(await search('30')).toEqual(['3018', '3001']);
    });

    it('does not match categories with digits alone', async () => {
        /* "12h JEUNES" and "12h ENDURO" contain "12", but nobody wears a dossard starting with it */
        expect(await search('12')).toEqual([]);
    });

    it('finds a team from a part of its name, typos tolerated', async () => {
        expect(await search('corsica')).toEqual(['1096']);
        expect(await search('rolerblade')).toEqual(['1']);
    });

    it('finds teams from a part of their category', async () => {
        expect(await search('jeunes')).toEqual(['3018', '3001']);
    });

    it('finds teams from their country code', async () => {
        expect(await search('HK')).toEqual(['3001']);
    });

    it('ignores an empty search', async () => {
        expect(await search('   ')).toHaveLength(6);
    });
});

describe('selectTeamsCount', () => {
    it('counts the teams matching the criteria', async () => {
        expect(await Service.selectTeamsCount({ race: '14H' }, undefined)).toBe(3);
        expect(await Service.selectTeamsCount(undefined, { search: 'grol' })).toBe(1);
    });
});

describe('selectTeamsLaps', () => {
    it('returns the teams of the requested page with their laps', async () => {
        const { data, pagination } = await Service.selectTeamsLaps({ race: '14H' }, undefined, { page: 1, limit: 2 });

        expect(data.map((team) => team.laps.length)).toEqual([134, 10]);
        expect(pagination.totalItems).toBe(3);
    });
});

describe('selectTeamByDossard', () => {
    it('returns the team with its laps', async () => {
        const team = await Service.selectTeamByDossard('9036');

        expect(team.teamName).toBe('VYV LES ROULETTES');
        expect(team.laps).toHaveLength(1);
    });

    it('uses the last passage of the laps when they are ahead of the ranking', async () => {
        /* The ranking counts 45 laps while the laps list already contains the 46th one */
        const team = await Service.selectTeamByDossard('3018');

        expect(team.lapsCount).toBe(45);
        expect(team.lastPassageAt).toEqual(new Date('2026-06-28T12:07:16.800+02:00'));
    });

    it('fails with a 404 error when no team wears the dossard', async () => {
        await expect(Service.selectTeamByDossard('0000')).rejects.toEqual(new AppError('Team not found', 404));
    });
});

describe('selectTeamsOverview', () => {
    it('describes the races and the length of a lap', async () => {
        const overview = await Service.selectTeamsOverview();

        expect(overview.lapLengthKm).toBe(4.185);
        expect(overview.races.map((race) => ({ id: race.id, teamsCount: race.teamsCount }))).toEqual([
            { id: '14H', teamsCount: 3 },
            { id: '6H', teamsCount: 3 },
        ]);
    });
});
