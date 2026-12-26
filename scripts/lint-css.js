'use strict';

// Stylelint on the css`...` blocks of src/utils/styles/, with their ${...}
// resolved: a placeholder in a selector or a value hides what the rules look
// for. Each message keeps the line it has in the .ts file.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const esbuild = require('esbuild');
const { devBuildDefine } = require('./lib/esbuild-settings.js');

const ROOT = path.resolve(__dirname, '..');
const STYLES = 'src/utils/styles';
const CSS_TAG_RE = /(?<![\w$])css`/g;
const KEYFRAMES_RE = /@keyframes\s+([\w-]+)/g;

const lineAt = (source, index) => source.slice(0, index).split('\n').length;

// css`...` becomes recordCss("src/utils/styles/bar.ts", 12)`...`.
const recordBlocks = {
  name: 'record-css-blocks',
  setup(build) {
    build.onLoad({ filter: /[\\/]utils[\\/]styles[\\/][\w-]+\.ts$/ }, ({ path: file }) => {
      const source = fs.readFileSync(file, 'utf8');
      const name = JSON.stringify(path.relative(ROOT, file));
      const tag = (_, index) => `recordCss(${name}, ${lineAt(source, index)})\``;
      return { contents: source.replace(CSS_TAG_RE, tag), loader: 'ts' };
    });
  },
};

async function resolveBlocks() {
  const files = fs.readdirSync(path.join(ROOT, STYLES)).filter((file) => file.endsWith('.ts'));
  const { outputFiles } = await esbuild.build({
    stdin: { contents: files.map((file) => `import './${STYLES}/${file}';`).join('\n'), resolveDir: ROOT },
    absWorkingDir: ROOT,
    bundle: true,
    treeShaking: false,
    write: false,
    format: 'iife',
    define: devBuildDefine(false),
    plugins: [recordBlocks],
  });
  const blocks = [];
  const recordCss =
    (file, line) =>
    (strings, ...values) => {
      // On one line, so that the ones below keep their number.
      const code = String.raw({ raw: strings }, ...values.map((value) => String(value).replace(/\s*\n\s*/g, ' ')));
      blocks.push({ file, line, code });
      return code;
    };
  // parameters.ts looks for its own <script>: there is none here.
  vm.runInNewContext(outputFiles[0].text, { recordCss, URL, URLSearchParams, document: {}, console });
  return blocks;
}

async function main() {
  const { default: stylelint } = await import('stylelint');
  const blocks = await resolveBlocks();
  const tags = fs
    .readdirSync(path.join(ROOT, STYLES))
    .flatMap((file) => fs.readFileSync(path.join(ROOT, STYLES, file), 'utf8').match(CSS_TAG_RE) ?? []);
  if (blocks.length !== tags.length) throw new Error(`${tags.length} css blocks written, ${blocks.length} resolved`);

  const keyframes = blocks.flatMap(({ code }) => [...code.matchAll(KEYFRAMES_RE)].map(([, name]) => name));
  let problems = 0;
  for (const { file, line, code } of blocks) {
    // One sheet once shipped: another block's animations are known here too.
    const others = keyframes.filter((name) => !new RegExp(`@keyframes\\s+${name}\\b`).test(code));
    const known = others.map((name) => `@keyframes ${name}{to{top:0}}`).join('');
    const { results } = await stylelint.lint({
      code: `${code}\n${known}`,
      configFile: path.join(ROOT, 'stylelint.config.mjs'),
    });
    for (const warning of results[0].warnings) {
      problems++;
      console.error(`${file}:${line + warning.line - 1}  ${warning.text}`);
    }
  }
  if (problems > 0) throw new Error(`${problems} problem(s) in the stylesheets`);
  console.log(`✅ Stylelint: ${blocks.length} css blocks, no problem`);
}

main().catch((error) => {
  console.error(`❌ ${error.message}`);
  process.exit(1);
});
