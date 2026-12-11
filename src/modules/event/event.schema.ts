import { z } from "zod";



/* Dates are exchanged as ISO 8601 strings in UTC: "2026-06-28T10:05:48.210Z" */
const isoDateSchema = z.iso.datetime();

/*==========*/
/* Internal */
/*==========*/
/**
 * Zod schema for a race of the event.
 *
 * The start and the duration are null when they cannot be deduced from the timing data.
 */
export const eventRaceSchema = z.object({
    id: z.string(),
    startAt: z.date().nullable(),
    durationMs: z.number().int().positive().nullable(),
    teamsCount: z.number().int().nonnegative(),
});

/**
 * Zod schema for the event: everything a client needs to display the live timing correctly.
 *
 * The server time lets clients correct their own clock, the last update tells how fresh the timing data is.
 * The results of an edition that is not live never change: clients do not need to refresh them.
 */
export const eventSchema = z.object({
    id: z.string(),
    year: z.number().int(),
    name: z.string(),
    isLive: z.boolean(),
    serverTime: z.date(),
    lastUpdatedAt: z.date(),
    refreshIntervalSeconds: z.number().int().positive(),
    lapLengthKm: z.number().positive().nullable(),
    races: eventRaceSchema.array(),
});

/*==========*/
/* External */
/*==========*/
export const eventRaceExternalSchema = z.object({
    ...eventRaceSchema.shape,
    startAt: isoDateSchema.nullable(),
});

export const eventExternalSchema = z.object({
    ...eventSchema.shape,
    serverTime: isoDateSchema,
    lastUpdatedAt: isoDateSchema,
    races: eventRaceExternalSchema.array(),
});

/*======================*/
/* Internal to External */
/*======================*/
export const eventInternalToExternalSchema = eventSchema.transform((data) => {
    return eventExternalSchema.parse({
        ...data,
        serverTime: data.serverTime.toISOString(),
        lastUpdatedAt: data.lastUpdatedAt.toISOString(),
        races: data.races.map((race) => ({
            ...race,
            startAt: race.startAt?.toISOString() ?? null,
        })),
    });
});
