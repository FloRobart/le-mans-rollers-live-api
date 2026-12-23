import type { lap, lapClockRaceresult, race, teamRanking, teamsSnapshot } from "../teams.types";
import type { TeamsRepository } from "./teams.repository";

import axios from "axios";
import AppConfig from "../../../config/AppConfig";
import { AppError } from "../../../core/models/AppError.model";
import { TimedCache } from "../../../core/models/TimedCache.model";
import * as logger from "../../../core/utils/logger";
import { median } from "../../../core/utils/statistics";
import { lapRaceresultToClockSchema, listRaceresultSchema, teamRaceresultToInternalSchema } from "../schemas/teams.raceresult.schema";
import { RaceresultLapsReader, type lapClocksByPidTeam } from "./teams.raceresult.laps_reader";



const UPSTREAM_TIMEOUT_MS = 10_000;
const UPSTREAM_MAXIMUM_RESPONSE_BYTES = 20 * 1024 * 1024;

/* Served when the laps list is unavailable: the ranking alone is enough to keep the application usable */
const NO_LAP_CLOCKS: lapClocksByPidTeam = new Map();

type rankingList = { fetchedAt: Date; teams: teamRanking[] };

/**
 * Lap on the clock of the timing system, once the quirks of RaceResult are fixed.
 */
type normalizedLapClock = { lapNumber: number; passageClockMs: number; lapTimeMs: number | null };

export type raceresultRepositoryOptions = {
    /** Real date matching 00:00:00 on the clock of the timing system. */
    timeOrigin: Date;
    rankingUrl: string;
    /** Address of the detail of a team, without its pid. */
    lapsUrl: string;
    /** Start of each race on the clock of the timing system, used when it cannot be deduced from the laps. */
    raceStartClocks: Map<string, number>;
    rankingTimeToLiveMs: number;
    lapsTimeToLiveMs: number;
};



/**
 * Repository reading the timing data from the RaceResult servers.
 *
 * Two sources are read: the ranking, small and refreshed often, and the detail of the teams which completed
 * a lap, refreshed less often. Both are cached, so the RaceResult servers receive the same number of requests
 * whatever the number of clients of this API.
 */
export class TeamsRaceresultRepository implements TeamsRepository {
    private readonly timeOrigin: Date;
    private readonly rankingUrl: string;
    private readonly lapsReader: RaceresultLapsReader;
    private readonly configuredRaceStartClocks: Map<string, number>;
    private readonly rankingCache: TimedCache<rankingList>;
    private readonly lapsCache: TimedCache<lapClocksByPidTeam>;
    private lastBuild: { ranking: rankingList; lapClocks: lapClocksByPidTeam; snapshot: teamsSnapshot } | null = null;

    constructor(options: Partial<raceresultRepositoryOptions> = {}) {
        this.timeOrigin = options.timeOrigin ?? AppConfig.race_time_origin;
        this.rankingUrl = options.rankingUrl ?? AppConfig.raceresult_ranking_url;
        this.lapsReader = new RaceresultLapsReader(options.lapsUrl ?? AppConfig.raceresult_laps_url);
        this.configuredRaceStartClocks = options.raceStartClocks ?? AppConfig.race_start_clocks;

        this.rankingCache = new TimedCache(
            "ranking list",
            options.rankingTimeToLiveMs ?? AppConfig.ranking_refresh_interval,
            () => this.loadRanking(),
        );

        this.lapsCache = new TimedCache(
            "laps list",
            options.lapsTimeToLiveMs ?? AppConfig.laps_refresh_interval,
            () => this.loadLapClocks(),
        );
    }

    async selectSnapshot(): Promise<teamsSnapshot> {
        const [ranking, lapClocks] = await Promise.all([
            this.rankingCache.get(),
            this.lapsCache.get().catch(() => NO_LAP_CLOCKS),
        ]);

        if (this.lastBuild?.ranking === ranking && this.lastBuild.lapClocks === lapClocks) {
            return this.lastBuild.snapshot;
        }

        const snapshot = buildSnapshot(ranking, lapClocks, this.timeOrigin, this.configuredRaceStartClocks);
        this.lastBuild = { ranking, lapClocks, snapshot };

        return snapshot;
    }

    /*=============*/
    /* Data source */
    /*=============*/
    /**
     * Fetches the raw ranking list. Overridden by the repositories reading RaceResult data from another place.
     */
    protected fetchRankingList(): Promise<unknown> {
        return fetchRankingList(this.rankingUrl);
    }

    /**
     * Loads the laps of every team. Overridden by the repositories reading RaceResult data from another place.
     */
    protected async loadLapClocks(): Promise<lapClocksByPidTeam> {
        const { teams } = await this.rankingCache.get();

        return this.lapsReader.selectLapClocks(teams);
    }

    /*=========*/
    /* Loading */
    /*=========*/
    private async loadRanking(): Promise<rankingList> {
        const list = listRaceresultSchema.parse(await this.fetchRankingList());

        const teams = Object.entries(list.data).flatMap(([groupKey, rows]) => {
            return parseRows(rows, (row) => teamRaceresultToInternalSchema.parse({ groupKey, row }), "ranking");
        });

        return { fetchedAt: new Date(), teams };
    }
}



/*==========*/
/* Fetching */
/*==========*/
async function fetchRankingList(url: string): Promise<unknown> {
    if (!url) {
        throw new AppError("The RaceResult URL of the ranking list is not configured", 500);
    }

    const response = await axios.get(url, {
        timeout: UPSTREAM_TIMEOUT_MS,
        maxContentLength: UPSTREAM_MAXIMUM_RESPONSE_BYTES,
        headers: { Accept: "application/json" },
    });

    return response.data;
}

/**
 * Reads the laps of every team from a single list.
 *
 * RaceResult does not provide this list anymore: only the files captured in 2026 have this format.
 */
export function parseLapsList(rawList: unknown): lapClocksByPidTeam {
    const list = listRaceresultSchema.parse(rawList);

    const lapClocks = Object.values(list.data).flatMap((rows) => {
        return parseRows(rows, (row) => lapRaceresultToClockSchema.parse(row), "laps");
    });

    return groupLapClocksByPidTeam(lapClocks);
}

/**
 * Parses the rows of a list one by one, ignoring the rows with an unexpected format.
 *
 * During a race, one malformed row must not prevent every other team from being updated.
 */
function parseRows<Row>(rows: unknown[], parseRow: (row: unknown) => Row, listName: string): Row[] {
    const parsedRows: Row[] = [];
    const rejectedRows: unknown[] = [];

    for (const row of rows) {
        try {
            parsedRows.push(parseRow(row));
        } catch {
            rejectedRows.push(row);
        }
    }

    if (rejectedRows.length > 0) {
        logger.warning(
            `${rejectedRows.length} row(s) of the ${listName} list ignored because of an unexpected format. First one :`,
            JSON.stringify(rejectedRows[0]),
        );
    }

    return parsedRows;
}

function groupLapClocksByPidTeam(lapClocks: lapClockRaceresult[]): lapClocksByPidTeam {
    const lapClocksByPidTeam: lapClocksByPidTeam = new Map();

    for (const lapClock of lapClocks) {
        const teamLapClocks = lapClocksByPidTeam.get(lapClock.pidTeam) ?? [];
        teamLapClocks.push(lapClock);
        lapClocksByPidTeam.set(lapClock.pidTeam, teamLapClocks);
    }

    for (const teamLapClocks of lapClocksByPidTeam.values()) {
        teamLapClocks.sort((first, second) => first.lapNumber - second.lapNumber);
    }

    return lapClocksByPidTeam;
}



/*===============*/
/* Normalization */
/*===============*/
/**
 * Assembles the ranking and the laps into a consistent snapshot, fixing the quirks of the RaceResult data.
 */
function buildSnapshot(
    ranking: rankingList,
    lapClocksByPidTeam: lapClocksByPidTeam,
    timeOrigin: Date,
    configuredRaceStartClocks: Map<string, number>,
): teamsSnapshot {
    /* The start deduced from the data is preferred: the configured one only covers the races it cannot be deduced for */
    const raceStartClocks = new Map([
        ...configuredRaceStartClocks,
        ...inferRaceStartClocks(ranking.teams, lapClocksByPidTeam),
    ]);
    const toDate = (clockMs: number) => new Date(timeOrigin.getTime() + clockMs);

    const lapsByPidTeam = new Map<string, lap[]>();
    const areLapsAvailable = lapClocksByPidTeam !== NO_LAP_CLOCKS;
    for (const team of ranking.teams) {
        const lapClocks = lapClocksByPidTeam.get(team.pidTeam) ?? [];
        const raceStartClockMs = raceStartClocks.get(team.race) ?? null;

        const laps = normalizeTeamLapClocks(team, lapClocks, raceStartClockMs).map((lapClock) => ({
            lapNumber: lapClock.lapNumber,
            passageAt: toDate(lapClock.passageClockMs),
            lapTimeMs: lapClock.lapTimeMs,
        }));

        lapsByPidTeam.set(team.pidTeam, laps);
    }

    const raceIds = [...new Set(ranking.teams.map((team) => team.race))];
    const races: race[] = raceIds.map((raceId) => {
        const raceStartClockMs = raceStartClocks.get(raceId);

        return { id: raceId, startAt: raceStartClockMs === undefined ? null : toDate(raceStartClockMs) };
    });

    return { fetchedAt: ranking.fetchedAt, races, teams: ranking.teams, lapsByPidTeam, areLapsAvailable };
}

/**
 * Finds when each race started on the clock of the timing system.
 *
 * RaceResult does not provide the start of a race. It is deduced from the teams whose laps are up to date:
 * their total race time ends at their last passage, so the race started "total time" before it.
 * The median absorbs the rounding of the total time to the second.
 * @returns The start clock of every race for which at least one team allows the deduction.
 */
function inferRaceStartClocks(teams: teamRanking[], lapClocksByPidTeam: lapClocksByPidTeam): Map<string, number> {
    const candidatesByRace = new Map<string, number[]>();

    for (const team of teams) {
        const lapClocks = lapClocksByPidTeam.get(team.pidTeam) ?? [];
        if (team.lapsCount === 0 || lapClocks.length !== team.lapsCount) {
            continue;
        }

        const lastPassageClockMs = lapClocks[lapClocks.length - 1].passageClockMs;
        const candidates = candidatesByRace.get(team.race) ?? [];
        candidates.push(lastPassageClockMs - team.totalTimeMs);
        candidatesByRace.set(team.race, candidates);
    }

    const raceStartClocks = new Map<string, number>();
    for (const [raceId, candidates] of candidatesByRace) {
        raceStartClocks.set(raceId, Math.round(median(candidates) as number));
    }

    return raceStartClocks;
}

/**
 * Fixes the laps of a team so that they are consistent with its ranking.
 */
function normalizeTeamLapClocks(
    team: teamRanking,
    lapClocks: lapClockRaceresult[],
    raceStartClockMs: number | null,
): normalizedLapClock[] {
    const normalizedLapClocks: normalizedLapClock[] = lapClocks.map((lapClock) => ({
        lapNumber: lapClock.lapNumber,
        passageClockMs: lapClock.passageClockMs,
        lapTimeMs: resolveLapTimeMs(lapClock, raceStartClockMs),
    }));

    const pendingLapClock = buildPendingLapClock(team, normalizedLapClocks, raceStartClockMs);
    if (pendingLapClock) {
        normalizedLapClocks.push(pendingLapClock);
    }

    return normalizedLapClocks;
}

/**
 * Computes the real duration of a lap.
 *
 * When the start of the race is not configured in RaceResult, the first lap time is reported
 * as the passage clock ("22:06:32.88" instead of "06:30.08"). It is recomputed from the start of the race.
 * @returns The lap time, or null when the lap was completed before the start of the race.
 */
function resolveLapTimeMs(lapClock: lapClockRaceresult, raceStartClockMs: number | null): number | null {
    const isLapTimeReliable = lapClock.lapNumber !== 1 || lapClock.lapTimeMs !== lapClock.passageClockMs;
    if (isLapTimeReliable) {
        return lapClock.lapTimeMs;
    }

    if (raceStartClockMs === null || lapClock.passageClockMs < raceStartClockMs) {
        return null;
    }

    return lapClock.passageClockMs - raceStartClockMs;
}

/**
 * Builds the lap a team just completed when the ranking already counts it but the laps list does not yet.
 *
 * The laps list is refreshed less often than the ranking. Deducing the missing lap from the total race time
 * keeps both consistent, at the cost of a precision limited to the second until the next refresh.
 * @returns The missing lap, or null when the laps are up to date or more than one lap is missing.
 */
function buildPendingLapClock(
    team: teamRanking,
    lapClocks: normalizedLapClock[],
    raceStartClockMs: number | null,
): normalizedLapClock | null {
    const isExactlyOneLapMissing = lapClocks.length === team.lapsCount - 1;
    if (!isExactlyOneLapMissing || raceStartClockMs === null) {
        return null;
    }

    const passageClockMs = raceStartClockMs + team.totalTimeMs;
    const previousPassageClockMs = lapClocks.length > 0 ? lapClocks[lapClocks.length - 1].passageClockMs : raceStartClockMs;

    return {
        lapNumber: team.lapsCount,
        passageClockMs: passageClockMs,
        lapTimeMs: Math.max(0, passageClockMs - previousPassageClockMs),
    };
}
