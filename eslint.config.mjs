import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "test-results/**",
    "playwright-report/**",
    // Agent/tooling directories:
    ".adal/**",
    ".claude/**",
    ".cursor/**",
    ".gemini/**",
    ".grok/**",
    ".kiro/**",
    ".windsurf/**",
    "graft/**",
  ]),
]);

export default eslintConfig;
