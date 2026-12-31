import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  BAR_EFFECT_INCOMPATIBILITIES,
  OPTIONS_WITHOUT_EFFECT,
  droppedBarEffects,
  resolveBarEffects,
} from '../../../src/card/config/schema.js';

type Config = Record<string, unknown>;

const RISING: Config = { bar_position: 'background', bar_orientation: 'up' };
const THEMED = (mode: string): Config => ({ theme: 'critical_when_low', bar_color_mode: mode });
const STACK = { entities: [{ entity: 'sensor.reserved' }] };

const expectEffects = (config: Config, requested: string[], expected: string[]) =>
  assert.deepEqual(resolveBarEffects(config, requested), expected, `${JSON.stringify(config)} ${requested.join(',')}`);

describe('resolveBarEffects - where an effect applies', () => {
  test('wave and boil need a fill rising upward', () => {
    const notRising: Config[] = [
      ...['default', 'below', 'top', 'bottom', 'overlay', 'compact_below', 'icon'].map((position) => ({
        bar_position: position,
      })),
      ...['ltr', 'rtl', 'down'].map((orientation) => ({ bar_position: 'background', bar_orientation: orientation })),
      { layout: 'vertical', bar_position: 'overlay', bar_orientation: 'down' },
      { bar_orientation: 'up' },
      { ...RISING, center_zero: true },
      { ...RISING, bar_segments: 5 },
      { ...RISING, bar_stack: STACK },
    ];
    for (const config of notRising) for (const effect of ['wave', 'boil']) expectEffects(config, [effect], []);
    expectEffects({ layout: 'vertical', bar_position: 'overlay', bar_orientation: 'up' }, ['wave'], ['wave']);
  });

  test('bar_segments only counts where it has an effect itself', () => {
    expectEffects({ ...RISING, ...THEMED('rainbow_full'), bar_segments: 5 }, ['boil'], ['boil']);
    expectEffects({ bar_segments: 5, bar_stack: STACK }, ['radius'], ['radius']);
  });

  test('glass and gradient need the auto colour mode and no stack', () => {
    for (const mode of ['rainbow', 'rainbow_full', 'segment'])
      for (const effect of ['glass', 'gradient', 'gradient_reverse']) expectEffects(THEMED(mode), [effect], []);
    expectEffects({ bar_color_mode: 'rainbow' }, ['glass'], ['glass']);
    expectEffects({ bar_stack: STACK }, ['glass', 'gradient', 'gradient_reverse'], []);
  });

  test('shimmer needs a straight bar, radius no segments', () => {
    const ring = { bar_position: 'icon' };
    for (const effect of ['shimmer', 'shimmer_reverse']) expectEffects(ring, [effect], []);
    expectEffects(ring, ['radius', 'glass'], ['radius', 'glass']);
    expectEffects({ ...ring, bar_segments: 5 }, ['radius'], []);
    expectEffects({ bar_segments: 5 }, ['radius', 'shimmer'], ['shimmer']);
    // Drawn from two segments up: one is a plain bar.
    expectEffects({ bar_segments: 1 }, ['radius'], ['radius']);
    expectEffects({ bar_segments: 2 }, ['radius'], []);
  });
});

describe('resolveBarEffects - of two incompatible effects, the first requested wins', () => {
  const PAIRS = [
    ['glass', 'gradient'],
    ['glass', 'gradient_reverse'],
    ['gradient', 'gradient_reverse'],
    ['shimmer', 'shimmer_reverse'],
    ['wave', 'gradient'],
    ['wave', 'gradient_reverse'],
    ['wave', 'shimmer'],
    ['wave', 'shimmer_reverse'],
    ['wave', 'boil'],
    ['boil', 'gradient'],
    ['boil', 'gradient_reverse'],
    ['boil', 'shimmer'],
    ['boil', 'shimmer_reverse'],
    ['glass', 'wave'],
    ['glass', 'boil'],
  ];

  test('every pair, in both orders', () => {
    for (const [first, second] of PAIRS) {
      expectEffects(RISING, [first, second], [first]);
      expectEffects(RISING, [second, first], [second]);
    }
  });

  test('an inapplicable effect is dropped first and blocks nothing', () => {
    expectEffects({}, ['wave', 'shimmer'], ['shimmer']);
    expectEffects({ bar_position: 'background', bar_orientation: 'down' }, ['glass', 'wave'], ['glass']);
    expectEffects(THEMED('rainbow'), ['gradient', 'shimmer'], ['shimmer']);
  });

  test('chains keep every compatible effect, in the requested order', () => {
    expectEffects(RISING, ['glass', 'wave', 'shimmer'], ['glass', 'shimmer']);
    expectEffects(RISING, ['gradient', 'glass', 'gradient_reverse', 'radius'], ['gradient', 'radius']);
    expectEffects(RISING, ['boil', 'wave', 'gradient', 'radius'], ['boil', 'radius']);
  });
});

describe('droppedBarEffects - judged on the config the card negotiates', () => {
  test('a ring with its bar hidden draws a straight bar: radius and shimmer stay', () => {
    const config = { bar_position: 'icon', hide: ['progress_bar'], bar_effect: ['radius', 'shimmer'] };
    assert.deepEqual(droppedBarEffects(config), []);
  });

  test('a ring drops what it has no straight fill for', () => {
    assert.deepEqual(droppedBarEffects({ bar_position: 'icon', bar_effect: ['radius', 'shimmer'] }), ['shimmer']);
  });

  test('a Jinja bar_effect is never reported', () => {
    assert.deepEqual(droppedBarEffects({ bar_effect: "{{ ['wave'] }}" }), []);
  });
});

describe('OPTIONS_WITHOUT_EFFECT - options the card resets', () => {
  const isInert = (key: string, config: Config) => {
    const option = OPTIONS_WITHOUT_EFFECT.find((candidate) => candidate.key === key);
    assert.ok(option, key);
    return !option.hasEffect(config);
  };

  const INERT: [string, Config][] = [
    ...['default', 'below', 'top', 'bottom', 'compact_below', 'icon'].map((position): [string, Config] => [
      'text_effect',
      { bar_position: position, text_effect: 'plate' },
    ]),
    ['bar_single_line', { bar_single_line: true }],
    ['bar_max_width', { bar_position: 'below', bar_max_width: '60px' }],
    ['bar_max_width', { bar_size: 'xlarge', bar_max_width: '60px' }],
    ['bar_orientation', { bar_orientation: 'up' }],
    ['bar_orientation', { bar_orientation: 'clockwise' }],
    ['bar_ring', { bar_ring: { softness: 4 } }],
    ['bar_segments', { ...THEMED('rainbow_full'), bar_segments: 5 }],
    ['bar_color_mode', { bar_color_mode: 'rainbow' }],
    ['interpolate', { interpolate: true }],
    ['interpolate', { ...THEMED('segment'), interpolate: true }],
    ['reverse_secondary_info_row', { bar_position: 'below', reverse_secondary_info_row: true }],
    ['bar_position', { layout: 'vertical', bar_position: 'compact_below' }],
    ['bar_position', { bar_position: 'icon', hide: ['progress_bar'] }],
    ['bar_size', { bar_position: 'top', bar_size: 'small' }],
  ];

  test('each one where it has no effect', () => {
    for (const [key, config] of INERT) assert.ok(isInert(key, config), `${key} ${JSON.stringify(config)}`);
  });

  test('and keeps it where it has one', () => {
    assert.ok(!isInert('text_effect', { bar_position: 'overlay', text_effect: 'plate' }));
    assert.ok(!isInert('bar_orientation', { ...RISING }));
    assert.ok(!isInert('bar_segments', { bar_segments: 5 }));
  });
});

describe('BAR_EFFECT_INCOMPATIBILITIES - effects painting the same layer', () => {
  const SHEENS = ['glass', 'gradient', 'gradient_reverse'];
  const SWEEPS = ['shimmer', 'shimmer_reverse'];
  const WATERS = ['wave', 'boil'];
  const others = (labels: string[], own: string) => labels.filter((label) => label !== own);
  const cases: [string[], string[]][] = [
    [SHEENS, [...SHEENS, ...WATERS]],
    [SWEEPS, [...SWEEPS, ...WATERS]],
    [WATERS, [...SHEENS, ...SWEEPS, ...WATERS]],
  ];
  for (const [labels, excluded] of cases) {
    for (const label of labels) {
      test(label, () =>
        assert.deepEqual([...BAR_EFFECT_INCOMPATIBILITIES[label]].sort(), others(excluded, label).sort()),
      );
    }
  }
});
