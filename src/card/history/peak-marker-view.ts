// peak_marker (Card only) on the view side: seeded from history by HACore, then
// fed on every refresh. The tracker holds raw values, `positions` percents.

import { is } from '../../utils/common-checks.js';
import type { SettledPeakMarker } from '../config/schema.js';
import { ThemeManager } from '../color/theme-manager.js';
import { PeakTracker } from './peak-tracker.js';
import type { HistoryPoint } from './sample-ring.js';

// One peak_marker.min/.max/.average: hidden, it still carries every field, so
// callers never need an extra null-check.
type ResolvedPeakMark = {
  shown: boolean;
  type: string;
  opacity: number;
  color: string | null;
  line_size: string;
  value: number;
};
export type ResolvedPeakMarker = {
  min: ResolvedPeakMark;
  max: ResolvedPeakMark;
  average: ResolvedPeakMark;
  // No value of its own: it spans min to max.
  range: Omit<ResolvedPeakMark, 'value'>;
  line_size: string;
};

type PeakDeps = {
  // What the YAML says (schema/settled.ts); null without a peak_marker.
  settled: () => SettledPeakMarker | null;
  windowSeconds: () => unknown;
  current: () => number | null;
  toPercent: (rawValue: number) => number;
};

export class PeakMarkerView {
  readonly #deps: PeakDeps;
  #tracker: PeakTracker | null = null;
  #positions: { min: number; max: number; average: number } | null = null;

  constructor(deps: PeakDeps) {
    this.#deps = deps;
  }

  get seeded(): boolean {
    return this.#tracker !== null;
  }

  get samples(): HistoryPoint[] {
    return this.#tracker?.samples ?? [];
  }

  seed(points: HistoryPoint[]) {
    const window = this.#deps.windowSeconds();
    if (!is.number(window)) return;
    this.#tracker = new PeakTracker(window * 1000);
    this.#tracker.seed(points);
    this.update();
  }

  // Before a re-seed: a previous entity's or window's marks must not linger.
  clear() {
    this.#tracker = null;
    this.#positions = null;
  }

  update() {
    if (!this.#tracker) return;
    const current = this.#deps.current();
    if (current !== null) this.#tracker.push(current);
    const peaks = this.#tracker.peaks();
    this.#positions = peaks && {
      min: this.#deps.toPercent(peaks.min),
      max: this.#deps.toPercent(peaks.max),
      average: this.#deps.toPercent(peaks.average),
    };
  }

  get resolved(): ResolvedPeakMarker | null {
    const settled = this.#deps.settled();
    const positions = this.#positions;
    if (!positions || !settled) return null;
    const live = <M extends { color: string | null }>(mark: M): M => ({
      ...mark,
      color: ThemeManager.adaptColor(mark.color),
    });
    return {
      min: { ...live(settled.min), value: positions.min },
      max: { ...live(settled.max), value: positions.max },
      average: { ...live(settled.average), value: positions.average },
      range: live(settled.range),
      line_size: settled.line_size,
    };
  }
}
