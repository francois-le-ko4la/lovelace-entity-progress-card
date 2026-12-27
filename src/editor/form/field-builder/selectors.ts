import { is, mapOf } from '../../../utils/common-checks.js';
import type { LovelaceConfig } from '../../../utils/types.js';
import { lengthSliderSelector, lengthUnitSelector } from '../../../utils/length.js';
import { durationSliderSelector } from '../../../utils/duration.js';
import {
  markInner,
  entityOf,
  schemaOptions,
  type WatermarkMark,
  type ValueConfig,
} from '../../../card/config/schema.js';
import { effectiveEntity } from '../../factory.js';
import { SELECT_TYPES, type SchemaLookup } from '../select-types.js';

// watermark.low/.high is a bare {entity,...} or wrapped one level deeper
// ({value: {entity,...}, as, ...}): unwrap before reading .entity.
function watermarkEntity(mark: unknown): string {
  const entity = entityOf(markInner(mark as WatermarkMark) as ValueConfig);
  return is.nonEmptyString(entity) ? entity : '';
}

const withoutBar = (keys: readonly string[]) => keys.filter((key) => key !== 'bar');

const NUMBER_SELECTORS: Record<string, () => Record<string, unknown>> = {
  number: () => ({ number: {} }),
  decimal: () => ({ number: { min: 0, max: 10, mode: 'box' } }),
  opacity: () => ({ number: { min: 0, max: 1, step: 0.05, mode: 'box' } }),
  slider: () => ({ number: { min: 0, max: 300, step: 1, mode: 'slider', unit_of_measurement: 'px' } }),
  // Below 2, buildSegmentCells builds no cell.
  bar_segments: () => ({ number: { min: 2, max: 10, step: 1, mode: 'box' } }),
  degrees: () => ({ number: { min: 0, max: 360, step: 1, mode: 'box', unit_of_measurement: '°' } }),
  pixels: () => ({ number: { min: 0, max: 10, step: 0.5, mode: 'box', unit_of_measurement: 'px' } }),
};

// `options`: the translated option labels, group -> value -> label.
const selectorForType = (
  type: string,
  config: LovelaceConfig,
  options: Record<string, Record<string, string>>,
): Record<string, unknown> => {
  const buildSelect = (opts: Record<string, string>) => ({
    select: { options: Object.entries(opts).map(([value, label]) => ({ value, label })), mode: 'dropdown' },
  });

  // Narrower select for a schema variant rejecting some enum members.
  const pickOptions = (source: Record<string, string>, keys: readonly string[]): Record<string, string> =>
    Object.fromEntries(keys.map((key) => [key, source[key] ?? key]));
  // Draggable chips: select's `reorder`, HA 2023.9+ (frontend#17468).
  const buildOrderChips = (keys: readonly string[]) => ({
    select: {
      multiple: true,
      reorder: true,
      options: keys.map((value) => ({ value, label: options.content_order?.[value] ?? value })),
    },
  });
  const selectors: Record<string, () => Record<string, unknown>> = {
    text: () => ({ text: { mode: 'box' } }),
    entity: () => ({ entity: {} }),
    entity_name: () => ({ entity_name: {} }),
    state_content: () => ({ ui_state_content: { allow_context: true } }),
    attribute: () => ({ attribute: { entity_id: effectiveEntity(config) ?? '' } }),
    maxValueAttribute: () => ({ attribute: { entity_id: entityOf(config.max_value as ValueConfig) ?? '' } }),
    minValueAttribute: () => ({ attribute: { entity_id: entityOf(config.min_value as ValueConfig) ?? '' } }),
    ...NUMBER_SELECTORS,
    template: () => ({ template: {} }),
    toggle: () => ({ boolean: {} }),
    action: () => ({ 'ui-action': {} }),
    icon: () => ({ icon: { icon_set: ['mdi'] } }),
    color: () => ({ 'ui-color': {} }),
    // icon/bar color: unset falls back to the entity's state color, named here
    // "State (Default)"; picking it writes `state`, which postProcess drops.
    color_state_default: () => ({ 'ui-color': { include_state: true, default_color: 'state' } }),
    default: () => ({ text: { mode: 'box' } }),
    // The one select whose options carry an image, hence not in SELECT_TYPES.
    // Images: hui-tile-card-editor.ts in home-assistant/frontend.
    layout: () => ({
      select: {
        mode: 'box',
        options: Object.entries(options.layout ?? {}).map(([value, label]) => ({
          value,
          label,
          image: {
            src: `/static/images/form/tile_content_layout_${value}.svg`,
            src_dark: `/static/images/form/tile_content_layout_${value}_dark.svg`,
            flip_rtl: true,
          },
        })),
      },
    }),
    content_order: () => buildOrderChips(schemaOptions('card', 'content_order')),
    content_order_template: () => buildOrderChips(schemaOptions('template', 'content_order')),
    // compact_below's line: the bar keeps its own row below it.
    content_order_no_bar: () => buildOrderChips(withoutBar(schemaOptions('card', 'content_order'))),
    content_order_template_no_bar: () => buildOrderChips(withoutBar(schemaOptions('template', 'content_order'))),
    watermarkLowAttribute: () => ({
      attribute: { entity_id: watermarkEntity(mapOf(config?.watermark).low) },
    }),
    watermarkHighAttribute: () => ({
      attribute: { entity_id: watermarkEntity(mapOf(config?.watermark).high) },
    }),
  };

  // "length" fields: number+unit; the slider follows the value's unit, the unit
  // list is encoded in the type by the factory.
  if (type.startsWith('length:')) return lengthSliderSelector(config[type.slice('length:'.length)]);
  if (type.startsWith('lengthUnit:')) return lengthUnitSelector(type.slice('lengthUnit:'.length).split(','));
  // peak_marker.window: the unit is config-derived, baked into the type by the
  // factory.
  if (type.startsWith('duration:')) return durationSliderSelector(type.slice('duration:'.length));

  const selectSpec = SELECT_TYPES[type];
  if (selectSpec) {
    const [group, source] = is.string(selectSpec) ? [selectSpec, null] : selectSpec;
    const lookup = source && !is.array(source) ? (source as SchemaLookup) : null;
    const keys = lookup ? schemaOptions(lookup.variant, lookup.field) : (source as readonly string[] | null);
    const labels = options[group] ?? {};
    return buildSelect(keys ? pickOptions(labels, keys) : labels);
  }

  return (selectors[type] ?? (() => ({ text: {} })))();
};

export { selectorForType };
