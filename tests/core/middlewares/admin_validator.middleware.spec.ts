import type { Request, Response } from 'express';

import axios, { AxiosError } from 'axios';
import { adminValidator } from '@/core/middlewares/admin_validator.middleware';

const AUTHORIZATION = 'Bearer header.payload.signature';

/**
 * Runs the middleware and returns what it gives to the next one: nothing when the request is accepted.
 */
async function validate(authorization?: string): Promise<unknown> {
    const next = jest.fn();
    await adminValidator({ headers: { authorization } } as Request, {} as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
    return next.mock.calls[0][0];
}

function buildAuthApiError(status: number): AxiosError {
    return new AxiosError('refused', undefined, undefined, undefined, { status } as AxiosError['response']);
}

describe('adminValidator', () => {
    let get: jest.SpyInstance;

    beforeEach(() => {
        get = jest.spyOn(axios, 'get');
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('accepts the users FlorAccess lets into its administration', async () => {
        get.mockResolvedValue({ status: 200, data: { count: 3 } });

        expect(await validate(AUTHORIZATION)).toBeUndefined();
        expect(get.mock.calls[0][0]).toMatch(/\/admins\/users\/count$/);
        expect(get.mock.calls[0][1].headers).toEqual({ Authorization: AUTHORIZATION });
    });

    it.each([
        ['a user who is not an administrator', 403, 403],
        ['an expired token', 401, 401],
        ['a deleted user', 404, 401],
        ['a failure of FlorAccess', 500, 503],
    ])('refuses %s', async (_case, authApiStatus, expectedStatus) => {
        get.mockRejectedValue(buildAuthApiError(authApiStatus));

        expect(await validate(AUTHORIZATION)).toMatchObject({ httpStatus: expectedStatus });
    });

    it('refuses everyone when FlorAccess does not respond', async () => {
        get.mockRejectedValue(new AxiosError('timeout'));

        expect(await validate(AUTHORIZATION)).toMatchObject({ httpStatus: 503 });
    });

    it('refuses a request without token, without calling FlorAccess', async () => {
        expect(await validate(undefined)).toMatchObject({ httpStatus: 401 });
        expect(get).not.toHaveBeenCalled();
    });
});
