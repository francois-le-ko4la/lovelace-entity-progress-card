import { META, suffixedName, HA_CONTEXT } from '../../utils/parameters.js';
import { FeatureView, type ViewBase } from '../view/base.js';
import { DOMHelper } from '../dom/dom-helpers.js';
import { HACore } from '../core/core.js';
import { FeatureConfigHelper } from '../config/config-helpers.js';
import type { LovelaceConfig } from '../../utils/types.js';
import type { HomeAssistant } from '../../utils/hass-provider.js';

/**
 * HA CARD "entity-progress-feature"
 *
 * @extends HACore
 */

class EntityProgressFeatures extends HACore {
  // Always a FeatureView: narrows HACore's ViewCore.
  override _cardView: ViewBase = new FeatureView();
  static override _baseClass: string = META.types.feature.typeName;
  static configHelper = FeatureConfigHelper;
  static override _cardElement = 'div';

  // ─── STATIC ───────────────────────────────────────────────────────────────

  // See HABase.getStubConfig for why this is async.
  // eslint-disable-next-line require-await -- HA contract. skipcq: JS-0116
  static async getStubConfig(): Promise<LovelaceConfig> {
    return { type: `custom:${suffixedName(META.types.feature.typeName)}` } as unknown as LovelaceConfig;
  }

  // ─── ENTITY CONTEXT (Tile → Feature) ───────────────────────────────────────
  #rawConfig: LovelaceConfig | null = null;
  #contextEntityId: string | undefined;
  #context: { entity_id?: string } | undefined;

  get context(): { entity_id?: string } | undefined {
    return this.#context;
  }

  // Set by HA from the parent Tile after setConfig; config.entity wins. Merged
  // into the view directly: the DOM built with no entity is still valid.
  set context(context: { entity_id?: string } | undefined) {
    this.#context = context;
    const entityId = context?.entity_id;
    if (entityId === this.#contextEntityId) return;
    this.#contextEntityId = entityId;
    if (!this.#rawConfig || this.#rawConfig.entity) return;
    const merged = { ...this.#rawConfig, entity: entityId };
    this._cardView.config = merged;
    this._registerWatchedEntities();
    if (this.hass) this._handleHassUpdate();
  }

  override setConfig(config: LovelaceConfig) {
    this.#rawConfig = config;
    super.setConfig(config.entity ? config : { ...config, entity: this.#contextEntityId });
  }

  // Overlay (top/bottom): cancels the row HA adds per feature (shadow roots).
  // Inspired by hass-progress-bar-feature (MIT) © ytilis: https://github.com/ytilis/hass-progress-bar-feature
  #fixCardStyles() {
    if (!['top', 'bottom'].includes(this._cardView.config.bar_position ?? '')) return;
    // CF5 - issue (medium) resolved - the observer leaked after disconnect:
    // tracked by the ResourceManager, its presence is the re-entry guard.
    if (!this._resourceManager || this._resourceManager.has('featureRowFix')) return;
    const resourceManager = this._resourceManager;
    const cardContainer = DOMHelper.walkUpThroughShadow(this, '.card');
    if (!cardContainer) return;

    this._dom.register('ext:card', DOMHelper.walkUpThroughShadow(this, 'ha-card') as HTMLElement);
    this._dom.register('ext:container', DOMHelper.walkUpThroughShadow(this, '.container') as HTMLElement);
    this._dom.register('ext:features', DOMHelper.walkUpThroughShadow(this, 'hui-card-features') as HTMLElement);
    this._dom.register('ext:card-container', cardContainer);

    const observerOptions = { attributes: true, attributeFilter: ['style'] };
    let observer: MutationObserver | null = null;
    const fix = () => {
      // Inline, where HA writes it and this observer watches: getComputedStyle
      // would force a style recalculation on every one of HA's re-renders.
      const rowSize = parseInt(cardContainer.style.getPropertyValue(HA_CONTEXT.styles.rowSize));
      if (!rowSize) return;
      const targetRowSize = rowSize - 1;
      // HA re-applies --row-size on re-renders: recomputed from its value each
      // time, observer off so our own writes never read as HA's.
      observer?.disconnect();
      this._dom.setStyleNow('ext:card', 'overflow', 'hidden');
      this._dom.setStyleNow('ext:container', 'position', 'static');
      this._dom.setStyleNow('ext:features', 'position', 'static');
      // alert.ts's :host { position: relative } would anchor the overlay to
      // this element, whose row is cancelled below: ha-card must stay its
      // reference.
      this.style.setProperty('position', 'static');
      this._dom.setStyleNow('ext:card-container', HA_CONTEXT.styles.rowSize, targetRowSize);
      observer?.observe(cardContainer, observerOptions);
    };

    // CF5 - issue (major) resolved - the offset was computed once and clamped
    // HA's later growth: a sibling feature lost its row.
    fix();
    const mutationObserver = new MutationObserver(fix);
    mutationObserver.observe(cardContainer, observerOptions);
    observer = mutationObserver;
    resourceManager.add(() => mutationObserver.disconnect(), 'featureRowFix');
  }

  // ─── HANDLE UPDATE ────────────────────────────────────────────────────────

  override _handleHassUpdate() {
    this.#fixCardStyles();
    this.refresh();
    this._manageAutoRefresh();
    this._seedPeakMarkerHistoryOnce();
  }

  // ─── JINJA TEMPLATE RENDERING - CUSTOMIZATION ─────────────────────────────

  override _getJinjaHandlers(content: unknown): Record<string, () => void> {
    // min/max feed the view's progress, which the bar's CSS derives from. Not
    // refresh(): it re-runs the whole Jinja scan on every push.
    const repaintRange = () => {
      this._cardView.refresh(this.hass as HomeAssistant);
      this._updateCSS();
    };
    return {
      bar_effect: () => this._refreshBarEffect(content), // base
      ...this._rangeJinjaHandlers(content, repaintRange),
      ...this._watermarkJinjaHandlers(content),
    };
  }
}

export { EntityProgressFeatures };
