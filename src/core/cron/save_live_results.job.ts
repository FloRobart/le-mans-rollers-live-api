import AppConfig from "../../config/AppConfig";
import * as logger from "../utils/logger";
import * as TeamsService from "../../modules/teams/teams.service";



/* A save slower than the interval must not be started a second time while the first one is running */
let isSaving = false;



/**
 * Starts saving the live results in the database, at the interval set in the configuration.
 *
 * The results are read through the same cache as the clients: while clients follow the race,
 * saving them sends no additional request to the timing system.
 */
export function startSaveLiveResultsJob(): void {
    if (AppConfig.results_save_interval <= 0) {
        logger.warning("Saving of the live results disabled : the live edition will not be kept in the history");
        return;
    }

    void runSaveLiveResults();
    setInterval(runSaveLiveResults, AppConfig.results_save_interval);
}

/**
 * Saves the live results once. A failure is only logged: the next run tries again.
 */
async function runSaveLiveResults(): Promise<void> {
    if (isSaving) {
        return;
    }

    isSaving = true;
    try {
        await TeamsService.saveLiveResults();
    } catch (error) {
        logger.error("Failed to save the live results :", error instanceof Error ? error.message : error);
    } finally {
        isSaving = false;
    }
}
