/*========*/
/* SELECT */
/*========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     Teams:
 *       type: object
 *       required:
 *         - data
 *         - pagination
 *       properties:
 *         data:
 *           type: object
 *           required:
 *             - dossard
 *             - pidTeam
 *             - generalRank
 *             - teamName
 *             - nationalityImage
 *             - laps
 *             - distance
 *             - averageSpeed
 *             - totalTime
 *             - category
 *           properties:
 *             dossard:
 *               type: string
 *             pidTeam:
 *               type: string
 *             rank:
 *               type: number
 *             teamName:
 *               type: string
 *             nationalityImage:
 *               type: string
 *             laps:
 *               type: number
 *             distance:
 *               type: number
 *             averageSpeed:
 *               type: number
 *             totalTime:
 *               type: string
 *             category:
 *               type: string
 *         pagination:
 *           type: object
 *           required:
 *             - page
 *             - limit
 *             - totalItems
 *             - totalPages
 *             - hasNextPage
 *             - hasPreviousPage
 *           properties:
 *             page:
 *               type: number
 *             limit:
 *               type: number
 *             totalItems:
 *               type: number
 *             totalPages:
 *               type: number
 *             hasNextPage:
 *               type: boolean
 *               default: false
 *             hasPreviousPage:
 *               type: boolean
 *               default: false
 * 
 *     TeamsWithLaps:
 *       type: object
 *       required:
 *         - dossard
 *         - pidTeam
 *         - generalRank
 *         - teamName
 *         - nationalityImage
 *         - distance
 *         - averageSpeed
 *         - totalTime
 *         - category
 *         - lapsCount
 *         - laps
 *       properties:
 *         dossard:
 *           type: string
 *         pidTeam:
 *           type: string
 *         rank:
 *           type: number
 *         teamName:
 *           type: string
 *         nationalityImage:
 *           type: string
 *         distance:
 *           type: number
 *         averageSpeed:
 *           type: number
 *         totalTime:
 *           type: string
 *         category:
 *           type: string
 *         lapsCount:
 *           type: number
 *         laps:
 *           type: array
 *           items:
 *             type: object
 *             required:
 *               - lapNumber
 *               - time
 *               - lapTime
 *             properties:
 *               lapNumber:
 *                 type: number
 *               time:
 *                 type: string
 *               lapTime:
 *                 type: string
 *
 *     Laps:
 *       type: object
 *       required:
 *         - dossard
 *         - pidTeam
 *         - generalRank
 *         - time
 *         - lapsTime
 *       properties:
 *         dossard:
 *           type: string
 *         pidTeam:
 *           type: string
 *         rank:
 *           type: number
 *         time:
 *           type: string
 *         lapsTime:
 *           type: string
 */
