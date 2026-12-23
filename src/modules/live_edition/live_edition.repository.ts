import type { liveEditionSettings } from "./live_edition.types";

import { Database } from "../../core/models/Database.model";
import { liveEditionDatabaseToInternalSchema } from "./live_edition.schema";



/*========*/
/* SELECT */
/*========*/
/**
 * Retrieves the settings of the live edition saved by an administrator.
 * @returns A promise that resolves to the settings, or null when no administrator saved any.
 */
export async function selectLiveEditionSettings(): Promise<liveEditionSettings | null> {
    const rows = await Database.execute({
        /* The day is read as a text: a date would be shifted by the time zone of the server */
        text: "SELECT event_id, event_name, race_date::text AS race_date, ranking_url, laps_url FROM live_edition",
        values: [],
    });

    return rows.length === 0 ? null : liveEditionDatabaseToInternalSchema.parse(rows[0]);
}

/*========*/
/* UPDATE */
/*========*/
/**
 * Saves the settings of the live edition, in place of the previous ones.
 * @param settings The settings to save.
 */
export async function upsertLiveEditionSettings(settings: liveEditionSettings): Promise<void> {
    await Database.execute({
        text: `
            INSERT INTO live_edition (event_id, event_name, race_date, ranking_url, laps_url)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (id) DO UPDATE SET
                event_id = EXCLUDED.event_id,
                event_name = EXCLUDED.event_name,
                race_date = EXCLUDED.race_date,
                ranking_url = EXCLUDED.ranking_url,
                laps_url = EXCLUDED.laps_url,
                updated_at = CURRENT_TIMESTAMP
        `,
        values: [settings.eventId, settings.eventName, settings.raceDate, settings.rankingUrl, settings.lapsUrl || null],
    });
}
