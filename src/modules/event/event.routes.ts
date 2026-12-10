import { Router } from "express";
import * as Controller from "./event.controller";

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
 *     responses:
 *       200:
 *         description: The event.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Event'
 *       503:
 *         description: The timing data is temporarily unavailable.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error503'
 */
router.get("/", Controller.selectEvent);

export default router;
