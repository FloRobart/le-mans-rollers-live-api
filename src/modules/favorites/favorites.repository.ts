import { Database } from "../../core/models/Database.model";



/*========*/
/* SELECT */
/*========*/
/**
 * Retrieves the dossards of the favorite teams of a user, the oldest favorite first.
 * @param userId The ID of the user.
 * @param eventId The ID of the event.
 * @returns A promise that resolves to the dossards of the favorite teams.
 */
export async function selectFavoriteDossards(userId: number, eventId: string): Promise<string[]> {
    const rows = await Database.execute<{ dossard: string }>({
        text: "SELECT dossard FROM favorites WHERE user_id = $1 AND event_id = $2 ORDER BY created_at, dossard",
        values: [userId, eventId],
    });

    return rows.map((row) => row.dossard);
}

/*========*/
/* INSERT */
/*========*/
/**
 * Adds a team to the favorites of a user. Nothing happens when the team is already a favorite.
 * @param userId The ID of the user.
 * @param eventId The ID of the event.
 * @param dossard The dossard of the team.
 */
export async function insertFavorite(userId: number, eventId: string, dossard: string): Promise<void> {
    await Database.execute({
        text: "INSERT INTO favorites (user_id, event_id, dossard) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING",
        values: [userId, eventId, dossard],
    });
}

/*========*/
/* UPDATE */
/*========*/
/**
 * Moves the favorites of every user from an event identifier to another one.
 *
 * A favorite already stored under the new identifier is left as is.
 * @param previousEventId The identifier the favorites are stored under.
 * @param newEventId The identifier to store them under.
 */
export async function updateFavoritesEventId(previousEventId: string, newEventId: string): Promise<void> {
    await Database.execute({
        text: `
            UPDATE favorites
            SET event_id = $2
            WHERE event_id = $1
              AND NOT EXISTS (
                  SELECT 1
                  FROM favorites AS moved
                  WHERE moved.event_id = $2 AND moved.user_id = favorites.user_id AND moved.dossard = favorites.dossard
              )
        `,
        values: [previousEventId, newEventId],
    });
}

/*========*/
/* DELETE */
/*========*/
/**
 * Removes a team from the favorites of a user. Nothing happens when the team is not a favorite.
 * @param userId The ID of the user.
 * @param eventId The ID of the event.
 * @param dossard The dossard of the team.
 */
export async function deleteFavorite(userId: number, eventId: string, dossard: string): Promise<void> {
    await Database.execute({
        text: "DELETE FROM favorites WHERE user_id = $1 AND event_id = $2 AND dossard = $3",
        values: [userId, eventId, dossard],
    });
}
