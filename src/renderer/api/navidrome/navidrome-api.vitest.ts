import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

const { authenticationFailure, authState, passwordGet } = vi.hoisted(() => {
    const authenticationFailure = vi.fn();
    const passwordGet = vi.fn();
    const authState = {
        actions: {
            logout: vi.fn(),
            setCurrentServer: vi.fn(),
            updateServer: vi.fn(),
        },
        currentServer: {
            credential: 'old-sub',
            id: 'server-1',
            ndCredential: 'old-token',
            savePassword: true,
            url: 'http://navidrome.test',
            username: 'demo',
        } as const,
    };

    return { authState, authenticationFailure, passwordGet };
});

vi.mock('is-electron', () => ({
    default: () => true,
}));

vi.mock('/@/renderer/api/utils', () => ({
    authenticationFailure,
}));

vi.mock('/@/renderer/store', () => ({
    useAuthStore: {
        getState: () => authState,
    },
}));

vi.mock('/@/renderer/api/response-validation', () => ({
    validateResponse: vi.fn(),
}));

vi.mock('/@/i18n/i18n', () => ({
    default: { t: (key: string) => key },
}));

vi.mock('/@/shared/components/toast/toast', () => ({
    toast: { error: vi.fn() },
}));

vi.mock('/@/renderer/utils/logger', () => ({
    logger: { warn: vi.fn() },
}));

vi.mock('/@/renderer/utils/normalize-server-url', () => ({
    getServerUrl: (server: { url: string }) => server.url,
}));

const loginAxiosError = (status: number) =>
    new AxiosError(
        `HTTP ${status}`,
        AxiosError.ERR_BAD_RESPONSE,
        {} as InternalAxiosRequestConfig,
        {},
        {
            config: {} as InternalAxiosRequestConfig,
            data: {},
            headers: {},
            status,
            statusText: String(status),
        },
    );

describe('navidrome-api session renewal', () => {
    let axiosClient: ReturnType<typeof axios.create>;
    let createSpy: MockInstance;
    let postSpy: MockInstance;
    let mock: MockAdapter;

    beforeEach(async () => {
        vi.resetModules();
        vi.useFakeTimers();
        authenticationFailure.mockClear();
        passwordGet.mockReset();
        passwordGet.mockResolvedValue('saved-password');
        authState.actions.updateServer.mockClear();
        authState.actions.logout.mockClear();
        authState.actions.setCurrentServer.mockClear();

        vi.stubGlobal('window', {
            api: {
                localSettings: {
                    passwordGet,
                    passwordRemove: vi.fn(),
                },
            },
        });

        createSpy = vi.spyOn(axios, 'create');
        postSpy = vi.spyOn(axios, 'post');

        await import('./navidrome-api');

        axiosClient = createSpy.mock.results.at(-1)?.value as ReturnType<typeof axios.create>;
        mock = new MockAdapter(axiosClient, { onNoMatch: 'throwException' });
    });

    afterEach(() => {
        mock.restore();
        vi.useRealTimers();
        vi.unstubAllGlobals();
        createSpy.mockRestore();
        postSpy.mockRestore();
    });

    const newCredential = 'renewed-nd-token';
    const loginResponse = {
        subsonicSalt: 'salt',
        subsonicToken: 'token',
        token: newCredential,
    };

    const expectUnauthorizedRetry = (suffix: string) => {
        mock.onGet(`http://navidrome.test/api/album?${suffix}`).replyOnce(401).onGet(
            `http://navidrome.test/api/album?${suffix}`,
        ).reply(200, []);
    };

    it('deduplicates slow re-login across concurrent 401 responses and keeps the saved password', async () => {
        expectUnauthorizedRetry('a');
        expectUnauthorizedRetry('b');

        let resolveLogin: (value: { data: typeof loginResponse; status: number }) => void =
            () => undefined;
        postSpy.mockImplementation(
            () =>
                new Promise((resolve) => {
                    resolveLogin = resolve;
                }),
        );

        const requests = Promise.allSettled([
            axiosClient.get('http://navidrome.test/api/album?a'),
            axiosClient.get('http://navidrome.test/api/album?b'),
        ]);

        await vi.advanceTimersByTimeAsync(100);
        expect(postSpy).toHaveBeenCalledTimes(1);

        // Past the old waiter timeout (5s) and debounced logout (1s).
        await vi.advanceTimersByTimeAsync(7000);

        resolveLogin({ data: loginResponse, status: 200 });
        await vi.advanceTimersByTimeAsync(100);

        const results = await requests;

        expect(results).toEqual([
            expect.objectContaining({
                status: 'fulfilled',
                value: expect.objectContaining({ status: 200 }),
            }),
            expect.objectContaining({
                status: 'fulfilled',
                value: expect.objectContaining({ status: 200 }),
            }),
        ]);

        expect(authenticationFailure).not.toHaveBeenCalled();
        expect(passwordGet).toHaveBeenCalledTimes(2);
        expect(postSpy).toHaveBeenCalledTimes(1);
    });

    it('does not wipe credentials when re-login fails with a transient server error', async () => {
        expectUnauthorizedRetry('a');
        expectUnauthorizedRetry('b');

        postSpy.mockRejectedValue(loginAxiosError(503));

        const requests = Promise.allSettled([
            axiosClient.get('http://navidrome.test/api/album?a'),
            axiosClient.get('http://navidrome.test/api/album?b'),
        ]);

        await vi.advanceTimersByTimeAsync(7000);

        const results = await requests;

        expect(results.every((result) => result.status === 'rejected')).toBe(true);

        expect(authenticationFailure).not.toHaveBeenCalled();
        expect(postSpy).toHaveBeenCalledTimes(1);
    });

    it('calls authenticationFailure when the server rejects the saved password', async () => {
        expectUnauthorizedRetry('a');

        postSpy.mockRejectedValue(loginAxiosError(403));

        const result = await axiosClient
            .get('http://navidrome.test/api/album?a')
            .then((response) => ({ kind: 'fulfilled' as const, response }))
            .catch((error) => ({ error, kind: 'rejected' as const }));

        expect(result.kind).toBe('rejected');

        await vi.advanceTimersByTimeAsync(1500);

        expect(authenticationFailure).toHaveBeenCalledTimes(1);
        expect(authenticationFailure).toHaveBeenCalledWith(authState.currentServer);
    });
});