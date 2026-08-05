import { Router } from "express";
import * as Controller from "./teams.controller";
import { teamsFilterExternalSchema, teamsPaginationExternalSchema, teamsSearchExternalSchema } from "./schemas/teams.external.schema";
import { requestValidator } from "../../core/middlewares/requestValidator.middleware";

const router = Router();

/**
 * @swagger
 * /teams:
 *   get:
 *     tags:
 *       - Teams
 *     summary: Retrieve a list of teams
 *     description: Retrieve a list of teams.
 *     parameters:
 *       - in: query
 *         name: dossard
 *         schema:
 *           type: string
 *         description: Filter results by dossard.
 *       - in: query
 *         name: teamName
 *         schema:
 *           type: string
 *         description: Filter results by team name.
 *       - in: query
 *         name: nationality
 *         schema:
 *           type: string
 *         description: Filter results by nationality.
 *       - in: query
 *         name: minDistance
 *         schema:
 *           type: number
 *         description: Filter results by minimum distance.
 *       - in: query
 *         name: minAverageSpeed
 *         schema:
 *           type: number
 *         description: Filter results by minimum average speed.
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter results by category.
 *       - in: query
 *         name: minLapsCount
 *         schema:
 *           type: number
 *         description: Filter results by minimum laps count.
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search results by team name or nationality.
 *       - in: query
 *         name: page
 *         schema:
 *           type: number
 *         description: The page number for pagination.
 *       - in: query
 *         name: limit
 *         schema:
 *           type: number
 *         description: The number of results per page for pagination.
 *     responses:
 *       200:
 *         description: A list of teams
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Teams'
 *       204:
 *         description: No content. No teams found.
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       500:
 *         description: Internal server error. Please create an issue on Github
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error500'
 */
router.get(
    "/",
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
 *     summary: Retrieve the count of teams
 *     description: Retrieve the count of teams matching the specified criteria.
 *     parameters:
 *       - in: query
 *         name: dossard
 *         schema:
 *           type: string
 *         description: Filter results by dossard.
 *       - in: query
 *         name: teamName
 *         schema:
 *           type: string
 *         description: Filter results by team name.
 *       - in: query
 *         name: nationality
 *         schema:
 *           type: string
 *         description: Filter results by nationality.
 *       - in: query
 *         name: minDistance
 *         schema:
 *           type: number
 *         description: Filter results by minimum distance.
 *       - in: query
 *         name: minAverageSpeed
 *         schema:
 *           type: number
 *         description: Filter results by minimum average speed.
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter results by category.
 *       - in: query
 *         name: minLapsCount
 *         schema:
 *           type: number
 *         description: Filter results by minimum laps count.
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search results by team name or nationality.
 *       - in: query
 *         name: page
 *         schema:
 *           type: number
 *         description: The page number for pagination.
 *       - in: query
 *         name: limit
 *         schema:
 *           type: number
 *         description: The number of results per page for pagination.
 *     responses:
 *       200:
 *         description: A list of teams
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Teams'
 *       204:
 *         description: No content. No teams found.
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       500:
 *         description: Internal server error. Please create an issue on Github
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error500'
 */
router.get(
    "/count",
    requestValidator(teamsFilterExternalSchema),
    requestValidator(teamsSearchExternalSchema),
    requestValidator(teamsPaginationExternalSchema),
    Controller.selectTeamsCount,
);


/**
 * @swagger
 * /teams/laps:
 *   get:
 *     tags:
 *       - Teams
 *     summary: Retrieve the count of teams
 *     description: Retrieve the count of teams matching the specified criteria.
 *     parameters:
 *       - in: query
 *         name: dossard
 *         schema:
 *           type: string
 *         description: Filter results by dossard.
 *       - in: query
 *         name: teamName
 *         schema:
 *           type: string
 *         description: Filter results by team name.
 *       - in: query
 *         name: nationality
 *         schema:
 *           type: string
 *         description: Filter results by nationality.
 *       - in: query
 *         name: minDistance
 *         schema:
 *           type: number
 *         description: Filter results by minimum distance.
 *       - in: query
 *         name: minAverageSpeed
 *         schema:
 *           type: number
 *         description: Filter results by minimum average speed.
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter results by category.
 *       - in: query
 *         name: minLapsCount
 *         schema:
 *           type: number
 *         description: Filter results by minimum laps count.
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search results by team name or nationality.
 *       - in: query
 *         name: page
 *         schema:
 *           type: number
 *         description: The page number for pagination.
 *       - in: query
 *         name: limit
 *         schema:
 *           type: number
 *         description: The number of results per page for pagination.
 *     responses:
 *       200:
 *         description: A list of teams
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Teams'
 *       204:
 *         description: No content. No teams found.
 *       401:
 *         description: Unauthorized access.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error401'
 *       500:
 *         description: Internal server error. Please create an issue on Github
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error500'
 */
router.get(
    "/laps",
    requestValidator(teamsFilterExternalSchema),
    requestValidator(teamsSearchExternalSchema),
    requestValidator(teamsPaginationExternalSchema),
    Controller.selectTeamsLaps,
);

export default router;
