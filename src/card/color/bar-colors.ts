import { CARD } from '../../utils/parameters.js';
import type { Config } from '../../utils/types.js';
import { ThemeManager } from './theme-manager.js';
import type { EntityCollectionHelper } from './entity-collection.js';
import { armWindows, buildDivergingGradient, type ArmWindows } from './diverging-gradient.js';

// What BarColors reads off the view; ViewBase fits it (color/ is below view/).
type BarView = {
  progress: {
    current: {
      input: { min: number; max: number; centerZero: { zeroValue: number } | null };
      math: { percent: number | null };
    };
  };
  status: { isAvailable: boolean; isUnknown: boolean };
  config: Pick<Config, 'bar_color' | 'bar_color_mode'>;
  percent: number;
  hasEntityCollection: boolean;
  isSegmented: boolean;
  isRing: boolean;
  isCenterZero: boolean;
};

// view: the public state; the rest is private to ViewBase.
type BarColorsDeps = {
  view: () => BarView;
  theme: () => ThemeManager;
  collection: () => EntityCollectionHelper;
  entityColor: () => string | null;
  fallbackColor: () => string;
};

class BarColors {
  readonly #deps: BarColorsDeps;

  constructor(deps: BarColorsDeps) {
    this.#deps = deps;
  }

  get #mode(): string {
    return this.#deps.view().config.bar_color_mode ?? 'auto';
  }

  #curBarColor(): string | null {
    const { theme, view, fallbackColor } = this.#deps;
    return ThemeManager.adaptColor(theme().barColor || view().config.bar_color || null) || fallbackColor();
  }

  get barColor(): string | null {
    const view = this.#deps.view();
    const collection = this.#deps.collection();
    if (!view.status.isAvailable) return view.status.isUnknown ? CARD.style.color.default : CARD.style.color.disabled;
    const curColor = this.#curBarColor();
    const { min, max } = view.progress.current.input;
    // 'net' is one flat segment; center_zero stacks go through
    // divergingBarStack. This path owns the non-centered gradient only.
    return view.hasEntityCollection && collection.mode !== 'net' && !view.isCenterZero
      ? collection.getEntitiesColor(curColor, view.percent / 100, max - min)
      : curColor;
  }

  // 'stacked'/'proportional' + center_zero: per-arm gradients; null when not
  // applicable, so callers know to clear the dedicated CSS variables.
  get divergingBarStack() {
    const view = this.#deps.view();
    const collection = this.#deps.collection();
    const { min, max, centerZero } = view.progress.current.input;
    if (!view.status.isAvailable || !centerZero) return null;
    if (!view.hasEntityCollection || collection.mode === 'net') return null;
    const range = { min, max, zeroValue: centerZero.zeroValue };
    return collection.getDivergingGradients(this.#curBarColor(), range);
  }

  get colorGradient(): string | null {
    const view = this.#deps.view();
    if (!view.status.isAvailable) return null;
    if (view.isCenterZero) return view.isRing ? this.#ringDivergingGradient() : null;
    const { input, math } = view.progress.current;
    return this.#deps.theme().buildGradient(math.percent ?? 0, this.#mode, {
      defaultColor: this.#deps.entityColor(),
      valueRange: { min: input.min, max: input.max },
      isSegmented: view.isSegmented,
      isRing: view.isRing,
    });
  }

  // The zones at their place on the track, where they stand still as the bar
  // moves; colorGradient places them on the fill, for one value.
  get trackZones(): string | null {
    const view = this.#deps.view();
    if (!['segment', 'rainbow'].includes(this.#mode) || !view.status.isAvailable) return null;
    const { input, math } = view.progress.current;
    const options = { defaultColor: this.#deps.entityColor(), valueRange: { min: input.min, max: input.max } };
    if (this.#mode === 'segment') return this.#deps.theme().buildGradient(100, 'segment_full', options);
    // rainbow blends up to the value: made again for each, never for an empty
    // bar.
    return this.#deps.theme().buildGradient(Math.max(math.percent ?? 0, 0.01), 'rainbow', {
      ...options,
      isSegmented: true,
    });
  }

  // divergingBarStack's theme counterpart: one gradient per arm, null with no
  // active theme gradient. _updateCSS uses it only when the stack is null.
  get themeDivergingGradient() {
    const windows = this.#armWindows();
    if (!windows) return null;
    const view = this.#deps.view();
    const { input, math } = view.progress.current;
    const { min, max } = input;
    const [posWindow, negWindow] = windows;
    return buildDivergingGradient({
      theme: this.#deps.theme(),
      signedPercent: math.percent ?? 0,
      mode: this.#mode,
      defaultColor: this.#deps.entityColor(),
      isSegmented: view.isSegmented,
      posWindow,
      negWindow,
      valueRange: { min, max },
    });
  }

  // center_zero's two arms, each as a window over the min/max_value scale.
  #armWindows(): ArmWindows | null {
    const view = this.#deps.view();
    const { min, max, centerZero } = view.progress.current.input;
    if (!view.status.isAvailable || !centerZero || max === min) return null;
    const zeroPercent = ((centerZero.zeroValue - min) / (max - min)) * 100;
    return armWindows(this.#deps.theme().isSigned, zeroPercent);
  }

  // center_zero around the icon: one conic gradient over both arms.
  #ringDivergingGradient(): string | null {
    const windows = this.#armWindows();
    if (!windows) return null;
    const { min, max } = this.#deps.view().progress.current.input;
    return this.#deps.theme().buildRingDiverging(this.#mode, {
      defaultColor: this.#deps.entityColor(),
      posWindow: windows[0],
      negWindow: windows[1],
      valueRange: { min, max },
      perArm: this.#deps.theme().isPercentScaled,
    });
  }
}

export { BarColors };
