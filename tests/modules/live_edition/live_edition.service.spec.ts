import type { liveEditionSettings } from '@/modules/live_edition/live_edition.types';

import { AppError } from '@/core/models/AppError.model';

const SETTINGS_2027: liveEditionSettings = {
    eventId: '24h-rollers-2027',
    eventName: '24 Heures Rollers 2027',
    raceDate: '2027-06-26',
    rankingUrl: 'https://my4.raceresult.com/500000/results/list',
    lapsUrl: '',
};

/**
 * Loads a fresh copy of the service, because it remembers the live edition.
 */
function loadService() {
    jest.resetModules();
    jest.doMock('@/modules/live_edition/live_edition.repository');
    jest.doMock('@/modules/favorites/favorites.repository');

    const AppConfig = require('@/config/AppConfig').default;
    jest.replaceProperty(AppConfig, 'is_database_configured', true);

    const Repository = jest.mocked(require('@/modules/live_edition/live_edition.repository') as typeof import('@/modules/live_edition/live_edition.repository'));
    const FavoritesRepository = jest.mocked(require('@/modules/favorites/favorites.repository') as typeof import('@/modules/favorites/favorites.repository'));
    const Service = require('@/modules/live_edition/live_edition.service') as typeof import('@/modules/live_edition/live_edition.service');
    Repository.selectLiveEditionSettings.mockResolvedValue(null);

    return { Service, Repository, FavoritesRepository };
}

describe('live edition service', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('uses the environment until an administrator saves settings', async () => {
        const { Service } = loadService();

        await Service.loadLiveEdition();

        expect(Service.getLiveEdition()).toMatchObject({ year: 2026, eventId: 'test-event', raceDate: '2026-06-27' });
    });

    it('prefers the saved settings to the environment', async () => {
        const { Service, Repository } = loadService();
        Repository.selectLiveEditionSettings.mockResolvedValue(SETTINGS_2027);

        await Service.loadLiveEdition();

        expect(Service.getLiveEdition()).toEqual({
            ...SETTINGS_2027,
            year: 2027,
            raceTimeOrigin: new Date('2027-06-26T00:00:00+02:00'),
        });
    });

    it('reads the saved settings again after a failure, then only once', async () => {
        const { Service, Repository } = loadService();
        Repository.selectLiveEditionSettings.mockRejectedValueOnce(new AppError('Database not connected', 503));

        await expect(Service.loadLiveEdition()).rejects.toThrow('Database not connected');
        await Service.loadLiveEdition();
        await Service.loadLiveEdition();

        expect(Repository.selectLiveEditionSettings).toHaveBeenCalledTimes(2);
    });

    it('uses the new settings at once, without moving the favorites of the previous year', async () => {
        const { Service, Repository, FavoritesRepository } = loadService();

        await Service.updateLiveEdition(SETTINGS_2027);

        expect(Repository.upsertLiveEditionSettings).toHaveBeenCalledWith(SETTINGS_2027);
        expect(FavoritesRepository.updateFavoritesEventId).not.toHaveBeenCalled();
        expect(Service.getLiveEdition().year).toBe(2027);
    });

    it('keeps the favorites when the identifier of the same edition is corrected', async () => {
        const { Service, FavoritesRepository } = loadService();

        await Service.updateLiveEdition({ ...SETTINGS_2027, raceDate: '2026-06-27', eventId: 'corrected' });

        expect(FavoritesRepository.updateFavoritesEventId).toHaveBeenCalledWith('test-event', 'corrected');
    });

    it('keeps the current edition when the settings cannot be saved', async () => {
        const { Service, Repository } = loadService();
        Repository.upsertLiveEditionSettings.mockRejectedValue(new AppError('Database not connected', 503));

        await expect(Service.updateLiveEdition(SETTINGS_2027)).rejects.toThrow('Database not connected');

        expect(Service.getLiveEdition().year).toBe(2026);
    });
});
