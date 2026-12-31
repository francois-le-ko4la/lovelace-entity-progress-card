import { META, suffixedName, HA_CONTEXT, CARD } from '../../utils/parameters.js';
import { is, assertDefined, textOf } from '../../utils/common-checks.js';
import type { HomeAssistant } from '../../utils/hass-provider.js';
import type { ViewCore } from '../view/core.js';
import type { ViewBase } from '../view/base.js';
import {
  statusLabelObj,
  BAR_POSITIONS,
  TEXT_EFFECTS,
  BAR_AROUND_ICON,
  ICON_ANIMATIONS,
  contentShape,
  contentHoldsBar,
  contentHostsBar,
  hasOverlayRow,
} from '../config/schema.js';
import { ActionHelper, type CacheValue } from '../dom/dom-helpers.js';
import { StatusLabel } from '../dom/status-label.js';
import { BadgeIcon } from '../dom/badge-icon.js';
import { IconManager } from './base/icon-manager.js';
import { Alert } from '../dom/alert.js';
import { CardMessage, type Message } from '../dom/card-message.js';
import type { DomKey, StandardField } from '../dom/dom-keys.js';
import type { LovelaceConfig } from '../../utils/types.js';
import type { StructureOptions, StructureType } from '../dom/structure.js';
import { gridOptionsOf } from './base/layout.js';
import { splitAtFirstBreak } from './base/split-break.js';
import { HACore } from './core.js';
import { JINJA_NUMBER_KEY } from '../view/jinja-state.js';

// Shared by every instance, never mutated: not rebuilt per card.
const TREND_ICONS: Record<string, string> = {
  up: HA_CONTEXT.icons.chevronUpBox,
  down: HA_CONTEXT.icons.chevronDownBox,
  flat: HA_CONTEXT.icons.equalBox,
  error: HA_CONTEXT.icons.progressQuestion,
};

const ICON_ANIMATION_CLASSES = ICON_ANIMATIONS.map((name) => [name, `icon-anim-${name.replace('_', '-')}`] as const);

// bar_ring.gap is capped so a sliver of arc always remains.
const RING_MAX_GAP = 330;

/**
 * Extends HACore with entity rendering: icon, badge, shape, trend, hidden
 * components, standard fields, and Jinja badge handlers.
 *
 * Subclasses MAY override: - _updateCSS() → HACore's entity-driven bar
 * repaint (Template swaps in its own Jinja-driven one) - _buildStyle() → CSS
 * class pipeline (calls super, then adds entity-specific classes) -
 * _updateDynamicElements() → DOM update orchestration (icon, badge, shape,
 * trend, CSS, Jinja) - _getStandardFields() → static — returns
 * [{className, value}] for text fields to render - _hiddenComponents → static
 * — extend the array to add card-type-specific hide targets
 *
 * @abstract
 * @extends HACore
 */

class HABase extends HACore {
  static override _baseClass: string = META.types.card.typeName;
  static override _structureType: StructureType = 'card';
  static _hiddenComponents: { label: string; class?: string }[] = [
    CARD.style.dynamic.hiddenComponent.icon,
    CARD.style.dynamic.hiddenComponent.name,
    CARD.style.dynamic.hiddenComponent.secondary_info,
    CARD.style.dynamic.hiddenComponent.progress_bar,
  ];
  // `declare`: every HABase subclass assigns its own real view (Card/Badge
  // for card types, CardTemplateView/BadgeTemplateView for template ones).
  declare _cardView: ViewCore<ViewBase>;
  // _actionHelper itself inherited from HACore (nullable there) - always
  // assigned unconditionally in the constructor below, for every HABase
  // instance.
  readonly #badgeIcon = new BadgeIcon(() => this._dom);
  readonly #iconManager = new IconManager({
    dom: () => this._dom,
    hass: () => this.hass,
    isConnected: () => this.isConnected,
    log: () => this._log,
    awaitHass: (ready) => this._changeTracker.awaitHass(ready),
  });
  readonly #message = new CardMessage({
    shadow: () => this._shadow,
    hass: () => this.hass,
    isPreview: () => this._isPreview,
    badgeConfig: () => (this._isBadge ? this._givenConfig : null),
  });
  readonly #statusLabel = new StatusLabel(
    () => this._dom,
    () => this._cardView,
    () => this._retryColors(),
  );
  readonly #alert = new Alert({
    view: () => this._cardView,
    dom: () => this._dom,
    toggleClasses: (style) => this._toggleClasses(style),
    statusLabel: this.#statusLabel,
    resources: () => this._resourceManager,
  });
  #appliedIconAnimation: string | null = null;
  #isStarting = false;
  // What replaces the card.
  #blocking: Message | null = null;
  #onMessageChange: (() => void) | null = null;

  // ─── LIFECYCLE METHODS ────────────────────────────────────────────────────

  static override get _loggedMethods() {
    return [
      ...super._loggedMethods,
      '_showIcon',
      '_showBadge',
      '_manageShape',
      '_sampleTrend',
      '_addBaseClasses',
      '_addBaseParameter',
      '_applyConditionalClasses',
      '_applyStaticClasses',
      '_applyStateClasses',
      '_applyIconAnimationClasses',
      '_applyAlertClasses',
      '_handleHiddenComponents',
      '_manageErrorMessage',
      '_renderBadgeIcon',
      '_renderBadgeColor',
      '_renderIconAnimationWhen',
      '_processStandardFields',
    ];
  }

  constructor() {
    super();
    // hui-error-badge opens its own dialog on a tap.
    this._actionHelper = new ActionHelper(this, () => this._isBadge && this.#message.isShown);
  }

  // Badge/status_label caches reset here since they live on HABase (shared
  // by Card/Badge/Feature/Template), not ViewCore's own `set config`.
  override setConfig(config: LovelaceConfig) {
    super.setConfig(config);
    this.#badgeIcon.reset();
    this.#statusLabel.clearStatus();
  }

  override connectedCallback() {
    super.connectedCallback(); // render, _updateDynamicElements, watchWebSocket
    // Always assigned unconditionally in the constructor above, for every
    // HABase instance - assertDefined throws instead of masking a broken
    // invariant the way a non-null assertion (!) would.
    assertDefined(this._actionHelper, 'HABase.connectedCallback: _actionHelper not assigned').init(
      this._cardView.config,
      this.hasDisabledIconTap,
    );
    // render() also runs from setConfig, before HA inserts the card - and the
    // status pill's color goes through getComputedStyle, which reads nothing
    // on a detached element, leaving the pill on its grey CSS fallback.
    // Repainted here, now that there is a document to measure against. Only
    // this layer needs it: the rest is pure CSS or driven by a later push.
    this._applyAlertClasses();
  }

  // custom-card-helpers' own LovelaceCard interface types this as
  // `number | Promise<number>` - async here aligns with that contract (and,
  // as with getStubConfig, turns any future throw into a rejected promise
  // instead of a synchronous exception during HA's own layout pass over
  // every card on a dashboard).
  // Badge/Feature are sized by HA itself (--ha-badge-size, --feature-height) -
  // the three sizing hooks below only apply to the two full-card types.
  get #isSizeableCard(): boolean {
    return [META.types.card.typeName, META.types.template.typeName].includes(this.baseClass);
  }

  // eslint-disable-next-line require-await -- HA contract. skipcq: JS-0116
  async getCardSize(): Promise<number | undefined> {
    if (!this.#isSizeableCard) return undefined;
    const cardSize = this._cardView.grid.size;
    this._log?.debug('getCardSize: ', cardSize);
    return cardSize;
  }

  // Kept for HA < 2024.11 (hui-card.ts falls back to this, migrated through
  // migrateLayoutToGridOptions, when getGridOptions isn't implemented -
  // mirrors how lovelace-mushroom's MushroomBaseCard keeps both).
  getLayoutOptions() {
    if (!this.#isSizeableCard) return undefined;
    const cardLayoutOptions = this._cardView.grid.layoutOptions;
    this._log?.debug('getLayoutOptions: ', cardLayoutOptions);
    return cardLayoutOptions;
  }

  // Current HA API (2024.11+): same numbers as getLayoutOptions, expressed on
  // the 12-column grid instead of the older 4-column one - see
  // CARD.layout.gridColumnMultiplier.
  getGridOptions() {
    if (!this.#isSizeableCard) return undefined;
    const errorSize = this.#message.gridOptions;
    if (errorSize) return errorSize;
    const gridOptions = gridOptionsOf(this._cardView);
    this._log?.debug('getGridOptions: ', gridOptions);
    return gridOptions;
  }

  // ─── PUBLIC API METHODS ───────────────────────────────────────────────────

  override refresh() {
    this._cardView.refresh(this.hass as HomeAssistant);
    if (this._manageErrorMessage()) return;
    // Detached (before HA inserts it, or a hidden conditional card): the view
    // and grid size stay current, the DOM is painted once on connect.
    if (!this.isConnected) return;
    this._updateDynamicElements();
  }

  override reset() {
    super.reset(); // #isRendered, _dom.destroy(), shadowRoot.innerHTML
    this.#iconManager.reset();
    this.#statusLabel.forgetPaint();
  }

  // ─── ERROR MESSAGE MANAGEMENT ─────────────────────────────────────────────

  // A card replaced by a message renders no Jinja.
  override _validateProcessJinjaFields(): boolean {
    return super._validateProcessJinjaFields() && !this.#message.isShown;
  }

  // For a Multi, which says it once for all its rows. Called before setConfig.
  watchMessage(onChange: () => void): void {
    this.#onMessageChange = onChange;
  }

  get blockingMessage(): Message | null {
    return this.#blocking;
  }

  // Replaced by the message shown while HA loads.
  get isStarting(): boolean {
    return this.#isStarting;
  }

  _manageErrorMessage(): boolean {
    const message = this.#message.starting();
    const starting = message && this.#isAwaitingEntity ? message : null;
    const msg = starting ?? this.#blockingMessage();
    const hasChanged = this.#blocking?.content !== msg?.content;
    this.#isStarting = starting !== null;
    this.#blocking = msg;
    if (msg) {
      this.#message.show(msg);
      this._jinjaSubscriptions.unsubscribeAll();
      if (hasChanged) this.#onMessageChange?.();
      return true;
    }
    // The message replaced the card: an entity found again (HA was starting,
    // an integration reloaded) gets its card back without a setConfig.
    if (this.#message.clear()) {
      this.reset();
      this.render();
    }
    if (hasChanged) this.#onMessageChange?.();
    return false;
  }

  override _onEntitiesRead() {
    if (this._hassProvider.startingMessage && this.#isAwaitingEntity) this.refresh();
  }

  // An entity HA has not loaded yet: the card's own, an option's or one its
  // templates read.
  get #isAwaitingEntity(): boolean {
    const { hass } = this;
    if (!hass) return false;
    const own = textOf(this._givenConfig?.entity);
    if (own && !hass.states?.[own]) return true;
    if (this._cardView.entityView?.msg?.isEntityMissing) return true;
    return this._jinjaSubscriptions.entitiesRead.some((entityId) => !hass.states?.[entityId]);
  }

  // The ID as written: the schema drops a malformed one (`nope`), one more
  // missing entity for Tile. None at all is missing for HA's entity badge only;
  // Tile refuses the config.
  get #isEntityMissing(): boolean {
    const entityId = textOf(this._givenConfig?.entity);
    if (!entityId) return this._isBadge;
    return Boolean(this.hass) && !this.hass?.states?.[entityId];
  }

  // As Tile: a missing entity replaces the card, unavailable/unknown still draw
  // it. A badge names a missing min/max entity itself.
  #blockingMessage(): Message | null {
    const view = this._cardView.entityView;
    if (!view) return null;
    if (this.#isEntityMissing) return this.#message.entityNotFound(textOf(this._givenConfig?.entity));
    const { status, msg } = view;
    if (!msg) return null;
    const isNotFound = status.isNotFound && !this._isBadge;
    const isBlocking =
      is.nullish(this._cardView.entity) || isNotFound || (status.isAvailable && !view.hasValidatedConfig);
    return isBlocking ? msg : null;
  }

  // ─── CARD BUILDING ────────────────────────────────────────────────────────

  override get _structureOptions(): StructureOptions {
    return {
      ...super._structureOptions,
      layout: this._cardView.config.layout,
      barSingleLine: hasOverlayRow(this._cardView.config),
      trendIndicator: Boolean(this._cardView.config.trend_indicator),
      // A jinja push can return highlight: 'label' even off static config.
      hasLabel:
        is.nonEmptyString(statusLabelObj(this._cardView.config.status_label).jinja) ||
        this._cardView.config.alert_when?.highlight === 'label' ||
        this._cardView.alert.hasJinja,
      multiline: Boolean(this._cardView.config.multiline),
      hideIcon: this._cardView.isStaticallyHidden(CARD.style.dynamic.hiddenComponent.icon.label),
      hideName: this._cardView.isStaticallyHidden(CARD.style.dynamic.hiddenComponent.name.label),
      singleLine: this._cardView.config.density === 'single_line' && contentHoldsBar(this._cardView.config),
      hideSecondaryInfo: this._cardView.isStaticallyHidden(CARD.style.dynamic.hiddenComponent.secondary_info.label),
      contentOrder: this._cardView.contentOrder,
      contentShape: contentShape(this._cardView.config),
    };
  }

  override _buildStyle() {
    super._buildStyle(); // base classes, watermark and peak marks, bar effect
    this._addBaseParameter();
    this._applyConditionalClasses();
    this._handleHiddenComponents();
  }

  override get _baseClassStyle(): Map<string, boolean> {
    const config = this._cardView.config;
    return new Map([
      ...super._baseClassStyle,
      ['progress-badge', this._isBadge],
      ...BAR_POSITIONS.map((position): [string, boolean] => [
        position === BAR_AROUND_ICON ? CARD.style.dynamic.barAroundIcon : position,
        config.bar_position === position,
      ]),
      ['row-reverse', this._cardView.hasReversedSecondaryInfoRow],
      // A pinned bar makes the text the flexible half - the CSS can't branch
      // on a variable being set, so the config says it here.
      ['bar-max-width', Boolean(config.bar_max_width)],
      ...TEXT_EFFECTS.filter((effect) => effect !== 'none').map((effect): [string, boolean] => [
        `text-effect-${effect}`,
        config.text_effect === effect,
      ]),
      ['label-left', statusLabelObj(config.status_label).position === 'left'],
      ['label-small', statusLabelObj(config.status_label).size === 'small'],
    ]);
  }

  _addBaseParameter() {
    const cardKey = CARD.htmlStructure.card.element;
    const config = this._cardView.config;

    // On a badge, `min_width: N%` is redefined as N% of the default badge
    // width (var(--ha-badge-size, 130px)), not the CSS % (% of the parent,
    // which overflows past 100% - see issue #124). Cards/templates keep the
    // standard CSS %, and any non-% value passes through unchanged.
    const isBadge = this._isBadge;
    const minWidth =
      isBadge && is.string(config.min_width) && /^\s*-?[\d.]+%\s*$/.test(config.min_width)
        ? `calc(${parseFloat(config.min_width) / 100} * var(--ha-badge-size, 130px))`
        : config.min_width;

    (
      [
        [this._cardView.hasReversedSecondaryInfoRow, CARD.style.dynamic.card.infoRowReverse.var, 'row-reverse'],
        [config.min_width, CARD.style.dynamic.card.minWidth.var, minWidth],
        [config.height, CARD.style.dynamic.card.height.var, config.height],
        [config.bar_max_width, CARD.style.dynamic.progressBar.maxWidth.var, config.bar_max_width],
        // issue #133 - badges have their own height model (--ha-badge-size),
        // card/template-only. Just the row count - the actual row-height
        // math lives in CSS (styles.ts's --current-card-height reads this
        // same var), set unconditionally so it can't go stale without a full
        // re-render. See GridLayout.minRows, the source of truth this and
        // getGridOptions both read.
        [!isBadge, CARD.style.dynamic.card.minGridRows.var, this._cardView.grid.minRows],
      ] as [unknown, string, CacheValue][]
    ).forEach(([condition, prop, value]) => {
      if (condition) this._dom.setStyle(cardKey, prop, value);
    });
    this.#applyRingGeometry(cardKey);
  }

  // bar_ring: the arc left after the gap, as a ratio of the circle (styles.ts);
  // an unset ring removes its vars. Under center_zero, `start` places the zero.
  #applyRingGeometry(cardKey: DomKey) {
    const { start = 0, gap = 0, softness } = this._cardView.config.bar_ring ?? {};
    const openArc = Math.min(Math.max(gap, 0), RING_MAX_GAP);
    const { isRing, isSegmented, isCenterZero, config } = this._cardView;
    const arcStart = isCenterZero ? start - (360 - openArc) / 2 : start;
    const segments = (config.bar_segments as number) * (isCenterZero ? 2 : 1);
    const { ring } = CARD.style.dynamic;
    const vars: [string, CacheValue, boolean][] = [
      [ring.segments.var, segments, isRing && isSegmented],
      [ring.start.var, `${arcStart}deg`, arcStart !== 0],
      [ring.axis.var, `${start}deg`, start !== 0],
      [ring.spanRatio.var, 1 - openArc / 360, openArc > 0],
      [ring.softness.var, `${Math.max(softness ?? 0, 0)}px`, softness !== undefined],
    ];
    vars.forEach(([prop, value, isSet]) => this._dom.setOrRemoveStyle(cardKey, prop, isSet ? value : null));
  }

  // Config only: applied at render, never re-walked on a hass update.
  get _staticStyle(): Map<string, boolean> {
    return new Map([
      [CARD.style.dynamic.clickable.card, this._cardView.hasClickableCard],
      [CARD.style.dynamic.clickable.icon, this._cardView.hasClickableIcon && !this.hasDisabledIconTap],
      [CARD.style.dynamic.frameless, this._cardView.config.frameless ?? false],
      [CARD.style.dynamic.marginless, this._cardView.config.marginless ?? false],
      // One card-level flag every ancestor needing to relax its single-line
      // assumptions reads via a plain descendant selector - not :has()
      // re-derived at each level, which only fixed one ancestor at a time.
      ['info-multiline', Boolean(this._cardView.config.multiline)],
    ]);
  }

  get _iconAnimationStyle(): Map<string, boolean> {
    const running = this._cardView.iconAnimation.active;
    return new Map<string, boolean>([
      ...ICON_ANIMATION_CLASSES.map(([name, className]): [string, boolean] => [className, running === name]),
      ['icon-anim-battery-charging-shifted', this.#isChargingShifted(running)],
    ]);
  }

  // Created once, the first time ping runs: no node on other icons.
  #addIconPing() {
    const { shape, iconPing } = CARD.htmlStructure.elements;
    const shapeEl = this._dom.get(CARD.htmlStructure.card.element)?.querySelector(`.${shape.class}`);
    if (!shapeEl || shapeEl.querySelector(`.${iconPing.class}`)) return;
    const ping = document.createElement(iconPing.element);
    ping.className = iconPing.class;
    ping.setAttribute('aria-hidden', 'true');
    shapeEl.append(ping);
  }

  #isChargingShifted(running: unknown): boolean {
    return running === 'battery_charging' && this._cardView.isBatteryIconShifted;
  }

  _applyStaticClasses() {
    this._toggleClasses(this._staticStyle);
  }

  // Re-applied on every refresh; subclasses add the classes their entity's
  // state drives.
  _applyStateClasses() {
    this._applyIconAnimationClasses();
    this._applyAlertClasses();
  }

  // The animation rarely changes between refreshes: its nine classes are only
  // re-walked when it does, or after a render.
  _applyIconAnimationClasses() {
    const running = this._cardView.iconAnimation.active;
    const applied = `${running}:${this.#isChargingShifted(running)}`;
    if (applied !== this.#appliedIconAnimation) {
      this.#appliedIconAnimation = applied;
      if (running === 'ping') this.#addIconPing();
      this._toggleClasses(this._iconAnimationStyle);
    }
    this._dom.setStyle(
      CARD.htmlStructure.card.element,
      CARD.style.dynamic.iconAndShape.animationSpeed.var,
      String(this._cardView.iconAnimation.speed),
    );
  }

  _applyAlertClasses() {
    this.#alert.apply();
  }

  // Render applies every layer; a refresh only _applyStateClasses, a Jinja push
  // only its own layer (see EntityProgressCardBase._getJinjaHandlers).
  _applyConditionalClasses() {
    this.#appliedIconAnimation = null;
    this._applyStaticClasses();
    this._applyStateClasses();
  }

  get hiddenComponents(): { label: string; class?: string }[] {
    return (this.constructor as typeof HABase)._hiddenComponents;
  }

  _handleHiddenComponents(jinjaContent: unknown = null) {
    if (jinjaContent === null && is.jinja(this._cardView.config.hide)) return;

    // Kept in the view's state so every hasComponentHiddenFlag() consumer
    // sees the Jinja-resolved truth, not config.hide's static shape only.
    if (jinjaContent !== null) this._cardView.jinjaState.setResolvedHide(jinjaContent);

    this.hiddenComponents.forEach((component) => {
      this._dom.toggleClass(
        CARD.htmlStructure.card.element,
        component.class,
        this._cardView.hasComponentHiddenFlag(component.label),
      );
    });
    this.#updateEmptyContent();
  }

  // ─── DYNAMIC ELEMENTS UPDATE ──────────────────────────────────────────────

  override _updateDynamicElements() {
    this._sampleTrend();
    this.#paintState();
    this._jinjaSubscriptions.process();
    this._processStandardFields();
  }

  // All that follows the value or its state, texts aside: a full update and a
  // Jinja range push must paint the same things.
  #paintState() {
    this._showIcon();
    this._showBadge();
    this._manageShape();
    this._updateCSS();
    this._repaintStatusLabel();
    this._applyStateClasses();
  }

  // A min_value/max_value push, or its failure. Not refresh(): it re-runs the
  // whole Jinja scan on every push.
  _repaintRange() {
    this._cardView.refresh(this.hass as HomeAssistant);
    this.#paintState();
    this._processStandardFields();
  }

  // ─── Update Trend ─────────────────────────────────────────────────────────
  // The tick moves a running timer with no new state: what reads the value
  // follows the bar. Every write below is value-cached.
  override _onAutoRefreshTick() {
    super._onAutoRefreshTick();
    this._applyAlertClasses();
    this._repaintStatusLabel();
    const bar = this._cardView.entityView;
    if (bar && this._cardView.config.trend_indicator) this._applyTrendVisuals(bar.trend.now());
  }

  // One sample per entity pass; a template view has no entity view; its
  // samples arrive by push (_pushTrend).
  _sampleTrend() {
    const bar = this._cardView.entityView;
    if (!bar || !this._cardView.config.trend_indicator) return;

    this._applyTrendVisuals(bar.trend.push(bar.progress.rawPercent));
  }

  // Shared with TemplateBase's _pushTrend (template-base.ts).
  _applyTrendVisuals(direction: string) {
    this._dom.setAttribute(
      CARD.htmlStructure.elements.trendIndicator.icon.class,
      CARD.style.icon.badge.default.attribute,
      TREND_ICONS[direction] ?? TREND_ICONS.error,
    );

    const varName = CARD.style.dynamic.trendIndicator.color.var;
    const config = this._cardView.config.trend_indicator;
    const resolved =
      is.plainObject(config) && (direction === 'up' || direction === 'down' || direction === 'flat')
        ? (config[`${direction}_color`] ?? (config.colored ? this._cardView.iconColor : null))
        : null;
    this._dom.setOrRemoveStyle(CARD.htmlStructure.elements.trendIndicator.icon.class, varName, resolved);
  }

  // ─── ICON MANAGEMENT ──────────────────────────────────────────────────────

  _showIcon() {
    if (!this._cardView) return;

    const { entity, icon } = this._cardView;
    this.#iconManager.show(this._hassProvider.getEntityStateObj(entity as string), icon);
  }

  // ─── SHAPE MANAGEMENT ─────────────────────────────────────────────────────

  _manageShape() {
    this._dom.toggleClass(
      CARD.htmlStructure.card.element,
      CARD.style.dynamic.backgroundShape,
      this._cardView.hasBackgroundOnlyShape,
    );
    this._dom.toggleClass(
      CARD.htmlStructure.card.element,
      CARD.style.dynamic.hiddenComponent.shape.class,
      !this._cardView.hasVisibleShape ||
        this.hasDisabledIconTap ||
        this._cardView.hasComponentHiddenFlag(CARD.style.dynamic.hiddenComponent.shape.label),
    );
  }

  // ─── BADGE MANAGEMENT ─────────────────────────────────────────────────────

  // A Badge has no inner badge of its own: subclasses opt out here, and
  // schema.ts drops badge_icon/badge_color for them too.
  static _hasInnerBadge = true;

  get hasDisabledBadge(): boolean {
    return !(this.constructor as typeof HABase)._hasInnerBadge;
  }

  _showBadge() {
    if (this.hasDisabledBadge) return;
    this.#badgeIcon.show(this._cardView.entityView?.badgeInfo);
  }

  _renderBadgeIcon(content: unknown) {
    this._log?.debug('📎 HABase._renderBadgeIcon():', { content });
    this.#badgeIcon.receiveIcon(content, this._cardView.entityView?.badgeInfo);
  }

  _renderBadgeColor(content: unknown) {
    this._log?.debug('📎 HABase._renderBadgeColor():', { content });
    this.#badgeIcon.receiveColor(content, this._cardView.entityView?.badgeInfo);
  }

  // ─── STD FIELDS PROCESSING ────────────────────────────────────────────────
  static _getStandardFields(_cardView?: ViewCore): StandardField[] {
    return [];
  }

  // `immediate` (the tick's): setTextNow, not the RAF-batched setText - a frame
  // would land a countdown's text up to ~16ms off the deadline it was due at.
  _processStandardFields(immediate = false) {
    (this.constructor as typeof HABase)._getStandardFields(this._cardView).forEach(({ className, value }) => {
      if (immediate) this._dom.setTextNow(className, value);
      else this._dom.setText(className, value);

      // secondaryInfoMain going empty means the row has nothing left to
      // show - the same "give the space back" rule hide: secondary_info
      // already gets (.hide-secondary-info in styles.ts), driven by actual
      // content instead of config. Inline on ha-card since this can flip on
      // any refresh, not just once at config time.
      if (className === CARD.htmlStructure.elements.secondaryInfoMain.class) {
        const isEmpty = value === '';
        this._dom.setOrRemoveStyle(CARD.htmlStructure.card.element, '--detail-height', isEmpty ? '0px' : null);
        this._secondaryInfoEmpty.main = isEmpty;
        this._updateSecondaryInfoWrapperVisibility();
      }
    });
  }

  // Tracks whether custom_info/secondary's line(s) and the main value line
  // are each currently empty - replaces a :has()-based CSS rule that was
  // past this card's browser floor (:has() needs Firefox 121+, floor is
  // 94+). main defaults to false: Template has no secondary-info-main slot,
  // so it's never touched there, keeping the wrapper from ever
  // auto-collapsing on Template (same as the old :has(main:empty)).
  _secondaryInfoEmpty = { extra1: true, extra2: true, main: false };

  _updateSecondaryInfoWrapperVisibility() {
    const { extra1, extra2, main } = this._secondaryInfoEmpty;
    const multiline = Boolean(this._cardView.config?.multiline);
    const empty = extra1 && main && (!multiline || extra2);
    this.#secondaryInfoBlank = empty;
    this._dom.toggleClass(CARD.htmlStructure.card.element, 'secondary-info-blank', empty);
    this.#updateEmptyContent();
  }

  #secondaryInfoBlank = false;

  // Name and secondary_info both invisible: .content goes (#139).
  #updateEmptyContent() {
    const view = this._cardView;
    const { name, secondary_info: secondaryInfo } = CARD.style.dynamic.hiddenComponent;
    const empty =
      !contentHostsBar(view.config ?? {}) &&
      view.hasComponentHiddenFlag(name.label) &&
      (view.hasComponentHiddenFlag(secondaryInfo.label) || this.#secondaryInfoBlank);
    this._dom.toggleClass(CARD.htmlStructure.card.element, 'content-empty', empty);
  }

  // ─── JINJA TEMPLATE RENDERING ─────────────────────────────────────────────

  _baseJinjaHandlers(content: unknown): Record<string, () => void> {
    return {
      bar_effect: () => this._refreshBarEffect(content),
      // _handleHiddenComponents only toggles CSS classes - value/unit have
      // no class of their own (a text-level omission), so a changed Jinja
      // result needs _processStandardFields() too to re-render the text.
      hide: () => {
        this._handleHiddenComponents(content);
        this._processStandardFields();
      },
      icon_animation: () => this._renderIconAnimationWhen(content),
      'status_label.jinja': () => this.#statusLabel.render(content),
      'alert_when.jinja': () => this.#alert.receiveJinja(content),
    };
  }

  // Shared by EntityProgressCardBase/EntityProgressTemplateBase's own
  // _getJinjaHandlers.
  _badgeJinjaHandlers(content: unknown): Record<string, () => void> {
    if (this.hasDisabledBadge) return {};
    return {
      badge_icon: () => this._renderBadgeIcon(content),
      badge_color: () => this._renderBadgeColor(content),
    };
  }

  override _onJinjaFailure(key: string, message: string) {
    if (!Object.values(JINJA_NUMBER_KEY).includes(key)) {
      super._onJinjaFailure(key, message);
      return;
    }
    this._cardView.jinjaState.setFailure(key, message);
    if (key.startsWith('alert_when')) this._applyAlertClasses();
    else if (key.startsWith('watermark')) this._updateCSS();
    else this._repaintRange();
  }

  override _repaintColors() {
    super._repaintColors();
    this._applyAlertClasses();
    this._repaintStatusLabel();
  }

  // Also run on every refresh and template color push: status_label may never
  // push again once percent settles.
  _repaintStatusLabel() {
    this.#statusLabel.repaint();
  }

  _renderIconAnimationWhen(content: unknown) {
    this._log?.debug('📎 HACore._renderIconAnimationWhen():', { content });
    // Defensive: only apply while icon_animation is still in { effect, jinja }
    // mode - guards against a push arriving right as the user switches modes
    // (mirrors applyJinjaNumber).
    if (!this._cardView.iconAnimation.hasJinja) return;
    this._cardView.jinjaState.setIconAnimationActive(content);
    // Every other Jinja setter re-applies its own changed layer - this one
    // didn't, so the value only took effect once something else re-ran
    // _applyIconAnimationClasses. Template has no incidental refresh to
    // piggyback on, so the animation never started there (issue #125).
    this._applyIconAnimationClasses();
  }

  // Shared by _renderCustomInfo/_renderSecondary: same split, same emptiness
  // bookkeeping, only the per-line formatting differs (Card/Badge precedes a
  // main slot, Template has none). Emptiness is judged on the raw lines, never
  // on the formatted HTML - a spacer would make extra-1 look non-empty forever.
  _renderSecondaryLines(content: unknown, format: (line: string, isSecond: boolean) => string) {
    const multiline = Boolean(this._cardView.config.multiline);
    const [line1, line2] = splitAtFirstBreak(content, multiline);
    const elements = CARD.htmlStructure.elements;
    this._dom.setHTML(elements.secondaryInfoExtra.class, format(line1, false));
    if (multiline) this._dom.setHTML(elements.secondaryInfoExtra2.class, format(line2 ?? '', true));
    this._secondaryInfoEmpty.extra1 = line1.trim() === '';
    this._secondaryInfoEmpty.extra2 = (line2 ?? '').trim() === '';
    this._updateSecondaryInfoWrapperVisibility();
  }

  // ─── getStubConfig -> select entity ───────────────────────────────────────
  // Extra keys a concrete card wants in its own stub, on top of type/entity.
  static _stubExtras: Record<string, unknown> = {};

  // async (like most cards' getStubConfig, e.g. Mushroom's) so a thrown error
  // becomes a rejected promise instead of a synchronous exception that could
  // abort whatever loop HA's card-picker uses to build previews for every
  // registered card type, not just this one.
  // eslint-disable-next-line require-await -- HA contract. skipcq: JS-0116
  static async getStubConfig(hass: HomeAssistant): Promise<LovelaceConfig> {
    return {
      type: `custom:${suffixedName(this._baseClass)}`,
      entity: HABase.getStubEntity(hass),
      ...this._stubExtras,
    } as unknown as LovelaceConfig;
  }

  // Called directly by HA's own card-picker/gallery to build the preview for
  // this card type - an external caller we don't control, unlike our normal
  // render path where hass is already known to be populated by the time
  // anything reads it. hass?.states isn't optional in the HomeAssistant type,
  // but that's a compile-time annotation, not a runtime guarantee from a
  // caller outside this codebase.
  static getStubEntity(hass: HomeAssistant): string {
    return (
      Object.keys(hass?.states ?? {}).find((id) => /^(sensor\..*battery|fan\.|cover\.|light\.)/i.test(id)) ||
      'sensor.temperature'
    );
  }
}

export { HABase };
