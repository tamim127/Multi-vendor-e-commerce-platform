import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import nextPlugin from '@next/eslint-plugin-next';

export default [
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'coverage/**',
      'dist/**',
      '*.config.mjs',
      '*.config.ts',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: {
      '@next/next': nextPlugin,
    },
    rules: {
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs['core-web-vitals'].rules,
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
    },
  },
  {
    // Node CLI scripts. The screenshot and audit scripts also run callbacks inside a browser page.
    files: ['scripts/**/*.{mjs,ts}'],
    languageOptions: {
      globals: Object.fromEntries(
        [
          'console', 'process', 'Buffer', 'URL', 'URLSearchParams', 'fetch', 'setTimeout',
          'clearTimeout', 'setInterval', 'clearInterval', '__dirname', 'document', 'window',
          'localStorage', 'getComputedStyle', 'performance',
        ].map((name) => [name, 'readonly'])
      ),
    },
  },
];
