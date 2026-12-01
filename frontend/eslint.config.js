import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "dev-dist", "playwright-report", "test-results"] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  jsxA11y.flatConfigs.strict,
  reactHooks.configs.flat.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      "no-alert": "error",
      "no-console": "error",
      "no-restricted-globals": [
        "error",
        { name: "confirm", message: "Use ConfirmDialog" },
        { name: "alert", message: "Use a toast or ConfirmDialog" },
      ],
    },
  },
  {
    files: ["src/components/DataTable.tsx"],
    rules: {
      "jsx-a11y/no-redundant-roles": "off",
      "jsx-a11y/no-interactive-element-to-noninteractive-role": "off",
    },
  },
  { files: ["scripts/**"], rules: { "no-console": "off" } },
);
