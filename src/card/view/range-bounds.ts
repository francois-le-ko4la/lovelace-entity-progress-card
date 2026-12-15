// min_value/max_value on the view side. Same shape as AlertBounds and
// WatermarkView.

import { CARD } from '../../utils/parameters.js';
import { type Config } from '../../utils/types.js';
import { boundFrom, boundValue, isEntityBound, refreshBound, type Bound } from './bound-value.js';
import type { JinjaState } from './jinja-state.js';

type RangeRole = 'max_value' | 'min_value';

type RangeBoundsDeps = {
  config: () => Config;
  jinjaState: JinjaState;
};

export class RangeBounds {
  readonly #deps: RangeBoundsDeps;
  #max: Bound = null;
  #min: Bound = null;

  constructor(deps: RangeBoundsDeps) {
    this.#deps = deps;
  }

  // A timer runs on its own range: min_value/max_value are not read.
  apply(isTimer: boolean) {
    if (isTimer) {
      this.#max = CARD.config.value.max;
      return;
    }
    const { max_value: max, min_value: min } = this.#deps.config();
    // Jinja mode is fed by jinjaState: no bound.
    this.#max = boundFrom(max, CARD.config.value.max);
    this.#min = boundFrom(min, null);
    this.#deps.jinjaState.resetBounds();
  }

  refresh(durationUnit: string | null) {
    refreshBound(this.#max, durationUnit);
    refreshBound(this.#min, durationUnit);
  }

  bound(role: RangeRole): Bound {
    return role === 'max_value' ? this.#max : this.#min;
  }

  // A Jinja push first, then the configured entity's `current` or the plain
  // number.
  get min(): number | null {
    return this.#deps.jinjaState.minValue ?? boundValue(this.#min);
  }

  get max(): number | null {
    return this.#deps.jinjaState.maxValue ?? boundValue(this.#max);
  }

  get isMaxEntity(): boolean {
    return isEntityBound(this.#max);
  }
}
