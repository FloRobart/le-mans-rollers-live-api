/* The clock of the timing system is the local time of Le Mans */
const RACE_TIME_ZONE = "Europe/Paris";

/* The Swedish format of a date is the ISO 8601 one: "2026-07-11 00:00:00" */
const ISO_LIKE_FORMAT = new Intl.DateTimeFormat("sv-SE", {
    timeZone: RACE_TIME_ZONE,
    dateStyle: "short",
    timeStyle: "medium",
});



/**
 * Finds the moment matching 00:00:00 on the clock of the timing system.
 * @param raceDate The day of the race, formatted as "YYYY-MM-DD".
 * @returns Midnight of this day in Le Mans.
 */
export function toRaceTimeOrigin(raceDate: string): Date {
    const utcMidnight = new Date(`${raceDate}T00:00:00Z`);
    const localClock = new Date(`${ISO_LIKE_FORMAT.format(utcMidnight).replace(" ", "T")}Z`);
    const utcOffsetMs = localClock.getTime() - utcMidnight.getTime();

    return new Date(utcMidnight.getTime() - utcOffsetMs);
}

/**
 * Finds the day of the race from the moment matching 00:00:00 on the clock of the timing system.
 * @returns The day in Le Mans, formatted as "YYYY-MM-DD".
 */
export function toRaceDate(raceTimeOrigin: Date): string {
    return ISO_LIKE_FORMAT.format(raceTimeOrigin).split(" ")[0];
}
