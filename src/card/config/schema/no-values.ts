// How an option says no, where its default does not: what a Multi's row writes
// to leave out what the others share. `false` was the schema's word already
// (trend_indicator, center_zero, a mark); these take it too, as if unwritten.
// A mark's own false stays apart: it hides the mark, unwritten shows it.

import { isSame } from '../../../utils/common-checks.js';

const SAID_BY_FALSE: ReadonlySet<string> = new Set([
  'alert_when',
  'badge_color',
  'badge_icon',
  'bar_max_width',
  'bar_ring',
  'bar_segments',
  'bar_stack',
  'content_order',
  'custom_info',
  // An empty list is the editor's Custom mode, waiting for a zone.
  'custom_theme',
  'decimal',
  // 'none' is its old, deprecated way.
  'icon_animation',
  // Its default is an action, and depends on the entity (toggle on a light).
  'icon_tap_action',
  // Their default is not a no: the entity's own range is.
  'max_value',
  'min_value',
  'name_info',
  'peak_marker',
  'state_content',
  'status_label',
  'theme',
  'unit',
  'watermark',
]);

const OWN_WORDS: Record<string, unknown> = {
  color: 'state',
  bar_color: 'state',
  bar_effect: [],
  // Its schema default describes it once on.
  trend_indicator: false,
};

// The word an option has of its own; its default says it for the others
// (noValueOf).
const noWordOf = (key: string): unknown => (SAID_BY_FALSE.has(key) ? false : OWN_WORDS[key]);

// Whether a value written says no, in so many words.
const isNo = (key: string, value: unknown): boolean => {
  const word = noWordOf(key);
  return word !== undefined && isSame(value, word);
};

// A config as read: a false that says no is an option not written.
const withoutNo = <C extends Record<string, unknown>>(config: C): C =>
  Object.fromEntries(
    Object.entries(config).filter(([key, value]) => !(value === false && SAID_BY_FALSE.has(key))),
  ) as C;

export { isNo, noWordOf, withoutNo };
