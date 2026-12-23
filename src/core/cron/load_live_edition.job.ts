import * as logger from "../utils/logger";
import * as LiveEditionService from "../../modules/live_edition/live_edition.service";



const RETRY_DELAY_MS = 5000;



/**
 * Reads the settings of the live edition saved by an administrator.
 *
 * When the database is unavailable, new attempts are made in the background until it responds.
 */
export async function loadLiveEditionWithRetries(): Promise<void> {
    try {
        await LiveEditionService.loadLiveEdition();
    } catch (error) {
        logger.warning("Live edition of the environment used, the saved one is unavailable :", error instanceof Error ? error.message : error);
        setTimeout(loadLiveEditionWithRetries, RETRY_DELAY_MS);
    }
}
