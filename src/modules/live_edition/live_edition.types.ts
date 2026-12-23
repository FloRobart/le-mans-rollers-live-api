import { z } from "zod";
import * as Schemas from "./live_edition.schema";

/*==========*/
/* External */
/*==========*/
export type liveEditionExternal = z.infer<typeof Schemas.liveEditionExternalSchema>;

/*==========*/
/* Internal */
/*==========*/
export type liveEditionSettings = z.infer<typeof Schemas.liveEditionSettingsSchema>;

export type liveEdition = z.infer<typeof Schemas.liveEditionSchema>;

export type raceresultEvent = z.infer<typeof Schemas.raceresultEventSchema>;

export type raceresultLists = z.infer<typeof Schemas.raceresultListsSchema>;
