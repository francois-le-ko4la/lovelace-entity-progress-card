import type { Config } from '../../utils/types.js';
import { TrendTracker } from '../history/trend-tracker.js';
import type { HistoryPoint } from '../history/sample-ring.js';

// trend_indicator's tracker: rebuilt when the entity changes, reconfigured
// when only its options do.
export class TrendView {
  readonly #config: () => Config;
  #tracker: TrendTracker | null = null;
  #entityId: string | null = null;
  #source: unknown = undefined;

  constructor(config: () => Config) {
    this.#config = config;
  }

  get #current(): TrendTracker {
    const { entity = null, trend: source } = this.#config();
    if (!this.#tracker || this.#entityId !== entity) {
      this.#tracker = new TrendTracker(source);
      this.#entityId = entity;
    } else if (this.#source !== source) {
      this.#tracker.configure(source);
    }
    this.#source = source;
    return this.#tracker;
  }

  get samples(): HistoryPoint[] {
    return this.#tracker?.samples ?? [];
  }

  push(percent: number): string {
    const tracker = this.#current;
    tracker.push(percent);
    // Cold start: 'flat', not the 'error' icon, until a second sample lands.
    return tracker.direction() ?? 'flat';
  }

  // The same arrow re-read as its window slides - never a new sample, those
  // stay one per state change.
  now(): string {
    return this.#current.directionAt() ?? 'flat';
  }

  // History seeding (Card only, see HACore).
  seed(samples: { t: number; percent: number }[]) {
    this.#current.seed(samples);
  }
}
