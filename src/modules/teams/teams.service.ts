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
import { AppError } from "../../core/models/AppError.model";
import { paginate } from "../../core/utils/pagination";
import { matchesFuzzily, normalizeText } from "../../core/utils/text_search";
import { createTeamsRepository, type TeamsRepository } from "./repositories/teams.repository";
import { teamSchema } from "./schemas/teams.internal.schema";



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

const Repository: TeamsRepository = createTeamsRepository();

/* Computing the statistics of every team is costly: it is done only once for each snapshot of the event */
let lastEnrichment: { snapshot: teamsSnapshot; teams: team[] } | null = null;



/*========*/
/* SELECT */
/*========*/
/**
 * Get the teams matching the specified criteria, in the order of the ranking.
 * @param teamsFilter The filter criteria for retrieving teams.
 * @param teamsSearch The search criteria for retrieving teams.
 * @param teamsPagination The pagination criteria for retrieving teams.
 * @returns A promise that resolves to the requested page of teams.
 * @throws An error if the timing data is unavailable or invalid.
 */
export async function selectTeams(
    teamsFilter: teamsFilter,
    teamsSearch: teamsSearch,
    teamsPagination: teamsPagination,
): Promise<teamsWithPagination> {
    try {
        const { teams } = await selectEnrichedTeams();
        const matchingTeams = applySearch(applyFilter(teams, teamsFilter), teamsSearch);

        return paginate(matchingTeams, teamsPagination);
    } catch (error) {
        throw toServiceError(error);
    }
}

/**
 * Get the count of teams matching the specified criteria.
 * @param teamsFilter The filter criteria for retrieving teams.
 * @param teamsSearch The search criteria for retrieving teams.
 * @returns A promise that resolves to the count of teams matching the specified criteria.
 * @throws An error if the timing data is unavailable or invalid.
 */
export async function selectTeamsCount(
    teamsFilter: teamsFilter,
    teamsSearch: teamsSearch,
): Promise<number> {
    try {
        const { teams } = await selectEnrichedTeams();

        return applySearch(applyFilter(teams, teamsFilter), teamsSearch).length;
    } catch (error) {
        throw toServiceError(error);
    }
}

/**
 * Get the teams matching the specified criteria with all their laps.
 * @param teamsFilter The filter criteria for retrieving teams.
 * @param teamsSearch The search criteria for retrieving teams.
 * @param teamsPagination The pagination criteria for retrieving teams.
 * @returns A promise that resolves to the requested page of teams with their laps.
 * @throws An error if the timing data is unavailable or invalid.
 */
export async function selectTeamsLaps(
    teamsFilter: teamsFilter,
    teamsSearch: teamsSearch,
    teamsPagination: teamsPagination,
): Promise<teamWithLapsWithPagination> {
    try {
        const { snapshot, teams } = await selectEnrichedTeams();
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
 * @param dossard The dossard of the team.
 * @returns A promise that resolves to the team with its laps.
 * @throws AppError with status 404 if no team wears this dossard.
 */
export async function selectTeamByDossard(dossard: string): Promise<teamWithLaps> {
    try {
        const { snapshot, teams } = await selectEnrichedTeams();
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
 * Get an overview of the event: when the data was read, the length of a lap and the races.
 * @returns A promise that resolves to the overview of the event.
 * @throws An error if the timing data is unavailable or invalid.
 */
export async function selectTeamsOverview(): Promise<teamsOverview> {
    try {
        const { snapshot, teams } = await selectEnrichedTeams();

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



/*=========*/
/* HELPERS */
/*=========*/
function toServiceError(error: unknown): unknown {
    return error instanceof ZodError ? new AppError("Failed to parse teams", 500) : error;
}

/*------------*/
/* Enrichment */
/*------------*/
/**
 * Retrieves every team of the event completed with the statistics computed from its laps.
 */
async function selectEnrichedTeams(): Promise<{ snapshot: teamsSnapshot; teams: team[] }> {
    const snapshot = await Repository.selectSnapshot();
    if (lastEnrichment?.snapshot === snapshot) {
        return lastEnrichment;
    }

    const raceStartById = new Map(snapshot.races.map((race) => [race.id, race.startAt]));

    const teams = snapshot.teams.map((ranking) => {
        const laps = snapshot.lapsByPidTeam.get(ranking.pidTeam) ?? [];

        return buildTeam(ranking, laps, raceStartById.get(ranking.race) ?? null);
    });

    lastEnrichment = { snapshot, teams: teamSchema.array().parse(teams) };

    return lastEnrichment;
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
