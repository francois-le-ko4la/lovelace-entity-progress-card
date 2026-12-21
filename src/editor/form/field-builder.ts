/*
 * FieldBuilder: turns an EditorFactory field definition into the DOM element of
 * one editor field. Owned by EditorBase, which supplies the config and hass.
 */

import {
  CARD,
  HA_CONTEXT,
  EDITOR_FIELD_NS,
  SHARED_LABEL_NS,
  SHARED_LABEL_PREFIX,
  EDITOR_FIELD_HELPER_NS,
} from '../../utils/parameters.js';
import { is } from '../../utils/common-checks.js';
import { HassProviderSingleton, buildTranslationTree, type HomeAssistant } from '../../utils/hass-provider.js';
import { BaseConfigHelper } from '../../card/config/config-helpers.js';
import { EditorDOMHelper, setFieldShown, type HaExpansionPanel } from './dom-helper.js';
import { type LovelaceConfig, type FieldDef } from '../../utils/types.js';
import { EntityProgressEffectChips, EntityProgressHideChips, EntityProgressModeChips } from '../elements/chips.js';
import { EntityProgressBarStackEditor } from '../elements/list-editors/bar-stack.js';
import { EntityProgressMultiRowEditor } from '../elements/list-editors/multi-row.js';
import { EntityProgressCustomThemeEditor } from '../elements/list-editors/custom-theme.js';
import { EntityProgressActionPicker } from '../elements/list-editors/action-picker.js';
import { schemaOptions } from '../../card/config/schema.js';
import { selectorForType } from './field-builder/selectors.js';
import { createFieldEl, applyFieldWidth, type EditorFieldElement } from './field-builder/field-element.js';
import { resolveValue, splitFieldName } from './field-builder/field-value.js';
import {
  CIRCULAR_BACKGROUND_MODES,
  ENABLED_DISABLED_MODES,
  ICON_ANIMATION_MODES,
  SIMPLE_ADVANCED_MODES,
  THEME_MODE_MODES,
  VALUE_SOURCE_MODES,
} from './field-builder/modes.js';
import { REUSED_OPTION_LABELS, COMPUTED_OPTION_LABELS } from './select-types.js';

// One of EditorFactory's top-level sections (general/content/theme/
// interactions) - see factory.ts.
type SectionDef = { flat?: boolean; title?: string; icon?: string; fields: Record<string, FieldDef> };

const VALUE_SOURCE_FIELDS = [
  'min_value_mode',
  'max_value_mode',
  'watermark.low_mode',
  'watermark.high_mode',
  'alert_when.above_mode',
  'alert_when.below_mode',
];
const SIMPLE_ADVANCED_FIELDS = ['trigger', 'bar_effect_mode', 'hide_mode', 'trend_indicator.mode'];

type FieldBuilderDeps = {
  config: () => LovelaceConfig;
  hass: () => HomeAssistant | null;
  configHelper: () => BaseConfigHelper;
  dom: EditorDOMHelper;
  refreshPanel: (panel: HaExpansionPanel) => void;
};

class FieldBuilder {
  readonly #deps: FieldBuilderDeps;
  readonly #hassProvider: HassProviderSingleton = HassProviderSingleton.getInstance();

  constructor(deps: FieldBuilderDeps) {
    this.#deps = deps;
  }

  // The `editor.option` node: option group -> value -> label, one level deeper
  // than localizeGroup models.
  #optionsCache: { source: unknown; language: string; value: Record<string, Record<string, string>> } | null = null;

  get #localizedOptions(): Record<string, Record<string, string>> {
    const options = this.#hassProvider.localizeGroup('editor.option');
    const language = this.#hassProvider.language;
    // Read on every update pass: rebuilt only when the node or language
    // changes.
    const cached = this.#optionsCache;
    if (cached && cached.source === options && cached.language === language) return cached.value;
    this.#optionsCache = { source: options, language, value: this.#buildLocalizedOptions(options) };
    return this.#optionsCache.value;
  }

  #buildLocalizedOptions(options: Record<string, string>): Record<string, Record<string, string>> {
    // CF5 - issue (minor) resolved - localize() returns the key before
    // translations load (crash on Object.entries(undefined)): use the default.
    const tree = (is.plainObject(options)
      ? options
      : (buildTranslationTree(CARD.config.language).editor as Record<string, unknown>).option) as unknown as Record<
      string,
      Record<string, string>
    >;
    const reuse = (group: string) =>
      Object.fromEntries(
        Object.entries(REUSED_OPTION_LABELS[group]).map(([value, key]) => [value, this.#labelFor(key) ?? value]),
      );
    // Union, not the tree alone: a fully reused/computed group has no own
    // entry.
    const computed = (group: string) => COMPUTED_OPTION_LABELS[group](this.#hassProvider.language);
    const groups = new Set([
      ...Object.keys(tree),
      ...Object.keys(REUSED_OPTION_LABELS),
      ...Object.keys(COMPUTED_OPTION_LABELS),
    ]);
    return Object.fromEntries(
      [...groups].map((group) => {
        // Stored labels win: a group reuses or computes what it lacks.
        const own = tree[group] ?? {};
        if (group in COMPUTED_OPTION_LABELS) return [group, { ...computed(group), ...own }];
        return [group, group in REUSED_OPTION_LABELS ? { ...reuse(group), ...own } : tree[group]];
      }),
    );
  }

  getSelectorForType(type: string): Record<string, unknown> {
    return selectorForType(type, this.#deps.config(), this.#localizedOptions);
  }

  // A label path is relative to EDITOR_FIELD_NS, except the shared group (a
  // word
  // several fields answer to, named apart so editing it shows it is shared).
  #labelFor(path: string): string | undefined {
    // "@<HA key>|<English>" markers are already resolved when the tree is
    // built.
    const shared = path.startsWith(SHARED_LABEL_PREFIX);
    const root = this.#hassProvider.localizeGroup(shared ? SHARED_LABEL_NS : EDITOR_FIELD_NS);
    const walk = (node: unknown, segment: string) => (node as Record<string, unknown> | undefined)?.[segment];
    return (shared ? path.slice(SHARED_LABEL_PREFIX.length) : path).split('.').reduce<unknown>(walk, root) as
      string | undefined;
  }

  #resolveExplicitLabel(field: FieldDef): string | undefined {
    return this.#labelFor(is.string(field.labelKey) ? field.labelKey : field.name);
  }

  #resolveFieldMeta(field: FieldDef): { label: string | undefined; value: unknown; isInverted: boolean } {
    // CF5 - issue (medium) resolved - virtual fields start from the raw config:
    // the validated one strips e.g. an incomplete custom_theme zone.
    const raw = resolveValue(field, this.#deps.config(), this.#deps.configHelper().config);
    const isInverted = field.invert ?? false;

    return {
      label: field.noLabel
        ? ''
        : (() => {
            const explicit = this.#resolveExplicitLabel(field);
            if (explicit !== undefined) return explicit;
            // Guard rail for any future "..._color" field shipping without its
            // own translation - beats falling back to the raw key name.
            const colorMatch = !field.name.includes('.') && field.name.match(/^(.+)_color$/);
            if (colorMatch) {
              const noun = colorMatch[1].replace(/_/g, ' ');
              return `${noun.charAt(0).toUpperCase()}${noun.slice(1)} color`;
            }
            return undefined;
          })(),
      value: isInverted ? !raw : raw,
      isInverted,
    };
  }

  // Non-interactive - just a small caption grouping the fields after it
  // (e.g. bar_size/orientation/scale/segments) under one visible word.
  #buildSectionLabel(field: FieldDef): EditorFieldElement {
    const el = document.createElement('div') as unknown as EditorFieldElement;
    el.className = 'section-label';
    el.classList.add('field-full');
    // Two labels can say the same thing one family apart (the watermark and
    // peak_marker "shared defaults" headings), so labelKey is honored here too.
    el.textContent = this.#resolveExplicitLabel(field) ?? field.name;
    el.value = undefined;
    return this.#registerFieldEl(field, el);
  }

  #registerFieldEl(field: FieldDef, el: EditorFieldElement): EditorFieldElement {
    this.#deps.dom.registerField(field.name, el, field);
    return el;
  }

  #buildChipsField(field: FieldDef, tagName: string, optionKey: string): EditorFieldElement {
    const el = createFieldEl(field, tagName);
    if (field.items) el.items = field.items;
    el.setLabels?.(this.#localizedOptions?.[optionKey]);
    const current = this.#deps.config()?.[field.target ?? field.name];
    el.value = is.array(current) ? current : [];
    return this.#registerFieldEl(field, el);
  }

  // optionKey defaults to field.name; overridden for fields sharing a
  // translated option group.
  #buildModeChipsField(
    field: FieldDef,
    tagName: string,
    modes: string[],
    optionKey: string = field.name,
  ): EditorFieldElement {
    const el = createFieldEl(field, tagName);
    // A field's own list answers to the config (density drops single_line when
    // vertical).
    el.modes = is.func(field.modes) ? (field.modes(this.#deps.config() ?? {}) as string[]) : modes;
    // #resolveFieldMeta honors labelKey (a field may share another's label).
    const { label, value } = this.#resolveFieldMeta(field);
    el.label = label ?? field.name;
    el.setLabels?.(this.#localizedOptions?.[optionKey]);
    el.value = value;
    return this.#registerFieldEl(field, el);
  }

  // labelKey != field.name: a dot-path field ('bar_stack.entities') labels
  // under its parent's key ('bar_stack'); rows is the round-tripped array.
  #buildListEditorField(opts: {
    field: FieldDef;
    tagName: string;
    labelKey: string;
    rows: unknown;
    addLabelKey: string;
    addLabelDefault: string;
  }): EditorFieldElement {
    const { field, tagName, labelKey, rows, addLabelKey, addLabelDefault } = opts;
    const el = createFieldEl(field, tagName);
    // #labelFor, not a raw group read: it also resolves the shared.* namespace,
    // which several of these keys live in.
    el.label = this.#labelFor(labelKey) ?? labelKey;
    el.setAddLabel?.(this.#labelFor(addLabelKey) ?? addLabelDefault);
    el.hass = this.#deps.hass();
    el.value = is.array(rows) ? rows : [];
    return this.#registerFieldEl(field, el);
  }

  // field.items is the optional-action key list; mirrors each field's own
  // labelKey convention ('hold_action' -> action.hold).
  #buildActionPickerField(field: FieldDef): EditorFieldElement {
    const el = createFieldEl(field, EntityProgressActionPicker.ELEMENT_NAME);
    el.buttonLabel = this.#labelFor('action_picker') ?? 'Add interaction';
    el.actionLabels = Object.fromEntries(
      (field.items ?? []).map((k: string) => [k, this.#labelFor(`action.${k.replace(/_action$/, '')}`) ?? k]),
    );
    el.value = this.#resolveFieldMeta(field).value;
    return this.#registerFieldEl(field, el);
  }

  // Dispatch table (a chain of ifs hit the cognitive-complexity limit); a miss
  // falls through to the generic ha-selector path.
  #buildSpecialField(field: FieldDef): EditorFieldElement | undefined {
    // Shared by every mode-chips entry below - only `modes`/`optionKey` differ.
    const modeChipsField = (modes: string[], optionKey?: string) => () =>
      this.#buildModeChipsField(field, EntityProgressModeChips.ELEMENT_NAME, modes, optionKey);
    const builders: Record<string, () => EditorFieldElement> = {
      section_label: () => this.#buildSectionLabel(field),
      effect_chips: () => this.#buildChipsField(field, EntityProgressEffectChips.ELEMENT_NAME, 'bar_effect'),
      hide_chips: () => this.#buildChipsField(field, EntityProgressHideChips.ELEMENT_NAME, 'hide'),
      ...Object.fromEntries(
        VALUE_SOURCE_FIELDS.map((name) => [name, modeChipsField(VALUE_SOURCE_MODES, 'value_source_mode')]),
      ),
      theme_mode: modeChipsField(THEME_MODE_MODES),
      bar_stack_mode: modeChipsField([...schemaOptions('card', 'bar_stack.mode')]),
      density: modeChipsField([...schemaOptions('card', 'density')]),
      ...Object.fromEntries(
        SIMPLE_ADVANCED_FIELDS.map((name) => [name, modeChipsField(SIMPLE_ADVANCED_MODES, 'simple_advanced_mode')]),
      ),
      icon_animation_mode: modeChipsField(ICON_ANIMATION_MODES),
      force_circular_background_mode: modeChipsField(CIRCULAR_BACKGROUND_MODES),
      enabled_toggle: modeChipsField(ENABLED_DISABLED_MODES, 'enabled_disabled_mode'),
      bar_stack_editor: () =>
        this.#buildListEditorField({
          field,
          tagName: EntityProgressBarStackEditor.ELEMENT_NAME,
          labelKey: 'bar_stack',
          rows: this.#deps.config()?.bar_stack?.entities,
          addLabelKey: 'add_entity',
          addLabelDefault: 'Add entity',
        }),
      multi_row_editor: () =>
        this.#buildListEditorField({
          field,
          tagName: EntityProgressMultiRowEditor.ELEMENT_NAME,
          labelKey: 'entities',
          rows: this.#deps.config()?.entities,
          addLabelKey: 'add_entity',
          addLabelDefault: 'Add entity',
        }),
      custom_theme_editor: () =>
        this.#buildListEditorField({
          field,
          tagName: EntityProgressCustomThemeEditor.ELEMENT_NAME,
          labelKey: field.name,
          rows: this.#deps.config()?.[field.name],
          addLabelKey: 'add_zone',
          addLabelDefault: 'Add zone',
        }),
      action_picker: () => this.#buildActionPickerField(field),
    };
    return builders[field.type]?.();
  }

  // Whether a field starts shown: updateAll skips collapsed panels, so one
  // starting hidden inside would otherwise flash in when its panel opens.
  #startsShown(field: FieldDef): boolean {
    return !field.showIf || field.showIf(this.#deps.config(), this.#deps.configHelper().config);
  }

  #buildFieldElement(field: FieldDef): EditorFieldElement {
    const special = this.#buildSpecialField(field);
    if (special) return special;

    const el = document.createElement(HA_CONTEXT.elements.selector) as EditorFieldElement;

    el.id = field.name;
    el.hass = this.#deps.hass();
    el.required = field.required ?? false;
    applyFieldWidth(el, field.width);
    el.selector = this.getSelectorForType(
      is.func(field.type) ? (field.type(this.#deps.config() ?? {}) as string) : field.type,
    );

    // Greyed hint for an empty field (unit/decimal negotiated default); a
    // function of (rawConfig, negotiated), refreshed by EditorDOMHelper.
    if (field.placeholder) {
      el.placeholder = String(field.placeholder(this.#deps.config() ?? {}, this.#deps.configHelper().config) ?? '');
    }

    // Static text under the field: the shape a Jinja field must return. Keyed
    // by the name with dots as underscores (translations treat '.' as nesting).
    if (field.helper) {
      // helperKey overrides the field.name-derived key - e.g. bar_color/
      // badge_color sharing color's own "Returns String (#ff0000)".
      const helperKey = field.helperKey ?? field.name.replace(/\./g, '_');
      el.helper = this.#hassProvider.localizeGroup(EDITOR_FIELD_HELPER_NS)?.[helperKey] ?? '';
    }

    if (field.isInGroup) el.classList.add(field.isInGroup);
    // field-<type>: lets the stylesheet style a kind of input without tagging
    // each field by hand.
    if (is.string(field.type)) el.classList.add(`field-${field.type}`);

    const { label, value, isInverted } = this.#resolveFieldMeta(field);
    el.label = label;
    el.value = value;
    el.isInverted = isInverted;

    if (field.context) {
      el.context = Object.fromEntries(
        Object.entries(field.context).map(([k, v]) => [k, this.#deps.config()[v as string] ?? '']),
      );
    }

    return this.#registerFieldEl(field, el);
  }

  buildExpansionPanel(def: SectionDef): DocumentFragment | HTMLElement {
    const fields = Object.values(def.fields);
    const built = fields.map((field) => this.#buildFieldElement(field));
    // Detached once placed, before the panel joins the page: never rendered.
    const hideStartHidden = () =>
      fields.forEach((field, index) => {
        if (!this.#startsShown(field)) setFieldShown(built[index], false);
      });
    if (def.flat) {
      const frag = document.createDocumentFragment();
      frag.append(...built);
      hideStartHidden();
      return frag;
    }

    const panel = document.createElement('ha-expansion-panel') as HaExpansionPanel;
    const title = def.title ?? '';
    panel.header = this.#hassProvider.localize(title);
    panel.outlined = true;
    // Collapsed panels are skipped by updateAll: catch up before the panel
    // measures its height (expanded-changed fires after, the content jumped).
    panel.addEventListener('expanded-will-change', (e) => {
      if ((e as CustomEvent<{ expanded: boolean }>).detail.expanded) this.#deps.refreshPanel(panel);
    });

    if (def.icon) {
      const icon = document.createElement('ha-icon');
      icon.setAttribute('icon', def.icon);
      icon.slot = 'leading-icon';
      panel.appendChild(icon);
    }

    const body = document.createElement('div');
    body.className = 'panel-body';

    body.append(...built);
    hideStartHidden();
    panel.appendChild(body);

    return panel;
  }
}

export { FieldBuilder, resolveValue, splitFieldName };
export type { EditorFieldElement };
