/*
 * The chip-based selector components used by the visual editor: multi-select
 * (bar_effect, hide) and single-select mode chips (min/max value mode, theme
 * mode, bar_stack mode...).
 */

import { CARD, HA_CONTEXT, suffixedName } from '../../utils/parameters.js';
import { CHIPS_HOST_STYLE } from '../../utils/styles/editor.js';
import { is } from '../../utils/common-checks.js';
import { defineElement } from '../../utils/register.js';
import { fire } from './fire.js';
import type { LovelaceConfig } from '../../utils/types.js';
import { HAS_EFFECT, densityForcedHide, hasStraightBar, isAutoColorMode } from '../../card/config/schema.js';

/**
 * Shared base for the editor's chip-based selector custom elements: builds
 * the `<style>` + label + chip-set shadow DOM once (`_buildChipSet`), renders
 * chip labels from an optional localized map (`_labels`/`_chipLabel`), and
 * wires per-chip click handlers. Concrete subclasses implement `_buildDOM()`/
 * `_render()` and the selection model (multi-select vs single-select, see
 * `EntityProgressModeChips`).
 *
 * @abstract
 * @extends HTMLElement
 */
// `_labels` is an optional localized display-label map (value → label string),
// set by the editor from translations - keyed dynamically per field, so kept
// as a plain index signature rather than a fixed interface.
abstract class ChipsBase extends HTMLElement {
  // CF5 - issue (major) resolved - setLabels() runs before connection, while
  // the chips Map is empty: labels are stored and applied at build time.
  _labels: Record<string, string> | null = null;
  // Shared by every concrete chip set - written by _buildChipSet, read by
  // this class's own setLabels below and each subclass's own _render/toggle.
  _chips = new Map<string, HTMLButtonElement>();
  #labelText = '';
  #labelEl: HTMLElement | null = null;
  // Always assigned first thing in connectedCallback, before _buildDOM()/
  // _render() (the only methods that read it) can run.
  #shadow!: ShadowRoot;

  abstract _buildDOM(): void;
  abstract _render(): void;

  connectedCallback() {
    this.#shadow = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
    if (!this.#shadow.querySelector('.chip-set')) this._buildDOM();
    this._render();
  }

  // The chip list can change after build (density drops 'single_line' on a
  // vertical layout): rebuilt, not patched. No-op before the first build.
  _rebuildChips() {
    if (!this.#shadow?.querySelector('.chip-set')) return;
    this.#shadow.replaceChildren();
    this._chips.clear();
    this.#labelEl = null;
    this._buildDOM();
    this._render();
  }

  get label(): string {
    return this.#labelText;
  }

  set label(val: string) {
    this.#labelText = val ?? '';
    if (this.#labelEl) this.#labelEl.textContent = this.#labelText;
  }

  _chipLabel(value: string): string {
    return this._labels?.[value] ?? value;
  }

  setLabels(labels: Record<string, string> | null) {
    this._labels = labels ?? null;
    for (const [value, chip] of this._chips) chip.textContent = this._chipLabel(value);
  }

  // Every chip set reports the same way, only the payload shape differs (an
  // array for the multi-selects, one mode name for EntityProgressModeChips).
  _emit(value: unknown) {
    fire(this, HA_CONTEXT.events.valueChanged, { value });
  }

  _createChip(value: string, onToggle: (value: string) => void): HTMLButtonElement {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = this._chipLabel(value);
    chip.addEventListener('click', (clickEvent) => {
      clickEvent.stopPropagation();
      onToggle(value);
    });
    return chip;
  }

  _buildChipSet(values: string[], onToggle: (value: string) => void, extraClass?: string) {
    const style = document.createElement('style');
    style.textContent = CHIPS_HOST_STYLE;
    const frag: HTMLElement[] = [style];
    if (this.#labelText) {
      this.#labelEl = document.createElement('div');
      this.#labelEl.className = 'lbl';
      this.#labelEl.textContent = this.#labelText;
      frag.push(this.#labelEl);
    }
    const chipSet = document.createElement('div');
    chipSet.className = extraClass ? `chip-set ${extraClass}` : 'chip-set';
    for (const value of values) {
      const chip = this._createChip(value, onToggle);
      chipSet.appendChild(chip);
      this._chips.set(value, chip);
    }
    frag.push(chipSet);
    this.#shadow.append(...frag);
  }
}

// Array-valued chip sets (bar_effect, hide): same selection/config round trip,
// only which chips a selection blocks or forces differs. @abstract
abstract class MultiSelectChipsBase extends ChipsBase {
  _selected: string[] = [];
  _config: LovelaceConfig = {} as LovelaceConfig;

  get value(): string[] {
    return this._selected;
  }

  set value(val: string[]) {
    this._selected = is.array(val) ? val : [];
    this._render();
  }

  updateConfig(config: LovelaceConfig) {
    this._config = config ?? ({} as LovelaceConfig);
    this._render();
  }

  // Membership toggle shared by both concrete sets: drop the value when it is
  // already picked, otherwise add it and evict whatever it blocks.
  _toggled(value: string, blocked: string[] = []): string[] {
    return this._selected.includes(value)
      ? this._selected.filter((v) => v !== value)
      : [...this._selected.filter((v) => !blocked.includes(v)), value];
  }
}

/**
 * Multi-select chips for `icon_animation`: toggles a set of visual bar
 * effects, hiding/blocking chips that are mutually incompatible with the
 * current selection (`effectIncompatibilities`).
 *
 * @extends MultiSelectChipsBase
 */
class EntityProgressEffectChips extends MultiSelectChipsBase {
  static ELEMENT_NAME = suffixedName('entity-progress-effect-chips');
  // Three effects paint the fill themselves, so they only exist while nothing
  // else is painting it - one rule, not three copies to keep in agreement.
  static #AUTO_COLOR_ONLY = (c: LovelaceConfig) => isAutoColorMode(c.bar_color_mode);
  // The ring draws no .inner for radius or shimmer to act on.
  static #STRAIGHT_BAR_ONLY = hasStraightBar;
  // The crest rides the top of a fill rising upward.
  static #RISING_FILL_ONLY = (c: LovelaceConfig) =>
    c.bar_orientation === 'up' && HAS_EFFECT.barOrientationUp(c) && !c.center_zero;
  static #EFFECTS: { value: string; showIf?: (c: LovelaceConfig) => boolean }[] = [
    { value: 'radius', showIf: EntityProgressEffectChips.#STRAIGHT_BAR_ONLY },
    { value: 'glass', showIf: EntityProgressEffectChips.#AUTO_COLOR_ONLY },
    { value: 'gradient', showIf: EntityProgressEffectChips.#AUTO_COLOR_ONLY },
    { value: 'gradient_reverse', showIf: EntityProgressEffectChips.#AUTO_COLOR_ONLY },
    { value: 'shimmer', showIf: EntityProgressEffectChips.#STRAIGHT_BAR_ONLY },
    { value: 'shimmer_reverse', showIf: EntityProgressEffectChips.#STRAIGHT_BAR_ONLY },
    { value: 'wave', showIf: EntityProgressEffectChips.#RISING_FILL_ONLY },
    { value: 'boil', showIf: EntityProgressEffectChips.#RISING_FILL_ONLY },
  ];

  // Shared with the runtime guard in HACore._handleBarEffect - see
  // CARD.style.dynamic.progressBar.effectIncompatibilities.
  static get #INCOMPATIBLE(): Record<string, string[]> {
    return CARD.style.dynamic.progressBar.effectIncompatibilities;
  }

  _buildDOM() {
    this._buildChipSet(
      EntityProgressEffectChips.#EFFECTS.map((effect) => effect.value),
      (value) => this._emit(this._toggled(value, EntityProgressEffectChips.#INCOMPATIBLE[value] ?? [])),
    );
  }

  _render() {
    if (!this._chips.size) return;
    // A chip hidden mid-selection (bar_color_mode left 'auto') must leave the
    // selection too, or it stays in config with no way to remove it.
    const stillHidden: string[] = [];
    for (const effect of EntityProgressEffectChips.#EFFECTS) {
      const chip = this._chips.get(effect.value);
      if (!chip) continue;
      const visible = !effect.showIf || effect.showIf(this._config);
      const blocked = (EntityProgressEffectChips.#INCOMPATIBLE[effect.value] ?? []).some((v) =>
        this._selected.includes(v),
      );
      const isVisible = visible && !blocked;
      chip.style.display = isVisible ? '' : 'none';
      chip.classList.toggle('selected', this._selected.includes(effect.value));
      if (!isVisible && this._selected.includes(effect.value)) stillHidden.push(effect.value);
    }
    if (stillHidden.length) {
      this._selected = this._selected.filter((v) => !stillHidden.includes(v));
      this._emit(this._selected);
    }
  }
}

defineElement(EntityProgressEffectChips.ELEMENT_NAME, EntityProgressEffectChips);

/**
 * Multi-select chips for the `hide` option: toggles which card components
 * (icon, name, value, unit, secondary info, progress bar) are hidden. The
 * offered item list is restricted per field via the `items` setter (e.g.
 * Template/Badge Template never offer `unit`).
 *
 * @extends MultiSelectChipsBase
 */
class EntityProgressHideChips extends MultiSelectChipsBase {
  static ELEMENT_NAME = suffixedName('entity-progress-hide-chips');
  #items: string[] = [];

  get items(): string[] {
    return this.#items;
  }

  // Derived from the variant's schema (EditorFactory.hideChipsItems), so no
  // chip is offered that jinjaOrArrayWithValidatedElem would strip on save.
  set items(list: string[]) {
    this.#items = is.array(list) ? list : [];
  }

  _buildDOM() {
    this._buildChipSet(this.#items, (value) => this.#toggle(value));
  }

  // value/unit only render inside secondary_info's row: moot, so hidden from
  // the picker, once density forces that row away.
  #mootItems(): string[] {
    return densityForcedHide(this._config).length ? ['value', 'unit'] : [];
  }

  #toggle(value: string) {
    if (densityForcedHide(this._config).includes(value)) return;
    this._emit(this._toggled(value));
  }

  _render() {
    // Locked on: the card hides these whatever the field says.
    const forced = densityForcedHide(this._config);
    const moot = this.#mootItems();
    for (const [item, chip] of this._chips) {
      const isForced = forced.includes(item);
      chip.classList.toggle('selected', isForced || this._selected.includes(item));
      chip.classList.toggle('forced', isForced);
      chip.style.display = moot.includes(item) ? 'none' : '';
    }
  }
}

defineElement(EntityProgressHideChips.ELEMENT_NAME, EntityProgressHideChips);

// Single-select: exactly one mode is always active (no deselect-to-empty).
// `modes` is per-instance, like HideChips's `items`.
class EntityProgressModeChips extends ChipsBase {
  static ELEMENT_NAME = suffixedName('entity-progress-mode-chips');
  #selected: string | null = null;
  #modes: string[] = [];

  get modes(): string[] {
    return this.#modes;
  }

  set modes(list: string[]) {
    const next = is.nonEmptyArray(list) ? (list as string[]) : [];
    if (next.length === this.#modes.length && next.every((mode, i) => mode === this.#modes[i])) return;
    this.#modes = next;
    // The selected mode may have just left the list (single_line on a vertical
    // card); the config is fixed by the layout field's onChange.
    if (this.#selected !== null && !next.includes(this.#selected)) this.#selected = next[0] ?? null;
    this._rebuildChips();
  }

  _buildDOM() {
    this.#selected ??= this.#modes[0];
    // 2-mode sets render as one fused pill (.chip-set.segmented).
    const segmented = this.#modes.length === 2;
    // toggle, not add: a rebuild after the list grew past two must drop the
    // class.
    this.classList.toggle('inline-row', segmented);
    this._buildChipSet(this.#modes, (value) => this.#select(value), segmented ? 'segmented' : undefined);
  }

  #select(value: string) {
    if (value === this.#selected) return;
    this.#selected = value;
    this._render();
    this._emit(value);
  }

  get value(): string {
    return this.#selected ?? this.#modes[0];
  }

  set value(val: string) {
    this.#selected = this.#modes.includes(val) ? val : this.#modes[0];
    this._render();
  }

  _render() {
    for (const [item, chip] of this._chips) chip.classList.toggle('selected', item === this.#selected);
  }
}
defineElement(EntityProgressModeChips.ELEMENT_NAME, EntityProgressModeChips);

export { EntityProgressEffectChips };
export { EntityProgressHideChips };
export { EntityProgressModeChips };
