import { FlatCompat } from "@eslint/eslintrc";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const compat = new FlatCompat({
  baseDirectory: dirname(fileURLToPath(import.meta.url)),
});

const config = [
  {
    // frontend/ is linted by its own config (CI job "Frontend"); original-root/
    // keeps the legacy root files untouched; .pages/ is the disposable
    // GitHub Pages staging tree built by original-root/pages/build.py.
    ignores: [
      ".next/**",
      "out/**",
      "build/**",
      ".pages/**",
      "node_modules/**",
      "frontend/**",
      "original-root/**",
      "public/cityplay/**",
      "next-env.d.ts",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
];

export default config;
