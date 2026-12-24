import { resolve } from 'path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    resolve: {
        alias: {
            '/@/i18n': resolve('src/i18n'),
            '/@/renderer': resolve('src/renderer'),
            '/@/shared': resolve('src/shared'),
        },
    },
    test: {
        environment: 'node',
        include: ['src/**/*.vitest.ts'],
        testTimeout: 15_000,
    },
});