import type { event } from "./event.types";

import { ZodError } from "zod";
import AppConfig from "../../config/AppConfig";
import { AppError } from "../../core/models/AppError.model";
import * as EditionsService from "../editions/editions.service";
import * as TeamsService from "../teams/teams.service";
import { eventSchema } from "./event.schema";



const MILLISECONDS_PER_SECOND = 1000;
const MILLISECONDS_PER_HOUR = 3_600_000;

/* The timing company labels a race with its duration in hours: "14H", "6H" */
const RACE_DURATION_PATTERN = /^(\d+)\s*h$/i;



/*========*/
/* SELECT */
/*========*/
/**
 * Get an edition of the event: its races and the information needed to display its timing.
 * @param editionYear The year of the edition.
 * @returns A promise that resolves to the event.
 * @throws AppError with status 404 if no result of this edition is available.
 * @throws An error if the timing data is unavailable or invalid.
 */
export async function selectEvent(editionYear: number): Promise<event> {
    try {
        const edition = await EditionsService.selectEdition(editionYear);
        const overview = await TeamsService.selectTeamsOverview(edition.year);

        return eventSchema.parse({
            id: edition.eventId,
            year: edition.year,
            name: edition.name,
            isLive: edition.isLive,
            serverTime: new Date(),
            lastUpdatedAt: overview.fetchedAt,
            refreshIntervalSeconds: Math.max(1, Math.round(AppConfig.ranking_refresh_interval / MILLISECONDS_PER_SECOND)),
            lapLengthKm: overview.lapLengthKm,
            races: overview.races.map((race) => ({
                id: race.id,
                startAt: race.startAt,
                durationMs: parseRaceDurationMs(race.id),
                teamsCount: race.teamsCount,
            })),
        });
    } catch (error) {
        throw error instanceof ZodError ? new AppError("Failed to parse event", 500) : error;
    }
}



/*=========*/
/* HELPERS */
/*=========*/
/**
 * Reads the duration of a race from its label.
 * @param raceId The label of the race, for example "14H".
 * @returns The duration in milliseconds, or null when the label does not contain a duration.
 */
function parseRaceDurationMs(raceId: string): number | null {
    const match = RACE_DURATION_PATTERN.exec(raceId.trim());

    return match ? Number(match[1]) * MILLISECONDS_PER_HOUR : null;
}
