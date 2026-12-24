import { describe, expect, it } from 'vitest';

import {
    getHttpStatus,
    httpStatusError,
    isForbiddenAuthError,
    isTransientAuthError,
    shouldClearSavedPasswordOnAuthFailure,
    throwIfHttpNotOk,
} from '/@/renderer/utils/http-status-error';

describe('http-status-error', () => {
    it('getUserInfo-style 502 responses carry status and stay transient', () => {
        expect(() => throwIfHttpNotOk('Failed to get user info', 502)).toThrowError(
            'Failed to get user info',
        );

        try {
            throwIfHttpNotOk('Failed to get user info', 502);
        } catch (error) {
            expect(getHttpStatus(error)).toBe(502);
            expect(isTransientAuthError(error)).toBe(true);
            expect(shouldClearSavedPasswordOnAuthFailure(error)).toBe(false);
        }
    });

    it('getUserInfo-style 401 responses carry status for forbidden handling', () => {
        try {
            throwIfHttpNotOk('Failed to get user info', 401);
        } catch (error) {
            expect(getHttpStatus(error)).toBe(401);
            expect(isForbiddenAuthError(error)).toBe(true);
            expect(shouldClearSavedPasswordOnAuthFailure(error)).toBe(true);
        }
    });
    it('treats HTTP 502 as transient and does not clear saved passwords', () => {
        const error = httpStatusError('Failed to get user info', 502);

        expect(getHttpStatus(error)).toBe(502);
        expect(isTransientAuthError(error)).toBe(true);
        expect(isForbiddenAuthError(error)).toBe(false);
        expect(shouldClearSavedPasswordOnAuthFailure(error)).toBe(false);
    });

    it('treats HTTP 401 as forbidden and still clears saved passwords on failure', () => {
        const error = httpStatusError('Failed to get user info', 401);

        expect(getHttpStatus(error)).toBe(401);
        expect(isTransientAuthError(error)).toBe(false);
        expect(isForbiddenAuthError(error)).toBe(true);
        expect(shouldClearSavedPasswordOnAuthFailure(error)).toBe(true);
    });
});