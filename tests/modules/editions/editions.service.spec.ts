import type { storedEdition } from '@/modules/editions/editions.types';

import AppConfig from '@/config/AppConfig';
import { AppError } from '@/core/models/AppError.model';
import * as Repository from '@/modules/editions/editions.repository';
import * as Service from '@/modules/editions/editions.service';

jest.mock('@/modules/editions/editions.repository');

const mockedRepository = jest.mocked(Repository);

/* Year of RACE_TIME_ORIGIN in tests/setup.ts: the live edition */
const LIVE_YEAR = 2026;

function buildStoredEdition(year: number, resultsFetchedAt: Date | null): storedEdition {
    return { year, eventId: `event-${year}`, name: `Edition ${year}`, resultsFetchedAt };
}

describe('editions service', () => {
    beforeEach(() => {
        jest.resetAllMocks();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('without database', () => {
        it('lists only the live edition', async () => {
            expect(await Service.selectEditions()).toEqual({
                data: [{ year: LIVE_YEAR, eventId: 'test-event', name: 'Test event', isLive: true }],
            });
            expect(mockedRepository.selectStoredEditions).not.toHaveBeenCalled();
        });

        it('finds no past edition', async () => {
            await expect(Service.selectEdition(2025)).rejects.toEqual(new AppError('Edition not found', 404));
            expect(mockedRepository.selectStoredEdition).not.toHaveBeenCalled();
        });
    });

    describe('with database', () => {
        beforeEach(() => {
            jest.replaceProperty(AppConfig, 'is_database_configured', true);
        });

        it('lists the live edition and the past editions having results, the most recent first', async () => {
            mockedRepository.selectStoredEditions.mockResolvedValue([
                buildStoredEdition(LIVE_YEAR, new Date('2026-06-28T10:00:00Z')),
                buildStoredEdition(2025, new Date('2025-06-29T16:00:00Z')),
                buildStoredEdition(2024, null),
                buildStoredEdition(2023, new Date('2023-06-25T16:00:00Z')),
            ]);

            const { data } = await Service.selectEditions();

            expect(data.map((edition) => [edition.year, edition.isLive])).toEqual([[2026, true], [2025, false], [2023, false]]);

            /* The live edition is described by the configuration, even when it is already stored */
            expect(data[0].name).toBe('Test event');
        });

        it('still lists the live edition when the database fails', async () => {
            mockedRepository.selectStoredEditions.mockRejectedValue(new AppError('Database unknown error'));

            expect((await Service.selectEditions()).data.map((edition) => edition.year)).toEqual([LIVE_YEAR]);
        });

        it('returns the live edition without reading the database', async () => {
            expect(await Service.selectEdition(LIVE_YEAR)).toMatchObject({ year: LIVE_YEAR, isLive: true });
            expect(mockedRepository.selectStoredEdition).not.toHaveBeenCalled();
        });

        it('returns a past edition having results', async () => {
            mockedRepository.selectStoredEdition.mockResolvedValue(buildStoredEdition(2025, new Date('2025-06-29T16:00:00Z')));

            expect(await Service.selectEdition(2025)).toEqual({ year: 2025, eventId: 'event-2025', name: 'Edition 2025', isLive: false });
        });

        it('fails with a 404 error for an edition without results', async () => {
            mockedRepository.selectStoredEdition.mockResolvedValue(buildStoredEdition(2024, null));

            await expect(Service.selectEdition(2024)).rejects.toEqual(new AppError('Edition not found', 404));
        });

        it('fails with a 404 error for an unknown edition', async () => {
            mockedRepository.selectStoredEdition.mockResolvedValue(null);

            await expect(Service.selectEdition(2019)).rejects.toEqual(new AppError('Edition not found', 404));
        });
    });
});
