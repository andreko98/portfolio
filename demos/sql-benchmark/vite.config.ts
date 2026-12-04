import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Served from /sql-benchmark/ on the demos origin.
  base: './',
  build: {
    outDir: '../public/sql-benchmark',
    emptyOutDir: true,
    target: 'es2022',
  },
  worker: { format: 'es' },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
