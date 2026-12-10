const MILLISECONDS_PER_SECOND = 1000;
const MILLISECONDS_PER_MINUTE = 60 * MILLISECONDS_PER_SECOND;
const MILLISECONDS_PER_HOUR = 60 * MILLISECONDS_PER_MINUTE;

/* Optional hours, then minutes and seconds with optional decimals: "36:05:48.21", "2:16:39.54", "06:25.80" */
const CLOCK_PATTERN = /^(?:(\d+):)?(\d{1,2}):(\d{1,2}(?:\.\d+)?)$/;



/**
 * Converts a clock string to milliseconds.
 *
 * Hours are not capped at 24 because timing systems keep counting past midnight ("36:05:48.21").
 * @param clock The clock string, formatted as "HH:MM:SS", "HH:MM:SS.cc", "H:MM:SS.cc" or "MM:SS.cc".
 * @returns The number of milliseconds, or null when the string is not a valid clock value.
 */
export function parseClockToMilliseconds(clock: string): number | null {
    const match = CLOCK_PATTERN.exec(clock.trim());
    if (!match) {
        return null;
    }

    const hours = Number(match[1] ?? 0);
    const minutes = Number(match[2]);
    const seconds = Number(match[3]);

    return hours * MILLISECONDS_PER_HOUR
        + minutes * MILLISECONDS_PER_MINUTE
        + Math.round(seconds * MILLISECONDS_PER_SECOND);
}
