import { Router } from "express";
import * as Controller from "./teams.controller";
import {
    teamDossardExternalSchema,
    teamsFilterExternalSchema,
    teamsPaginationExternalSchema,
    teamsSearchExternalSchema,
} from "./schemas/teams.external.schema";
import { editionYearExternalSchema } from "../editions/editions.schema";
import { requestValidator } from "../../core/middlewares/requestValidator.middleware";

const router = Router();

/**
 * @swagger
 * /teams:
 *   get:
 *     tags:
 *       - Teams
 *     summary: Retrieve the ranking
 *     description: Retrieve the teams matching the criteria, in the order of the ranking. The laps are not included.
 *     parameters:
 *       - $ref: '#/components/parameters/EditionYear'
 *       - $ref: '#/components/parameters/TeamsDossard'
 *       - $ref: '#/components/parameters/TeamsTeamName'
 *       - $ref: '#/components/parameters/TeamsNationality'
 *       - $ref: '#/components/parameters/TeamsRace'
 *       - $ref: '#/components/parameters/TeamsCategory'
 *       - $ref: '#/components/parameters/TeamsMinDistance'
 *       - $ref: '#/components/parameters/TeamsMinAverageSpeed'
 *       - $ref: '#/components/parameters/TeamsMinLapsCount'
 *       - $ref: '#/components/parameters/TeamsSearch'
 *       - $ref: '#/components/parameters/TeamsPage'
 *       - $ref: '#/components/parameters/TeamsLimit'
 *     responses:
 *       200:
 *         description: The requested page of teams.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TeamsWithPagination'
 *       400:
 *         description: Invalid criteria.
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
router.get(
    "/",
    requestValidator(editionYearExternalSchema),
    requestValidator(teamsFilterExternalSchema),
    requestValidator(teamsSearchExternalSchema),
    requestValidator(teamsPaginationExternalSchema),
    Controller.selectTeams,
);

/**
 * @swagger
 * /teams/count:
 *   get:
 *     tags:
 *       - Teams
 *     summary: Count the teams
 *     description: Retrieve the count of teams matching the criteria.
 *     parameters:
 *       - $ref: '#/components/parameters/EditionYear'
 *       - $ref: '#/components/parameters/TeamsDossard'
 *       - $ref: '#/components/parameters/TeamsTeamName'
 *       - $ref: '#/components/parameters/TeamsNationality'
 *       - $ref: '#/components/parameters/TeamsRace'
 *       - $ref: '#/components/parameters/TeamsCategory'
 *       - $ref: '#/components/parameters/TeamsMinDistance'
 *       - $ref: '#/components/parameters/TeamsMinAverageSpeed'
 *       - $ref: '#/components/parameters/TeamsMinLapsCount'
 *       - $ref: '#/components/parameters/TeamsSearch'
 *     responses:
 *       200:
 *         description: The count of teams matching the criteria.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TeamsCount'
 *       400:
 *         description: Invalid criteria.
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
router.get(
    "/count",
    requestValidator(editionYearExternalSchema),
    requestValidator(teamsFilterExternalSchema),
    requestValidator(teamsSearchExternalSchema),
    Controller.selectTeamsCount,
);

/**
 * @swagger
 * /teams/laps:
 *   get:
 *     tags:
 *       - Teams
 *     summary: Retrieve the ranking with the laps
 *     description: >
 *       Retrieve the teams matching the criteria with all their laps.
 *       The response is heavy: prefer `/teams/{dossard}` to follow a single team.
 *     parameters:
 *       - $ref: '#/components/parameters/EditionYear'
 *       - $ref: '#/components/parameters/TeamsDossard'
 *       - $ref: '#/components/parameters/TeamsTeamName'
 *       - $ref: '#/components/parameters/TeamsNationality'
 *       - $ref: '#/components/parameters/TeamsRace'
 *       - $ref: '#/components/parameters/TeamsCategory'
 *       - $ref: '#/components/parameters/TeamsMinDistance'
 *       - $ref: '#/components/parameters/TeamsMinAverageSpeed'
 *       - $ref: '#/components/parameters/TeamsMinLapsCount'
 *       - $ref: '#/components/parameters/TeamsSearch'
 *       - $ref: '#/components/parameters/TeamsPage'
 *       - $ref: '#/components/parameters/TeamsLimit'
 *     responses:
 *       200:
 *         description: The requested page of teams with their laps.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TeamsWithLapsWithPagination'
 *       400:
 *         description: Invalid criteria.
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
router.get(
    "/laps",
    requestValidator(editionYearExternalSchema),
    requestValidator(teamsFilterExternalSchema),
    requestValidator(teamsSearchExternalSchema),
    requestValidator(teamsPaginationExternalSchema),
    Controller.selectTeamsLaps,
);

/**
 * @swagger
 * /teams/{dossard}:
 *   get:
 *     tags:
 *       - Teams
 *     summary: Retrieve a team
 *     description: Retrieve a single team with all its laps.
 *     parameters:
 *       - $ref: '#/components/parameters/EditionYear'
 *       - in: path
 *         name: dossard
 *         required: true
 *         schema:
 *           type: string
 *         description: The dossard of the team.
 *     responses:
 *       200:
 *         description: The team with its laps.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TeamWithLaps'
 *       400:
 *         description: Invalid year.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error400'
 *       404:
 *         description: No result of this edition is available, or no team wears this dossard.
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
router.get(
    "/:dossard",
    requestValidator(editionYearExternalSchema),
    requestValidator(teamDossardExternalSchema),
    Controller.selectTeamByDossard,
);

export default router;
