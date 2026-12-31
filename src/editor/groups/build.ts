import { HA_CONTEXT } from '../../utils/parameters.js';
import type { LovelaceConfig } from '../../utils/types.js';
import { HAS_EFFECT, contentHoldsBar, isVerticalLayout } from '../../card/config/schema.js';
import {
  gateOnHide,
  EditorFieldsType,
  TITLE,
  LABEL_COLOR,
  LABEL_POSITION,
  LABEL_SIZE,
  dropFields,
  MARKER_SECTIONS,
  FEATURE_ROW_DROPPED_SECTIONS,
} from '../fields/base.js';
import { entityField, general, content, interactions } from './general.js';
import { theme, themeModeFields, themeColorModeFields, themeActive, barEffectFields } from './theme.js';
import { markers, markerPanels, peakMarkerFields } from './markers.js';
import { layout } from './layout.js';
import { valueRangeFields } from '../fields/value.js';
import { barSegmentsField, barScaleField, centerZeroFields } from '../fields/misc.js';

// Named so a call site reads as a card variant, not two opaque booleans.
const build = ({ template, badge }: { template: boolean; badge: boolean }) =>
  gateOnHide({
    general: general(template),
    content: content(template, badge),
    theme: theme(template, badge),
    ...markers(template, badge),
    interactions: interactions(badge),
    // Last on purpose: the card's own frame and sizing, after everything
    // that fills it.
    layout: layout(badge),
  });

// Feature's schema (YamlSchemaFactory.feature) lacks Card's name/hide/actions/
// layout fields: composed from the shared helpers, not Card's sections.
const buildFeature = () => {
  const generalFields = general(false);
  // Defaults to the parent Tile's entity at runtime (EntityProgressFeatures).
  const entity = entityField({ required: false, helper: true, helperKey: 'feature_entity' });
  return {
    general: { ...generalFields, fields: { ...generalFields.fields, entity } },
    content: {
      title: TITLE.content,
      icon: HA_CONTEXT.icons.textShort,
      fields: valueRangeFields(),
    },
    theme: {
      title: TITLE.theme,
      icon: HA_CONTEXT.icons.listBox,
      fields: {
        ...themeModeFields(false),
        ...themeColorModeFields(false),
        bar_color: EditorFieldsType.templateOrType('bar_color', false, 'color_state_default', {
          labelKey: LABEL_COLOR,
          showIf: (c: LovelaceConfig) => !themeActive(c),
          width: 'half',
        }),
        bar_orientation: EditorFieldsType.select('bar_orientation', {
          type: 'bar_orientation_no_up',
          width: 'half',
        }),
        bar_size: EditorFieldsType.select('bar_size', {
          labelKey: LABEL_SIZE,
          width: 'half',
          showIf: HAS_EFFECT.barSize,
        }),
        bar_position: EditorFieldsType.select('bar_position', {
          type: 'bar_position_feature',
          labelKey: LABEL_POSITION,
          width: 'half',
        }),
        ...barSegmentsField(),
        ...barScaleField(),
        ...centerZeroFields(),
        ...barEffectFields(),
      },
    },
    ...markerPanels(peakMarkerFields()),
  };
};

// Hand-composed like buildFeature(): the Multi schema drops whole field
// families (YamlSchemaFactory.multiRow). Per-row options live in the rows list
// (buildMultiRow); this level only holds shared defaults a row may override.
const buildMulti = (feature: boolean) => ({
  general: {
    flat: true,
    fields: {
      entities: { name: 'entities', type: 'multi_row_editor' },
    },
  },
  // A Feature has no grid span (one HA row), hence no layout/rows.
  layout: {
    title: TITLE.layout,
    icon: HA_CONTEXT.icons.aspectRatio,
    fields: {
      ...(feature
        ? {}
        : {
            layout: EditorFieldsType.select('layout'),
            bar_position: EditorFieldsType.select('bar_position', {
              type: 'bar_position_column',
              labelKey: LABEL_POSITION,
              width: 'half',
            }),
            rows: EditorFieldsType.number('rows', { width: 'half' }),
          }),
      // On when unset (the Multi's default); off writes false. A name written
      // in YAML survives an off/on. bar_max_width and overlay leave nothing to
      // align.
      bar_aligned: EditorFieldsType.toggle('bar_aligned', {
        virtual: true,
        showIf: (c: LovelaceConfig) => !c.bar_max_width && c.bar_position !== 'overlay',
        resolveVirtual: (c: LovelaceConfig) => Boolean(c.bar_aligned ?? true),
        onVirtualChange: (value: boolean, config: LovelaceConfig): LovelaceConfig => ({
          ...config,
          bar_aligned: value ? config._bar_aligned_draft : false,
          _bar_aligned_draft: value ? undefined : config.bar_aligned,
        }),
      }),
    },
  },
});

// A row IS a card (multi.ts): the card's form minus what the row shape settles,
// so no option can drift from a hand-written copy. A row is single_line and
// becomes vertical when the shared layout is a column.
type ShowIf = (c: LovelaceConfig) => boolean;
const rowOrderShowIf = (key: string, showIf: ShowIf | undefined): ShowIf => {
  if (key === 'content_order_group') return () => true;
  // Over an overlay bar, the line that has no bar chip.
  if (key === 'content_order_single_line') return (c) => !isVerticalLayout(c) && contentHoldsBar(c);
  if (key === 'content_order_row') return (c) => !isVerticalLayout(c) && !contentHoldsBar(c);
  return (c) => isVerticalLayout(c) && (showIf?.(c) ?? true);
};
const rowOrder = <S extends { fields: Record<string, unknown> }>(section: S): S => {
  const fields = Object.entries(section.fields).map(([key, field]): [string, unknown] => {
    if (!key.startsWith('content_order_')) return [key, field];
    const def = field as { showIf?: ShowIf };
    return [key, { ...def, showIf: rowOrderShowIf(key, def.showIf) }];
  });
  return { ...section, fields: Object.fromEntries(fields) };
};

const buildMultiRow = (feature: boolean) => {
  const card = build({ template: false, badge: false });
  // Frame, layout and bar position belong to the aggregator
  // (YamlSchemaFactory.multiRow). Key order is panel order.
  return {
    general: card.general,
    content: dropFields(card.content, ['multiline']),
    theme: rowOrder(
      dropFields(card.theme, [
        'bar_position',
        // The row's overlay is on one line anyway (or a column).
        'bar_single_line',
        // A few px of icon can't carry it (multiFeatureRow drops it too).
        ...(feature ? ['force_circular_background_mode'] : []),
      ]),
    ),
    ...Object.fromEntries(
      MARKER_SECTIONS.filter((key) => key in card && !(feature && FEATURE_ROW_DROPPED_SECTIONS.includes(key))).map(
        (key) => [key, card[key]],
      ),
    ),
    // Not dropFields: the "+" picker's own optional-actions list must lose the
    // icon's too.
    interactions: feature ? interactions(false, false) : card.interactions,
  };
};

export { build, buildFeature, buildMulti, buildMultiRow };
