import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/dist/',
      '**/.astro/',
      '**/node_modules/',
      '**/.wrangler/',
      'demos/public/vendor/',
      'demos/public/room-booking/',
      'demos/public/sql-benchmark/',
      'demos/public/work-orders/',
      '**/.angular/',
      'demos/work-orders/dotnet/',
      'demos/sla-report/dotnet/',
      '.dotnet/',
      '**/bin/',
      '**/obj/',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  ...astro.configs['jsx-a11y-recommended'],
  {
    files: ['site/**/*.{js,mjs,ts}', '*.js'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['demos/**/*.{js,ts}'],
    languageOptions: { globals: globals.browser, sourceType: 'module' },
  },
  {
    files: ['demos/work-orders/scripts/*.mjs', 'demos/sla-report/scripts/*.mjs'],
    languageOptions: { globals: globals.node, sourceType: 'module' },
  },
);
