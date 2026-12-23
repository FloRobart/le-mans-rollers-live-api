import { z } from "zod";
import { getLiveEdition } from "../live_edition/live_edition.service";



/* The event takes place once a year: an edition is identified by a year of four digits */
const MINIMUM_EDITION_YEAR = 1000;
const MAXIMUM_EDITION_YEAR = 9999;

/*==========*/
/* Internal */
/*==========*/
/*-------*/
/* Query */
/*-------*/
/**
 * Zod schema for validating the year identifying an edition.
 */
export const editionYearSchema = z.object({
    year: z.coerce.number().int().min(MINIMUM_EDITION_YEAR).max(MAXIMUM_EDITION_YEAR),
});

/*----------*/
/* Editions */
/*----------*/
/**
 * Zod schema for an edition of the event whose results can be displayed.
 *
 * The results of the live edition are read from the timing system and keep changing,
 * the results of the past editions are read from the database and never change.
 */
export const editionSchema = z.object({
    year: editionYearSchema.shape.year,
    eventId: z.string(),
    name: z.string(),
    isLive: z.boolean(),
});

export const editionsSchema = z.object({
    data: editionSchema.array(),
});

/**
 * Zod schema for an edition stored in the database.
 *
 * The date of its results is null while no result of the edition is stored.
 */
export const storedEditionSchema = z.object({
    year: editionYearSchema.shape.year,
    eventId: z.string(),
    name: z.string(),
    resultsFetchedAt: z.date().nullable(),
});

/**
 * Zod schema for an edition stored in the database with its results.
 */
export const storedEditionWithResultsSchema = z.object({
    ...storedEditionSchema.shape,
    resultsFetchedAt: z.date(),
});

/*==========*/
/* External */
/*==========*/
/*-------*/
/* Query */
/*-------*/
/**
 * Zod schema for validating the year of the requested edition.
 *
 * Without a year, the live edition is requested: the clients unaware of the history keep working.
 */
export const editionYearExternalSchema = z.object({
    year: editionYearSchema.shape.year.default(() => getLiveEdition().year),
});

/*----------*/
/* Editions */
/*----------*/
export const editionExternalSchema = z.object({
    year: editionSchema.shape.year,
    name: editionSchema.shape.name,
    isLive: editionSchema.shape.isLive,
});

export const editionsExternalSchema = z.object({
    data: editionExternalSchema.array(),
});

/*======================*/
/* Database to Internal */
/*======================*/
/**
 * Converts a row of the editions table into a stored edition.
 */
export const storedEditionDatabaseToInternalSchema = z
    .object({
        year: z.number().int(),
        event_id: z.string(),
        name: z.string(),
        results_fetched_at: z.date().nullable(),
    })
    .transform((row) => {
        return storedEditionSchema.parse({
            year: row.year,
            eventId: row.event_id,
            name: row.name,
            resultsFetchedAt: row.results_fetched_at,
        });
    });

/*======================*/
/* External to Internal */
/*======================*/
export const editionYearExternalToInternalSchema = editionYearExternalSchema.transform((data) => {
    return editionYearSchema.parse({
        year: data.year,
    });
});

/*======================*/
/* Internal to External */
/*======================*/
export const editionsInternalToExternalSchema = editionsSchema.transform((data) => {
    return editionsExternalSchema.parse({
        data: data.data.map((edition) => ({
            year: edition.year,
            name: edition.name,
            isLive: edition.isLive,
        })),
    });
});
