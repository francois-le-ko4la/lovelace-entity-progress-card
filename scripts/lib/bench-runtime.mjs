// The happy-dom run: a child process of benchmark.js, started with
// --expose-gc, one bundle per process.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

import { flushFrames } from '../../test/dom-setup.js';
import { runScenarios } from './bench-scenarios.mjs';

// Card output is noise here; errors still show.
for (const level of ['log', 'info', 'debug', 'warn', 'groupCollapsed', 'groupEnd', 'group']) console[level] = () => {};

await import(pathToFileURL(process.env.EPB_BENCH_BUNDLE).href);
const groups = process.env.EPB_BENCH_GROUPS?.split(',');
// Beside the bundle since 1.6.3-rc11; inside it before.
const editorFile = process.env.EPB_BENCH_BUNDLE.replace(/\.js$/, '-editor.js');
if (groups?.includes('editor') && fs.existsSync(editorFile)) await import(pathToFileURL(editorFile).href);
const output = await runScenarios({
  iterations: Number(process.env.EPB_BENCH_ITERATIONS ?? 200),
  groups,
  flushFrames,
  gc: globalThis.gc,
  heapUsed: () => process.memoryUsage().heapUsed,
});
fs.writeFileSync(process.env.EPB_BENCH_OUT, JSON.stringify(output));
// The cards still mounted keep their own timers armed: without this, the
// process never exits.
process.exit(0);
