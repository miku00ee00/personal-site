import { join } from "node:path";

import { defineConfig } from "oxlint";

const web = join(import.meta.dirname, "apps/web");

export default defineConfig({
  ignorePatterns: ["packages/*-wasm/pkg/**"],
  plugins: ["typescript", "react", "jsx-a11y", "nextjs", "import"],
  jsPlugins: [
    "eslint-plugin-boundaries",
    "eslint-plugin-simple-import-sort",
    "@stylexjs/eslint-plugin",
    "@repo/oxlint-plugin",
  ],
  settings: {
    "import/resolver": { typescript: { project: join(web, "tsconfig.json") } },
    "boundaries/root-path": web,
    "boundaries/include": ["src/**/*"],
    "boundaries/elements": [
      {
        type: "web",
        // Capture the route up to the first private folder, or src for shared code.
        pattern: ["(src/app*(/[^_]*))", "(src)"],
        capture: ["scope"],
        partialMatch: false,
      },
    ],
  },
  categories: {
    correctness: "error",
  },
  options: {
    denyWarnings: true,
    reportUnusedDisableDirectives: "error",
    typeAware: true,
  },
  rules: {
    "boundaries/dependencies": [
      "error",
      {
        default: "disallow",
        checkInternals: true,
        message:
          "Only files under {{ to.element.captured.scope }} may import {{ dependency.source }}.",
        policies: [
          {
            to: { element: { type: "web" } },
            // Quote the path so route groups and dynamic segments stay literal.
            allow: {
              from: {
                file: { path: '"{{ to.element.captured.scope }}"/**' },
              },
            },
          },
        ],
      },
    ],
    eqeqeq: "error",
    "no-implicit-coercion": "error",
    "no-restricted-globals": [
      "error",
      "window",
      "document",
      "navigator",
      "localStorage",
      "sessionStorage",
      "location",
      "history",
      "matchMedia",
      "confirm",
      "parent",
      "self",
      "innerWidth",
      "innerHeight",
      "scrollX",
      "scrollY",
      "addEventListener",
      "removeEventListener",
      "dispatchEvent",
      "globalThis",
      "global",
      "process",
    ],
    "object-shorthand": "error",
    "prefer-template": "error",
    "react/jsx-no-target-blank": "error",
    "react/button-has-type": "error",
    "react/no-array-index-key": "error",
    "react/purity": "off",
    "react/refs": "off",
    "react/set-state-in-effect": "off",
    "typescript/no-explicit-any": "error",
    "typescript/no-unnecessary-condition": "error",
    "typescript/no-unnecessary-type-assertion": "error",
    "typescript/no-unnecessary-type-parameters": "error",
    "typescript/no-inferrable-types": "error",
    "typescript/no-unsafe-type-assertion": "error",
    "typescript/no-floating-promises": "error",
    "typescript/no-misused-promises": [
      "error",
      {
        checksVoidReturn: {
          attributes: false,
        },
      },
    ],
    "typescript/no-unsafe-assignment": "error",
    "typescript/no-unsafe-member-access": "error",
    "typescript/no-unsafe-argument": "error",
    "typescript/no-unsafe-return": "error",
    "typescript/no-unsafe-call": "error",
    "typescript/consistent-type-imports": "error",
    "typescript/switch-exhaustiveness-check": "error",
    "typescript/no-redundant-type-constituents": "error",
    "typescript/restrict-template-expressions": "off",
    "import/no-cycle": "error",
    "import/no-duplicates": "error",
    "jsx-a11y/no-autofocus": "off",
    "jsx-a11y/no-static-element-interactions": "error",
    "jsx-a11y/click-events-have-key-events": "error",
    "simple-import-sort/exports": "error",
    "@stylexjs/valid-styles": "error",
    "@stylexjs/valid-shorthands": "error",
    "@stylexjs/no-unused": "error",
  },
  overrides: [
    // Run the repository-wide Markdown check once, on this config file.
    {
      files: ["./oxlint.config.mts"],
      rules: {
        "repo/check-doc": "error",
      },
    },
    {
      files: ["**/*.test.{ts,tsx}"],
      rules: {
        "boundaries/dependencies": "off",
      },
    },
  ],
  env: {
    builtin: true,
    browser: true,
    node: true,
  },
});
