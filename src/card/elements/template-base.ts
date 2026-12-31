import { META, CARD } from '../../utils/parameters.js';
import { is, textOf, toNumberOrNull } from '../../utils/common-checks.js';
import { ThemeManager } from '../color/theme-manager.js';
import { CardTemplateView, BadgeTemplateView, type TemplateView } from '../view/template.js';
import { HABase } from '../core/base.js';
import { applyBarColor } from '../core/core/bar-css.js';
import type { StructureType } from '../dom/structure.js';
import type { HomeAssistant } from '../../utils/hass-provider.js';
import type { LovelaceConfig } from '../../utils/types.js';
import { ProgressMath } from '../view/progress-math.js';
import { BadgeTemplateConfigHelper, TemplateConfigHelper } from '../config/config-helpers.js';
import { CARD_LAYOUT_METHODS } from './layout-methods.js';

/**
 * HABase subclass for Jinja-driven template cards. Unlike standard cards, all
 * display fields (name, secondary, icon, percent, badge, bar_effect) are
 * controlled via Jinja template subscriptions rather than entity state.
 *
 * Subclasses MAY override: - _structureType → which shape to render (e.g.
 * 'badge' for template badges) - _cardView → view instance (e.g.
 * BadgeTemplateView for template badges)
 *
 * @abstract
 * @extends HABase
 */
class EntityProgressTemplateBase extends HABase {
  static override _structureType: StructureType = 'template';
  // The picker's template stub ships a worked example (icon/name/secondary/
  // badge_*) on top of the shared type/entity pair.
  static override _stubExtras: Record<string, unknown> = CARD.config.stub.template;
  // TemplateView: the Badge subclass assigns its sibling BadgeTemplateView.
  override _cardView: TemplateView = new CardTemplateView();

  static override get _loggedMethods() {
    return [
      ...super._loggedMethods,
      '_updateWatermark',
      '_showIcon',
      '_renderName',
      '_renderSecondary',
      '_managePercent',
      '_pushTrend',
      '_validateProcessJinjaFields',
    ];
  }

  override connectedCallback() {
    super.connectedCallback(); // render, _updateDynamicElements, hass, watchWebSocket
    this._updateWatermark();
  }

  // An empty percent is never subscribed, yet 0% must still be painted: the
  // one synchronous fallback, re-checked on every setConfig.
  override setConfig(config: LovelaceConfig) {
    super.setConfig(config);
    if (!is.nonEmptyString(this._cardView.config.percent)) this._managePercent('');
  }

  override _handleHassUpdate() {
    this.refresh(); // refresh() → _cardView.refresh() → _showIcon() → _updateCSS()
    // Also the now() refresh HA pushes only once a minute (#127).
    this._manageAutoRefresh();
  }

  // The display is Jinja-pushed: the tick only resubscribes, so now()/utcnow()
  // re-evaluate (#127); refresh() would recompute nothing.
  override _onAutoRefreshTick() {
    this._jinjaSubscriptions.resubscribeAll();
  }

  // ─── CSS MANAGEMENT ───────────────────────────────────────────────────────

  override _updateCSS() {
    this._applyProgressCSS(null, this._barPaint);
    this._marks.watermarkCSS(this._cardView.watermark.resolved);
  }

  // ─── WATERMARK MANAGEMENT ─────────────────────────────────────────────────

  _updateWatermark() {
    if (!this._cardView.watermark.isSet) return;
    this._cardView.refresh(this.hass as HomeAssistant);
    this._marks.watermarkCSS(this._cardView.watermark.resolved);
  }

  // ─── ICON MANAGEMENT ──────────────────────────────────────────────────────

  override _showIcon(iconFromJinja: unknown = null) {
    const jinjaIconNotReady = this._cardView.config.icon !== undefined && iconFromJinja === null;
    if (jinjaIconNotReady) return;
    this._cardView.icon = iconFromJinja as string | null;
    super._showIcon();
  }

  // ─── JINJA TEMPLATE RENDERING - CUSTOMIZATION ─────────────────────────────

  override _getJinjaHandlers(content: unknown): Record<string, () => void> {
    const handlers: Record<string, () => void> = {
      ...this._baseJinjaHandlers(content),
      ...this._badgeJinjaHandlers(content),
      name: () => this._renderName(content),
      secondary: () => this._renderSecondary(content),
      icon: () => this._showIcon(content),
      percent: () => this._managePercent(content),
      ...this._watermarkJinjaHandlers(content),
      // Cached (not just written to CSS) so status_label.color_source: 'icon'
      // has something to read - see TemplateViewBase.setTemplateColorValue.
      color: () =>
        this._renderTemplateColor(
          content,
          (v) => this._cardView.setTemplateColorValue(v),
          (color) =>
            this._dom.setStyle(CARD.htmlStructure.card.element, CARD.style.dynamic.iconAndShape.color.var, color),
        ),
      bar_color: () =>
        this._renderTemplateColor(
          content,
          (v) => this._cardView.setTemplateBarColorValue(v),
          (color) => {
            applyBarColor({ view: this._cardView, dom: this._dom }, color);
            this._inkTexts(this._barPaint, null);
          },
        ),
    };
    // A theme wins over color/bar_color (as in ViewBase.iconColor): neither is
    // subscribed, rather than two subscriptions thrown away.
    if (this._cardView.config.theme) {
      delete handlers.color;
      delete handlers.bar_color;
    }
    return handlers;
  }

  // Shared by the color/bar_color handlers above - adapt, cache on
  // _cardView, write the CSS var, repaint the status label pill.
  _renderTemplateColor(content: unknown, cache: (v: string | null) => void, write: (color: string | null) => void) {
    const adapted = ThemeManager.adaptColor(content as string | null);
    cache(adapted);
    write(adapted);
    this._repaintStatusLabel();
  }

  _renderName(content: unknown) {
    this._dom.setHTML(CARD.htmlStructure.elements.nameMain.class, textOf(content).trim());
  }

  _renderSecondary(content: unknown) {
    this._renderSecondaryLines(content, (line) => line.trim());
  }

  _managePercent(percent: unknown) {
    // CF5 - issue (minor) resolved - a numeric string compared as text
    // in the trend; non-numeric results now show the error icon instead.
    const parsed = toNumberOrNull(percent);
    // Invalid or empty: the error icon, no trend sample, and 0% painted rather
    // than a frozen render. Unclamped: the trend wants the true delta.
    this._pushTrend(parsed ?? NaN);
    const value = parsed ?? 0;

    // CF5 - issue (major) resolved - a Jinja percent is unbounded: same clamp
    // as a min/max division (ProgressMath.clampPercent).
    const clamped = this._cardView.isCenterZero
      ? ProgressMath.clampCenteredPercent(value)
      : ProgressMath.clampPercent(value);

    // theme re-derives icon/bar color (and gradient) from this push. Unclamped:
    // ThemeManager already clamps to its own first/last zone.
    if (this._cardView.config.theme) this._cardView.setTemplateThemeValue(value);
    this._applyProgressCSS(clamped / 100, this._barPaint);
    // status_label's fallback color follows the theme this push may have moved.
    this._repaintStatusLabel();
  }

  // CF5 - issue (major) resolved - only real pushes record a sample: the
  // entity pass (_sampleTrend) has no entity view here. NaN: error, no sample.
  _pushTrend(percent: number) {
    if (!this._cardView.config.trend_indicator) return;
    this._applyTrendVisuals(Number.isNaN(percent) ? 'error' : this._cardView.trend.push(percent));
  }

  // ─── TEMPLATE PROCESSING ──────────────────────────────────────────────────

  override _validateProcessJinjaFields(): boolean {
    return Boolean(this.hass) && super._validateProcessJinjaFields();
  }
}

/**
 * HA CARD "entity-progress-card-template"
 *
 * @extends EntityProgressTemplateBase
 */
class EntityProgressTemplateCard extends EntityProgressTemplateBase {
  static override _baseClass: string = META.types.template.typeName;
  static configHelper = TemplateConfigHelper;

  static override get _loggedMethods() {
    return [...super._loggedMethods, ...CARD_LAYOUT_METHODS];
  }
}

/**
 * HA CARD "entity-progress-badge-template"
 *
 * @extends EntityProgressTemplateBase
 */
class EntityProgressTemplateBadge extends EntityProgressTemplateBase {
  static override _baseClass: string = META.types.badgeTemplate.typeName;
  static configHelper = BadgeTemplateConfigHelper;
  // A badge has no icon/name/secondary row - back to the bare stub.
  static override _stubExtras: Record<string, unknown> = {};
  static override _structureType: StructureType = 'badge';
  static override _hasInnerBadge = false;
  override _cardView: TemplateView = new BadgeTemplateView();

  override setConfig(config: LovelaceConfig) {
    super.setConfig(config);
    // One tick later, once HA's DOM update is done. CF5 - issue (minor)
    // resolved - via the ResourceManager: cancelled on cleanup, deduped by id.
    if (this.hass) this._resourceManager?.setTimeout(() => this.refresh(), 0, 'deferredRefresh');
  }
}

export { EntityProgressTemplateCard };
export { EntityProgressTemplateBadge };
