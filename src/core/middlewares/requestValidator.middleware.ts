import { Request, Response, NextFunction } from "express";
import z, { ZodError, ZodType } from "zod";
import { AppError } from "../../core/models/AppError.model";
import * as logger from "../utils/logger";



/**
 * Generic middleware validating the body, the path parameters and the query of the request with Zod.
 *
 * Several validators can be chained on a route: the data validated by each of them is merged.
 * @param schema Zod schema used for the validation.
 * @returns Express middleware storing the validated data in req.body.validatedData.
 * @throws AppError with status 400 if the validation fails.
 */
export const requestValidator = (schema: ZodType) => (req: Request, _res: Response, next: NextFunction) => {
    try {
        const validatedData: z.infer<typeof schema> = schema.parse({...req.body, ...req.params, ...req.query});
        if (validatedData === null || !(typeof validatedData === "object")) {
            throw new AppError("Bad Request", 400);
        }

        req.body = { ...req.body, validatedData: { ...req.body?.validatedData, ...validatedData }};
        next();
    } catch (error) {
        if (error instanceof ZodError) {
            logger.debug("Request validation error :", JSON.stringify(error.issues));
        }

        next(error instanceof AppError ? error : new AppError("Bad Request", 400));
    }
};
