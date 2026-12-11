import { Router } from "express";
import * as Controller from "./editions.controller";

const router = Router();

/**
 * @swagger
 * /editions:
 *   get:
 *     tags:
 *       - Editions
 *     summary: Retrieve the editions
 *     description: >
 *       Retrieve the editions whose results can be displayed, the most recent first.
 *       The live edition is read from the timing system, the past editions from the database.
 *       Give the year of an edition to the other routes to read its results.
 *     responses:
 *       200:
 *         description: The editions.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Editions'
 */
router.get("/", Controller.selectEditions);

export default router;
