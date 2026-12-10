import { z } from "zod";
import * as internalSchemas from "./teams.internal.schema";



/* Page size applied when the client does not ask for a specific one */
const DEFAULT_PAGE_LIMIT = internalSchemas.MAXIMUM_PAGE_LIMIT;

/* Dates are exchanged as ISO 8601 strings in UTC: "2026-06-28T10:05:48.210Z" */
const isoDateSchema = z.iso.datetime();

/*==========*/
/* External */
/*==========*/
/*-------*/
/* Query */
/*-------*/
/**
 * Zod schema for validating the external filter structure of teams.
 */
export const teamsFilterExternalSchema = z
    .object({
        dossard: internalSchemas.teamsFilterSchema.unwrap().shape.dossard,
        teamName: internalSchemas.teamsFilterSchema.unwrap().shape.teamName,
        nationality: internalSchemas.teamsFilterSchema.unwrap().shape.nationality,
        race: internalSchemas.teamsFilterSchema.unwrap().shape.race,
        category: internalSchemas.teamsFilterSchema.unwrap().shape.category,
        minDistance: internalSchemas.teamsFilterSchema.unwrap().shape.minDistance,
        minAverageSpeed: internalSchemas.teamsFilterSchema.unwrap().shape.minAverageSpeed,
        minLapsCount: internalSchemas.teamsFilterSchema.unwrap().shape.minLapsCount,
    })
    .optional();

/**
 * Zod schema for validating the external search structure of teams.
 */
export const teamsSearchExternalSchema = z
    .object({
        search: internalSchemas.teamsSearchSchema.unwrap().shape.search,
    })
    .optional();

/**
 * Zod schema for validating the external pagination structure of teams.
 */
export const teamsPaginationExternalSchema = z
    .object({
        page: internalSchemas.teamsPaginationSchema.unwrap().shape.page.default(1),
        limit: internalSchemas.teamsPaginationSchema.unwrap().shape.limit.default(DEFAULT_PAGE_LIMIT),
    })
    .optional();

/**
 * Zod schema for validating the dossard identifying a single team.
 */
export const teamDossardExternalSchema = z.object({
    dossard: internalSchemas.teamDossardSchema.shape.dossard,
});

/*------*/
/* Laps */
/*------*/
export const lapExternalSchema = z.object({
    ...internalSchemas.lapSchema.shape,
    passageAt: isoDateSchema,
});

/*-------*/
/* Teams */
/*-------*/
export const teamExternalSchema = z.object({
    ...internalSchemas.teamSchema.shape,
    lastPassageAt: isoDateSchema.nullable(),
});

export const teamWithLapsExternalSchema = z.object({
    ...teamExternalSchema.shape,
    laps: lapExternalSchema.array(),
});

export const teamsWithPaginationExternalSchema = z.object({
    data: teamExternalSchema.array(),
    pagination: internalSchemas.paginationSchema,
});

export const teamWithLapsWithPaginationExternalSchema = z.object({
    data: teamWithLapsExternalSchema.array(),
    pagination: internalSchemas.paginationSchema,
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
        race: data?.race,
        category: data?.category,
        minDistance: data?.minDistance,
        minAverageSpeed: data?.minAverageSpeed,
        minLapsCount: data?.minLapsCount,
    });
});

export const teamsSearchExternalToInternalSchema = teamsSearchExternalSchema.transform((data) => {
    return internalSchemas.teamsSearchSchema.parse({
        search: data?.search,
    });
});

export const teamsPaginationExternalToInternalSchema = teamsPaginationExternalSchema.transform((data) => {
    return internalSchemas.teamsPaginationSchema.parse({
        page: data?.page,
        limit: data?.limit,
    });
});

export const teamDossardExternalToInternalSchema = teamDossardExternalSchema.transform((data) => {
    return internalSchemas.teamDossardSchema.parse({
        dossard: data.dossard,
    });
});

/*======================*/
/* Internal to External */
/*======================*/
/* The internal schemas strip unknown properties, so spreading a parsed object never leaks an unexpected field */
type parsedLap = z.infer<typeof internalSchemas.lapSchema>;
type parsedTeam = z.infer<typeof internalSchemas.teamSchema>;
type parsedTeamWithLaps = z.infer<typeof internalSchemas.teamWithLapsSchema>;

function serializeLap(lap: parsedLap) {
    return {
        ...lap,
        passageAt: lap.passageAt.toISOString(),
    };
}

function serializeTeam(team: parsedTeam) {
    return {
        ...team,
        lastPassageAt: team.lastPassageAt?.toISOString() ?? null,
    };
}

function serializeTeamWithLaps(team: parsedTeamWithLaps) {
    return {
        ...serializeTeam(team),
        laps: team.laps.map(serializeLap),
    };
}

/*-------*/
/* Teams */
/*-------*/
export const teamWithLapsInternalToExternalSchema = internalSchemas.teamWithLapsSchema.transform((data) => {
    return teamWithLapsExternalSchema.parse(serializeTeamWithLaps(data));
});

export const teamsWithPaginationInternalToExternalSchema = internalSchemas.teamsWithPaginationSchema.transform((data) => {
    return teamsWithPaginationExternalSchema.parse({
        data: data.data.map(serializeTeam),
        pagination: data.pagination,
    });
});

export const teamWithLapsWithPaginationInternalToExternalSchema = internalSchemas.teamWithLapsWithPaginationSchema.transform((data) => {
    return teamWithLapsWithPaginationExternalSchema.parse({
        data: data.data.map(serializeTeamWithLaps),
        pagination: data.pagination,
    });
});
