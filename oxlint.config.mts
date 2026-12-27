import { readdirSync } from "node:fs";
import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";

type Pattern = { group?: Array<string>; regex?: string; message: string };
const restrictImports = (patterns: Array<Pattern>) => ({ "no-restricted-imports": ["error", { patterns }] }) as const;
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
// The apps import the packages; a package imports no other @mtt package. Oxlint's regex has no look-ahead, so each
// pattern names the packages it bans, read from packages/.
const mttPackages = readdirSync(new URL("packages", import.meta.url));
const mttImport = (banned: Array<string>) => `^@mtt/(${banned.join("|")})(/|$)`;
const onlyItself = (name: string) => ({
  regex: mttImport(mttPackages.filter((pkg) => pkg !== name)),
  message: `@mtt/${name} imports no other @mtt package.`,
});
// @mtt/features sits between the apps and the base packages; inside it, imports between features are relative.
const featuresPackage = {
  regex: `${mttImport(mttPackages.filter((pkg) => !["ui", "domain", "contracts"].includes(pkg)))}|^@/`,
  message:
    "@mtt/features imports @mtt/ui, @mtt/domain and @mtt/contracts only; its own files relatively, never an app.",
};

// Classes are joined with the tailwind-merge-aware `cx`, which knows the composite text utilities.
const classJoin = {
  group: ["clsx", "classnames", "tailwind-merge"],
  message: "Join classes with `cx` from @mtt/ui/utils.",
};

// What every app and features file may not import; the repository files are the one place that calls the API.
const everywhere = [apiClient, classJoin];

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
    selector:
      "TSTypeReference[typeName.name=/^(FC|FunctionComponent)$/], TSQualifiedName[right.name=/^(FC|FunctionComponent)$/]",
    message: "Type the props as `<Name>Props` and the return as `ReactElement`; no `FC`.",
  },
];
// User-facing copy lives in the locale catalogs. Brand names and identifier-like placeholders are not copy.
const copyInCatalogs = [
  ...houseStyle,
  {
    selector: String.raw`JSXText[value=/[A-Za-z]{2,}/]:not([value=/^\s*(Mesh Things|Sensical)\s*$/], [value=/©/])`,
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
    selector: String.raw`Literal[value=/^\/console/], TemplateElement[value.raw=/^\/console/]`,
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
    pattern: String.raw`(^|:)z-([2-9]\d|\d{3,})$`,
    message: "Use a z token (`z-sticky`, `z-overlay`, `z-modal`, `z-dropdown`, `z-toast`).",
  },
  { pattern: "(^|:)outline-none$", message: "Use `outline-hidden` with the ring on `:focus-visible`." },
  { pattern: "(^|:)!|!$", message: "Use a variant or a token; no `!important`." },
];

// The better-tailwindcss rules, as errors. Each rule takes the app's Tailwind entry as an option: oxlint has no
// per-file `settings`, so the docs override passes its own entry to every rule. Line wrapping is left to oxfmt.
const tailwindRules = (entryPoint: string) => {
  const options = { entryPoint };
  return {
    "better-tailwindcss/enforce-consistent-class-order": ["error", options],
    "better-tailwindcss/no-deprecated-classes": ["error", options],
    "better-tailwindcss/no-duplicate-classes": ["error", options],
    "better-tailwindcss/no-unnecessary-whitespace": ["error", options],
    "better-tailwindcss/no-concatenated-classes": ["error", options],
    "better-tailwindcss/no-conflicting-classes": ["error", options],
    // Collapsing `text-sm leading-normal` picks any theme size with the same rem, e.g. BoardUI `text-body-bold`, whose weight and tracking differ.
    "better-tailwindcss/enforce-canonical-classes": ["error", { ...options, ignore: ["^leading-"] }],
  } as const;
};

// @shadcn/lint: house code composes the vendored components and the theme tokens instead of restyling them. Its
// no-unknown-classes also reads class constants, so better-tailwindcss's only runs on the vendored kits.
const shadcnRules = {
  "shadcn/no-raw-colors": "error",
  // The Fumadocs prose opt-out; Tailwind does not register it.
  "shadcn/no-unknown-classes": ["error", { allow: ["not-prose"] }],
  "shadcn/require-static-classes": "error",
  // Data-driven values reach the styles as CSS custom properties, read by a class: `style={{ "--w": … }}` + `w-(--w)`.
  "shadcn/no-inline-styles": "error",
  // Layout (margin, width, flex and grid placement) is the caller's; padding, shape and color are the component's,
  // and appearance comes from the theme tokens.
  "shadcn/no-arbitrary-values": ["error", { allow: ["layout"] }],
  "shadcn/no-restyle": ["warn", { allow: ["layout"] }],
} as const;
const shadcnOff = Object.fromEntries(Object.keys(shadcnRules).map((rule) => [rule, "off"] as const));

// jsx-a11y strict, as eslint-plugin-jsx-a11y ships it: WCAG static checks, vendored kits included, since they are
// what the user operates.
const a11yStrict = {
  "jsx-a11y/alt-text": "error",
  "jsx-a11y/anchor-has-content": "error",
  "jsx-a11y/anchor-is-valid": "error",
  "jsx-a11y/aria-activedescendant-has-tabindex": "error",
  "jsx-a11y/aria-props": "error",
  "jsx-a11y/aria-proptypes": "error",
  "jsx-a11y/aria-role": "error",
  "jsx-a11y/aria-unsupported-elements": "error",
  "jsx-a11y/autocomplete-valid": "error",
  "jsx-a11y/click-events-have-key-events": "error",
  "jsx-a11y/heading-has-content": "error",
  "jsx-a11y/html-has-lang": "error",
  "jsx-a11y/iframe-has-title": "error",
  "jsx-a11y/img-redundant-alt": "error",
  "jsx-a11y/interactive-supports-focus": [
    "error",
    {
      tabbable: ["button", "checkbox", "link", "progressbar", "searchbox", "slider", "spinbutton", "switch", "textbox"],
    },
  ],
  "jsx-a11y/label-has-associated-control": "error",
  "jsx-a11y/media-has-caption": "error",
  "jsx-a11y/mouse-events-have-key-events": "error",
  "jsx-a11y/no-access-key": "error",
  "jsx-a11y/no-autofocus": "error",
  "jsx-a11y/no-distracting-elements": "error",
  "jsx-a11y/no-interactive-element-to-noninteractive-role": "error",
  "jsx-a11y/no-noninteractive-element-interactions": [
    "error",
    { body: ["onError", "onLoad"], iframe: ["onError", "onLoad"], img: ["onError", "onLoad"] },
  ],
  "jsx-a11y/no-noninteractive-element-to-interactive-role": "error",
  // A scrollable region must take focus so the keyboard can scroll it (axe scrollable-region-focusable).
  "jsx-a11y/no-noninteractive-tabindex": ["error", { roles: ["tabpanel", "region"] }],
  "jsx-a11y/no-redundant-roles": "error",
  "jsx-a11y/no-static-element-interactions": "error",
  "jsx-a11y/role-has-required-aria-props": "error",
  "jsx-a11y/role-supports-aria-props": "error",
  "jsx-a11y/scope": "error",
  "jsx-a11y/tabindex-no-positive": "error",
} as const;

// Vendored kits (packages/ui/src/vendor/<registry>, installed with `pnpm shadcn` or BoardUI's CLI) keep the code they
// ship with: the preset's and @shadcn/lint's rules are off there, while the Tailwind and accessibility rules apply.
const vendoredKits = ["packages/ui/src/vendor/**"];
const presetOff = Object.fromEntries(
  [cloudflare.rules, ...(cloudflare.overrides ?? []).map((override) => override.rules)]
    .flatMap((rules) => Object.keys(rules ?? {}))
    .map((rule) => [rule, "off"] as const),
);

/**
 * Cloudflare's preset (@nkzw/oxlint-config plus type safety, promises and type-only imports), then this repo's
 * rules: the Tailwind classes, jsx-a11y strict, and the import boundaries and house style AGENTS.md describes.
 * The house style is ESLint's `no-restricted-syntax`, which oxlint runs from oxlint-plugin-eslint as `eslint-js/`.
 */
export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  ignorePatterns: [
    // No tsconfig covers it, so type-aware rules cannot resolve its imports; a full run skips it already.
    "oxlint.config.mts",
    ...cloudflare.ignorePatterns,
    "**/.tmp/**",
    "**/.turbo/**",
    "**/dist/**",
    "**/.output/**",
    "packages/contracts/src/generated/**",
    "**/routeTree.gen.ts",
  ],
  jsPlugins: [
    { name: "better-tailwindcss", specifier: "eslint-plugin-better-tailwindcss" },
    { name: "eslint-js", specifier: "oxlint-plugin-eslint" },
    "@shadcn/lint",
  ],
  settings: {
    // The components the house code composes: every vendored kit, as the apps and packages/ui import them.
    shadcn: { ui: ["@mtt/ui/vendor", "#vendor"] },
  },
  options: {
    ...cloudflare.options,
    // Vendored kits carry disable comments for rules this config does not run.
    reportUnusedDisableDirectives: "off",
  },
  rules: {
    ...tailwindRules("apps/web/src/styles.css"),
    ...shadcnRules,
    ...a11yStrict,

    // Where this repo departs from the preset, and why.
    // `x == null` checks null and undefined at once (the @nkzw default the Cloudflare preset tightens).
    eqeqeq: ["error", "always", { null: "ignore" }],
    // Zod parses API data in the repositories; the casts left narrow keys and DOM values the compiler cannot follow.
    "typescript/no-unsafe-type-assertion": "off",
    // noUncheckedIndexedAccess types every index as possibly undefined; `!` marks an index the code has just bounded.
    "typescript/no-non-null-assertion": "off",
    // Hooks and models declare their return type on purpose: it is the contract callers read.
    "quality/no-known-value-widening": "off",
    // `Record<string, unknown>` is the shape of an API error body or a form before Zod parses it.
    "quality/no-unsafe-dictionary-type": "off",
    // `apiFetch` returns the raw body; the generated Zod schemas parse it at the call site.
    "quality/no-unknown-returns": "off",
    // Payloads leave out the optional fields the API must not receive; a conditional spread is how they do it.
    "quality/no-conditional-empty-object-spread": "off",
    // Its fix is iterator helpers, which are not in the browserslist target (Baseline widely available).
    "quality/no-array-filter-map": "off",
    // A helper stays beside its only caller.
    "unicorn/consistent-function-scoping": "off",
    // React Compiler rules: this repo does not build with the compiler, and renders read the clock on purpose.
    "react/purity": "off",
    "react/refs": "off",
    "react/set-state-in-effect": "off",
    "react/static-components": "off",
  },
  overrides: [
    { files: ["apps/docs/**"], rules: tailwindRules("apps/docs/src/styles.css") },
    {
      // Fumadocs' macro source and Vite's ImportMetaEnv are typed `any`.
      files: ["apps/docs/**"],
      rules: {
        "typescript/no-unsafe-argument": "off",
        "typescript/no-unsafe-assignment": "off",
        "typescript/no-unsafe-call": "off",
        "typescript/no-unsafe-member-access": "off",
        "typescript/no-unsafe-return": "off",
      },
    },
    {
      // Scripts report to the terminal; the query client logs failed queries and mutations on purpose.
      files: ["scripts/**", "**/scripts/**", "apps/web/src/lib/query-client.ts"],
      rules: { "no-console": "off" },
    },
    {
      // node:test's `test()` returns a promise its runner awaits.
      files: ["tests/**", "apps/docs/test/**"],
      rules: { "typescript/no-floating-promises": "off" },
    },
    {
      // Fixtures cast mock calls and build partial DTOs.
      files: ["**/test/**", "**/tests/**"],
      rules: { "typescript/no-unnecessary-type-assertion": "off", "quality/no-object-parameters": "off" },
    },
    {
      // TanStack Router redirects and 404s by throwing what `redirect()` and `notFound()` return; the rule's `allow`
      // cannot name them, as both are type aliases.
      files: [
        "apps/*/src/routes/**",
        "apps/web/src/router/**",
        "apps/web/src/pages/**",
        "apps/web/src/lib/not-found.ts",
      ],
      rules: { "typescript/only-throw-error": "off" },
    },
    {
      files: vendoredKits,
      rules: {
        ...presetOff,
        ...shadcnOff,
        ...a11yStrict,
        // The house squircle classes (oa.css) that dialog and frame were restyled with, and responsive-strategy.css's
        // safe-area padding; Tailwind does not register them.
        "better-tailwindcss/no-unknown-classes": [
          "error",
          { entryPoint: "apps/web/src/styles.css", ignore: ["^oa-(squircle|squircle-inset)$", "^rs-safe$"] },
        ],
      },
    },
    {
      files: ["apps/**/*.{ts,tsx,jsx}", "packages/**/*.{ts,tsx,jsx}"],
      // Vendored kits keep the shape they ship with.
      excludeFiles: ["packages/ui/src/vendor/reui/**"],
      rules: { "eslint-js/no-restricted-syntax": ["error", noBarrels] },
    },
    {
      files: appCode,
      excludeFiles: notDeclarations,
      rules: { "eslint-js/no-restricted-syntax": ["error", ...houseStyle] },
    },
    {
      files: ["apps/web/src/**/*.tsx", "packages/features/src/**/*.tsx"],
      rules: { "eslint-js/no-restricted-syntax": ["error", ...copyInCatalogs] },
    },
    {
      files: ["apps/web/src/**/*.{ts,tsx}"],
      excludeFiles: ["apps/web/src/router/router.ts", "apps/web/src/features/auth/use-owner-directory.ts", "**/*.d.ts"],
      rules: { "eslint-js/no-restricted-syntax": ["error", ...webRules] },
    },
    {
      // The token bans; vendored kits keep the styling they ship with.
      files: ["apps/**/*.{ts,tsx}", "packages/**/*.{ts,tsx}"],
      excludeFiles: vendoredKits,
      rules: { "better-tailwindcss/no-restricted-classes": ["error", { restrict: tokenBans }] },
    },
    {
      files: ["apps/web/src/**/*.{ts,tsx}"],
      rules: {
        "no-restricted-globals": [
          "error",
          {
            name: "fetch",
            message: "Call the API from features/<name>/repository.ts with the @mtt/contracts/api client.",
          },
        ],
      },
    },
    // no-restricted-imports options do not merge across overrides: the last match wins, so each one lists every
    // restriction that applies to its files.
    {
      files: ["apps/web/src/**/*.{ts,tsx}"],
      excludeFiles: ["apps/web/src/features/*/repository.ts"],
      rules: restrictImports([...everywhere, permissionsInFeatures]),
    },
    {
      files: ["apps/web/src/features/**/*.{ts,tsx}"],
      excludeFiles: ["apps/web/src/features/*/repository.ts"],
      rules: restrictImports([...everywhere, featuresBelowPages]),
    },
    { files: ["apps/web/src/features/*/repository.ts"], rules: restrictImports([classJoin, featuresBelowPages]) },
    {
      files: ["apps/web/src/pages/**/*.{ts,tsx}"],
      rules: restrictImports([...everywhere, pagesComposeFeatures, permissionsInFeatures]),
    },
    {
      files: ["packages/domain/src/**/*.ts"],
      rules: restrictImports([
        onlyItself("domain"),
        { group: ["react", "react-dom", "zod"], message: "Domain is pure rules over plain shapes: no React, no Zod." },
      ]),
    },
    { files: ["packages/ui/src/**/*.{ts,tsx}"], rules: restrictImports([onlyItself("ui")]) },
    { files: ["packages/contracts/src/**/*.ts"], rules: restrictImports([onlyItself("contracts")]) },
    {
      files: ["packages/features/src/**/*.{ts,tsx}"],
      excludeFiles: ["packages/features/src/*/repository.ts"],
      rules: restrictImports([...everywhere, featuresPackage]),
    },
    { files: ["packages/features/src/*/repository.ts"], rules: restrictImports([classJoin, featuresPackage]) },
  ],
});
