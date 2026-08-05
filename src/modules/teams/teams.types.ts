import { z } from "zod";
import * as ExternalSchemas from "./schemas/teams.external.schema";
import * as InternalSchemas from "./schemas/teams.internal.schema";
import * as RaceresultSchemas from "./schemas/teams.raceresult.schema";
import * as MockSchemas from "./schemas/teams.mock.schema";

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
export type teamsFilterExternal = z.infer<typeof ExternalSchemas.teamsFilterExternalSchema>;

/**
 * Zod schema for validating the external search structure of results data.
 *
 * Results data is represented a team's performance in a race
 */
export type teamsSearchExternal = z.infer<typeof ExternalSchemas.teamsSearchExternalSchema>;

/**
 * Zod schema for validating the external pagination structure of results data.
 *
 * Results data is represented a team's performance in a race
 */
export type teamsPaginationExternal = z.infer<typeof ExternalSchemas.teamsPaginationExternalSchema>;

/**
 * Zod schema for validating the parameter structure of results laps data.
 */
export type teamsLapsPidExternal = z.infer<typeof ExternalSchemas.teamsLapsPidExternalSchema>;

/*-------*/
/* Teams */
/*-------*/
export type teamExternal = z.infer<typeof ExternalSchemas.teamExternalSchema>;

export type teamsWithPaginationExternal = z.infer<
    typeof ExternalSchemas.teamsWithPaginationExternalSchema
>;

export type lapExternal = z.infer<typeof ExternalSchemas.lapExternalSchema>;

export type teamWithLapsExternal = z.infer<typeof ExternalSchemas.teamWithLapsExternalSchema>;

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
export type teamsFilter = z.infer<typeof InternalSchemas.teamsFilterSchema>;

/**
 * Zod schema for validating the internal search structure of results data.
 *
 * Results data is represented a team's performance in a race
 */
export type teamsSearch = z.infer<typeof InternalSchemas.teamsSearchSchema>;

/**
 * Zod schema for validating the internal pagination structure of results data.
 *
 * Results data is represented a team's performance in a race
 */
export type teamsPagination = z.infer<typeof InternalSchemas.teamsPaginationSchema>;

/**
 * Zod schema for validating the parameter structure of results laps data.
 */
export type teamsLapsPid = z.infer<typeof InternalSchemas.teamsLapsPidSchema>;

/*-------*/
/* Teams */
/*-------*/
export type team = z.infer<typeof InternalSchemas.teamSchema>;

export type teamsWithPagination = z.infer<typeof InternalSchemas.teamsWithPaginationSchema>;

export type lap = z.infer<typeof InternalSchemas.lapSchema>;

export type teamWithLaps = z.infer<typeof InternalSchemas.teamWithLapsSchema>;

/*============*/
/* Raceresult */
/*============*/
/**
 * Zod schema for validating the source structure of results data.
 *
 * The source is 'my4.raceresult.com'. The timing chip supplier for the 24 Hours of Le Mans roller race.
 *
 * Results data is represented a team's performance in a race
 */
export type teamRaceresult = z.infer<typeof RaceresultSchemas.teamRaceresultSchema>;
/**
 * Zod schema for validating the source structure of results laps data.
 *
 * The source is 'my4.raceresult.com'. The timing chip supplier for the 24 Hours of Le Mans roller race.
 *
 * Results laps data is represented a team's performance in a race
 */
export type lapRaceresult = z.infer<typeof RaceresultSchemas.lapRaceresultSchema>;

/*======*/
/* Mock */
/*======*/
export type teamMock = z.infer<typeof MockSchemas.teamMockSchema>;

export type lapMock = z.infer<typeof MockSchemas.lapMockSchema>;

export type teamWithLapsMock = z.infer<typeof MockSchemas.teamWithLapsMockSchema>;
