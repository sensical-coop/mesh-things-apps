import parser from "@typescript-eslint/parser";
import betterTailwindcss from "eslint-plugin-better-tailwindcss";
import jsxA11y from "eslint-plugin-jsx-a11y";

const off = { create: () => ({}) };
const restrictImports = (patterns) => ({ "no-restricted-imports": ["error", { patterns }] });
const apiClient = {
  group: ["@mtt/contracts/api"],
  message: "Only features/<name>/repository.ts calls the API client.",
};
// The patterns match the import string, unresolved: each one covers the alias, relative paths and the `.ts` spelling.
const featuresBelowPages = {
  group: ["@/pages/**", "**/pages/**"],
  message: "Features never import pages: pages compose features.",
};
const pagesComposeFeatures = {
  group: ["**/repository", "**/repository.ts", "@tanstack/react-query"],
  message: "Pages read with features/<name>/queries.ts and write from features/<name>/ui/ or a use-*.ts hook.",
};
// A permission check needs the caller as a domain Principal: features/auth/principal.ts and the feature models
// adapt the DTO once, everything else calls them.
const permissionsInFeatures = {
  group: ["@mtt/domain/authz/**"],
  message: "Check permissions through features/auth/principal.ts or features/<name>/model.ts.",
};
// The apps import the packages; a package imports no other @mtt package.
const onlyItself = (name) => ({ regex: `^@mtt/(?!${name}(/|$))`, message: `@mtt/${name} imports no other @mtt package.` });
// @mtt/features sits between the apps and the base packages; inside it, imports between features are relative.
const featuresPackage = {
  regex: "^@mtt/(?!(ui|domain|contracts)(/|$))|^@/",
  message: "@mtt/features imports @mtt/ui, @mtt/domain and @mtt/contracts only; its own files relatively, never an app.",
};

// Classes are joined with the tailwind-merge-aware `cx`, which knows the composite text utilities.
const classJoin = {
  group: ["clsx", "classnames", "tailwind-merge"],
  message: "Join classes with `cx` from @mtt/ui/utils/cx.",
};

// no-restricted-syntax options do not merge either: each block below lists every selector its files take.
const noBarrels = { selector: "ExportAllDeclaration", message: "No barrels: import the file that defines the symbol." };
const houseStyle = [
  noBarrels,
  {
    selector: "TSInterfaceDeclaration:not(TSModuleDeclaration TSInterfaceDeclaration)",
    message: "Use `type`; `interface` only augments a module (`declare module`).",
  },
  { selector: "ExportDefaultDeclaration", message: "Named exports only." },
  {
    selector: "TSTypeReference[typeName.name=/^(FC|FunctionComponent)$/], TSQualifiedName[right.name=/^(FC|FunctionComponent)$/]",
    message: "Type the props as `<Name>Props` and the return as `ReactElement`; no `FC`.",
  },
];
// User-facing copy lives in the locale catalogs. Brand names and identifier-like placeholders are not copy.
const copyInCatalogs = [
  ...houseStyle,
  {
    selector: "JSXText[value=/[A-Za-z]{2,}/]:not([value=/^\\s*(Mesh Things|Sensical)\\s*$/], [value=/©/])",
    message: "Copy goes through react-intl (`formatMessage` or `<FormattedMessage>`) and both locale files.",
  },
  {
    selector:
      "JSXAttribute[name.name=/^(aria-label|title|alt|placeholder)$/] > Literal[value=/[A-Za-z]{2,}/]:not([value=/^(Mesh Things|Sensical|[a-z0-9_.]+)$/])",
    message: "Copy goes through react-intl (`formatMessage`) and both locale files.",
  },
];
const consolePaths = [
  ...copyInCatalogs,
  {
    selector: "Literal[value=/^\\/console/], TemplateElement[value.raw=/^\\/console/]",
    message: "Use `routes` or `href()` from @/router; only router/router.ts spells a path.",
  },
];
// Both fire in eval runs: agents compared a DTO's status to a literal and re-fetched the owner list for names.
const webRules = [
  ...consolePaths,
  {
    selector:
      "BinaryExpression[operator=/^[!=]==$/]:has(> MemberExpression[property.name=/^(status|reason|decision)$/]):has(> Literal[value=/^[a-z][a-z_]*$/]:not([value=/^(fulfilled|rejected)$/]))",
    message: "Compare with the `const` object in `@mtt/domain/<entity>/status` (e.g. `DataDeletionStatus.Pending`).",
  },
  {
    selector: "MemberExpression[object.name='authRepository'][property.name='list']",
    message: "Owner names come from `useOwnerDirectory().ownerName`.",
  },
];
const appCode = ["apps/*/src/**/*.{ts,tsx}", "packages/{features,domain,contracts}/src/**/*.{ts,tsx}"];
const notDeclarations = ["**/*.d.ts", "packages/contracts/src/generated/**", "**/routeTree.gen.ts"];

// Classes that bypass the theme tokens. A class arrives with its variants, so `(^|:)` anchors the utility; the
// palette ban catches `dark:` with raw colors, while `dark:hidden` still swaps the logo.
const palette =
  "red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone";
const tokenBans = [
  {
    pattern: `(^|:)-?(bg|text|border|ring|outline|fill|stroke|from|via|to|divide|decoration|shadow|caret|accent)-(${palette})-\\d+(/\\d+)?$`,
    message: "Use a semantic token (`bg-background-*`, `text-text-*`, `*-status-*`), never the Tailwind palette.",
  },
  {
    pattern: "(^|:)(leading|tracking)-",
    message: "Use a composite `text-{style}-{weight}` utility; it already sets line height and tracking.",
  },
  // z-10 stacks inside a component; page layers (headers, overlays, menus) take the tokens.
  {
    pattern: "(^|:)z-([2-9]\\d|\\d{3,})$",
    message: "Use a z token (`z-sticky`, `z-overlay`, `z-modal`, `z-dropdown`, `z-toast`).",
  },
  { pattern: "(^|:)outline-none$", message: "Use `outline-hidden` with the ring on `:focus-visible`." },
  { pattern: "(^|:)!|!$", message: "Use a variant or a token; no `!important`." },
];

/**
 * Tailwind classes (the recommended better-tailwindcss rules, as errors) and the import boundaries AGENTS.md
 * describes. Each app checks its classes against its own Tailwind entry. The TypeScript parser is here so TS and
 * TSX parse; there are no type-aware rules. The stub rules exist because copied components already carry disable
 * comments for them, and this repo did not ship an ESLint config.
 */
export default [
  {
    ignores: [
      "**/node_modules/**",
      "**/.tmp/**",
      "**/.turbo/**",
      "**/dist/**",
      "**/.output/**",
      "packages/contracts/src/generated/**",
      "**/routeTree.gen.ts",
    ],
  },
  {
    files: ["apps/**/*.{ts,tsx,jsx}", "packages/**/*.{ts,tsx,jsx}"],
    languageOptions: {
      parser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    linterOptions: {
      reportUnusedDisableDirectives: "off",
    },
    plugins: {
      "better-tailwindcss": betterTailwindcss,
      "react-hooks": {
        rules: {
          "exhaustive-deps": off,
          "incompatible-library": off,
        },
      },
      "@typescript-eslint": {
        rules: {
          "no-unused-vars": off,
          "no-explicit-any": off,
        },
      },
    },
    settings: {
      "better-tailwindcss": { entryPoint: "apps/web/src/styles.css" },
    },
    rules: {
      ...betterTailwindcss.configs["recommended-error"].rules,
      // Line wrapping is formatting, and this repo has no formatter for it to agree with.
      "better-tailwindcss/enforce-consistent-line-wrapping": "off",
      // Plain CSS classes (oa.css, styles.css, docs.css) and the Fumadocs prose opt-out. Tailwind does not register them.
      "better-tailwindcss/no-unknown-classes": [
        "error",
        { ignore: ["^oa-(squircle|squircle-inset|arrive|reveal)$", "^landing-plate$", "^docs-(portal|diagram)$", "^not-prose$"] },
      ],
      // Collapsing `text-sm leading-normal` picks any theme size with the same rem, e.g. BoardUI `text-body-bold`, whose weight and tracking differ.
      "better-tailwindcss/enforce-canonical-classes": ["error", { ignore: ["^leading-"] }],
      "react-hooks/exhaustive-deps": "off",
      "react-hooks/incompatible-library": "off",
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
  {
    files: ["apps/docs/**/*.{ts,tsx,jsx}"],
    settings: {
      "better-tailwindcss": { entryPoint: "apps/docs/src/styles.css" },
    },
  },
  {
    files: ["apps/**/*.{ts,tsx,jsx}", "packages/**/*.{ts,tsx,jsx}"],
    // Vendored kits keep the shape they ship with.
    ignores: ["packages/ui/src/components/reui/**"],
    rules: {
      "no-restricted-syntax": ["error", noBarrels],
    },
  },
  {
    files: appCode,
    ignores: notDeclarations,
    rules: { "no-restricted-syntax": ["error", ...houseStyle] },
  },
  {
    files: ["apps/web/src/**/*.tsx", "packages/features/src/**/*.tsx"],
    rules: { "no-restricted-syntax": ["error", ...copyInCatalogs] },
  },
  {
    files: ["apps/web/src/**/*.{ts,tsx}"],
    ignores: ["apps/web/src/router/router.ts", "apps/web/src/features/auth/use-owner-directory.ts", "**/*.d.ts"],
    rules: {
      "no-restricted-syntax": ["error", ...webRules],
    },
  },
  {
    // WCAG static checks (jsx-a11y strict), vendored kits included: they are what the user operates.
    ...jsxA11y.flatConfigs.strict,
    files: ["apps/**/*.{ts,tsx}", "packages/**/*.{ts,tsx}"],
    rules: {
      ...jsxA11y.flatConfigs.strict.rules,
      // A scrollable region must take focus so the keyboard can scroll it (axe scrollable-region-focusable).
      "jsx-a11y/no-noninteractive-tabindex": ["error", { roles: ["tabpanel", "region"] }],
    },
  },
  {
    // The token bans; vendored kits keep the styling they ship with.
    files: ["apps/**/*.{ts,tsx}", "packages/**/*.{ts,tsx}"],
    ignores: ["packages/ui/src/components/{ui,reui,evilcharts}/**"],
    rules: { "better-tailwindcss/no-restricted-classes": ["error", { restrict: tokenBans }] },
  },
  {
    files: ["apps/web/src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-globals": [
        "error",
        { name: "fetch", message: "Call the API from features/<name>/repository.ts with the @mtt/contracts/api client." },
      ],
    },
  },
  // no-restricted-imports options do not merge across config objects: the last match wins, so each one lists
  // every restriction that applies to its files.
  {
    files: ["apps/web/src/**/*.{ts,tsx}"],
    ignores: ["apps/web/src/features/*/repository.ts"],
    rules: restrictImports([apiClient, permissionsInFeatures, classJoin]),
  },
  {
    files: ["apps/web/src/features/**/*.{ts,tsx}"],
    ignores: ["apps/web/src/features/*/repository.ts"],
    rules: restrictImports([apiClient, featuresBelowPages, classJoin]),
  },
  {
    files: ["apps/web/src/features/*/repository.ts"],
    rules: restrictImports([featuresBelowPages, classJoin]),
  },
  {
    files: ["apps/web/src/pages/**/*.{ts,tsx}"],
    rules: restrictImports([apiClient, pagesComposeFeatures, permissionsInFeatures, classJoin]),
  },
  {
    files: ["packages/domain/src/**/*.ts"],
    rules: restrictImports([
      onlyItself("domain"),
      { group: ["react", "react-dom", "zod"], message: "Domain is pure rules over plain shapes: no React, no Zod." },
    ]),
  },
  {
    files: ["packages/ui/src/**/*.{ts,tsx}"],
    rules: restrictImports([onlyItself("ui")]),
  },
  {
    files: ["packages/contracts/src/**/*.ts"],
    rules: restrictImports([onlyItself("contracts")]),
  },
  {
    files: ["packages/features/src/**/*.{ts,tsx}"],
    ignores: ["packages/features/src/*/repository.ts"],
    rules: restrictImports([apiClient, featuresPackage, classJoin]),
  },
  {
    files: ["packages/features/src/*/repository.ts"],
    rules: restrictImports([featuresPackage, classJoin]),
  },
];
