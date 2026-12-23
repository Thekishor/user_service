
import { createDefaultEsmPreset } from "ts-jest";

const config = {
  ...createDefaultEsmPreset({
    tsconfig: "tsconfig.test.json",
  }),
  testEnvironment: "node",
  testMatch: ["<rootDir>/tests/**/*.test.ts"],
  setupFiles: ["<rootDir>/tests/setup.ts"],
  clearMocks: true,
  
  moduleNameMapper: {
  "^(\\.{1,2}/(?!.*\\.json\\.js$).*)\\.js$": "$1",
},
};

export default config;
