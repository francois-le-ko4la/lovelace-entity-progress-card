import { VERSION, META, CARD_CONTEXT, suffixedName, CARD } from '../../utils/parameters.js';
import { CARD_CSS, adoptStyle } from '../../utils/styles.js';
import { is, textOf } from '../../utils/common-checks.js';
import { initLogger, cardNotice, type LoggerInstance } from '../../utils/log.js';
import { ObjStructure } from '../dom/structure.js';
import { ChangeTracker } from '../history/change-tracker.js';
import { HassProviderSingleton, loadEditor, type HomeAssistant } from '../../utils/hass-provider.js';
import type { ViewCore } from '../view/core.js';
import type { ViewBase } from '../view/base.js';
import {
  entityOf,
  jinjaOf,
  BAR_SIZES,
  raisesRainbowFullRow,
  isFullScaleColorMode,
  barSharesTextRow,
} from '../config/schema.js';
import { ResourceManager, DOMHelper, type ActionHelper } from '../dom/dom-helpers.js';
import { DOM_KEYS, type CardDom, type DomKey } from '../dom/dom-keys.js';
import { JinjaSubscriptions } from './core/jinja-subscriptions.js';
import { HistorySeeding } from '../history/history-seeding.js';
import type { HistoryPoint } from '../history/sample-ring.js';
import { askedMarks, Marks } from '../dom/marks.js';
import { TextContrast } from '../dom/text-contrast.js';
import { buildSegmentCells, applyProgressCSS, type ProgressCssOptions } from './core/bar-css.js';
import { TimerMotion } from './core/timer-motion.js';
import { AutoRefresh } from './core/auto-refresh.js';
import { applyBarEffects, barEffectsOf } from './core/bar-effect.js';
import { syncAlignedBars } from './core/aligned-bars-sync.js';
import { watchInterference } from './core/interference.js';
import type { LovelaceConfig, Config } from '../../utils/types.js';
import { entitySourcesOf } from '../config/entity-sources.js';
import { applyJinjaNumber } from './base/jinja-number.js';
import type { JinjaNumberProp } from '../view/jinja-state.js';
import type { StructureOptions, StructureType } from '../dom/structure.js';

/**
 * Base class for Home Assistant custom elements (cards, badges, features).
 *
 * HTMLElement
 * └── HACore
 *     ├── HABase
 *     │   ├── EntityProgressCardBase
 *     │   │   ├── EntityProgressCard
 *     │   │   └── EntityProgressBadge
 *     │   └── EntityProgressTemplateBase
 *     │       ├── EntityProgressTemplateCard
 *     │       └── EntityProgressTemplateBadge
 *     └── EntityProgressFeatures
 *
 * Provides: - Shadow DOM initialization and lifecycle management
 * (connectedCallback, disconnectedCallback) - Configuration handling via
 * setConfig() - hass state tracking and change detection - DOM rendering
 * pipeline: render() → _createCardElements() → _buildStyle() - Batched DOM
 * updates via DOMHelper (RAF queue + value cache) - Jinja2 template
 * subscriptions via WebSocket - Resource lifecycle management (listeners,
 * subscriptions, intervals)
 *
 * Subclasses MUST implement:
 * - _handleHassUpdate()     → react to hass state changes
 * - _getJinjaHandlers()     → handle Jinja2 template results
 *
 * Subclasses MAY override: - _updateCSS() → the entity-driven bar repaint
 * implemented here (Template swaps in its own Jinja-driven one) -
 * _structureOptions (getter) → structure options passed to ObjStructure.clone()
 * (barType, barPosition…) - _buildStyle() → CSS class application pipeline
 * (watermark, bar effect, base classes) - _updateDynamicElements() → DOM update
 * orchestration (CSS, Jinja processing)
 *
 * @abstract
 * @extends HTMLElement
 */

class HACore extends HTMLElement {
  static version = VERSION;
  static _baseClass: string = META.types.feature.typeName;
  static _structureType: StructureType = 'feature';
  static _cardStyle = CARD_CSS;
  static _cardElement: string = CARD.htmlStructure.card.element;
  _debug = CARD_CONTEXT.debug.card;
  _log: LoggerInstance | null = null;
  // Always assigned first thing in the constructor, before anything else in
  // this class or HABase (subclass) can run - `attachShadow()` itself returns
  // the real ShadowRoot (not the nullable `this.shadowRoot` getter, which
  // would also go permanently null-from-outside if shadowMode were ever
  // 'closed').
  _shadow!: ShadowRoot;
  _resourceManager: ResourceManager | null = null;
  // Only ever assigned by HABase (see its own init) - Feature (extends
  // HACore directly) leaves it null, which _createCardElements's own
  // optional-chained triggerIconTap() call already handles as a no-op.
  _actionHelper: ActionHelper | null = null;
  // As written, before negotiation migrates it: what EPB.doctor judges.
  _givenConfig: LovelaceConfig | null = null;
  // Concrete subclasses swap this in for CardView/BadgeView/FeatureView/
  // CardTemplateView/BadgeTemplateView - ViewCore (not a union, not `any`)
  // is the widest type accurate for all of them. `declare`: HACore itself
  // is never instantiated, only its subclasses.
  declare _cardView: ViewCore<ViewBase>;
  _dom: CardDom = new DOMHelper<DomKey>();
  _marks = new Marks({ view: () => this._cardView, dom: () => this._dom });
  _textContrast = new TextContrast(
    () => this._dom,
    () => this._cardView,
    () => this._retryColors(),
  );
  _hassProvider = HassProviderSingleton.getInstance();
  _changeTracker = new ChangeTracker(() => this._jinjaSubscriptions.entitiesRead);
  #isRendered = false;
  readonly #timerMotion = new TimerMotion(() => this._dom.get(CARD.htmlStructure.card.element));
  _jinjaSubscriptions = new JinjaSubscriptions({
    hass: () => this.hass,
    resourceManager: () => this._resourceManager,
    isConnected: () => this.isConnected,
    log: () => this._log,
    ensureResourceManager: () => this._ensureResourceManager(),
    view: () => this._cardView,
    handlers: (content) => this._getJinjaHandlers(content),
    canProcess: () => this._validateProcessJinjaFields(),
    onFailure: (key, message) => this._onJinjaFailure(key, message),
    onEntitiesRead: () => this._onEntitiesRead(),
    report: (message, detail) => this.#reportTemplateFailure(message, detail),
  });

  // ─── LIFECYCLE METHODS ────────────────────────────────────────────────────
  static get _loggedMethods() {
    return [
      'connectedCallback',
      'disconnectedCallback',
      'setConfig',
      'refresh',
      'reset',
      'render',
      '_storeDOM',
      '_handleBarEffect',
      '_updateDynamicElements',
      '_refreshBarEffect',
      '_createCardElements',
      '_buildStyle',
      '_validateProcessJinjaFields',
      '_seedPeakMarkerHistoryOnce',
      '_seedFromHistory',
      // abstract
      '_handleHassUpdate',
      '_updateCSS',
      '_getJinjaHandlers',
    ];
  }

  constructor() {
    super();
    this._log = initLogger(this, this.localName, this._debug, (this.constructor as typeof HACore)._loggedMethods);
    this._shadow = this.attachShadow({ mode: CARD.config.shadowMode as 'open' | 'closed' });
  }

  // Async on purpose: Home Assistant awaits this (hui-card-element-editor and
  // its badge/feature twins) - the editor and its translations ship beside the
  // bundle and load here, the first time one opens. null: HA's YAML editor.
  static async getConfigElement(): Promise<HTMLElement | null> {
    const metaType = Object.values(META.types).find((t) => t.typeName === this._baseClass) as
      { editor?: string } | undefined;
    if (!metaType?.editor) return null;
    const tag = suffixedName(metaType.editor);
    try {
      await Promise.all([
        customElements.get(tag) ? null : loadEditor(),
        HassProviderSingleton.getInstance().ensureEditorTranslations(),
      ]);
    } catch (error) {
      console.warn(`[Entity Progress Card] Visual editor unavailable: ${(error as Error).message}`);
      return null;
    }
    // A file from another version defines nothing: its host table is missing.
    return customElements.get(tag) ? document.createElement(tag) : null;
  }

  connectedCallback() {
    this._ensureResourceManager();
    this.render();
    if (this.hass) {
      this._handleHassUpdate();
      this._jinjaSubscriptions.watch();
    } else {
      this._updateDynamicElements();
    }
    if (CARD_CONTEXT.debug.interference && !this.#interferenceObserver) {
      this.#interferenceObserver = watchInterference(this);
    }
    this.#syncAlignedBars();
  }

  // A Multi-Card's rows connect before their <ha-card> frame has rendered its
  // slot: no style computes yet, and nothing repaints a value that holds. Once
  // per connection, before the next paint: one that never resolves stops there.
  #hasRetriedColors = false;

  _retryColors() {
    if (this.#hasRetriedColors || !this.isConnected) return;
    this.#hasRetriedColors = true;
    requestAnimationFrame(() => {
      if (this.isConnected) this._repaintColors();
    });
  }

  _repaintColors() {
    this._updateCSS();
  }

  disconnectedCallback() {
    this.#hasRetriedColors = false;
    this.#timerMotion.stop();
    this._textContrast.disconnect();
    this._resourceManager?.cleanup();
    this._resourceManager = null;
    this._jinjaSubscriptions.clear(); // subscriptions died with cleanup() — allow resubscription on reconnect
    this.#interferenceObserver?.disconnect();
    this.#interferenceObserver = null;
  }

  // Implemented only to surface it under ?debug=card: fires when the element
  // is adopted into a different document, e.g. moved into a popup/dialog's own
  // document by webawesome/browser_mod - a prime suspect for the dropdown/
  // popup freeze in issue #108, and otherwise completely silent.
  adoptedCallback() {
    this._log?.debug('adoptedCallback — element moved into a different document');
  }

  #interferenceObserver: MutationObserver | null = null;

  #syncAlignedBars() {
    if (!this.isConnected || !this._resourceManager) return;
    syncAlignedBars({
      element: this,
      shadow: this._shadow,
      view: this._cardView,
      resourceManager: this._resourceManager,
      dom: this._dom,
    });
  }

  _ensureResourceManager() {
    if (!this._resourceManager) this._resourceManager = new ResourceManager();
  }

  // ─── PUBLIC API METHODS ───────────────────────────────────────────────────

  // For a host that removes parts of this card whatever its own hide says (the
  // Multi Feature). Called before setConfig, which builds the structure.
  forceHidden(targets: string[]): void {
    this._cardView.jinjaState.forceHidden(targets);
  }

  setConfig(config: LovelaceConfig) {
    this._log?.debug('📎 HACore.setConfig()', config);

    if (!config) throw new Error('setConfig: invalid config');

    this._givenConfig = config;
    this._cardView.config = { ...config };
    this._jinjaSubscriptions.invalidate();
    this._registerWatchedEntities();
    if (this.#isRendered) this.reset(); // Card/Badge editor
    this.render(); // re-build the card
    if (this.hass) this._handleHassUpdate(); // Card/Badge editor
  }

  // Reads the negotiated config, not the raw one: both call sites assign
  // _cardView.config first, and negotiation is what turns every legacy shape
  // into the { entity, attribute } one entityOf understands.
  _registerWatchedEntities() {
    // CF5 - issue (minor) resolved - the watched set was only ever appended to:
    // entities removed from the config (editor changes) stayed watched and kept
    // triggering refreshes until reload. Rebuilt from scratch on every
    // setConfig.
    this._changeTracker.resetWatchedEntities();
    const config = this._cardView.config;
    const watch = (entityId: unknown) => {
      if (is.nonEmptyString(entityId)) this._changeTracker.watchEntity(entityId);
    };
    watch(config.entity);
    if (is.nonEmptyString(config.entity) && this._cardView.readsSameDevice) {
      this._changeTracker.watchSameDevice(config.entity);
    }
    for (const { value } of entitySourcesOf(config)) watch(entityOf(value));
  }

  set hass(hass: HomeAssistant) {
    this._log?.debug('👉 HACore.set hass()');
    if (!hass) return;

    if (this._changeTracker.update(hass)) {
      this._hassProvider.hass = hass;
      this._handleHassUpdate();
    }
    this._ensureResourceManager();
    if (!this._jinjaSubscriptions.watching) this._jinjaSubscriptions.watch();
  }

  get hass(): HomeAssistant | null {
    return this._hassProvider.hass;
  }

  // HABase shows a message while HA loads one of them.
  _onEntitiesRead() {
    this._log?.debug('no message on a tile feature');
  }

  _handleHassUpdate() {
    throw new Error(`${this.constructor.name} must implement _handleHassUpdate()`);
  }

  refresh() {
    this._cardView.refresh(this.hass as HomeAssistant);
    this._updateDynamicElements();
  }

  // ─── AUTO-REFRESH MANAGEMENT ──────────────────────────────────────────────
  readonly #autoRefresh = new AutoRefresh({
    view: () => this._cardView,
    resourceManager: () => this._resourceManager,
    onTick: () => this._onAutoRefreshTick(),
  });

  _onAutoRefreshTick() {
    this._cardView.refreshClock();
    this._updateCSS();
  }

  _manageAutoRefresh() {
    this.#autoRefresh.manage();
  }

  readonly #history = new HistorySeeding({
    config: () => this._cardView.config,
    hass: () => this.hass,
    log: () => this._log,
  });

  // peak_marker here, trend_indicator on EntityProgressCardBase.
  _seedFromHistory(key: string, config: unknown, apply: (points: HistoryPoint[]) => void, onStart?: () => void) {
    this.#history.seed(key, config, apply, onStart);
  }

  _seedPeakMarkerHistoryOnce() {
    this._seedFromHistory(
      'peak_marker',
      this._cardView.config.peak_marker,
      (points) => this.#applyPeakMarkerHistory(points),
      () => {
        // Clears the previous entity's marks before the fetch resolves - unlike
        // trend's TrendTracker, nothing else self-corrects in between.
        this._cardView.entityView?.peak.clear();
        this._updateCSS();
      },
    );
  }

  #applyPeakMarkerHistory(points: HistoryPoint[]) {
    this._log?.debug(`peak_marker seeded from history: ${points.length} point(s)`);
    this._cardView.entityView?.peak.seed(points);
    this._updateCSS();
    // The window slides with no new reading: its eviction tick starts here.
    this._manageAutoRefresh();
  }

  reset() {
    this._dom.toggleClass(CARD.htmlStructure.card.element, 'transition-ready', false);
    this.#isRendered = false;
    this.#timerMotion.reset();
    this._dom.destroy();
    this._shadow.innerHTML = '';
  }

  get baseClass(): string {
    return (this.constructor as typeof HACore)._baseClass;
  }

  // ─── CARD BUILDING ────────────────────────────────────────────────────────

  render() {
    if (this.#isRendered) return;
    this.#isRendered = true;
    const element = this._createCardElements();
    const layer = this._cardView.alert.parts.layer ? [this.#createAlertLayer()] : [];
    // Before ha-card: painted under it. element.style is null when the shared
    // constructed sheet is adopted.
    this._shadow.replaceChildren(...(element.style ? [element.style] : []), ...layer, element.card);
    this._storeDOM();
    // After _storeDOM(): Marks sets the shape class on the mark elements, which
    // must be registered by then.
    this._buildStyle();
    buildSegmentCells({ view: this._cardView, dom: this._dom, shadow: this._shadow });
    this.#syncAlignedBars();
    requestAnimationFrame(() => {
      this._dom.addClass(CARD.htmlStructure.card.element, 'transition-ready');
    });
  }

  #createAlertLayer(): HTMLElement {
    const { alertLayer } = CARD.htmlStructure.sections;
    const layer = document.createElement(alertLayer.element);
    layer.className = alertLayer.class;
    layer.setAttribute('aria-hidden', 'true');
    this._dom.register(alertLayer.class, layer);
    return layer;
  }

  get _structureOptions(): StructureOptions {
    const { tint, pillPing } = this._cardView.alert.parts;
    return {
      barType: this._cardView.isCenterZero ? 'centerZero' : 'default',
      barPosition: this._cardView.config.bar_position,
      marks: askedMarks(this._cardView.config),
      hasAlertTint: tint,
      hasPillPing: pillPing,
      hasValueMarker: isFullScaleColorMode(this._cardView.config.bar_color_mode),
    };
  }

  // What counts as a badge type, in one place: three separate rules below
  // (no icon action, no inner badge, its own min_width model) all hang off it.
  get _isBadge(): boolean {
    return this.baseClass.includes('badge');
  }

  // Badges only ever have a card-level action, never the icon's own - same
  // condition as _addBaseClasses's own 'progress-badge' class.
  get hasDisabledIconTap(): boolean {
    return this._isBadge;
  }

  _createCardElements(): { style: HTMLStyleElement | null; card: HTMLElement } {
    const cls = this.constructor as typeof HACore;
    const style = adoptStyle(this._shadow, cls._cardStyle);

    const card = document.createElement(cls._cardElement);
    this._dom.destroy();
    this._dom.register(CARD.htmlStructure.card.element, card);
    // Cloned from the per-options <template> cache; _structureOptions is read
    // fresh here so a setConfig that changes the structure picks the right
    // template.
    card.replaceChildren(ObjStructure.forType(cls._structureType).clone(this._structureOptions));

    // .ripple-zone (sibling of .container/.shape, see card-config.ts), not
    // ha-card - avoids nesting role="button" around .shape's own one below.
    // hasClickableCard only, not hasClickableIcon too: matches .ripple-zone's
    // CSS (pointer-events: none unless .clickable-card) - an icon-only
    // action shouldn't make the whole card announce as a button it isn't.
    if (this._cardView.hasClickableCard) {
      const rippleZone = card.querySelector<HTMLElement>(`.${CARD.htmlStructure.sections.rippleZone.class}`);
      if (rippleZone) {
        rippleZone.removeAttribute('aria-hidden');
        rippleZone.setAttribute('role', 'button');
        rippleZone.setAttribute('tabindex', '0');
        // Entity-specific label, not the generic card type name (fallback
        // only for unresolved entities / Template variants with no .name) -
        // otherwise several of these cards on one dashboard read identically
        // to a screen reader. Duck-typed (.name isn't on the declared
        // ViewCore type) since _cardView's concrete class varies.
        const cardName = (this._cardView as { name?: string | null }).name;
        rippleZone.setAttribute('aria-label', cardName || META.types.card.name);
        // Same #entity-value id the progress bar's own aria-describedby
        // already uses - aria-label alone only carries the entity name, so
        // the value a sighted user sees at a glance was never announced
        // through a bare role="button". A static id, not the value text
        // itself, so it stays in sync with no extra update-cycle wiring.
        rippleZone.setAttribute('aria-describedby', 'entity-value');
      }
    }

    // Icon's own keyboard entry point - only when hasClickableIcon AND not
    // hasDisabledIconTap. Matches ha-tile-icon's role="button"/tabindex="0"
    // pattern. .shape is rebuilt fresh every render, so no stale listener to
    // clean up later. See ActionHelper.triggerIconTap for why a plain
    // keydown, not a second <action-handler> binding.
    if (this._cardView.hasClickableIcon && !this.hasDisabledIconTap) {
      const shape = card.querySelector<HTMLElement>(`.${CARD.htmlStructure.elements.shape.class}`);
      if (shape) {
        shape.setAttribute('role', 'button');
        shape.setAttribute('tabindex', '0');
        // No accessible name to fall back on otherwise - the icon glyph
        // itself carries none.
        shape.setAttribute('aria-label', 'Icon action');
        shape.addEventListener('keydown', (ev: KeyboardEvent) => {
          if (ev.key !== 'Enter' && ev.key !== ' ') return;
          ev.preventDefault();
          this._actionHelper?.triggerIconTap();
        });
      }
    }

    return { style, card };
  }

  // CF5 - issue (medium) resolved - _storeDOM registered every element under
  // its first CSS class: silent collisions were possible and the map carried
  // dead weight. Only the elements actually driven through the DOMHelper are
  // registered now.
  _storeDOM() {
    for (const key of DOM_KEYS) {
      const el = this._shadow.querySelector(`.${CSS.escape(key)}`);
      if (el) this._dom.register(key, el as HTMLElement);
    }
  }

  _buildStyle() {
    this._addBaseClasses();
    this._marks.watermarkClasses();
    this._marks.peakMarkerClasses();
    this._handleBarEffect();
  }

  // Shared by every _baseClassStyle-style getter below (HABase's own
  // extends it via `...super._baseClassStyle`, same pattern as _staticStyle)
  // - toggling per the map, unlike a plain addClass, correctly drops a class
  // that no longer applies instead of only ever adding new ones.
  _toggleClasses(style: Map<string, boolean>) {
    style.forEach((condition, className) => {
      this._dom.toggleClass(CARD.htmlStructure.card.element, className, condition);
    });
  }

  get _baseClassStyle(): Map<string, boolean> {
    const config = this._cardView.config;
    const orientationClasses = CARD.style.dynamic.progressBar.orientation as Record<string, string>;
    const isVerticalBar = this._cardView.isVerticalBar;
    return new Map([
      [this.baseClass, true],
      ...Object.values(CARD.layout.orientations).map((o): [string, boolean] => [o.label, config.layout === o.label]),
      ...BAR_SIZES.map((size): [string, boolean] => [size, config.bar_size === size]),
      // down carries .up-orientation too: no rule reads it, a card_mod may.
      ...Object.values(orientationClasses).map((cls): [string, boolean] => [
        cls,
        orientationClasses[config.bar_orientation as string] === cls ||
          (cls === orientationClasses.up && config.bar_orientation === 'down'),
      ]),
      [CARD.style.dynamic.progressBar.centerZero, this._cardView.isCenterZero],
      ['rainbow-full-bar', isFullScaleColorMode(config.bar_color_mode)],
      ['rainbow-full-raised', raisesRainbowFullRow(config)],
      ['vertical-bar', isVerticalBar],
      ['horizontal-bar', !isVerticalBar],
      ['down-bar', this._cardView.isDownBar],
      ['bar-in-row', barSharesTextRow(config)],
    ]);
  }

  _addBaseClasses() {
    this._toggleClasses(this._baseClassStyle);
  }

  _handleBarEffect(jinjaEffect: string[] | null = null) {
    this._log?.debug('📎 HACore _handleBarEffect(jinjaEffect)', jinjaEffect);
    const effects = applyBarEffects({ view: this._cardView, dom: this._dom }, jinjaEffect);
    if (effects) this.#timerMotion.effects = effects;
  }

  // ─── DYNAMIC ELEMENTS UPDATE ──────────────────────────────────────────────

  _updateDynamicElements() {
    this._dom.toggleClass(CARD.htmlStructure.card.element, 'dark-mode', Boolean(this.hass?.themes?.darkMode));
    this._updateCSS();
    this._jinjaSubscriptions.process();
  }

  // ─── CSS MANAGEMENT ───────────────────────────────────────────────────────

  // Entity-driven bar repaint, shared by Card/Badge and Feature.
  // EntityProgressTemplateBase overrides it (percent comes from a Jinja push).
  _updateCSS() {
    const bar = this._cardView.entityView;
    if (!bar) return;
    const paint = this._barPaint;
    this._dom.toggleClass(
      CARD.htmlStructure.card.element,
      CARD.style.dynamic.progressBar.noValue,
      !bar.status.isAvailable,
    );
    this._applyProgressCSS(bar.percent / 100, paint, this.#timerMotion.follow(bar));
    this._marks.watermarkCSS(bar.watermark.resolved);
    this._marks.watermarkClasses();
    this._marks.peakMarkerCSS(bar.peak.resolved);
    // History-seeded (async, after the initial _buildStyle() pass): the marks'
    // own shown class needs recomputing here too, not just at render() time.
    this._marks.peakMarkerClasses();
  }

  // What every repaint paints with. iconColor even on a Feature: rainbow_full's
  // value-mark pill reads --icon-and-shape-color (styles.ts).
  get _barPaint(): Required<ProgressCssOptions> {
    const view = this._cardView;
    return {
      iconColor: view.iconColor,
      barColor: view.barColor,
      gradient: view.colorGradient,
      diverging: view.divergingGradient,
    };
  }

  _applyProgressCSS(progressValue: number | null, options: ProgressCssOptions = {}, isAnimated = false) {
    applyProgressCSS({ view: this._cardView, dom: this._dom }, progressValue, options, isAnimated);
    this._inkTexts(options, progressValue, isAnimated);
  }

  _inkTexts(paint: ProgressCssOptions, value: number | null, isAnimated = false) {
    if (!this._textContrast.isOn) return;
    const themeKey = `${this.hass?.themes?.theme}|${this.hass?.themes?.darkMode}`;
    const zones = isAnimated ? (this._cardView.entityView?.trackZones ?? null) : null;
    this._textContrast.apply(paint, { value, zones, themeKey });
  }

  // ─── JINJA TEMPLATE RENDERING ─────────────────────────────────────────────

  _getJinjaHandlers(content?: unknown): Record<string, () => void> {
    throw new Error(`${this.constructor.name} must implement _getJinjaHandlers(${textOf(content)})`);
  }

  // A Jinja field Home Assistant could not render; HABase decides what to do.
  _onJinjaFailure(key: string, message: string) {
    this._log?.debug('📎 HACore._onJinjaFailure():', { key, message });
  }

  _refreshBarEffect(content: unknown) {
    this._log?.debug('📎 HACore._refreshBarEffect():', { content });
    this._handleBarEffect(barEffectsOf(content));
  }

  // Shared by every variant with a watermark: Card, Badge, Template, Feature.
  _watermarkJinjaHandlers(content: unknown): Record<string, () => void> {
    return Marks.jinjaHandlers((getJinja, viewProp) =>
      this._applyJinjaNumber(content, getJinja, viewProp, () => this._updateCSS()),
    );
  }

  // min_value/max_value: Card and Feature, each with its own repaint.
  _rangeJinjaHandlers(content: unknown, repaint: () => void): Record<string, () => void> {
    return {
      min_value: () => this._applyJinjaNumber(content, (c) => jinjaOf(c.min_value), 'minValue', repaint),
      max_value: () => this._applyJinjaNumber(content, (c) => jinjaOf(c.max_value), 'maxValue', repaint),
    };
  }

  _applyJinjaNumber(
    content: unknown,
    getJinja: (c: Config) => string | undefined,
    viewProp: JinjaNumberProp,
    repaint: () => void,
  ) {
    applyJinjaNumber(this._cardView, content, getJinja, viewProp, repaint);
  }

  // ─── TEMPLATE PROCESSING ──────────────────────────────────────────────────

  _validateProcessJinjaFields(): boolean {
    return Boolean(this._resourceManager);
  }

  // HA sets both on the element itself when it renders a card in an editor
  // preview or the card picker (frontend's hui-card.ts / hui-badge.ts), so a
  // half-typed template is expected there and must not shout on every
  // keystroke. Neither is declared by our own class: they arrive as plain own
  // properties, hence the cast.
  get _isPreview(): boolean {
    const self = this as unknown as { preview?: boolean; editMode?: boolean };
    return Boolean(self.preview ?? self.editMode);
  }

  // A half-typed template fails on every keystroke: expected in a preview,
  // worth telling the user about only on a real dashboard - where it reads
  // like the deprecation notices, same prefix and same shape.
  #reportTemplateFailure(message: string, detail?: unknown) {
    if (this._isPreview) this._log?.debug(message, detail);
    else cardNotice(message);
  }
}

export { HACore };
