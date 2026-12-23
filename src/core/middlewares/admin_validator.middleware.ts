import { Request, Response, NextFunction } from "express";
import axios from "axios";
import AppConfig from "../../config/AppConfig";
import { AppError } from "../models/AppError.model";
import { AuthorizationHeaderSchema } from "../../modules/auth/auth.schema";



const AUTH_API_TIMEOUT_MS = 10_000;

/* Lightest route of FlorAccess reserved to the administrators: neither the JWT nor the user routes tell who is one */
const ADMIN_ONLY_PATH = "/admins/users/count";



/**
 * Middleware only letting the administrators of FlorAccess through.
 *
 * FlorAccess checks the right in its database for each request: an administrator who loses it is refused at once.
 * @throws AppError with status 401 if the token is invalid, 403 if the user is not an administrator.
 */
export const adminValidator = async (req: Request, _res: Response, next: NextFunction) => {
    const authorization = AuthorizationHeaderSchema.safeParse(req.headers.authorization);
    if (!authorization.success) {
        next(new AppError("Invalid Authorization header", 401));
        return;
    }

    try {
        await axios.get(AppConfig.auth_app_url + ADMIN_ONLY_PATH, {
            headers: { Authorization: authorization.data },
            timeout: AUTH_API_TIMEOUT_MS,
        });

        next();
    } catch (error) {
        next(toAuthorizationError(error));
    }
};

function toAuthorizationError(error: unknown): AppError {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;

    if (status === 403) {
        return new AppError("Admin access required", 403);
    }

    /* 404: the user of the token was deleted */
    if (status === 401 || status === 404) {
        return new AppError("Invalid user token", 401);
    }

    return new AppError("Authentication server unavailable", 503);
}
