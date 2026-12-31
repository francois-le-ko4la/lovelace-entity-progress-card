/*
 * Changing one field of the editor must leave the rest of the YAML alone, and
 * a switch flipped then flipped back must give the card its settings again.
 * Checked on every card of the demo dashboards, field by field: the pairs of
 * options nobody thought of are where a setting got lost.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { load as loadYaml } from 'js-yaml';

import {
  YamlSchemaFactory,
  DENSITY_MODES,
  optionsWithoutEffect,
  type SchemaVariant,
} from '../../src/card/config/schema.js';
import { dropUnneeded, parkInertOptions, translateRingOrientation } from '../../src/editor/data/config-flow.js';
import { EditorFactory } from '../../src/editor/factory.js';
import {
  CIRCULAR_BACKGROUND_MODES,
  ENABLED_DISABLED_MODES,
  ICON_ANIMATION_MODES,
  SIMPLE_ADVANCED_MODES,
  THEME_MODE_MODES,
  VALUE_SOURCE_MODES,
} from '../../src/editor/form/field-builder/modes.js';
import { HassProviderSingleton } from '../../src/utils/hass-provider.js';
import type { LovelaceConfig } from '../../src/utils/types.js';
import { HELPERS, collectCards } from '../docs/card-configs.js';

type Field = {
  name: string;
  target?: string;
  type: unknown;
  showIf?: (c: LovelaceConfig, n: unknown) => boolean;
  resolveVirtual?: (c: LovelaceConfig) => unknown;
  onVirtualChange?: (value: unknown, c: LovelaceConfig) => LovelaceConfig | null;
};
type Tree = Record<string, { fields: Record<string, Field> }>;

HassProviderSingleton.getInstance().hass = { states: {}, entities: {}, devices: {}, areas: {}, config: {} } as never;

const TREES = {
  card: EditorFactory.build({ template: false, badge: false }),
  template: EditorFactory.build({ template: true, badge: false }),
  badge: EditorFactory.build({ template: false, badge: true }),
  badgeTemplate: EditorFactory.build({ template: true, badge: true }),
  feature: EditorFactory.buildFeature(),
} as unknown as Record<string, Tree>;

// What each switch can be set to: its own chips, else on and off.
const VALUE_SOURCES = VALUE_SOURCE_MODES;
const SWITCHES: Record<string, readonly unknown[]> = {
  toggle: [true, false],
  enabled_toggle: ENABLED_DISABLED_MODES,
  theme_mode: THEME_MODE_MODES,
  icon_animation_mode: ICON_ANIMATION_MODES,
  force_circular_background_mode: CIRCULAR_BACKGROUND_MODES,
  density: DENSITY_MODES,
  bar_stack_mode: ['stacked', 'proportional', 'net'],
  ...Object.fromEntries(
    ['trigger', 'bar_effect_mode', 'hide_mode', 'trend_indicator.mode'].map((name) => [name, SIMPLE_ADVANCED_MODES]),
  ),
  ...Object.fromEntries(
    ['min_value', 'max_value', 'watermark.low', 'watermark.high', 'alert_when.above', 'alert_when.below'].map(
      (name) => [`${name}_mode`, VALUE_SOURCES],
    ),
  ),
};

const DEMO = 'docs/demo-dashboard-dev.yaml';
const seen = new Set<string>();
const cards = collectCards(loadYaml(fs.readFileSync(DEMO, 'utf8')), DEMO).filter(({ variant, config }) => {
  const key = JSON.stringify(config);
  if (!TREES[variant] || seen.has(key)) return false;
  seen.add(key);
  return true;
});

// As EditorBase sends it: what has no effect is put aside.
const settle = (config: LovelaceConfig) => parkInertOptions(translateRingOrientation(config));
const saved = (config: LovelaceConfig) =>
  Object.fromEntries(
    Object.entries(config).filter(([key, value]) => !key.startsWith('_') && value !== undefined),
  ) as LovelaceConfig;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
// Two spellings of one setting read the same: a mark's 20 and { value: 20 },
// an absent key and an undefined one, in any order.
const plain = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(plain);
  if (!isRecord(value)) return value;
  const entries = Object.entries(value).filter(([, held]) => held !== undefined);
  if (entries.length === 1 && entries[0]?.[0] === 'value') return plain(entries[0][1]);
  return Object.fromEntries(
    entries.map(([key, held]): [string, unknown] => [key, plain(held)]).sort(([a], [b]) => a.localeCompare(b)),
  );
};
const same = (a: unknown, b: unknown) => JSON.stringify(plain(a)) === JSON.stringify(plain(b));

// What the card makes of a config, older spellings read as it does.
const drawnAs = (variant: SchemaVariant, config: LovelaceConfig) =>
  (YamlSchemaFactory[variant].parse(HELPERS[variant]?._customizeConfig(saved(config)) ?? {}) as { config: unknown })
    .config;

const switchesOf = (variant: string, config: LovelaceConfig) =>
  Object.values(TREES[variant] ?? {})
    .flatMap(({ fields }) => Object.values(fields))
    .filter(({ type, showIf }) => String(type) in SWITCHES && (!showIf || showIf(config, config)));

// Where a switch does not give back the very YAML, on purpose.
const isAccepted = (field: Field, key: string, before: LovelaceConfig) => {
  // compact pins its smallest size each time it is picked.
  if (field.name === 'density') return key === 'grid_options' && before.density === 'compact';
  // A badge needs an icon to come on.
  return field.name === 'badge.toggle' && key === 'badge_icon';
};

type Flip = { variant: SchemaVariant; before: LovelaceConfig; field: Field; there: unknown; away: LovelaceConfig };

// Every switch of every card, set to each of its other values.
const flips = (): Flip[] =>
  cards.flatMap(({ variant, config }) => {
    const before = settle(config);
    return switchesOf(variant, before).flatMap((field) => {
      const here = field.resolveVirtual?.(before);
      const others = (SWITCHES[String(field.type)] ?? []).filter((there) => there !== here);
      return others.flatMap((there) => {
        const away = field.onVirtualChange?.(there, { ...before });
        return away ? [{ variant, before, field, there, away: settle(away) }] : [];
      });
    });
  });

// watermark.high_as, disable_low...: a mark's own settings, before 1.6, stood
// beside it. Editing the mark leaves them behind: Migrate config comes first.
const hasOldMarks = ({ before, field }: Flip) =>
  field.name.startsWith('watermark.') &&
  isRecord(before.watermark) &&
  Object.keys(before.watermark).some((key) => /^(low|high)_|^disable_/.test(key));

// What is no longer there once the switch is back where it was.
const lostOnReturn = (flip: Flip): string[] => {
  const { variant, before, field, away } = flip;
  const back = field.onVirtualChange?.(field.resolveVirtual?.(before), { ...away });
  if (!back || hasOldMarks(flip)) return [];
  const after = settle(back);
  const gone = Object.keys(saved(before)).filter((key) => after[key] === undefined);
  if (!same(before.grid_options, after.grid_options)) gone.push('grid_options');
  const lost = gone.filter((key) => !isAccepted(field, key, before));
  const isRedrawn = field.name !== 'badge.toggle' && !same(drawnAs(variant, before), drawnAs(variant, after));
  return isRedrawn ? [...lost, 'the drawing'] : lost;
};

// What a single flip takes away that is not its own, and still had an effect.
const lostOnFlip = ({ before, field, away }: Flip): string[] => {
  const own = (field.target ?? field.name).split('.')[0]?.replace(/_(mode|toggle)$/, '') ?? '';
  // These write the shape of the card itself.
  if (['density', 'theme', 'card_size'].includes(own)) return [];
  return Object.keys(saved(before)).filter(
    (key) =>
      away[key] === undefined &&
      !key.startsWith(own) &&
      !optionsWithoutEffect({ ...saved(away), [key]: before[key] }).includes(key),
  );
};

const report = (lostBy: (flip: Flip) => string[]) =>
  flips().flatMap((flip) =>
    lostBy(flip).map(
      (lost) => `${lost}, by ${flip.field.name} = ${String(flip.there)} on ${JSON.stringify(saved(flip.before))}`,
    ),
  );

// A false or an empty list a flip leaves behind, when no key says the same.
const exclusionsOf = ({ variant, before, field, there, away }: Flip): string[] => {
  if (field.name === 'theme_mode' && there === 'custom') return [];
  const sent = saved(dropUnneeded(away, before, YamlSchemaFactory[variant]));
  return Object.keys(sent).filter((key) => {
    const value = sent[key];
    if (same(value, before[key]) || !(value === false || (Array.isArray(value) && value.length === 0))) return false;
    return same(drawnAs(variant, sent), drawnAs(variant, { ...sent, [key]: undefined }));
  });
};

describe('a switch of the editor, on every card of the demo dashboard', () => {
  test('there are cards and switches to check', () => {
    assert.ok(cards.length > 300, `only ${cards.length} cards`);
    assert.ok(flips().length > 5000, `only ${flips().length} flips`);
  });

  test('flipped and flipped back, it gives the card its settings again', () => {
    const lost = report(lostOnReturn);
    assert.deepEqual(lost.slice(0, 10), [], `${lost.length} in all`);
  });

  test('turned off, it leaves the YAML rather than write a false that adds nothing', () => {
    const left = report(exclusionsOf);
    assert.deepEqual(left.slice(0, 10), [], `${left.length} in all`);
  });

  test('flipped, it takes nothing away but its own, or what has no effect any more', () => {
    const lost = report(lostOnFlip);
    assert.deepEqual(lost.slice(0, 10), [], `${lost.length} in all`);
  });
});
