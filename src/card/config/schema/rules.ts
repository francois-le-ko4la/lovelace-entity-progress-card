import { CARD, TEXT_HIDE_GROUP } from '../../../utils/parameters.js';
import { is } from '../../../utils/common-checks.js';
import {
  BAR_AROUND_ICON,
  ORIENTATION_STRAIGHT,
  ORIENTATION_AROUND_ICON,
  HORIZONTAL,
  DENSITY_COMPACT_BAR_POSITIONS,
  RING_ORIENTATIONS,
  UPRIGHT_ORIENTATIONS,
  CONTENT_ORDER_TOKENS,
  isFullScaleColorMode,
  isAutoColorMode,
  isSegmentCount,
} from './enums.js';
import { statusLabelObj } from './marks.js';
import { withoutNo } from './no-values.js';

// bar_stack draws several entities: the main one plus at least one listed.
const hasBarStack = <C extends ConfigLike>(c: C): c is C & { bar_stack: { entities: [unknown, ...unknown[]] } } =>
  is.nonEmptyArray((c.bar_stack as { entities?: unknown } | undefined)?.entities);

const hasSegments = (c: ConfigLike) => isSegmentCount(c.bar_segments);

const isVerticalLayout = (c: ConfigLike) => c.layout === CARD.layout.orientations.vertical.label;

type ConfigLike = Record<string, unknown>;

const hasTheme = (c: ConfigLike) => !is.nullish(c.theme) || is.nonEmptyArray(c.custom_theme);

const isUpright = (c: ConfigLike) => UPRIGHT_ORIENTATIONS.includes(c.bar_orientation as string);

// The full-scale marker pill needs a 16px bar row, vertical's only from large:
// styles.ts grows it (.rainbow-full-raised), minGridRows reserves the row. An
// upright bar in the stack takes the height left instead.
const raisesRainbowFullRow = (c: ConfigLike) =>
  isVerticalLayout(c) &&
  !(isUpright(c) && (c.bar_position ?? 'default') === 'default') &&
  isFullScaleColorMode(c.bar_color_mode) &&
  ['xsmall', 'small', 'medium'].includes(c.bar_size as string);

// Badge and Multi rows carry no layout/bar_position key at all, and render as
// exactly this row.
const isDefaultRow = (c: ConfigLike) =>
  (c.layout ?? HORIZONTAL) === HORIZONTAL && (c.bar_position ?? 'default') === 'default';

// single_column is the default stack with its shape settled (densityOverrides).
const STACK_DENSITIES = ['default', 'single_column'];
const isStackDensity = (c: ConfigLike) => STACK_DENSITIES.includes((c.density as string | undefined) ?? 'default');

// xlarge would send the bar below the text (applyBelowBarPositionRule): a
// density that settles the shape keeps it at large instead.
const SIZES = CARD.style.bar.sizeOptions;
const noXlarge = (c: ConfigLike): ConfigLike => (c.bar_size === SIZES.xlarge ? { bar_size: SIZES.large } : {});

// Where the densities that hold the bar with the text let it be: among the
// texts, or behind them.
const besideOrBehindText = (c: ConfigLike) => (c.bar_position === 'overlay' ? 'overlay' : 'default');

// What a density forces: single_line a horizontal row, single_column a vertical
// stack, bar upright; compact keeps it off the text.
const densityOverrides = (c: ConfigLike): ConfigLike => {
  if (c.density === 'single_line')
    return { layout: HORIZONTAL, bar_position: besideOrBehindText(c), multiline: false, ...noXlarge(c) };
  if (c.density === 'single_column')
    return {
      layout: CARD.layout.orientations.vertical.label,
      bar_position: besideOrBehindText(c),
      bar_orientation: c.bar_orientation === 'down' ? 'down' : 'up',
      multiline: false,
      ...noXlarge(c),
    };
  if (c.density !== 'compact') return {};
  return {
    ...(DENSITY_COMPACT_BAR_POSITIONS.includes(c.bar_position as string) ? {} : { bar_position: 'top' }),
    multiline: false,
  };
};

// The densities that draw xlarge as large: the editor offers it nowhere else.
const densityCapsXlarge = (c: ConfigLike) => 'bar_size' in densityOverrides({ ...c, bar_size: SIZES.xlarge });

// A raw config read as its density shapes it: single_column says vertical
// without a layout key. Idempotent: a negotiated config comes back the same.
const settled = (c: ConfigLike): ConfigLike =>
  is.nullish(c.density) || c.density === 'default' ? c : { ...c, ...densityOverrides(c) };

// Where the bar really is: a position the density refuses says nothing.
const drawnPosition = (c: ConfigLike) => (settled(c).bar_position as string | undefined) ?? 'default';

const hasStraightBar = (c: ConfigLike) => drawnPosition(c) !== BAR_AROUND_ICON;

// Only bar_position: default puts the bar among the texts.
const contentHoldsBar = (c: ConfigLike) => drawnPosition(c) === 'default';

// The orientation a config's bar_position speaks: a value of the other family
// is translated, anything else (up, down, unset) is left alone.
const translateOrientation = (c: ConfigLike): unknown => {
  const orientation = c.bar_orientation as string | undefined;
  const table = hasStraightBar(c) ? ORIENTATION_STRAIGHT : ORIENTATION_AROUND_ICON;
  return (orientation && table[orientation]) || orientation;
};

type Rule = (c: ConfigLike) => boolean;
// Every rule the editor and the audit ask about a raw config goes through here:
// they must judge what the card draws.
const onSettled =
  (rule: Rule): Rule =>
  (c) =>
    rule(settled(c));
const allOnSettled = <K extends string>(rules: Record<K, Rule>) =>
  Object.fromEntries(Object.entries<Rule>(rules).map(([key, rule]) => [key, onSettled(rule)])) as Record<K, Rule>;

// A value the density replaces with its own.
const isRefusedByDensity = (c: ConfigLike, key: string) => {
  const forced = densityOverrides(c);
  return key in forced && forced[key] !== c[key];
};

// name, secondary_info and the bar stacked in one column.
const isVerticalStack = (raw: ConfigLike) => {
  const config = settled(raw);
  return isVerticalLayout(config) && (config.bar_position ?? 'default') === 'default' && isStackDensity(config);
};

// How content_order lays its lines out: stacked rows (vertical), two lines
// (horizontal), a single line without the bar (compact_below, a single_line
// overlay), or single_line's row with the bar in it. null: no say.
type ContentShape = 'stack' | 'lines' | 'line' | 'row';
// Positions drawing the bar outside the text: only the texts are ordered there.
const BAR_OUTSIDE_TEXT = ['below', 'top', 'bottom', 'overlay', 'background'];
const contentShape = (raw: ConfigLike): ContentShape | null => {
  const config = settled(raw);
  if (config.density === 'single_line') return contentHoldsBar(config) ? 'row' : 'line';
  if (!isStackDensity(config)) return null;
  const position = (config.bar_position as string | undefined) ?? 'default';
  const horizontal = (config.layout ?? HORIZONTAL) === HORIZONTAL;
  if (position === 'compact_below') return horizontal ? 'line' : null;
  if (position !== 'default' && !BAR_OUTSIDE_TEXT.includes(position)) return null;
  if (horizontal) return 'lines';
  return isVerticalLayout(config) ? 'stack' : null;
};
// .content keeps a box with no text when it hosts the bar or the fill (#139);
// an unset bar_position (a variant without one) hosts neither.
const contentHostsBar = (c: ConfigLike) => ['default', 'overlay', 'compact_below'].includes(c.bar_position as string);

// Each shape's lines as the card always drew them.
const NAME_GROUP = ['name', 'name_info'];
const INFO_GROUP = ['info', 'state_content', 'value'];
const defaultLines = (tokens: readonly string[], shape: ContentShape): string[][] => {
  const of = (group: readonly string[]) => tokens.filter((token) => group.includes(token));
  if (shape === 'stack') return [of(NAME_GROUP), of(INFO_GROUP), of(['bar'])].filter((line) => line.length > 0);
  if (shape === 'lines') return [of(NAME_GROUP), [...of(INFO_GROUP), ...of(['bar'])]];
  return [[...of(NAME_GROUP), ...of(INFO_GROUP), ...(shape === 'row' ? of(['bar']) : [])]];
};

// content_order as written, read in a shape: a flat list is one line, or one
// row per token in the stack; horizontal folds a third line into the second.
const readLines = (order: readonly unknown[], shape: ContentShape, withBar = true): string[][] => {
  const nested = order.some(is.array);
  const written = nested ? (order.filter(is.array) as string[][]) : [order as string[]];
  // Without the bar, a line that held only it goes too.
  const lines = withBar
    ? written
    : written.filter((line) => line.length === 0 || line.some((token) => token !== 'bar'));
  const read = (line: string[]) => (withBar ? line : line.filter((token) => token !== 'bar'));
  if (shape === 'stack') return nested ? lines.map(read) : read(lines[0] ?? []).map((token) => [token]);
  if (shape === 'lines') {
    const [first = [], ...others] = lines;
    return (others.length > 1 ? [first, others.flat()] : lines).map(read);
  }
  return [lines.flat().filter((token) => shape === 'row' || token !== 'bar')];
};

const joinLines = (lines: readonly (readonly string[])[]) => lines.map((line) => line.join()).join('|');
const contentKeyLines = (key?: string): string[][] =>
  key === undefined ? [] : key.split('|').map((line) => (line ? line.split(',') : []));

// The hide target a token's ✕ writes; Template's info is its secondary_info.
const hideTargetOf = (token: string, template = false) => {
  if (token === 'bar') return 'progress_bar';
  return template && token === 'info' ? 'secondary_info' : token;
};
// A token a list hide removes, by its own target or its group's.
const isHiddenToken = (c: ConfigLike, token: string, template = false) =>
  is.array(c.hide) &&
  [hideTargetOf(token, template), TEXT_HIDE_GROUP[token]].some((target) => (c.hide as unknown[]).includes(target));

// A text with no field behind it: an empty leaf, so none.
const isUnsetToken = (c: ConfigLike, token: string) => {
  if (token === 'name_info') return !c.name_info;
  if (token === 'info') return !c.custom_info && !c.secondary;
  if (token === 'state_content') return !is.nonEmptyString(c.state_content) && !is.nonEmptyArray(c.state_content);
  return false;
};

// content_order read in its shape, minus the texts a list hide removes or no
// field fills; undefined in the shape's default, so the markup and key stay.
const contentOrderKey = (c: ConfigLike): string | undefined => {
  const shape = contentShape(c);
  const order = c.content_order;
  if (!shape || !is.array(order)) return undefined;
  const lines = readLines(order, shape, contentHoldsBar(c))
    .map((line) => line.filter((token) => token === 'bar' || !(isHiddenToken(c, token) || isUnsetToken(c, token))))
    .filter((line) => shape !== 'stack' || line.length > 0);
  const present = lines.flat();
  const tokens = CONTENT_ORDER_TOKENS.filter((token) => present.includes(token));
  const key = joinLines(lines);
  return key === joinLines(defaultLines(tokens, shape)) ? undefined : key;
};

// The bar shares the secondary-info row: every other row gets the full width.
const barSharesTextRow = (c: ConfigLike) => isDefaultRow(c) && c.bar_size !== CARD.style.bar.sizeOptions.xlarge;

// Where each option has any effect: postProcess resets it everywhere else, the
// editor hides its field there. Reads a raw config as well as a negotiated one.
const HAS_EFFECT = allOnSettled({
  // Only these three lay the bar out vertically (HACore#_addBaseClasses).
  barOrientationUp: (c: ConfigLike) =>
    (isVerticalLayout(c) && c.bar_position === 'overlay') || c.bar_position === 'background' || isVerticalStack(c),
  // These positions set the bar's thickness in CSS, whatever bar_size says; an
  // upright bar in the stack takes the column's height instead.
  barSize: (c: ConfigLike) =>
    !['top', 'bottom', 'overlay', 'background'].includes(c.bar_position as string) &&
    !(isVerticalStack(c) && isUpright(c)),
  contentOrder: (c: ConfigLike) => contentShape(c) !== null,
  // Only .horizontal.small/.medium/.large honour it.
  barMaxWidth: barSharesTextRow,
  // layout: vertical forces the secondary-info row into a column.
  // An ordered row says where its bar goes.
  reverseSecondaryInfoRow: (c: ConfigLike) => isDefaultRow(c) && contentOrderKey(c) === undefined,
  // single_line has its overlay on one line anyway.
  barSingleLine: (c: ConfigLike) => c.bar_position === 'overlay' && c.density !== 'single_line',
  textEffect: (c: ConfigLike) => c.bar_position === 'overlay' || c.bar_position === 'background',
  // Vertical already stacks name/secondary_info narrowly.
  compactBelow: (c: ConfigLike) => (c.layout ?? HORIZONTAL) === HORIZONTAL,
  // center_zero included: themeDivergingGradient reprojects the zones per arm.
  barColorMode: hasTheme,
  interpolate: (c: ConfigLike) => hasTheme(c) && isAutoColorMode(c.bar_color_mode),
  // Neither has a single fill fraction for cells to cut into.
  barSegments: (c: ConfigLike) => !isFullScaleColorMode(c.bar_color_mode) && !hasBarStack(c),
  // A text column beside the bar: a single_line row's, or the value next to a
  // default-row bar. bar_max_width pins the bar instead.
  barAligned: (c: ConfigLike) =>
    !c.bar_max_width && ((c.density === 'single_line' && contentHoldsBar(c)) || barSharesTextRow(c)),
  // Both take the top-right corner: a whole Jinja template outranks a toggle.
  trendIndicator: (c: ConfigLike) => !is.nonEmptyString(statusLabelObj(c.status_label).jinja),
});

// An overlay bar with every text on one line over it.
const hasOverlayRow = (c: ConfigLike) =>
  c.bar_position === 'overlay' && (Boolean(c.bar_single_line) || c.density === 'single_line');

// Cells replace .inner: segment gaps would cut the water, nothing is left to
// round.
const hasSegmentedFill = (c: ConfigLike) => hasSegments(c) && HAS_EFFECT.barSegments(c);
// wave/boil: the crest rides the top of a fill rising upward; down would hang
// it upside down, center_zero would turn only the positive half to water, a
// stack would drown its entities' colours.
const hasRisingFill = (c: ConfigLike) =>
  c.bar_orientation === 'up' &&
  HAS_EFFECT.barOrientationUp(c) &&
  !c.center_zero &&
  !hasSegmentedFill(c) &&
  !hasBarStack(c);
// glass/gradient paint the fill themselves: no colour mode or stack may be
// painting it. A mode without a theme is reset to auto: a raw config reads the
// same.
const paintsOwnFill = (c: ConfigLike) =>
  (isAutoColorMode(c.bar_color_mode) || !HAS_EFFECT.barColorMode(c)) && !hasBarStack(c);

// Where each bar_effect value applies: the editor hides its chip, the card
// drops it (YAML and Jinja bypass the editor). The ring draws no .inner for
// shimmer to act on.
const BAR_EFFECT_APPLIES: Record<string, (c: ConfigLike) => boolean> = {
  radius: (c: ConfigLike) => !hasSegmentedFill(c),
  glass: paintsOwnFill,
  gradient: paintsOwnFill,
  gradient_reverse: paintsOwnFill,
  shimmer: hasStraightBar,
  shimmer_reverse: hasStraightBar,
  wave: hasRisingFill,
  boil: hasRisingFill,
};

// They paint the same .inner::before layer.
const SHEEN_EFFECTS = ['glass', 'gradient', 'gradient_reverse'];

// The pseudo-elements of .inner each effect paints: two on the same one cannot
// go together.
const BAR_EFFECT_LAYERS: Record<string, string[]> = {
  glass: ['before'],
  gradient: ['before'],
  gradient_reverse: ['before'],
  shimmer: ['after'],
  shimmer_reverse: ['after'],
  wave: ['before', 'after'],
  boil: ['before', 'after'],
};
const BAR_EFFECT_INCOMPATIBILITIES: Record<string, string[]> = Object.fromEntries(
  Object.entries(BAR_EFFECT_LAYERS).map(([label, layers]) => [
    label,
    Object.entries(BAR_EFFECT_LAYERS)
      .filter(([other, otherLayers]) => other !== label && otherLayers.some((layer) => layers.includes(layer)))
      .map(([other]) => other),
  ]),
);

const barEffectApplies = (label: string, c: ConfigLike) => BAR_EFFECT_APPLIES[label]?.(settled(c)) ?? true;

// The effects a config actually gets: inapplicable ones dropped first, so they
// block nothing; of two incompatible ones, the first requested wins.
const resolveBarEffects = (c: ConfigLike, requested: string[]): string[] => {
  const kept: string[] = [];
  for (const label of requested) {
    if (!barEffectApplies(label, c)) continue;
    if (kept.some((keptLabel) => BAR_EFFECT_INCOMPATIBILITIES[keptLabel]?.includes(label))) continue;
    kept.push(label);
  }
  return kept;
};

// The hide targets compact + vertical takes off whatever hide says: the card
// toggles their class from it, the hide chips lock the same ones.
const densityForcedHide = (c: ConfigLike): string[] =>
  c.density === 'compact' && isVerticalLayout(c)
    ? [CARD.style.dynamic.hiddenComponent.name.label, CARD.style.dynamic.hiddenComponent.secondary_info.label]
    : [];

// What a density refuses a value of, rather than settling it in silence.
const DENSITY_REFUSABLE = ['bar_position', 'bar_orientation'];

// An option set where it has no effect: postProcess puts its fallback, the
// schema's default, back; the editor parks the value until it has one again.
type InertOption = { key: string; hasEffect: Rule; fallback: unknown };

const JUDGED_WHERE_DRAWN: InertOption[] = [
  // 'default', not 'below': the two only look the same in horizontal.
  {
    key: 'bar_position',
    hasEffect: (c) =>
      (c.bar_position !== 'compact_below' || HAS_EFFECT.compactBelow(c)) &&
      (c.bar_position !== BAR_AROUND_ICON || !(is.array(c.hide) && c.hide.includes('progress_bar'))),
    fallback: 'default',
  },
  { key: 'trend_indicator', hasEffect: HAS_EFFECT.trendIndicator, fallback: false },
  { key: 'bar_single_line', hasEffect: HAS_EFFECT.barSingleLine, fallback: false },
  { key: 'bar_max_width', hasEffect: HAS_EFFECT.barMaxWidth, fallback: undefined },
  {
    key: 'bar_orientation',
    hasEffect: (c) => {
      if (isUpright(c)) return HAS_EFFECT.barOrientationUp(c);
      return !RING_ORIENTATIONS.includes(c.bar_orientation as string) || !hasStraightBar(c);
    },
    fallback: 'ltr',
  },
  { key: 'text_effect', hasEffect: HAS_EFFECT.textEffect, fallback: 'none' },
  // Before interpolate, which reads the colour mode it settles.
  { key: 'bar_color_mode', hasEffect: HAS_EFFECT.barColorMode, fallback: 'auto' },
  { key: 'bar_segments', hasEffect: HAS_EFFECT.barSegments, fallback: undefined },
  { key: 'bar_ring', hasEffect: (c) => !hasStraightBar(c), fallback: undefined },
  { key: 'interpolate', hasEffect: HAS_EFFECT.interpolate, fallback: false },
  { key: 'reverse_secondary_info_row', hasEffect: HAS_EFFECT.reverseSecondaryInfoRow, fallback: false },
  { key: 'content_order', hasEffect: HAS_EFFECT.contentOrder, fallback: undefined },
  // A ring has no stack of its own (yet).
  { key: 'bar_stack', hasEffect: hasStraightBar, fallback: undefined },
];

const INERT_OPTIONS = JUDGED_WHERE_DRAWN.map(({ key, hasEffect, fallback }): InertOption => ({
  key,
  hasEffect: (c) => !(DENSITY_REFUSABLE.includes(key) && isRefusedByDensity(c, key)) && hasEffect(settled(c)),
  fallback,
}));

// What postProcess puts back: each inert option's fallback, in list order.
const withInertFallbacks = <C extends ConfigLike>(c: C): C => {
  const result: ConfigLike = { ...c };
  for (const { key, hasEffect, fallback } of INERT_OPTIONS) {
    if (!is.nullish(result[key]) && result[key] !== fallback && !hasEffect(result)) result[key] = fallback;
  }
  return result as C;
};

// The listed bar_effect values the card drops, judged on the config it
// negotiates. A Jinja template is known only once rendered: never reported,
// never rewritten.
const droppedBarEffects = (c: ConfigLike): string[] => {
  const requested = is.array(c.bar_effect) ? c.bar_effect.filter(is.string) : [];
  const kept = resolveBarEffects(withInertFallbacks(c), requested);
  return requested.filter((label) => !kept.includes(label));
};

// What the editor parks and the audit reports: bar_size too, which the schema
// forces to the thickness top/bottom draw at rather than resetting it.
const OPTIONS_WITHOUT_EFFECT: InertOption[] = [
  ...INERT_OPTIONS,
  { key: 'bar_size', hasEffect: HAS_EFFECT.barSize, fallback: undefined },
];

// Which of them a config sets for nothing. In list order, each one's fallback
// put back before the next is judged, as postProcess and the editor do.
const optionsWithoutEffect = (c: ConfigLike): string[] => {
  const config: ConfigLike = withoutNo(c);
  if (!is.nullish(c.bar_orientation)) config.bar_orientation = translateOrientation(config);
  return OPTIONS_WITHOUT_EFFECT.filter(({ key, hasEffect, fallback }) => {
    if (is.nullish(config[key]) || hasEffect(config)) return false;
    config[key] = fallback;
    return true;
  }).map(({ key }) => key);
};

export {
  translateOrientation,
  hasStraightBar,
  hasBarStack,
  hasSegments,
  isVerticalLayout,
  isUpright,
  contentShape,
  contentHoldsBar,
  contentOrderKey,
  hideTargetOf,
  isHiddenToken,
  contentKeyLines,
  defaultLines,
  readLines,
  raisesRainbowFullRow,
  HAS_EFFECT,
  contentHostsBar,
  barSharesTextRow,
  SHEEN_EFFECTS,
  BAR_EFFECT_APPLIES,
  BAR_EFFECT_INCOMPATIBILITIES,
  barEffectApplies,
  resolveBarEffects,
  droppedBarEffects,
  densityOverrides,
  densityCapsXlarge,
  densityForcedHide,
  withInertFallbacks,
  OPTIONS_WITHOUT_EFFECT,
  optionsWithoutEffect,
  hasOverlayRow,
  settled,
};
export type { ContentShape };
