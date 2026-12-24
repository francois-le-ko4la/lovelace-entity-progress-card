import { type LovelaceConfig, type Config } from '../../utils/types.js';
import { ThemeManager } from '../color/theme-manager.js';
import { TemplateConfigHelper, BadgeTemplateConfigHelper } from '../config/config-helpers.js';
import { ViewCore } from './core.js';
import { armWindows, buildDivergingGradient, type DivergingGradients } from '../color/diverging-gradient.js';

// What a Template view adds over ViewCore: its percent-based theme and the
// last color Jinja pushes, which cards/template-base.ts writes straight to CSS.
abstract class TemplateViewBase extends ViewCore<null> {
  icon: string | null = null;
  #templateTheme = new ThemeManager();
  #templateColorValue: string | null = null;
  #templateBarColorValue: string | null = null;

  override set config(config: LovelaceConfig) {
    super.config = config;
    this.#templateColorValue = null;
    this.#templateBarColorValue = null;
  }

  override get config(): Config {
    return super.config;
  }

  // Theme, then color, then the entity: unlike ViewBase, the user's Jinja can
  // test availability itself. Read on every repaint, not only after a push.
  get barColor(): string | null {
    if (this.config.theme) return ThemeManager.adaptColor(this.#liveTheme().barColor);
    if (this.config.bar_color) return this.#templateBarColorValue;
    return this.entity ? this._getEntityColor() : null;
  }

  get iconColor(): string | null {
    if (this.config.theme) return ThemeManager.adaptColor(this.#liveTheme().iconColor);
    if (this.config.color) return this.#templateColorValue;
    return this.entity ? this._getEntityColor() : null;
  }

  setTemplateColorValue(value: string | null) {
    this.#templateColorValue = value;
  }

  setTemplateBarColorValue(value: string | null) {
    this.#templateBarColorValue = value;
  }

  // Only reached from _managePercent's `if (config.theme)` branch. The value
  // stays memoized, so a plain hass update repaints the themed color.
  setTemplateThemeValue(percent: number) {
    this.#templateTheme.value = percent;
  }

  // Re-resolved on every read: battery_adaptive can flip with isBatteryCharging
  // while the percent holds steady.
  #liveTheme(): ThemeManager {
    this.#templateTheme.configure({ theme: this.resolvedTheme, customTheme: undefined, interpolate: false });
    return this.#templateTheme;
  }

  // The theme's gradient; center_zero has its own below.
  get colorGradient(): string | null {
    if (!this.config.theme || this.isCenterZero) return null;
    const theme = this.#liveTheme();
    return theme.buildGradient(theme.value, this.config.bar_color_mode ?? 'auto', {
      isVertical: this.isVerticalBar,
      isSegmented: this.isSegmented,
      isRing: this.isRing,
    });
  }

  // No min_value/max_value to derive a zeroPercent from: percent is -100..100
  // under center_zero, so zero sits at 50 (a signed theme spans -100..100).
  get divergingGradient(): DivergingGradients | null {
    if (!this.config.theme || !this.isCenterZero) return null;
    const theme = this.#liveTheme();
    const mode = this.config.bar_color_mode ?? 'auto';
    const [posWindow, negWindow] = armWindows(theme.isSigned, 50);
    return buildDivergingGradient({
      theme,
      signedPercent: theme.value,
      mode,
      defaultColor: null,
      isVertical: this.isVerticalBar,
      isSegmented: this.isSegmented,
      posWindow,
      negWindow,
      valueRange: null,
    });
  }
}

class CardTemplateView extends TemplateViewBase {
  override _configHelper = new TemplateConfigHelper();
}

class BadgeTemplateView extends TemplateViewBase {
  override _configHelper = new BadgeTemplateConfigHelper();
}

// CardTemplateView and BadgeTemplateView are siblings: this names what
// EntityProgressTemplateBase's `_cardView` holds, whichever of the two.
type TemplateView = TemplateViewBase;

export { CardTemplateView, BadgeTemplateView };
export type { TemplateView };
