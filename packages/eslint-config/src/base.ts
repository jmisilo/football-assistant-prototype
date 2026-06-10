import { globalIgnores } from "eslint/config";

const config = [
  globalIgnores(["dist/**", "build/**", "coverage/**", "node_modules/**"]),
];

export default config;
