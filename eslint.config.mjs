import globals from 'globals';
import js from '@eslint/js';
import compat from 'eslint-plugin-compat';
import sonarjs from 'eslint-plugin-sonarjs';
import importX, { createNodeResolver } from 'eslint-plugin-import-x';
import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';

const RESTRICTED_SYNTAX = [
  {
    selector: ':matches(CallExpression, NewExpression) > Identifier.arguments[name="undefined"]',
    message: 'No literal undefined as an argument (JS-W1042): omit it, or read the absent value off an object.',
  },
  // DeepSource JS-C1002 flags one-letter variables, not parameters, loop
  // counters or i/j/k.
  {
    selector: ':not(ForStatement) > VariableDeclaration > VariableDeclarator > Identifier.id[name=/^[^ijk]$/]',
    message: 'Variable name too short (JS-C1002): rename it.',
  },
];

// Shared between the JS and TS blocks below so the two don't drift apart -
// only the identifier-resolution rules differ (no-unused-vars/no-undef have
// TypeScript-aware equivalents that understand type-only constructs).
const sharedRules = {
  'compat/compat': 'warn',
  'sonarjs/no-duplicate-string': 'warn',
  'sonarjs/cognitive-complexity': ['warn', 15],
  'sonarjs/no-identical-functions': 'error',
  'sonarjs/no-collapsible-if': 'warn',
  'sonarjs/no-redundant-boolean': 'warn',
  'sonarjs/no-useless-catch': 'warn',
  'sonarjs/prefer-immediate-return': 'warn',
  'max-params': ['warn', 5],
  'sonarjs/no-selector-parameter': 'warn',
  'sonarjs/no-duplicated-branches': 'warn',
  'sonarjs/no-all-duplicated-branches': 'warn',
  'sonarjs/no-identical-conditions': 'warn',
  'sonarjs/no-element-overwrite': 'warn',
  'sonarjs/no-redundant-assignments': 'warn',
  'sonarjs/max-lines-per-function': ['warn', { maximum: 80 }],
  'sonarjs/no-commented-code': 'warn',
  'sonarjs/prefer-single-boolean-return': 'warn',
  'no-var': 'error',
  'prefer-const': 'error',
  'max-len': ['warn', {
    code: 120,
    comments: 80,
    ignoreUrls: true,
    ignoreStrings: true,
    ignoreTemplateLiterals: true,
    ignoreRegExpLiterals: true,
  }],
  'eol-last': ['error', 'always'],
  'space-infix-ops': 'error',
  // Fields stay grouped (no forced blank line between two consecutive
  // fields); every method (including get/set pairs for the same
  // property) always gets a blank line before and after.
  'lines-between-class-members': [
    'error',
    {
      enforce: [
        { blankLine: 'always', prev: '*', next: 'method' },
        { blankLine: 'always', prev: 'method', next: '*' },
        { blankLine: 'never', prev: 'field', next: 'field' },
      ],
    },
  ],
  eqeqeq: ['error', 'smart'],
  // DeepSource checks that failed a push before: JS-0357, JS-0045, JS-0041,
  // JS-0246, JS-0098, JS-0114, JS-0116, in that order.
  'no-use-before-define': ['error', { functions: false, classes: false, variables: true }],
  'consistent-return': 'error',
  'accessor-pairs': ['error', { setWithoutGet: true, enforceForClassMembers: true }],
  'prefer-template': 'error',
  'no-void': 'error',
  'prefer-promise-reject-errors': 'error',
  'require-await': 'error',
  // DeepSource JS-W1042, caught before the push rather than after it: at any
  // argument position, where eslint-plugin-unicorn only sees the last one.
  'no-restricted-syntax': ['error', ...RESTRICTED_SYNTAX],
  // console.log is banned (the usual accidental-debug-leftover offender);
  // everything else here has a deliberate, structured use (Logger,
  // EPB_DIAG, the startup banner, warnings/errors) - see one inline
  // eslint-disable for the banner's single console.log call.
  'no-console': ['error', { allow: ['debug', 'info', 'warn', 'error', 'groupCollapsed', 'groupEnd'] }],
  'import-x/no-cycle': 'error',
  'class-methods-use-this': ['error', {
    exceptMethods: ['connectedCallback', 'disconnectedCallback', 'setConfig', '_validate', '_settle'],
    enforceForClassFields: true,
  }],
};

// Folder -> the folders above it, which it must not import. Bottom-up:
// utils < values < config < color < history < view < dom < core < elements.
const CARD_ABOVE = {
  config: ['color', 'history', 'view', 'dom', 'core', 'elements', 'diagnostics'],
  values: ['config', 'color', 'history', 'view', 'dom', 'core', 'elements', 'diagnostics'],
  color: ['history', 'view', 'dom', 'core', 'elements', 'diagnostics'],
  history: ['view', 'dom', 'core', 'elements', 'diagnostics'],
  view: ['dom', 'core', 'elements', 'diagnostics'],
  dom: ['core', 'elements', 'diagnostics'],
  core: ['elements', 'diagnostics'],
  diagnostics: ['elements'],
};
const LAYER_ZONES = [
  { target: ['./src/utils/!(types).*', './src/utils/styles'], from: ['./src/card', './src/editor'] },
  ...Object.entries(CARD_ABOVE).flatMap(([folder, above]) => [
    { target: `./src/card/${folder}`, from: above.map((name) => `./src/card/${name}`) },
  ]),
  { target: './src/card', from: './src/editor' },
];

export default [
  // Global ignore (a config object with only `ignores`, no `files`, applies
  // to every block in this array) - dist/ is esbuild's own build output
  // (including the now-unminified dev build), never hand-written source, and
  // was only ever excluded from linting by accident of the npm script's own
  // glob ("src/**/*.{js,ts}"); editors running ESLint on whatever file is
  // open don't respect that glob, so this keeps dist/ out of scope everywhere.
  { ignores: ['dist/**'] },

  // Configuration de base recommandée
  js.configs.recommended,

  // Configuration pour les fichiers JS/MJS/CJS
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: globals.browser,
    },
    plugins: {
      compat,
      sonarjs,
      'import-x': importX,
    },
    settings: {
      browsers: ['Chrome >= 98', 'Edge >= 98', 'Firefox >= 94', 'Safari >= 15.4', 'Opera >= 84'],
    },
    rules: {
      ...sharedRules,
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  },

  // Configuration pour les fichiers TypeScript (src/utils/*.ts) - même
  // règles que le bloc JS ci-dessus, sauf la résolution d'identifiants
  // (déléguée aux équivalents TS-aware, qui comprennent les constructions
  // type-only que les règles JS de base ne connaissent pas).
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: globals.browser,
    },
    plugins: {
      compat,
      sonarjs,
      'import-x': importX,
      '@typescript-eslint': tsPlugin,
    },
    settings: {
      browsers: ['Chrome >= 98', 'Edge >= 98', 'Firefox >= 94', 'Safari >= 15.4', 'Opera >= 84'],
    },
    rules: {
      ...sharedRules,
      // TypeScript itself (tsc, see npm run type-check) already catches
      // undefined-identifier errors, more reliably than no-undef (which
      // doesn't understand type-only constructs like interfaces/generics).
      'no-undef': 'off',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      // Under verbatimModuleSyntax, import { type X } still loads the module,
      // which moves the bundle's order: import type { X } leaves nothing.
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { fixStyle: 'inline-type-imports', disallowTypeAnnotations: false },
      ],
    },
  },

  // Layer rule (docs/development.md#object-architecture): a folder never
  // imports from one above it. utils/types.ts is exempt: it derives Config
  // from the schema.
  {
    files: ['src/**/*.ts'],
    plugins: { 'import-x': importX },
    settings: {
      'import-x/resolver-next': [
        createNodeResolver({ extensions: ['.ts', '.js'], extensionAlias: { '.js': ['.ts', '.js'] } }),
      ],
    },
    rules: {
      'import-x/no-restricted-paths': ['error', { zones: LAYER_ZONES }],
    },
  },

  // An async callback where nothing awaits it (a click, a listener) loses its
  // failure. These rules need the types, hence src/ only.
  {
    files: ['src/**/*.ts'],
    languageOptions: {
      parserOptions: { project: './tsconfig.json', tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      // An object would show as [object Object].
      '@typescript-eslint/no-base-to-string': 'error',
      // A method handed over loses its this; our static ones use the class name.
      '@typescript-eslint/unbound-method': ['error', { ignoreStatic: true }],
      // A union with no case for one of its values, unless a default takes it.
      '@typescript-eslint/switch-exhaustiveness-check': ['error', { considerDefaultExhaustiveForUnions: true }],
      // An unknown value pasted into a text shows null or [object Object].
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true, allowBoolean: true }],
      '@typescript-eslint/restrict-plus-operands': 'error',
      '@typescript-eslint/use-unknown-in-catch-callback-variable': 'error',
      '@typescript-eslint/only-throw-error': 'error',
      '@typescript-eslint/return-await': 'error',
      '@typescript-eslint/no-shadow': 'error',
      // A value of no known type (any) used without a look at it.
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      // Silences the compiler instead of answering it.
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/no-redundant-type-constituents': 'error',
      '@typescript-eslint/no-mixed-enums': 'error',
      '@typescript-eslint/no-dynamic-delete': 'error',
      '@typescript-eslint/no-for-in-array': 'error',
      '@typescript-eslint/no-implied-eval': 'error',
      '@typescript-eslint/require-array-sort-compare': 'error',
      '@typescript-eslint/no-unnecessary-type-assertion': 'error',
      '@typescript-eslint/no-unnecessary-boolean-literal-compare': 'error',
      '@typescript-eslint/prefer-optional-chain': 'error',
      '@typescript-eslint/prefer-readonly': 'error',
    },
  },

  // Two browser traps, each with one home: no other file may reach for them.
  {
    files: ['src/**/*.ts'],
    ignores: ['src/utils/styles/**', 'src/utils/browser-support.ts', 'src/card/color/mix-colors.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...RESTRICTED_SYNTAX,
        {
          selector: ':matches(Literal[value=/color-mix\\(/], TemplateElement[value.raw=/color-mix\\(/])',
          message: 'Use mixColors() (card/color/mix-colors.ts): an unguarded color-mix() blanks the bar before Chrome 111.',
        },
      ],
    },
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['src/card/dom/offset-in-host.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        ...['offsetLeft', 'offsetTop', 'offsetParent'].map((property) => ({
          property,
          message: 'Use offsetInHost() (card/dom/offset-in-host.ts): before Chrome 109 it is measured past the shadow host.',
        })),
      ],
    },
  },

  // Configuration spécifique pour les fichiers CommonJS
  {
    files: ['**/*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
    },
  },

  // Node build scripts (not browser runtime code).
  {
    files: ['scripts/**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: globals.node,
    },
  },
];
