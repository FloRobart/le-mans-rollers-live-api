/*=========*/
/* SCHEMAS */
/*=========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     EventRace:
 *       type: object
 *       required:
 *         - id
 *         - startAt
 *         - durationMs
 *         - teamsCount
 *       properties:
 *         id:
 *           type: string
 *           description: Label of the race, used as the `race` of a team.
 *           example: 14H
 *         startAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: Start of the race. Null while it cannot be deduced from the timing data.
 *         durationMs:
 *           type: integer
 *           nullable: true
 *           description: Duration of the race, in milliseconds. Null when the label of the race does not contain it.
 *           example: 50400000
 *         teamsCount:
 *           type: integer
 *           example: 434
 *
 *     Event:
 *       type: object
 *       required:
 *         - id
 *         - year
 *         - name
 *         - isLive
 *         - serverTime
 *         - lastUpdatedAt
 *         - refreshIntervalSeconds
 *         - lapLengthKm
 *         - races
 *       properties:
 *         id:
 *           type: string
 *           example: 24h-rollers-2026
 *         year:
 *           type: integer
 *           description: Year of the edition.
 *           example: 2026
 *         name:
 *           type: string
 *           example: 24 Heures Rollers
 *         isLive:
 *           type: boolean
 *           description: >
 *             True for the edition whose results are read live from the timing system.
 *             The results of the other editions never change: refreshing them is useless.
 *         serverTime:
 *           type: string
 *           format: date-time
 *           description: Current time of the server, to correct the clock of the client.
 *         lastUpdatedAt:
 *           type: string
 *           format: date-time
 *           description: Date at which the timing data was last read from its source.
 *         refreshIntervalSeconds:
 *           type: integer
 *           description: Interval at which the timing data changes. Refreshing more often is useless.
 *           example: 10
 *         lapLengthKm:
 *           type: number
 *           nullable: true
 *           description: Length of a lap, in kilometers. Null while no team completed a lap.
 *           example: 4.185
 *         races:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/EventRace'
 */
