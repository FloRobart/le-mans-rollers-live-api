import { Request, Response, NextFunction } from 'express';
import { eventInternalToExternalSchema } from './event.schema';

import * as Service from './event.service';

/*========*/
/* SELECT */
/*========*/
/**
 * Get the event.
 * @param _req The request object.
 * @param res The response object.
 * @param next The next middleware function.
 */
export const selectEvent = async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const response = await Service.selectEvent();
        const parsedResponse = eventInternalToExternalSchema.parse(response);

        res.status(200).json(parsedResponse);
    } catch (error) {
        next(error);
    }
};
