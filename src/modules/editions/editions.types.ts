import { z } from "zod";
import * as Schemas from "./editions.schema";

/*==========*/
/* Internal */
/*==========*/
export type editionYear = z.infer<typeof Schemas.editionYearSchema>;

export type edition = z.infer<typeof Schemas.editionSchema>;

export type editions = z.infer<typeof Schemas.editionsSchema>;

export type storedEdition = z.infer<typeof Schemas.storedEditionSchema>;

export type storedEditionWithResults = z.infer<typeof Schemas.storedEditionWithResultsSchema>;
