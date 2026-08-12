import nextPlugin from '@next/eslint-plugin-next';
import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';

/**
 * ESLint flat config for NotaSys v2.
 *
 * Uses native flat config (no FlatCompat) to avoid the circular JSON
 * serialization issue with eslint-config-next and FlatCompat in ESLint 9.
 *
 * Module boundary enforcement per MODULE_DEPENDENCIES.md §7:
 * - no-restricted-imports prevents deep imports into feature module internals.
 * - eslint-plugin-boundaries will be added when it gains native flat config support.
 */

/** @type {import('eslint').Linter.Config[]} */
const eslintConfig = [
  // Global ignores
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'coverage/**',
      'playwright-report/**',
      '*.config.js',
      '*.config.mjs',
    ],
  },

  // TypeScript source files
  {
    files: ['**/*.ts', '**/*.tsx'],
    plugins: {
      '@typescript-eslint': tsPlugin,
      '@next/next': nextPlugin,
    },
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        project: './tsconfig.json',
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
    },
    rules: {
      // TypeScript rules
      ...tsPlugin.configs['recommended']?.rules,
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'off',

      // Next.js rules
      ...nextPlugin.configs['recommended']?.rules,
      ...nextPlugin.configs['core-web-vitals']?.rules,

      // ─── Module boundary enforcement ─────────────────────────────────────────
      // Per MODULE_DEPENDENCIES.md §7 — prevent deep imports into feature internals.
      // Consuming code must import from the feature's public barrel (index.ts).
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/features/*/components/*'],
              message:
                'Do not deep-import feature components. Import from the feature barrel (index.ts).',
            },
            {
              group: ['@/features/*/services/*'],
              message:
                'Do not deep-import feature services. Import from the feature barrel (index.ts).',
            },
            {
              group: ['@/features/*/hooks/*'],
              message:
                'Do not deep-import feature hooks. Import from the feature barrel (index.ts).',
            },
            {
              group: ['@/features/*/schemas/*'],
              message:
                'Do not deep-import feature schemas. Import from the feature barrel (index.ts).',
            },
          ],
        },
      ],
    },
  },
];

export default eslintConfig;
