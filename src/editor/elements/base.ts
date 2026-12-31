/*
 * EditorBase: the shared base class every per-card-type editor extends - builds
 * the expansion-panel form from a field definition tree and round-trips changes
 * to/from the config.
 */

import { CARD, CARD_CONTEXT, HA_CONTEXT } from '../../utils/parameters.js';
import { EDITOR_BASE_STYLE } from '../../utils/styles/editor.js';
import { is, mapOf, textOf } from '../../utils/common-checks.js';
import { initLogger, type LoggerInstance } from '../../utils/log.js';
import { HassProviderSingleton, type HomeAssistant } from '../../utils/hass-provider.js';
import type { BaseConfigHelper } from '../../card/config/config-helpers.js';
import { EditorDOMHelper, type FieldUpdateContext } from '../form/dom-helper.js';
import type { LovelaceConfig, FieldDef } from '../../utils/types.js';
import { withoutNo } from '../../card/config/schema.js';
import { buildEditorHeader } from './base/header.js';
import { fire } from './fire.js';
import {
  ISOLATED_KEYS,
  assignOrUnset,
  canonicalOrder,
  changeAsShown,
  changedTopLevelKeys,
  dropUnneeded,
  parkInertOptions,
  translateRingOrientation,
  withContextEntity,
} from '../data/config-flow.js';
import { CONTEXT_ENTITY_KEY } from '../factory.js';
import {
  FieldBuilder,
  resolveValue,
  splitFieldName,
  type EditorFieldElement,
  type SectionDef,
} from '../form/field-builder.js';

/**
 * Shared base for every per-card-type visual editor. Builds the
 * expansion-panel form from a subclass's static `_fields` tree (`EditorFactory`
 * output), and round-trips changes between the rendered `ha-selector`/chips
 * controls and the card config, via `_configHelper` (a `BaseConfigHelper`
 * subclass).
 *
 * @abstract
 * @extends HTMLElement
 */
class EditorBase extends HTMLElement {
  static _fields: Record<string, unknown> = {
    /* --- customize it
    general: {
      flat: true,
      fields: {
        entity: { name: 'entity', type: 'entity' },
      },
    },
    content: {
      title: 'editor.title.content',
      icon: 'mdi:text-short',
      fields: {
        name: { name: 'name', type: 'template' },
        secondary: { name: 'secondary', type: 'template' },
        percent: { name: 'percent', type: 'template' },
      },
    }, */
  };
  // Whether the config is whole enough to tell where an option works: the
  // Multi's shared level isn't, and settles its own way (editors.ts).
  static _parksInertOptions = true;
  // A Multi row's report would hold one row: the whole card's is on the Multi.
  static _offersIssueReport = true;
  // ─── private state ────────────────────────────────────────────────────────
  #config: LovelaceConfig = {} as LovelaceConfig;
  // Baseline for the isolated-key diff: #config is mutated by field handlers
  // between round-trips, so it can't serve.
  #lastConfig: LovelaceConfig = {} as LovelaceConfig;
  // attachShadow()'s own return value, not the nullable `shadowRoot` getter.
  readonly #shadow!: ShadowRoot;
  readonly #hassProvider: HassProviderSingleton = HassProviderSingleton.getInstance();
  readonly #dom: EditorDOMHelper = new EditorDOMHelper();
  #pendingSentConfig: LovelaceConfig | null = null;
  readonly #debug = CARD_CONTEXT.debug.editor;
  readonly #log: LoggerInstance | null = null;
  // `declare`: EditorBase is never instantiated, every subclass has its own.
  declare _configHelper: BaseConfigHelper;
  readonly #fields = new FieldBuilder({
    config: () => this.#shown,
    hass: () => this.hass,
    configHelper: () => this._configHelper,
    dom: this.#dom,
    refreshPanel: (panel) => this.#runFieldUpdate((ctx) => this.#dom.updatePanel(panel, ctx)),
  });

  // ─── LIFECYCLE ────────────────────────────────────────────────────────────

  constructor() {
    super();
    this.#shadow = this.attachShadow({ mode: 'open' });
    this.#log = initLogger(this, this.localName, this.#debug, ['setConfig']);
  }

  connectedCallback() {
    this.#render();
    this.#shadow.addEventListener(HA_CONTEXT.events.valueChanged, this.#onChanged);
  }

  disconnectedCallback() {
    this.#shadow.removeEventListener(HA_CONTEXT.events.valueChanged, this.#onChanged);
  }

  // ─── PUBLIC API ───────────────────────────────────────────────────────────

  set hass(hass: HomeAssistant) {
    if (!hass) return;
    this.#hassProvider.hass = hass;
    this.#dom.updateHass(hass);
    // unit/decimal placeholders derive from entity state, but negotiation may
    // have run before hass existed: recompute and refresh just those fields.
    this._configHelper.refreshDisplayDefaults();
    this.#updateFields(new Set(['unit', 'decimal']));
  }

  get hass(): HomeAssistant | null {
    return this.#hassProvider.hass;
  }

  // HA hands a feature's editor its host card's context
  // (hui-element-editor.ts): the entity rendered when the feature sets none.
  // prettier-ignore
  // eslint-disable-next-line accessor-pairs -- Home Assistant only writes it
  set context(context: { entity_id?: string } | undefined) { // skipcq: JS-0041 -- Home Assistant only writes it
    const inherited = context?.entity_id;
    if (inherited === this.#config[CONTEXT_ENTITY_KEY]) return;
    this.#config = { ...this.#config, [CONTEXT_ENTITY_KEY]: inherited };
    if (Object.keys(this.#lastConfig).length === 0) return;
    this._configHelper.config = withContextEntity(this.#lastConfig, inherited);
    this._configHelper.refreshDisplayDefaults();
    this.#updateFields();
  }

  // The config as the form reads it, and the card: a false that says no is an
  // option not set.
  get #shown(): LovelaceConfig {
    return this.#config && withoutNo(this.#config);
  }

  setConfig(config: LovelaceConfig) {
    if (!config) throw new Error(CARD.config.configError);
    // _-prefixed keys are ephemeral UI state: kept across setConfig, stripped
    // before config-changed so HA never saves them.
    const uiState = Object.fromEntries(Object.entries(this.#config ?? {}).filter(([k]) => k.startsWith('_')));
    // Not diffed against #config: field handlers already updated it, so the
    // diff would be empty.
    const changed = changedTopLevelKeys(config, this.#lastConfig);
    this.#lastConfig = config;
    this._configHelper.config = withContextEntity(config, uiState[CONTEXT_ENTITY_KEY]);
    this.#config = { ...config, ...uiState };
    // Only isolated leaf keys refresh just their own fields; anything else
    // takes the full pass.
    if (changed.size > 0 && [...changed].every((key) => ISOLATED_KEYS.has(key))) {
      this.#updateFields(changed);
    } else {
      this.#updateFields();
    }
  }

  // ─── RENDER (once) ────────────────────────────────────────────────────────

  #render() {
    if (this.#shadow.querySelector('.editor')) return;

    const style = document.createElement('style');
    style.textContent = EDITOR_BASE_STYLE;

    const container = document.createElement('div');
    container.className = 'editor';

    container.appendChild(
      buildEditorHeader({
        host: this,
        shadow: this.#shadow,
        dom: this.#dom,
        hassProvider: this.#hassProvider,
        configHelper: () => this._configHelper,
        lastConfig: () => this.#lastConfig,
        offersIssueReport: (this.constructor as typeof EditorBase)._offersIssueReport,
        parksInertOptions: (this.constructor as typeof EditorBase)._parksInertOptions,
      }),
    );

    for (const def of Object.values((this.constructor as typeof EditorBase)._fields)) {
      container.appendChild(this.#fields.buildExpansionPanel(def as SectionDef));
    }

    this.#shadow.append(style, container);
    // HA may set the config before connecting: that pass found no field yet.
    this.#updateFields();
  }

  // ─── UPDATE (every setConfig) ─────────────────────────────────────────────

  // CF5 - issue (major) resolved - setConfig() runs on every YAML keystroke
  // (the visual editor stays mounted): the full field pass is rAF-coalesced.
  // Widest scope requested for the pending frame: null = no frame pending,
  // 'full' wins, otherwise the keys of successive calls are unioned.
  #pendingScope: 'full' | Set<string> | null = null;

  #updateFields(changedKeys?: Set<string>) {
    const frameScheduled = this.#pendingScope !== null;
    if (changedKeys === undefined) {
      this.#pendingScope = 'full';
    } else if (this.#pendingScope !== 'full') {
      const set = this.#pendingScope ?? new Set<string>();
      for (const key of changedKeys) set.add(key);
      this.#pendingScope = set;
    }
    if (frameScheduled) return;
    requestAnimationFrame(() => {
      const scope = this.#pendingScope;
      this.#pendingScope = null;
      if (scope === 'full') this.#runFieldUpdate((ctx) => this.#dom.updateAll(ctx));
      else if (scope) this.#runFieldUpdate((ctx) => this.#dom.updateKeys(scope, ctx));
    });
  }

  // template/action fields (and custom_theme_editor) read the raw config: the
  // validated one falls back to a default while an expression is malformed
  // mid-typing. Others read the negotiated config so entity defaults show.
  #runFieldUpdate(walk: (ctx: FieldUpdateContext) => void) {
    const negotiated = this._configHelper.config;
    walk({
      config: this.#shown,
      resolveValue: (def, raw) => resolveValue(def, raw, negotiated),
      negotiated,
      resolveType: (def, c) => this.#fields.getSelectorForType(textOf(is.func(def.type) ? def.type(c) : def.type)),
    });
  }

  // ─── SUB-EDITOR HOST ──────────────────────────────────────────────────────
  // For a subclass hosting an editor of its own (the Multi, see editors.ts):
  // the raw config, and a write through the same path a field write takes.
  get _rawConfig(): LovelaceConfig {
    return this.#config;
  }

  // Replaces, never merges: the Multi cascade's job includes taking a key off
  // the shared level, and a spread would put it straight back.
  _replaceConfig(next: LovelaceConfig) {
    this.#config = next;
    this.#updateFields();
    this.#sendConfig(this.#config);
  }

  // The form itself, so a host can put something else in its place.
  get _formEl(): HTMLElement | null {
    return this.#shadow.querySelector('.editor');
  }

  // ─── EVENTS ───────────────────────────────────────────────────────────────

  #handleVirtualField(def: FieldDef, value: unknown) {
    if (!def.onVirtualChange) return;
    const { onVirtualChange } = def;
    const newConfig = changeAsShown(this.#config, (shown) => onVirtualChange(value, shown));
    // null refuses the change: the control already shows it, so it is reset.
    if (newConfig === null) this.#dom.resetValue(def.name, def.resolveVirtual?.(this.#shown));
    if (newConfig) {
      this.#config = newConfig;
      // HA may skip setConfig back when the stripped config is unchanged.
      this.#updateFields();
      this.#sendConfig(newConfig);
    }
  }

  // The parent stays even once emptied: its presence is what turns the section
  // on - its toggle reads it, and a bare `watermark: {}` draws both marks.
  #handleNestedField(parentKey: string, childKey: string, value: unknown) {
    this.#config = { ...this.#config, [parentKey]: assignOrUnset(mapOf(this.#config[parentKey]), childKey, value) };
    this.#sendConfig(this.#config);
  }

  // The typed text stays while the field has the focus, then the value in use
  // comes back.
  readonly #refused = new WeakSet<HTMLElement>();

  #refuse(target: HTMLElement, def: FieldDef) {
    if (this.#refused.has(target)) return;
    this.#refused.add(target);
    const restore = () => {
      this.#refused.delete(target);
      this.#dom.resetValue(def.name, this.#config[def.target ?? def.name]);
    };
    target.addEventListener('focusout', restore, { once: true });
  }

  #handleStdField(def: FieldDef | undefined, key: string, value: unknown) {
    const newConfig = assignOrUnset(this.#config, def?.target ?? key, value);
    if (is.nullishOrEmptyString(value) && def?.onClear) this.#config = def.onClear(newConfig);
    else this.#config = def?.onChange ? def.onChange(value, newConfig) : newConfig;
    this.#sendConfig(this.#config);
  }

  readonly #onChanged = (e: Event) => {
    const target = e.target as EditorFieldElement;
    const key = target.id;
    const { detail } = e as CustomEvent<{ value?: unknown } | null>;
    if (!key || !detail || !('value' in detail)) return;

    const def = this.#dom.get(key)?._fieldDef;
    let value = detail.value;

    if (def?.virtual) {
      this.#handleVirtualField(def, value);
      return;
    }

    const isInverted = target?.isInverted ?? false;
    const { parentKey, childKey } = splitFieldName(key);

    if (isInverted) value = !value;

    if (childKey !== null) this.#handleNestedField(parentKey, childKey, value);
    else if (def?.accepts && !is.nullishOrEmptyString(value) && !def.accepts(value)) this.#refuse(target, def);
    else this.#handleStdField(def, key, value);
  };

  // Last word on a config before it leaves: options without effect are parked.
  _settle(config: LovelaceConfig): LovelaceConfig {
    return parkInertOptions(translateRingOrientation(config));
  }

  // CF5 - issue (major) resolved - each config-changed round trip re-validates
  // and re-renders the preview; a held number spinner (~20-30 input/s) made
  // Chrome report "Page Unresponsive". Bursts are rAF-coalesced to one
  // dispatch.
  #sendConfig(rawConfig: LovelaceConfig) {
    const frameScheduled = this.#pendingSentConfig !== null;
    const config = dropUnneeded(this._settle(rawConfig), this.#lastConfig, this._configHelper._yamlSchema);
    this.#config = config;
    // Strip _-prefixed UI keys and dotted top-level keys (no option is spelled
    // so; a legacy lengthField wrote inert ones), then normalize key order.
    this.#pendingSentConfig = canonicalOrder(
      Object.fromEntries(
        Object.entries(config).filter(([key]) => !key.startsWith('_') && !key.includes('.')),
      ) as LovelaceConfig,
    );
    if (frameScheduled) return;

    requestAnimationFrame(() => {
      const clean = this.#pendingSentConfig;
      this.#pendingSentConfig = null;
      this.#log?.debug('config-changed →', clean);
      fire(this, HA_CONTEXT.events.configChanged, { config: clean });
    });
  }
}

export { EditorBase };
