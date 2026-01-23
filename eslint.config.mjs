// @ts-check

import eslint from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';
import globals from 'globals';

export default defineConfig(
    // Global ignores
    globalIgnores(['dist/**', 'node_modules/**', 'coverage/**']),

    // Base ESLint recommended rules
    eslint.configs.recommended,

    // TypeScript-ESLint recommended type-checked rules (catches real bugs)
    tseslint.configs.recommendedTypeChecked,
    tseslint.configs.stylisticTypeChecked,

    // Project-specific configuration
    {
        languageOptions: {
            ecmaVersion: 2020,
            globals: { ...globals.node },
            parserOptions: {
                projectService: {
                    allowDefaultProject: ['*.mjs', '*.js'],
                },
                tsconfigRootDir: import.meta.dirname,
            },
        },
        rules: {
            // Allow non-null assertions when developer is certain (use sparingly)
            '@typescript-eslint/no-non-null-assertion': 'warn',

            // Allow || for intentional falsy checks (not just null/undefined)
            '@typescript-eslint/prefer-nullish-coalescing': 'off',

            // Allow dynamic delete for registry patterns
            '@typescript-eslint/no-dynamic-delete': 'off',

            // Allow `unknown` in union types for flexible APIs
            '@typescript-eslint/no-redundant-type-constituents': 'off',

            // Allow single-use type parameters for API clarity
            '@typescript-eslint/no-unnecessary-type-parameters': 'off',

            // Prefer interface but don't enforce (type aliases are fine)
            '@typescript-eslint/consistent-type-definitions': 'off',

            '@typescript-eslint/no-floating-promises': 'off',
        },
    },

    // Test files configuration - relaxed rules
    {
        files: ['test/**/*.ts'],
        languageOptions: {
            globals: { ...globals.jest },
        },
        rules: {
            // Allow empty functions in test stubs
            '@typescript-eslint/no-empty-function': 'off',

            // Allow async without await in test handlers
            '@typescript-eslint/require-await': 'off',

            // Allow non-null assertions in tests (asserting expected values)
            '@typescript-eslint/no-non-null-assertion': 'off',

            // Allow unsafe returns in test assertions
            '@typescript-eslint/no-unsafe-return': 'off',

            // Allow flexible operands in test assertions
            '@typescript-eslint/restrict-plus-operands': 'off',
        },
    },
);
