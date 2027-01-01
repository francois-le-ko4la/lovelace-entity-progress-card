/*
 * The card settles a config with its density before judging any option; the
 * editor and the audit read the raw YAML. They must say the same thing: an
 * option called "without effect" leaves the user's YAML, so a wrong answer
 * deletes something that works.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  BAR_EFFECT_APPLIES,
  BAR_POSITIONS,
  OPTIONS_WITHOUT_EFFECT,
  YamlSchemaFactory,
  barEffectApplies,
  contentShape,
  droppedBarEffects,
  hasOverlayRow,
  optionsWithoutEffect,
  resolveBarEffects,
} from '../../../src/card/config/schema.js';
import { dropBarEffects, parkInertOptions, translateRingOrientation } from '../../../src/editor/data/config-flow.js';
import type { LovelaceConfig } from '../../../src/utils/types.js';

type Rec = Record<string, unknown>;

const drawn = (config: Rec): Rec => {
  const { config: negotiated, error } = YamlSchemaFactory.card.validate({ entity: 'sensor.a', ...config });
  assert.ok(negotiated, `${JSON.stringify(config)}: ${error}`);
  return negotiated as Rec;
};
// What the editor saves: its two passes, then the drafts it never writes.
const saved = (config: Rec): Rec => {
  const next = dropBarEffects(parkInertOptions(translateRingOrientation(config as unknown as LovelaceConfig)));
  return Object.fromEntries(Object.entries(next).filter(([key]) => !key.startsWith('_')));
};
const effectsOf = (config: Rec): string[] => resolveBarEffects(config, (config.bar_effect as string[]) ?? []);

const VALUES: Record<string, unknown[]> = {
  layout: ['horizontal', 'vertical'],
  density: ['compact', 'single_line', 'single_column'],
  bar_position: BAR_POSITIONS,
  bar_orientation: ['ltr', 'rtl', 'up', 'down', 'clockwise', 'counterclockwise'],
  bar_size: ['small', 'large', 'xlarge'],
  theme: ['optimal_when_high'],
  bar_color_mode: ['segment', 'rainbow_full'],
  bar_segments: [5],
  center_zero: [true],
  bar_stack: [{ entities: [{ entity: 'sensor.b' }] }],
  text_effect: ['halo'],
  bar_single_line: [true],
  interpolate: [true],
  bar_max_width: ['50px'],
  reverse_secondary_info_row: [true],
  content_order: [[['name'], ['value', 'bar']]],
};

// Fixed seed: the same configs on every run.
const generated = (count: number): Rec[] => {
  let seed = 123456789;
  const next = (below: number) => {
    seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
    return Math.floor((seed / 2 ** 32) * below);
  };
  const effects = Object.keys(BAR_EFFECT_APPLIES);
  return Array.from({ length: count }, () => {
    const config: Rec = { bar_effect: [effects[next(effects.length)]] };
    for (const [key, values] of Object.entries(VALUES)) if (next(3) === 0) config[key] = values[next(values.length)];
    return config;
  });
};

// A ring has no bar_stack, yet the card reads it to pick the clipped color
// mode before dropping it: a config contradicting itself, left as it is drawn.
const contradictsItself = (config: Rec): boolean =>
  drawn(config).bar_position === 'icon' && 'bar_stack' in config && config.bar_color_mode === 'rainbow_full';

const CONFIGS = generated(2000).filter((config) => !contradictsItself(config));

const pick = (config: Rec): Rec => Object.fromEntries(Object.keys(VALUES).map((key) => [key, config[key]]));

describe('the editor and the audit judge what the card draws', () => {
  test('saving from the editor never changes the card', () => {
    for (const config of CONFIGS) {
      const before = drawn(config);
      const after = drawn(saved(config));
      assert.deepEqual(
        { ...pick(after), effects: effectsOf(after) },
        { ...pick(before), effects: effectsOf(before) },
        JSON.stringify(config),
      );
    }
  });

  test('nothing the card keeps is reported as without effect', () => {
    for (const config of CONFIGS) {
      const kept = drawn(config);
      const label = JSON.stringify(config);
      for (const key of optionsWithoutEffect(config)) {
        // bar_size: forced to a thickness that may be the one written.
        if (key !== 'bar_size') assert.notDeepEqual(kept[key], config[key], `${key}: ${label}`);
      }
      for (const effect of droppedBarEffects(config)) assert.ok(!effectsOf(kept).includes(effect), label);
    }
  });

  test('what single_column and single_line make work stays in the YAML', () => {
    const working: Rec[] = [
      { density: 'single_column', bar_effect: ['boil'] },
      { density: 'single_line', layout: 'vertical', bar_max_width: '50px' },
      { density: 'single_line', layout: 'vertical', reverse_secondary_info_row: true },
    ];
    for (const config of working) assert.deepEqual(saved(config), config);
  });

  test('an orientation survives next to a position the density refuses', () => {
    for (const orientation of ['rtl', 'counterclockwise']) {
      const config = { density: 'single_line', bar_position: 'icon', bar_orientation: orientation };
      assert.deepEqual(optionsWithoutEffect(config), ['bar_position']);
      assert.equal(drawn(config).bar_orientation, 'rtl');
      assert.equal(saved(config).bar_orientation, 'rtl');
    }
  });

  test('wave and boil are offered on a single_column written without an orientation', () => {
    for (const effect of ['wave', 'boil']) {
      assert.ok(barEffectApplies(effect, { density: 'single_column' }));
      assert.ok(!barEffectApplies(effect, { density: 'single_column', bar_orientation: 'down' }));
      assert.ok(!barEffectApplies(effect, { density: 'single_line' }));
    }
  });
});

describe('a position the density refuses is without effect', () => {
  const ACCEPTED: Record<string, string[]> = {
    single_line: ['default', 'overlay'],
    single_column: ['default', 'overlay'],
    compact: ['top', 'bottom', 'background', 'icon'],
  };

  for (const [density, accepted] of Object.entries(ACCEPTED)) {
    test(`${density}: ${accepted.join(', ')}`, () => {
      for (const position of BAR_POSITIONS) {
        const config = { density, bar_position: position };
        const isAccepted = accepted.includes(position);
        assert.equal(!optionsWithoutEffect(config).includes('bar_position'), isAccepted, position);
        assert.equal(drawn(config).bar_position === position, isAccepted, position);
      }
    });
  }

  test('single_column fills up or down only', () => {
    const isRefused = (orientation: string) =>
      optionsWithoutEffect({ density: 'single_column', bar_orientation: orientation }).includes('bar_orientation');
    assert.deepEqual(['up', 'down', 'ltr', 'rtl'].map(isRefused), [false, false, true, true]);
  });

  test('back to the default density, the editor brings the position back', () => {
    const parked = parkInertOptions({ density: 'single_line', bar_position: 'below' } as unknown as LovelaceConfig);
    assert.equal('bar_position' in parked, false);
    const { density, ...rest } = parked as unknown as Rec;
    assert.equal(density, 'single_line');
    assert.equal(parkInertOptions(rest as unknown as LovelaceConfig).bar_position, 'below');
  });
});

describe('bar_size follows the position drawn', () => {
  test('single_line: the size written, whatever position is refused', () => {
    for (const position of ['default', 'below', 'top', 'bottom', 'background', 'icon'])
      assert.equal(drawn({ density: 'single_line', bar_position: position, bar_size: 'large' }).bar_size, 'large');
    assert.equal(drawn({ density: 'single_line', bar_position: 'top', bar_size: 'xlarge' }).bar_size, 'large');
  });

  test('compact: as thin as the top bar it draws', () => {
    assert.equal(drawn({ density: 'compact', bar_size: 'large' }).bar_size, 'xsmall');
    assert.equal(drawn({ density: 'compact', bar_position: 'top', bar_size: 'large' }).bar_size, 'xsmall');
  });

  test('a variant without density keeps its size, whatever a shared anchor brings', () => {
    for (const variant of ['feature', 'badge', 'badgeTemplate'] as const) {
      const sizeOf = (extra: Rec) =>
        (YamlSchemaFactory[variant].validate({ entity: 'sensor.a', ...extra }).config as Rec | null)?.bar_size;
      assert.equal(sizeOf({ density: 'compact' }), sizeOf({}), variant);
    }
  });
});

describe('single_line with an overlay bar', () => {
  const OVERLAY: Rec = { density: 'single_line', bar_position: 'overlay' };

  test('one line of texts over the bar, without the bar among them', () => {
    assert.equal(drawn(OVERLAY).bar_position, 'overlay');
    assert.equal(drawn(OVERLAY).layout, 'horizontal');
    assert.ok(hasOverlayRow(OVERLAY));
    assert.equal(contentShape(OVERLAY), 'line');
    assert.equal(contentShape({ density: 'single_line' }), 'row');
  });

  test('bar_single_line alone still does it, neither alone does not', () => {
    assert.ok(hasOverlayRow({ bar_position: 'overlay', bar_single_line: true }));
    assert.ok(!hasOverlayRow({ bar_position: 'overlay' }));
    assert.ok(!hasOverlayRow({ density: 'single_line' }));
  });

  test('what only a bar beside the text can use is without effect, text_effect has one', () => {
    const config = {
      ...OVERLAY,
      bar_single_line: true,
      bar_max_width: '50px',
      bar_size: 'large',
      reverse_secondary_info_row: true,
      text_effect: 'halo',
    };
    assert.deepEqual(optionsWithoutEffect(config).sort(), [
      'bar_max_width',
      'bar_single_line',
      'bar_size',
      'reverse_secondary_info_row',
    ]);
  });
});

test('without a density, every option is judged on the config as written', () => {
  for (const { density, ...config } of CONFIGS) {
    assert.ok(density === undefined || typeof density === 'string');
    const plain = OPTIONS_WITHOUT_EFFECT.map(({ hasEffect }) => hasEffect(config));
    const spelled = OPTIONS_WITHOUT_EFFECT.map(({ hasEffect }) => hasEffect({ ...config, density: 'default' }));
    assert.deepEqual(spelled, plain);
  }
});
