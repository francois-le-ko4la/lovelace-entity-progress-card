import { HA_CONTEXT, CARD, CARD_CONTEXT, TEXT_HIDE_GROUP } from '../../utils/parameters.js';
import { type LovelaceConfig, type Config } from '../../utils/types.js';
import { is } from '../../utils/common-checks.js';
import {
  densityForcedHide,
  BAR_AROUND_ICON,
  HAS_EFFECT,
  isUpright,
  contentOrderKey,
  OWN_TRIGGER_ANIMATIONS,
} from '../config/schema.js';
import { traceInstance } from '../../utils/log.js';
import { resolveDurationUnit } from '../../utils/display-defaults.js';
import { ProgressMath } from './progress-math.js';
import { ThemeManager } from '../color/theme-manager.js';
import { type DivergingGradients } from '../color/diverging-gradient.js';
import { JinjaState } from './jinja-state.js';
import { EntityHelper } from '../values/entity-helper.js';
import { TrendView } from './trend-view.js';
import { GridLayout } from './core/grid-layout.js';
import { AlertView } from './alert-view.js';
import { IconAnimationView } from './icon-animation-view.js';
import { WatermarkView, type WatermarkConfig, type WatermarkSide } from './watermark-view.js';
import { HassProviderSingleton, type HomeAssistant } from '../../utils/hass-provider.js';
import { nextOnGrid } from '../../utils/clock.js';
import { BaseConfigHelper, type ActionBag } from '../config/config-helpers.js';

// What a card shows, read off config and state. Subclasses: ViewBase (Card,
// Badge, Feature) and the template views.
abstract class ViewCore<E = unknown> {
  _hassProvider = HassProviderSingleton.getInstance();
  // `declare`: ViewCore is never instantiated, every subclass assigns its own.
  declare _configHelper: BaseConfigHelper;
  _currentValue = new EntityHelper();
  // Numbers pushed for min/max, alert above/below and watermark low/high.
  // Template writes the watermark pair too.
  readonly jinjaState = new JinjaState();
  readonly watermark = new WatermarkView({
    config: () => this.config?.watermark as WatermarkConfig | undefined,
    jinjaState: this.jinjaState,
    toPos: () => this._markToPos(),
  });
  readonly alert = new AlertView({
    config: () => this.config?.alert_when,
    jinjaState: this.jinjaState,
    reading: () => (this.entityView ? this._currentValue : null),
  });
  readonly trend = new TrendView(() => this.config);
  readonly grid = new GridLayout(() => ({
    config: this.config,
    isHidden: (component) => this.hasComponentHiddenFlag(component),
    isRing: this.isRing,
    contentOrder: this.contentOrder,
  }));
  readonly iconAnimation = new IconAnimationView({
    config: () => this.config?.icon_animation,
    jinjaState: this.jinjaState,
    isTriggered: (effect) => this.#isTriggered(effect),
  });

  constructor() {
    traceInstance('ViewCore', CARD_CONTEXT.debug.instances);
  }

  // ─── PUBLIC GETTERS / SETTERS ─────────────────────────────────────────────

  set config(config: LovelaceConfig) {
    if (!config) {
      throw new Error(CARD.config.configError);
    }

    this._configHelper.config = config;
    this.jinjaState.resetCommon();
    this.jinjaState.resetAlert();
    this._bindEntity();
    // jinja mode is fed by the template subscription, not the entity helper -
    // see WatermarkView.apply.
    this.watermark.apply();
    this.jinjaState.resetHideAndIcon();
  }

  get config(): Config {
    return this._configHelper.config;
  }

  // Vertical fill, mirrored: bar-css flips the gradients' direction.
  get isDownBar(): boolean {
    return this.isVerticalBar && this.config.bar_orientation === 'down';
  }

  get isVerticalBar(): boolean {
    return isUpright(this.config) && HAS_EFFECT.barOrientationUp(this.config);
  }

  // Per config, not per hass update: secondaryInfoMain reads it on each one.
  #contentOrder: { config: Config; key: string | undefined } | null = null;

  get contentOrder(): string | undefined {
    const { config } = this;
    if (this.#contentOrder?.config !== config) this.#contentOrder = { config, key: contentOrderKey(config) };
    return this.#contentOrder.key;
  }

  // An order of its own: one leaf per token, each text in a slot of its own.
  get isContentOrdered(): boolean {
    return this.contentOrder !== undefined;
  }

  // The one rule: the bar's class, structure, clamp and recenter all read it.
  get isCenterZero(): boolean {
    return this.config.centerZero.enabled;
  }

  // bar_position: icon - the bar is the ring around the icon.
  get isRing(): boolean {
    return this.config.bar_position === BAR_AROUND_ICON;
  }

  // When bar_segments renders real cells: buildSegmentCells and the
  // gradients both read this one rule.
  get isSegmented(): boolean {
    return is.number(this.config.bar_segments) && this.config.bar_segments >= 2;
  }

  _bindEntity() {
    const { entity } = this.config;
    this._currentValue = new EntityHelper();
    if (is.string(entity)) this._currentValue.entityId = entity;
    this._currentValue.durationUnit = resolveDurationUnit(this.config.unit);
    this._currentValue.stateContent = this._configHelper.stateContent;
  }

  // The unit every duration bound follows: the main entity's, once refreshed.
  get _durationUnit(): string | null {
    return this._currentValue.isDuration ? this._currentValue.unit : null;
  }

  refresh(hass: HomeAssistant) {
    this._hassProvider.hass = hass;
    this._currentValue.refresh();
    this.watermark.refresh(this._durationUnit);
  }

  // The tick's refresh: hass is still the one refresh() read, only time moved.
  refreshClock() {
    this._currentValue.refresh();
  }

  get entity(): string | null {
    return this.config?.entity ?? null;
  }

  // The entity pipeline (peak marker, trend, badge, messages), null on a
  // template view that has none.
  readonly entityView: E | null = null;

  // Next to readsSameDevice: the two effects that read the device.
  #isTriggered(effect: string): boolean {
    if (effect === 'washing_machine') return this._currentValue.isWashingMachineActive;
    if (effect === 'battery_charging') return this._currentValue.isBatteryCharging;
    return this._currentValue.isActive;
  }

  // The detections that read a status entity on the card's device instead of
  // its own entity (device-probes.ts): the ChangeTracker watches those too.
  get readsSameDevice(): boolean {
    const { effect, hasJinja } = this.iconAnimation;
    const animationReadsDevice = !hasJinja && effect !== null && OWN_TRIGGER_ANIMATIONS.includes(effect);
    return animationReadsDevice || this.config?.theme === 'battery_adaptive';
  }

  // When the local tick next fires, null for never: a template only ticks on
  // fast_refresh.
  nextTickAt(now: number): number | null {
    return this.config?.fast_refresh ? nextOnGrid(now, 0, 1000) : null;
  }

  // The HA state color, else Tile's default: blue if active, else grey.
  _entityDefaultColor(): string {
    const { default: active, inactive } = CARD.style.color;
    return this._currentValue.defaultColor || (this._currentValue.isStateActive ? active : inactive);
  }

  // hui-tile-card _computeStateColor: `color` shows only while active.
  _tileColor(color: string | null = null): string | null {
    if (color && this._currentValue.isStateActive) return ThemeManager.adaptColor(color);
    return color ? CARD.style.color.inactive : ThemeManager.adaptColor(this._entityDefaultColor());
  }

  _getEntityColor(): string | null {
    return this._currentValue.isMissing ? CARD.style.color.notFound : this._tileColor();
  }

  abstract readonly icon: string | null;

  abstract get barColor(): string | null;

  abstract get iconColor(): string | null;

  abstract get colorGradient(): string | null;

  // center_zero's two arms; null off center_zero.
  abstract get divergingGradient(): DivergingGradients | null;

  get hasClickableIcon(): boolean {
    return ViewCore.#hasAction(this._configHelper.action.icon);
  }

  get hasClickableCard(): boolean {
    return ViewCore.#hasAction(this._configHelper.action.card);
  }

  get hasReversedSecondaryInfoRow(): boolean {
    return HAS_EFFECT.reverseSecondaryInfoRow(this.config) && Boolean(this.config.reverse_secondary_info_row);
  }

  // The shape signals a clickable icon - which domains get one by default is
  // decided in schema.ts's applyIconTapActionDefaultRule, not re-derived here -
  // or, under bar_position: background, keeps the icon out of the fill.
  get hasVisibleShape(): boolean {
    return this.config.force_circular_background || this._hasInteractiveShape || this.hasBackgroundOnlyShape;
  }

  // The disc nobody asked for: the fill covers the whole card and the icon
  // carries its color, so the disc is what keeps the two apart.
  get hasBackgroundOnlyShape(): boolean {
    return (
      this.config.bar_position === 'background' && !this.config.force_circular_background && !this._hasInteractiveShape
    );
  }

  get _hasInteractiveShape(): boolean {
    return this._configHelper.action.icon.tap !== HA_CONTEXT.actions.none.action;
  }

  get barEffectsEnabled(): boolean {
    return this.config.bar_effect !== undefined;
  }

  // Template has no min/max to project onto, so `as` is moot; center_zero still
  // needs percent's 50 + value/2 recenter or a mark lands in the wrong half.
  _markToPos(): (value: number | null, side: WatermarkSide) => number {
    const { isCenterZero } = this;
    return (value) => ProgressMath.recenter(value ?? 0, isCenterZero);
  }

  // battery_adaptive, never seen by ThemeManager: li-ion health favors
  // mid-range while charging; once unplugged only running out matters.
  static #BATTERY_ADAPTIVE_THEMES = { charging: 'critical_when_extreme', discharging: 'critical_when_low' };

  get resolvedTheme(): string | undefined {
    const theme = this.config.theme;
    if (theme !== 'battery_adaptive') return theme;
    return ViewCore.#BATTERY_ADAPTIVE_THEMES[this._currentValue.isBatteryCharging ? 'charging' : 'discharging'];
  }

  // epb-icon-charge's clip-path fits mdi:battery; the charging/bluetooth
  // variants shift the outline, so the CSS offsets the wipe.
  get isBatteryIconShifted(): boolean {
    const icon =
      this.config.icon || this._hassProvider.getEntityProp(this.entity as string, HA_CONTEXT.attributes.icon);
    return is.nonEmptyString(icon) && /-charging-|-bluetooth$/i.test(icon);
  }

  // A Jinja `hide` can flip on any push, so its components stay in the DOM;
  // a static one is settled at setConfig and never built.
  isStaticallyHidden(component: string): boolean {
    return (
      this.jinjaState.forcedHide.has(component) ||
      (!is.jinja(this.config?.hide) && this.hasComponentHiddenFlag(component))
    );
  }

  hasComponentHiddenFlag(component: string): boolean {
    if (this.jinjaState.forcedHide.has(component)) return true;
    if (densityForcedHide(this.config ?? {}).includes(component)) return true;
    if (this.jinjaState.resolvedHide) return this.jinjaState.resolvedHide.has(component);
    return is.array(this.config?.hide) && this.config.hide.some((target) => target === component);
  }

  // A text goes with its own target, and ordered with its group's too: blanked,
  // not classed, so :empty drops the leaf and its " · ".
  isTextHidden(token: string): boolean {
    return (
      this.hasComponentHiddenFlag(token) ||
      (this.isContentOrdered && this.hasComponentHiddenFlag(TEXT_HIDE_GROUP[token]))
    );
  }

  // Takes the whole bag: tap/hold/doubleTap is the shape _configHelper.action
  // already hands out, so neither caller re-enumerates the three keys.
  static #hasAction(actions: ActionBag): boolean {
    return Object.values(actions).some((action) => action !== HA_CONTEXT.actions.none.action);
  }
}

export { ViewCore };
