import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  publicDir: 'dotnet/out/wwwroot', // _framework served/copied intact (no Rollup), no own index.html/main.js in Wasm
  build: { outDir: '../public/work-orders', emptyOutDir: true, target: 'es2022' },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
