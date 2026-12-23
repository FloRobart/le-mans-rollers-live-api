import type { teamRanking, teamsSnapshot } from '@/modules/teams/teams.types';

import { Database } from '@/core/models/Database.model';
import { TeamsDatabaseRepository } from '@/modules/teams/repositories/teams.database.repository';

const EDITION_YEAR = 2026;

function buildRanking(pidTeam: string, dossard: string, race: string): teamRanking {
    return {
        dossard,
        pidTeam,
        race,
        generalRank: null,
        teamName: `TEAM ${dossard}`,
        nationalityCode: 'FR',
        category: `${race} ENDURO`,
        categoryRank: null,
        lapsCount: 0,
        distanceKm: 0,
        averageSpeedKmh: 0,
        totalTimeMs: 0,
    };
}

/**
 * Builds live results showing the quirks the saving must handle: a team listed twice,
 * a lap number listed twice and a team without any lap.
 */
function buildLiveSnapshot(): teamsSnapshot {
    return {
        fetchedAt: new Date('2026-06-28T10:00:00Z'),
        races: [
            { id: '14H', startAt: new Date('2026-06-27T20:00:03Z') },
            { id: '6H', startAt: null },
        ],
        teams: [
            buildRanking('101', '1', '14H'),
            buildRanking('102', '2', '6H'),
            { ...buildRanking('101', '1', '14H'), teamName: 'DUPLICATE' },
        ],
        lapsByPidTeam: new Map([
            ['101', [
                { lapNumber: 1, passageAt: new Date('2026-06-27T20:05:00Z'), lapTimeMs: null },
                { lapNumber: 2, passageAt: new Date('2026-06-27T20:10:00Z'), lapTimeMs: 300_000 },
                { lapNumber: 2, passageAt: new Date('2026-06-27T20:10:30Z'), lapTimeMs: 330_000 },
            ]],
            ['102', []],
        ]),
        areLapsAvailable: true,
    };
}

describe('upsertSnapshot', () => {
    let execute: jest.SpyInstance;

    beforeEach(() => {
        execute = jest.spyOn(Database, 'execute').mockResolvedValue([]);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    /**
     * Reads the rows sent as JSON by a query.
     */
    function readSentRows(queryIndex: number): unknown[] {
        const [query] = execute.mock.calls[queryIndex];

        return JSON.parse(query.values[1]);
    }

    it('saves the races, then the teams, then the laps, then deletes the laps after the last one', async () => {
        await new TeamsDatabaseRepository().upsertSnapshot(EDITION_YEAR, buildLiveSnapshot());

        const queries = execute.mock.calls.map(([query]) => query);
        expect(queries).toHaveLength(4);
        expect(queries[0].text).toContain('INSERT INTO races');
        expect(queries[1].text).toContain('INSERT INTO teams');
        expect(queries[2].text).toContain('INSERT INTO laps');
        expect(queries[3].text).toContain('DELETE FROM laps');
        expect(queries.every((query) => query.values[0] === EDITION_YEAR)).toBe(true);
    });

    it('saves the races in their order', async () => {
        await new TeamsDatabaseRepository().upsertSnapshot(EDITION_YEAR, buildLiveSnapshot());

        expect(readSentRows(0)).toEqual([
            { id: '14H', display_order: 0, start_at: '2026-06-27T20:00:03.000Z' },
            { id: '6H', display_order: 1, start_at: null },
        ]);
    });

    it('keeps the first team of each pid, in the order of the ranking', async () => {
        await new TeamsDatabaseRepository().upsertSnapshot(EDITION_YEAR, buildLiveSnapshot());

        expect(readSentRows(1)).toEqual([
            expect.objectContaining({ pid_team: '101', ranking_order: 0, team_name: 'TEAM 1', race_id: '14H' }),
            expect.objectContaining({ pid_team: '102', ranking_order: 1, team_name: 'TEAM 2', race_id: '6H' }),
        ]);
    });

    it('keeps the first lap of each number', async () => {
        await new TeamsDatabaseRepository().upsertSnapshot(EDITION_YEAR, buildLiveSnapshot());

        expect(readSentRows(2)).toEqual([
            { pid_team: '101', lap_number: 1, passage_at: '2026-06-27T20:05:00.000Z', lap_time_ms: null },
            { pid_team: '101', lap_number: 2, passage_at: '2026-06-27T20:10:00.000Z', lap_time_ms: 300_000 },
        ]);
    });

    it('deletes only the laps after the last lap of the teams having laps', async () => {
        await new TeamsDatabaseRepository().upsertSnapshot(EDITION_YEAR, buildLiveSnapshot());

        /* The team without any lap keeps its saved laps: they may only be unavailable for now */
        expect(readSentRows(3)).toEqual([{ pid_team: '101', last_lap_number: 2 }]);
    });
});

describe('selectSnapshot', () => {
    const RESULTS_FETCHED_AT = new Date('2026-06-28T10:00:00Z');

    let execute: jest.SpyInstance;

    beforeEach(() => {
        execute = jest.spyOn(Database, 'execute');
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    /**
     * Makes the next reading of the results find one race, one team and its two laps.
     */
    function mockSavedRows(): void {
        execute
            .mockResolvedValueOnce([{ id: '14H', start_at: new Date('2026-06-27T20:00:03Z') }])
            .mockResolvedValueOnce([{
                pid_team: '101',
                race_id: '14H',
                dossard: '1',
                team_name: 'TEAM 1',
                nationality_code: 'FR',
                category: '14H ENDURO',
                general_rank: 1,
                category_rank: 1,
                laps_count: 2,
                distance_km: 8.37,
                average_speed_kmh: 30.2,
                total_time_ms: 600_000,
            }])
            .mockResolvedValueOnce([
                { pid_team: '101', lap_number: 1, passage_at: new Date('2026-06-27T20:05:00Z'), lap_time_ms: null },
                { pid_team: '101', lap_number: 2, passage_at: new Date('2026-06-27T20:10:00Z'), lap_time_ms: 300_000 },
            ]);
    }

    it('converts the saved rows into the results of the edition', async () => {
        mockSavedRows();

        const snapshot = await new TeamsDatabaseRepository().selectSnapshot(EDITION_YEAR, RESULTS_FETCHED_AT);

        expect(snapshot.fetchedAt).toEqual(RESULTS_FETCHED_AT);
        expect(snapshot.races).toEqual([{ id: '14H', startAt: new Date('2026-06-27T20:00:03Z') }]);
        expect(snapshot.teams).toEqual([{
            dossard: '1',
            pidTeam: '101',
            race: '14H',
            generalRank: 1,
            teamName: 'TEAM 1',
            nationalityCode: 'FR',
            category: '14H ENDURO',
            categoryRank: 1,
            lapsCount: 2,
            distanceKm: 8.37,
            averageSpeedKmh: 30.2,
            totalTimeMs: 600_000,
        }]);
        expect(snapshot.lapsByPidTeam.get('101')?.map((lap) => lap.lapNumber)).toEqual([1, 2]);
        expect(execute.mock.calls.every(([query]) => query.values[0] === EDITION_YEAR)).toBe(true);
    });

    it('reads the database only once while the results are not saved again', async () => {
        mockSavedRows();
        const repository = new TeamsDatabaseRepository();

        const firstSnapshot = await repository.selectSnapshot(EDITION_YEAR, RESULTS_FETCHED_AT);
        const secondSnapshot = await repository.selectSnapshot(EDITION_YEAR, new Date(RESULTS_FETCHED_AT));

        expect(secondSnapshot).toBe(firstSnapshot);
        expect(execute).toHaveBeenCalledTimes(3);
    });

    it('reads the database again once newer results are saved', async () => {
        mockSavedRows();
        mockSavedRows();
        const repository = new TeamsDatabaseRepository();

        const firstSnapshot = await repository.selectSnapshot(EDITION_YEAR, RESULTS_FETCHED_AT);
        const newerSnapshot = await repository.selectSnapshot(EDITION_YEAR, new Date('2026-06-28T10:01:00Z'));

        expect(newerSnapshot).not.toBe(firstSnapshot);
        expect(newerSnapshot.fetchedAt).toEqual(new Date('2026-06-28T10:01:00Z'));
        expect(execute).toHaveBeenCalledTimes(6);
    });

    it('shares the reading between simultaneous callers', async () => {
        mockSavedRows();
        const repository = new TeamsDatabaseRepository();

        const [firstSnapshot, secondSnapshot] = await Promise.all([
            repository.selectSnapshot(EDITION_YEAR, RESULTS_FETCHED_AT),
            repository.selectSnapshot(EDITION_YEAR, RESULTS_FETCHED_AT),
        ]);

        expect(secondSnapshot).toBe(firstSnapshot);
        expect(execute).toHaveBeenCalledTimes(3);
    });
});
