import { z } from "zod";

/*==========*/
/* Internal */
/*==========*/
/*-------*/
/* Query */
/*-------*/
/**
 * Zod schema for validating the internal filter structure of results data.
 *
 * Results data is represented a team's performance in a race
 */
export const teamsFilterSchema = z.object({
    dossard: z.string().optional(),
    teamName: z.string().optional(),
    nationality: z.string().optional(),
    minDistance: z.coerce.number().nonnegative().optional(),
    minAverageSpeed: z.coerce.number().nonnegative().optional(),
    category: z.string().optional(),
    minLapsCount: z.coerce.number().int().nonnegative().optional(),
}).optional();

/**
 * Zod schema for validating the internal search structure of results data.
 *
 * Results data is represented a team's performance in a race
 */
export const teamsSearchSchema = z.object({
    search: z.string().optional(),
}).optional();

/**
 * Zod schema for validating the internal pagination structure of results data.
 *
 * Results data is represented a team's performance in a race
 */
export const teamsPaginationSchema = z.object({
    page: z.coerce.number().int().nonnegative().optional(),
    limit: z.coerce.number().int().nonnegative().optional(),
}).optional();

/*-------*/
/* Teams */
/*-------*/
export const teamSchema = z.object({
    dossard: z.string(),
    pidTeam: z.string(),
    generalRank: z.number().int().nonnegative(),
    teamName: z.string(),
    nationalityImage: z.string(),
    lapsCount: z.number().int().nonnegative(),
    distance: z.number().nonnegative(),
    averageSpeed: z.number().nonnegative(),
    totalTime: z.string(),
    category: z.string(),
});

export const teamsWithPaginationSchema = z.object({
    data: teamSchema.array(),
    pagination: z.object({
        page: z.number().int().nonnegative(),
        limit: z.number().int().nonnegative(),
        totalItems: z.number().int().nonnegative(),
        totalPages: z.number().int().nonnegative(),
        hasNextPage: z.boolean(),
        hasPreviousPage: z.boolean(),
    }),
});

export const lapSchema = z.object({
    dossard: z.string(),
    pidTeam: z.string(),
    lapNumber: z.number().int().nonnegative(),
    totalTime: z.string(),
    lapTime: z.string(),
});

export const teamWithLapsSchema = z.object({
    ...teamSchema.shape,
    laps: z.array(lapSchema),
});

export const teamWithLapsWithPaginationSchema = z.object({
    data: teamWithLapsSchema.array(),
    pagination: z.object({
        page: z.number().int().nonnegative(),
        limit: z.number().int().nonnegative(),
        totalItems: z.number().int().nonnegative(),
        totalPages: z.number().int().nonnegative(),
        hasNextPage: z.boolean(),
        hasPreviousPage: z.boolean(),
    }),
});