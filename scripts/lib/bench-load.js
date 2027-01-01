'use strict';

// What a bundle costs before it runs: bytes on the wire, and the parse/compile
// work gzip never removes (#141 - the NSPanel case is about JS the device must
// process, not about download size). Node's V8 on this machine, not the target
// device: only the ratio between two bundles carries over.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const vm = require('vm');
const { spawnSync } = require('child_process');

const RUNS = 40;
const EAGER_FLAG = '--no-lazy';
const CHILD_MARKER = '--eager-child';

// The release each piece left the main bundle in: before it, the piece is
// inside the bundle and has no size of its own.
const SPLITS = { translations: '1.6.3-rc4', editor: '1.6.3-rc11' };

const versionKey = (version) => {
  const match = version?.match(/^(\d+)\.(\d+)\.(\d+)(?:-rc(\d+))?$/);
  if (!match) return null;
  const [, major, minor, patch, rc] = match;
  return [Number(major), Number(minor), Number(patch), rc === undefined ? Infinity : Number(rc)];
};

const atLeast = (version, since) => {
  const [a, b] = [versionKey(version), versionKey(since)];
  if (!a) return null;
  for (let i = 0; i < 4; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return true;
};

const sizes = (file) => {
  const body = fs.readFileSync(file);
  return { raw: body.length, gzip: zlib.gzipSync(body).length };
};

// The files a release ships beside its bundle, by the bundle's own stem
// (entity-progress-card, entity-progress-card_dev).
function siblings(file) {
  const dir = path.dirname(file);
  const stem = path.basename(file, '.js');
  const editor = path.join(dir, `${stem}-editor.js`);
  const translations = fs
    .readdirSync(dir)
    .filter((name) => name.startsWith(`${stem}-`) && name.endsWith('.json'))
    .map((name) => path.join(dir, name));
  return { editor: fs.existsSync(editor) ? editor : null, translations };
}

// Which pieces ship apart, by version; by what lies beside the bundle when
// the version is unknown. A piece expected and missing is an error: its size
// would read as zero.
function layoutOf(file, version) {
  const found = siblings(file);
  const split = (piece, present) => atLeast(version, SPLITS[piece]) ?? present;
  const layout = {
    editor: split('editor', found.editor !== null),
    translations: split('translations', found.translations.length > 0),
  };
  const missing = [];
  if (layout.editor && !found.editor) missing.push('editor file');
  if (layout.translations && found.translations.length === 0) missing.push('translation files');
  if (missing.length) {
    throw new Error(
      `${file}: ${version} ships its ${missing.join(' and ')} beside the bundle, not found there.` +
        ` Download every asset: gh release download ${version} -p 'entity-progress-card*'`,
    );
  }
  return { layout, found };
}

function compile(file, runs) {
  const base = fs.readFileSync(file, 'utf8');
  const times = [];
  let bytecode = 0;
  for (let i = 0; i < runs; i++) {
    // A unique trailing comment per run: V8 caches compilation keyed on the
    // source string, so recompiling the same text measures the cache, not V8.
    const src = `${base}\n//${'x'.repeat(i + 1)}`;
    const started = process.hrtime.bigint();
    const script = new vm.Script(src, { filename: `${path.basename(file)}#${i}` });
    times.push(Number(process.hrtime.bigint() - started) / 1e6);
    if (i === 0) bytecode = script.createCachedData().length;
  }
  times.sort((a, b) => a - b);
  const quartile = times.slice(0, Math.ceil(times.length / 4));
  return { min: times[0], q1Mean: quartile.reduce((sum, ms) => sum + ms, 0) / quartile.length, bytecode };
}

// --no-lazy is an isolate-wide V8 flag: a child process is the only way to get
// it without tainting the lazy figures.
function compileEager(files) {
  const result = spawnSync(process.execPath, [EAGER_FLAG, __filename, CHILD_MARKER, String(RUNS), ...files], {
    encoding: 'utf8',
  });
  if (result.status !== 0) throw new Error(`eager pass failed: ${result.stderr || result.status}`);
  return JSON.parse(result.stdout);
}

// What a release ships for a bundle: the same on every machine.
function measureSize(bundle) {
  const { layout, found } = layoutOf(bundle.file, bundle.version);
  const pieces = found.translations.map(sizes);
  return {
    main: sizes(bundle.file),
    editor: layout.editor ? sizes(found.editor) : null,
    translations: layout.translations
      ? {
          files: pieces.length,
          raw: pieces.reduce((sum, piece) => sum + piece.raw, 0),
          gzip: pieces.reduce((sum, piece) => sum + piece.gzip, 0),
        }
      : null,
  };
}

// Load figures of each bundle, in the order given.
function measureLoad(bundles) {
  const eager = compileEager(bundles.map((bundle) => bundle.file));
  return bundles.map((bundle, index) => ({
    ...measureSize(bundle),
    compileLazy: compile(bundle.file, RUNS),
    compileEager: eager[index],
  }));
}

if (require.main === module && process.argv[2] === CHILD_MARKER) {
  const runs = Number(process.argv[3]);
  process.stdout.write(JSON.stringify(process.argv.slice(4).map((file) => compile(file, runs))));
}

module.exports = { measureLoad, measureSize, SPLITS, versionKey };
