import { META, CARD } from '../../utils/parameters.js';
import { CardView, BadgeView, type ViewBase } from '../view/base.js';
import { HABase } from '../core/base.js';
import type { HomeAssistant } from '../../utils/hass-provider.js';
import type { Config } from '../../utils/types.js';
import { jinjaOf } from '../config/schema.js';
import { BadgeConfigHelper, CardConfigHelper } from '../config/config-helpers.js';
import { CARD_LAYOUT_METHODS } from './layout-methods.js';

/**
 * Represents the base class for all standard cards:
 *  - EntityProgressCardBase / "entity-progress-card"
 *  - EntityProgressBadge / "entity-progress-badge"
 *
 * @extends HABase
 */
class EntityProgressCardBase extends HABase {
  // Card and Badge always assign a CardView/BadgeView, never a template view.
  declare _cardView: ViewBase;
  static _hiddenComponents: { label: string; class?: string }[] = [
    ...super._hiddenComponents,
    CARD.style.dynamic.hiddenComponent.value,
  ];

  static get _loggedMethods() {
    return [...super._loggedMethods, '_getStandardFields', '_renderCustomInfo', '_renderNameInfo'];
  }

  _handleHassUpdate() {
    this.refresh();
    this._manageAutoRefresh();
    this._seedTrendHistoryOnce();
    this._seedPeakMarkerHistoryOnce();
  }

  // trend_indicator.window, Card only; HACore owns the once-per-signature
  // contract.
  _seedTrendHistoryOnce() {
    this._seedFromHistory('trend_indicator', this._cardView.config.trend_indicator, (points) => {
      this._cardView.trend.seed(points.map((p) => ({ t: p.t, percent: this._cardView.progress.percentFor(p.value) })));
      // Same repaint peak_marker's own seeding does: nothing else runs between
      // here and the entity's next state change.
      this._sampleTrend();
    });
  }

  // HACore's tick plus the value text. immediate: the countdown jumps each
  // second, off RAF's frame timing.
  _onAutoRefreshTick() {
    super._onAutoRefreshTick();
    this._processStandardFields(true);
  }

  // ─── CSS - CUSTOMIZATION ──────────────────────────────────────────────────
  // The entity's own fault, not Jinja-driven: HABase's static layer.
  get _staticStyle(): Map<string, boolean> {
    return new Map([
      ...super._staticStyle,
      [CARD.style.dynamic.secondaryInfoError, this._cardView.status.fault !== null],
    ]);
  }

  // ─── STD FIELDS PROCESSING - CUSTOMIZATION ────────────────────────────────
  static _getStandardFields(cardView: ViewBase): { className: string; value: string | null }[] {
    return [
      {
        className: CARD.htmlStructure.elements.nameMain.class,
        value: cardView.nameText,
      },
      {
        className: CARD.htmlStructure.elements.secondaryInfoMain.class,
        value: cardView.secondaryInfoMain,
      },
      {
        className: CARD.htmlStructure.elements.secondaryInfoState.class,
        value: cardView.stateContentText,
      },
    ];
  }

  // ─── JINJA TEMPLATE RENDERING - CUSTOMIZATION ─────────────────────────────
  // min/max and alert_when.above/below: Card-only, not in the template schema.
  _getJinjaHandlers(content: unknown): Record<string, () => void> {
    const base = this._baseJinjaHandlers(content);
    // min/max feed the progress, the bar CSS and the "45%" label. Not
    // refresh(): it re-runs the whole Jinja scan on every push.
    const repaintRange = () => {
      this._cardView.refresh(this.hass as HomeAssistant);
      this._updateCSS();
      this._processStandardFields();
    };
    // alert.isActive feeds only the alert classes.
    const repaintAlert = () => this._applyAlertClasses();
    return {
      ...base,
      hide: () => {
        base.hide();
        this.#repaintHideableTexts();
      },
      ...this._badgeJinjaHandlers(content),
      custom_info: () => this._renderCustomInfo(content),
      name_info: () => this._renderNameInfo(content),
      ...this._rangeJinjaHandlers(content, repaintRange),
      ...this._watermarkJinjaHandlers(content),
      'alert_when.above': () =>
        this._applyJinjaNumber(content, (c: Config) => jinjaOf(c.alert_when?.above), 'alertAbove', repaintAlert),
      'alert_when.below': () =>
        this._applyJinjaNumber(content, (c: Config) => jinjaOf(c.alert_when?.below), 'alertBelow', repaintAlert),
    };
  }

  // Trimmed, no spacer: the " · " between two texts is CSS's, and :empty must
  // see a blank one as empty.
  _renderCustomInfo(content: unknown) {
    this.#texts.custom_info = content;
    const hidden = this._cardView.isTextHidden(CARD.style.dynamic.hiddenComponent.info.label);
    this._renderSecondaryLines(hidden ? '' : content, (line) => line.trim());
  }

  _renderNameInfo(content: unknown) {
    this.#texts.name_info = content;
    const hidden = this._cardView.isTextHidden(CARD.style.dynamic.hiddenComponent.name_info.label);
    this._dom.setHTML(CARD.htmlStructure.elements.nameExtra.class, hidden ? '' : String(content).trim());
  }

  // A Jinja hide can change after the texts it hides were pushed.
  #texts: { custom_info?: unknown; name_info?: unknown } = {};

  #repaintHideableTexts() {
    const { custom_info: customInfo, name_info: nameInfo } = this.#texts;
    if (customInfo !== undefined && this._cardView.config.custom_info) this._renderCustomInfo(customInfo);
    if (nameInfo !== undefined && this._cardView.config.name_info) this._renderNameInfo(nameInfo);
    this._processStandardFields();
  }
}

/**
 * HA CARD "entity-progress-card"
 *
 * @extends EntityProgressCardBase
 */
class EntityProgressCard extends EntityProgressCardBase {
  _cardView = new CardView();
  static _baseClass: string = META.types.card.typeName;
  static configHelper = CardConfigHelper;

  // ─── STATIC METHODS ───────────────────────────────────────────────────────

  static get _loggedMethods() {
    return [...super._loggedMethods, ...CARD_LAYOUT_METHODS];
  }
}

/**
 * HA CARD "entity-progress-badge"
 *
 * @extends EntityProgressCardBase
 */
class EntityProgressBadge extends EntityProgressCardBase {
  _cardView = new BadgeView();
  static _baseClass: string = META.types.badge.typeName;
  static configHelper = BadgeConfigHelper;
  static _structureType = 'badge';
  static _hasInnerBadge = false;

  // Re-applied on every refresh, unlike hidden components (render only): the
  // view hides the bar while the entity is missing.
  get _staticStyle(): Map<string, boolean> {
    const { progress_bar: bar } = CARD.style.dynamic.hiddenComponent;
    return new Map([...super._staticStyle, [bar.class, this._cardView.hasComponentHiddenFlag(bar.label)]]);
  }
}

export { EntityProgressCard };
export { EntityProgressBadge };
