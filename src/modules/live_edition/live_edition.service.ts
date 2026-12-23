import type { liveEdition, liveEditionSettings, raceresultLists } from "./live_edition.types";

import AppConfig from "../../config/AppConfig";
import * as logger from "../../core/utils/logger";
import { toRaceDate } from "../../core/utils/race_date";
import * as FavoritesRepository from "../favorites/favorites.repository";
import { liveEditionSettingsToLiveEditionSchema } from "./live_edition.schema";

import * as RaceresultRepository from "./live_edition.raceresult.repository";
import * as Repository from "./live_edition.repository";



/* Replaced as a whole when the settings change: comparing the reference is enough to detect a change */
let currentLiveEdition: liveEdition = buildConfiguredLiveEdition();

/* Until the saved settings are read, the ones of the environment may belong to a previous edition */
let areSavedSettingsLoaded = false;



/*========*/
/* SELECT */
/*========*/
/**
 * Get the live edition: the one saved by an administrator, otherwise the one of the environment.
 */
export function getLiveEdition(): liveEdition {
    return currentLiveEdition;
}

/**
 * Get the RaceResult lists of an event from its number.
 * @param eventNumber The number of the event on RaceResult.
 * @returns A promise that resolves to the name of the event, its first day and the URLs of its lists.
 * @throws AppError with status 404 if the event does not exist or has no ranking yet.
 */
export async function selectRaceresultLists(eventNumber: string): Promise<raceresultLists> {
    return RaceresultRepository.selectRaceresultLists(eventNumber);
}

/**
 * Read the settings saved by an administrator, unless it was already done.
 * @throws An error if the database is unavailable.
 */
export async function loadLiveEdition(): Promise<void> {
    if (areSavedSettingsLoaded || !AppConfig.is_database_configured) {
        return;
    }

    const savedSettings = await Repository.selectLiveEditionSettings();

    /* An administrator may have saved newer settings while these ones were being read */
    if (areSavedSettingsLoaded) {
        return;
    }

    if (savedSettings) {
        currentLiveEdition = liveEditionSettingsToLiveEditionSchema.parse(savedSettings);
    }
    areSavedSettingsLoaded = true;
    logger.info(`Live edition : ${currentLiveEdition.year} (${savedSettings ? "saved by an administrator" : "environment"})`);
}

/*========*/
/* UPDATE */
/*========*/
/**
 * Change the live edition. It is used at once, without restarting the server.
 * @param settings The new settings.
 * @throws AppError with status 503 if the database is unavailable: the settings would be lost at the next restart.
 */
export async function updateLiveEdition(settings: liveEditionSettings): Promise<void> {
    /* Without it, the comparison below could be made with the settings of the environment */
    await loadLiveEdition();

    const previousEdition = currentLiveEdition;
    const newEdition = liveEditionSettingsToLiveEditionSchema.parse(settings);

    /* Correcting the identifier of an edition must not lose its favorites */
    const isSameEditionRenamed = newEdition.year === previousEdition.year && newEdition.eventId !== previousEdition.eventId;
    if (isSameEditionRenamed) {
        await FavoritesRepository.updateFavoritesEventId(previousEdition.eventId, newEdition.eventId);
    }

    await Repository.upsertLiveEditionSettings(settings);

    currentLiveEdition = newEdition;
    logger.info(`Live edition changed by an administrator : ${newEdition.year} (${newEdition.eventId})`);
}



/*=========*/
/* HELPERS */
/*=========*/
function buildConfiguredLiveEdition(): liveEdition {
    return {
        eventId: AppConfig.event_id,
        eventName: AppConfig.event_name,
        raceDate: toRaceDate(AppConfig.race_time_origin),
        rankingUrl: AppConfig.raceresult_ranking_url,
        lapsUrl: AppConfig.raceresult_laps_url,
        year: AppConfig.race_time_origin.getUTCFullYear(),
        raceTimeOrigin: AppConfig.race_time_origin,
    };
}
