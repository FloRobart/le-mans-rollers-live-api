import { z } from "zod";
import * as Schemas from "./favorites.schema";

/*==========*/
/* External */
/*==========*/
export type favoriteDossardExternal = z.infer<typeof Schemas.favoriteDossardExternalSchema>;

export type favoritesExternal = z.infer<typeof Schemas.favoritesExternalSchema>;

/*==========*/
/* Internal */
/*==========*/
export type favoriteDossard = z.infer<typeof Schemas.favoriteDossardSchema>;

export type favorites = z.infer<typeof Schemas.favoritesSchema>;
