import { HA_CONTEXT, suffixedName } from '../../../utils/parameters.js';
import { is, textOf } from '../../../utils/common-checks.js';
import type { HomeAssistant } from '../../../utils/hass-provider.js';
import { buildAddButton, buildDeleteButton } from './buttons.js';
import { fire } from '../fire.js';
import { withEntity } from '../../data/entity-attribute.js';

// `ha-selector`: its `.selector`/`.value` shape depends on the configured
// selector type - too heterogeneous to model beyond "some value".
type HaSelectorElement = HTMLElement & {
  hass: HomeAssistant | null;
  selector: Record<string, unknown>;
  value: unknown;
  label?: string;
  required?: boolean;
};

// The row's own editor, addressed by tag rather than imported: EditorBase
// already imports this file, and a cycle around a class whose fields are
// static (EditorFactory.buildMultiRow() runs at module load) fails as a
// silent undefined, not as an error.
const MULTI_CARD_ROW_EDITOR_NAME = suffixedName('entity-progress-multi-card-row-editor');
const MULTI_FEATURE_ROW_EDITOR_NAME = suffixedName('entity-progress-multi-feature-row-editor');

// "Open row N" - raised by the list, answered by whoever hosts it.
const EDIT_ROW_EVENT = 'epb-edit-row';

/**
 * Shared base for custom elements that edit an array of row-objects: label,
 * list, add button, build-once-then-render lifecycle and delete-by-index.
 * Subclasses supply the stylesheet, the row class and the row contents.
 *
 * @extends HTMLElement
 */
// Rows differ in shape per list (bar_stack entities vs custom_theme zones):
// kept loose rather than a shared interface.
const hasEntity = (item: Record<string, unknown>): boolean => Boolean(item.entity);
const asWritten = (row: unknown): unknown => row;

abstract class ListEditorBase extends HTMLElement {
  _labelText = '';
  _value: Record<string, unknown>[] = [];
  _list: HTMLElement | null = null;
  _labelEl: HTMLElement | null = null;
  _addBtn: HTMLElement | null = null;
  _addLabel = '';
  _hass: HomeAssistant | null = null;
  // Assigned first thing in connectedCallback, before _buildDOM() reads it.
  _shadow!: ShadowRoot;

  abstract _styleText: string;
  abstract _rowClass: string;
  abstract _buildRow(item: Record<string, unknown>, index: number): Node[];

  // Rows that do not count are dropped from the dispatched value.
  _isFilled: (item: Record<string, unknown>) => boolean = hasEntity;
  // A row as the list edits it, from the form it is written in.
  _asItem: (row: unknown) => unknown = asWritten;

  _buildDOM() {
    const style = document.createElement('style');
    style.textContent = this._styleText;
    this._labelEl = document.createElement('div');
    this._labelEl.className = 'lbl';
    this._labelEl.textContent = this._labelText;
    this._list = document.createElement('div');
    this._addBtn = buildAddButton(this._addLabel, () => {
      this._value = [...this._value, {}];
      this._render();
    });
    const addRow = document.createElement('div');
    addRow.className = 'add-row';
    addRow.appendChild(this._addBtn);
    this._shadow.append(style, this._labelEl, this._list, addRow);
  }

  _dispatch() {
    const clean = this._value.filter((item) => this._isFilled(item));
    fire(this, HA_CONTEXT.events.valueChanged, { value: clean.length ? clean : undefined });
  }

  _render() {
    const list = this._list;
    if (!list) return;
    list.innerHTML = '';
    this._value.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = this._rowClass;
      row.append(...this._buildRow(item, index));
      list.appendChild(row);
    });
  }

  get hass(): HomeAssistant | null {
    return this._hass;
  }

  set hass(hass: HomeAssistant) {
    this._hass = hass;
    for (const el of this.shadowRoot?.querySelectorAll(HA_CONTEXT.elements.selector) ?? [])
      (el as HaSelectorElement).hass = hass;
  }

  connectedCallback() {
    this._shadow = this.shadowRoot ?? this.attachShadow({ mode: 'open' });
    if (!this._list) this._buildDOM();
    this._render();
  }

  get label(): string {
    return this._labelText;
  }

  set label(val: string) {
    this._labelText = val ?? '';
    if (this._labelEl) this._labelEl.textContent = this._labelText;
  }

  setAddLabel(val: string) {
    this._addLabel = val ?? this._addLabel;
    if (this._addBtn?.lastChild) this._addBtn.lastChild.textContent = this._addLabel;
  }

  get value(): Record<string, unknown>[] {
    return this._value;
  }

  set value(val: unknown[]) {
    this._value = is.array(val) ? val.map(this._asItem).filter(is.plainObject) : [];
    this._render();
  }

  _deleteRow(index: number) {
    this._value = this._value.filter((_, i) => i !== index);
    this._render();
    this._dispatch();
  }

  _updateItem(index: number, patch: Record<string, unknown>) {
    this.#replaceItem(index, { ...this._value[index], ...patch });
  }

  #replaceItem(index: number, next: Record<string, unknown>) {
    this._value = this._value.map((item, i) => (i === index ? next : item));
    this._render();
    this._dispatch();
  }

  _buildSelectorField({
    selector,
    value,
    label,
    fullWidth = false,
    required,
    onChange,
  }: {
    selector: Record<string, unknown>;
    value: unknown;
    label?: string;
    fullWidth?: boolean;
    required?: boolean;
    onChange: (value: unknown) => void;
  }): HaSelectorElement {
    const el = document.createElement(HA_CONTEXT.elements.selector) as HaSelectorElement;
    el.hass = this._hass;
    el.selector = selector;
    if (label) el.label = label;
    if (fullWidth) el.style.width = '100%';
    if (required !== undefined) el.required = required;
    el.value = value;
    el.addEventListener(HA_CONTEXT.events.valueChanged, (e: Event) => {
      const evt = e as CustomEvent<{ value: unknown }>;
      evt.stopPropagation();
      onChange(evt.detail.value);
    });
    return el;
  }

  _entityField(item: Record<string, unknown>, index: number): HaSelectorElement {
    return this._buildSelectorField({
      selector: { entity: {} },
      value: item.entity ?? '',
      required: false,
      fullWidth: true,
      onChange: (value) => this.#replaceItem(index, withEntity(item, textOf(value))),
    });
  }

  _colorField(index: number, key: string, label: string, current: unknown): HaSelectorElement {
    return this._buildSelectorField({
      selector: { 'ui-color': {} },
      label,
      fullWidth: true,
      value: current ?? '',
      onChange: (value) => this._updateItem(index, { [key]: value || undefined }),
    });
  }

  _buildRowHeader(headerClass: string, titleClass: string, title: string, index: number): HTMLElement {
    const header = document.createElement('div');
    header.className = headerClass;
    const titleEl = document.createElement('span');
    titleEl.className = titleClass;
    titleEl.textContent = title;
    header.append(
      titleEl,
      buildDeleteButton(() => this._deleteRow(index)),
    );
    return header;
  }
}

export { ListEditorBase, MULTI_CARD_ROW_EDITOR_NAME, MULTI_FEATURE_ROW_EDITOR_NAME, EDIT_ROW_EVENT };
export type { HaSelectorElement };
