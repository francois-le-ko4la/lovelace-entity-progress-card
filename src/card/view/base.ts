import { HA_CONTEXT, CARD } from '../../utils/parameters.js';
import type { LovelaceConfig, Config, ConfigMessage } from '../../utils/types.js';
import { is } from '../../utils/common-checks.js';
import { hasBarStack, isFullScaleColorMode } from '../config/schema.js';
import { ProgressMath } from './progress-math.js';
import { formatProgress, valueForThemes } from './progress-display.js';
import { faultColor } from './bound-value.js';
import { ThemeManager } from '../color/theme-manager.js';
import { EntityCollectionHelper } from '../color/entity-collection.js';
import { PeakMarkerView } from '../history/peak-marker-view.js';
import type { WatermarkSide } from './watermark-view.js';
import type { HomeAssistant } from '../../utils/hass-provider.js';
import { CardConfigHelper, BadgeConfigHelper, FeatureConfigHelper } from '../config/config-helpers.js';
import { ViewCore } from './core.js';
import { ProgressView } from './progress-view.js';
import { EntityStatus } from './entity-status.js';
import { RangeBounds } from './range-bounds.js';
import { BarColors } from '../color/bar-colors.js';
import type { DivergingGradients } from '../color/diverging-gradient.js';
import { nextTickAt, timerRun, type TimerRun } from './base/tick-schedule.js';

// The ring is painted again on every frame, up to 8 times the cost of its
// pauses, and moves by a pixel a second at most past this.
const MAX_RING_TIMER_MS = 120_000;

/**
 * The entity-driven view: state, range, percent, colors and timers.
 *
 *       ViewCore
 *       │
 *       ├── ViewBase
 *       │   ├── CardView                  (CardConfigHelper)
 *       │   ├── BadgeView                 (BadgeConfigHelper)
 *       │   └── FeatureView               (FeatureConfigHelper)
 *       │
 *       └── (direct)
 *           ├── CardTemplateView          (TemplateConfigHelper)
 *           └── BadgeTemplateView         (BadgeTemplateConfigHelper)
 */
class ViewBase extends ViewCore<ViewBase> {
  readonly #theme = new ThemeManager();
  readonly #range = new RangeBounds({ config: () => this.config, jinjaState: this.jinjaState });
  readonly #entityCollection = new EntityCollectionHelper();
  override readonly entityView: ViewBase = this;
  readonly progress = new ProgressView({
    config: () => this.config,
    reading: () => this._currentValue,
    range: this.#range,
    current: () =>
      this.hasEntityCollection ? this.#entityCollection.value(this.isCenterZero) : this._currentValue.current,
    isUnitHidden: () => this.hasComponentHiddenFlag(CARD.style.dynamic.hiddenComponent.unit.label),
    isAvailable: () => this.status.isAvailable,
    wasSetByUser: (key) => this._configHelper.wasSetByUser(key),
  });
  readonly status = new EntityStatus({
    config: () => this.config,
    reading: () => this._currentValue,
    bound: (role) => this.#range.bound(role),
    hasListedValue: () => this.hasEntityCollection && this.#entityCollection.hasListedValue,
    jinjaState: this.jinjaState,
  });

  // ─── PUBLIC GETTERS / SETTERS ─────────────────────────────────────────────

  get hasValidatedConfig(): boolean {
    return this._configHelper.isValid;
  }

  get msg(): ConfigMessage | null {
    return this._configHelper.msg;
  }

  override set config(config: LovelaceConfig) {
    super.config = config;
    const cfg = this.config;
    this.#entityCollection.configure(cfg);
    this.progress.configure();

    this.#configureTheme();
    this._currentValue.nameTokens = cfg.name;
    const { isTimer } = this._currentValue;
    if (!isTimer) this._currentValue.attribute = cfg.attribute ?? null;
    this.#range.apply(isTimer);
    // Like the watermark, alert_when isn't overridden by the timer path.
    this.alert.apply();
  }

  override get config(): Config {
    return this._configHelper.config;
  }

  // ─── Getters for card ─────────────────────────────────────────────────────

  get icon(): string | null {
    const notFound = this.status.isNotFound ? CARD.style.icon.notFound.icon : null;
    return notFound || this.#theme.icon || this.config.icon || null;
  }

  get iconColor(): string | null {
    // The entity's own unavailable/unknown follows Tile (_tileColor);
    // a faulty min/max has no Tile model.
    const fixed = this.status.isOwnHaState ? null : faultColor(this.status.fault?.state ?? null);
    if (fixed) return fixed;
    if (this.#theme.iconColor) return ThemeManager.adaptColor(this.#theme.iconColor);
    return this._tileColor(this.config.color);
  }

  readonly #barColors = new BarColors({
    view: () => this,
    theme: () => this.#theme,
    collection: () => this.#entityCollection,
    entityColor: () => this._currentValue.defaultColor || null,
    fallbackColor: () => this._entityDefaultColor(),
  });

  get barColor(): string | null {
    return this.#barColors.barColor;
  }

  get colorGradient(): string | null {
    return this.#barColors.colorGradient;
  }

  get trackZones(): string | null {
    return this.#barColors.trackZones;
  }

  // bar_stack's entity-driven arms win; the theme's are the fallback.
  get divergingGradient(): DivergingGradients | null {
    return this.#barColors.divergingBarStack ?? this.#barColors.themeDivergingGradient;
  }

  // What EPB.doctor.inspect() shows: the value and range the bar is drawn from.
  get drawnFrom(): { value: number; min: number; max: number; unit: string; theme: string | undefined } {
    const { input, display } = this.progress.current;
    const { current: value, min, max } = input;
    return { value, min, max, unit: display.unit.value, theme: this.resolvedTheme };
  }

  get percent(): number {
    return this.progress.percent;
  }

  readonly peak = new PeakMarkerView({
    settled: () => this.config.marks.peakMarker,
    windowSeconds: () => this.config.peak_marker?.window,
    current: () => this._currentValue.current,
    toPercent: (rawValue) => this.progress.percentFor(rawValue),
  });

  get secondaryInfoMain(): string | null {
    const fault = this.status.fault;
    if (fault && !this.status.isOwnHaState) return this.status.label(fault);
    if (this.status.isRangePending) return '';
    if (this._currentValue.isIdleTimer) return this._currentValue.formatedEntityState;

    // Ordered (content_order), state_content has a leaf: stateContentText.
    const additionalInfo = this.isContentOrdered ? '' : this.#stateContent;
    if (this.status.isOwnHaState || this.isTextHidden(CARD.style.dynamic.hiddenComponent.value.label))
      return additionalInfo;
    const valueInfo =
      this._currentValue.isDuration && !this.config.unit
        ? this._currentValue.formatedEntityState
        : formatProgress(this.progress.current);

    return additionalInfo === '' ? valueInfo : [additionalInfo, valueInfo].join(CARD.config.separator);
  }

  get stateContentText(): string {
    return this.isContentOrdered && (!this.status.fault || this.status.isOwnHaState) ? this.#stateContent : '';
  }

  get #stateContent(): string {
    if (this.isTextHidden(CARD.style.dynamic.hiddenComponent.state_content.label)) return '';
    const content = this._currentValue.stateContentToString;
    // As Tile: the state comes back only when nothing else is left to show.
    return content || !this.status.isOwnHaState ? content : this._currentValue.formatedEntityState;
  }

  // The name leaf of an ordered card, blanked like the other texts.
  get nameText(): string | null {
    return this.isContentOrdered && this.isTextHidden(CARD.style.dynamic.hiddenComponent.name.label) ? '' : this.name;
  }

  get name(): string | null {
    return is.nonEmptyArray(this.config.name)
      ? this._currentValue.nameComposition
      : this.config.name || this._currentValue.name || this.config.entity || null;
  }

  get badgeInfo() {
    if (this.status.isNotFound) return CARD.style.icon.badge.notFound;
    if (this.status.isUnavailable) return CARD.style.icon.badge.unavailable;

    const { reading } = this._currentValue;
    if (reading.kind === 'timer') {
      const { paused, active } = HA_CONTEXT.entity.state;
      if (reading.state === paused) return CARD.style.icon.badge.timer.paused;
      if (reading.state === active) return CARD.style.icon.badge.timer.active;
    }
    return null;
  }

  override get hasVisibleShape(): boolean {
    return this._hassProvider.hasNewShapeStrategy ? super.hasVisibleShape : true;
  }

  override _markToPos(): (value: number | null, side: WatermarkSide) => number {
    const { watermark } = this.config.marks;
    // A timer's `max` is the running instance's duration, so a raw value would
    // mean a different position every run: timers read it as a percentage.
    const { isTimer } = this._currentValue;
    return (raw, side) => {
      if (isTimer) return raw ?? 0;
      if (!watermark?.[side].isPercent) return this.progress.percentFor(raw);
      return ProgressMath.recenter(raw ?? 0, this.isCenterZero);
    };
  }

  get hasEntityCollection(): boolean {
    return hasBarStack(this.config);
  }

  // ─── PUBLIC API METHODS ───────────────────────────────────────────────────

  override refresh(hass: HomeAssistant) {
    super.refresh(hass); // _hassProvider, _currentValue, the watermark's bounds
    this.#range.refresh(this._durationUnit);
    this.alert.refresh(this._durationUnit);
    this._configHelper.checkConfig();
    this.#entityCollection.refreshAll(this._durationUnit);

    if (!this.status.isAvailable) return;

    // The one theme that follows state (charging), not config.
    if (this.config.theme === 'battery_adaptive') this.#configureTheme();
    this.#deriveFromCurrentValue();
  }

  override refreshClock() {
    super.refreshClock();
    if (this.status.isAvailable) this.#deriveFromCurrentValue();
  }

  #deriveFromCurrentValue() {
    this.progress.update();
    this.peak.update();
    this.#theme.value =
      valueForThemes(this.progress.current, this.#theme.isCustomTheme, this.#theme.isBasedOnPercentage) ?? 0;
  }

  // ─── PRIVATE METHODS ──────────────────────────────────────────────────────

  override nextTickAt(now: number): number | null {
    return nextTickAt(now, {
      isActiveTimer: this._currentValue.isActiveTimer,
      reading: this._currentValue.reading,
      progress: this.progress.current,
      peakSeeded: this.peak.seeded,
      peakWindow: (this.config.peak_marker as { window?: unknown } | undefined)?.window,
      trendWindow: is.plainObject(this.config.trend_indicator) ? this.config.trend_indicator.window : undefined,
      stateTimestamps: () => this.#stateTimestamps(),
    });
  }

  // For the bar to move on its own; null for any other bar.
  timerRun(now: number): TimerRun | null {
    const { reading } = this._currentValue;
    if (reading.kind !== 'timer' || reading.state === HA_CONTEXT.entity.state.idle) return null;
    if (!this.status.isAvailable || !this.#hasGlidingFill) return null;
    const run = timerRun(now, { reading, progress: this.progress.current });
    return this.isRing && run && run.duration > MAX_RING_TIMER_MS ? null : run;
  }

  // A full-scale bar shows its value with a marker.
  get hasValueMarker(): boolean {
    return isFullScaleColorMode(this.config.bar_color_mode);
  }

  // A bar's segments jump to the value; the ring's are cut out of its arc.
  get #hasGlidingFill(): boolean {
    return !(this.isCenterZero || this.hasEntityCollection || (this.isSegmented && !this.isRing));
  }

  #stateTimestamps(): number[] {
    const entity = this.entity;
    if (!entity) return [];
    return (this._currentValue.stateContent ?? [])
      .filter((prop) => HA_CONTEXT.timestampProps.has(prop))
      .map((prop) => Date.parse(this._hassProvider.getEntityProp<string>(entity, prop)));
  }

  // On `set config`, and per refresh for battery_adaptive.
  #configureTheme() {
    this.#theme.configure({
      theme: this.resolvedTheme,
      customTheme: this.config.custom_theme,
      interpolate: this.config.interpolate,
    });
  }
}

class CardView extends ViewBase {
  override _configHelper = new CardConfigHelper();
}

class BadgeView extends ViewBase {
  override _configHelper = new BadgeConfigHelper();
}

class FeatureView extends ViewBase {
  override _configHelper = new FeatureConfigHelper();
}

export { ViewBase, CardView, BadgeView, FeatureView };
