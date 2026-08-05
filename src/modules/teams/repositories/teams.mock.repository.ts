import type {
    lap,
    team,
    teamsFilter,
    teamsPagination,
    teamsSearch,
    teamWithLaps,
} from "../teams.types";

import fs from "fs";
import path from "path";
import { lapMockToInternalSchema, teamMockToInternalSchema } from "../schemas/teams.mock.schema";
import { TeamsRepository } from "./teams.repository";
import levenshtein from "tiny-levenshtein";
import { teamWithLapsSchema } from "../schemas/teams.internal.schema";

export class TeamsMockRepository implements TeamsRepository {
    private datas: team[] = [];
    private datasLaps: { [pid: string]: lap[] } = {};

    constructor() {
        /* Teams */
        const data = fs.readFileSync(
            path.join(__dirname, "../../../../datas/teams.mock.test.json"),
            "utf-8",
        );
        const parsedData = JSON.parse(data);
        for (const key in parsedData.data) {
            this.datas.push(
                ...teamMockToInternalSchema.array().parse(parsedData.data[key]),
            );
        }

        /* Laps */
        const dataLaps = fs.readFileSync(
            path.join(__dirname, "../../../../datas/teams_laps.mock.test.json"),
            "utf-8",
        );
        const parsedDataLaps = JSON.parse(dataLaps);
        for (const completeKey in parsedDataLaps.data) {
            const dossard = completeKey.split("_")[1].split("///")[0];

            this.datasLaps[dossard] = lapMockToInternalSchema.array().parse(parsedDataLaps.data[completeKey]);
        }

        console.debug("DATA LAPS :", this.datasLaps);
    }

    async selectTeams(
        teamsFilter: teamsFilter,
        teamsSearch: teamsSearch,
        teamsPagination: teamsPagination,
    ): Promise<team[]> {
        const filteredTeams = this.buildFilteredTeams(teamsFilter, teamsSearch);

        return this.applyPagination(filteredTeams, teamsPagination);
    }

    async selectTeamsCount(
        teamsFilter: teamsFilter,
        teamsSearch: teamsSearch,
    ): Promise<number> {
        const filteredTeams = this.buildFilteredTeams(teamsFilter, teamsSearch);

        return filteredTeams.length;
    }

    async selectTeamsLaps(
        teamsFilter: teamsFilter,
        teamsSearch: teamsSearch,
        teamsPagination: teamsPagination,
    ): Promise<teamWithLaps[]> {
        const filteredTeams = this.buildFilteredTeams(teamsFilter, teamsSearch);
        const paginatedTeams = this.applyPagination(filteredTeams, teamsPagination);
        const paginatedTeamsWithLaps: teamWithLaps[] = paginatedTeams.map((team) => ({
            ...team,
            laps: [],
        }));

        for (const team of paginatedTeamsWithLaps) {
            const laps = this.datasLaps[team.dossard] || [];
            team.laps = laps;
        }

        return teamWithLapsSchema.array().parse(paginatedTeamsWithLaps);
    }

    /*=========*/
    /* HELPERS */
    /*=========*/
    private normalizeText(value: string): string {
        return value.trim().toLowerCase();
    }

    private normalizeNationality(value: string): string {
        const normalizedValue = value.trim().toLowerCase();
        const lastSegment = normalizedValue.split("/").pop();

        if (!lastSegment) {
            return normalizedValue;
        }

        return lastSegment.replace(".png", "");
    }

    private buildFilteredTeams(
        teamsFilter: teamsFilter,
        teamsSearch: teamsSearch,
    ): team[] {
        const filteredTeams = this.applyFilters(this.datas, teamsFilter);

        return this.applySearch(filteredTeams, teamsSearch);
    }

    private applyFilters(data: team[], teamsFilter: teamsFilter): team[] {
        const filters: Array<(current: team[]) => team[]> = [];

        if (teamsFilter?.dossard !== undefined) {
            const value = teamsFilter.dossard;

            filters.push((current) => {
                return current.filter(
                    (candidate) => this.normalizeText(candidate.dossard) === this.normalizeText(value),
                );
            });
        }

        if (teamsFilter?.teamName !== undefined) {
            const value = teamsFilter.teamName;

            filters.push((current) => {
                return current.filter(
                    (candidate) =>
                        this.normalizeText(candidate.teamName) === this.normalizeText(value),
                );
            });
        }

        if (teamsFilter?.nationality !== undefined) {
            const value = teamsFilter.nationality;

            filters.push((current) => {
                return current.filter((candidate) => {
                    return this.normalizeNationality(candidate.nationalityImage).includes(
                        this.normalizeText(value),
                    );
                });
            });
        }

        if (teamsFilter?.minDistance !== undefined) {
            const value = teamsFilter.minDistance;

            filters.push((current) => {
                return current.filter((candidate) => candidate.distance >= value);
            });
        }

        if (teamsFilter?.minAverageSpeed !== undefined) {
            const value = teamsFilter.minAverageSpeed;

            filters.push((current) => {
                return current.filter((candidate) => candidate.averageSpeed >= value);
            });
        }

        if (teamsFilter?.category !== undefined) {
            const value = teamsFilter.category;

            filters.push((current) => {
                return current.filter(
                    (candidate) => this.normalizeText(candidate.category) === this.normalizeText(value),
                );
            });
        }

        if (teamsFilter?.minLapsCount !== undefined) {
            const value = teamsFilter.minLapsCount;

            filters.push((current) => {
                return current.filter((candidate) => candidate.lapsCount >= value);
            });
        }

        return filters.reduce((current, applyFilter) => applyFilter(current), data);
    }

    private applySearch(data: team[], teamsSearch: teamsSearch): team[] {
        const searchValue = teamsSearch?.search?.trim();

        if (!searchValue) {
            return data;
        }

        const normalizedSearch = this.normalizeText(searchValue);

        return data.filter((candidate) => {
            return (
                this.normalizeText(candidate.teamName).includes(normalizedSearch) ||
                this.normalizeNationality(candidate.nationalityImage).includes(normalizedSearch) ||
                this.normalizeText(candidate.category).includes(normalizedSearch) ||
                this.normalizeText(candidate.dossard).includes(normalizedSearch) ||
                levenshtein(this.normalizeText(candidate.teamName), normalizedSearch) <= 2 ||
                levenshtein(this.normalizeNationality(candidate.nationalityImage), normalizedSearch) <= 2 ||
                levenshtein(this.normalizeText(candidate.category), normalizedSearch) <= 2 ||
                levenshtein(this.normalizeText(candidate.dossard), normalizedSearch) <= 2
            );
        });
    }

    private applyPagination(data: team[], teamsPagination: teamsPagination): team[] {
        const page = teamsPagination?.page ?? 1;
        const limit = teamsPagination?.limit ?? data.length;

        if (limit <= 0) {
            return [];
        }

        const startIndex = (page - 1) * limit;

        return data.slice(startIndex, startIndex + limit);
    }
}
