import nextConfig from "eslint-config-next";
import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

export default [
  { ignores: ["**/__tests__/**", "**/*.test.ts", "**/*.test.tsx"] },
  ...nextConfig,
  ...coreWebVitals,
  ...typescript,
];
