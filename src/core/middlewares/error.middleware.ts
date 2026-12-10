import { Request, Response, NextFunction } from 'express';
import * as logger from '../utils/logger';
import { AppError } from '../models/AppError.model';



/**
 * Middleware to handle errors.
 *
 * Only the message of an AppError is sent to the client: the details of an unexpected error stay in the logs.
 * @param error Error object
 * @param _req Request
 * @param res Response
 * @param _next NextFunction
 */
export const errorHandler = (
    error: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction
) => {
    const appError = toAppError(error);

    if (appError.httpStatus >= 500) {
        logger.error(error instanceof Error ? error.stack : error);
    } else {
        logger.warning(appError.message);
    }

    res.status(appError.httpStatus).json({ error: appError.message });
};

/**
 * Converts any error into an error that is safe to send to the client.
 * @param error The error caught by Express.
 * @returns The original AppError, or a generic one hiding the details of the error.
 */
function toAppError(error: unknown): AppError {
    if (error instanceof AppError) {
        return error;
    }

    /* Errors raised by Express itself (invalid JSON body, payload too large...) carry the status to answer with */
    const status = (error as { status?: unknown } | null)?.status;
    if (typeof status === 'number' && status >= 400 && status < 500) {
        return new AppError("Bad Request", status);
    }

    return new AppError("Internal Server Error", 500);
}
