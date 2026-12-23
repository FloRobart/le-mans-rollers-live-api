import { z } from "zod";
import { lapSchema, raceSchema, teamRankingSchema } from "./teams.internal.schema";



/*==========*/
/* Database */
/*==========*/
/**
 * Zod schema for validating a row of the races table.
 */
export const raceDatabaseSchema = z.object({
    id: z.string(),
    start_at: z.date().nullable(),
});

/**
 * Zod schema for validating a row of the teams table.
 */
export const teamRankingDatabaseSchema = z.object({
    pid_team: z.string(),
    race_id: z.string(),
    dossard: z.string(),
    team_name: z.string(),
    nationality_code: z.string().nullable(),
    category: z.string(),
    general_rank: z.number().int().nullable(),
    category_rank: z.number().int().nullable(),
    laps_count: z.number().int(),
    distance_km: z.number(),
    average_speed_kmh: z.number(),
    total_time_ms: z.number().int(),
});

/**
 * Zod schema for validating a row of the laps table.
 */
export const teamLapDatabaseSchema = z.object({
    pid_team: z.string(),
    lap_number: z.number().int(),
    passage_at: z.date(),
    lap_time_ms: z.number().int().nullable(),
});

/**
 * Zod schema for validating the last passage of an edition, null while no lap is stored.
 */
export const lastPassageDatabaseSchema = z.object({
    last_passage_at: z.date().nullable(),
});

/*======================*/
/* Database to Internal */
/*======================*/
/**
 * Converts a row of the races table into a race.
 */
export const raceDatabaseToInternalSchema = raceDatabaseSchema.transform((row) => {
    return raceSchema.parse({
        id: row.id,
        startAt: row.start_at,
    });
});

/**
 * Converts a row of the teams table into the ranking of a team.
 */
export const teamRankingDatabaseToInternalSchema = teamRankingDatabaseSchema.transform((row) => {
    return teamRankingSchema.parse({
        dossard: row.dossard,
        pidTeam: row.pid_team,
        race: row.race_id,
        generalRank: row.general_rank,
        teamName: row.team_name,
        nationalityCode: row.nationality_code,
        category: row.category,
        categoryRank: row.category_rank,
        lapsCount: row.laps_count,
        distanceKm: row.distance_km,
        averageSpeedKmh: row.average_speed_kmh,
        totalTimeMs: row.total_time_ms,
    });
});

/**
 * Converts a row of the laps table into a lap, with the pid of the team that completed it.
 */
export const teamLapDatabaseToInternalSchema = teamLapDatabaseSchema.transform((row) => {
    return {
        pidTeam: row.pid_team,
        lap: lapSchema.parse({
            lapNumber: row.lap_number,
            passageAt: row.passage_at,
            lapTimeMs: row.lap_time_ms,
        }),
    };
});
