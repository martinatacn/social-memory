import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['bench/**/*.bench.ts'],
    benchmark: {
      outputFile: 'bench-results.json',
      reporters: ['default', 'json'],
    },
  },
});
