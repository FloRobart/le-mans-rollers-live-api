import { z } from "zod";
import * as ExternalSchemas from "./schemas/teams.external.schema";
import * as InternalSchemas from "./schemas/teams.internal.schema";
import * as RaceresultSchemas from "./schemas/teams.raceresult.schema";

/*==========*/
/* External */
/*==========*/
/*-------*/
/* Query */
/*-------*/
export type teamsFilterExternal = z.infer<typeof ExternalSchemas.teamsFilterExternalSchema>;

export type teamsSearchExternal = z.infer<typeof ExternalSchemas.teamsSearchExternalSchema>;

export type teamsPaginationExternal = z.infer<typeof ExternalSchemas.teamsPaginationExternalSchema>;

export type teamDossardExternal = z.infer<typeof ExternalSchemas.teamDossardExternalSchema>;

/*-------*/
/* Teams */
/*-------*/
export type lapExternal = z.infer<typeof ExternalSchemas.lapExternalSchema>;

export type teamExternal = z.infer<typeof ExternalSchemas.teamExternalSchema>;

export type teamWithLapsExternal = z.infer<typeof ExternalSchemas.teamWithLapsExternalSchema>;

export type teamsWithPaginationExternal = z.infer<typeof ExternalSchemas.teamsWithPaginationExternalSchema>;

export type teamWithLapsWithPaginationExternal = z.infer<typeof ExternalSchemas.teamWithLapsWithPaginationExternalSchema>;

/*==========*/
/* Internal */
/*==========*/
/*-------*/
/* Query */
/*-------*/
export type teamsFilter = z.infer<typeof InternalSchemas.teamsFilterSchema>;

export type teamsSearch = z.infer<typeof InternalSchemas.teamsSearchSchema>;

export type teamsPagination = z.infer<typeof InternalSchemas.teamsPaginationSchema>;

export type teamDossard = z.infer<typeof InternalSchemas.teamDossardSchema>;

/*-------*/
/* Teams */
/*-------*/
export type race = z.infer<typeof InternalSchemas.raceSchema>;

export type lap = z.infer<typeof InternalSchemas.lapSchema>;

export type teamRanking = z.infer<typeof InternalSchemas.teamRankingSchema>;

export type team = z.infer<typeof InternalSchemas.teamSchema>;

export type teamWithLaps = z.infer<typeof InternalSchemas.teamWithLapsSchema>;

export type teamsWithPagination = z.infer<typeof InternalSchemas.teamsWithPaginationSchema>;

export type teamWithLapsWithPagination = z.infer<typeof InternalSchemas.teamWithLapsWithPaginationSchema>;

/**
 * State of the whole event at a given time, as provided by the timing data source.
 *
 * Laps are indexed by the pid of the team that completed them, sorted by lap number.
 */
export type teamsSnapshot = {
    fetchedAt: Date;
    races: race[];
    teams: teamRanking[];
    lapsByPidTeam: Map<string, lap[]>;
    /** False when the data source provided the ranking but not the laps: a team without lap may then have completed some. */
    areLapsAvailable: boolean;
};

/**
 * Overview of the event computed from the timing data.
 */
export type teamsOverview = {
    fetchedAt: Date;
    lapLengthKm: number | null;
    races: Array<race & { teamsCount: number }>;
};

/*============*/
/* Raceresult */
/*============*/
/**
 * The source is 'my4.raceresult.com'. The timing chip supplier for the 24 Hours of Le Mans roller race.
 */
export type teamRaceresult = z.infer<typeof RaceresultSchemas.teamRaceresultSchema>;

export type lapRaceresult = z.infer<typeof RaceresultSchemas.lapRaceresultSchema>;

export type listRaceresult = z.infer<typeof RaceresultSchemas.listRaceresultSchema>;

export type lapClockRaceresult = z.infer<typeof RaceresultSchemas.lapClockRaceresultSchema>;

/**
 * What the timing system currently provides for the live edition.
 * - available: the ranking and the laps.
 * - lapsUnavailable: the ranking only.
 * - unavailable: nothing.
 * - over: the event ended long enough ago for the timing system not to be read anymore.
 */
export type liveTimingStatus = {
    timingState: "available" | "lapsUnavailable" | "unavailable" | "over";
    teamsCount: number;
};
