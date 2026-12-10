import { z } from "zod";



/* Letters, digits, dashes and underscores only: a dossard is stored and sent back as is */
const DOSSARD_PATTERN = /^[A-Za-z0-9_-]+$/;

/*==========*/
/* Internal */
/*==========*/
/**
 * Zod schema for validating the dossard of a favorite team.
 */
export const favoriteDossardSchema = z.object({
    dossard: z.string().trim().min(1).max(32).regex(DOSSARD_PATTERN),
});

/**
 * Zod schema for the favorite teams of a user, identified by their dossard.
 */
export const favoritesSchema = z.object({
    dossards: z.array(favoriteDossardSchema.shape.dossard),
});

/*==========*/
/* External */
/*==========*/
export const favoriteDossardExternalSchema = z.object({
    dossard: favoriteDossardSchema.shape.dossard,
});

export const favoritesExternalSchema = z.object({
    dossards: favoritesSchema.shape.dossards,
});

/*======================*/
/* External to Internal */
/*======================*/
export const favoriteDossardExternalToInternalSchema = favoriteDossardExternalSchema.transform((data) => {
    return favoriteDossardSchema.parse({
        dossard: data.dossard,
    });
});

/*======================*/
/* Internal to External */
/*======================*/
export const favoritesInternalToExternalSchema = favoritesSchema.transform((data) => {
    return favoritesExternalSchema.parse({
        dossards: data.dossards,
    });
});
