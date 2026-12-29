import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["dist", "playwright-report", "test-results", ".impeccable"]),
  {
    files: ["src/**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      jsxA11y.flatConfigs.recommended,
    ],
    languageOptions: { globals: globals.browser },
    settings: {
      "jsx-a11y": {
        components: {
          FieldInput: "input",
          FieldTextarea: "textarea",
          NumberField: "input",
          PaperInput: "input",
          PaperNumber: "input",
          PaperTextarea: "textarea",
          Select: "select",
        },
      },
    },
  },
  {
    files: ["*.{js,ts}", "src/tests/e2e/**/*.ts"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: { globals: globals.node },
  },
]);
