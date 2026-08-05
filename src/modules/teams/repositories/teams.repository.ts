import type { team, teamsFilter, teamsPagination, teamsSearch, teamWithLaps } from "../teams.types";

/**
 * Repository interface for managing team data.
 */
export interface TeamsRepository {
    /**
     * Retrieves a list of teams based on the provided filter, search, and pagination criteria.
     * @param teamsFilter
     * @param teamsSearch
     * @param teamsPagination
     * @returns A promise that resolves to an array of teams matching the specified criteria.
     */
    selectTeams(
        teamsFilter: teamsFilter,
        teamsSearch: teamsSearch,
        teamsPagination: teamsPagination,
    ): Promise<team[]>;

    /**
     * Retrieves the count of teams based on the provided filter, search, and pagination criteria.
     * @param teamsFilter
     * @param teamsSearch
     * @param teamsPagination
     * @returns A promise that resolves to the count of teams matching the specified criteria.
     */
    selectTeamsCount(teamsFilter: teamsFilter, teamsSearch: teamsSearch): Promise<number>;

    /**
     * Retrieves a list of teams along with their laps based on the provided filter, search, and pagination criteria.
     * @param teamsFilter
     * @param teamsSearch
     * @param teamsPagination
     * @returns A promise that resolves to an array of teams with their laps matching the specified criteria.
     */
    selectTeamsLaps(
        teamsFilter: teamsFilter,
        teamsSearch: teamsSearch,
        teamsPagination: teamsPagination,
    ): Promise<teamWithLaps[]>;
}
