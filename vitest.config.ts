import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: [
        'node_modules/**',
        'dist/**',
        'tests/**',
        '**/*.config.ts',
        '**/types/**',
      ],
    },
    setupFiles: ['./tests/setup.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@/types': path.resolve(__dirname, './src/types'),
      '@/domain': path.resolve(__dirname, './src/domain'),
      '@/services': path.resolve(__dirname, './src/services'),
      '@/data': path.resolve(__dirname, './src/data'),
      '@/integrations': path.resolve(__dirname, './src/integrations'),
      '@/visualization': path.resolve(__dirname, './src/visualization'),
      '@/cli': path.resolve(__dirname, './src/cli'),
      '@/utils': path.resolve(__dirname, './src/utils'),
    },
  },
});
