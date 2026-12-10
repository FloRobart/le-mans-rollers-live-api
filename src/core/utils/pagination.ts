/**
 * Page requested by a client. A missing limit means "every item on a single page".
 */
export type PaginationRequest = { page?: number; limit?: number } | undefined;

/**
 * Description of the page returned to a client.
 */
export type PaginationMetadata = {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
};

/**
 * A page of items with the metadata describing it.
 */
export type Page<T> = {
    data: T[];
    pagination: PaginationMetadata;
};



/**
 * Extracts one page from a list of items.
 * @param items The complete list of items.
 * @param paginationRequest The requested page number (starting at 1) and page size.
 * @returns The items of the requested page with the pagination metadata.
 */
export function paginate<T>(items: T[], paginationRequest: PaginationRequest): Page<T> {
    const totalItems = items.length;
    const page = paginationRequest?.page ?? 1;
    const limit = paginationRequest?.limit ?? totalItems;
    const totalPages = limit > 0 ? Math.ceil(totalItems / limit) : 0;
    const firstItemIndex = (page - 1) * limit;

    return {
        data: items.slice(firstItemIndex, firstItemIndex + limit),
        pagination: {
            page: page,
            limit: limit,
            totalItems: totalItems,
            totalPages: totalPages,
            hasNextPage: page < totalPages,
            hasPreviousPage: page > 1,
        },
    };
}
