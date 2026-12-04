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
    files: ['demos/**/*.js'],
    languageOptions: { globals: globals.browser, sourceType: 'module' },
  },
);
