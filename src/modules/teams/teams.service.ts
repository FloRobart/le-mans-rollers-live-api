import type {
    lap,
    team,
    teamRanking,
    teamsFilter,
    teamsOverview,
    teamsPagination,
    teamsSearch,
    teamsSnapshot,
    teamsWithPagination,
    teamWithLaps,
    teamWithLapsWithPagination,
} from "./teams.types";

import { ZodError } from "zod";
import AppConfig from "../../config/AppConfig";
import { AppError } from "../../core/models/AppError.model";
import { paginate } from "../../core/utils/pagination";
import { matchesFuzzily, normalizeText } from "../../core/utils/text_search";
import { TeamsDatabaseRepository } from "./repositories/teams.database.repository";
import { createTeamsRepository, type TeamsRepository } from "./repositories/teams.repository";
import { teamSchema } from "./schemas/teams.internal.schema";

import * as EditionsService from "../editions/editions.service";



type definedTeamsFilter = NonNullable<teamsFilter>;
type textFilterKey = "dossard" | "teamName" | "nationality" | "race" | "category";
type minimumFilterKey = "minDistance" | "minAverageSpeed" | "minLapsCount";
type teamPredicate = (candidate: team) => boolean;

/* Filters requiring an exact match on a text of the team, ignoring case and accents */
const TEXT_FILTER_READERS: Record<textFilterKey, (candidate: team) => string | null> = {
    dossard: (candidate) => candidate.dossard,
    teamName: (candidate) => candidate.teamName,
    nationality: (candidate) => candidate.nationalityCode,
    race: (candidate) => candidate.race,
    category: (candidate) => candidate.category,
};

/* Filters requiring a figure of the team to reach a minimum */
const MINIMUM_FILTER_READERS: Record<minimumFilterKey, (candidate: team) => number> = {
    minDistance: (candidate) => candidate.distanceKm,
    minAverageSpeed: (candidate) => candidate.averageSpeedKmh,
    minLapsCount: (candidate) => candidate.lapsCount,
};

const LAP_LENGTH_DECIMALS = 1000;

const NUMERIC_QUERY_PATTERN = /^\d+$/;

/* The live edition is read from the timing system, the past editions from the database */
const LiveRepository: TeamsRepository = createTeamsRepository();
const DatabaseRepository = new TeamsDatabaseRepository();

/* Computing the statistics of every team is costly: it is done only once for each snapshot of an edition */
const enrichedTeamsBySnapshot = new WeakMap<teamsSnapshot, team[]>();

/* The live results are written in the database only when they changed since the last save */
let lastSavedLiveSnapshot: teamsSnapshot | null = null;



/*========*/
/* SELECT */
/*========*/
/**
 * Get the teams matching the specified criteria, in the order of the ranking.
 * @param editionYear The year of the edition.
 * @param teamsFilter The filter criteria for retrieving teams.
 * @param teamsSearch The search criteria for retrieving teams.
 * @param teamsPagination The pagination criteria for retrieving teams.
 * @returns A promise that resolves to the requested page of teams.
 * @throws AppError with status 404 if no result of this edition is available.
 * @throws An error if the timing data is unavailable or invalid.
 */
export async function selectTeams(
    editionYear: number,
    teamsFilter: teamsFilter,
    teamsSearch: teamsSearch,
    teamsPagination: teamsPagination,
): Promise<teamsWithPagination> {
    try {
        const { teams } = await selectEnrichedTeams(editionYear);
        const matchingTeams = applySearch(applyFilter(teams, teamsFilter), teamsSearch);

        return paginate(matchingTeams, teamsPagination);
    } catch (error) {
        throw toServiceError(error);
    }
}

/**
 * Get the count of teams matching the specified criteria.
 * @param editionYear The year of the edition.
 * @param teamsFilter The filter criteria for retrieving teams.
 * @param teamsSearch The search criteria for retrieving teams.
 * @returns A promise that resolves to the count of teams matching the specified criteria.
 * @throws AppError with status 404 if no result of this edition is available.
 * @throws An error if the timing data is unavailable or invalid.
 */
export async function selectTeamsCount(
    editionYear: number,
    teamsFilter: teamsFilter,
    teamsSearch: teamsSearch,
): Promise<number> {
    try {
        const { teams } = await selectEnrichedTeams(editionYear);

        return applySearch(applyFilter(teams, teamsFilter), teamsSearch).length;
    } catch (error) {
        throw toServiceError(error);
    }
}

/**
 * Get the teams matching the specified criteria with all their laps.
 * @param editionYear The year of the edition.
 * @param teamsFilter The filter criteria for retrieving teams.
 * @param teamsSearch The search criteria for retrieving teams.
 * @param teamsPagination The pagination criteria for retrieving teams.
 * @returns A promise that resolves to the requested page of teams with their laps.
 * @throws AppError with status 404 if no result of this edition is available.
 * @throws An error if the timing data is unavailable or invalid.
 */
export async function selectTeamsLaps(
    editionYear: number,
    teamsFilter: teamsFilter,
    teamsSearch: teamsSearch,
    teamsPagination: teamsPagination,
): Promise<teamWithLapsWithPagination> {
    try {
        const { snapshot, teams } = await selectEnrichedTeams(editionYear);
        const matchingTeams = applySearch(applyFilter(teams, teamsFilter), teamsSearch);
        const page = paginate(matchingTeams, teamsPagination);

        return {
            data: page.data.map((pageTeam) => attachLaps(pageTeam, snapshot)),
            pagination: page.pagination,
        };
    } catch (error) {
        throw toServiceError(error);
    }
}

/**
 * Get a single team with all its laps.
 * @param editionYear The year of the edition.
 * @param dossard The dossard of the team.
 * @returns A promise that resolves to the team with its laps.
 * @throws AppError with status 404 if no result of this edition is available or if no team wears this dossard.
 */
export async function selectTeamByDossard(editionYear: number, dossard: string): Promise<teamWithLaps> {
    try {
        const { snapshot, teams } = await selectEnrichedTeams(editionYear);
        const normalizedDossard = normalizeText(dossard);
        const requestedTeam = teams.find((candidate) => normalizeText(candidate.dossard) === normalizedDossard);

        if (!requestedTeam) {
            throw new AppError("Team not found", 404);
        }

        return attachLaps(requestedTeam, snapshot);
    } catch (error) {
        throw toServiceError(error);
    }
}

/**
 * Get an overview of an edition: when its results were read, the length of a lap and the races.
 * @param editionYear The year of the edition.
 * @returns A promise that resolves to the overview of the edition.
 * @throws AppError with status 404 if no result of this edition is available.
 * @throws An error if the timing data is unavailable or invalid.
 */
export async function selectTeamsOverview(editionYear: number): Promise<teamsOverview> {
    try {
        const { snapshot, teams } = await selectEnrichedTeams(editionYear);

        return {
            fetchedAt: snapshot.fetchedAt,
            lapLengthKm: computeLapLengthKm(teams),
            races: snapshot.races.map((race) => ({
                ...race,
                teamsCount: teams.filter((candidate) => candidate.race === race.id).length,
            })),
        };
    } catch (error) {
        throw toServiceError(error);
    }
}



/*======*/
/* SAVE */
/*======*/
/**
 * Save the live results in the database: they stay available when the timing system does not respond,
 * and become the history of the edition once it is over.
 *
 * Nothing is written while the results did not change since the last save.
 * @throws An error if the timing data or the database is unavailable.
 */
export async function saveLiveResults(): Promise<void> {
    try {
        const snapshot = await LiveRepository.selectSnapshot();
        if (snapshot === lastSavedLiveSnapshot) {
            return;
        }

        await EditionsService.insertLiveEdition();
        await DatabaseRepository.upsertSnapshot(AppConfig.event_year, snapshot);

        /* Recorded last: the saved results are read again only once they are complete */
        await EditionsService.updateLiveEditionResultsFetchedAt(snapshot.fetchedAt);

        lastSavedLiveSnapshot = snapshot;
    } catch (error) {
        throw toServiceError(error);
    }
}



/*=========*/
/* HELPERS */
/*=========*/
function toServiceError(error: unknown): unknown {
    return error instanceof ZodError ? new AppError("Failed to parse teams", 500) : error;
}

/*-----------*/
/* Snapshots */
/*-----------*/
/**
 * Retrieves the results of an edition: the live edition from the timing system, the past editions from the database.
 */
async function selectSnapshot(editionYear: number): Promise<teamsSnapshot> {
    if (editionYear !== AppConfig.event_year) {
        return selectStoredSnapshot(editionYear);
    }

    return selectLiveSnapshot();
}

/**
 * Retrieves the live results from the timing system, or the last saved ones when it does not respond.
 *
 * Without saved results, the error of the timing system is kept: it tells the client to retry later.
 */
async function selectLiveSnapshot(): Promise<teamsSnapshot> {
    try {
        return await LiveRepository.selectSnapshot();
    } catch (liveError) {
        return selectStoredSnapshot(AppConfig.event_year).catch(() => { throw liveError; });
    }
}

/**
 * Retrieves the results of an edition saved in the database.
 * @throws AppError with status 404 if no result of this edition is saved.
 */
async function selectStoredSnapshot(editionYear: number): Promise<teamsSnapshot> {
    const storedEdition = await EditionsService.selectStoredEditionWithResults(editionYear);

    return DatabaseRepository.selectSnapshot(editionYear, storedEdition.resultsFetchedAt);
}

/*------------*/
/* Enrichment */
/*------------*/
/**
 * Retrieves every team of an edition completed with the statistics computed from its laps.
 */
async function selectEnrichedTeams(editionYear: number): Promise<{ snapshot: teamsSnapshot; teams: team[] }> {
    const snapshot = await selectSnapshot(editionYear);

    const knownTeams = enrichedTeamsBySnapshot.get(snapshot);
    if (knownTeams) {
        return { snapshot, teams: knownTeams };
    }

    const teams = enrichTeams(snapshot);
    enrichedTeamsBySnapshot.set(snapshot, teams);

    return { snapshot, teams };
}

function enrichTeams(snapshot: teamsSnapshot): team[] {
    const raceStartById = new Map(snapshot.races.map((race) => [race.id, race.startAt]));

    const teams = snapshot.teams.map((ranking) => {
        const laps = snapshot.lapsByPidTeam.get(ranking.pidTeam) ?? [];

        return buildTeam(ranking, laps, raceStartById.get(ranking.race) ?? null);
    });

    return teamSchema.array().parse(teams);
}

function buildTeam(ranking: teamRanking, laps: lap[], raceStartAt: Date | null): team {
    const lastLap = laps.length > 0 ? laps[laps.length - 1] : null;
    const knownLapTimes = laps
        .map((completedLap) => completedLap.lapTimeMs)
        .filter((lapTimeMs): lapTimeMs is number => lapTimeMs !== null);

    return {
        ...ranking,
        lastPassageAt: resolveLastPassageAt(ranking, lastLap, laps.length, raceStartAt),
        lastLapTimeMs: lastLap?.lapTimeMs ?? null,
        bestLapTimeMs: knownLapTimes.length > 0 ? Math.min(...knownLapTimes) : null,
    };
}

/**
 * Finds when a team last crossed the line.
 *
 * The laps give the exact passage. When they are late on the ranking, the passage is deduced from the
 * total race time of the team, which is only precise to the second but always up to date.
 */
function resolveLastPassageAt(
    ranking: teamRanking,
    lastLap: lap | null,
    lapsCount: number,
    raceStartAt: Date | null,
): Date | null {
    const areLapsUpToDate = lapsCount >= ranking.lapsCount;
    if (lastLap && areLapsUpToDate) {
        return lastLap.passageAt;
    }

    if (raceStartAt && ranking.lapsCount > 0) {
        return new Date(raceStartAt.getTime() + ranking.totalTimeMs);
    }

    return lastLap?.passageAt ?? null;
}

function attachLaps(teamWithoutLaps: team, snapshot: teamsSnapshot): teamWithLaps {
    return {
        ...teamWithoutLaps,
        laps: snapshot.lapsByPidTeam.get(teamWithoutLaps.pidTeam) ?? [],
    };
}

function computeLapLengthKm(teams: team[]): number | null {
    const teamWithLaps = teams.find((candidate) => candidate.lapsCount > 0);
    if (!teamWithLaps) {
        return null;
    }

    return Math.round((teamWithLaps.distanceKm / teamWithLaps.lapsCount) * LAP_LENGTH_DECIMALS) / LAP_LENGTH_DECIMALS;
}

/*--------*/
/* Filter */
/*--------*/
function applyFilter(teams: team[], teamsFilter: teamsFilter): team[] {
    if (!teamsFilter) {
        return teams;
    }

    const predicates = [...buildTextPredicates(teamsFilter), ...buildMinimumPredicates(teamsFilter)];
    if (predicates.length === 0) {
        return teams;
    }

    return teams.filter((candidate) => predicates.every((predicate) => predicate(candidate)));
}

function buildTextPredicates(teamsFilter: definedTeamsFilter): teamPredicate[] {
    const requestedKeys = (Object.keys(TEXT_FILTER_READERS) as textFilterKey[]).filter((key) => teamsFilter[key] !== undefined);

    return requestedKeys.map((key) => {
        const expectedText = normalizeText(teamsFilter[key] as string);

        return (candidate: team) => normalizeText(TEXT_FILTER_READERS[key](candidate) ?? "") === expectedText;
    });
}

function buildMinimumPredicates(teamsFilter: definedTeamsFilter): teamPredicate[] {
    const requestedKeys = (Object.keys(MINIMUM_FILTER_READERS) as minimumFilterKey[]).filter((key) => teamsFilter[key] !== undefined);

    return requestedKeys.map((key) => {
        const minimum = teamsFilter[key] as number;

        return (candidate: team) => MINIMUM_FILTER_READERS[key](candidate) >= minimum;
    });
}

/*--------*/
/* Search */
/*--------*/
function applySearch(teams: team[], teamsSearch: teamsSearch): team[] {
    const query = normalizeText(teamsSearch?.search ?? "");
    if (query === "") {
        return teams;
    }

    return teams.filter((candidate) => matchesSearch(candidate, query));
}

/**
 * Tells whether a team matches what the user typed: the beginning of its dossard, its name (typos tolerated),
 * its country code or a part of its category.
 */
function matchesSearch(candidate: team, query: string): boolean {
    const matchesDossardOrName = normalizeText(candidate.dossard).startsWith(query) || matchesFuzzily(candidate.teamName, query);

    /* Digits alone are a dossard being typed: matching the categories ("12h ...") would bury it under a whole race */
    if (matchesDossardOrName || NUMERIC_QUERY_PATTERN.test(query)) {
        return matchesDossardOrName;
    }

    return normalizeText(candidate.nationalityCode ?? "") === query
        || normalizeText(candidate.category).includes(query);
}
