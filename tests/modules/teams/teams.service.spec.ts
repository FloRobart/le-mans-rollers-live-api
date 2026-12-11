import type { teamsSnapshot } from '@/modules/teams/teams.types';

import { AppError } from '@/core/models/AppError.model';
import { TeamsDatabaseRepository } from '@/modules/teams/repositories/teams.database.repository';
import { TeamsRaceresultRepository } from '@/modules/teams/repositories/teams.raceresult.repository';
import * as EditionsService from '@/modules/editions/editions.service';
import * as Service from '@/modules/teams/teams.service';

/* The service reads the small test files configured in tests/setup.ts */

/* Year of RACE_TIME_ORIGIN in tests/setup.ts: the live edition */
const LIVE_YEAR = 2026;

const PAST_YEAR = 2025;

/**
 * Builds results holding a single team, as saved in the database.
 * @param fetchedAt When the results were read from the timing system.
 */
function buildSavedSnapshot(fetchedAt: Date): teamsSnapshot {
    return {
        fetchedAt,
        races: [{ id: '24H', startAt: new Date('2025-06-28T16:00:00Z') }],
        teams: [{
            dossard: '42',
            pidTeam: '4242',
            race: '24H',
            generalRank: 1,
            teamName: 'PAST TEAM',
            nationalityCode: 'FR',
            category: '24H ENDURO',
            categoryRank: 1,
            lapsCount: 2,
            distanceKm: 8.37,
            averageSpeedKmh: 30,
            totalTimeMs: 600_000,
        }],
        lapsByPidTeam: new Map([['4242', [
            { lapNumber: 1, passageAt: new Date('2025-06-28T16:05:00Z'), lapTimeMs: 300_000 },
            { lapNumber: 2, passageAt: new Date('2025-06-28T16:10:00Z'), lapTimeMs: 300_000 },
        ]]]),
    };
}

/**
 * Makes the database hold the results of an edition.
 */
function mockSavedResults(year: number, resultsFetchedAt: Date): jest.SpyInstance {
    jest.spyOn(EditionsService, 'selectStoredEditionWithResults').mockResolvedValue({
        year,
        eventId: `event-${year}`,
        name: `Edition ${year}`,
        resultsFetchedAt,
    });

    return jest.spyOn(TeamsDatabaseRepository.prototype, 'selectSnapshot').mockResolvedValue(buildSavedSnapshot(resultsFetchedAt));
}

describe('selectTeams', () => {
    it('returns every team in the order of the ranking when no criteria is given', async () => {
        const { data, pagination } = await Service.selectTeams(LIVE_YEAR, undefined, undefined, undefined);

        expect(data.map((team) => team.dossard)).toEqual(['1', '1096', '9036', '3018', '3001', '7020']);
        expect(pagination).toEqual({ page: 1, limit: 6, totalItems: 6, totalPages: 1, hasNextPage: false, hasPreviousPage: false });
    });

    it('completes each team with the statistics of its laps', async () => {
        const { data } = await Service.selectTeams(LIVE_YEAR, { dossard: '1' }, undefined, undefined);

        expect(data[0]).toMatchObject({
            lastPassageAt: new Date('2026-06-28T12:05:48.210+02:00'),
            lastLapTimeMs: 454_870,
            bestLapTimeMs: 342_470,
        });
    });

    it('filters on a text ignoring case and accents', async () => {
        const { data } = await Service.selectTeams(LIVE_YEAR, { race: '6h', category: '12H jeunes' }, undefined, undefined);

        expect(data.map((team) => team.dossard)).toEqual(['3018', '3001']);
    });

    it('filters on a minimum', async () => {
        const { data } = await Service.selectTeams(LIVE_YEAR, { minLapsCount: 45, minAverageSpeed: 31 }, undefined, undefined);

        expect(data.map((team) => team.dossard)).toEqual(['1']);
    });

    it('filters on the country code', async () => {
        expect((await Service.selectTeams(LIVE_YEAR, { nationality: 'hk' }, undefined, undefined)).data.map((team) => team.dossard)).toEqual(['3001']);
    });

    it('paginates the matching teams', async () => {
        const { data, pagination } = await Service.selectTeams(LIVE_YEAR, undefined, undefined, { page: 2, limit: 4 });

        expect(data.map((team) => team.dossard)).toEqual(['3001', '7020']);
        expect(pagination).toMatchObject({ totalItems: 6, totalPages: 2, hasNextPage: false, hasPreviousPage: true });
    });
});

describe('selectTeams search', () => {
    async function search(query: string): Promise<string[]> {
        const { data } = await Service.selectTeams(LIVE_YEAR, undefined, { search: query }, undefined);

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
        expect(await Service.selectTeamsCount(LIVE_YEAR, { race: '14H' }, undefined)).toBe(3);
        expect(await Service.selectTeamsCount(LIVE_YEAR, undefined, { search: 'grol' })).toBe(1);
    });
});

describe('selectTeamsLaps', () => {
    it('returns the teams of the requested page with their laps', async () => {
        const { data, pagination } = await Service.selectTeamsLaps(LIVE_YEAR, { race: '14H' }, undefined, { page: 1, limit: 2 });

        expect(data.map((team) => team.laps.length)).toEqual([134, 10]);
        expect(pagination.totalItems).toBe(3);
    });
});

describe('selectTeamByDossard', () => {
    it('returns the team with its laps', async () => {
        const team = await Service.selectTeamByDossard(LIVE_YEAR, '9036');

        expect(team.teamName).toBe('VYV LES ROULETTES');
        expect(team.laps).toHaveLength(1);
    });

    it('uses the last passage of the laps when they are ahead of the ranking', async () => {
        /* The ranking counts 45 laps while the laps list already contains the 46th one */
        const team = await Service.selectTeamByDossard(LIVE_YEAR, '3018');

        expect(team.lapsCount).toBe(45);
        expect(team.lastPassageAt).toEqual(new Date('2026-06-28T12:07:16.800+02:00'));
    });

    it('fails with a 404 error when no team wears the dossard', async () => {
        await expect(Service.selectTeamByDossard(LIVE_YEAR, '0000')).rejects.toEqual(new AppError('Team not found', 404));
    });
});

describe('selectTeamsOverview', () => {
    it('describes the races and the length of a lap', async () => {
        const overview = await Service.selectTeamsOverview(LIVE_YEAR);

        expect(overview.lapLengthKm).toBe(4.185);
        expect(overview.races.map((race) => ({ id: race.id, teamsCount: race.teamsCount }))).toEqual([
            { id: '14H', teamsCount: 3 },
            { id: '6H', teamsCount: 3 },
        ]);
    });
});

describe('past editions', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('reads the results of a past edition from the database', async () => {
        const resultsFetchedAt = new Date('2025-06-29T16:00:00Z');
        const selectSavedSnapshot = mockSavedResults(PAST_YEAR, resultsFetchedAt);
        const selectLiveSnapshot = jest.spyOn(TeamsRaceresultRepository.prototype, 'selectSnapshot');

        const { data } = await Service.selectTeams(PAST_YEAR, undefined, undefined, undefined);

        expect(data.map((team) => team.dossard)).toEqual(['42']);
        expect(data[0]).toMatchObject({ lastPassageAt: new Date('2025-06-28T16:10:00Z'), bestLapTimeMs: 300_000 });
        expect(selectSavedSnapshot).toHaveBeenCalledWith(PAST_YEAR, resultsFetchedAt);
        expect(selectLiveSnapshot).not.toHaveBeenCalled();
    });

    it('fails with a 404 error when no result of the edition is saved', async () => {
        jest.spyOn(EditionsService, 'selectStoredEditionWithResults').mockRejectedValue(new AppError('Edition not found', 404));

        await expect(Service.selectTeamByDossard(PAST_YEAR, '42')).rejects.toEqual(new AppError('Edition not found', 404));
    });
});

describe('live edition', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('falls back on the saved results when the timing system does not respond', async () => {
        const resultsFetchedAt = new Date('2026-06-28T10:00:00Z');
        jest.spyOn(TeamsRaceresultRepository.prototype, 'selectSnapshot').mockRejectedValue(new AppError('Timing data is temporarily unavailable', 503));
        mockSavedResults(LIVE_YEAR, resultsFetchedAt);

        const overview = await Service.selectTeamsOverview(LIVE_YEAR);

        expect(overview.fetchedAt).toEqual(resultsFetchedAt);
        expect(overview.races.map((race) => race.id)).toEqual(['24H']);
    });

    it('keeps the error of the timing system when no result is saved', async () => {
        const liveError = new AppError('Timing data is temporarily unavailable', 503);
        jest.spyOn(TeamsRaceresultRepository.prototype, 'selectSnapshot').mockRejectedValue(liveError);
        jest.spyOn(EditionsService, 'selectStoredEditionWithResults').mockRejectedValue(new AppError('Edition not found', 404));

        await expect(Service.selectTeams(LIVE_YEAR, undefined, undefined, undefined)).rejects.toBe(liveError);
    });
});

describe('saveLiveResults', () => {
    let insertLiveEdition: jest.SpyInstance;
    let upsertSnapshot: jest.SpyInstance;
    let updateResultsFetchedAt: jest.SpyInstance;

    beforeEach(() => {
        insertLiveEdition = jest.spyOn(EditionsService, 'insertLiveEdition').mockResolvedValue(undefined);
        upsertSnapshot = jest.spyOn(TeamsDatabaseRepository.prototype, 'upsertSnapshot').mockResolvedValue(undefined);
        updateResultsFetchedAt = jest.spyOn(EditionsService, 'updateLiveEditionResultsFetchedAt').mockResolvedValue(undefined);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    /**
     * Makes the timing system provide results never saved by the previous tests.
     */
    function mockNewLiveResults(): teamsSnapshot {
        const liveSnapshot = buildSavedSnapshot(new Date('2026-06-28T10:00:00Z'));
        jest.spyOn(TeamsRaceresultRepository.prototype, 'selectSnapshot').mockResolvedValue(liveSnapshot);

        return liveSnapshot;
    }

    it('saves the edition, then its results, then the date of the results', async () => {
        const liveSnapshot = mockNewLiveResults();

        await Service.saveLiveResults();

        expect(upsertSnapshot).toHaveBeenCalledWith(LIVE_YEAR, liveSnapshot);
        expect(updateResultsFetchedAt).toHaveBeenCalledWith(liveSnapshot.fetchedAt);
        expect(insertLiveEdition.mock.invocationCallOrder[0]).toBeLessThan(upsertSnapshot.mock.invocationCallOrder[0]);
        expect(upsertSnapshot.mock.invocationCallOrder[0]).toBeLessThan(updateResultsFetchedAt.mock.invocationCallOrder[0]);
    });

    it('writes nothing while the results did not change', async () => {
        mockNewLiveResults();

        await Service.saveLiveResults();
        await Service.saveLiveResults();

        expect(upsertSnapshot).toHaveBeenCalledTimes(1);
    });

    it('saves the results again after a failed save', async () => {
        mockNewLiveResults();
        upsertSnapshot.mockRejectedValueOnce(new AppError('Database unknown error'));

        await expect(Service.saveLiveResults()).rejects.toEqual(new AppError('Database unknown error'));
        await Service.saveLiveResults();

        expect(upsertSnapshot).toHaveBeenCalledTimes(2);
        expect(updateResultsFetchedAt).toHaveBeenCalledTimes(1);
    });
});
