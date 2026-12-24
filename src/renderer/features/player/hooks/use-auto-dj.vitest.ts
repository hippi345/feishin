import { describe, expect, it } from 'vitest';

import { computeAutoDjTrySimilarSongs } from '/@/renderer/features/player/auto-dj/auto-dj-utils';

describe('use-auto-dj trySimilarSongs', () => {
    it('enables similar songs when a music folder is selected without the server feature', () => {
        expect(computeAutoDjTrySimilarSongs(['1'], false)).toBe(true);
    });
});
