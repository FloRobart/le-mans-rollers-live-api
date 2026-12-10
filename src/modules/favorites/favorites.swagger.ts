/*============*/
/* PARAMETERS */
/*============*/
/**
 * @swagger
 * components:
 *   parameters:
 *     FavoriteDossard:
 *       in: path
 *       name: dossard
 *       required: true
 *       schema:
 *         type: string
 *         example: "70"
 *       description: The dossard of the team.
 */

/*=========*/
/* SCHEMAS */
/*=========*/
/**
 * @swagger
 * components:
 *   schemas:
 *     Favorites:
 *       type: object
 *       required:
 *         - dossards
 *       properties:
 *         dossards:
 *           type: array
 *           description: Dossards of the favorite teams, the oldest favorite first.
 *           items:
 *             type: string
 *           example: ["70", "112"]
 */
