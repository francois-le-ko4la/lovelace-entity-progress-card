/*
 * What the YAML alone settles is settled in the schema, beside the options:
 * the views add what is live. The defaults here are the documented ones,
 * spelled out, and the views' sources are held to asking, not deciding.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { SETTLED_KEYS, YamlSchemaFactory, alertLook, settledOf } from '../../../src/card/config/schema.js';
import { CardConfigHelper, TemplateConfigHelper } from '../../../src/card/config/config-helpers.js';
import { rowConfigsOf } from '../../../src/card/config/multi-rows.js';
import type { LovelaceConfig } from '../../../src/utils/types.js';

type Rec = Record<string, unknown>;

const settle = (config: Rec) => {
  const helper = new CardConfigHelper();
  helper.config = { type: 'custom:entity-progress-card', entity: 'sensor.a', ...config } as unknown as LovelaceConfig;
  return helper.config;
};

const LINE = { type: 'line', opacity: 0.8, line_size: '1px', color: null };

describe('marks: its own value, else its family, else the default', () => {
  test('a bare watermark shows both sides, at 20 and 80', () => {
    const side = { ...LINE, type: 'blended', shown: true, isPercent: false };
    assert.deepEqual(settle({ watermark: {} }).marks.watermark, {
      low: { ...side, value: 20 },
      high: { ...side, value: 80 },
      opacity: 0.8,
      line_size: '1px',
    });
  });

  test('a watermark mark over its family', () => {
    const { low, high } =
      settle({
        watermark: {
          color: 'red',
          type: 'line',
          as: 'percent',
          low: false,
          high: { value: 60, type: 'round', as: 'auto' },
        },
      }).marks.watermark ?? {};
    assert.deepEqual([low?.shown, low?.color, low?.type, low?.isPercent], [false, 'red', 'line', true]);
    assert.deepEqual([high?.value, high?.color, high?.type, high?.isPercent], [60, 'red', 'round', false]);
  });

  test('peak marks: hidden until set, the band on its own shape', () => {
    const marker = settle({ peak_marker: { type: 'striped', color: 'blue', min: { color: false }, range: true } }).marks
      .peakMarker;
    assert.deepEqual(marker?.min, { ...LINE, type: 'striped', shown: true });
    assert.equal(marker?.max.shown, false);
    assert.deepEqual(marker?.range, { ...LINE, type: 'area', color: 'blue', shown: true });
  });

  test('nothing asked, nothing settled', () => {
    assert.deepEqual(settle({}).marks, { watermark: null, peakMarker: null });
  });
});

describe('alert_when: the animation follows the highlight in use', () => {
  const cases: [string, unknown, unknown, { highlight: string; animation: string }][] = [
    ['no look', { above: 5 }, null, { highlight: 'border', animation: 'blink' }],
    ['a background', { above: 5, highlight: 'background' }, null, { highlight: 'background', animation: 'static' }],
    [
      'a pushed background',
      { jinja: 'x' },
      { highlight: 'background' },
      { highlight: 'background', animation: 'static' },
    ],
    ['a pushed true', { jinja: 'x', animation: 'ping' }, true, { highlight: 'border', animation: 'ping' }],
    ['an empty push', { animation: 'ping' }, { animation: '' }, { highlight: 'border', animation: 'ping' }],
  ];
  test('an empty color in the YAML is used as written, an empty push is not', () => {
    assert.equal(alertLook({ color: '' }, true).color, '');
    assert.equal(alertLook({ color: 'red' }, { color: '' }).color, 'red');
  });

  for (const [name, config, pushed, expected] of cases) {
    test(name, () => {
      const { highlight, animation } = alertLook(config, pushed);
      assert.deepEqual({ highlight, animation }, expected);
    });
  }
});

describe('trend_indicator and status_label', () => {
  test('true has a dead zone of 1 point, the object form none of its own', () => {
    assert.deepEqual(settle({ trend_indicator: true }).trend, { windowMs: null, basis: 'average', thresholdPoints: 1 });
    assert.deepEqual(settle({ trend_indicator: { window: '2h' } }).trend, {
      windowMs: 7_200_000,
      basis: 'average',
      thresholdPoints: 0,
    });
  });

  test('the one-line label is its template', () => {
    const bare = { hasJinja: true, isLeft: false, isSmall: false, followsIcon: false };
    assert.deepEqual(settle({ status_label: '{{ 1 }}' }).statusLabel, bare);
    assert.deepEqual(
      settle({ status_label: { jinja: '{{ 1 }}', position: 'left', size: 'small', color_source: 'icon' } }).statusLabel,
      { hasJinja: true, isLeft: true, isSmall: true, followsIcon: true },
    );
  });
});

describe('beside the options, never in their place', () => {
  const written = { watermark: { color: 'red', low: 20 }, status_label: 'x', trend_indicator: true, center_zero: true };

  test('an inherited value does not read as written', () => {
    const config = settle(written) as unknown as Rec;
    const parsed = YamlSchemaFactory.card.parse({ entity: 'sensor.a', ...written }) as { config: Rec };
    for (const key of Object.keys(written)) assert.deepEqual(config[key], parsed.config[key], key);
  });

  test('no settled key is an option, nor reaches a Multi row', () => {
    for (const variant of ['card', 'template', 'multiCard'] as const)
      assert.deepEqual(
        YamlSchemaFactory[variant].fields().filter((key) => SETTLED_KEYS.includes(key)),
        [],
      );
    const rows = rowConfigsOf({ ...settledOf(null), entities: ['sensor.a'] } as unknown as LovelaceConfig);
    assert.deepEqual(
      Object.keys(rows[0] ?? {}).filter((key) => SETTLED_KEYS.includes(key)),
      [],
    );
  });

  test('every variant has them, before any config too', () => {
    const helper = new TemplateConfigHelper();
    assert.deepEqual({ ...helper.config }, settledOf(null));
  });
});

test('the views ask the schema: none works these rules out again', () => {
  const RULES =
    /\b(SCHEMA_DEFAULTS|MARK_FACTORIZATION|statusLabelObj|markValue|markShown\(|peakMarkShown|defaultThreshold)/;
  const dirs = ['view', 'dom', 'core', 'history', 'color', 'elements'];
  const files = dirs.flatMap((dir) =>
    (fs.readdirSync(`src/card/${dir}`, { recursive: true }) as string[])
      .filter((name) => name.endsWith('.ts'))
      .map((name) => `src/card/${dir}/${name}`),
  );
  assert.ok(files.length > 50);
  assert.deepEqual(
    files.filter((file) => RULES.test(fs.readFileSync(file, 'utf8'))),
    [],
    'ask config.marks, config.trend, config.statusLabel or alertLook (schema/settled.ts)',
  );
});
