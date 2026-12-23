import type { raceresultLists } from "./live_edition.types";

import axios from "axios";
import { AppError } from "../../core/models/AppError.model";
import { normalizeText } from "../../core/utils/text_search";
import {
    raceresultConfigSchema,
    raceresultEventDescriptionSchema,
    raceresultListColumnsSchema,
    raceresultListsSchema,
} from "./live_edition.schema";



const RACERESULT_URL = "https://my.raceresult.com";
const RACERESULT_TIMEOUT_MS = 10_000;

const GENERAL_RANKING_NAME = "classement general";

/* Columns of the general ranking of 2026: they identify the ranking when its name changes */
const RANKING_COLUMNS_COUNT = 10;
const RANKING_COLUMNS = ["BIB", "ID", "AfficherNom", "CustomFlag", "DistanceTotale"];

/* Description of the event for the search engines, in the JSON-LD format */
const EVENT_DESCRIPTION_PATTERN = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/;



/**
 * Finds the lists of a RaceResult event from its number, the only information printed in the address of its page.
 * @param eventNumber The number of the event, for example "409130".
 * @returns A promise that resolves to the name of the event, its first day and the URLs of its lists.
 * @throws AppError with status 404 if the event does not exist or has no ranking yet.
 */
export async function selectRaceresultLists(eventNumber: string): Promise<raceresultLists> {
    const eventUrl = `${RACERESULT_URL}/${eventNumber}`;
    const [rawConfig, raceDate] = await Promise.all([
        fetchFromRaceresult(`${eventUrl}/results/config`),
        selectRaceDate(eventUrl),
    ]);

    const config = raceresultConfigSchema.safeParse(rawConfig);
    if (!config.success) {
        throw new AppError("RaceResult lists not found", 404);
    }

    const { key, server, eventname, TabConfig } = config.data;
    const serverUrl = `https://${server}/${eventNumber}`;
    const listNames = (TabConfig.Lists ?? []).map((list) => list.Name);
    const buildListUrl = (listName: string) => {
        return `${serverUrl}/results/list?key=${encodeURIComponent(key)}&listname=${encodeURIComponent(listName)}`;
    };

    return raceresultListsSchema.parse({
        eventName: eventname,
        raceDate: raceDate,
        rankingUrl: await selectRankingUrl(listNames, buildListUrl),
        lapsUrl: TabConfig.StandardDetails ? `${serverUrl}/${TabConfig.StandardDetails}/view` : "",
    });
}

/**
 * Finds the general ranking from its name, otherwise from its columns.
 */
async function selectRankingUrl(listNames: string[], buildListUrl: (listName: string) => string): Promise<string> {
    const generalRankingName = listNames.find((listName) => normalizeText(listName).includes(GENERAL_RANKING_NAME));
    if (generalRankingName) {
        return buildListUrl(generalRankingName);
    }

    for (const listUrl of listNames.map(buildListUrl)) {
        const list = raceresultListColumnsSchema.safeParse(await fetchFromRaceresult(listUrl).catch(() => null));
        const columns = list.data?.DataFields ?? [];

        if (columns.length === RANKING_COLUMNS_COUNT && RANKING_COLUMNS.every((column) => columns.includes(column))) {
            return listUrl;
        }
    }

    throw new AppError("RaceResult lists not found", 404);
}

/**
 * Reads the first day of the event in its page.
 * @returns The day formatted as "YYYY-MM-DD", or null when it is not found: the administrator then chooses it.
 */
async function selectRaceDate(eventUrl: string): Promise<string | null> {
    try {
        const page = String(await fetchFromRaceresult(`${eventUrl}/`));
        const description = EVENT_DESCRIPTION_PATTERN.exec(page)?.[1] ?? "";

        return raceresultEventDescriptionSchema.parse(JSON.parse(description)).startDate;
    } catch {
        return null;
    }
}

async function fetchFromRaceresult(url: string): Promise<unknown> {
    try {
        const response = await axios.get(url, { timeout: RACERESULT_TIMEOUT_MS });

        return response.data;
    } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 404) {
            throw new AppError("RaceResult lists not found", 404);
        }

        throw new AppError("RaceResult is unavailable", 503);
    }
}
