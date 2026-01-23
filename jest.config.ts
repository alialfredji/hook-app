import type { Config } from 'jest';

const config: Config = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    roots: [ '<rootDir>/test', '<rootDir>/src' ],
    moduleFileExtensions: [ 'ts', 'js' ],
    transform: {
        '^.+\\.ts$': [ 'ts-jest', {
            tsconfig: 'tsconfig.json',
        } ],
    },
    moduleNameMapper: {
        '^(\\.{1,2}/.*)\\.js$': '$1',
    },
    testMatch: [ '**/*.test.ts' ],
    collectCoverageFrom: [
        'src/**/*.ts',
        '!src/**/*.d.ts',
        '!src/index.ts', // Re-exports only, no logic
        '!src/types.ts', // Type definitions only
        '!src/constants.ts', // Constants only, no logic
    ],
    coverageThreshold: {
        global: {
            branches: 90,
            functions: 95,
            lines: 95,
            statements: 95,
        },
    },
    coverageReporters: [
        'text',
        'text-summary',
        'lcov',
        'html',
    ],
};

export default config;
