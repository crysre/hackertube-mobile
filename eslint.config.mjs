import tseslint from "typescript-eslint";
export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/.expo/**",
      "**/.wrangler/**",
      "node_modules/**",
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ["**/*.cjs", "apps/mobile/*.config.js"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
);
