import type { lap, race, teamRanking, teamsSnapshot } from "../teams.types";

import { Database } from "../../../core/models/Database.model";
import {
    lastPassageDatabaseSchema,
    raceDatabaseToInternalSchema,
    teamLapDatabaseToInternalSchema,
    teamRankingDatabaseToInternalSchema,
} from "../schemas/teams.database.schema";



/**
 * Repository storing the results of every edition in the database.
 *
 * The results of an edition are heavy (tens of thousands of laps): once read, they are kept in memory
 * as long as they are not saved again. The results of a past edition are then read only once.
 */
export class TeamsDatabaseRepository {
    private readonly snapshotsByYear = new Map<number, teamsSnapshot>();
    private readonly pendingLoadsByYear = new Map<number, Promise<teamsSnapshot>>();

    /*========*/
    /* SELECT */
    /*========*/
    /**
     * Retrieves the results stored for an edition.
     *
     * The same object reference is returned as long as the results were not saved again,
     * which lets callers cache what they compute from it.
     * @param editionYear The year of the edition.
     * @param resultsFetchedAt When the stored results were read from the timing system, as recorded with the edition.
     * @returns A promise that resolves to the snapshot of the edition.
     */
    async selectSnapshot(editionYear: number, resultsFetchedAt: Date): Promise<teamsSnapshot> {
        const keptSnapshot = this.snapshotsByYear.get(editionYear);
        if (keptSnapshot && keptSnapshot.fetchedAt.getTime() === resultsFetchedAt.getTime()) {
            return keptSnapshot;
        }

        return this.loadSnapshot(editionYear, resultsFetchedAt);
    }

    /**
     * Retrieves the last time a team crossed the line during an edition.
     * @param editionYear The year of the edition.
     * @returns A promise that resolves to the date of the last passage, or null when no lap is stored.
     */
    async selectLastPassageAt(editionYear: number): Promise<Date | null> {
        const rows = await Database.execute({
            text: "SELECT MAX(passage_at) AS last_passage_at FROM laps WHERE edition_year = $1",
            values: [editionYear],
        });

        return lastPassageDatabaseSchema.parse(rows[0]).last_passage_at;
    }

    /*========*/
    /* INSERT */
    /*========*/
    /**
     * Saves the results of an edition: its races, the ranking of every team and their laps.
     *
     * Rows are inserted, or updated only when they changed. Teams are never deleted:
     * a ranking temporarily broken on the timing system must not erase the results already saved.
     * @param editionYear The year of the edition, which must already be stored.
     * @param snapshot The results to save.
     */
    async upsertSnapshot(editionYear: number, snapshot: teamsSnapshot): Promise<void> {
        await upsertRaces(editionYear, snapshot.races);
        await upsertTeams(editionYear, snapshot.teams);
        await upsertLaps(editionYear, snapshot.lapsByPidTeam);
        await deleteLapsAfterLastLap(editionYear, snapshot.lapsByPidTeam);
    }

    /**
     * Reads the results of an edition, sharing the reading between simultaneous callers.
     */
    private loadSnapshot(editionYear: number, resultsFetchedAt: Date): Promise<teamsSnapshot> {
        const pendingLoad = this.pendingLoadsByYear.get(editionYear);
        if (pendingLoad) {
            return pendingLoad;
        }

        const load = readSnapshot(editionYear, resultsFetchedAt)
            .then((snapshot) => {
                this.snapshotsByYear.set(editionYear, snapshot);
                return snapshot;
            })
            .finally(() => { this.pendingLoadsByYear.delete(editionYear); });

        this.pendingLoadsByYear.set(editionYear, load);

        return load;
    }
}



/*=========*/
/* Reading */
/*=========*/
async function readSnapshot(editionYear: number, resultsFetchedAt: Date): Promise<teamsSnapshot> {
    const races = await selectRaces(editionYear);
    const teams = await selectTeams(editionYear);
    const lapsByPidTeam = await selectLapsByPidTeam(editionYear);

    return { fetchedAt: resultsFetchedAt, races, teams, lapsByPidTeam, areLapsAvailable: true };
}

async function selectRaces(editionYear: number): Promise<race[]> {
    const rows = await Database.execute({
        text: "SELECT id, start_at FROM races WHERE edition_year = $1 ORDER BY display_order, id",
        values: [editionYear],
    });

    return raceDatabaseToInternalSchema.array().parse(rows);
}

async function selectTeams(editionYear: number): Promise<teamRanking[]> {
    const rows = await Database.execute({
        text: `
            SELECT
                pid_team, race_id, dossard, team_name, nationality_code, category, general_rank, category_rank,
                laps_count, distance_km, average_speed_kmh, total_time_ms
            FROM teams
            WHERE edition_year = $1
            ORDER BY ranking_order, pid_team
        `,
        values: [editionYear],
    });

    return teamRankingDatabaseToInternalSchema.array().parse(rows);
}

/**
 * Reads the laps of every team, each team having its laps sorted by lap number.
 */
async function selectLapsByPidTeam(editionYear: number): Promise<Map<string, lap[]>> {
    const rows = await Database.execute({
        text: "SELECT pid_team, lap_number, passage_at, lap_time_ms FROM laps WHERE edition_year = $1 ORDER BY pid_team, lap_number",
        values: [editionYear],
    });

    const lapsByPidTeam = new Map<string, lap[]>();
    for (const { pidTeam, lap } of teamLapDatabaseToInternalSchema.array().parse(rows)) {
        const teamLaps = lapsByPidTeam.get(pidTeam) ?? [];
        teamLaps.push(lap);
        lapsByPidTeam.set(pidTeam, teamLaps);
    }

    return lapsByPidTeam;
}



/*=========*/
/* Writing */
/*=========*/
/* The rows are sent as a single JSON parameter: one query saves every row, whatever their number */

/**
 * Saves the races. A start that cannot be deduced anymore from the timing data keeps its last known value.
 */
async function upsertRaces(editionYear: number, races: race[]): Promise<void> {
    const raceRows = races.map((savedRace, displayOrder) => ({
        id: savedRace.id,
        display_order: displayOrder,
        start_at: savedRace.startAt?.toISOString() ?? null,
    }));

    await Database.execute({
        text: `
            INSERT INTO races (edition_year, id, display_order, start_at)
            SELECT $1::INTEGER, race.id, race.display_order, race.start_at
            FROM jsonb_to_recordset($2::JSONB) AS race (id TEXT, display_order INTEGER, start_at TIMESTAMPTZ)
            ON CONFLICT (edition_year, id) DO UPDATE SET
                display_order = EXCLUDED.display_order,
                start_at = COALESCE(EXCLUDED.start_at, races.start_at)
            WHERE (races.display_order, races.start_at)
                IS DISTINCT FROM (EXCLUDED.display_order, COALESCE(EXCLUDED.start_at, races.start_at))
        `,
        values: [editionYear, JSON.stringify(raceRows)],
    });
}

async function upsertTeams(editionYear: number, teams: teamRanking[]): Promise<void> {
    const teamRows = keepFirstOfEachKey(teams, (team) => team.pidTeam).map((team, rankingOrder) => ({
        pid_team: team.pidTeam,
        race_id: team.race,
        ranking_order: rankingOrder,
        dossard: team.dossard,
        team_name: team.teamName,
        nationality_code: team.nationalityCode,
        category: team.category,
        general_rank: team.generalRank,
        category_rank: team.categoryRank,
        laps_count: team.lapsCount,
        distance_km: team.distanceKm,
        average_speed_kmh: team.averageSpeedKmh,
        total_time_ms: team.totalTimeMs,
    }));

    await Database.execute({
        text: `
            INSERT INTO teams (
                edition_year, pid_team, race_id, ranking_order, dossard, team_name, nationality_code, category,
                general_rank, category_rank, laps_count, distance_km, average_speed_kmh, total_time_ms
            )
            SELECT
                $1::INTEGER, team.pid_team, team.race_id, team.ranking_order, team.dossard, team.team_name,
                team.nationality_code, team.category, team.general_rank, team.category_rank, team.laps_count,
                team.distance_km, team.average_speed_kmh, team.total_time_ms
            FROM jsonb_to_recordset($2::JSONB) AS team (
                pid_team TEXT, race_id TEXT, ranking_order INTEGER, dossard TEXT, team_name TEXT,
                nationality_code TEXT, category TEXT, general_rank INTEGER, category_rank INTEGER, laps_count INTEGER,
                distance_km DOUBLE PRECISION, average_speed_kmh DOUBLE PRECISION, total_time_ms INTEGER
            )
            ON CONFLICT (edition_year, pid_team) DO UPDATE SET
                race_id = EXCLUDED.race_id,
                ranking_order = EXCLUDED.ranking_order,
                dossard = EXCLUDED.dossard,
                team_name = EXCLUDED.team_name,
                nationality_code = EXCLUDED.nationality_code,
                category = EXCLUDED.category,
                general_rank = EXCLUDED.general_rank,
                category_rank = EXCLUDED.category_rank,
                laps_count = EXCLUDED.laps_count,
                distance_km = EXCLUDED.distance_km,
                average_speed_kmh = EXCLUDED.average_speed_kmh,
                total_time_ms = EXCLUDED.total_time_ms
            WHERE (teams.*) IS DISTINCT FROM (EXCLUDED.*)
        `,
        values: [editionYear, JSON.stringify(teamRows)],
    });
}

async function upsertLaps(editionYear: number, lapsByPidTeam: Map<string, lap[]>): Promise<void> {
    const lapRows = [...lapsByPidTeam].flatMap(([pidTeam, teamLaps]) => {
        /* A lap deduced from the ranking can share its number with a lap of the list: the real lap is kept */
        return keepFirstOfEachKey(teamLaps, (teamLap) => teamLap.lapNumber).map((teamLap) => ({
            pid_team: pidTeam,
            lap_number: teamLap.lapNumber,
            passage_at: teamLap.passageAt.toISOString(),
            lap_time_ms: teamLap.lapTimeMs,
        }));
    });

    await Database.execute({
        text: `
            INSERT INTO laps (edition_year, pid_team, lap_number, passage_at, lap_time_ms)
            SELECT $1::INTEGER, lap.pid_team, lap.lap_number, lap.passage_at, lap.lap_time_ms
            FROM jsonb_to_recordset($2::JSONB) AS lap (pid_team TEXT, lap_number INTEGER, passage_at TIMESTAMPTZ, lap_time_ms INTEGER)
            ON CONFLICT (edition_year, pid_team, lap_number) DO UPDATE SET
                passage_at = EXCLUDED.passage_at,
                lap_time_ms = EXCLUDED.lap_time_ms
            WHERE (laps.*) IS DISTINCT FROM (EXCLUDED.*)
        `,
        values: [editionYear, JSON.stringify(lapRows)],
    });
}

/**
 * Deletes the laps saved after the last lap of each team.
 *
 * When the timing system deletes a false passage, it numbers the following laps again: the last saved lap
 * does not exist anymore. The teams without any lap are left untouched, their laps may only be unavailable.
 */
async function deleteLapsAfterLastLap(editionYear: number, lapsByPidTeam: Map<string, lap[]>): Promise<void> {
    const lastLapRows = [...lapsByPidTeam]
        .filter(([, teamLaps]) => teamLaps.length > 0)
        .map(([pidTeam, teamLaps]) => ({
            pid_team: pidTeam,
            last_lap_number: Math.max(...teamLaps.map((teamLap) => teamLap.lapNumber)),
        }));

    await Database.execute({
        text: `
            DELETE FROM laps
            USING jsonb_to_recordset($2::JSONB) AS team_last_lap (pid_team TEXT, last_lap_number INTEGER)
            WHERE laps.edition_year = $1
                AND laps.pid_team = team_last_lap.pid_team
                AND laps.lap_number > team_last_lap.last_lap_number
        `,
        values: [editionYear, JSON.stringify(lastLapRows)],
    });
}

/**
 * Removes the items sharing the key of a previous item.
 *
 * A key present twice in a single query makes the database refuse the whole query.
 */
function keepFirstOfEachKey<Item, Key>(items: Item[], readKey: (item: Item) => Key): Item[] {
    const seenKeys = new Set<Key>();

    return items.filter((item) => {
        const key = readKey(item);
        if (seenKeys.has(key)) {
            return false;
        }

        seenKeys.add(key);
        return true;
    });
}
