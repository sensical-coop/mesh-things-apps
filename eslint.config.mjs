import parser from "@typescript-eslint/parser";
import betterTailwindcss from "eslint-plugin-better-tailwindcss";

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
      "**/openspec/**",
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
      "no-restricted-syntax": [
        "error",
        { selector: "ExportAllDeclaration", message: "No barrels: import the file that defines the symbol." },
      ],
    },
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
    rules: restrictImports([apiClient]),
  },
  {
    files: ["apps/web/src/features/**/*.{ts,tsx}"],
    ignores: ["apps/web/src/features/*/repository.ts"],
    rules: restrictImports([apiClient, featuresBelowPages]),
  },
  {
    files: ["apps/web/src/features/*/repository.ts"],
    rules: restrictImports([featuresBelowPages]),
  },
  {
    files: ["apps/web/src/pages/**/*.{ts,tsx}"],
    rules: restrictImports([apiClient, pagesComposeFeatures]),
  },
];
