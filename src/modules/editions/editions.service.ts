import type { liveEdition } from "../live_edition/live_edition.types";
import type { edition, editions, storedEdition, storedEditionWithResults } from "./editions.types";

import { ZodError } from "zod";
import AppConfig from "../../config/AppConfig";
import { AppError } from "../../core/models/AppError.model";
import * as logger from "../../core/utils/logger";
import { getLiveEdition } from "../live_edition/live_edition.service";
import { editionSchema, editionsSchema, storedEditionWithResultsSchema } from "./editions.schema";

import * as Repository from "./editions.repository";



/*========*/
/* SELECT */
/*========*/
/**
 * Get the editions whose results can be displayed, the most recent first.
 *
 * The live edition is always listed: its results are read from the timing system, even without database.
 * @returns A promise that resolves to the editions.
 * @throws An error if the stored editions are invalid.
 */
export async function selectEditions(): Promise<editions> {
    try {
        const storedEditions = await selectStoredEditionsIfAvailable();
        const liveYear = getLiveEdition().year;
        const pastEditions = storedEditions
            .filter((storedEdition) => storedEdition.year !== liveYear && storedEdition.resultsFetchedAt !== null)
            .map(buildPastEdition);

        const allEditions = [buildLiveEdition(), ...pastEditions].sort((first, second) => second.year - first.year);

        return editionsSchema.parse({ data: allEditions });
    } catch (error) {
        throw toServiceError(error);
    }
}

/**
 * Get an edition whose results can be displayed.
 * @param year The year of the edition.
 * @returns A promise that resolves to the edition.
 * @throws AppError with status 404 if no result of this edition is available.
 */
export async function selectEdition(year: number): Promise<edition> {
    try {
        if (year === getLiveEdition().year) {
            return buildLiveEdition();
        }

        return buildPastEdition(await selectStoredEditionWithResults(year));
    } catch (error) {
        throw toServiceError(error);
    }
}

/**
 * Get an edition whose results are stored in the database.
 * @param year The year of the edition.
 * @returns A promise that resolves to the edition, with the date of its stored results.
 * @throws AppError with status 404 if no result of this edition is stored.
 */
export async function selectStoredEditionWithResults(year: number): Promise<storedEditionWithResults> {
    try {
        /* Without database, no edition is stored: only the live edition exists */
        if (!AppConfig.is_database_configured) {
            throw new AppError("Edition not found", 404);
        }

        const storedEdition = storedEditionWithResultsSchema.safeParse(await Repository.selectStoredEdition(year));
        if (!storedEdition.success) {
            throw new AppError("Edition not found", 404);
        }

        return storedEdition.data;
    } catch (error) {
        throw toServiceError(error);
    }
}

/*========*/
/* INSERT */
/*========*/
/**
 * Store the live edition, or update its identifier and its name when it is already stored.
 *
 * The edition has to be stored before its results.
 * @param liveEdition The live edition the results belong to.
 */
export async function insertLiveEdition(liveEdition: liveEdition): Promise<void> {
    await Repository.insertEdition(liveEdition.year, liveEdition.eventId, liveEdition.eventName);
}

/*========*/
/* UPDATE */
/*========*/
/**
 * Record when the results stored for the live edition were read from the timing system.
 * @param liveEdition The live edition the results belong to.
 * @param resultsFetchedAt The date the stored results were read from the timing system.
 */
export async function updateLiveEditionResultsFetchedAt(liveEdition: liveEdition, resultsFetchedAt: Date): Promise<void> {
    await Repository.updateEditionResultsFetchedAt(liveEdition.year, resultsFetchedAt);
}



/*=========*/
/* HELPERS */
/*=========*/
function toServiceError(error: unknown): unknown {
    return error instanceof ZodError ? new AppError("Failed to parse editions", 500) : error;
}

/**
 * Reads the editions stored in the database.
 *
 * An unavailable database must not hide the live edition: only the past editions are then missing.
 */
async function selectStoredEditionsIfAvailable(): Promise<storedEdition[]> {
    if (!AppConfig.is_database_configured) {
        return [];
    }

    try {
        return await Repository.selectStoredEditions();
    } catch (error) {
        logger.warning("Past editions unavailable :", error instanceof Error ? error.message : error);
        return [];
    }
}

function buildLiveEdition(): edition {
    const { year, eventId, eventName } = getLiveEdition();

    return editionSchema.parse({
        year: year,
        eventId: eventId,
        name: eventName,
        isLive: true,
    });
}

function buildPastEdition(storedEdition: storedEdition): edition {
    return editionSchema.parse({
        year: storedEdition.year,
        eventId: storedEdition.eventId,
        name: storedEdition.name,
        isLive: false,
    });
}
