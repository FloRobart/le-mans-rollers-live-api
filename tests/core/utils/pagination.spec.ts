import { paginate } from '@/core/utils/pagination';

describe('paginate', () => {
    const items = [1, 2, 3, 4, 5];

    it('returns every item on a single page when no pagination is requested', () => {
        expect(paginate(items, undefined)).toEqual({
            data: items,
            pagination: { page: 1, limit: 5, totalItems: 5, totalPages: 1, hasNextPage: false, hasPreviousPage: false },
        });
    });

    it('returns the requested page', () => {
        expect(paginate(items, { page: 2, limit: 2 })).toEqual({
            data: [3, 4],
            pagination: { page: 2, limit: 2, totalItems: 5, totalPages: 3, hasNextPage: true, hasPreviousPage: true },
        });
    });

    it('returns an empty page beyond the last one', () => {
        const page = paginate(items, { page: 4, limit: 2 });

        expect(page.data).toEqual([]);
        expect(page.pagination.hasNextPage).toBe(false);
    });

    it('handles an empty list', () => {
        expect(paginate([], { page: 1, limit: 10 }).pagination.totalPages).toBe(0);
    });
});
