import { Request, Response, NextFunction } from 'express';
import { editionsInternalToExternalSchema } from './editions.schema';

import * as Service from './editions.service';

/*========*/
/* SELECT */
/*========*/
/**
 * Get the editions whose results can be displayed.
 * @param _req The request object.
 * @param res The response object.
 * @param next The next middleware function.
 */
export const selectEditions = async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const response = await Service.selectEditions();
        const parsedResponse = editionsInternalToExternalSchema.parse(response);

        res.status(200).json(parsedResponse);
    } catch (error) {
        next(error);
    }
};
