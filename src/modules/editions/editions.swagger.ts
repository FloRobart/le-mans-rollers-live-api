/*============*/
/* PARAMETERS */
/*============*/
/**
 * @swagger
 * components:
 *   parameters:
 *     EditionYear:
 *       in: query
 *       name: year
 *       schema:
 *         type: integer
 *         example: 2026
 *       description: >
 *         Year of the edition to read. Without it, the live edition is read.
 *         The available years are listed by `/editions`.
 */

/*=========*/
/* SCHEMAS */
/*=========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     Edition:
 *       type: object
 *       required:
 *         - year
 *         - name
 *         - isLive
 *       properties:
 *         year:
 *           type: integer
 *           description: Year of the edition, which identifies it.
 *           example: 2026
 *         name:
 *           type: string
 *           example: 24 Heures Rollers
 *         isLive:
 *           type: boolean
 *           description: >
 *             True for the edition read live from the timing system, whose results keep changing.
 *             The results of the other editions are final: refreshing them is useless.
 *
 *     Editions:
 *       type: object
 *       required:
 *         - data
 *       properties:
 *         data:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Edition'
 */
