import type { editionYear } from '../editions/editions.types';

import { Request, Response, NextFunction } from 'express';
import { eventInternalToExternalSchema } from './event.schema';
import { editionYearExternalToInternalSchema } from '../editions/editions.schema';

import * as Service from './event.service';

/*========*/
/* SELECT */
/*========*/
/**
 * Get an edition of the event.
 * @param req.body.validatedData The validated year of the edition.
 * @param res The response object.
 * @param next The next middleware function.
 */
export const selectEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { year }: editionYear = editionYearExternalToInternalSchema.parse(req.body.validatedData);

        const response = await Service.selectEvent(year);
        const parsedResponse = eventInternalToExternalSchema.parse(response);

        res.status(200).json(parsedResponse);
    } catch (error) {
        next(error);
    }
};
