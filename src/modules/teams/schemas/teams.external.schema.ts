import { z } from "zod";
import * as internalSchemas from "./teams.internal.schema";
import { lapSchema, teamSchema, teamsWithPaginationSchema, teamWithLapsSchema, teamWithLapsWithPaginationSchema } from "./teams.internal.schema";

/*==========*/
/* External */
/*==========*/
/*-------*/
/* Query */
/*-------*/
/**
 * Zod schema for validating the external filter structure of results data.
 *
 * Results data is represented a team's performance in a race
 */
export const teamsFilterExternalSchema = z
    .object({
        dossard: internalSchemas.teamsFilterSchema.unwrap().shape.dossard.optional(),
        teamName: internalSchemas.teamsFilterSchema.unwrap().shape.teamName.optional(),
        nationality: internalSchemas.teamsFilterSchema.unwrap().shape.nationality.optional(),
        minDistance: internalSchemas.teamsFilterSchema.unwrap().shape.minDistance.optional(),
        minAverageSpeed: internalSchemas.teamsFilterSchema.unwrap().shape.minAverageSpeed.optional(),
        category: internalSchemas.teamsFilterSchema.unwrap().shape.category.optional(),
        minLapsCount: internalSchemas.teamsFilterSchema.unwrap().shape.minLapsCount.optional(),
    })
    .optional();

/**
 * Zod schema for validating the external search structure of results data.
 *
 * Results data is represented a team's performance in a race
 */
export const teamsSearchExternalSchema = z
    .object({
        search: internalSchemas.teamsSearchSchema.unwrap().shape.search.optional(),
    })
    .optional();

/**
 * Zod schema for validating the external pagination structure of results data.
 *
 * Results data is represented a team's performance in a race
 */
export const teamsPaginationExternalSchema = z
    .object({
        page: internalSchemas.teamsPaginationSchema.unwrap().shape.page.default(1),
        limit: internalSchemas.teamsPaginationSchema.unwrap().shape.limit.default(1000),
    })
    .optional();

/*-------*/
/* Teams */
/*-------*/
export const teamExternalSchema = z.object({
    dossard: internalSchemas.teamSchema.shape.dossard,
    pidTeam: internalSchemas.teamSchema.shape.pidTeam,
    generalRank: internalSchemas.teamSchema.shape.generalRank,
    teamName: internalSchemas.teamSchema.shape.teamName,
    nationalityImage: internalSchemas.teamSchema.shape.nationalityImage,
    lapsCount: internalSchemas.teamSchema.shape.lapsCount,
    distance: internalSchemas.teamSchema.shape.distance,
    averageSpeed: internalSchemas.teamSchema.shape.averageSpeed,
    totalTime: internalSchemas.teamSchema.shape.totalTime,
    category: internalSchemas.teamSchema.shape.category,
});

export const teamsWithPaginationExternalSchema = z.object({
    data: teamExternalSchema.array(),
    pagination: z.object({
        page: internalSchemas.teamsWithPaginationSchema.shape.pagination.shape.page,
        limit: internalSchemas.teamsWithPaginationSchema.shape.pagination.shape.limit,
        totalItems: internalSchemas.teamsWithPaginationSchema.shape.pagination.shape.totalItems,
        totalPages: internalSchemas.teamsWithPaginationSchema.shape.pagination.shape.totalPages,
        hasNextPage: internalSchemas.teamsWithPaginationSchema.shape.pagination.shape.hasNextPage,
        hasPreviousPage:
            internalSchemas.teamsWithPaginationSchema.shape.pagination.shape.hasPreviousPage,
    }),
});

export const lapExternalSchema = z.object({
    dossard: internalSchemas.lapSchema.shape.dossard,
    pidTeam: internalSchemas.lapSchema.shape.pidTeam,
    lapNumber: internalSchemas.lapSchema.shape.lapNumber,
    totalTime: internalSchemas.lapSchema.shape.totalTime,
    lapTime: internalSchemas.lapSchema.shape.lapTime,
});

export const teamWithLapsExternalSchema = z.object({
    dossard: internalSchemas.teamWithLapsSchema.shape.dossard,
    pidTeam: internalSchemas.teamWithLapsSchema.shape.pidTeam,
    generalRank: internalSchemas.teamWithLapsSchema.shape.generalRank,
    teamName: internalSchemas.teamWithLapsSchema.shape.teamName,
    nationalityImage: internalSchemas.teamWithLapsSchema.shape.nationalityImage,
    distance: internalSchemas.teamWithLapsSchema.shape.distance,
    averageSpeed: internalSchemas.teamWithLapsSchema.shape.averageSpeed,
    totalTime: internalSchemas.teamWithLapsSchema.shape.totalTime,
    category: internalSchemas.teamWithLapsSchema.shape.category,
    lapsCount: internalSchemas.teamWithLapsSchema.shape.lapsCount,
    laps: internalSchemas.teamWithLapsSchema.shape.laps,
});

export const teamWithLapsWithPaginationExternalSchema = z.object({
    data: teamWithLapsExternalSchema.array(),
    pagination: z.object({
        page: internalSchemas.teamsWithPaginationSchema.shape.pagination.shape.page,
        limit: internalSchemas.teamsWithPaginationSchema.shape.pagination.shape.limit,
        totalItems: internalSchemas.teamsWithPaginationSchema.shape.pagination.shape.totalItems,
        totalPages: internalSchemas.teamsWithPaginationSchema.shape.pagination.shape.totalPages,
        hasNextPage: internalSchemas.teamsWithPaginationSchema.shape.pagination.shape.hasNextPage,
        hasPreviousPage:
            internalSchemas.teamsWithPaginationSchema.shape.pagination.shape.hasPreviousPage,
    }),
});

/*======================*/
/* External to Internal */
/*======================*/
/*-------*/
/* Query */
/*-------*/
export const teamsFilterExternalToInternalSchema = teamsFilterExternalSchema.transform((data) => {
    return internalSchemas.teamsFilterSchema.parse({
        dossard: data?.dossard,
        teamName: data?.teamName,
        nationality: data?.nationality,
        minDistance: data?.minDistance,
        minAverageSpeed: data?.minAverageSpeed,
        category: data?.category,
        minLapsCount: data?.minLapsCount,
    });
});

export const teamsSearchExternalToInternalSchema = teamsSearchExternalSchema.transform((data) => {
    return internalSchemas.teamsSearchSchema.parse({
        search: data?.search,
    });
});

export const teamsPaginationExternalToInternalSchema = teamsPaginationExternalSchema.transform(
    (data) => {
        return internalSchemas.teamsPaginationSchema.parse({
            page: data?.page,
            limit: data?.limit,
        });
    },
);

/*-------*/
/* Teams */
/*-------*/
export const teamExternalToInternalSchema = teamExternalSchema.transform((data) => {
    return teamSchema.parse({
        dossard: data.dossard,
        pidTeam: data.pidTeam,
        generalRank: data.generalRank,
        teamName: data.teamName,
        nationalityImage: data.nationalityImage,
        lapsCount: data.lapsCount,
        distance: data.distance,
        averageSpeed: data.averageSpeed,
        totalTime: data.totalTime,
        category: data.category,
    });
});

export const teamWithLapsExternalToInternalSchema = teamWithLapsExternalSchema.transform((data) => {
    return teamWithLapsSchema.parse({
        dossard: data.dossard,
        pidTeam: data.pidTeam,
        generalRank: data.generalRank,
        teamName: data.teamName,
        nationalityImage: data.nationalityImage,
        distance: data.distance,
        averageSpeed: data.averageSpeed,
        totalTime: data.totalTime,
        category: data.category,
        lapsCount: data.lapsCount,
        laps: data.laps.map((lap) => {
            return {
                dossard: lap.dossard,
                pidTeam: lap.pidTeam,
                lapNumber: lap.lapNumber,
                totalTime: lap.totalTime,
                lapTime: lap.lapTime,
            };
        }),
    });
});

/*======================*/
/* Internal to External */
/*======================*/
/*-------*/
/* Teams */
/*-------*/
export const teamInternalToExternalSchema = teamSchema.transform((data) => {
    return teamExternalSchema.parse({
        dossard: data.dossard,
        pidTeam: data.pidTeam,
        generalRank: data.generalRank,
        teamName: data.teamName,
        nationalityImage: data.nationalityImage,
        lapsCount: data.lapsCount,
        distance: data.distance,
        averageSpeed: data.averageSpeed,
        totalTime: data.totalTime,
        category: data.category,
    });
});

export const teamsWithPaginationInternalToExternalSchema = teamsWithPaginationSchema.transform((data) => {
    return teamsWithPaginationExternalSchema.parse({
        data: data.data.map((team) => {
            return {
                dossard: team.dossard,
                pidTeam: team.pidTeam,
                generalRank: team.generalRank,
                teamName: team.teamName,
                nationalityImage: team.nationalityImage,
                lapsCount: team.lapsCount,
                distance: team.distance,
                averageSpeed: team.averageSpeed,
                totalTime: team.totalTime,
                category: team.category,
            };
        }),
        pagination: {
            page: data.pagination.page,
            limit: data.pagination.limit,
            totalItems: data.pagination.totalItems,
            totalPages: data.pagination.totalPages,
            hasNextPage: data.pagination.hasNextPage,
            hasPreviousPage: data.pagination.hasPreviousPage,
        },
    });
});

export const teamWithLapsInternalToExternalSchema = teamWithLapsSchema.transform((data) => {
    return teamWithLapsExternalSchema.parse({
        dossard: data.dossard,
        pidTeam: data.pidTeam,
        generalRank: data.generalRank,
        teamName: data.teamName,
        nationalityImage: data.nationalityImage,
        distance: data.distance,
        averageSpeed: data.averageSpeed,
        totalTime: data.totalTime,
        category: data.category,
        lapsCount: data.lapsCount,
        laps: data.laps.map((lap) => {
            return {
                dossard: lap.dossard,
                pidTeam: lap.pidTeam,
                lapNumber: lap.lapNumber,
                totalTime: lap.totalTime,
                lapTime: lap.lapTime,
            };
        }),
    });
});

export const lapInternalToExternalSchema = lapSchema.transform((data) => {
    return lapExternalSchema.parse({
        dossard: data.dossard,
        pidTeam: data.pidTeam,
        lapNumber: data.lapNumber,
        totalTime: data.totalTime,
        lapTime: data.lapTime,
    });
});

export const teamWithLapsWithPaginationInternalToExternalSchema = teamWithLapsWithPaginationSchema.transform((data) => {
    return teamWithLapsWithPaginationExternalSchema.parse({
        data: data.data.map((team) => {
            return {
                dossard: team.dossard,
                pidTeam: team.pidTeam,
                generalRank: team.generalRank,
                teamName: team.teamName,
                nationalityImage: team.nationalityImage,
                lapsCount: team.lapsCount,
                distance: team.distance,
                averageSpeed: team.averageSpeed,
                totalTime: team.totalTime,
                category: team.category,
                laps: lapInternalToExternalSchema.array().parse(team.laps),
            };
        }),
        pagination: {
            page: data.pagination.page,
            limit: data.pagination.limit,
            totalItems: data.pagination.totalItems,
            totalPages: data.pagination.totalPages,
            hasNextPage: data.pagination.hasNextPage,
            hasPreviousPage: data.pagination.hasPreviousPage,
        },
    });
});