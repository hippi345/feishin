import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
    resolve: {
        alias: {
            '/@/i18n': path.resolve(__dirname, 'src/i18n'),
            '/@/main': path.resolve(__dirname, 'src/main'),
            '/@/renderer': path.resolve(__dirname, 'src/renderer'),
            '/@/shared': path.resolve(__dirname, 'src/shared'),
        },
    },
    test: {
        environment: 'node',
        include: ['src/**/*.vitest.ts'],
    },
});
