// The Chromium run: bundled as a classic script and injected into a blank
// page after the card bundle; benchmark.js calls window.epbBench().
import { runScenarios } from './bench-scenarios.mjs';

// Two frames: the card's writes land in the first, layout and paint follow.
const flushFrames = () =>
  new Promise((resolve) => {
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        document.body.getBoundingClientRect();
        resolve();
      }),
    );
  });

// Headless Chromium keeps its vsync: a frame waits about 16 ms for nothing.
// Timed instead: the synchronous part, then the frame from its first callback
// (queued before the card's) to a forced layout after the card's.
const timeWithFrame = async (act) => {
  let frameStarted = 0;
  requestAnimationFrame(() => {
    frameStarted = performance.now();
  });
  const started = performance.now();
  await act();
  const sync = performance.now() - started;
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      document.body.getBoundingClientRect();
      resolve(sync + performance.now() - frameStarted);
    });
  });
};

window.epbBench = (options) =>
  runScenarios({
    ...options,
    flushFrames,
    timeWithFrame,
    gc: window.gc,
    // Exact only with --enable-precise-memory-info, which benchmark.js passes.
    heapUsed: performance.memory ? () => performance.memory.usedJSHeapSize : undefined,
  });
