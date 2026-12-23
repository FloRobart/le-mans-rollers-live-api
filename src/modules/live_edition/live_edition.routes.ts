import { Router } from "express";
import * as Controller from "./live_edition.controller";
import { liveEditionSettingsExternalSchema, raceresultEventExternalSchema } from "./live_edition.schema";
import { requestValidator } from "../../core/middlewares/requestValidator.middleware";

const router = Router();

/**
 * @swagger
 * /admin/live-edition:
 *   get:
 *     tags:
 *       - Administration
 *     summary: Retrieve the settings of the live edition
 *     description: Retrieve the settings of the live edition and what the timing system currently provides. Reserved to the administrators of FlorAccess.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The settings of the live edition.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LiveEdition'
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       403:
 *         description: The user is not an administrator.
 */
router.get("/", Controller.selectLiveEdition);

/**
 * @swagger
 * /admin/live-edition:
 *   put:
 *     tags:
 *       - Administration
 *     summary: Change the settings of the live edition
 *     description: The new settings are used at once, without restarting the server. Reserved to the administrators of FlorAccess.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LiveEditionSettings'
 *     responses:
 *       200:
 *         description: The settings were saved.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LiveEdition'
 *       400:
 *         description: Invalid settings.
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
 *       403:
 *         description: The user is not an administrator.
 *       503:
 *         description: The database is unavailable, nothing was changed.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error503'
 */
router.put("/", requestValidator(liveEditionSettingsExternalSchema), Controller.updateLiveEdition);

/**
 * @swagger
 * /admin/live-edition/raceresult/{eventNumber}:
 *   get:
 *     tags:
 *       - Administration
 *     summary: Find the RaceResult lists of an event
 *     description: Find the day of the race and the URLs of the ranking and of the laps from the number of the event on RaceResult. Nothing is saved. Reserved to the administrators of FlorAccess.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: eventNumber
 *         required: true
 *         schema:
 *           type: string
 *           example: "409130"
 *         description: The number in the address of the event, https://my.raceresult.com/<number>.
 *     responses:
 *       200:
 *         description: The lists of the event.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RaceresultLists'
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       403:
 *         description: The user is not an administrator.
 *       404:
 *         description: The event does not exist or has no ranking yet.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error404'
 */
router.get("/raceresult/:eventNumber", requestValidator(raceresultEventExternalSchema), Controller.selectRaceresultLists);

export default router;
