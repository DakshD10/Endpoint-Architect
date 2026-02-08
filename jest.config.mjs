/** @type {import('jest').Config} */
const config = {
  testEnvironment: "node",
  testMatch: ["**/__tests__/**/*.test.ts", "**/__tests__/**/*.test.tsx"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  transform: {
    "^.+\\.(t)sx?$": "ts-jest",
  },
  collectCoverageFrom: [
    "src/lib/**/*.ts",
    "!src/**/*.d.ts",
    "!src/**/__tests__/**",
  ],
};

export default config;
