import { describe, expect, it, vi } from 'vitest';

import { handleSearchSongItemSelect } from '/@/renderer/features/search/helpers/search-song-select';
import { LibraryItem, Song } from '/@/shared/types/domain-types';

const downtifyOnlineSong = {
    _itemType: LibraryItem.SONG,
    _serverId: 'server-1',
    albumArtists: [],
    albumId: '',
    artists: [{ id: '', name: 'Artist' }],
    id: 'yt-dQw4w9WgXcQ',
    imageId: 'cover-1',
    imageUrl: 'https://example.com/cover.jpg',
    name: 'Online Track',
} as Song;

describe('handleSearchSongItemSelect', () => {
    it('plays search songs with an empty albumId instead of opening the albums library page', () => {
        const navigateToAlbum = vi.fn();
        const playSong = vi.fn();
        const onComplete = vi.fn();

        handleSearchSongItemSelect(downtifyOnlineSong, {
            navigateToAlbum,
            onComplete,
            playSong,
        });

        expect(playSong).toHaveBeenCalledWith(downtifyOnlineSong);
        expect(navigateToAlbum).not.toHaveBeenCalled();
        expect(onComplete).toHaveBeenCalledOnce();
    });

    it('does not route empty albumId to the albums library index (/library/albums)', () => {
        const navigateToAlbum = vi.fn();
        const playSong = vi.fn();

        handleSearchSongItemSelect(downtifyOnlineSong, {
            navigateToAlbum,
            playSong,
        });

        expect(navigateToAlbum).not.toHaveBeenCalledWith('/library/albums');
    });

    it('navigates to album detail when albumId is present', () => {
        const navigateToAlbum = vi.fn();
        const playSong = vi.fn();
        const librarySong = {
            ...downtifyOnlineSong,
            albumId: 'album-123',
            id: 'song-in-library',
        } as Song;

        handleSearchSongItemSelect(librarySong, {
            navigateToAlbum,
            playSong,
        });

        expect(navigateToAlbum).toHaveBeenCalledWith('/library/albums/album-123');
        expect(playSong).not.toHaveBeenCalled();
    });
});