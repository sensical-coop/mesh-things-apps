/** @type {import('stylelint').Config} */
export default {
  extends: ["stylelint-config-standard"],
  ignoreFiles: [
    "**/node_modules/**",
    "**/.tmp/**",
    "**/.turbo/**",
    "**/dist/**",
    "**/.output/**",
    // Copied whole from the responsive-strategy skill.
    "packages/ui/src/vendor/responsive-strategy/**",
  ],
  // A disable must name its rule, say why after `--`, and still be needed.
  reportNeedlessDisables: true,
  reportInvalidScopeDisables: true,
  reportDescriptionlessDisables: true,
  rules: {
    "declaration-no-important": true,
    "selector-max-id": 0,
    "declaration-property-value-disallowed-list": [
      { transition: [String.raw`/\ball\b/`], "transition-property": [String.raw`/\ball\b/`] },
      { message: "List the animated properties instead of `all`" },
    ],
    "unit-disallowed-list": [["vh"], { message: "Use dvh or svh: vh ignores the mobile browser toolbars" }],
    "at-rule-no-unknown": [
      true,
      {
        ignoreAtRules: [
          "theme",
          "source",
          "utility",
          "variant",
          "custom-variant",
          "apply",
          "reference",
          "config",
          "plugin",
          "slot",
          "tailwind",
        ],
      },
    ],
    /* Names this repo actually uses, including Tailwind's double-hyphen token suffixes. */
    "selector-class-pattern": ["^[a-z][a-z0-9-]*$", { message: "Expected class selector to be kebab-case" }],
    "custom-property-pattern": [
      "^_?[a-z][a-z0-9-]*$",
      {
        message: "Expected custom property name to be kebab-case (a leading underscore or a doubled hyphen is allowed)",
      },
    ],
    /* Tailwind and Vite resolve bare @import specifiers. url() is not equivalent. */
    "import-notation": "string",
    "at-rule-prelude-no-invalid": [
      true,
      {
        ignoreAtRules: [
          "apply",
          "theme",
          "utility",
          "custom-variant",
          "variant",
          "source",
          "reference",
          "config",
          "plugin",
          "slot",
        ],
      },
    ],

    /* @utility is a Tailwind scope. Nested & selectors are valid there. */
    "nesting-selector-no-missing-scoping-root": [true, { ignoreAtRules: ["utility"] }],

    /* @media may declare inside @utility. Stylelint otherwise requires a style-rule ancestor. */
    "no-invalid-position-declaration": [true, { ignoreAtRules: ["utility", "theme"] }],
  },
};
