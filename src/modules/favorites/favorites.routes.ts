import { Router } from "express";
import * as Controller from "./favorites.controller";
import { favoriteDossardExternalSchema } from "./favorites.schema";
import { requestValidator } from "../../core/middlewares/requestValidator.middleware";

const router = Router();

/**
 * @swagger
 * /favorites:
 *   get:
 *     tags:
 *       - Favorites
 *     summary: Retrieve the favorite teams
 *     description: Retrieve the favorite teams of the authenticated user for the current event.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The dossards of the favorite teams.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Favorites'
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       503:
 *         description: The favorites storage is unavailable.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error503'
 */
router.get("/", Controller.selectFavorites);

/**
 * @swagger
 * /favorites/{dossard}:
 *   put:
 *     tags:
 *       - Favorites
 *     summary: Add a favorite team
 *     description: Add a team to the favorites of the authenticated user. Nothing happens when it is already a favorite.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/FavoriteDossard'
 *     responses:
 *       204:
 *         description: The team is a favorite.
 *       400:
 *         description: Invalid dossard, or maximum number of favorites reached.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error400'
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       503:
 *         description: The favorites storage is unavailable.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error503'
 */
router.put("/:dossard", requestValidator(favoriteDossardExternalSchema), Controller.insertFavorite);

/**
 * @swagger
 * /favorites/{dossard}:
 *   delete:
 *     tags:
 *       - Favorites
 *     summary: Remove a favorite team
 *     description: Remove a team from the favorites of the authenticated user. Nothing happens when it is not a favorite.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - $ref: '#/components/parameters/FavoriteDossard'
 *     responses:
 *       204:
 *         description: The team is not a favorite anymore.
 *       400:
 *         description: Invalid dossard.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error400'
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       503:
 *         description: The favorites storage is unavailable.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error503'
 */
router.delete("/:dossard", requestValidator(favoriteDossardExternalSchema), Controller.deleteFavorite);

export default router;
