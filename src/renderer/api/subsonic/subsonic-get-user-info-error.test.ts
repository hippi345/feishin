import { describe, expect, it } from 'vitest';

import { throwIfGetUserResponseNotOk } from '/@/renderer/api/subsonic/subsonic-get-user-info-error';
import {
    getHttpStatus,
    isForbiddenAuthError,
    isTransientAuthError,
    shouldClearSavedPasswordOnAuthFailure,
} from '/@/renderer/utils/http-status-error';

describe('throwIfGetUserResponseNotOk', () => {
    it('preserves HTTP 502 on getUser failures (startup auth must not wipe passwords)', () => {
        expect(() => throwIfGetUserResponseNotOk(502)).toThrowError('Failed to get user info');

        try {
            throwIfGetUserResponseNotOk(502);
        } catch (error) {
            expect(getHttpStatus(error)).toBe(502);
            expect(isTransientAuthError(error)).toBe(true);
            expect(shouldClearSavedPasswordOnAuthFailure(error)).toBe(false);
        }
    });

    it('preserves HTTP 401 for forbidden startup auth handling', () => {
        try {
            throwIfGetUserResponseNotOk(401);
        } catch (error) {
            expect(getHttpStatus(error)).toBe(401);
            expect(isForbiddenAuthError(error)).toBe(true);
            expect(shouldClearSavedPasswordOnAuthFailure(error)).toBe(true);
        }
    });
});