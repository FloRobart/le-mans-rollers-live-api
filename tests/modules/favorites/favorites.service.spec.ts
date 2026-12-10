import * as Repository from '@/modules/favorites/favorites.repository';
import * as Service from '@/modules/favorites/favorites.service';

jest.mock('@/modules/favorites/favorites.repository');

const mockedRepository = jest.mocked(Repository);

const USER_ID = 42;
const EVENT_ID = 'test-event';

describe('favorites service', () => {
    beforeEach(() => {
        jest.resetAllMocks();
    });

    it('returns the favorites of the user for the current event', async () => {
        mockedRepository.selectFavoriteDossards.mockResolvedValue(['70', '112']);

        expect(await Service.selectFavorites(USER_ID)).toEqual({ dossards: ['70', '112'] });
        expect(mockedRepository.selectFavoriteDossards).toHaveBeenCalledWith(USER_ID, EVENT_ID);
    });

    it('adds a favorite', async () => {
        mockedRepository.selectFavoriteDossards.mockResolvedValue(['70']);

        await Service.insertFavorite(USER_ID, '112');

        expect(mockedRepository.insertFavorite).toHaveBeenCalledWith(USER_ID, EVENT_ID, '112');
    });

    it('does nothing when the team is already a favorite', async () => {
        mockedRepository.selectFavoriteDossards.mockResolvedValue(['70']);

        await Service.insertFavorite(USER_ID, '70');

        expect(mockedRepository.insertFavorite).not.toHaveBeenCalled();
    });

    it('refuses a favorite beyond the maximum allowed for a user', async () => {
        const maximumFavorites = Array.from({ length: 100 }, (_value, index) => String(index + 1));
        mockedRepository.selectFavoriteDossards.mockResolvedValue(maximumFavorites);

        await expect(Service.insertFavorite(USER_ID, '9999')).rejects.toMatchObject({ httpStatus: 400 });
        expect(mockedRepository.insertFavorite).not.toHaveBeenCalled();
    });

    it('removes a favorite', async () => {
        await Service.deleteFavorite(USER_ID, '70');

        expect(mockedRepository.deleteFavorite).toHaveBeenCalledWith(USER_ID, EVENT_ID, '70');
    });
});
