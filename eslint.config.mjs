import parser from "@typescript-eslint/parser";
import betterTailwindcss from "eslint-plugin-better-tailwindcss";

const off = { create: () => ({}) };

/**
 * Tailwind classes only: the recommended better-tailwindcss rules, as errors. Each app checks its classes
 * against its own Tailwind entry. The TypeScript parser is here so TS and TSX parse; there are no type-aware
 * rules. The stub rules exist because copied components already carry disable comments for them, and this
 * repo did not ship an ESLint config.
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
];
