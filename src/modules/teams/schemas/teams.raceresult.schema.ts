import { z } from "zod";
import { parseClockToMilliseconds } from "../../../core/utils/duration";
import { teamRankingSchema } from "./teams.internal.schema";



/* "1." */
const RANK_PATTERN = /^(\d+)\.?$/;

/* "24h PRESTIGE Master (1986) (1.)": the rank inside the category is the last parenthesis */
const CATEGORY_WITH_RANK_PATTERN = /^(.*?)\s*\((\d+)\.\)$/;

/* "[img:https://chronoconsult.fr/resultat/flags/fr_black.png]": the file name starts with the ISO country code */
const FLAG_IMAGE_PATTERN = /\/([a-z]{2})(?:_[a-z]+)?\.[a-z]+\]?$/i;

/* "#1_14H": an index without meaning, then the label of the race */
const RACE_GROUP_KEY_PATTERN = /^#\d+_(.+)$/;

const DECIMAL_NUMBER_PATTERN = /^\d+(\.\d+)?$/;

/*============*/
/* Raceresult */
/*============*/
/**
 * Zod schema for validating the source structure of a team in the ranking list.
 *
 * The source is 'my4.raceresult.com'. The timing chip supplier for the 24 Hours of Le Mans roller race.
 *
 * Columns: dossard, pid, rank, team name, flag image, laps count, distance, average speed, total time, category.
 * @example ["1", "1", "1.", "GROL VANNES", "[img:https://chronoconsult.fr/resultat/flags/fr_black.png]", "134", "560.790", "39.79", "14:05:45", "24h PRESTIGE Homme / Mixte (1.)"]
 */
export const teamRaceresultSchema = z.array(z.string()).length(10);

/**
 * Zod schema for validating the source structure of a lap in the laps list.
 *
 * The source is 'my4.raceresult.com'. The timing chip supplier for the 24 Hours of Le Mans roller race.
 *
 * Columns: dossard, pid, lap number, passage clock, lap time.
 * @example ["1", "1", "2", "22:12:58.68", "06:25.80"]
 */
export const lapRaceresultSchema = z.array(z.string()).length(5);

/**
 * Zod schema for validating the response of a RaceResult list.
 *
 * Rows are grouped under a key ("#1_14H" for the ranking, "#1_1///TEAM NAME///134 Tours" for the laps).
 * Rows are validated one by one afterwards, so that a single unexpected row does not discard the whole list.
 */
export const listRaceresultSchema = z.object({
    data: z.union([
        z.record(z.string(), z.array(z.unknown())),
        /* A list without any row is sent as an empty array instead of an empty object */
        z.array(z.unknown()).max(0).transform(() => ({} as Record<string, unknown[]>)),
    ]),
});

/**
 * Zod schema for validating the detail of a team, limited to its lists.
 *
 * The rows of the laps list have the format of lapRaceresultSchema.
 */
export const teamViewRaceresultSchema = z.object({
    Data: z.object({
        Data: z.object({
            Lists: z.record(z.string(), z.object({
                DataFields: z.array(z.string()),
                Data: z.array(z.unknown()).nullable(),
            })).nullable(),
        }),
    }),
});

/**
 * Zod schema for a lap expressed on the clock of the timing system.
 *
 * The clock counts the milliseconds elapsed since the time origin of the event,
 * it is converted to a real date by the repository.
 */
export const lapClockRaceresultSchema = z.object({
    pidTeam: z.string().min(1),
    lapNumber: z.number().int().positive(),
    passageClockMs: z.number().int().nonnegative(),
    lapTimeMs: z.number().int().nonnegative(),
});

/*=========*/
/* Parsers */
/*=========*/
function parseDecimalNumber(value: string): number {
    return DECIMAL_NUMBER_PATTERN.test(value.trim()) ? Number(value) : Number.NaN;
}

function parseRank(value: string): number | null {
    const match = RANK_PATTERN.exec(value.trim());

    return match ? Number(match[1]) : null;
}

function parseNationalityCode(flagImage: string): string | null {
    const match = FLAG_IMAGE_PATTERN.exec(flagImage.trim());

    return match ? match[1].toUpperCase() : null;
}

function parseCategory(value: string): { name: string; rank: number | null } {
    const match = CATEGORY_WITH_RANK_PATTERN.exec(value.trim());
    if (!match) {
        return { name: value.trim(), rank: null };
    }

    return { name: match[1], rank: Number(match[2]) };
}

function parseRaceId(groupKey: string): string {
    const match = RACE_GROUP_KEY_PATTERN.exec(groupKey.trim());

    return match ? match[1] : groupKey.trim();
}

/*========================*/
/* Raceresult to Internal */
/*========================*/
/**
 * Converts a row of the ranking list, with the key of the group it belongs to, into the ranking of a team.
 */
export const teamRaceresultToInternalSchema = z
    .object({
        groupKey: z.string(),
        row: teamRaceresultSchema,
    })
    .transform(({ groupKey, row }) => {
        const category = parseCategory(row[9]);

        return teamRankingSchema.parse({
            dossard: row[0].trim(),
            pidTeam: row[1].trim(),
            race: parseRaceId(groupKey),
            generalRank: parseRank(row[2]),
            teamName: row[3].trim(),
            nationalityCode: parseNationalityCode(row[4]),
            category: category.name,
            categoryRank: category.rank,
            lapsCount: parseDecimalNumber(row[5]),
            distanceKm: parseDecimalNumber(row[6]),
            averageSpeedKmh: parseDecimalNumber(row[7]),
            totalTimeMs: parseClockToMilliseconds(row[8]),
        });
    });

/**
 * Converts a row of the laps list into a lap expressed on the clock of the timing system.
 */
export const lapRaceresultToClockSchema = lapRaceresultSchema.transform((row) => {
    return lapClockRaceresultSchema.parse({
        pidTeam: row[1].trim(),
        lapNumber: parseDecimalNumber(row[2]),
        passageClockMs: parseClockToMilliseconds(row[3]),
        lapTimeMs: parseClockToMilliseconds(row[4]),
    });
});
