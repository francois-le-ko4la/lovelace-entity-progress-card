/*
 * The Multis stack N entity-progress-card rows, each a real card with its own
 * config and hass, and only size them: docs/development.md#the-multi-cards.
 */

import { CARD, HA_CONTEXT, META, suffixedName } from '../../utils/parameters.js';
import { is, textOf } from '../../utils/common-checks.js';
import { MULTI_CSS, adoptStyle } from '../../utils/styles.js';
import { HACore } from '../core/core.js';
import { CardMessage, type Message } from '../dom/card-message.js';
import { inheritedOf, rowConfigsOf } from '../config/multi-rows.js';
import { MultiCardConfigHelper, MultiFeatureConfigHelper, type BaseConfigHelper } from '../config/config-helpers.js';
import type { HomeAssistant } from '../../utils/hass-provider.js';
import type { LovelaceConfig } from '../../utils/types.js';

type ChildEl = HTMLElement & {
  hass?: HomeAssistant | null;
  setConfig?: (config: LovelaceConfig) => void;
  forceHidden?: (targets: string[]) => void;
  watchMessage?: (onChange: () => void) => void;
  isStarting?: boolean;
  blockingMessage?: Message | null;
};

// The same var an explicit `height:` writes inline on a standalone card (see
// styles.ts's ha-card height rule). Custom properties cross a shadow boundary,
// so setting it on the child host reaches its own ha-card.
const CARD_HEIGHT_VAR = CARD.style.dynamic.card.height.var;

const VERTICAL = CARD.layout.orientations.vertical.label;

// 24 of a 36px shape leaves room inside the circle; without one the glyph
// takes the text's box, so both read as one row.
const shapedIconSize = (_per: number, shape: number) => Math.min(24, (shape * 2) / 3);
const bareIconSize = (per: number) => Math.min(16, per);

class EntityProgressMultiBase extends HACore {
  static override _baseClass: string = META.types.multiFeature.typeName; // per-subclass below
  #config: LovelaceConfig | null = null;
  // Protected (not #-private): MultiCard's _applySizing/_wrapFrame overrides
  // read/append to these directly.
  _children: ChildEl[] = [];
  _container: HTMLElement | null = null;
  // Takes the rows' place when one of them cannot be drawn.
  readonly #notice = document.createElement('div');
  readonly #message = new CardMessage({
    shadow: () => this.#notice,
    hass: () => this.hass,
    isPreview: () => this._isPreview,
    badgeConfig: () => null,
  });
  #rendered = false;
  // Structure signature (entity list). A bare hass update only forwards hass;
  // a change here (entity added/removed/reordered) rebuilds the children.
  #structureKey = '';

  // ─── LIFECYCLE ────────────────────────────────────────────────────────────
  // Overrides HACore's connectedCallback: no _updateDynamicElements /
  // _handleHassUpdate / WebSocket watching (all single-bar pipeline).
  override connectedCallback() {
    this._ensureResourceManager();
    this.render();
    // setConfig (and its sizing pass) usually runs before insertion, where
    // HA's --feature-height row unit can't resolve yet - re-derive in-DOM.
    this._applySizing();
  }

  // ─── CONFIG ───────────────────────────────────────────────────────────────
  // Negotiated through the aggregator's own schema; every row inherits part of
  // the result (inheritedOf).
  override setConfig(config: LovelaceConfig) {
    if (!config) throw new Error('setConfig: invalid config');
    this._givenConfig = config;
    this._configHelper.config = config;
    this.#config = this._configHelper.config as unknown as LovelaceConfig;
    const key = EntityProgressMultiBase.#computeStructureKey(config);
    if (key !== this.#structureKey || !this.#rendered) {
      this.#structureKey = key;
      this.reset();
      this.render();
    } else {
      this.#applySharedToChildren();
    }
  }

  get #childConfigs(): LovelaceConfig[] {
    if (!this.#config) return [];
    return rowConfigsOf(inheritedOf(this.#config, (key) => this._configHelper.wasSetByUser(key)));
  }

  get #isColumns(): boolean {
    return this.#config?.layout === VERTICAL;
  }

  static #computeStructureKey(config: LovelaceConfig): string {
    const entities = is.array(config.entities) ? config.entities : [];
    return entities.map((e: unknown) => textOf(is.plainObject(e) ? e.entity : e)).join(' ');
  }

  // ─── RENDER ───────────────────────────────────────────────────────────────
  override render() {
    if (this.#rendered) return;
    this.#rendered = true;
    const style = adoptStyle(this._shadow, MULTI_CSS);
    this._container = document.createElement('div');
    this._container.className = 'multi-container';
    this.#notice.className = CARD.style.dynamic.multiNotice;
    this._shadow.replaceChildren(...(style ? [style] : []), this._wrapFrame(this._container), this.#notice);
    this.#buildChildren();
  }

  // Hook: the Feature renders bare in HA's tile row; MultiCard adds its own
  // <ha-card> frame.
  _wrapFrame(container: HTMLElement): HTMLElement {
    this._log?.debug('multi: bare render, no frame (Feature default)');
    return container;
  }

  // Our own element, defined at load: synchronous, no loadCardHelpers.
  // setConfig before append, so connectedCallback renders configured.
  #buildChildren() {
    const container = this._container;
    if (!container) return;
    const tag = suffixedName(META.types.card.typeName);
    this._children = this.#childConfigs.map((childConfig) => {
      const child = document.createElement(tag) as ChildEl;
      child.forceHidden?.(this.forcedHide);
      child.watchMessage?.(() => this.#syncMessage());
      child.setConfig?.(childConfig);
      if (this.hass) child.hass = this.hass;
      // The wrapper, not the child, carries the equal-slice flex: a card host
      // has its own layout to keep out of.
      const wrapper = document.createElement('div');
      wrapper.className = CARD.style.dynamic.multiItem;
      wrapper.append(child);
      container.append(wrapper);
      return child;
    });
    this.#syncMessage();
    this._applySizing();
  }

  // The first row that cannot be drawn, named: its own message does not say
  // which row it is.
  get #rowError(): Message | null {
    for (const [index, { blockingMessage }] of this._children.entries()) {
      if (!blockingMessage) continue;
      const row = textOf(this.#childConfigs[index]?.entity);
      return { ...blockingMessage, content: `${row}${CARD.config.separator}${blockingMessage.content}` };
    }
    return null;
  }

  // One message for the whole Multi. The rows stay alive behind it: they tell
  // when they can be drawn again.
  #syncMessage() {
    const isStarting = this._children.some((child) => child.isStarting);
    const message = isStarting ? this.#message.starting() : this.#rowError;
    this._shadow.host.toggleAttribute(CARD.style.dynamic.multiMessage, message !== null);
    if (message) this.#message.show(message);
    else if (this.#message.clear()) this.#notice.replaceChildren();
  }

  // Same-structure edits reconfigure the rows in place, and resize them: a
  // shared bar_size may have changed.
  #applySharedToChildren() {
    const configs = this.#childConfigs;
    this._children.forEach((child, index) => {
      const childConfig = configs[index];
      if (childConfig) child.setConfig?.(childConfig);
    });
    this._applySizing();
  }

  // A config error's own size, as on a single card.
  get _messageGridOptions() {
    return this.#message.gridOptions;
  }

  // HA's feature row (--feature-height), read once connected; 42px before.
  #featureRowPx(): number {
    const raw = parseFloat(getComputedStyle(this).getPropertyValue(HA_CONTEXT.styles.featureHeight));
    return Number.isFinite(raw) && raw > 0 ? raw : 42;
  }

  // Feature: always one HA feature row, split evenly. Growing to N rows relied
  // on HA reserving them, which live tests disproved (#126).
  _applySizing() {
    const container = this._container;
    if (!container || this._children.length === 0) return;
    const total = this.#featureRowPx();
    container.style.height = `${total}px`;
    this.#notice.style.height = `${total}px`;
    this._distributeHeight(total);
  }

  // An equal px slice per row, handed via CARD_HEIGHT_VAR (a card keeps its
  // natural height otherwise); columns split the width instead.
  _distributeHeight(total: number) {
    const count = this._children.length;
    if (!total || count === 0) return;
    const columns = this.#isColumns;
    this._container?.classList.toggle(VERTICAL, columns);
    const per = columns ? total : total / count;
    for (const child of this._children) {
      child.style.setProperty(CARD_HEIGHT_VAR, `${per}px`);
      for (const [name, value] of Object.entries(this.rowMetrics(per))) {
        if (columns) child.style.removeProperty(name);
        else child.style.setProperty(name, value);
      }
    }
  }

  // A Multi row's height is imposed: sizes follow the slice, capped at the
  // card's own defaults. An --epb-* override still wins (styles.ts).
  rowMetrics(per: number): Record<string, string> {
    const { row } = CARD.style.dynamic;
    const shape = Math.min(36, per);
    return {
      [row.shapeSize.var]: `${shape}px`,
      [row.iconSize.var]: `${(this.constructor as typeof EntityProgressMultiBase)._iconSize(per, shape)}px`,
      [row.detailHeight.var]: `${Math.min(16, per)}px`,
      [row.barBox.var]: `${Math.min(16, per)}px`,
      // 2px apart: a bar as tall as its slice would touch the next one.
      [row.overlayBar.var]: `${Math.min(CARD.layout.stackHeights.overlayBar, per - 2)}px`,
      // The line box is the slice: 1.1 leading for descenders, not .info-row's
      // 1.2em floor against OS font scaling, which cannot move an imposed row.
      [row.lineHeight.var]: `${per}px`,
      [row.detailFontSize.var]: `${Math.min(12, per / 1.1)}px`,
    };
  }

  // ─── HASS PASSTHROUGH (no ChangeTracker, no bar pipeline) ─────────────────
  override set hass(hass: HomeAssistant) {
    if (!hass) return;
    this._hassProvider.hass = hass;
    for (const child of this._children) child.hass = hass;
  }

  override get hass(): HomeAssistant | null {
    return this._hassProvider.hass;
  }

  // HACore hooks that assume a single-bar DOM - neutralized here (defensive: no
  // multi path calls them, but the base versions throw / hit _updateCSS).
  override _handleHassUpdate() {
    this._log?.debug('multi: hass is forwarded to children, no bar pipeline');
  }

  override _updateDynamicElements() {
    this._log?.debug('multi: no single-bar DOM to update');
  }

  override reset() {
    this.#rendered = false;
    this._resourceManager?.remove('multiDivideHeight');
    this._children = [];
    this._container = null;
    this._shadow.replaceChildren();
  }

  // Hook: what the aggregator hides on every row (static + getter, as
  // HABase._hiddenComponents). The Card has room for everything.
  static _forcedHide: string[] = [];
  // Per-subclass like _forcedHide above: a Feature draws no shape, so its
  // glyph is not sized to fit one.
  static _iconSize: (per: number, shape: number) => number = shapedIconSize;
  // Per-subclass: each aggregator validates against its own schema variant.
  declare _configHelper: BaseConfigHelper;

  get forcedHide(): string[] {
    return (this.constructor as typeof EntityProgressMultiBase)._forcedHide;
  }

  // One stub for both: `this` in a static method is the subclass asked.
  // eslint-disable-next-line require-await -- HA contract. skipcq: JS-0116
  static async getStubConfig(): Promise<LovelaceConfig> {
    return { type: `custom:${suffixedName(this._baseClass)}`, entities: [] } as unknown as LovelaceConfig;
  }

  // Rows the aggregator occupies: explicit `rows`, else one per entity; columns
  // take a vertical card's, plus the row its upright bar needs (minGridRows).
  get _rows(): number {
    const config = this.#config;
    if (config && is.number(config.rows)) return config.rows;
    if (this.#isColumns) return CARD.layout.orientations.vertical.grid.grid_rows + 1;
    return is.array(config?.entities) ? Math.max(1, config.entities.length) : 1;
  }
}

class EntityProgressMultiCard extends EntityProgressMultiBase {
  static override _baseClass: string = META.types.multiCard.typeName;
  static configHelper = MultiCardConfigHelper;
  override _configHelper = new MultiCardConfigHelper();

  // Snap to the Sections grid: one grid item, `_rows` tall. TODO(live): tune
  // columns / min_rows against real section layouts.
  getGridOptions() {
    return this._messageGridOptions ?? { rows: this._rows, min_rows: 1, columns: 12 };
  }

  override _wrapFrame(container: HTMLElement): HTMLElement {
    this._log?.debug('multi: wrapping in ha-card (Card frame)');
    const card = document.createElement('ha-card');
    card.className = 'multi-card';
    card.append(container);
    return card;
  }

  // The Sections grid imposes our height: equal px slices of the measured
  // container (% fails on a flex item), recomputed on resize.
  override _applySizing() {
    const container = this._container;
    if (!container || this._children.length === 0) return;
    // clientHeight counts the padding the columns' frame adds.
    const apply = () => {
      const { paddingTop, paddingBottom } = getComputedStyle(container);
      this._distributeHeight(container.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom));
    };
    requestAnimationFrame(apply);
    const observer = new ResizeObserver(apply);
    observer.observe(container);
    // _applySizing can now re-run on shared config edits - drop the previous
    // observer first so they don't pile up under the same id.
    this._resourceManager?.remove('multiDivideHeight');
    this._resourceManager?.add(() => observer.disconnect(), 'multiDivideHeight');
  }
}

// No --row-size handling needed here (unlike EntityProgressFeatures'
// #fixCardStyles, which only corrects it for the top/bottom OVERLAY position):
// for the default in-flow position, HA's hui-grid-section already grows the
// tile's --row-size to match the natural, unconstrained height of the whole
// hui-card-features area - exactly like it does for a single ordinary
// feature or several native ones stacked. Nothing to fight; this class only
// needs the base's defaults (bare render, fixed compact per-child height).
class EntityProgressMultiFeature extends EntityProgressMultiBase {
  static override _baseClass: string = META.types.multiFeature.typeName;
  static configHelper = MultiFeatureConfigHelper;
  // A few px of icon can't carry a circular background - the schema drops the
  // option (YamlSchemaFactory.multiFeature), this drops the shape itself.
  static override _forcedHide: string[] = ['shape'];
  static override _iconSize = bareIconSize;
  override _configHelper = new MultiFeatureConfigHelper();
}

export { EntityProgressMultiCard, EntityProgressMultiFeature };
