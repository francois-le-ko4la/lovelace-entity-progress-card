/*
 * Pure steps of the editor's config round trip: which keys changed, what a
 * write parks or migrates, and the order the config leaves in.
 */

import { is } from '../../utils/common-checks.js';
import type { LovelaceConfig } from '../../utils/types.js';
import type { BaseConfigHelper } from '../../card/config/config-helpers.js';
import {
  ACTION_FIELDS,
  OPTIONS_WITHOUT_EFFECT,
  droppedBarEffects,
  isNo,
  isUnneeded,
  withoutNo,
  translateOrientation,
} from '../../card/config/schema.js';
import { rewriteForEditor } from '../../card/config/deprecations.js';

// An option with no effect leaves the YAML for an _inert_draft, and comes back
// once it has one again - unless set anew in between.
const inertDraftOf = (key: string) => `_${key}_inert_draft`;

const parkInertOptions = (config: LovelaceConfig): LovelaceConfig => {
  const next = { ...config };
  const works = (option: (typeof OPTIONS_WITHOUT_EFFECT)[number], read: LovelaceConfig) =>
    option.hasEffect(withoutNo(read));
  for (const option of OPTIONS_WITHOUT_EFFECT) {
    const { key, fallback } = option;
    const draftKey = inertDraftOf(key);
    const value = next[key];
    const draft = next[draftKey];
    if (isNo(key, value)) continue;
    if (!is.nullish(value)) {
      if (works(option, next)) {
        Reflect.deleteProperty(next, draftKey);
        continue;
      }
      if (value !== fallback) next[draftKey] = value;
      Reflect.deleteProperty(next, key);
    } else if (!is.nullish(draft) && works(option, { ...next, [key]: draft })) {
      next[key] = draft;
      Reflect.deleteProperty(next, draftKey);
    }
  }
  return next;
};

// Switching to or from a ring carries the orientation over (ltr <-> clockwise).
const translateRingOrientation = (config: LovelaceConfig): LovelaceConfig =>
  is.nullish(config.bar_orientation) ? config : { ...config, bar_orientation: translateOrientation(config) };

const assignOrUnset = <T extends object>(target: T, key: string, value: unknown): T => {
  const next = { ...target };
  if (is.nullishOrEmptyString(value)) Reflect.deleteProperty(next, key);
  else (next as Record<string, unknown>)[key] = value;
  return next;
};

// What the card drops from a listed bar_effect leaves the YAML; the key goes
// with the last value. A Jinja bar_effect is left as written.
const dropBarEffects = (config: LovelaceConfig): LovelaceConfig => {
  const dropped = droppedBarEffects(config);
  if (dropped.length === 0) return config;
  const kept = (config.bar_effect as unknown[]).filter((label) => !dropped.includes(label as string));
  return assignOrUnset(config, 'bar_effect', kept.length > 0 ? kept : undefined);
};

// Leaf keys no other field reads; an allowlist, so an absent key takes the full
// walk. Out on purpose: 'unit' (decimal's placeholder derives from it),
// 'bar_segments' (the radius chip), 'content_order' and the texts it places
// (the reversed row).
const ISOLATED_KEYS: ReadonlySet<string> = new Set([
  'name',
  'multiline',
  'unit_spacing',
  'decimal',
  'icon',
  'icon_animation',
  'color',
  'bar_color',
  'bar_scale',
  'bar_single_line',
  'interpolate',
  'text_effect',
  'reverse',
  'reverse_secondary_info_row',
  'force_circular_background',
  'frameless',
  'marginless',
  'fast_refresh',
  'height',
  'min_width',
  'badge_icon',
  'badge_color',
  ...ACTION_FIELDS,
]);

// Keys that differ between two configs, ignoring _-prefixed editor UI state.
const changedTopLevelKeys = (next: LovelaceConfig, prev: LovelaceConfig | undefined): Set<string> => {
  const changed = new Set<string>();
  const keys = new Set([...Object.keys(next), ...Object.keys(prev ?? {})].filter((k) => !k.startsWith('_')));
  for (const key of keys) {
    if (JSON.stringify(next[key]) !== JSON.stringify(prev?.[key])) changed.add(key);
  }
  return changed;
};

// A switch turned off or a list emptied leaves the YAML when the card does the
// same without it. Only what this edit changed: the rest stays as written.
const dropUnneeded = (
  config: LovelaceConfig,
  last: LovelaceConfig | undefined,
  schema: Parameters<typeof isUnneeded>[0] | null,
): LovelaceConfig => {
  if (!schema) return config;
  const dropped = [...changedTopLevelKeys(config, last)].filter((key) => isUnneeded(schema, key, config[key]));
  return Object.fromEntries(Object.entries(config).filter(([key]) => !dropped.includes(key))) as LovelaceConfig;
};

// A field writes from what the form shows, where an option turned off with
// false is not set; the false of the others stays in the YAML.
const changeAsShown = (
  config: LovelaceConfig,
  change: (shown: LovelaceConfig) => LovelaceConfig | null,
): LovelaceConfig | null => {
  const shown = withoutNo(config);
  const next = change(shown);
  if (!next) return next;
  const hidden = Object.entries(config).filter(([key]) => !(key in shown) && !(key in next));
  return { ...next, ...Object.fromEntries(hidden) };
};

// Cosmetic key order: `type`, `entity` on top, HA's meta keys at the bottom.
const TOP_KEYS = ['type', 'entity'];
const BOTTOM_KEYS = ['layout_options', 'grid_options', 'view_layout', 'visibility', 'disabled'];

const canonicalOrder = (config: LovelaceConfig): LovelaceConfig => {
  const isAnchor = (key: string) => TOP_KEYS.includes(key) || BOTTOM_KEYS.includes(key);
  const ordered: Record<string, unknown> = {};
  for (const key of TOP_KEYS) if (key in config) ordered[key] = config[key];
  for (const key of Object.keys(config)) if (!isAnchor(key)) ordered[key] = config[key];
  for (const key of BOTTOM_KEYS) if (key in config) ordered[key] = config[key];
  return ordered as LovelaceConfig;
};

// Defaults (unit, decimal, range) are negotiated off the entity the card
// actually renders.
const withContextEntity = (config: LovelaceConfig, inherited: unknown): LovelaceConfig => {
  if (is.nonEmptyString(config.entity) || !is.nonEmptyString(inherited)) return config;
  return { ...config, entity: inherited };
};

// The active helper's own migrations, so a Multi row migrates what its button
// flags. navigate_to/show_more_info are dropped: inert since v1.2.0.
const migrateDeprecatedConfig = (config: LovelaceConfig, configHelper: BaseConfigHelper): LovelaceConfig =>
  rewriteForEditor((configHelper.constructor as typeof BaseConfigHelper)._customizeConfig(config));

export {
  ISOLATED_KEYS,
  inertDraftOf,
  assignOrUnset,
  canonicalOrder,
  changeAsShown,
  changedTopLevelKeys,
  dropBarEffects,
  dropUnneeded,
  migrateDeprecatedConfig,
  parkInertOptions,
  translateRingOrientation,
  withContextEntity,
};
