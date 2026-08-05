import type { teamsFilter, teamsPagination, teamsSearch } from './teams.types';

import { Request, Response, NextFunction } from 'express';
import { teamsFilterExternalToInternalSchema, teamsPaginationExternalToInternalSchema, teamsSearchExternalToInternalSchema, teamsWithPaginationInternalToExternalSchema } from './schemas/teams.external.schema';

import * as Service from './teams.service';

/*========*/
/* SELECT */
/*========*/
/**
 * Get all team results.
 * @param req.body.user The user object containing the user ID.
 * @param res The response object.
 * @param next The next middleware function.
 */
export const selectTeams = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const filter: teamsFilter = teamsFilterExternalToInternalSchema.parse(req.body.validatedData);
        const search: teamsSearch = teamsSearchExternalToInternalSchema.parse(req.body.validatedData);
        const pagination: teamsPagination = teamsPaginationExternalToInternalSchema.parse(req.body.validatedData);

        const response = await Service.selectTeams(filter, search, pagination);
        const parsedResponse = teamsWithPaginationInternalToExternalSchema.parse(response);

        res.status(200).json(parsedResponse);
    } catch (error) {
        next(error);
    }
};

/**
 * Get the count of teams matching the specified criteria.
 * @param req.body.user The user object containing the user ID.
 * @param res The response object.
 * @param next The next middleware function.
 */
export const selectTeamsCount = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const resultsFilter: teamsFilter = teamsFilterExternalToInternalSchema.parse(req.body.validatedData);
        const resultsSearch: teamsSearch = teamsSearchExternalToInternalSchema.parse(req.body.validatedData);

        const response = await Service.selectTeamsCount(resultsFilter, resultsSearch);
        res.status(200).json({ count: response });
    } catch (error) {
        next(error);
    }
};

export const selectTeamsLaps = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const filter: teamsFilter = teamsFilterExternalToInternalSchema.parse(req.body.validatedData);
        const search: teamsSearch = teamsSearchExternalToInternalSchema.parse(req.body.validatedData);
        const pagination: teamsPagination = teamsPaginationExternalToInternalSchema.parse(req.body.validatedData);

        const response = await Service.selectTeamsLaps(filter, search, pagination);
        res.status(200).json(response);
    } catch (error) {
        next(error);
    }
};
