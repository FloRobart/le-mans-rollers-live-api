import { z } from "zod";
import { lapSchema, teamSchema } from "./teams.internal.schema";

/*======*/
/* Mock */
/*======*/
/**
 * Zod schema for validating the mock structure of results data.
 */
export const teamMockSchema = z.array(z.string()).length(10);

/**
 * Zod schema for validating the mock structure of results laps data.
 */
export const lapMockSchema = z.array(z.string()).length(5);

/*==================*/
/* Mock to Internal */
/*==================*/
export const teamMockToInternalSchema = teamMockSchema.transform((data) => {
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

export const lapMockToInternalSchema = lapMockSchema.transform((data) => {
    return lapSchema.parse({
        dossard: data[0],
        pidTeam: data[1],
        lapNumber: parseInt(data[2]),
        totalTime: data[3],
        lapTime: data[4],
    });
});
