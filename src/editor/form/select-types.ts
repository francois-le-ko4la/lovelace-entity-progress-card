// Which dropdown reads which enum. Its own module, DOM-free unlike base.ts.

import {
  BAR_POSITIONS,
  BAR_ORIENTATIONS_NO_UP,
  DENSITY_COMPACT_BAR_POSITIONS,
  RING_ORIENTATIONS,
  UPRIGHT_ORIENTATIONS,
  type SchemaVariant,
} from '../../card/config/schema.js';

type SchemaLookup = { variant: SchemaVariant; field: string };
const from = (variant: SchemaVariant, field: string): SchemaLookup => ({ variant, field });

// Labels reused from the field list instead of stored twice; only where every
// language agrees exactly (a near-match would retranslate). Here so the
// dropdown test reads the same table.
const SHARED_BAR = 'shared.bar';
// editor.shared words: invariable only (an adjective agrees with its noun).
const SHARED_AUTO = 'shared.auto';
const SHARED_DEFAULT = 'shared.default';
const SHARED_JINJA = 'shared.jinja';
const SHARED_INFO = 'shared.info';
const SHARED_VALUE = 'shared.value';
const SHARED_PING = 'shared.ping';
const REUSED_OPTION_LABELS: Record<string, Record<string, string>> = {
  hide: {
    progress_bar: SHARED_BAR,
    shape: 'force_circular_background_mode',
    icon: 'icon',
    name: 'name',
    unit: 'unit',
    name_info: 'name_info',
    state_content: 'state_content',
    info: SHARED_INFO,
    value: SHARED_VALUE,
  },
  status_label_color_source: { bar: SHARED_BAR, icon: 'icon' },
  // small stays its own: bar_size's agrees with the bar, not the pill.
  status_label_size: { default: SHARED_DEFAULT },
  alert_highlight: { label: 'shared.label' },
  bar_position: { default: SHARED_DEFAULT },
  density: { single_line: 'shared.single_line', default: SHARED_DEFAULT },
  alert_animation: { ping: SHARED_PING },
  icon_animation: { ping: SHARED_PING },
  icon_animation_mode: { auto: SHARED_AUTO, template: SHARED_JINJA },
  force_circular_background_mode: { auto: SHARED_AUTO },
  unit_spacing: { auto: SHARED_AUTO },
  watermark_as: { auto: SHARED_AUTO },
  content_order: {
    name: 'name',
    name_info: 'name_info',
    state_content: 'state_content',
    bar: SHARED_BAR,
    info: SHARED_INFO,
    value: SHARED_VALUE,
  },
  value_source_mode: { entity: 'shared.ent', jinja: SHARED_JINJA },
};

// Not translated: the browser knows each locale's duration abbreviation (CLDR).
// Memoised per language: read on every field build.
const INTL_UNIT: Record<string, string> = { s: 'second', min: 'minute', h: 'hour', d: 'day' };
const unitLabels = new Map<string, Record<string, string>>();
const durationUnitLabels = (language: string): Record<string, string> => {
  const cached = unitLabels.get(language);
  if (cached) return cached;
  const labels = Object.fromEntries(
    Object.entries(INTL_UNIT).map(([key, unit]) => {
      try {
        const parts = new Intl.NumberFormat(language, { style: 'unit', unit, unitDisplay: 'narrow' }).formatToParts(2);
        const narrow = parts
          .filter((part) => part.type === 'unit')
          .map((part) => part.value)
          .join('');
        return [key, narrow || key];
      } catch {
        // Unknown locale or no ICU unit data: the SI symbol is a fine answer.
        return [key, key];
      }
    }),
  );
  unitLabels.set(language, labels);
  return labels;
};

const COMPUTED_OPTION_LABELS: Record<string, (language: string) => Record<string, string>> = {
  duration_unit: durationUnitLabels,
};

// A bare string names the translation group and offers all of it; a pair adds
// the values to keep, either listed or read off the live schema.
const SELECT_TYPES: Record<string, string | [group: string, keys: readonly string[] | SchemaLookup]> = {
  bar_size: ['bar_size', from('card', 'bar_size')],
  bar_size_no_xlarge: ['bar_size', from('badge', 'bar_size')],
  bar_orientation: ['bar_orientation', [...BAR_ORIENTATIONS_NO_UP, ...UPRIGHT_ORIENTATIONS]],
  bar_orientation_no_up: ['bar_orientation', BAR_ORIENTATIONS_NO_UP],
  bar_orientation_ring: ['bar_orientation', RING_ORIENTATIONS],
  bar_orientation_upright: ['bar_orientation', UPRIGHT_ORIENTATIONS],
  bar_position: ['bar_position', from('card', 'bar_position')],
  bar_position_no_compact_below: ['bar_position', BAR_POSITIONS.filter((position) => position !== 'compact_below')],
  bar_position_density_compact: ['bar_position', DENSITY_COMPACT_BAR_POSITIONS],
  bar_position_feature: ['bar_position', from('feature', 'bar_position')],
  bar_position_badge: ['bar_position', from('badge', 'bar_position')],
  // density: single_column's, and a Multi in columns.
  bar_position_column: ['bar_position', from('multiCard', 'bar_position')],
  bar_color_mode: ['bar_color_mode', from('card', 'bar_color_mode')],
  bar_scale: ['bar_scale', from('card', 'bar_scale')],
  icon_animation: ['icon_animation', from('card', 'icon_animation')],
  text_effect: ['text_effect', from('card', 'text_effect')],
  alert_highlight: ['alert_highlight', from('card', 'alert_when.highlight')],
  alert_animation: ['alert_animation', from('card', 'alert_when.animation')],
  label_position: ['label_position', from('card', 'status_label.position')],
  status_label_color_source: ['status_label_color_source', from('card', 'status_label.color_source')],
  status_label_size: ['status_label_size', from('card', 'status_label.size')],
  theme: ['theme', from('card', 'theme')],
  // Template has no min_value/max_value to project a real-value theme onto.
  theme_percent_only: ['theme', from('template', 'theme')],
  unit_spacing: ['unit_spacing', from('card', 'unit_spacing')],
  unit_position: 'unit_position',
  watermark_type: ['watermark_type', from('card', 'watermark.type')],
  watermark_as: 'watermark_as',
  // peak_marker's own enum, reusing watermark_type's labels.
  peak_marker_type: ['watermark_type', from('card', 'peak_marker.type')],
  // The band's: the zone shapes only, same labels again.
  peak_range_type: ['watermark_type', from('card', 'peak_marker.range.type')],
  duration_unit: 'duration_unit',
  trend_indicator_basis: 'trend_indicator_basis',
};

export { SELECT_TYPES, REUSED_OPTION_LABELS, COMPUTED_OPTION_LABELS };
export type { SchemaLookup };
