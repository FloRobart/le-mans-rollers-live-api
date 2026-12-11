import { Router } from "express";
import * as Controller from "./event.controller";
import { editionYearExternalSchema } from "../editions/editions.schema";
import { requestValidator } from "../../core/middlewares/requestValidator.middleware";

const router = Router();

/**
 * @swagger
 * /event:
 *   get:
 *     tags:
 *       - Event
 *     summary: Retrieve the event
 *     description: >
 *       Retrieve the races of the event and the information needed to display the live timing:
 *       the time of the server (to correct the clock of the client), the date of the last update
 *       of the timing data and the interval at which the data should be refreshed.
 *       Without a year, the live edition is returned.
 *     parameters:
 *       - $ref: '#/components/parameters/EditionYear'
 *     responses:
 *       200:
 *         description: The event.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Event'
 *       400:
 *         description: Invalid year.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error400'
 *       404:
 *         description: No result of this edition is available.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error404'
 *       503:
 *         description: The timing data is temporarily unavailable.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error503'
 */
router.get("/", requestValidator(editionYearExternalSchema), Controller.selectEvent);

export default router;
