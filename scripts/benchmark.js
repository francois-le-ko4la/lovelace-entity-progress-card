'use strict';

// Measures what bundles cost, before and while they run, and keeps every run.
//
//   load     size of the bundle, its editor file and translation files (as the
//            release ships them), parse/compile time, bytecode;
//   runtime  `set hass` per Card, Template and Badge, a running timer's tick,
//            a 50-element view updated then mounted, heap per element and
//            what a mount/unmount leaves, render_template subscriptions sent
//            for options holding plain text, the card editor (a config edit,
//            a section opening, its DOM size). Happy-dom, one Node.js process
//            per bundle;
//   browser  the same in headless Chromium (Playwright, installed apart: see
//            the report's protocol), one page per bundle, plus the main
//            thread's time while animations run at rest (idle) and its
//            style, layout and script parts per layout, and a value change
//            with its whole glide (style), and running timers (timer): the
//            main thread, the whole browser, how their bar moves.
//
//   node scripts/benchmark.js [options] bundle...
//
// A bundle is a release tag (downloaded with gh: 1.6.4), a file
// (dist/entity-progress-card.js), or label=file (1.6.5-rc6=dist/...js) - a
// label shaped as a version names the version the run is recorded under.
//
// Options:
//   --rounds N        runtime runs per bundle, alternated (a, b, b, a...); the
//                     console then shows each figure's lowest and highest
//   --iterations N    hass updates per scenario and round (default 200)
//   --only list       comma-separated: load, runtime (every happy-dom group),
//                     browser, or groups (update, tick, dashboard, mount,
//                     mount-ha, memory, subscriptions, editor, idle, style,
//                     timer); groups listed with browser limit the Chromium
//                     run too, idle, style and timer are Chromium only. Default: everything. A run
//                     limited this way adds its scenarios to the history; the
//                     report takes each scenario from its latest run.
//   --reference V     the bundle every other is set against (default: 1.6.4 when listed, else first)
//   --note "text"     what the script cannot see (what else runs on the host)
//   --platform name   the machine the run is recorded under (default: its
//                     model, else its CPU); the report compares a version
//                     only with the reference measured on the same one
//   --metrics dir     appends the run to dir/<version>.json, one per version
//   --scenario text   idle, style and timer only: the scenarios whose name holds text
//                     (alert_when), to measure one effect across versions
//   --gpu             Chromium headed, on the hardware GPU: its scenarios are
//                     recorded apart (chromium-gpu ·); fails on a software one
//   --report file.md  writes the report from every run in --metrics
//   --update bundle   one new version into the history: 3 rounds, the last
//                     run's note, docs/metrics, docs/performance.md
//   --size            the sizes alone, in a second: kept beside the version's
//                     runs, which stay as measured, until the next --size or
//                     load run; docs/metrics and docs/performance.md by
//                     default. Compile times too: --only load
//
// Every published release once, then each new one alone:
//   node scripts/benchmark.js --rounds 3 --metrics docs/metrics \
//     --report docs/performance.md 1.6.4 1.6.0 1.6.1 1.6.2 1.6.3
//   node scripts/benchmark.js --update 1.6.5
// A version rebuilt since its runs, nothing changed in what it costs:
//   node scripts/benchmark.js --size 1.6.5=dist/entity-progress-card.js
// What the noise is worth: the reference twice, the second under another label
//   node scripts/benchmark.js --rounds 6 --only style 1.6.4 \
//     control=test-dist/releases/1.6.4/entity-progress-card.js 1.6.5-rc10=dist/entity-progress-card.js
// Regenerate the report alone: node scripts/benchmark.js --metrics docs/metrics
//   --report docs/performance.md
//
// Only ratios carry over, never the absolute figures, and only between runs of
// one machine: a new machine means measuring every version again.
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const esbuild = require('esbuild');
const { spawnSync, execFileSync } = require('child_process');

const { measureLoad, measureSize, SPLITS, versionKey } = require('./lib/bench-load.js');

const ROOT = path.resolve(__dirname, '..');
// Inside the project, not a temp dir: happy-dom stays external, and Node
// resolves it from the bundle's own location.
const OUT_DIR = path.join(ROOT, 'test-dist');
const RELEASES = path.join(OUT_DIR, 'releases');
const VERSION_SHAPE = /^\d+\.\d+\.\d+(?:-rc\d+)?$/;
// What every version is set against in the trend.
const REFERENCE = '1.6.4';
const UPDATE_DEFAULTS = { rounds: 3, metrics: 'docs/metrics', report: 'docs/performance.md' };
// What makes two runs' figures comparable.
const MACHINE_KEYS = ['device', 'cpu', 'memory', 'node', 'happyDom'];
const HAPPY_GROUPS = ['update', 'tick', 'dashboard', 'mount', 'mount-ha', 'memory', 'subscriptions', 'editor'];
// Ticks and subscriptions say nothing more in a browser.
const BROWSER_GROUPS = ['update', 'dashboard', 'mount', 'mount-ha', 'memory', 'editor'];
// Read from outside the page (the DevTools protocol): Chromium only.
const IDLE_GROUP = 'idle';
const IDLE_CARDS = 20;
const IDLE_SETTLE_MS = 1500;
const IDLE_WINDOW_MS = 5000;
const STYLE_GROUP = 'style';
const TIMER_GROUP = 'timer';
const TIMER_MOTION_MS = 3000;
const CDP_GROUPS = [IDLE_GROUP, STYLE_GROUP, TIMER_GROUP];
const STYLE_CARDS = 50;
const STYLE_MOUNTS = 6;
const STYLE_UPDATES = 40;
const STYLE_WARMUP = 10;
// The bar and the ring glide for 500 ms: a window that holds all of it.
const CHANGE_COUNT = 6;
const CHANGE_WINDOW_MS = 700;
// The page's own counters, in seconds since it opened.
const STYLE_COUNTERS = { style: 'RecalcStyleDuration', layout: 'LayoutDuration', script: 'ScriptDuration' };
const BROWSER_PREFIX = 'chromium · ';
const GPU_PREFIX = 'chromium-gpu · ';
// Headed: headless Chromium renders in software (SwiftShader).
const GPU_ARGS = ['--ignore-gpu-blocklist', '--enable-gpu-rasterization'];
const PLAYWRIGHT_DIR = process.env.EPB_PLAYWRIGHT_DIR ?? path.join(os.tmpdir(), 'epb-playwright');
const PLAYWRIGHT_INSTALL =
  `mkdir -p ${PLAYWRIGHT_DIR} && cd ${PLAYWRIGHT_DIR} && npm init -y && npm i playwright` +
  ' && npx playwright install --with-deps chromium';
// Precise memory and gc for the memory scenarios.
const CHROMIUM_ARGS = ['--js-flags=--expose-gc', '--enable-precise-memory-info'];
// Absolute in the trend: a ratio of figures near zero means nothing.
const ABSOLUTE_UNITS = new Set(['KB/cycle', 'ms/s', '%', 'px']);

// ---------- input ----------

function parseArgs(argv) {
  const options = {
    rounds: 1,
    iterations: 200,
    only: null,
    scenario: null,
    reference: null,
    note: null,
    platform: null,
    metrics: null,
    report: null,
    update: false,
    size: false,
    gpu: false,
    bundles: [],
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--rounds') options.rounds = Math.max(1, Number(argv[++i]));
    else if (arg === '--iterations') options.iterations = Math.max(10, Number(argv[++i]));
    else if (arg === '--only') options.only = argv[++i];
    else if (arg === '--gpu') options.gpu = true;
    else if (arg === '--size') options.size = true;
    else if (arg === '--scenario') options.scenario = argv[++i];
    else if (arg === '--reference') options.reference = argv[++i];
    else if (arg === '--note') options.note = argv[++i];
    else if (arg === '--platform') options.platform = argv[++i];
    else if (arg === '--metrics') options.metrics = argv[++i];
    else if (arg === '--report') options.report = argv[++i];
    else if (arg === '--update') {
      options.update = true;
      i++;
      const match = argv[i].match(/^([^=]+)=(.+)$/);
      options.bundles.push(match ? { label: match[1], file: match[2] } : { label: null, file: argv[i] });
    } else {
      const match = arg.match(/^([^=]+)=(.+)$/);
      options.bundles.push(match ? { label: match[1], file: match[2] } : { label: null, file: arg });
    }
  }
  return options;
}

// What --only asks for: load, the happy-dom groups, the Chromium ones.
function selection(only) {
  const allBrowser = [...BROWSER_GROUPS, ...CDP_GROUPS];
  if (!only) return { load: true, groups: HAPPY_GROUPS, browser: true, browserGroups: allBrowser };
  const items = only.split(',').map((item) => item.trim());
  const unknown = items.filter(
    (item) => !['load', 'runtime', 'browser', ...HAPPY_GROUPS, ...CDP_GROUPS].includes(item),
  );
  if (unknown.length) throw new Error(`--only: unknown ${unknown.join(', ')}`);
  const groups = items.includes('runtime') ? HAPPY_GROUPS : HAPPY_GROUPS.filter((g) => items.includes(g));
  const listed = allBrowser.filter((g) => items.includes(g));
  // browser alone: every Chromium group; with groups: those (and idle, style, timer).
  const browserGroups = items.includes('browser') && listed.length === 0 ? allBrowser : listed;
  const browser = browserGroups.length > 0 && (items.includes('browser') || CDP_GROUPS.some((g) => items.includes(g)));
  return { load: items.includes('load'), groups, browser, browserGroups };
}

// A bare release tag: its assets, all of them, fetched once.
function download(tag) {
  const dir = path.join(RELEASES, tag);
  const file = path.join(dir, 'entity-progress-card.js');
  if (!fs.existsSync(file)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`downloading release ${tag}…`);
    execFileSync('gh', ['release', 'download', tag, '-p', 'entity-progress-card*', '-D', dir, '--clobber'], {
      cwd: ROOT,
      stdio: 'inherit',
    });
  }
  return file;
}

function describe(bundle) {
  const isTag = !fs.existsSync(bundle.file) && VERSION_SHAPE.test(bundle.file);
  const file = isTag ? download(bundle.file) : bundle.file;
  if (!fs.existsSync(file)) throw new Error(`No such file: ${file}`);
  const text = fs.readFileSync(file, 'utf8');
  const embedded = text.match(/["'`](\d+\.\d+\.\d+(?:-rc\d+)?)["'`]/)?.[1] ?? 'unknown';
  const label = bundle.label ?? (isTag ? bundle.file : embedded);
  return {
    label,
    file,
    // The label wins: a build made before its VERSION bump still reads the
    // previous version.
    version: VERSION_SHAPE.test(label) ? label : embedded,
    build: text.includes('entity-progress-card-dev') ? 'dev' : 'prod',
    sha256: crypto.createHash('sha256').update(text).digest('hex').slice(0, 12),
  };
}

// ---------- measure ----------

const median = (values) => {
  const sorted = values.filter((v) => v !== undefined).sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : undefined;
};

// The stubs import the happy-dom setup, which has no business in a page.
const withoutDomSetup = {
  name: 'without-dom-setup',
  setup(build) {
    build.onResolve({ filter: /dom-setup\.js$/ }, () => ({ path: 'dom-setup', namespace: 'empty' }));
    build.onLoad({ filter: /.*/, namespace: 'empty' }, () => ({ contents: '' }));
  },
};

async function buildHarness() {
  const lib = path.join(__dirname, 'lib');
  const node = path.join(OUT_DIR, 'bench-runtime.mjs');
  const browser = path.join(OUT_DIR, 'bench-browser.js');
  const common = { bundle: true, logLevel: 'error' };
  esbuild.buildSync({
    ...common,
    entryPoints: [path.join(lib, 'bench-runtime.mjs')],
    platform: 'node',
    format: 'esm',
    outfile: node,
    packages: 'external',
  });
  await esbuild.build({
    ...common,
    entryPoints: [path.join(lib, 'bench-browser.mjs')],
    platform: 'browser',
    format: 'iife',
    outfile: browser,
    plugins: [withoutDomSetup],
  });
  return { node, browser };
}

function measureRuntime(harness, bundle, iterations, groups) {
  const out = path.join(OUT_DIR, 'bench-runtime.json');
  const result = spawnSync(process.execPath, ['--expose-gc', harness.node], {
    encoding: 'utf8',
    env: {
      ...process.env,
      EPB_BENCH_BUNDLE: path.resolve(bundle.file),
      EPB_BENCH_OUT: out,
      EPB_BENCH_ITERATIONS: String(iterations),
      EPB_BENCH_GROUPS: groups.join(','),
    },
  });
  if (result.status !== 0) throw new Error(`${bundle.file}: ${result.stderr || `exit ${result.status}`}`);
  return JSON.parse(fs.readFileSync(out, 'utf8'));
}

// Playwright stays out of package.json: about 150 MB nobody else needs.
function loadPlaywright() {
  try {
    return require(require.resolve('playwright', { paths: [PLAYWRIGHT_DIR] }));
  } catch {
    return null;
  }
}

// Main-thread time while the page is left alone: what an animation costs at
// rest, style recalculation and paint included.
async function measureIdle(page, scenarioFilter) {
  const results = {};
  const unsupported = {};
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const busy = async () =>
    (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value;
  const names = await page.evaluate(() => window.epbIdleScenarios());
  for (const name of names.filter((n) => n.includes(scenarioFilter ?? ''))) {
    const scenario = `idle · ${IDLE_CARDS} × ${name}, main thread`;
    const error = await page.evaluate((n) => window.epbIdleMount(n), name);
    await page.waitForTimeout(IDLE_SETTLE_MS);
    if (error || (await page.evaluate(() => window.epbIdleAnimations())) === 0) {
      unsupported[scenario] = error ?? 'no running animation in this release';
      continue;
    }
    const before = await busy();
    await page.waitForTimeout(IDLE_WINDOW_MS);
    const seconds = IDLE_WINDOW_MS / 1000;
    results[scenario] = { value: ((await busy()) - before) * (1000 / seconds), unit: 'ms/s' };
  }
  await page.evaluate(() => document.body.replaceChildren());
  await cdp.detach();
  return { results, unsupported };
}

// CPU time of all of Chromium's processes, in seconds: they draw what the main
// thread hands over.
const browserTime = async (browserCdp) => {
  const { processInfo } = await browserCdp.send('SystemInfo.getProcessInfo');
  return processInfo.reduce((total, { cpuTime }) => total + cpuTime, 0);
};

// Running timers: the card's own work, then all of Chromium's processes, which
// draw what the main thread no longer does, then how the bar moves.
async function measureTimer(page, scenarioFilter) {
  const results = {};
  const unsupported = {};
  const cdp = await page.context().newCDPSession(page);
  const browserCdp = await page.context().browser().newBrowserCDPSession();
  await cdp.send('Performance.enable');
  const spent = async () => {
    const { metrics } = await cdp.send('Performance.getMetrics');
    return {
      'main thread': metrics.find((m) => m.name === 'TaskDuration').value,
      'whole browser': await browserTime(browserCdp),
    };
  };
  const names = await page.evaluate(() => window.epbTimerScenarios());
  for (const name of names.filter((n) => n.includes(scenarioFilter ?? ''))) {
    const label = `timer · ${name}`;
    const error = await page.evaluate((n) => window.epbTimerMount(n), name);
    if (error) {
      unsupported[label] = error;
      continue;
    }
    await page.waitForTimeout(IDLE_SETTLE_MS);
    const before = await spent();
    await page.waitForTimeout(IDLE_WINDOW_MS);
    const after = await spent();
    for (const part of Object.keys(before)) {
      results[`${label}, ${part}`] = {
        value: ((after[part] - before[part]) * 1000) / (IDLE_WINDOW_MS / 1000),
        unit: 'ms/s',
      };
    }
    const motion = await page.evaluate((ms) => window.epbTimerMotion(ms), TIMER_MOTION_MS);
    if (motion) {
      results[`${label}, bar standing still`] = { value: motion.still, unit: '%' };
      results[`${label}, largest gap with the timer`] = { value: motion.gap, unit: 'px' };
    }
  }
  await page.evaluate(() => window.epbTimerClear());
  await cdp.detach();
  await browserCdp.detach();
  return { results, unsupported };
}

// Style, layout and script apart, as Chromium counts them: what a stylesheet
// change is worth, which the total time of the other scenarios cannot tell.
async function measureStyle(page, scenarioFilter) {
  const results = {};
  const unsupported = {};
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const counters = async () => {
    const { metrics } = await cdp.send('Performance.getMetrics');
    return Object.values(STYLE_COUNTERS).map((name) => metrics.find((m) => m.name === name).value);
  };
  const timed = async (act) => {
    const before = await counters();
    await act();
    return (await counters()).map((value, index) => (value - before[index]) * 1000);
  };
  const mainThread = async () => {
    const { metrics } = await cdp.send('Performance.getMetrics');
    return ['TaskDuration', STYLE_COUNTERS.style].map((name) => metrics.find((m) => m.name === name).value * 1000);
  };
  const browserCdp = await page.context().browser().newBrowserCDPSession();
  // A value change with its whole glide: one round to settle, not counted.
  const animation = async (label) => {
    const costs = [];
    const frames = [];
    let started = 0;
    for (let i = 0; i <= CHANGE_COUNT; i++) {
      if (i === 1) started = await browserTime(browserCdp);
      const before = await mainThread();
      await page.evaluate((n) => window.epbStyleChange(n), i);
      await page.waitForTimeout(CHANGE_WINDOW_MS);
      const after = await mainThread();
      if (i > 0) costs.push(after.map((value, index) => value - before[index]));
    }
    // Over all the changes: a process's clock is too coarse for one.
    const drawn = ((await browserTime(browserCdp)) - started) * 1000;
    results[`${label}, animation, whole browser`] = { value: drawn / CHANGE_COUNT, unit: 'ms/change' };
    for (let i = 1; i <= CHANGE_COUNT; i++) {
      frames.push(await page.evaluate(([n, ms]) => window.epbStyleFrames(n, ms), [i + CHANGE_COUNT, CHANGE_WINDOW_MS]));
    }
    results[`${label}, animation, main thread`] = { value: median(costs.map((c) => c[0])), unit: 'ms/change' };
    results[`${label}, animation, style`] = { value: median(costs.map((c) => c[1])), unit: 'ms/change' };
    results[`${label}, animation, frame rate`] = {
      value: median(frames) * (1000 / CHANGE_WINDOW_MS),
      unit: 'fps',
    };
  };
  const mount = (name) => page.evaluate(([n, count]) => window.epbStyleMount(n, count), [name, STYLE_CARDS]);
  const update = (count) => page.evaluate((n) => window.epbStyleUpdate(n), count);
  const names = await page.evaluate(() => window.epbStyleScenarios());
  for (const name of names.filter((n) => n.includes(scenarioFilter ?? ''))) {
    const label = `style · ${STYLE_CARDS} × ${name}`;
    const error = await mount(name);
    if (error) {
      unsupported[label] = error;
      continue;
    }
    const mounts = [];
    for (let i = 0; i < STYLE_MOUNTS; i++) {
      await page.evaluate(() => window.epbStyleClear());
      mounts.push(await timed(() => mount(name)));
    }
    await update(STYLE_WARMUP);
    const updates = await timed(() => update(STYLE_UPDATES));
    Object.keys(STYLE_COUNTERS).forEach((part, index) => {
      results[`${label}, mount, ${part}`] = { value: median(mounts.map((m) => m[index])), unit: 'ms/view' };
      results[`${label}, update, ${part}`] = { value: updates[index] / STYLE_UPDATES, unit: 'ms/update' };
    });
    await animation(label);
  }
  await page.evaluate(() => window.epbStyleClear());
  await cdp.detach();
  return { results, unsupported };
}

// What WebGL renders with: a software renderer means no GPU was used.
async function gpuRenderer(browser) {
  const page = await browser.newPage();
  try {
    const name = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl');
      const info = gl?.getExtension('WEBGL_debug_renderer_info');
      return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : null;
    });
    if (!name || /swiftshader|llvmpipe|software/i.test(name)) {
      throw new Error(`--gpu: no hardware GPU (${name ?? 'no WebGL'})`);
    }
    return name;
  } finally {
    await page.close();
  }
}

// A blank page per bundle: its own custom element registry.
async function measureBrowser(browser, harness, bundle, { iterations, groups, prefix, scenario }) {
  const page = await browser.newPage();
  try {
    await page.setContent('<!doctype html><html><body></body></html>');
    // Kept before the bundle: a plain script, its top-level names are the page's.
    await page.evaluate(() => Object.assign(window, { epbGc: window.gc }));
    await page.addScriptTag({ path: path.resolve(bundle.file) });
    const editorFile = path.resolve(bundle.file).replace(/\.js$/, '-editor.js');
    if (groups.includes('editor') && fs.existsSync(editorFile)) {
      // A module, as the card imports it: inline, it runs after the call returns.
      await page.addScriptTag({ path: editorFile, type: 'module' });
      await page.waitForFunction(() => customElements.get('entity-progress-card-editor'));
    }
    await page.addScriptTag({ path: harness.browser });
    const pageGroups = groups.filter((group) => !CDP_GROUPS.includes(group));
    const output = pageGroups.length
      ? await page.evaluate((options) => window.epbBench(options), { iterations, groups: pageGroups })
      : { harness: await page.evaluate(() => window.epbHarnessVersion), results: {}, unsupported: {} };
    const idle = groups.includes(IDLE_GROUP) ? await measureIdle(page, scenario) : { results: {}, unsupported: {} };
    const style = groups.includes(STYLE_GROUP) ? await measureStyle(page, scenario) : { results: {}, unsupported: {} };
    const timer = groups.includes(TIMER_GROUP) ? await measureTimer(page, scenario) : { results: {}, unsupported: {} };
    const withPrefix = (object) =>
      Object.fromEntries(Object.entries(object).map(([key, value]) => [`${prefix}${key}`, value]));
    return {
      ...output,
      results: withPrefix({ ...output.results, ...idle.results, ...style.results, ...timer.results }),
      unsupported: withPrefix({
        ...output.unsupported,
        ...idle.unsupported,
        ...style.unsupported,
        ...timer.unsupported,
      }),
    };
  } finally {
    await page.close();
  }
}

const read = (file) => {
  try {
    return fs.readFileSync(file, 'utf8').trim();
  } catch {
    return null;
  }
};

const git = (...args) => {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
};

// The machine the figures come from: they only hold for a comparable one.
function environment(note, chromium, gpu) {
  const cgroup = read('/proc/1/cgroup') ?? '';
  const osRelease = read('/etc/os-release')?.match(/^PRETTY_NAME="?([^"\n]+)"?/m)?.[1];
  const cpus = os.cpus();
  return {
    // The board model where the kernel exposes it; /proc/cpuinfo still has it
    // inside a container.
    device:
      read('/proc/device-tree/model')?.replace(/\0/g, '') ??
      read('/proc/cpuinfo')?.match(/^Model\s*:\s*(.+)$/m)?.[1] ??
      null,
    cpu: `${cpus[0]?.model ?? 'unknown'} × ${cpus.length}`,
    memory: `${(os.totalmem() / 1024 ** 3).toFixed(1)} GB`,
    system: `${osRelease ?? os.type()} · kernel ${os.release()} · ${os.arch()}`,
    container: fs.existsSync('/.dockerenv') || /docker|containerd|kubepods|lxc/.test(cgroup),
    loadAverage: os.loadavg().map((load) => Number(load.toFixed(2))),
    node: process.version,
    happyDom: JSON.parse(read(path.join(ROOT, 'node_modules/happy-dom/package.json')) ?? '{}').version ?? null,
    chromium,
    gpu,
    commit: git('rev-parse', '--short', 'HEAD'),
    localChanges: Boolean(git('status', '--porcelain')),
    note,
  };
}

// The command as someone else would type it, and published with the run: no
// path of this machine (a downloaded release is its tag, any other file its
// name), forward slashes, values with spaces quoted.
const commandLine = (argv) =>
  [
    'node scripts/benchmark.js',
    ...argv.map((arg) => {
      if (/\s/.test(arg)) return JSON.stringify(arg);
      const [label, file] = arg.includes('=') ? arg.split('=') : [null, arg];
      if (!fs.existsSync(file)) return arg;
      const resolved = path.resolve(file);
      if (label && path.relative(RELEASES, resolved) === path.join(label, 'entity-progress-card.js')) return label;
      const relative = path.relative(ROOT, resolved);
      const shown = relative.startsWith('..') ? path.basename(file) : relative.split(path.sep).join('/');
      return label ? `${label}=${shown}` : shown;
    }),
  ].join(' ');

const platformOf = (entry) => entry.platform;
// The board without its revision (Raspberry Pi 4), else the CPU model.
function defaultPlatform(env) {
  return env.device?.replace(/ Model .*$/, '') ?? env.cpu.replace(/ × \d+$/, '');
}

// Alternated, and in reverse every other round (a, b, b, a), so a slower minute
// of the machine or a warmer CPU lands on every bundle alike.
async function measureRounds(options, wanted, bundles, browser) {
  if (!wanted.groups.length && !browser) return;
  const harness = await buildHarness();
  for (const bundle of bundles) bundle.rounds = [];
  for (let round = 0; round < options.rounds; round++) {
    for (const bundle of round % 2 ? [...bundles].reverse() : bundles) {
      console.log(`runtime: round ${round + 1}/${options.rounds} · ${bundle.label}…`);
      const parts = [];
      if (wanted.groups.length) parts.push(measureRuntime(harness, bundle, options.iterations, wanted.groups));
      if (browser) {
        const prefix = options.gpu ? GPU_PREFIX : BROWSER_PREFIX;
        const { iterations, scenario } = options;
        parts.push(
          await measureBrowser(browser, harness, bundle, {
            iterations,
            groups: wanted.browserGroups,
            prefix,
            scenario,
          }),
        );
      }
      bundle.rounds.push({
        ...parts[0],
        results: Object.assign({}, ...parts.map((part) => part.results)),
        unsupported: Object.assign({}, ...parts.map((part) => part.unsupported)),
      });
    }
  }
}

async function run(options, argv) {
  const wanted = selection(options.only);
  const bundles = options.bundles.map(describe);
  // The report keeps only runs on the newest run's reference: default to it.
  const hasReference = bundles.some((bundle) => bundle.label === REFERENCE);
  const reference = options.reference ?? (options.update || hasReference ? REFERENCE : bundles[0].label);
  if (!options.update && !bundles.some((bundle) => bundle.label === reference)) {
    throw new Error(`no bundle labelled ${reference}`);
  }
  const id = new Date().toISOString();

  if (wanted.load) {
    console.log('load: size, compile…');
    measureLoad(bundles).forEach((load, index) => {
      bundles[index].load = load;
    });
  }
  let browser = null;
  let gpu = null;
  if (wanted.browser) {
    const playwright = loadPlaywright();
    if (playwright) {
      browser = await playwright.chromium.launch({
        headless: !options.gpu,
        args: [...CHROMIUM_ARGS, ...(options.gpu ? GPU_ARGS : [])],
      });
      if (options.gpu) gpu = await gpuRenderer(browser);
    } else console.warn(`browser: Playwright not found in ${PLAYWRIGHT_DIR}, skipped. Install: ${PLAYWRIGHT_INSTALL}`);
  }
  const chromium = browser ? browser.version() : null;
  try {
    await measureRounds(options, wanted, bundles, browser);
  } finally {
    // A browser left open keeps the process alive.
    if (browser) await browser.close().catch(() => {});
  }
  const env = environment(options.note, chromium, gpu);
  const platform = options.platform ?? defaultPlatform(env);
  const measured = [...(wanted.load ? ['load'] : []), ...wanted.groups, ...(browser ? ['browser'] : [])];
  const command = commandLine(argv);
  return bundles.map((bundle, order) => ({
    run: id,
    order,
    reference,
    command,
    platform,
    environment: env,
    bundle: { label: bundle.label, build: bundle.build, sha256: bundle.sha256 },
    measured,
    load: bundle.load ?? null,
    runtime: bundle.rounds
      ? {
          harness: bundle.rounds[0].harness,
          cards: bundle.rounds[0].cards,
          registry: bundle.rounds[0].registry,
          iterations: bundle.rounds[0].iterations,
          unsupported: bundle.rounds[0].unsupported,
          rounds: bundle.rounds.map((round) => round.results),
        }
      : null,
    version: bundle.version,
  }));
}

// ---------- store ----------

function record(dir, entries) {
  fs.mkdirSync(dir, { recursive: true });
  for (const { version, ...entry } of entries) {
    const file = path.join(dir, `${version}.json`);
    const history = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { version, runs: [] };
    // The latest weighing, whichever machine made it.
    const { main, editor, translations } = entry.load ?? {};
    const sizes = main ? { sha256: entry.bundle.sha256, main, editor, translations } : history.sizes;
    const runs = [...history.runs, entry];
    fs.writeFileSync(file, `${JSON.stringify({ version, sizes, runs }, null, 2)}\n`);
  }
}

// The files weighed again. The runs keep the figures of the one they measured:
// the sizes sit beside them, for every machine at once.
function recordSizes(dir, bundles) {
  for (const bundle of bundles) {
    const file = path.join(dir, `${bundle.version}.json`);
    if (!fs.existsSync(file)) throw new Error(`--size: no run of ${bundle.version} in ${dir}, measure it first`);
    const { version, runs } = JSON.parse(fs.readFileSync(file, 'utf8'));
    const sizes = { sha256: bundle.sha256, ...measureSize(bundle) };
    fs.writeFileSync(file, `${JSON.stringify({ version, sizes, runs }, null, 2)}\n`);
    console.log(`${version}: main ${kb(sizes.main.raw)}, gzip ${kb(sizes.main.gzip)}, editor ${kb(sizes.editor?.raw)}`);
  }
}

function loadHistory(dir) {
  if (!dir || !fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .flatMap((name) => {
      const { version, sizes, runs } = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
      return runs.map((entry) => ({ ...entry, version, ...(entry.load && { load: { ...entry.load, ...sizes } }) }));
    });
}

// ---------- figures ----------

// Per scenario, the median of the rounds.
const runtimeOf = (entry) => {
  const figures = {};
  for (const round of entry.runtime?.rounds ?? []) {
    for (const [scenario, cell] of Object.entries(round))
      (figures[scenario] ??= { unit: cell.unit, all: [] }).all.push(cell);
  }
  return Object.fromEntries(
    Object.entries(figures).map(([scenario, { unit, all }]) => [
      scenario,
      {
        unit,
        value: median(all.map((c) => c.value)),
        p90: median(all.map((c) => c.p90)),
        min: Math.min(...all.map((c) => c.value)),
        max: Math.max(...all.map((c) => c.value)),
      },
    ]),
  );
};

const byVersion = (a, b) => {
  const [x, y] = [versionKey(a.version) ?? [0], versionKey(b.version) ?? [0]];
  for (let i = 0; i < 4; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};

const kb = (bytes) => (bytes === null || bytes === undefined ? 'n/a' : `${(bytes / 1024).toFixed(1)} KB`);
const pct = (value, ref) =>
  value === undefined || ref === undefined || ref === 0 ? 'n/a' : `${Math.round((value / ref) * 100)}`;
const delta = (value, ref) =>
  value === undefined || ref === undefined || ref === 0 ? 'n/a' : `${(((value - ref) / ref) * 100).toFixed(0)}%`;

function format(cell) {
  if (cell?.value === undefined) return 'n/a';
  if (cell.unit === 'count') return String(cell.value);
  const digits = cell.unit.startsWith('ms') ? 2 : 1;
  return `${cell.value.toFixed(digits)} ${cell.unit.split('/')[0]}`;
}

// ---------- console ----------

// Two ranges that overlap are no proven gap.
function withRange(cell, rounds) {
  if (cell?.value === undefined || rounds < 2) return format(cell);
  const [low, high] = [cell.min, cell.max].map((value) => format({ ...cell, value }).split(' ')[0]);
  return `${format(cell)} [${low}-${high}]`;
}

function printRun(entries) {
  const labels = entries.map((e) => e.bundle.label);
  const rows = [];
  if (entries[0].load) {
    const load = (pick) => entries.map((e) => pick(e.load));
    rows.push(
      ['main bundle', load((l) => kb(l.main.raw))],
      ['main bundle, gzip', load((l) => kb(l.main.gzip))],
      ['editor file', load((l) => (l.editor ? kb(l.editor.raw) : 'in bundle'))],
      ['translation files', load((l) => (l.translations ? kb(l.translations.raw) : 'in bundle'))],
      ['compile lazy (Q1)', load((l) => `${l.compileLazy.q1Mean.toFixed(1)} ms`)],
      ['compile eager (Q1)', load((l) => `${l.compileEager.q1Mean.toFixed(1)} ms`)],
      ['bytecode eager', load((l) => kb(l.compileEager.bytecode))],
    );
  }
  if (entries[0].runtime) {
    const figures = entries.map(runtimeOf);
    for (const scenario of [...new Set(figures.flatMap(Object.keys))]) {
      rows.push([scenario, figures.map((f) => withRange(f[scenario], entries[0].runtime.rounds.length))]);
    }
  }
  const width = Math.max(14, ...[labels, ...rows.map(([, cells]) => cells)].flat().map((cell) => cell.length + 2));
  const labelWidth = Math.max(...rows.map(([label]) => label.length)) + 2;
  console.log(`\n  ${''.padEnd(labelWidth)}${labels.map((l) => l.padStart(width)).join('')}`);
  for (const [label, cells] of rows) {
    console.log(`  ${label.padEnd(labelWidth)}${cells.map((c) => c.padStart(width)).join('')}`);
  }
  console.log('');
}

// ---------- report ----------

function writeReport(file, history, metricsDir) {
  if (history.length === 0) throw new Error(`no run recorded in ${metricsDir}`);
  const byRun = (a, b) => a.run.localeCompare(b.run);
  // The newest version's latest run, not the latest run: an --update of an
  // older version must not take its place.
  const newestEntry = [...history].sort((a, b) => byVersion(a, b) || byRun(a, b)).at(-1);
  const { reference } = newestEntry;
  const harness = [...history].sort(byRun).findLast((e) => e.runtime)?.runtime.harness;
  const eligible = history.filter((e) => e.reference === reference).sort(byRun);
  const versions = [...new Set(eligible.map((e) => e.version))].sort((a, b) =>
    byVersion({ version: a }, { version: b }),
  );
  const newest = versions.at(-1);
  const platforms = [...new Set(eligible.map(platformOf))];
  // platform omitted: every machine.
  const entriesOf = (version, platform) =>
    eligible.filter((e) => e.version === version && (!platform || platformOf(e) === platform));

  const memo = new Map();
  const figuresOf = (entry) => {
    if (!memo.has(entry)) memo.set(entry, runtimeOf(entry));
    return memo.get(entry);
  };
  // Each scenario from the latest run that measured it: a run limited with
  // --only adds scenarios without measuring the others again.
  const sourceOf = (version, { platform, scenario }) =>
    entriesOf(version, platform)
      .filter((e) => e.runtime?.harness === harness && figuresOf(e)[scenario])
      .at(-1) ?? null;
  const cellOf = (version, row) => {
    const entry = sourceOf(version, row);
    return entry ? { ...figuresOf(entry)[row.scenario], entry } : null;
  };
  // The reference measured in the same run, else in its latest run on the
  // same platform that has the scenario.
  const refCellOf = (cell, row) => {
    if (!cell) return null;
    const same = history.find((e) => e.run === cell.entry.run && e.version === reference && figuresOf(e)[row.scenario]);
    const entry = same ?? sourceOf(reference, row);
    return entry ? figuresOf(entry)[row.scenario] : null;
  };
  const loadOf = (version, platform) =>
    entriesOf(version, platform)
      .filter((e) => e.load)
      .at(-1)?.load ?? null;
  const rows = platforms.flatMap((platform) =>
    [
      ...new Set(
        eligible.filter((e) => e.runtime && platformOf(e) === platform).flatMap((e) => Object.keys(figuresOf(e))),
      ),
    ].map((scenario) => ({ platform, scenario })),
  );
  // Each machine as its latest run saw it.
  const machines = platforms.map((platform) => {
    const own = eligible.filter((e) => platformOf(e) === platform);
    const env = own.at(-1).environment;
    return {
      platform,
      env,
      chromium: own.findLast((e) => e.environment.chromium)?.environment.chromium,
      gpu: own.findLast((e) => e.environment.gpu)?.environment.gpu,
      note: env.note ?? own.findLast((e) => e.environment.note)?.environment.note,
    };
  });
  const runs = [...new Map(eligible.map((e) => [e.run, e])).values()];
  // Written by hand, kept from the report being replaced.
  const previous = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const [open, close] = ['<!-- conclusions -->', '<!-- /conclusions -->'];
  const start = previous.indexOf(open);
  const end = previous.indexOf(close, start);
  const conclusions = start >= 0 && end > start ? [previous.slice(start, end + close.length), ''] : [];
  const metricsLink = path.relative(path.dirname(path.resolve(file)), path.resolve(metricsDir));

  const lines = [
    '# Entity Progress Card - performance',
    '',
    `Generated by \`scripts/benchmark.js\` from the runs recorded in`,
    `[\`${metricsLink}/\`](${metricsLink}/):`,
    'one file per version, with every round of every scenario. The runs of the',
    'release candidates are in the git history.',
    '',
    '> [!NOTE]',
    '>',
    '> This page gives information to those who want it, measures the impact of',
    '> some features, and checks that the project stays usable in as many',
    '> contexts as possible.',
    '>',
    '> Results are provided as is, with no guarantee of the same results in your',
    '> environment: hardware, browser, load and configuration change the',
    '> figures. This is a synthetic benchmark (happy-dom or headless Chromium, a',
    '> simulated Home Assistant): it measures specific code paths, not your',
    '> dashboard. Only the ratio between versions is meaningful, and a gap within',
    '> about ±10 % is noise on the Raspberry Pi, ±25 % on the PC, more for',
    "> figures of a few microseconds. It compares this card's versions with each other,",
    '> not with other cards or projects. Measured by the maintainers of the',
    '> project.',
    '>',
    '> The raw metrics are published for transparency, but they must be read',
    '> with care. The exact commands are below: run them yourself.',
    '',
    ...conclusions,
    '## Trend',
    '',
    '### Load',
    '',
    "Each version's latest run. Sizes do not depend on the machine; compile",
    'times (mean of the fastest quarter of 40 compilations) do.',
    '',
    '| Platform | Version | Main bundle | gzip | Editor file | Translation files | Compile lazy | Compile eager |',
    '| :-- | :-- | --: | --: | --: | --: | --: | --: |',
    ...platforms.flatMap((platform) =>
      versions
        .filter((version) => loadOf(version, platform))
        .map((version) => {
          const l = loadOf(version, platform);
          return (
            `| ${platform} | ${version} | ${kb(l.main.raw)} | ${kb(l.main.gzip)} |` +
            ` ${l.editor ? kb(l.editor.raw) : 'in bundle'} |` +
            ` ${l.translations ? `${kb(l.translations.raw)} (${l.translations.files})` : 'in bundle'} |` +
            ` ${l.compileLazy.q1Mean.toFixed(1)} ms | ${l.compileEager.q1Mean.toFixed(1)} ms |`
          );
        }),
    ),
    '',
    `Editor file: out of the main bundle since ${SPLITS.editor}, loaded the`,
    `first time an editor opens. Translation files: since ${SPLITS.translations};`,
    'English stays in the main bundle, each other language is one file (count',
    'in brackets) fetched when needed.',
    '',
    '### Runtime',
    '',
    `The table below takes the reference release (${reference}) measured on the`,
    'same platform as base 100 and shows the ratio of each version to it.',
    'Memory retained per cycle is absolute: a ratio of figures near zero means',
    'nothing.',
    '',
    `| Platform | Scenario | ${versions.join(' | ')} |`,
    `| :-- | :-- | ${versions.map(() => '--:').join(' | ')} |`,
    ...rows.map((row) => {
      const cells = versions.map((version) => {
        const cell = cellOf(version, row);
        if (cell && ABSOLUTE_UNITS.has(cell.unit)) return format(cell);
        return pct(cell?.value, refCellOf(cell, row)?.value);
      });
      return `| ${row.platform} | ${row.scenario} | ${cells.join(' | ')} |`;
    }),
    '',
    '## Absolute figures',
    '',
    'Median of the rounds of the latest run that measured each scenario; the',
    'bundles of one run are measured alternately, round after round.',
    '',
    '| Version | Build | SHA-256 (12) | Runs |',
    '| :-- | :-- | :-- | :-- |',
    // One row per build measured: a version measured again on another build
    // keeps the older one and its runs.
    ...versions.flatMap((version) =>
      [...new Set(entriesOf(version).map((e) => e.bundle.sha256))].map((sha) => {
        const runs = entriesOf(version).filter((e) => e.bundle.sha256 === sha);
        const dates = runs.map((e) => `${e.run.slice(0, 16).replace('T', ' ')} (${platformOf(e)})`);
        return `| ${version} | ${runs[0].bundle.build} | \`${sha}\` | ${dates.join(', ')} |`;
      }),
    ),
    '',
  ];
  if (rows.length) {
    lines.push(
      `| Platform | Scenario | ${versions.join(' | ')} | Δ |`,
      `| :-- | :-- | ${versions.map(() => '--:').join(' | ')} | --: |`,
      ...rows.map((row) => {
        const newestCell = cellOf(newest, row);
        return (
          `| ${row.platform} | ${row.scenario} | ${versions.map((version) => format(cellOf(version, row))).join(' | ')} |` +
          ` ${delta(newestCell?.value, refCellOf(newestCell, row)?.value)} |`
        );
      }),
      '',
      `Δ: ${newest} against ${reference} on the same platform, measured in the`,
      'same run where there is one, else in its latest run.',
      '',
      'Units: µs per element (synchronous part of one `set hass` or tick), ms',
      'per update or per mount of the whole view (its frame included), KB of',
      'heap, a number of subscriptions, ms of main thread (or of every browser',
      'process) per second or per value change, frames per second (fps), a',
      'share of the time (%) or pixels.',
      '',
    );
    const gaps = platforms.flatMap((platform) =>
      versions.flatMap((version) => {
        const own = entriesOf(version, platform);
        return [...new Set(own.flatMap((e) => Object.keys(e.runtime?.unsupported ?? {})))]
          .filter((scenario) => !cellOf(version, { platform, scenario }))
          .map((scenario) => {
            const why = own.findLast((e) => e.runtime?.unsupported?.[scenario]).runtime.unsupported[scenario];
            return `| ${platform} | ${version} | ${scenario} | ${why} |`;
          });
      }),
    );
    // A table: markdownlint's line length spares tables, not list items.
    if (gaps.length)
      lines.push(
        'Reported n/a:',
        '',
        '| Platform | Version | Scenario | Why |',
        '| :-- | :-- | :-- | :-- |',
        ...gaps,
        '',
      );
  }
  lines.push(
    '## Environment',
    '',
    `| Platform | ${platforms.join(' | ')} |`,
    `| :-- | ${platforms.map(() => ':--').join(' | ')} |`,
    ...[
      ['Device', (m) => m.env.device ?? 'n/a'],
      ['CPU', (m) => m.env.cpu],
      ['Memory', (m) => m.env.memory],
      ['System', (m) => m.env.system],
      ['In a container', (m) => (m.env.container ? 'yes' : 'no')],
      ['Node.js', (m) => m.env.node],
      ['happy-dom', (m) => m.env.happyDom ?? 'n/a'],
      ['Chromium', (m) => m.chromium ?? 'n/a'],
      ['GPU (Chromium headed, `--gpu`)', (m) => m.gpu ?? 'n/a'],
      ['Setup', (m) => m.note ?? 'n/a'],
    ].map(([label, pick]) => `| ${label} | ${machines.map(pick).join(' | ')} |`),
    '',
    '## Protocol',
    '',
    '1. Clone the repository and install its dependencies: `npm ci`. Releases',
    '   are fetched with the GitHub CLI (`gh`); without it, download every',
    '   `entity-progress-card*` asset of the release into one folder and pass',
    '   `<version>=<folder>/entity-progress-card.js`.',
    '2. For the Chromium scenarios, install Playwright apart from the project',
    '   (`EPB_PLAYWRIGHT_DIR` points elsewhere):',
    '',
    '   ```sh',
    `   ${PLAYWRIGHT_INSTALL.replace(PLAYWRIGHT_DIR, '/tmp/epb-playwright').replace(PLAYWRIGHT_DIR, '/tmp/epb-playwright')}`,
    '   ```',
    '',
    '3. For a version not released yet, build it: `npm run build:prod` writes',
    '   `dist/entity-progress-card.js` and the files shipped beside it.',
    '4. Close what else runs on the machine, then run the commands of the runs',
    '   above, oldest first:',
    '',
    '   ```sh',
    ...runs.map((e) => `   ${e.command}`),
    '   ```',
    '',
    'Load, per bundle: sizes as the release ships them, then 40 compilations in',
    "Node.js's V8, lazy (as a browser first parses) and eager (every function).",
    '',
    'Runtime, for each bundle in its own Node.js process (happy-dom, a DOM',
    'implementation for Node.js) and its own Chromium page (`chromium ·`):',
    '',
    '- a simulated Home Assistant with a 3000-entity registry, no network;',
    '- 20 elements per scenario (Card, Template, Badge), each fed `hass` updates',
    '  after 20 warm-up ones; the median and the 90th percentile are kept;',
    '- `unrelated entity changed`: another entity of the registry changes;',
    "  `own entity changed`: every element's own entity changes;",
    '- `tick`: the one-second refresh of a running timer or a relative time;',
    '- `dashboard`: 50 elements of every type on one view, timed with the frame',
    '  they paint;',
    '- `mount`: the same view created, configured, fed and painted (30 times);',
    '  `Home Assistant order`: fed before being inserted, as Home Assistant does;',
    '- `memory`: heap per element of that view after garbage collection, and',
    '  heap left per mount/unmount of it over 20 cycles (after 5 warm-up ones);',
    '- `render_template subscriptions`: what three elements whose options hold',
    '  plain text (and one real template) ask Home Assistant for;',
    "- `editor`: the card's editor with most sections showing fields, no Home",
    '  Assistant components: a section opened through the events Home Assistant',
    '  fires, a config edit with every section open (frame included, 40 times),',
    '  and the elements it holds then;',
    `- \`idle\` (Chromium): ${IDLE_CARDS} elements whose animation runs, left alone`,
    `  for ${IDLE_WINDOW_MS / 1000} s; main-thread time per second (style, layout, paint, script),`,
    '  absolute. n/a: the release has no such animation;',
    `- \`style\` (Chromium): ${STYLE_CARDS} elements of one layout, mounted (${STYLE_MOUNTS} times) and`,
    `  updated (${STYLE_UPDATES} times); style recalculation, layout and script time apart, as`,
    '  Chromium counts them; `animation`: one value change with its whole glide',
    `  (${CHANGE_WINDOW_MS} ms, the median of ${CHANGE_COUNT}), main-thread and style time, the CPU`,
    "  time of all of Chromium's processes (the mean), then the frame rate, where",
    '  higher is better. What the GPU itself spends is not counted. `ring',
    '  radius`: a release before 1.6.5 draws flat ends.',
    '  n/a: the release has no such layout;',
    '- `timer` (Chromium): running timers on a 400 px page, left alone for',
    `  ${IDLE_WINDOW_MS / 1000} s; main-thread time per second, then the CPU time of all of Chromium's`,
    `  processes, which draw the bar; then over ${TIMER_MOTION_MS / 1000} s, frame by frame, the time the`,
    '  first bar stands still and its largest gap with the timer. `20 × 10 min`',
    '  keeps the usual transition in every release; no motion is read on a ring',
    '  nor on `rainbow_full`. n/a: the release has no such layout;',
    '- `chromium-gpu ·` (`--gpu`): the Chromium scenarios in a headed window on',
    '  the hardware GPU, whose name the environment gives; keep the window in',
    '  view, a hidden one slows its animations down.',
    '',
    '## Reading the figures',
    '',
    '- Only ratios carry over: the absolute figures depend on the machine, its',
    '  load, Node.js, happy-dom and Chromium. Every run comes from the machine',
    '  above; on a new one, every version is measured again.',
    '- A difference within about ±10 % is noise on the Raspberry Pi, ±25 % on the',
    '  PC, more for figures of a few microseconds; a trend over',
    '  several versions says more than one gap.',
    '- happy-dom does no layout nor paint: the Chromium figures include them.',
    "- Chromium's clock ticks every 0.1 ms: per element (20 timed together),",
    '  a figure moves by steps of 5 µs, too coarse for the few-µs scenarios.',
    "- Heap: happy-dom's DOM lives in the JavaScript heap, Chromium's does not;",
    '  compare the two only between versions, never with each other.',
    '- A dev build carries debugging hooks a prod build does not: compare a prod',
    '  with a prod.',
    `- Runtime figures only compare within one harness version (this one: ${harness}).`,
    '',
  );
  fs.writeFileSync(file, lines.join('\n'));
  console.log(`report: ${file}`);
}

// The trend sets this run against the reference's own, older run: only sound
// on the same machine and tools.
function warnOnNewMachine(history, entry) {
  const ref = history
    .filter((e) => e.version === entry.reference && platformOf(e) === entry.platform)
    .sort((a, b) => a.run.localeCompare(b.run))
    .at(-1);
  if (!ref) {
    console.warn(`warning: ${entry.reference} was never measured on ${entry.platform}: run it with --metrics first`);
    return;
  }
  const changed = MACHINE_KEYS.filter((key) => ref.environment[key] !== entry.environment[key]);
  if (changed.length) {
    console.warn(
      `warning: ${changed.map((key) => `${key} ${ref.environment[key]} → ${entry.environment[key]}`).join(', ')}` +
        ` since ${entry.reference}'s run of ${ref.run}: measure every version again for a sound trend.`,
    );
  }
}

async function main() {
  const argv = process.argv.slice(2);
  const options = parseArgs(argv);
  if (options.bundles.length === 0 && !(options.report && options.metrics)) {
    console.error('Usage: node scripts/benchmark.js [options] bundle... (see the header of this file)');
    process.exitCode = 1;
    return;
  }
  if (options.report && !options.metrics) {
    console.error('--report reads the recorded runs: give --metrics too');
    process.exitCode = 1;
    return;
  }
  if (options.size) {
    const metrics = options.metrics ?? UPDATE_DEFAULTS.metrics;
    recordSizes(metrics, options.bundles.map(describe));
    writeReport(options.report ?? UPDATE_DEFAULTS.report, loadHistory(metrics), metrics);
    return;
  }
  if (options.update) {
    for (const [key, value] of Object.entries(UPDATE_DEFAULTS)) {
      if (!argv.includes(`--${key}`)) options[key] = value;
    }
    const platform = options.platform ?? defaultPlatform(environment());
    options.note ??= loadHistory(options.metrics)
      .sort((a, b) => a.run.localeCompare(b.run))
      .findLast((e) => platformOf(e) === platform)?.environment.note;
  }
  if (options.bundles.length > 0) {
    const entries = await run(options, argv);
    printRun(entries);
    if (options.update) warnOnNewMachine(loadHistory(options.metrics), entries[0]);
    if (options.metrics) record(options.metrics, entries);
  }
  if (options.report) writeReport(options.report, loadHistory(options.metrics), options.metrics);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
