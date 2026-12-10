import type { UserSafe } from '../auth/auth.types';
import type { favoriteDossard } from './favorites.types';

import { Request, Response, NextFunction } from 'express';
import { favoriteDossardExternalToInternalSchema, favoritesInternalToExternalSchema } from './favorites.schema';

import * as Service from './favorites.service';

/*========*/
/* SELECT */
/*========*/
/**
 * Get the favorite teams of the authenticated user.
 * @param req.body.user The authenticated user.
 * @param res The response object.
 * @param next The next middleware function.
 */
export const selectFavorites = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user: UserSafe = req.body.user;

        const response = await Service.selectFavorites(user.id);
        const parsedResponse = favoritesInternalToExternalSchema.parse(response);

        res.status(200).json(parsedResponse);
    } catch (error) {
        next(error);
    }
};

/*========*/
/* INSERT */
/*========*/
/**
 * Add a team to the favorites of the authenticated user.
 * @param req.body.user The authenticated user.
 * @param req.body.validatedData The validated dossard of the team.
 * @param res The response object.
 * @param next The next middleware function.
 */
export const insertFavorite = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user: UserSafe = req.body.user;
        const { dossard }: favoriteDossard = favoriteDossardExternalToInternalSchema.parse(req.body.validatedData);

        await Service.insertFavorite(user.id, dossard);

        res.status(204).send();
    } catch (error) {
        next(error);
    }
};

/*========*/
/* DELETE */
/*========*/
/**
 * Remove a team from the favorites of the authenticated user.
 * @param req.body.user The authenticated user.
 * @param req.body.validatedData The validated dossard of the team.
 * @param res The response object.
 * @param next The next middleware function.
 */
export const deleteFavorite = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user: UserSafe = req.body.user;
        const { dossard }: favoriteDossard = favoriteDossardExternalToInternalSchema.parse(req.body.validatedData);

        await Service.deleteFavorite(user.id, dossard);

        res.status(204).send();
    } catch (error) {
        next(error);
    }
};
