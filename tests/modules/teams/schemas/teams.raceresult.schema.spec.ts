import {
    lapRaceresultToClockSchema,
    listRaceresultSchema,
    teamRaceresultToInternalSchema,
} from '@/modules/teams/schemas/teams.raceresult.schema';

const FRENCH_FLAG = '[img:https://chronoconsult.fr/resultat/flags/fr_black.png]';

function buildRankingRow(overrides: { [column: number]: string } = {}): string[] {
    const row = ['70', '71', '3.', ' GROL VANNES ', FRENCH_FLAG, '112', '468.720', '33.38', '14:02:42', '24h PRESTIGE Homme / Mixte (2.)'];

    return row.map((value, column) => overrides[column] ?? value);
}

describe('teamRaceresultToInternalSchema', () => {
    it('converts a ranking row into the ranking of a team', () => {
        const team = teamRaceresultToInternalSchema.parse({ groupKey: '#1_14H', row: buildRankingRow() });

        expect(team).toEqual({
            dossard: '70',
            pidTeam: '71',
            race: '14H',
            generalRank: 3,
            teamName: 'GROL VANNES',
            nationalityCode: 'FR',
            category: '24h PRESTIGE Homme / Mixte',
            categoryRank: 2,
            lapsCount: 112,
            distanceKm: 468.72,
            averageSpeedKmh: 33.38,
            totalTimeMs: 50_562_000,
        });
    });

    it('keeps the parentheses that belong to the name of the category', () => {
        const row = buildRankingRow({ 9: '24h PRESTIGE Master (1986) (1.)' });
        const team = teamRaceresultToInternalSchema.parse({ groupKey: '#1_14H', row });

        expect(team.category).toBe('24h PRESTIGE Master (1986)');
        expect(team.categoryRank).toBe(1);
    });

    it('accepts a team that is not ranked', () => {
        const row = buildRankingRow({ 2: '', 9: '24h SOLO Homme' });
        const team = teamRaceresultToInternalSchema.parse({ groupKey: '#1_14H', row });

        expect(team.generalRank).toBeNull();
        expect(team.categoryRank).toBeNull();
        expect(team.category).toBe('24h SOLO Homme');
    });

    it('accepts a team without a recognizable flag', () => {
        const row = buildRankingRow({ 4: '' });

        expect(teamRaceresultToInternalSchema.parse({ groupKey: '#1_14H', row }).nationalityCode).toBeNull();
    });

    it('uses the whole key as the race when the key has an unexpected format', () => {
        expect(teamRaceresultToInternalSchema.parse({ groupKey: 'Relay', row: buildRankingRow() }).race).toBe('Relay');
    });

    it.each([
        ['laps count', 5, ''],
        ['distance', 6, 'far'],
        ['total time', 8, '--:--'],
    ])('rejects a row with an invalid %s', (_label, column, value) => {
        const row = buildRankingRow({ [column]: value });

        expect(() => teamRaceresultToInternalSchema.parse({ groupKey: '#1_14H', row })).toThrow();
    });

    it('rejects a row with a missing column', () => {
        expect(() => teamRaceresultToInternalSchema.parse({ groupKey: '#1_14H', row: buildRankingRow().slice(1) })).toThrow();
    });
});

describe('lapRaceresultToClockSchema', () => {
    it('converts a lap row into a lap on the clock of the timing system', () => {
        expect(lapRaceresultToClockSchema.parse(['1', '2', '3', '22:18:52.34', '05:53.67'])).toEqual({
            pidTeam: '2',
            lapNumber: 3,
            passageClockMs: 80_332_340,
            lapTimeMs: 353_670,
        });
    });

    it('rejects a lap with an invalid passage clock', () => {
        expect(() => lapRaceresultToClockSchema.parse(['1', '2', '3', 'soon', '05:53.67'])).toThrow();
    });
});

describe('listRaceresultSchema', () => {
    it('accepts rows grouped by key and ignores the other properties of the response', () => {
        const list = listRaceresultSchema.parse({ data: { '#1_14H': [['a'], ['b']] }, LiveUpdateInterval: 10 });

        expect(list.data).toEqual({ '#1_14H': [['a'], ['b']] });
    });

    it('accepts a list without any row sent as an empty array', () => {
        expect(listRaceresultSchema.parse({ data: [] }).data).toEqual({});
    });

    it('rejects a response without data', () => {
        expect(() => listRaceresultSchema.parse({ error: 'key invalid' })).toThrow();
    });
});
