/*=========*/
/* SCHEMAS */
/*=========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     LiveEditionSettings:
 *       type: object
 *       required: [eventId, eventName, raceDate, rankingUrl, lapsUrl]
 *       properties:
 *         eventId:
 *           type: string
 *           description: Identifier under which the favorites are stored, different for each edition.
 *           example: 24h-rollers-2026
 *         eventName:
 *           type: string
 *           example: 24 Heures Rollers
 *         raceDate:
 *           type: string
 *           format: date
 *           description: Day matching 00:00:00 on the clock of the timing system. Its year identifies the edition.
 *           example: "2026-07-11"
 *         rankingUrl:
 *           type: string
 *           description: Address of the RaceResult ranking list.
 *         lapsUrl:
 *           type: string
 *           description: Address of the detail of a team on RaceResult without its pid, empty when the laps are not published.
 *     LiveEdition:
 *       allOf:
 *         - $ref: '#/components/schemas/LiveEditionSettings'
 *         - type: object
 *           required: [timingState, teamsCount]
 *           properties:
 *             timingState:
 *               type: string
 *               enum: [available, lapsUnavailable, unavailable, over]
 *               description: What RaceResult currently provides. "over" means that it is not read anymore.
 *             teamsCount:
 *               type: integer
 *               description: Number of teams in the ranking, 0 when it is not read.
 *               example: 523
 *     RaceresultLists:
 *       type: object
 *       required: [eventName, raceDate, rankingUrl, lapsUrl]
 *       properties:
 *         eventName:
 *           type: string
 *           example: 24H Rollers du Mans
 *         raceDate:
 *           type: string
 *           format: date
 *           nullable: true
 *           description: First day of the event, null when RaceResult does not give it.
 *           example: "2026-07-11"
 *         rankingUrl:
 *           type: string
 *         lapsUrl:
 *           type: string
 */
