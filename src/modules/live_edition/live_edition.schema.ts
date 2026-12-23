import { z } from "zod";
import { toRaceTimeOrigin } from "../../core/utils/race_date";



/* The identifier is stored with each favorite */
const EVENT_ID_PATTERN = /^[A-Za-z0-9_-]+$/;

/* "my4.raceresult.com", but not "raceresult.com.example.com" */
const RACERESULT_HOST_PATTERN = /^(?:[a-z0-9-]+\.)*raceresult\.com$/;

/**
 * Zod schema for the address of a RaceResult list.
 *
 * The API sends requests to this address: any other server is refused.
 */
const raceresultUrlSchema = z.url({ protocol: /^https$/, hostname: RACERESULT_HOST_PATTERN }).max(2048);

/*==========*/
/* Internal */
/*==========*/
/**
 * Zod schema for the settings of the live edition.
 *
 * The laps URL is empty while the timing company does not publish the laps: the ranking alone is then displayed.
 */
export const liveEditionSettingsSchema = z.object({
    eventId: z.string(),
    eventName: z.string(),
    raceDate: z.iso.date(),
    rankingUrl: z.string(),
    lapsUrl: z.string(),
});

/**
 * Zod schema for the live edition: its settings and what is deduced from the day of the race.
 */
export const liveEditionSchema = z.object({
    ...liveEditionSettingsSchema.shape,
    year: z.number().int(),
    raceTimeOrigin: z.date(),
});

/**
 * Zod schema for the RaceResult lists found from the number of an event.
 */
export const raceresultListsSchema = z.object({
    eventName: z.string(),
    /** Null when the page of the event does not give it. */
    raceDate: z.iso.date().nullable(),
    rankingUrl: z.string(),
    lapsUrl: z.string(),
});

export const raceresultEventSchema = z.object({
    eventNumber: z.string().regex(/^\d{1,10}$/),
});

/*==========*/
/* External */
/*==========*/
/**
 * Zod schema for validating the settings sent by an administrator.
 */
export const liveEditionSettingsExternalSchema = z.object({
    eventId: z.string().trim().min(1).max(64).regex(EVENT_ID_PATTERN),
    eventName: z.string().trim().min(1).max(100),
    raceDate: z.iso.date(),
    rankingUrl: raceresultUrlSchema,
    lapsUrl: raceresultUrlSchema.or(z.literal("")),
});

export const raceresultEventExternalSchema = z.object({
    eventNumber: raceresultEventSchema.shape.eventNumber,
});

/**
 * Zod schema for the settings sent to an administrator, with what the timing system currently provides.
 */
export const liveEditionExternalSchema = z.object({
    ...liveEditionSettingsSchema.shape,
    timingState: z.enum(["available", "lapsUnavailable", "unavailable", "over"]),
    teamsCount: z.number().int().nonnegative(),
});

export const raceresultListsExternalSchema = z.object({
    ...raceresultListsSchema.shape,
});

/*======================*/
/* Database to Internal */
/*======================*/
export const liveEditionDatabaseToInternalSchema = z
    .object({
        event_id: z.string(),
        event_name: z.string(),
        race_date: z.string(),
        ranking_url: z.string(),
        laps_url: z.string().nullable(),
    })
    .transform((row) => {
        return liveEditionSettingsSchema.parse({
            eventId: row.event_id,
            eventName: row.event_name,
            raceDate: row.race_date,
            rankingUrl: row.ranking_url,
            lapsUrl: row.laps_url ?? "",
        });
    });

/*========================*/
/* RaceResult to Internal */
/*========================*/
/**
 * Zod schema for the public configuration of a RaceResult event, limited to what identifies its lists.
 */
export const raceresultConfigSchema = z.object({
    key: z.string().min(1),
    server: z.string().regex(RACERESULT_HOST_PATTERN),
    eventname: z.string().default(""),
    TabConfig: z.object({
        /* Page displaying the laps of a team, "details1" in 2026 */
        StandardDetails: z.string().regex(/^\w*$/).default(""),
        Lists: z.array(z.object({ Name: z.string() })).nullable(),
    }),
});

/**
 * Zod schema for the columns of a RaceResult list.
 */
export const raceresultListColumnsSchema = z.object({
    DataFields: z.array(z.string()),
});

/**
 * Zod schema for the description of the event embedded in its page for the search engines.
 */
export const raceresultEventDescriptionSchema = z.object({
    startDate: z.iso.date(),
});

/*======================*/
/* External to Internal */
/*======================*/
export const liveEditionSettingsExternalToInternalSchema = liveEditionSettingsExternalSchema.transform((data) => {
    return liveEditionSettingsSchema.parse({
        eventId: data.eventId,
        eventName: data.eventName,
        raceDate: data.raceDate,
        rankingUrl: data.rankingUrl,
        lapsUrl: data.lapsUrl,
    });
});

export const raceresultEventExternalToInternalSchema = raceresultEventExternalSchema.transform((data) => {
    return raceresultEventSchema.parse({
        eventNumber: data.eventNumber,
    });
});

/*======================*/
/* Settings to Internal */
/*======================*/
export const liveEditionSettingsToLiveEditionSchema = liveEditionSettingsSchema.transform((settings) => {
    return liveEditionSchema.parse({
        ...settings,
        year: Number(settings.raceDate.slice(0, 4)),
        raceTimeOrigin: toRaceTimeOrigin(settings.raceDate),
    });
});
