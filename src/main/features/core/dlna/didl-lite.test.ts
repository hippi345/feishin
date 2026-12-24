import { describe, expect, it } from 'vitest';

import { buildDIDL, formatDuration } from './didl-lite';

describe('formatDuration', () => {
    it('formats seconds as H:MM:SS for UPnP REL_TIME / DIDL', () => {
        expect(formatDuration(0)).toBe('0:00:00');
        expect(formatDuration(96)).toBe('0:01:36');
        expect(formatDuration(230)).toBe('0:03:50');
        expect(formatDuration(3661)).toBe('1:01:01');
    });
});

describe('buildDIDL', () => {
    const baseMetadata = {
        albumName: 'Album',
        artistName: 'Artist',
        title: 'Track',
    };
    const url = 'http://192.168.1.10:4533/stream/abc';
    const mime = 'audio/mpeg';

    it('includes duration on res when duration is positive (seconds)', () => {
        const didl = buildDIDL({ ...baseMetadata, duration: 230 }, url, mime);
        expect(didl).toContain('duration="0:03:50"');
        expect(didl).toMatch(
            /<res protocolInfo="http-get:\*:audio\/mpeg:\*" duration="0:03:50">http:\/\/192\.168\.1\.10:4533\/stream\/abc<\/res>/,
        );
    });

    it('omits duration when missing, zero, or negative', () => {
        for (const duration of [undefined, 0, -1] as const) {
            const didl = buildDIDL(
                duration === undefined ? baseMetadata : { ...baseMetadata, duration },
                url,
                mime,
            );
            expect(didl).not.toMatch(/\bduration="/);
            expect(didl).toContain('<res protocolInfo="http-get:*:audio/mpeg:*">');
        }
    });
});