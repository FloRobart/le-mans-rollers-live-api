import type { editionYear } from '../editions/editions.types';
import type { teamDossard, teamsFilter, teamsPagination, teamsSearch } from './teams.types';

import { Request, Response, NextFunction } from 'express';
import {
    teamDossardExternalToInternalSchema,
    teamsFilterExternalToInternalSchema,
    teamsPaginationExternalToInternalSchema,
    teamsSearchExternalToInternalSchema,
    teamsWithPaginationInternalToExternalSchema,
    teamWithLapsInternalToExternalSchema,
    teamWithLapsWithPaginationInternalToExternalSchema,
} from './schemas/teams.external.schema';
import { editionYearExternalToInternalSchema } from '../editions/editions.schema';

import * as Service from './teams.service';

/*========*/
/* SELECT */
/*========*/
/**
 * Get the teams matching the specified criteria.
 * @param req.body.validatedData The validated year of the edition, filter, search and pagination criteria.
 * @param res The response object.
 * @param next The next middleware function.
 */
export const selectTeams = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { year }: editionYear = editionYearExternalToInternalSchema.parse(req.body.validatedData);
        const filter: teamsFilter = teamsFilterExternalToInternalSchema.parse(req.body.validatedData);
        const search: teamsSearch = teamsSearchExternalToInternalSchema.parse(req.body.validatedData);
        const pagination: teamsPagination = teamsPaginationExternalToInternalSchema.parse(req.body.validatedData);

        const response = await Service.selectTeams(year, filter, search, pagination);
        const parsedResponse = teamsWithPaginationInternalToExternalSchema.parse(response);

        res.status(200).json(parsedResponse);
    } catch (error) {
        next(error);
    }
};

/**
 * Get the count of teams matching the specified criteria.
 * @param req.body.validatedData The validated year of the edition, filter and search criteria.
 * @param res The response object.
 * @param next The next middleware function.
 */
export const selectTeamsCount = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { year }: editionYear = editionYearExternalToInternalSchema.parse(req.body.validatedData);
        const filter: teamsFilter = teamsFilterExternalToInternalSchema.parse(req.body.validatedData);
        const search: teamsSearch = teamsSearchExternalToInternalSchema.parse(req.body.validatedData);

        const response = await Service.selectTeamsCount(year, filter, search);

        res.status(200).json({ count: response });
    } catch (error) {
        next(error);
    }
};

/**
 * Get the teams matching the specified criteria with all their laps.
 * @param req.body.validatedData The validated year of the edition, filter, search and pagination criteria.
 * @param res The response object.
 * @param next The next middleware function.
 */
export const selectTeamsLaps = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { year }: editionYear = editionYearExternalToInternalSchema.parse(req.body.validatedData);
        const filter: teamsFilter = teamsFilterExternalToInternalSchema.parse(req.body.validatedData);
        const search: teamsSearch = teamsSearchExternalToInternalSchema.parse(req.body.validatedData);
        const pagination: teamsPagination = teamsPaginationExternalToInternalSchema.parse(req.body.validatedData);

        const response = await Service.selectTeamsLaps(year, filter, search, pagination);
        const parsedResponse = teamWithLapsWithPaginationInternalToExternalSchema.parse(response);

        res.status(200).json(parsedResponse);
    } catch (error) {
        next(error);
    }
};

/**
 * Get a single team with all its laps.
 * @param req.body.validatedData The validated year of the edition and dossard of the team.
 * @param res The response object.
 * @param next The next middleware function.
 */
export const selectTeamByDossard = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { year }: editionYear = editionYearExternalToInternalSchema.parse(req.body.validatedData);
        const { dossard }: teamDossard = teamDossardExternalToInternalSchema.parse(req.body.validatedData);

        const response = await Service.selectTeamByDossard(year, dossard);
        const parsedResponse = teamWithLapsInternalToExternalSchema.parse(response);

        res.status(200).json(parsedResponse);
    } catch (error) {
        next(error);
    }
};
