/*
 * The card's percentage math. Immutable on purpose: the whole input comes in
 * through the constructor, so no formula here can read what it was not given.
 */

import { is } from '../../utils/common-checks.js';
import { CARD } from '../../utils/parameters.js';

// Grouped, not three flat fields: a null centerZero makes zeroValue and
// growthPercent unrepresentable rather than merely ignored.
type CenterZero = { zeroValue: number; growthPercent: boolean };

type ProgressInput = {
  min: number;
  max: number;
  current: number;
  decimal: number;
  reversed: boolean;
  scale: string;
  centerZero: CenterZero | null;
};

// What a refresh resolves from entity state: unknown on purpose, validated by
// resolveProgressInput. The config side (scale, center_zero) is schema-typed.
type RawProgress = { current: unknown; min: unknown; max: unknown; decimal: unknown; reversed: boolean };
type ProgressSettings = { scale: string | undefined; centerZero: CenterZero | null };

const numberOr = (value: unknown, fallback: number): number => (is.number(value) ? value : fallback);

// An invalid value falls back to its default rather than failing: the card
// keeps rendering on a half-resolved entity.
function resolveProgressInput(raw: RawProgress, { scale, centerZero }: ProgressSettings): ProgressInput {
  return {
    min: numberOr(raw.min, CARD.config.value.min),
    max: numberOr(raw.max, CARD.config.value.max),
    current: numberOr(raw.current, 0),
    decimal: is.unsignedInteger(raw.decimal) ? raw.decimal : CARD.config.decimal.percentage,
    reversed: raw.reversed,
    scale: scale === 'log' ? 'log' : 'linear',
    centerZero,
  };
}

class ProgressMath {
  readonly #input: ProgressInput;

  constructor(input: ProgressInput) {
    this.#input = input;
  }

  // log(0)/log(negative) are undefined, and center_zero's two arms have no log
  // equivalent: both fall back to linear rather than producing NaN.
  get isLogScale(): boolean {
    const { scale, centerZero, min, max } = this.#input;
    return scale === 'log' && centerZero === null && min > 0 && max > min;
  }

  // Reversed measures the distance left to max instead of travelled from min.
  get actual(): number {
    const { reversed, max, current } = this.#input;
    return reversed ? max - current : current;
  }

  get range(): number {
    const { centerZero, min, max, current } = this.#input;
    return centerZero === null ? max - min : this.#halfRangeFor(centerZero, current);
  }

  get isValid(): boolean {
    return this.range !== 0;
  }

  get correctedValue(): number {
    const { centerZero, min, current } = this.#input;
    return centerZero === null ? this.actual - min : current - centerZero.zeroValue;
  }

  // null when the range is degenerate (min === max, or a zero-width arm):
  // there is no percentage to speak of, which is not the same as 0%.
  get percent(): number | null {
    if (!this.isValid) return null;
    const { centerZero, current, decimal } = this.#input;
    return Number(this.percentFor(centerZero === null ? this.actual : current).toFixed(decimal));
  }

  // growth_percent's own number: the change relative to the zero point. A zero
  // point of 0 makes that ratio undefined, so the bar percentage stands in.
  get growthPercent(): number | null {
    if (!this.isValid) return null;
    const { centerZero, current, decimal } = this.#input;
    if (centerZero === null || centerZero.zeroValue === 0) return this.percent;
    return Number((((current - centerZero.zeroValue) / centerZero.zeroValue) * 100).toFixed(decimal));
  }

  /** Where `value` lands on the bar, in percent. Unclamped on purpose. */
  percentFor(value: number): number {
    const { centerZero, min, max } = this.#input;
    if (centerZero !== null) {
      const halfRange = this.#halfRangeFor(centerZero, value);
      return halfRange === 0 ? 0 : ((value - centerZero.zeroValue) / halfRange) * 100;
    }
    if (this.isLogScale) {
      // Clamped to min first: below range, the log gives NaN/-Infinity, not the
      // 0% a linear scale gives.
      const clamped = Math.max(value, min);
      return ((Math.log(clamped) - Math.log(min)) / (Math.log(max) - Math.log(min))) * 100;
    }
    const fullRange = max - min;
    return fullRange === 0 ? 0 : ((value - min) / fullRange) * 100;
  }

  // Static: a Jinja percent has no input. A translateX fill never self-clamps,
  // past the bounds the bar draws a gap.
  static clampPercent(percent: number): number {
    return Math.max(0, Math.min(100, percent));
  }

  // center_zero opens the negative half.
  static clampCenteredPercent(percent: number): number {
    return Math.max(-100, Math.min(100, percent));
  }

  // A counter/number's own min, unless center_zero needs a negative half that
  // min doesn't reach - then the max mirrored, as for any other entity.
  static ownRangeMin(ownMin: unknown, max: unknown, centerZero: { enabled: boolean; zeroValue: number }): unknown {
    if (!centerZero.enabled || !is.number(max)) return ownMin;
    return is.number(ownMin) && ownMin < centerZero.zeroValue ? ownMin : -max;
  }

  // center_zero's percent runs -100..100; a mark's position runs 0..100.
  static recenter(percent: number, isCenterZero: boolean): number {
    return isCenterZero ? 50 + percent / 2 : percent;
  }

  watermarkFor(value: number): number {
    return ProgressMath.recenter(this.percentFor(value), this.#input.centerZero !== null);
  }

  // The width of the arm `value` sits on: the projected value's, which for a
  // watermark is not the current one.
  #halfRangeFor(centerZero: CenterZero, value: number): number {
    const { min, max } = this.#input;
    return value >= centerZero.zeroValue ? max - centerZero.zeroValue : centerZero.zeroValue - min;
  }
}

export { ProgressMath, resolveProgressInput };
export type { ProgressInput, RawProgress, ProgressSettings };
