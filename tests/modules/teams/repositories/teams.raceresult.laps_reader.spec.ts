import type { teamRanking } from '@/modules/teams/teams.types';

import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { RaceresultLapsReader } from '@/modules/teams/repositories/teams.raceresult.laps_reader';

/* Laps of each team on the fake RaceResult server, by pid */
let lapsCountByPid: Record<string, number>;
let requestedPids: string[];
let server: http.Server;
let viewUrl: string;

function buildTeam(pidTeam: string, lapsCount: number): teamRanking {
    return { pidTeam, dossard: pidTeam, lapsCount, totalTimeMs: lapsCount * 400_000 } as teamRanking;
}

/**
 * Detail of a team as sent by RaceResult.
 */
function buildView(pid: string): string {
    const rows = Array.from({ length: lapsCountByPid[pid] }, (_, index) => [pid, pid, `${index + 1}`, `22:0${index}:00.00`, '01:00.00']);
    const lists = { 'chrono|Détails des tours': { DataFields: ['BIB', 'ID', '{n}', 'Read', 'Lap'], Data: rows.reverse() } };

    return `retry: 3000\n\nevent: update\ndata: ${JSON.stringify({ Data: { Data: { Lists: lists } } })}\n\n`;
}

/* The connections are left open, as RaceResult does during a race */
beforeAll((done) => {
    server = http.createServer((request, response) => {
        const pid = new URL(request.url as string, 'http://localhost').searchParams.get('pid') as string;
        requestedPids.push(pid);
        response.writeHead(200, { 'Content-Type': 'text/event-stream' });
        response.write(pid in lapsCountByPid ? buildView(pid) : 'event: error\ndata: {"error":"pid not found"}\n\n');
    }).listen(0, '127.0.0.1', () => {
        viewUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/details1/view`;
        done();
    });
});

afterAll((done) => {
    server.closeAllConnections();
    server.close(done);
});

beforeEach(() => {
    lapsCountByPid = { '1': 2, '2': 1 };
    requestedPids = [];
});

describe('RaceresultLapsReader', () => {
    it('reads the laps of each team in order, without waiting for the end of the connection', async () => {
        const lapClocks = await new RaceresultLapsReader(viewUrl).selectLapClocks([buildTeam('1', 2), buildTeam('2', 1)]);

        expect(lapClocks.get('1')?.map((lap) => lap.lapNumber)).toEqual([1, 2]);
        expect(lapClocks.get('2')).toEqual([{ pidTeam: '2', lapNumber: 1, passageClockMs: 79_200_000, lapTimeMs: 60_000 }]);
    });

    it('only reads again the teams which completed a lap', async () => {
        const reader = new RaceresultLapsReader(viewUrl);
        const firstLapClocks = await reader.selectLapClocks([buildTeam('1', 2), buildTeam('2', 1)]);
        requestedPids = [];

        expect(await reader.selectLapClocks([buildTeam('1', 2), buildTeam('2', 1)])).toBe(firstLapClocks);
        expect(requestedPids).toEqual([]);

        lapsCountByPid['2'] = 2;
        const lapClocks = await reader.selectLapClocks([buildTeam('1', 2), buildTeam('2', 2)]);

        expect(requestedPids).toEqual(['2']);
        expect(lapClocks.get('2')).toHaveLength(2);
    });

    it('does not read the teams which have not completed any lap', async () => {
        await new RaceresultLapsReader(viewUrl).selectLapClocks([buildTeam('1', 0)]);

        expect(requestedPids).toEqual([]);
    });

    it('keeps the laps of the other teams when a team has no detail', async () => {
        const lapClocks = await new RaceresultLapsReader(viewUrl).selectLapClocks([buildTeam('1', 2), buildTeam('unknown', 3)]);

        expect([...lapClocks.keys()]).toEqual(['1']);
    });

    it('fails while no team can be read', async () => {
        await expect(new RaceresultLapsReader(viewUrl).selectLapClocks([buildTeam('unknown', 3)])).rejects.toMatchObject({ httpStatus: 503 });
    });
});
