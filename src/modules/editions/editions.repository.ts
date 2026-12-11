import type { storedEdition } from "./editions.types";

import { Database } from "../../core/models/Database.model";
import { storedEditionDatabaseToInternalSchema } from "./editions.schema";



/*========*/
/* SELECT */
/*========*/
/**
 * Retrieves the editions stored in the database, the most recent first.
 * @returns A promise that resolves to the stored editions.
 */
export async function selectStoredEditions(): Promise<storedEdition[]> {
    const rows = await Database.execute({
        text: "SELECT year, event_id, name, results_fetched_at FROM editions ORDER BY year DESC",
        values: [],
    });

    return storedEditionDatabaseToInternalSchema.array().parse(rows);
}

/**
 * Retrieves an edition stored in the database.
 * @param year The year of the edition.
 * @returns A promise that resolves to the edition, or null when no edition of this year is stored.
 */
export async function selectStoredEdition(year: number): Promise<storedEdition | null> {
    const rows = await Database.execute({
        text: "SELECT year, event_id, name, results_fetched_at FROM editions WHERE year = $1",
        values: [year],
    });

    if (rows.length === 0) {
        return null;
    }

    return storedEditionDatabaseToInternalSchema.parse(rows[0]);
}

/*========*/
/* INSERT */
/*========*/
/**
 * Stores an edition, or updates its identifier and its name when it is already stored.
 * The date of its results is left unchanged.
 * @param year The year of the edition.
 * @param eventId The identifier of the edition in the configuration of the API.
 * @param name The name of the edition.
 */
export async function insertEdition(year: number, eventId: string, name: string): Promise<void> {
    await Database.execute({
        text: `
            INSERT INTO editions (year, event_id, name)
            VALUES ($1, $2, $3)
            ON CONFLICT (year) DO UPDATE SET
                event_id = EXCLUDED.event_id,
                name = EXCLUDED.name
            WHERE (editions.event_id, editions.name) IS DISTINCT FROM (EXCLUDED.event_id, EXCLUDED.name)
        `,
        values: [year, eventId, name],
    });
}

/*========*/
/* UPDATE */
/*========*/
/**
 * Records when the results stored for an edition were read from the timing system.
 * @param year The year of the edition.
 * @param resultsFetchedAt The date the stored results were read from the timing system.
 */
export async function updateEditionResultsFetchedAt(year: number, resultsFetchedAt: Date): Promise<void> {
    await Database.execute({
        text: "UPDATE editions SET results_fetched_at = $2 WHERE year = $1",
        values: [year, resultsFetchedAt.toISOString()],
    });
}
