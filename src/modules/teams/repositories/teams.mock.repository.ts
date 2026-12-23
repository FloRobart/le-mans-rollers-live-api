import fs from "node:fs";
import path from "node:path";
import AppConfig from "../../../config/AppConfig";
import type { lapClocksByPidTeam } from "./teams.raceresult.laps_reader";
import { parseLapsList, TeamsRaceresultRepository } from "./teams.raceresult.repository";



export type mockFiles = {
    /** Capture of the RaceResult ranking list, relative to the working directory. */
    rankingFile: string;
    /** Capture of the RaceResult laps list, relative to the working directory. */
    lapsFile: string;
};



/**
 * Repository reading the timing data from files captured on the RaceResult servers.
 *
 * It behaves exactly like the RaceResult repository, the network being replaced by the file system:
 * the same validation and the same normalization are applied. The files are read only once.
 */
export class TeamsMockRepository extends TeamsRaceresultRepository {
    constructor(
        private readonly files: mockFiles = { rankingFile: AppConfig.mock_ranking_file, lapsFile: AppConfig.mock_laps_file },
        timeOrigin?: Date,
    ) {
        super({
            timeOrigin: timeOrigin,
            rankingTimeToLiveMs: Number.POSITIVE_INFINITY,
            lapsTimeToLiveMs: Number.POSITIVE_INFINITY,
        });
    }

    protected fetchRankingList(): Promise<unknown> {
        return readJsonFile(this.files.rankingFile);
    }

    protected async loadLapClocks(): Promise<lapClocksByPidTeam> {
        return parseLapsList(await readJsonFile(this.files.lapsFile));
    }
}



async function readJsonFile(file: string): Promise<unknown> {
    const content = await fs.promises.readFile(path.resolve(process.cwd(), file), "utf-8");

    return JSON.parse(content);
}
