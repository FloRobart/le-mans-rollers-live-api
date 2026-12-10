import { z } from "zod";



/* Largest page a client can request, to keep response sizes under control */
export const MAXIMUM_PAGE_LIMIT = 1000;

/*==========*/
/* Internal */
/*==========*/
/*-------*/
/* Query */
/*-------*/
/**
 * Zod schema for validating the internal filter structure of teams.
 *
 * Text filters require an exact match, ignoring case and accents.
 */
export const teamsFilterSchema = z.object({
    dossard: z.string().optional(),
    teamName: z.string().optional(),
    nationality: z.string().optional(),
    race: z.string().optional(),
    category: z.string().optional(),
    minDistance: z.coerce.number().nonnegative().optional(),
    minAverageSpeed: z.coerce.number().nonnegative().optional(),
    minLapsCount: z.coerce.number().int().nonnegative().optional(),
}).optional();

/**
 * Zod schema for validating the internal search structure of teams.
 */
export const teamsSearchSchema = z.object({
    search: z.string().optional(),
}).optional();

/**
 * Zod schema for validating the internal pagination structure of teams.
 */
export const teamsPaginationSchema = z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(MAXIMUM_PAGE_LIMIT).optional(),
}).optional();

/**
 * Zod schema for validating the dossard identifying a single team.
 */
export const teamDossardSchema = z.object({
    dossard: z.string().trim().min(1).max(32),
});

/*-------*/
/* Races */
/*-------*/
/**
 * Zod schema for a race of the event.
 *
 * An event hosts several races at the same time (for example a 24 hours race and a 6 hours race),
 * each one having its own ranking.
 */
export const raceSchema = z.object({
    id: z.string(),
    startAt: z.date().nullable(),
});

/*------*/
/* Laps */
/*------*/
/**
 * Zod schema for a lap completed by a team.
 *
 * The lap time is null when it cannot be known, which happens for laps recorded before the official race start.
 */
export const lapSchema = z.object({
    lapNumber: z.number().int().positive(),
    passageAt: z.date(),
    lapTimeMs: z.number().int().nonnegative().nullable(),
});

/*-------*/
/* Teams */
/*-------*/
/**
 * Zod schema for the ranking of a team, as provided by the timing data source.
 *
 * Ranks are null for teams that are not ranked yet.
 */
export const teamRankingSchema = z.object({
    dossard: z.string().min(1),
    pidTeam: z.string().min(1),
    race: z.string(),
    generalRank: z.number().int().positive().nullable(),
    teamName: z.string(),
    nationalityCode: z.string().length(2).nullable(),
    category: z.string(),
    categoryRank: z.number().int().positive().nullable(),
    lapsCount: z.number().int().nonnegative(),
    distanceKm: z.number().nonnegative(),
    averageSpeedKmh: z.number().nonnegative(),
    totalTimeMs: z.number().int().nonnegative(),
});

/**
 * Zod schema for a team: its ranking completed with the statistics computed from its laps.
 */
export const teamSchema = z.object({
    ...teamRankingSchema.shape,
    lastPassageAt: z.date().nullable(),
    lastLapTimeMs: z.number().int().nonnegative().nullable(),
    bestLapTimeMs: z.number().int().nonnegative().nullable(),
});

export const teamWithLapsSchema = z.object({
    ...teamSchema.shape,
    laps: z.array(lapSchema),
});

/*------------*/
/* Pagination */
/*------------*/
export const paginationSchema = z.object({
    page: z.number().int().nonnegative(),
    limit: z.number().int().nonnegative(),
    totalItems: z.number().int().nonnegative(),
    totalPages: z.number().int().nonnegative(),
    hasNextPage: z.boolean(),
    hasPreviousPage: z.boolean(),
});

export const teamsWithPaginationSchema = z.object({
    data: teamSchema.array(),
    pagination: paginationSchema,
});

export const teamWithLapsWithPaginationSchema = z.object({
    data: teamWithLapsSchema.array(),
    pagination: paginationSchema,
});
