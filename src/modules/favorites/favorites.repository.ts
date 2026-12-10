import { Database } from "../../core/models/Database.model";



/*========*/
/* CREATE */
/*========*/
/**
 * Creates the table storing the favorite teams of the users, unless it already exists.
 *
 * Favorites are stored per event because dossards are assigned again to other teams from one event to the next.
 */
export async function createFavoritesTable(): Promise<void> {
    await Database.execute({
        text: `
            CREATE TABLE IF NOT EXISTS favorites (
                user_id    INTEGER     NOT NULL,
                event_id   VARCHAR(64) NOT NULL,
                dossard    VARCHAR(32) NOT NULL,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                PRIMARY KEY (user_id, event_id, dossard)
            )
        `,
        values: [],
    });
}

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
