import type { liveEditionExternal, liveEditionSettings, raceresultEvent } from './live_edition.types';

import { Request, Response, NextFunction } from 'express';
import {
    liveEditionExternalSchema,
    liveEditionSettingsExternalToInternalSchema,
    raceresultEventExternalToInternalSchema,
    raceresultListsExternalSchema,
} from './live_edition.schema';

import * as TeamsService from '../teams/teams.service';
import * as Service from './live_edition.service';

/*========*/
/* SELECT */
/*========*/
/**
 * Get the settings of the live edition.
 * @param _req The request object.
 * @param res The response object.
 * @param next The next middleware function.
 */
export const selectLiveEdition = async (_req: Request, res: Response, next: NextFunction) => {
    try {
        res.status(200).json(await buildLiveEditionResponse());
    } catch (error) {
        next(error);
    }
};

/**
 * Get the RaceResult lists of an event from its number.
 * @param req.body.validatedData The validated number of the event.
 * @param res The response object.
 * @param next The next middleware function.
 */
export const selectRaceresultLists = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { eventNumber }: raceresultEvent = raceresultEventExternalToInternalSchema.parse(req.body.validatedData);

        const response = await Service.selectRaceresultLists(eventNumber);

        res.status(200).json(raceresultListsExternalSchema.parse(response));
    } catch (error) {
        next(error);
    }
};

/*========*/
/* UPDATE */
/*========*/
/**
 * Change the settings of the live edition.
 * @param req.body.validatedData The validated settings.
 * @param res The response object.
 * @param next The next middleware function.
 */
export const updateLiveEdition = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const settings: liveEditionSettings = liveEditionSettingsExternalToInternalSchema.parse(req.body.validatedData);

        await Service.updateLiveEdition(settings);

        res.status(200).json(await buildLiveEditionResponse());
    } catch (error) {
        next(error);
    }
};

/**
 * Completes the settings with what the timing system provides: a wrong address is visible at once.
 */
async function buildLiveEditionResponse(): Promise<liveEditionExternal> {
    const timingStatus = await TeamsService.selectLiveTimingStatus();

    return liveEditionExternalSchema.parse({ ...Service.getLiveEdition(), ...timingStatus });
}
