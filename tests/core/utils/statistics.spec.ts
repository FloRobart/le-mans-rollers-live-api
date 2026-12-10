import { median } from '@/core/utils/statistics';

describe('median', () => {
    it('returns null for an empty list', () => {
        expect(median([])).toBeNull();
    });

    it('returns the middle value of an odd number of values', () => {
        expect(median([5, 1, 3])).toBe(3);
    });

    it('returns the mean of the two middle values of an even number of values', () => {
        expect(median([4, 1, 3, 2])).toBe(2.5);
    });

    it('does not modify the given list', () => {
        const values = [3, 1, 2];
        median(values);

        expect(values).toEqual([3, 1, 2]);
    });
});
