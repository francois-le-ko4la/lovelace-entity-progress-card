import { CARD } from '../../../utils/parameters.js';
import { is } from '../../../utils/common-checks.js';
import { nextOnGrid, relativeAge } from '../../../utils/clock.js';
import { hasTimerOrFlexTimerUnit, type Progress } from '../progress-display.js';
import type { Reading } from '../../values/entity-helper.js';

type TickInputs = {
  isActiveTimer: boolean;
  reading: Reading;
  progress: Progress;
  peakSeeded: boolean;
  peakWindow: unknown;
  trendWindow: unknown;
  stateTimestamps: () => number[];
};

// A sliding window moves all the time: re-read once a minute, sooner if
// shorter.
const slideTickAt = (now: number, windowSeconds: unknown): number[] =>
  is.number(windowSeconds) ? [nextOnGrid(now, 0, Math.min(60000, windowSeconds * 1000))] : [];

type TimerInputs = Pick<TickInputs, 'reading' | 'progress'>;

const timerStepMs = ({ reading, progress }: TimerInputs): number => {
  const max = reading.kind === 'timer' ? reading.max : 0;
  const perUnitMs = progress.display.unit.value === CARD.config.unit.default ? (max * 1000) / 100 : 1000;
  const step = perUnitMs / 10 ** progress.input.decimal;
  // Not Math.max: an unreadable duration (NaN) still ticks by the second.
  return step > 1000 ? step : 1000;
};

// Its value turns on the timer's own clock: at each whole step for a
// countdown, which truncates, half a step in for any other number (rounds).
const timerTickAt = (now: number, inputs: TimerInputs): number => {
  const { reading, progress } = inputs;
  const startedAt = reading.kind === 'timer' ? reading.startedAt : null;
  const origin = is.number(startedAt) ? startedAt : 0;
  return nextOnGrid(now, origin, timerStepMs(inputs), hasTimerOrFlexTimerUnit(progress) ? 0 : 0.5);
};

// A started timer, as its bar shows it: in ms, `isFilling` or emptying.
type TimerRun = { elapsed: number; duration: number; isRunning: boolean; isFilling: boolean };

// Below, in percent, a tick moves a 400 px bar by less than a pixel.
const MIN_TICK_MOVE = 0.25;

// Null when a tick would not show: nothing to smooth.
const timerRun = (now: number, inputs: TimerInputs): TimerRun | null => {
  const { reading, progress } = inputs;
  if (reading.kind !== 'timer' || !(reading.max > 0)) return null;
  const duration = reading.max * 1000;
  if ((timerStepMs(inputs) / duration) * 100 < MIN_TICK_MOVE) return null;
  const isRunning = is.number(reading.startedAt);
  const elapsed = is.number(reading.startedAt) ? now - reading.startedAt : reading.current * 1000;
  const isFilling = !progress.input.reversed;
  return { elapsed: Math.max(0, Math.min(duration, elapsed)), duration, isRunning, isFilling };
};

const relativeTickAt = (now: number, stateTimestamps: number[]): number[] =>
  stateTimestamps.filter((since) => is.number(since)).map((since) => since + relativeAge(now - since).changesAtMs);

// The next instant something shown moves with no state change: a running
// timer's value, a relative time, a sliding window.
const nextTickAt = (now: number, inputs: TickInputs): number | null => {
  if (inputs.isActiveTimer) return timerTickAt(now, inputs);
  const deadlines = [
    ...(inputs.peakSeeded ? slideTickAt(now, inputs.peakWindow) : []),
    ...slideTickAt(now, inputs.trendWindow),
    ...relativeTickAt(now, inputs.stateTimestamps()),
  ];
  return deadlines.length > 0 ? Math.min(...deadlines) : null;
};

export { nextTickAt, timerRun };
export type { TimerRun };
