import { describe, expect, it } from 'vitest';

import { computeAutoDjTrySimilarSongs, isSongInSelectedMusicFolders } from './auto-dj-utils';

import { LibraryItem, ServerType, type Song } from '/@/shared/types/domain-types';

describe('computeAutoDjTrySimilarSongs', () => {
    it('enables similar songs when no music folder is selected', () => {
        expect(computeAutoDjTrySimilarSongs(undefined, false)).toBe(true);
    });

    it('enables similar songs when a music folder is selected even without the server feature', () => {
        expect(computeAutoDjTrySimilarSongs(['library-music'], false)).toBe(true);
    });

    it('enables similar songs when the server advertises similarSongsMusicFolder support', () => {
        expect(computeAutoDjTrySimilarSongs(['library-music'], true)).toBe(true);
    });
});

describe('isSongInSelectedMusicFolders', () => {
    const navidromeSong = (libraryId: number): Song =>
        ({
            _itemType: LibraryItem.SONG,
            _serverId: 's1',
            _serverType: ServerType.NAVIDROME,
            id: `song-${libraryId}`,
            libraryId,
            name: 'Test',
        }) as Song;

    it('keeps songs in the selected Navidrome library', () => {
        expect(isSongInSelectedMusicFolders(navidromeSong(1), ['1'])).toBe(true);
    });

    it('drops songs from other Navidrome libraries', () => {
        expect(isSongInSelectedMusicFolders(navidromeSong(2), ['1'])).toBe(false);
    });
});
