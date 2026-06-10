import baseConfig from "@football-assistant/jest-config";

const config = {
  ...baseConfig,
  testEnvironment: "jsdom",
};

export default config;
