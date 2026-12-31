// What the YAML alone settles, worked out once per config and kept beside the
// options (BaseConfigHelper): the views only add what is live. Never in place
// of an option, or the editor would show an inherited value as written.

import { CARD } from '../../../utils/parameters.js';
import { is, mapOf } from '../../../utils/common-checks.js';
import { SCHEMA_DEFAULTS } from './defaults.js';
import { MARK_TYPES, MARK_ZONE_TYPES, PEAK_RANGE_TYPE_DEFAULT } from './enums.js';
import { MARK_FACTORIZATION } from './factorization.js';
import {
  type MarkFamily,
  type MarkField,
  type PeakMark,
  type Rec,
  type ValueConfig,
  type WatermarkMark,
  markShown,
  markValue,
  peakMarkShown,
  statusLabelObj,
} from './marks.js';

type SettledMark = {
  // As asked: an entity or a template in fault still hides it, live.
  shown: boolean;
  type: string;
  opacity: number;
  line_size: string;
  // null: the stylesheet's own.
  color: string | null;
};
type SettledSide = SettledMark & { value: ValueConfig; isPercent: boolean };
type SettledWatermark = { low: SettledSide; high: SettledSide; opacity: number; line_size: string };
type SettledPeakMarker = Record<'min' | 'max' | 'average' | 'range', SettledMark> & { line_size: string };

type Defaults = { type: string; opacity: number; line_size: string };

// A mark's own value, else its family's, else the default.
const markLook = (
  family: MarkFamily,
  config: Rec,
  id: string,
  { types = MARK_TYPES, ...defaults }: Defaults & { types?: readonly string[] },
): Omit<SettledMark, 'shown'> => {
  const read = (field: MarkField) => MARK_FACTORIZATION[family].resolve(config, id, field);
  const type = read('type');
  return {
    type: is.string(type) && types.includes(type) ? type : defaults.type,
    opacity: (read('opacity') as number | undefined) ?? defaults.opacity,
    line_size: (read('line_size') as string | undefined) ?? defaults.line_size,
    color: (read('color') as string | undefined) ?? null,
  };
};

const settledWatermark = (watermark: unknown): SettledWatermark | null => {
  if (!watermark) return null;
  const family = watermark as Rec;
  const defaults = SCHEMA_DEFAULTS.watermark;
  const side = (id: 'low' | 'high'): SettledSide => {
    const mark = family[id] as WatermarkMark;
    return {
      ...markLook('watermark', { watermark }, id, defaults),
      shown: markShown(mark),
      value: markValue(mark, defaults[id]),
      isPercent: MARK_FACTORIZATION.watermark.resolve({ watermark }, id, 'as') === 'percent',
    };
  };
  return {
    low: side('low'),
    high: side('high'),
    opacity: (family.opacity as number | undefined) ?? defaults.opacity,
    line_size: (family.line_size as string | undefined) ?? defaults.line_size,
  };
};

const settledPeakMarker = (peak: unknown): SettledPeakMarker | null => {
  if (!is.plainObject(peak)) return null;
  const defaults = SCHEMA_DEFAULTS.peakMarker;
  const mark = (id: string, own: Defaults & { types?: readonly string[] } = defaults): SettledMark => ({
    ...markLook('peak_marker', { peak_marker: peak }, id, own),
    shown: peakMarkShown(peak[id] as PeakMark),
  });
  return {
    min: mark('min'),
    max: mark('max'),
    average: mark('average'),
    range: mark('range', { ...defaults, type: PEAK_RANGE_TYPE_DEFAULT, types: MARK_ZONE_TYPES }),
    line_size: (peak.line_size as string | undefined) ?? defaults.line_size,
  };
};

type TrendBasis = 'average' | 'edge' | 'slope';
type SettledTrend = { windowMs: number | null; basis: TrendBasis; thresholdPoints: number };

// `true` brings a dead zone of its own, the object form only what it says.
const settledTrend = (trend: unknown): SettledTrend => {
  const { basis, threshold } = SCHEMA_DEFAULTS.trendIndicator;
  if (!is.plainObject(trend)) {
    return {
      windowMs: null,
      basis: basis as TrendBasis,
      thresholdPoints: CARD.config.trendIndicator.defaultThreshold,
    };
  }
  return {
    windowMs: is.number(trend.window) ? trend.window * 1000 : null,
    basis: (trend.basis ?? basis) as TrendBasis,
    thresholdPoints: is.number(trend.threshold) ? trend.threshold : threshold,
  };
};

type SettledLabel = { hasJinja: boolean; isLeft: boolean; isSmall: boolean; followsIcon: boolean };

const settledLabel = (statusLabel: unknown): SettledLabel => {
  const { jinja, position, size, color_source: source } = statusLabelObj(statusLabel);
  return {
    hasJinja: is.nonEmptyString(jinja),
    isLeft: position === 'left',
    isSmall: size === 'small',
    followsIcon: source === 'icon',
  };
};

// center_zero, whichever way it was written.
type SettledCenterZero = { enabled: boolean; zeroValue: number; growthPercent: boolean };

const settledCenterZero = (centerZero: unknown): SettledCenterZero => {
  if (!is.plainObject(centerZero)) return { enabled: Boolean(centerZero), zeroValue: 0, growthPercent: false };
  return {
    enabled: true,
    zeroValue: is.number(centerZero.value) ? centerZero.value : 0,
    growthPercent: Boolean(centerZero.growth_percent),
  };
};

type Settled = {
  centerZero: SettledCenterZero;
  marks: { watermark: SettledWatermark | null; peakMarker: SettledPeakMarker | null };
  trend: SettledTrend;
  statusLabel: SettledLabel;
};

const settledOf = (config: Rec | null | undefined): Settled => ({
  centerZero: settledCenterZero(config?.center_zero),
  marks: { watermark: settledWatermark(config?.watermark), peakMarker: settledPeakMarker(config?.peak_marker) },
  trend: settledTrend(config?.trend_indicator),
  statusLabel: settledLabel(config?.status_label),
});

// Never options: what reads a config for its options leaves them out.
const SETTLED_KEYS: readonly string[] = Object.keys(settledOf(null));

type AlertLook = { color: string | null; highlight: string; label: string; animation: string };

// alert_when's look, what a Jinja trigger pushed first: a function and not a
// settled value, since the animation follows the highlight in use. Unset, it
// is the one each highlight had before 1.6.
const alertLook = (alertWhen: unknown, pushed: unknown): AlertLook => {
  const option = (key: keyof AlertLook): string | undefined => {
    const override = is.plainObject(pushed) ? pushed[key] : undefined;
    // Only a push is dropped when empty: the config's is used as written.
    return is.nonEmptyString(override) ? override : (mapOf(alertWhen)[key] as string | undefined);
  };
  const highlight = option('highlight') ?? 'border';
  return {
    color: option('color') ?? null,
    highlight,
    label: option('label') ?? '',
    animation: option('animation') ?? (highlight === 'background' ? 'static' : 'blink'),
  };
};

export { SETTLED_KEYS, alertLook, settledCenterZero, settledOf };
export type { AlertLook, Settled, SettledPeakMarker, SettledTrend, SettledWatermark };
