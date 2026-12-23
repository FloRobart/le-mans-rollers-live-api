import type { lap, race, teamRanking, teamsSnapshot } from "../teams.types";

import AppConfig from "../../../config/AppConfig";
import { TeamsMockRepository, type mockFiles } from "./teams.mock.repository";



const MILLISECONDS_PER_SECOND = 1000;
const MILLISECONDS_PER_HOUR = 3_600_000;

/**
 * Team at a given time of the replay, with the information needed to rank it.
 */
type replayedTeam = { ranking: teamRanking; lastPassageMs: number | null };



/**
 * Repository simulating a race in progress from the files of a finished event.
 *
 * The recorded event is shifted in time so that it starts when the server starts: at any moment,
 * only the laps already completed at this point of the race are visible, and the ranking is
 * recomputed from them. It makes the live features testable while no real race is running.
 */
export class TeamsReplayRepository extends TeamsMockRepository {
    private readonly startedAtMs = Date.now();
    private lastFrame: { second: number; snapshot: teamsSnapshot } | null = null;

    /**
     * @param startOffsetMs Race time already elapsed when the replay begins.
     * @param files Captures of the RaceResult lists to replay.
     * @param timeOrigin Real date matching 00:00:00 on the clock of the timing system.
     */
    constructor(
        private readonly startOffsetMs: number = AppConfig.replay_start_offset,
        files?: mockFiles,
        timeOrigin?: Date,
    ) {
        super(files, timeOrigin);
    }

    async selectSnapshot(): Promise<teamsSnapshot> {
        const recordedSnapshot = await super.selectSnapshot();
        const nowMs = Date.now();
        const currentSecond = Math.floor(nowMs / MILLISECONDS_PER_SECOND);

        /* Passages are far less frequent than requests: one frame per second is enough */
        if (this.lastFrame?.second === currentSecond) {
            return this.lastFrame.snapshot;
        }

        const snapshot = this.buildFrame(recordedSnapshot, nowMs);
        this.lastFrame = { second: currentSecond, snapshot };

        return snapshot;
    }

    /**
     * Builds the state of the event as it was at the current point of the replay.
     */
    private buildFrame(recordedSnapshot: teamsSnapshot, nowMs: number): teamsSnapshot {
        const replayStartMs = findFirstRaceStartMs(recordedSnapshot) + this.startOffsetMs;
        const shiftMs = this.startedAtMs - replayStartMs;
        const recordedNowMs = nowMs - shiftMs;

        const raceStartMsById = new Map(recordedSnapshot.races.map((race) => [race.id, race.startAt?.getTime() ?? null]));
        const lapLengthKm = computeLapLengthKm(recordedSnapshot.teams);

        const lapsByPidTeam = new Map<string, lap[]>();
        const replayedTeams: replayedTeam[] = [];

        for (const team of recordedSnapshot.teams) {
            const recordedLaps = recordedSnapshot.lapsByPidTeam.get(team.pidTeam) ?? [];
            const completedLaps = recordedLaps.filter((recordedLap) => recordedLap.passageAt.getTime() <= recordedNowMs);
            const raceStartMs = raceStartMsById.get(team.race) ?? null;

            replayedTeams.push(replayTeam(team, completedLaps, raceStartMs, lapLengthKm));
            lapsByPidTeam.set(team.pidTeam, shiftLaps(completedLaps, shiftMs));
        }

        return {
            fetchedAt: new Date(nowMs),
            races: shiftRaces(recordedSnapshot.races, shiftMs),
            teams: rankTeams(replayedTeams, recordedSnapshot.races),
            lapsByPidTeam: lapsByPidTeam,
            areLapsAvailable: recordedSnapshot.areLapsAvailable,
        };
    }
}



/*======*/
/* Time */
/*======*/
function findFirstRaceStartMs(recordedSnapshot: teamsSnapshot): number {
    const raceStarts = recordedSnapshot.races
        .filter((race) => race.startAt !== null)
        .map((race) => (race.startAt as Date).getTime());

    /* Without any known race start, the replay begins when the recorded data was loaded: every lap is visible */
    return raceStarts.length > 0 ? Math.min(...raceStarts) : recordedSnapshot.fetchedAt.getTime();
}

function shiftLaps(laps: lap[], shiftMs: number): lap[] {
    return laps.map((recordedLap) => ({
        ...recordedLap,
        passageAt: new Date(recordedLap.passageAt.getTime() + shiftMs),
    }));
}

function shiftRaces(races: race[], shiftMs: number): race[] {
    return races.map((race) => ({
        ...race,
        startAt: race.startAt ? new Date(race.startAt.getTime() + shiftMs) : null,
    }));
}



/*=========*/
/* Ranking */
/*=========*/
function computeLapLengthKm(teams: teamRanking[]): number {
    const teamWithLaps = teams.find((team) => team.lapsCount > 0);

    return teamWithLaps ? teamWithLaps.distanceKm / teamWithLaps.lapsCount : 0;
}

/**
 * Recomputes the figures of a team from the laps it completed at the current point of the replay.
 */
function replayTeam(team: teamRanking, completedLaps: lap[], raceStartMs: number | null, lapLengthKm: number): replayedTeam {
    const lastPassageMs = completedLaps.length > 0 ? completedLaps[completedLaps.length - 1].passageAt.getTime() : null;
    const distanceKm = roundTo(completedLaps.length * lapLengthKm, 3);
    const totalTimeMs = computeTotalTimeMs(lastPassageMs, raceStartMs);

    return {
        lastPassageMs: lastPassageMs,
        ranking: {
            ...team,
            generalRank: null,
            categoryRank: null,
            lapsCount: completedLaps.length,
            distanceKm: distanceKm,
            averageSpeedKmh: totalTimeMs > 0 ? roundTo(distanceKm / (totalTimeMs / MILLISECONDS_PER_HOUR), 2) : 0,
            totalTimeMs: totalTimeMs,
        },
    };
}

/**
 * Computes the race time of a team at its last passage, truncated to the second like RaceResult does.
 */
function computeTotalTimeMs(lastPassageMs: number | null, raceStartMs: number | null): number {
    if (lastPassageMs === null || raceStartMs === null) {
        return 0;
    }

    /* Laps completed before the official start of the race do not count as race time */
    const elapsedMs = Math.max(0, lastPassageMs - raceStartMs);

    return Math.floor(elapsedMs / MILLISECONDS_PER_SECOND) * MILLISECONDS_PER_SECOND;
}

/**
 * Ranks the teams race by race, in the order of the races.
 */
function rankTeams(replayedTeams: replayedTeam[], races: race[]): teamRanking[] {
    return races.flatMap((race) => {
        return rankRaceTeams(replayedTeams.filter((replayedTeam) => replayedTeam.ranking.race === race.id));
    });
}

/**
 * Ranks the teams of a race: the most laps first, then the earliest to complete them.
 * Teams without any lap are not ranked and come last.
 */
function rankRaceTeams(raceTeams: replayedTeam[]): teamRanking[] {
    const rankedTeams = raceTeams
        .filter((replayedTeam) => replayedTeam.ranking.lapsCount > 0)
        .sort(compareByProgress);

    const lastRankByCategory = new Map<string, number>();

    rankedTeams.forEach(({ ranking }, index) => {
        ranking.generalRank = index + 1;
        ranking.categoryRank = (lastRankByCategory.get(ranking.category) ?? 0) + 1;

        lastRankByCategory.set(ranking.category, ranking.categoryRank);
    });

    const unrankedTeams = raceTeams.filter((replayedTeam) => replayedTeam.ranking.lapsCount === 0);

    return [...rankedTeams, ...unrankedTeams].map((replayedTeam) => replayedTeam.ranking);
}

function compareByProgress(first: replayedTeam, second: replayedTeam): number {
    const lapsDifference = second.ranking.lapsCount - first.ranking.lapsCount;
    if (lapsDifference !== 0) {
        return lapsDifference;
    }

    return (first.lastPassageMs ?? 0) - (second.lastPassageMs ?? 0);
}

function roundTo(value: number, decimals: number): number {
    const factor = 10 ** decimals;

    return Math.round(value * factor) / factor;
}
