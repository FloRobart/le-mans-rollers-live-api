import { z } from "zod";
import { lapSchema, teamSchema } from "./teams.internal.schema";

/*============*/
/* Raceresult */
/*============*/
/**
 * Zod schema for validating the source structure of results data.
 *
 * The source is 'my4.raceresult.com'. The timing chip supplier for the 24 Hours of Le Mans roller race.
 *
 * Results data is represented a team's performance in a race
 */
export const teamRaceresultSchema = z.array(z.string()).length(10);

/**
 * Zod schema for validating the source structure of results laps data.
 *
 * The source is 'my4.raceresult.com'. The timing chip supplier for the 24 Hours of Le Mans roller race.
 *
 * Results laps data is represented a team's performance in a race
 */
export const lapRaceresultSchema = z.array(z.string()).length(5);

/*========================*/
/* Raceresult to Internal */
/*========================*/
export const teamRaceresultToInternalSchema = teamRaceresultSchema.transform((data) => {
    return teamSchema.parse({
        dossard: data[0],
        pidTeam: data[1],
        generalRank: parseInt(data[2].replace(".", "")),
        teamName: data[3],
        nationalityImage: data[4].replace("[img:", "").replace("]", ""),
        lapsCount: parseInt(data[5]),
        distance: parseFloat(data[6]),
        averageSpeed: parseFloat(data[7]),
        totalTime: data[8],
        category: data[9],
    });
});

export const lapRaceresultToInternalSchema = lapRaceresultSchema.transform((data) => {
    return lapSchema.parse({
        dossard: data[0],
        pidTeam: data[1],
        lapNumber: parseInt(data[2]),
        totalTime: data[3],
        lapTime: data[4],
    });
});
