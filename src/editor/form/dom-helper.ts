/*
 * EditorDOMHelper: registers and reactively updates the visual editor's form
 * fields (value, visibility, width, selector) as the config changes.
 */

import { HA_CONTEXT } from '../../utils/parameters.js';
import { is, textOf } from '../../utils/common-checks.js';
import type { HomeAssistant } from '../../utils/hass-provider.js';
import type { LovelaceConfig, Config, FieldDef } from '../../utils/types.js';
import type { EditorFieldElement } from './field-builder/field-element.js';
import { DOMHelper } from '../../card/dom/dom-helpers.js';
import { SCHEMA_DEFAULTS, isToggleDomainEntity, markInner, type WatermarkMark } from '../../card/config/schema.js';

// HA's ha-expansion-panel, reduced to the properties the editor reads or sets.
export type HaExpansionPanel = HTMLElement & { header: string; outlined: boolean; expanded: boolean };

// A registered field element with the lazily-cached reference to its owning
// panel (undefined = not yet resolved, null = flat/no panel).
type PanelAwareField = EditorFieldElement & { _ownerPanel?: HaExpansionPanel | null; _anchor?: Comment };

// A field's owning panel (null for flat `general`), resolved lazily: fields
// join their panel only after registration. A hidden field asks its anchor.
const ownerPanel = (el: PanelAwareField): HaExpansionPanel | null => {
  if (el._ownerPanel === undefined) {
    const placed = el.parentNode ? el : el._anchor?.parentElement;
    el._ownerPanel = placed?.closest('ha-expansion-panel') ?? null;
  }
  return el._ownerPanel;
};

// A hidden field leaves the DOM, as in ha-form: display: none still rendered
// and restyled it on each panel opening. The anchor keeps its place.
const setFieldShown = (el: PanelAwareField, shown: boolean) => {
  if (shown) {
    el._anchor?.replaceWith(el);
    return;
  }
  if (!el.parentNode) return;
  el._anchor ??= document.createComment(el.id);
  el.replaceWith(el._anchor);
};

// What updateAll/updatePanel/updateKeys/_updateField need to resolve one field
// (built once per pass by EditorBase#runFieldUpdate).
type FieldUpdateContext = {
  config: LovelaceConfig;
  resolveValue: (def: FieldDef, config: LovelaceConfig) => unknown;
  negotiated: Config | null;
  resolveType: ((def: FieldDef, config: LovelaceConfig) => Record<string, unknown>) | null;
};

class EditorDOMHelper extends DOMHelper<string, PanelAwareField> {
  // ─── Field registration ───────────────────────────────────────────────────

  /**
   * Registers a field element and its definition.
   * Wraps DOMHelper.register() — the def is stored on the element directly
   * so it travels with it without needing a separate Map.
   */
  registerField(name: string, el: EditorFieldElement, def: FieldDef) {
    el._fieldDef = def;
    this.register(name, el);
  }

  // ─── hass propagation ─────────────────────────────────────────────────────

  /**
   * Propagates hass to all registered field elements.
   * Batched in a single RAF call.
   */
  updateHass(hass: HomeAssistant) {
    this.enqueue('__hass__', 'hass', () => {
      for (const el of this._domElements.values()) {
        if (el.hass !== hass) el.hass = hass;
      }
    });
  }

  // ─── Field value ──────────────────────────────────────────────────────────

  /**
   * Updates the value of a ha-selector field.
   * Skipped if value hasn't changed.
   */
  updateValue(name: string, newVal: unknown) {
    this.enqueue(name, 'value', () => {
      const el = this._domElements.get(name);
      if (!el) return;
      if (el.value !== newVal) el.value = newVal;
    });
  }

  // An ha-input-chip removes its own node: emptied first, Lit rebuilds every
  // chip instead of trusting the parts it still holds.
  resetValue(name: string, value: unknown) {
    this.enqueue(name, 'value', () => {
      const el = this._domElements.get(name);
      if (!el) return;
      el.value = [];
      requestAnimationFrame(() => {
        el.value = value;
      });
    });
  }

  // ─── Visibility ───────────────────────────────────────────────────────────

  /**
   * Shows or hides a field.
   * Batched via RAF.
   */
  updateVisibility(name: string, visible: boolean) {
    this._cachedUpdate(name, 'display', visible, (el, v) => setFieldShown(el, Boolean(v)));
  }

  // ─── Placeholder ──────────────────────────────────────────────────────────

  // Greyed hint of an empty field; recomputed each pass (decimal's follows the
  // unit).
  updatePlaceholder(name: string, placeholder: string) {
    this._cachedUpdate(name, 'placeholder', placeholder, (el, v) => {
      el.placeholder = textOf(v);
    });
  }

  // Kept out of _updateField for its cognitive-complexity budget.
  _applyPlaceholder(name: string, def: FieldDef, config: LovelaceConfig, negotiated: Config | null) {
    if (!def.placeholder) return;
    this.updatePlaceholder(name, textOf(def.placeholder(config, negotiated)));
  }

  // ─── Action selector default ──────────────────────────────────────────────

  /**
   * Updates the ui-action selector with the effective default_action so that
   * the native ha-selector renders "Default (action-name)" inside the box.
   */
  _updateActionSelector(name: string, def: FieldDef, config: LovelaceConfig) {
    const key = def.target ?? def.name;
    let defaultAction = SCHEMA_DEFAULTS.actions[key] ?? 'none';
    if (key === 'icon_tap_action' && is.string(config.entity) && isToggleDomainEntity(config.entity))
      defaultAction = HA_CONTEXT.actions.toggle.action;
    this.updateSelector(name, { 'ui-action': { default_action: defaultAction } });
  }

  // ─── Dynamic selector ─────────────────────────────────────────────────────

  // _cachedUpdate's identity check never matches a fresh object each pass and
  // re-rendered the selector; compare the serialised form.
  #cachedObjectUpdate<T>(name: string, suffix: string, value: T, apply: (el: PanelAwareField, value: T) => void) {
    const cacheKey = `${name}:${suffix}`;
    const serialized = JSON.stringify(value);
    if (this._appliedValues.get(cacheKey) === serialized) return;

    this.enqueue(name, suffix, () => {
      const el = this._domElements.get(name);
      if (!el) return;
      apply(el, value);
      this._appliedValues.set(cacheKey, serialized);
    });
  }

  /**
   * Updates the selector of a ha-selector field. Used for fields whose options
   * depend on another field (e.g. attribute → entity).
   */
  updateSelector(name: string, selector: Record<string, unknown>) {
    this.#cachedObjectUpdate(name, 'selector', selector, (el, value) => {
      el.selector = value;
    });
  }

  // ─── Bulk update ──────────────────────────────────────────────────────────

  // Resolves the field's `context` map from the config, applied only on change.
  _applyContext(name: string, contextDef: Record<string, string>, config: LovelaceConfig) {
    const resolved = Object.fromEntries(
      Object.entries(contextDef).map(([key, configKey]) => [key, config[configKey] ?? '']),
    );
    this.#cachedObjectUpdate(name, 'context', resolved, (el, value) => {
      el.context = value;
    });
  }

  // Shared by updateAll/updatePanel/updateKeys: they differ only in which
  // fields they reach.
  #forEachField(predicate: (def: FieldDef, panel: HaExpansionPanel | null) => boolean, ctx: FieldUpdateContext) {
    for (const [name, el] of this._domElements) {
      const def = el._fieldDef;
      if (!def) continue;
      const panel = ownerPanel(el);
      if (!predicate(def, panel)) continue;
      this._updateField(name, def, ctx);
    }
  }

  // Skips fields in a collapsed panel (lazy-rendered); updatePanel catches them
  // up.
  updateAll(ctx: FieldUpdateContext) {
    this.#forEachField((_def, panel) => !panel || panel.expanded, ctx);
  }

  // Called on `expanded-will-change` so a just-opened panel catches up.
  updatePanel(panel: HaExpansionPanel, ctx: FieldUpdateContext) {
    this.#forEachField((_def, p) => p === panel, ctx);
  }

  // For isolated config keys (nothing else depends on them); a field's key is
  // `target ?? name`. Skips collapsed panels like updateAll.
  updateKeys(keys: Set<string>, ctx: FieldUpdateContext) {
    this.#forEachField((def, panel) => keys.has(def.target ?? def.name) && (!panel || panel.expanded), ctx);
  }

  _updateField(name: string, def: FieldDef, ctx: FieldUpdateContext) {
    const { config, resolveValue, negotiated, resolveType } = ctx;
    if (def.showIf) {
      const shown = def.showIf(config, negotiated);
      this.updateVisibility(name, shown);
      // Out of the DOM: caught up in full on the pass that shows it again.
      if (!shown) return;
    }

    // Dynamic type (e.g. bar_orientation offers 'up' only where it has an
    // effect).
    if (is.func(def.type) && resolveType) {
      this.updateSelector(name, resolveType(def, config));
    }

    if (def.selectorOf) this._applyAttributeSource(name, def.selectorOf, config);

    if (def.context) {
      this._applyContext(name, def.context, config);
    }

    // Placeholder (negotiated default shown greyed - e.g. unit/decimal)
    this._applyPlaceholder(name, def, config, negotiated);

    this._applyModes(name, def, config);

    // Virtual fields: no value in config, showIf alone drives them.
    if (def.virtual) {
      this._updateVirtualValue(name, def, config);
      return;
    }

    const raw = resolveValue(def, config);
    const val = def.invert ? !raw : raw;
    this.updateValue(name, val);

    const el = this._domElements.get(name);
    if (el && is.func(el.updateConfig)) el.updateConfig(config);

    if (def.type === 'action') this._updateActionSelector(name, def, config);
  }

  // The entity whose attributes the field lists.
  _applyAttributeSource(name: string, source: string, config: LovelaceConfig) {
    // '.value.' (WATERMARK_ENTITY_PATHS) steps through a mark wrapper that a
    // short form ({ entity } directly) lacks: markInner unwraps both.
    const resolved = source.split('.').reduce<unknown>((obj, k) => {
      if (k === 'value') return markInner(obj as WatermarkMark);
      return (obj as Record<string, unknown>)?.[k];
    }, config);
    // The source can be a non-string shape (watermark.low: { jinja }); the
    // attribute selector needs an entity-id string, so anything else is ''.
    this.updateSelector(name, { attribute: { entity_id: is.string(resolved) ? resolved : '' } });
  }

  // Applied before the value: it falls back to the first chip when its own left
  // the list.
  _applyModes(name: string, def: FieldDef, config: LovelaceConfig) {
    if (!is.func(def.modes)) return;
    const chips = this._domElements.get(name);
    if (chips) chips.modes = def.modes(config);
  }

  _updateVirtualValue(name: string, def: FieldDef, config: LovelaceConfig) {
    if (!def.resolveVirtual) return;
    this.updateValue(name, def.resolveVirtual(config));
  }
}

export { EditorDOMHelper, setFieldShown };
export type { FieldUpdateContext };
