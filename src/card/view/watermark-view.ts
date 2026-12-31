// watermark on the view side: low/high bounds (a number, an entity, or Jinja)
// resolved into what Marks draws. Counterpart of PeakMarkerView.

import type { SettledWatermark } from '../config/schema.js';
import { boundFrom, boundUsable, boundValue, refreshBound, type Bound } from './bound-value.js';
import { ThemeManager } from '../color/theme-manager.js';
import { JINJA_NUMBER_KEY, type JinjaState } from './jinja-state.js';

type WatermarkSide = 'low' | 'high';

type ResolvedWatermarkMark = {
  shown: boolean;
  value: number;
  type: string;
  opacity: number;
  color: string | null;
  line_size: string;
};
type ResolvedWatermark = {
  low: ResolvedWatermarkMark;
  high: ResolvedWatermarkMark;
  opacity: number;
  line_size: string;
};

type WatermarkDeps = {
  // What the YAML says (schema/settled.ts); null without a watermark.
  settled: () => SettledWatermark | null;
  jinjaState: JinjaState;
  // How a raw value becomes a bar position: the view's scale, not the mark's.
  toPos: () => (value: number | null, side: WatermarkSide) => number;
};

const JINJA_PATH: Record<WatermarkSide, string> = {
  low: JINJA_NUMBER_KEY.watermarkLow,
  high: JINJA_NUMBER_KEY.watermarkHigh,
};

export class WatermarkView {
  readonly #deps: WatermarkDeps;
  #bounds: Record<WatermarkSide, Bound> = { low: null, high: null };

  constructor(deps: WatermarkDeps) {
    this.#deps = deps;
  }

  // On every config: the Jinja overrides are reset by the caller's JinjaState.
  apply() {
    const settled = this.#deps.settled();
    this.#bounds = { low: boundFrom(settled?.low.value, null), high: boundFrom(settled?.high.value, null) };
  }

  refresh(durationUnit: string | null) {
    refreshBound(this.#bounds.low, durationUnit);
    refreshBound(this.#bounds.high, durationUnit);
  }

  // A mark whose entity or Jinja is in a fault state is dropped; the bar stays.
  #usable(side: WatermarkSide): boolean {
    return boundUsable(this.#bounds[side]) && this.#deps.jinjaState.failure(JINJA_PATH[side]) === null;
  }

  get isSet(): boolean {
    return this.#deps.settled() !== null;
  }

  get resolved(): ResolvedWatermark | null {
    const settled = this.#deps.settled();
    if (!settled) return null;
    const { jinjaState } = this.#deps;
    const toPos = this.#deps.toPos();
    const live = (side: WatermarkSide, pushed: number | null): ResolvedWatermarkMark => {
      const { shown, type, opacity, color, line_size } = settled[side];
      return {
        shown: shown && this.#usable(side),
        value: toPos(pushed ?? boundValue(this.#bounds[side]), side),
        type,
        opacity,
        color: ThemeManager.adaptColor(color),
        line_size,
      };
    };
    return {
      low: live('low', jinjaState.watermarkLow),
      high: live('high', jinjaState.watermarkHigh),
      opacity: settled.opacity,
      line_size: settled.line_size,
    };
  }
}

export type { ResolvedWatermark, WatermarkSide };
