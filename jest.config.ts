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
    ],
};

export default config;
