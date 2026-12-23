import type { favorites } from "./favorites.types";

import { ZodError } from "zod";
import { AppError } from "../../core/models/AppError.model";
import { getLiveEdition } from "../live_edition/live_edition.service";
import { favoritesSchema } from "./favorites.schema";

import * as Repository from "./favorites.repository";



/* Far more than a user needs, low enough to prevent an account from filling the database */
const MAXIMUM_FAVORITES_PER_USER = 100;



/*========*/
/* SELECT */
/*========*/
/**
 * Get the favorite teams of a user for the current event.
 * @param userId The ID of the user.
 * @returns A promise that resolves to the favorite teams of the user.
 * @throws An error if the favorites cannot be read.
 */
export async function selectFavorites(userId: number): Promise<favorites> {
    try {
        const dossards = await Repository.selectFavoriteDossards(userId, getLiveEdition().eventId);

        return favoritesSchema.parse({ dossards });
    } catch (error) {
        throw error instanceof ZodError ? new AppError("Failed to parse favorites", 500) : error;
    }
}

/*========*/
/* INSERT */
/*========*/
/**
 * Add a team to the favorites of a user for the current event.
 * @param userId The ID of the user.
 * @param dossard The dossard of the team.
 * @throws AppError with status 400 if the user already has the maximum number of favorites.
 */
export async function insertFavorite(userId: number, dossard: string): Promise<void> {
    const dossards = await Repository.selectFavoriteDossards(userId, getLiveEdition().eventId);
    if (dossards.includes(dossard)) {
        return;
    }

    if (dossards.length >= MAXIMUM_FAVORITES_PER_USER) {
        throw new AppError(`A user cannot have more than ${MAXIMUM_FAVORITES_PER_USER} favorites`, 400);
    }

    await Repository.insertFavorite(userId, getLiveEdition().eventId, dossard);
}

/*========*/
/* DELETE */
/*========*/
/**
 * Remove a team from the favorites of a user for the current event.
 * @param userId The ID of the user.
 * @param dossard The dossard of the team.
 */
export async function deleteFavorite(userId: number, dossard: string): Promise<void> {
    await Repository.deleteFavorite(userId, getLiveEdition().eventId, dossard);
}
