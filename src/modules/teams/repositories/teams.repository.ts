import type { liveEdition } from "../../live_edition/live_edition.types";
import type { teamsSnapshot } from "../teams.types";

import AppConfig, { type DataProvider } from "../../../config/AppConfig";
import { TeamsMockRepository } from "./teams.mock.repository";
import { TeamsRaceresultRepository } from "./teams.raceresult.repository";
import { TeamsReplayRepository } from "./teams.replay.repository";



/**
 * Repository interface for accessing the timing data of the event.
 *
 * Every timing data source (RaceResult, mock files, ...) implements this interface,
 * so that the rest of the application does not depend on where the data comes from.
 */
export interface TeamsRepository {
    /**
     * Retrieves the current state of the event: its races, the ranking of every team and their laps.
     *
     * The same object reference is returned as long as the data did not change,
     * which lets callers cache what they compute from it.
     * @returns A promise that resolves to the current snapshot of the event.
     * @throws AppError with status 503 when the timing data is unavailable.
     */
    selectSnapshot(): Promise<teamsSnapshot>;
}

/**
 * Builds the repository matching the timing data source selected in the configuration.
 * @param liveEdition The live edition to read.
 * @param dataProvider The timing data source to use.
 * @returns The repository reading the timing data from this source.
 */
export function createTeamsRepository(
    liveEdition: liveEdition,
    dataProvider: DataProvider = AppConfig.data_provider,
): TeamsRepository {
    const { raceTimeOrigin, rankingUrl, lapsUrl } = liveEdition;

    const repositoryBuilders: { [provider in DataProvider]: () => TeamsRepository } = {
        mock: () => new TeamsMockRepository(undefined, raceTimeOrigin),
        replay: () => new TeamsReplayRepository(undefined, undefined, raceTimeOrigin),
        raceresult: () => new TeamsRaceresultRepository({ timeOrigin: raceTimeOrigin, rankingUrl, lapsUrl }),
    };

    return repositoryBuilders[dataProvider]();
}
