import type { lapClockRaceresult, teamRanking } from "../teams.types";

import type { Readable } from "node:stream";
import axios from "axios";
import { AppError } from "../../../core/models/AppError.model";
import * as logger from "../../../core/utils/logger";
import { lapRaceresultToClockSchema, teamViewRaceresultSchema } from "../schemas/teams.raceresult.schema";



export type lapClocksByPidTeam = Map<string, lapClockRaceresult[]>;

/**
 * Laps of a team, with the ranking it had when they were read: they are read again once it changed.
 */
type teamReading = { lapsCount: number; totalTimeMs: number; readAtMs: number; lapClocks: lapClockRaceresult[] };

const VIEW_TIMEOUT_MS = 10_000;
const VIEW_MAXIMUM_LENGTH = 2 * 1024 * 1024;

/* Few enough not to disturb RaceResult, enough to read the 523 teams of 2026 in less than 20 seconds */
const SIMULTANEOUS_READINGS = 5;

/* Beyond it, RaceResult does not respond anymore: the other teams are left for the next reading */
const MAXIMUM_FAILURES = 20;

/* A correction can change a lap without changing the ranking */
const MAXIMUM_READING_AGE_MS = 60 * 60 * 1000;

/* The clients are not kept waiting for a long reading: it goes on in the background */
const MAXIMUM_WAIT_MS = 5000;

/* A server-sent event ends with an empty line */
const EVENT_SEPARATOR = "\n\n";
const EVENT_DATA_PREFIX = "data:";



/**
 * Reads the laps of the teams on RaceResult, which only provides them one team at a time.
 *
 * The ranking tells which teams completed a lap since they were last read: only these ones are read again.
 */
export class RaceresultLapsReader {
    private readonly readings = new Map<string, teamReading>();
    private pendingReading: Promise<void> | null = null;
    private isFirstReadingComplete = false;
    private lapClocks: lapClocksByPidTeam = new Map();

    /**
     * @param viewUrl Address of the detail of a team, without its pid.
     */
    constructor(private readonly viewUrl: string) {}

    /**
     * Retrieves the laps of every team, once the outdated ones are read again.
     * @param teams The current ranking.
     * @returns The laps of each team. The same object is returned as long as no lap changed.
     * @throws AppError with status 503 until every team was read once: missing laps would look like lost ones.
     */
    async selectLapClocks(teams: teamRanking[]): Promise<lapClocksByPidTeam> {
        if (!this.viewUrl) {
            throw new AppError("The RaceResult URL of the laps is not configured", 500);
        }

        this.pendingReading ??= this.readOutdatedTeams(teams).finally(() => { this.pendingReading = null; });
        await waitAtMost(this.pendingReading, MAXIMUM_WAIT_MS);

        if (!this.isFirstReadingComplete) {
            throw new AppError("The laps of every team are not read yet", 503);
        }

        return this.lapClocks;
    }

    private async readOutdatedTeams(teams: teamRanking[]): Promise<void> {
        const teamsToRead = teams.filter((team) => this.isOutdated(team));
        let failuresCount = 0;
        let successesCount = 0;

        const readNextTeams = async () => {
            while (teamsToRead.length > 0 && failuresCount < MAXIMUM_FAILURES) {
                const team = teamsToRead.shift() as teamRanking;

                try {
                    await this.readTeam(team);
                    successesCount++;
                } catch (error) {
                    failuresCount++;
                    logger.warning(`Laps of the team ${team.dossard} unavailable :`, error instanceof Error ? error.message : error);
                }
            }
        };
        await Promise.all(Array.from({ length: SIMULTANEOUS_READINGS }, readNextTeams));

        if (successesCount > 0) {
            this.lapClocks = new Map([...this.readings].map(([pidTeam, reading]) => [pidTeam, reading.lapClocks]));
        }

        /* A few teams without detail must not hide the laps of all the others */
        const isRaceresultResponding = failuresCount === 0 || (successesCount > 0 && failuresCount < MAXIMUM_FAILURES);
        this.isFirstReadingComplete ||= isRaceresultResponding;
    }

    private isOutdated(team: teamRanking): boolean {
        const reading = this.readings.get(team.pidTeam);
        if (!reading) {
            return team.lapsCount > 0;
        }

        const isRankingChanged = reading.lapsCount !== team.lapsCount || reading.totalTimeMs !== team.totalTimeMs;
        const isLapMissing = reading.lapClocks.length < team.lapsCount;
        const isOld = Date.now() - reading.readAtMs > MAXIMUM_READING_AGE_MS;

        return isRankingChanged || isLapMissing || isOld;
    }

    private async readTeam(team: teamRanking): Promise<void> {
        const url = new URL(this.viewUrl);
        url.searchParams.set("pid", team.pidTeam);

        this.readings.set(team.pidTeam, {
            lapClocks: parseTeamLaps(await fetchFirstEvent(url.toString())),
            lapsCount: team.lapsCount,
            totalTimeMs: team.totalTimeMs,
            readAtMs: Date.now(),
        });
    }
}



/*=========*/
/* HELPERS */
/*=========*/
/**
 * Reads the laps of a team from its detail, sorted by number.
 */
function parseTeamLaps(view: unknown): lapClockRaceresult[] {
    const lists = Object.values(teamViewRaceresultSchema.parse(view).Data.Data.Lists ?? {});

    /* The detail can hold other lists: the one of the laps repeats its columns for each lap number */
    const lapsList = lists.find((list) => list.DataFields.includes("{n}"));
    if (!lapsList) {
        throw new Error("No laps list in the detail of the team");
    }

    return (lapsList.Data ?? [])
        .map((row) => lapRaceresultToClockSchema.parse(row))
        .sort((first, second) => first.lapNumber - second.lapNumber);
}

/**
 * Reads the first event of a server-sent events stream, then closes it.
 *
 * During the race, RaceResult keeps the connection open to send the next laps: waiting for its end would never finish.
 */
async function fetchFirstEvent(url: string): Promise<unknown> {
    const response = await axios.get<Readable>(url, {
        responseType: "stream",
        signal: AbortSignal.timeout(VIEW_TIMEOUT_MS),
        headers: { Accept: "text/event-stream" },
    });
    response.data.setEncoding("utf8");

    let received = "";
    for await (const chunk of response.data) {
        received += (chunk as string).replace(/\r/g, "");

        /* Leaving the loop closes the connection */
        const events = received.split(EVENT_SEPARATOR).slice(0, -1);
        const eventData = events.map(readEventData).find((data) => data !== "");
        if (eventData) {
            return JSON.parse(eventData);
        }

        if (received.length > VIEW_MAXIMUM_LENGTH) {
            break;
        }
    }

    throw new Error("Unexpected detail of the team");
}

function readEventData(event: string): string {
    return event
        .split("\n")
        .filter((line) => line.startsWith(EVENT_DATA_PREFIX))
        .map((line) => line.slice(EVENT_DATA_PREFIX.length))
        .join("\n");
}

/**
 * Waits for a task, but not longer than a delay. The task goes on after it.
 */
async function waitAtMost(task: Promise<void>, delayMs: number): Promise<void> {
    let timer: NodeJS.Timeout | undefined;
    const delay = new Promise<void>((resolve) => { timer = setTimeout(resolve, delayMs); });

    await Promise.race([task, delay]);
    clearTimeout(timer);
}
