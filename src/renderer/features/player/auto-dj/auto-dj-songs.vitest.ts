import type { QueryClient } from '@tanstack/react-query';

import { describe, expect, it, vi } from 'vitest';

const { autoDjStrategyMock } = vi.hoisted(() => ({
    autoDjStrategyMock: {
        LIBRARY_RANDOM: 'library_random',
        SIMILAR: 'similar',
    } as const,
}));

vi.mock('/@/renderer/store/settings.store', () => ({
    AUTO_DJ_STRATEGY: autoDjStrategyMock,
}));

import { type AutoDjSongCollectArgs, runAutoDjSongs } from './auto-dj-songs';

import {
    type Genre,
    LibraryItem,
    Played,
    type QueueSong,
    ServerType,
    type Song,
} from '/@/shared/types/domain-types';

const { listMock, randomMock, similarMock } = vi.hoisted(() => ({
    listMock: vi.fn(),
    randomMock: vi.fn(),
    similarMock: vi.fn(),
}));

vi.mock('/@/renderer/features/songs/api/songs-api', () => ({
    songsQueries: {
        list: listMock,
        random: randomMock,
        similar: similarMock,
    },
}));

const musicFolderId = '1';

const genre: Genre = {
    _itemType: LibraryItem.GENRE,
    _serverId: 'server-1',
    _serverType: ServerType.NAVIDROME,
    albumCount: null,
    id: 'rock',
    imageId: null,
    imageUrl: null,
    name: 'Rock',
    songCount: null,
};

const baseSong = (overrides: Partial<Song> = {}): Song =>
    ({
        _itemType: LibraryItem.SONG,
        _serverId: 'server-1',
        _serverType: ServerType.NAVIDROME,
        albumId: 'album-1',
        genres: [genre],
        id: 'song-1',
        libraryId: 1,
        name: 'Seed Song',
        ...overrides,
    }) as Song;

const baseCurrentSong = (): QueueSong =>
    ({
        ...baseSong({ id: 'current', libraryId: 1 }),
        _uniqueId: 'current-unique',
        albumArtists: [
            {
                id: 'aa-1',
                imageId: null,
                imageUrl: null,
                name: 'Artist',
                userFavorite: false,
                userRating: null,
            },
        ],
    }) as QueueSong;

const setupQueryMocks = () => {
    similarMock.mockImplementation((args: { query: { songId?: string } }) => ({
        queryFn: async () => [
            baseSong({ id: 'similar-1', libraryId: 1 }),
            baseSong({ id: 'similar-other-lib', libraryId: 2 }),
        ],
        queryKey: ['similar', args],
    }));

    randomMock.mockImplementation((args: { query: Record<string, unknown> }) => ({
        queryFn: async () => ({
            items: [baseSong({ id: 'random-1', libraryId: 1 })],
            startIndex: 0,
            totalRecordCount: 1,
        }),
        queryKey: ['random', args],
    }));

    listMock.mockImplementation((args: { query: Record<string, unknown> }) => ({
        queryFn: async () => ({
            items: [baseSong({ id: 'artist-1', libraryId: 1 })],
            startIndex: 0,
            totalRecordCount: 1,
        }),
        queryKey: ['list', args],
    }));
};

const makeArgs = (overrides: Partial<AutoDjSongCollectArgs> = {}): AutoDjSongCollectArgs => {
    const queryClient = {
        fetchQuery: async (options: { queryFn: () => Promise<unknown> }) => options.queryFn(),
    } as QueryClient;

    return {
        allowDuplicates: true,
        currentSong: baseCurrentSong(),
        itemCount: 5,
        musicFolderId,
        onlySimilar: false,
        queryClient,
        queueSongIdSet: new Set(),
        server: {
            id: 'server-1',
            name: 'Navidrome',
            type: ServerType.NAVIDROME,
        },
        serverId: 'server-1',
        songStrategy: autoDjStrategyMock.SIMILAR,
        trySimilarSongs: true,
        ...overrides,
    };
};

describe('runAutoDjSongs', () => {
    it('requests similar songs when trySimilarSongs is enabled with a music folder selected', async () => {
        setupQueryMocks();

        await runAutoDjSongs(makeArgs({ musicFolderId, trySimilarSongs: true }));

        expect(similarMock).toHaveBeenCalled();
    });

    it('filters similar songs to the selected music folder', async () => {
        setupQueryMocks();

        const songs = await runAutoDjSongs(
            makeArgs({ itemCount: 10, musicFolderId, trySimilarSongs: true }),
        );

        expect(songs.every((song) => song.libraryId === 1)).toBe(true);
        expect(songs.some((song) => song.id === 'similar-other-lib')).toBe(false);
    });

    it('passes musicFolderId to random fallbacks when similar songs are skipped', async () => {
        setupQueryMocks();
        randomMock.mockClear();

        await runAutoDjSongs(
            makeArgs({
                itemCount: 20,
                musicFolderId,
                trySimilarSongs: false,
            }),
        );

        const randomCalls = randomMock.mock.calls.map((call) => call[0]);
        expect(randomCalls.length).toBeGreaterThan(0);
        for (const call of randomCalls) {
            expect(call.query).toMatchObject({
                musicFolderId,
                played: Played.All,
            });
        }
    });

    it('passes musicFolderId to library random strategy', async () => {
        setupQueryMocks();
        randomMock.mockClear();

        await runAutoDjSongs(
            makeArgs({
                musicFolderId,
                songStrategy: autoDjStrategyMock.LIBRARY_RANDOM,
            }),
        );

        expect(randomMock).toHaveBeenCalledWith(
            expect.objectContaining({
                query: expect.objectContaining({
                    musicFolderId,
                    played: Played.All,
                }),
            }),
        );
    });
});
