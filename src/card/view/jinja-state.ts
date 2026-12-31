import { is, textOf } from '../../utils/common-checks.js';

// Every Jinja-pushed numeric option, as named on the view - see
// HACore._applyJinjaNumber.
type JinjaNumberProp = 'minValue' | 'maxValue' | 'watermarkLow' | 'watermarkHigh' | 'alertAbove' | 'alertBelow';

// The option each one answers for, as the subscription is keyed.
const JINJA_NUMBER_KEY: Record<JinjaNumberProp, string> = {
  minValue: 'min_value',
  maxValue: 'max_value',
  watermarkLow: 'watermark.low',
  watermarkHigh: 'watermark.high',
  alertAbove: 'alert_when.above',
  alertBelow: 'alert_when.below',
};

// Values pushed by Jinja subscriptions; null = no override.
class JinjaState {
  minValue: number | null = null;
  maxValue: number | null = null;
  alertAbove: number | null = null;
  alertBelow: number | null = null;
  watermarkLow: number | null = null;
  watermarkHigh: number | null = null;
  // alert_when.jinja: true or an override object = active, else inactive.
  alertResult: boolean | Record<string, unknown> | null = null;
  // Numeric fields HA could not render, by option key; '' = no message.
  failures = new Map<string, string>();
  // icon_animation { effect, jinja }: null = not in that mode or unresolved.
  iconAnimationActive: boolean | null = null;
  // An object result plays the effect and may override it and its speed (#155).
  iconAnimationEffect: string | null = null;
  iconAnimationSpeed: string | null = null;
  // hide's Jinja push; null = no push yet, fall back to config.hide.
  resolvedHide: Set<string> | null = null;
  // What a host (the Multi Feature) takes off this card whatever hide says.
  forcedHide = new Set<string>();

  failure(key: string): string | null {
    return this.failures.get(key) ?? null;
  }

  setFailure(key: string, message: string | null) {
    if (message === null) this.failures.delete(key);
    else this.failures.set(key, message);
  }

  setAlertResult(value: unknown) {
    this.alertResult = is.boolean(value) || is.plainObject(value) ? value : null;
  }

  setIconAnimationActive(value: unknown) {
    const isOverride = is.plainObject(value);
    this.iconAnimationActive = isOverride || (is.boolean(value) ? value : null);
    this.iconAnimationEffect = isOverride && is.nonEmptyString(value.effect) ? value.effect : null;
    this.iconAnimationSpeed = isOverride && is.nonEmptyString(value.speed) ? value.speed : null;
  }

  // CF5 - issue (critical) resolved - a native list crashed on .split(): list
  // and comma-separated string results are normalized alike.
  setResolvedHide(content: unknown) {
    const items = (is.array(content) ? content : textOf(content).split(','))
      .map((item: unknown) => textOf(item).trim())
      .filter(Boolean);
    this.resolvedHide = new Set(items);
  }

  forceHidden(targets: string[]) {
    this.forcedHide = new Set(targets);
  }

  resetCommon() {
    this.failures.clear();
    this.watermarkLow = null;
    this.watermarkHigh = null;
  }

  resetBounds() {
    this.minValue = null;
    this.maxValue = null;
  }

  resetAlert() {
    this.alertAbove = null;
    this.alertBelow = null;
    this.alertResult = null;
  }

  resetHideAndIcon() {
    this.iconAnimationActive = null;
    this.iconAnimationEffect = null;
    this.iconAnimationSpeed = null;
    this.resolvedHide = null;
  }
}

export { JinjaState, JINJA_NUMBER_KEY };
export type { JinjaNumberProp };
