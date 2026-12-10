/*============*/
/* PARAMETERS */
/*============*/
/**
 * @swagger
 * components:
 *   parameters:
 *     TeamsDossard:
 *       in: query
 *       name: dossard
 *       schema:
 *         type: string
 *       description: Keep only the team wearing this dossard.
 *     TeamsTeamName:
 *       in: query
 *       name: teamName
 *       schema:
 *         type: string
 *       description: Keep only the teams with exactly this name (case and accents ignored).
 *     TeamsNationality:
 *       in: query
 *       name: nationality
 *       schema:
 *         type: string
 *         example: FR
 *       description: Keep only the teams of this country (ISO 3166-1 alpha-2 code).
 *     TeamsRace:
 *       in: query
 *       name: race
 *       schema:
 *         type: string
 *         example: 14H
 *       description: Keep only the teams of this race.
 *     TeamsCategory:
 *       in: query
 *       name: category
 *       schema:
 *         type: string
 *         example: 24h SOLO Homme
 *       description: Keep only the teams of this category.
 *     TeamsMinDistance:
 *       in: query
 *       name: minDistance
 *       schema:
 *         type: number
 *       description: Keep only the teams that covered at least this distance, in kilometers.
 *     TeamsMinAverageSpeed:
 *       in: query
 *       name: minAverageSpeed
 *       schema:
 *         type: number
 *       description: Keep only the teams with at least this average speed, in kilometers per hour.
 *     TeamsMinLapsCount:
 *       in: query
 *       name: minLapsCount
 *       schema:
 *         type: integer
 *       description: Keep only the teams that completed at least this number of laps.
 *     TeamsSearch:
 *       in: query
 *       name: search
 *       schema:
 *         type: string
 *       description: >
 *         Keep only the teams matching this text: beginning of the dossard, country code,
 *         part of the category or team name (typos tolerated on the name).
 *     TeamsPage:
 *       in: query
 *       name: page
 *       schema:
 *         type: integer
 *         minimum: 1
 *         default: 1
 *       description: The page number.
 *     TeamsLimit:
 *       in: query
 *       name: limit
 *       schema:
 *         type: integer
 *         minimum: 1
 *         maximum: 1000
 *         default: 1000
 *       description: The number of teams per page.
 */

/*=========*/
/* SCHEMAS */
/*=========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     Team:
 *       type: object
 *       required:
 *         - dossard
 *         - pidTeam
 *         - race
 *         - generalRank
 *         - teamName
 *         - nationalityCode
 *         - category
 *         - categoryRank
 *         - lapsCount
 *         - distanceKm
 *         - averageSpeedKmh
 *         - totalTimeMs
 *         - lastPassageAt
 *         - lastLapTimeMs
 *         - bestLapTimeMs
 *       properties:
 *         dossard:
 *           type: string
 *           example: "70"
 *         pidTeam:
 *           type: string
 *           description: Identifier of the team in the timing system.
 *           example: "70"
 *         race:
 *           type: string
 *           description: Race the team takes part in. Each race has its own ranking.
 *           example: 14H
 *         generalRank:
 *           type: integer
 *           nullable: true
 *           description: Rank in the race. Null while the team is not ranked.
 *           example: 3
 *         teamName:
 *           type: string
 *           example: GROL VANNES
 *         nationalityCode:
 *           type: string
 *           nullable: true
 *           description: ISO 3166-1 alpha-2 country code.
 *           example: FR
 *         category:
 *           type: string
 *           example: 24h PRESTIGE Homme / Mixte
 *         categoryRank:
 *           type: integer
 *           nullable: true
 *           description: Rank in the category. Null while the team is not ranked.
 *           example: 2
 *         lapsCount:
 *           type: integer
 *           example: 112
 *         distanceKm:
 *           type: number
 *           example: 468.72
 *         averageSpeedKmh:
 *           type: number
 *           example: 33.38
 *         totalTimeMs:
 *           type: integer
 *           description: Race time at the last passage of the team, in milliseconds.
 *           example: 50562000
 *         lastPassageAt:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: Date of the last passage. The lap in progress started at this moment.
 *         lastLapTimeMs:
 *           type: integer
 *           nullable: true
 *           description: Duration of the last completed lap, in milliseconds.
 *           example: 385800
 *         bestLapTimeMs:
 *           type: integer
 *           nullable: true
 *           description: Duration of the fastest lap, in milliseconds.
 *           example: 342470
 *
 *     Lap:
 *       type: object
 *       required:
 *         - lapNumber
 *         - passageAt
 *         - lapTimeMs
 *       properties:
 *         lapNumber:
 *           type: integer
 *           example: 2
 *         passageAt:
 *           type: string
 *           format: date-time
 *           description: Date at which the team completed the lap.
 *         lapTimeMs:
 *           type: integer
 *           nullable: true
 *           description: Duration of the lap, in milliseconds. Null when it cannot be known.
 *           example: 385800
 *
 *     TeamWithLaps:
 *       allOf:
 *         - $ref: '#/components/schemas/Team'
 *         - type: object
 *           required:
 *             - laps
 *           properties:
 *             laps:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Lap'
 *
 *     Pagination:
 *       type: object
 *       required:
 *         - page
 *         - limit
 *         - totalItems
 *         - totalPages
 *         - hasNextPage
 *         - hasPreviousPage
 *       properties:
 *         page:
 *           type: integer
 *         limit:
 *           type: integer
 *         totalItems:
 *           type: integer
 *         totalPages:
 *           type: integer
 *         hasNextPage:
 *           type: boolean
 *         hasPreviousPage:
 *           type: boolean
 *
 *     TeamsWithPagination:
 *       type: object
 *       required:
 *         - data
 *         - pagination
 *       properties:
 *         data:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Team'
 *         pagination:
 *           $ref: '#/components/schemas/Pagination'
 *
 *     TeamsWithLapsWithPagination:
 *       type: object
 *       required:
 *         - data
 *         - pagination
 *       properties:
 *         data:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/TeamWithLaps'
 *         pagination:
 *           $ref: '#/components/schemas/Pagination'
 *
 *     TeamsCount:
 *       type: object
 *       required:
 *         - count
 *       properties:
 *         count:
 *           type: integer
 *           example: 523
 */
