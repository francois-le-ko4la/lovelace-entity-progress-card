import { CARD, HA_CONTEXT } from '../../utils/parameters.js';
import { is, mapOf } from '../../utils/common-checks.js';
import type { LovelaceConfig } from '../../utils/types.js';
import { SCHEMA_DEFAULTS, HAS_EFFECT } from '../../card/config/schema.js';
import {
  enabledToggleField,
  draftToggle,
  EditorFieldsType,
  effectiveEntity,
  peakMarkerEligible,
  peakMarkerOn,
  badgeShown,
  LABEL_COLOR,
  LABEL_POSITION,
  LABEL_SIZE,
  LABEL_LABEL,
  TITLE,
  nonEmptySections,
} from '../fields/base.js';
import { wmSide, peakMark, peakRange } from '../fields/cascade.js';
import { durationFields } from '../fields/value.js';
import { alertToggleField, alertModeField, alertField, statusLabelField } from '../fields/misc.js';

// Not gated on `template`: watermarkSchema has the same shape for Card and
// Template.
const themeWatermarkFields = () => {
  const watermarkOn = (c: LovelaceConfig) => Boolean(c.watermark);
  return {
    ...enabledToggleField(
      'watermark.toggle',
      watermarkOn,
      draftToggle('watermark', () => ({})),
      { noLabel: true },
    ),
    // No family-level fields: the sides' agreement lives in MARK_FACTORIZATION.
    ...wmSide('low', 20),
    ...wmSide('high', 80),
  };
};

// Card only: min/max/average from HA history (_seedPeakMarkerHistoryOnce).
const peakMarkerFields = () => ({
  // Replaces the toggle for an ineligible entity, spelling out the requirement.
  peak_marker_unsupported: EditorFieldsType.sectionLabel('peak_marker_unsupported', {
    showIf: (c: LovelaceConfig) => Boolean(effectiveEntity(c)) && !peakMarkerEligible(c),
  }),
  ...enabledToggleField(
    'peak_marker.toggle',
    (c) => Boolean(c.peak_marker),
    draftToggle('peak_marker', () => ({ window: SCHEMA_DEFAULTS.peakMarker.window })),
    { showIf: peakMarkerEligible, noLabel: true },
  ),
  ...durationFields('peak_marker', 'window', peakMarkerOn),
  ...peakMark('min'),
  ...peakMark('max'),
  ...peakMark('average'),
  ...peakRange(),
});

// The toggle gates the feature; Simple/Advanced picks the boolean vs the object
// form. Unlike peak_marker's, the window stays optional in Advanced.
const trendIndicatorFields = () => {
  const on = (c: LovelaceConfig) => Boolean(c.trend_indicator);
  const advanced = (c: LovelaceConfig) => is.plainObject(c.trend_indicator);
  const trendColor = (name: string) =>
    EditorFieldsType.templateOrType(name, false, 'color', { showIf: advanced, width: 'half' });
  return {
    ...enabledToggleField(
      'trend_indicator.toggle',
      on,
      draftToggle('trend_indicator', () => true),
      {
        showIf: HAS_EFFECT.trendIndicator,
      },
    ),
    'trend_indicator.mode': {
      name: 'trend_indicator.mode',
      type: 'trend_indicator.mode',
      virtual: true,
      showIf: on,
      resolveVirtual: (c: LovelaceConfig) => (advanced(c) ? 'advanced' : 'simple'),
      onVirtualChange: (mode: 'simple' | 'advanced', config: LovelaceConfig) => ({
        ...config,
        // Advanced starts windowed, with Simple's built-in dead zone as an
        // explicit threshold (default 0 drops it); back restores the draft.
        trend_indicator:
          mode === 'advanced'
            ? (config._trend_indicator_advanced_draft ?? {
                window: SCHEMA_DEFAULTS.trendIndicator.window,
                threshold: CARD.config.trendIndicator.defaultThreshold,
              })
            : true,
        _trend_indicator_advanced_draft: mode === 'advanced' ? undefined : config.trend_indicator,
      }),
    },
    'trend_indicator.window_toggle': {
      name: 'trend_indicator.window_toggle',
      type: 'toggle',
      virtual: true,
      showIf: advanced,
      resolveVirtual: (c: LovelaceConfig) => Boolean(mapOf(c.trend_indicator).window),
      onVirtualChange: (value: boolean, config: LovelaceConfig) => ({
        ...config,
        trend_indicator: {
          ...mapOf(config.trend_indicator),
          window: value ? (config._trend_indicator_window_draft ?? SCHEMA_DEFAULTS.trendIndicator.window) : undefined,
        },
        _trend_indicator_window_draft: value ? undefined : mapOf(config.trend_indicator).window,
      }),
    },
    ...durationFields('trend_indicator', 'window', (c) => advanced(c) && Boolean(mapOf(c.trend_indicator).window)),
    'trend_indicator.basis': EditorFieldsType.select('trend_indicator.basis', {
      type: 'trend_indicator_basis',
      showIf: advanced,
      width: 'half',
      placeholder: () => SCHEMA_DEFAULTS.trendIndicator.basis,
    }),
    'trend_indicator.threshold': EditorFieldsType.decimal('trend_indicator.threshold', {
      showIf: advanced,
      width: 'half',
      placeholder: () => String(SCHEMA_DEFAULTS.trendIndicator.threshold),
    }),
    'trend_indicator.colored': EditorFieldsType.toggle('trend_indicator.colored', { showIf: advanced }),
    'trend_indicator.up_color': trendColor('trend_indicator.up_color'),
    'trend_indicator.down_color': trendColor('trend_indicator.down_color'),
    'trend_indicator.flat_color': trendColor('trend_indicator.flat_color'),
  };
};

const themeBadgeIconColorFields = (badge: boolean) =>
  badge
    ? {}
    : {
        // "Badge" is on when badge_icon or badge_color has a value; its toggle
        // clears both, restored from drafts (_badge_color_draft is shared).
        ...enabledToggleField('badge.toggle', badgeShown, (value, config) =>
          draftToggle('badge_color', () => undefined)(value, draftToggle('badge_icon', () => '{{ }}')(value, config)),
        ),
        badge_icon: EditorFieldsType.tpl('badge_icon', {
          noLabel: true,
          helper: true,
          showIf: badgeShown,
        }),
        'badge.color_toggle': EditorFieldsType.toggle('badge.color_toggle', {
          virtual: true,
          showIf: badgeShown,
          resolveVirtual: (c: LovelaceConfig) => Boolean(c.badge_color),
          onVirtualChange: draftToggle('badge_color', () => '{{ }}'),
        }),
        badge_color: EditorFieldsType.tpl('badge_color', {
          noLabel: true,
          helper: true,
          helperKey: 'color',
          showIf: (c: LovelaceConfig) => Boolean(c.badge_color),
        }),
      };

const isLabelHighlight = (c: LovelaceConfig) => (c.alert_when as { highlight?: string })?.highlight === 'label';

// Template/BadgeTemplate: Jinja-only, nothing static to pair a mode chip with.
const themeAlertFields = (template: boolean) => {
  const on = (c: LovelaceConfig) => Boolean(c.alert_when);
  return {
    ...alertToggleField(),
    ...(template ? {} : { ...alertModeField(), ...alertField('above'), ...alertField('below') }),
    'alert_when.jinja': EditorFieldsType.tpl('alert_when.jinja', {
      noLabel: true,
      helper: true,
      showIf: template ? on : (c: LovelaceConfig) => is.nonEmptyString(mapOf(c.alert_when).jinja),
    }),
    ...(template
      ? {}
      : {
          'alert_when.color': EditorFieldsType.select('alert_when.color', {
            type: 'color',
            labelKey: LABEL_COLOR,
            showIf: on,
          }),
          'alert_when.highlight': EditorFieldsType.select('alert_when.highlight', {
            type: 'alert_highlight',
            showIf: on,
            width: 'half',
          }),
          // 'ping' works with any highlight (a box-shadow ring).
          'alert_when.animation': EditorFieldsType.select('alert_when.animation', {
            type: 'alert_animation',
            showIf: on,
            width: 'half',
          }),
          // Only for highlight: label, a fixed word for the status pill; free
          // text, so it takes its own row.
          'alert_when.label': EditorFieldsType.text('alert_when.label', {
            labelKey: LABEL_LABEL,
            showIf: isLabelHighlight,
            width: 'full',
          }),
          // The alert pill is status_label's: these write status_label itself.
          ...statusLabelField(
            'position',
            'right',
            { type: 'label_position', labelKey: LABEL_POSITION, width: 'half', showIf: isLabelHighlight },
            'alert_when.label_position',
          ),
          ...statusLabelField(
            'size',
            'default',
            { type: 'status_label_size', labelKey: LABEL_SIZE, width: 'half', showIf: isLabelHighlight },
            'alert_when.label_size',
          ),
        }),
  };
};

// A bare string is shorthand for { jinja }: fields go through statusLabelObj/
// rewrapStatusLabel, not the generic dot-path machinery.
const statusLabelFields = () => ({
  // The draft holds the whole object, so re-enabling restores all three keys.
  ...enabledToggleField(
    'status_label.toggle',
    (c) => Boolean(c.status_label),
    draftToggle('status_label', () => ({})),
  ),
  ...statusLabelField('jinja', '', { type: 'template', noLabel: true, helper: true }),
  // Same word as the badge's own position field, one key for both.
  ...statusLabelField('position', 'right', { type: 'label_position', labelKey: LABEL_POSITION, width: 'half' }),
  // The pill's color when its jinja returns no {label, color}
  // (HACore._repaintStatusLabel).
  ...statusLabelField('color_source', 'bar', { type: 'status_label_color_source', width: 'half' }),
  ...statusLabelField('size', 'default', { type: 'status_label_size', labelKey: LABEL_SIZE, width: 'half' }),
});

// One panel per marker family; a collapsed one is skipped by
// EditorDOMHelper.updateAll. Shared with buildFeature(), whose peak differs.
const markerPanels = (peakFields: Record<string, unknown>) => ({
  watermark: {
    title: TITLE.watermark,
    icon: HA_CONTEXT.icons.radar,
    fields: themeWatermarkFields(),
  },
  peak_marker: {
    title: TITLE.peakMarker,
    icon: HA_CONTEXT.icons.chartBellCurve,
    fields: peakFields,
  },
});

const markers = (template: boolean, badge: boolean) =>
  nonEmptySections({
    // Card only: Badge/Template have no history-seeding pipeline.
    ...markerPanels(!template && !badge ? peakMarkerFields() : {}),
    // status_label precedes alert_when: highlight 'label' reuses this pill.
    indicators: {
      title: TITLE.indicators,
      icon: HA_CONTEXT.icons.labelOutline,
      fields: {
        // Card + Template, not Badge.
        ...(!badge ? trendIndicatorFields() : {}),
        ...themeBadgeIconColorFields(badge),
        // Card + Template only, like trend_indicator whose corner it takes.
        ...(!badge ? statusLabelFields() : {}),
      },
    },
    alerts: {
      title: TITLE.alerts,
      icon: HA_CONTEXT.icons.alertCircleOutline,
      fields: themeAlertFields(template),
    },
  });

export { peakMarkerFields, markerPanels, markers };
