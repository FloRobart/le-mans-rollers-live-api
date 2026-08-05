import type {
    team,
    teamsFilter,
    teamsPagination,
    teamsSearch,
    teamsWithPagination,
} from "./teams.types";

import { ZodError } from "zod";
import { AppError } from "../../core/models/AppError.model";
import { TeamsMockRepository } from "./repositories/teams.mock.repository";
import { teamSchema, teamsWithPaginationSchema, teamWithLapsSchema } from "./schemas/teams.internal.schema";
import { teamWithLapsWithPaginationInternalToExternalSchema } from "./schemas/teams.external.schema";

const Repository = new TeamsMockRepository();

/*========*/
/* SELECT */
/*========*/
/**
 * Get all team results.
 * @param teamsFilter The filter criteria for retrieving teams.
 * @param teamsSearch The search criteria for retrieving teams.
 * @param teamsPagination The pagination criteria for retrieving teams.
 * @returns A promise that resolves to the list of teams matching the specified criteria.
 * @throws An error if the operation fails or if the input data is invalid.
 */
export async function selectTeams(
    teamsFilter: teamsFilter,
    teamsSearch: teamsSearch,
    teamsPagination: teamsPagination,
): Promise<teamsWithPagination> {
    try {
        /* Get all teams from the repository */
        const response = await Repository.selectTeams(teamsFilter, teamsSearch, teamsPagination);
        const count = await Repository.selectTeamsCount(teamsFilter, teamsSearch);

        const parsedResponse = teamSchema.array().parse(response);

        const page = teamsPagination?.page ?? 1;
        const limit = teamsPagination?.limit ?? (count > 0 ? count : 0);
        const totalPages = limit > 0 ? Math.ceil(count / limit) : 0;

        return {
            data: parsedResponse,
            pagination: {
                page: page,
                limit: limit,
                totalItems: count,
                totalPages: totalPages,
                hasNextPage: page < totalPages,
                hasPreviousPage: page > 1,
            },
        };
    } catch (error) {
        throw error instanceof ZodError ? new AppError("Failed to parse operations", 500) : error;
    }
}

/**
 * Get the count of teams matching the specified criteria.
 * @param teamsFilter The filter criteria for retrieving teams.
 * @param teamsSearch The search criteria for retrieving teams.
 * @returns A promise that resolves to the count of teams matching the specified criteria.
 * @throws An error if the operation fails or if the input data is invalid.
 */
export async function selectTeamsCount(
    teamsFilter: teamsFilter,
    teamsSearch: teamsSearch,
): Promise<number> {
    try {
        /* Get the count of teams from the repository */
        const count = await Repository.selectTeamsCount(teamsFilter, teamsSearch);

        return count;
    } catch (error) {
        throw error instanceof ZodError ? new AppError("Failed to parse operations", 500) : error;
    }
}

export async function selectTeamsLaps(
    teamsFilter: teamsFilter,
    teamsSearch: teamsSearch,
    teamsPagination: teamsPagination,
): Promise<teamsWithPagination> {
    try {
        /* Get the laps for a specific team from the repository */
        const response = await Repository.selectTeamsLaps(
            teamsFilter,
            teamsSearch,
            teamsPagination,
        );
        const count = await Repository.selectTeamsCount(teamsFilter, teamsSearch);

        const parsedResponse = teamWithLapsSchema.array().parse(response);

        const page = teamsPagination?.page ?? 1;
        const limit = teamsPagination?.limit ?? (count > 0 ? count : 0);
        const totalPages = limit > 0 ? Math.ceil(count / limit) : 0;

        return teamWithLapsWithPaginationInternalToExternalSchema.parse({
            data: parsedResponse,
            pagination: {
                page: page,
                limit: limit,
                totalItems: count,
                totalPages: totalPages,
                hasNextPage: page < totalPages,
                hasPreviousPage: page > 1,
            },
        });
    } catch (error) {
        console.debug("Error in selectTeamsLaps:", error);
        throw error instanceof ZodError ? new AppError("Failed to parse operations", 500) : error;
    }
}
