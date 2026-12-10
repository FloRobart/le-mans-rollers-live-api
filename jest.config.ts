import type { Config } from 'jest';

const config: Config = {
    preset: 'ts-jest',
    testEnvironment: 'node',

    /* Tests mirror the structure of the src folder */
    roots: ['<rootDir>/tests'],
    testMatch: ['**/*.spec.ts'],

    /* '@/' is an alias of the src folder */
    moduleNameMapper: {
        '^@/(.*)$': '<rootDir>/src/$1',
    },

    transform: {
        '^.+\\.(ts|js)$': ['ts-jest', { tsconfig: '<rootDir>/tests/tsconfig.json' }],
    },

    /* 'tiny-levenshtein' is published as an ES module only: it must be transformed like the sources */
    transformIgnorePatterns: ['/node_modules/(?!tiny-levenshtein/)'],

    setupFiles: ['<rootDir>/tests/setup.ts'],
};

export default config;
