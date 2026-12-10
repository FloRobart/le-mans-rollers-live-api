import { z } from "zod";
import * as Schemas from "./event.schema";

/*==========*/
/* External */
/*==========*/
export type eventRaceExternal = z.infer<typeof Schemas.eventRaceExternalSchema>;

export type eventExternal = z.infer<typeof Schemas.eventExternalSchema>;

/*==========*/
/* Internal */
/*==========*/
export type eventRace = z.infer<typeof Schemas.eventRaceSchema>;

export type event = z.infer<typeof Schemas.eventSchema>;
