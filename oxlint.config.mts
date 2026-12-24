import { defineConfig } from "oxlint";

export default defineConfig({
  plugins: ["typescript", "react", "jsx-a11y", "nextjs", "import"],
  jsPlugins: [
    "eslint-plugin-simple-import-sort",
    "@stylexjs/eslint-plugin",
    "@repo/oxlint-plugin",
  ],
  categories: {
    correctness: "error",
  },
  options: {
    denyWarnings: true,
    reportUnusedDisableDirectives: "error",
    typeAware: true,
  },
  rules: {
    eqeqeq: "error",
    "no-implicit-coercion": "error",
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
      files: ["apps/web/src/**/*.ts", "apps/web/src/**/*.tsx"],
      rules: {
        "@stylexjs/valid-styles": "error",
        "@stylexjs/valid-shorthands": "error",
        "@stylexjs/no-unused": "error",
      },
    },
    {
      files: [
        "apps/web/src/lib/shared/**/*.ts",
        "apps/web/src/lib/shared/**/*.tsx",
      ],
      rules: {
        "no-restricted-globals": [
          "error",
          "window",
          "document",
          "navigator",
          "localStorage",
          "sessionStorage",
          "process",
        ],
      },
    },
  ],
  env: {
    builtin: true,
    browser: true,
    node: true,
  },
});
