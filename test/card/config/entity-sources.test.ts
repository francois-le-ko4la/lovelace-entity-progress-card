/*
 * The card refreshes on the entities its options point at, and reports the ones
 * Home Assistant does not have. Both read one list (entitySourcesOf). An option
 * left out of it keeps showing its first value: alert_when once was. So the
 * schema itself is asked which options take an entity.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { YamlSchemaFactory, attributeOf, entityOf } from '../../../src/card/config/schema.js';
import { entitySourcesOf } from '../../../src/card/config/entity-sources.js';
import type { Config } from '../../../src/utils/types.js';

type Rec = Record<string, unknown>;

const PROBE = { entity: 'sensor.probe', attribute: 'level' };

const nest = (path: string[], value: unknown): Rec => {
  const [head = '', ...rest] = path;
  return { [head]: rest.length > 0 ? nest(rest, value) : value };
};
const at = (config: unknown, path: string[]): unknown =>
  path.reduce<unknown>((level, key) => (level as Rec | undefined)?.[key], config);

// Any key the schema has is spelled in its own files: the names to try inside
// an option, unknownKeys telling which are real.
const SCHEMA_DIR = 'src/card/config/schema';
const WORDS = new Set(
  fs
    .readdirSync(SCHEMA_DIR)
    .flatMap((file) => fs.readFileSync(`${SCHEMA_DIR}/${file}`, 'utf8').match(/[a-z_]+/g) ?? []),
);
const schema = YamlSchemaFactory.card;
const pathsOf = (field: string): string[][] => [
  [field],
  ...[...WORDS].map((word) => [field, word]).filter((path) => schema.unknownKeys(nest(path, 1)).length === 0),
];

const negotiate = (config: Rec): Config | null =>
  schema.validate({ entity: 'sensor.main', ...config }).config as unknown as Config | null;

const sourcesIn = (config: Config | null) =>
  config === null ? [] : entitySourcesOf(config).filter(({ value }) => entityOf(value) === PROBE.entity);

describe('entitySourcesOf - every option that can read another entity', () => {
  // The options that keep { entity, attribute } once negotiated.
  const takers = schema
    .fields()
    .flatMap(pathsOf)
    .filter((path) => {
      const kept = at(negotiate(nest(path, PROBE)), path) as Rec | undefined;
      return kept?.entity === PROBE.entity || (kept?.value as Rec | undefined)?.entity === PROBE.entity;
    });

  test('the schema names them', () => {
    const names = takers.map((path) => path.join('.'));
    for (const name of ['min_value', 'max_value', 'watermark.low', 'alert_when.below'])
      assert.ok(names.includes(name), `${name} not found among ${names.join(', ')}`);
  });

  test('and each one is in the list, with the path of its error', () => {
    for (const path of takers) {
      const name = path.join('.');
      const [source, ...others] = sourcesIn(negotiate(nest(path, PROBE)));
      assert.ok(source, `${name} takes an entity the card would neither watch nor check`);
      assert.equal(others.length, 0, name);
      assert.equal(attributeOf(source.value), PROBE.attribute, name);
      assert.ok(source.entityPath.startsWith(name) && source.entityPath.endsWith('.entity'), source.entityPath);
      assert.ok(source.attributePath.startsWith(name), source.attributePath);
    }
  });

  test('a mark wrapped with its own look, and each stacked entity', () => {
    const [mark] = sourcesIn(negotiate({ watermark: { high: { value: PROBE, color: 'red' } } }));
    assert.equal(mark?.entityPath, 'watermark.high.value.entity');
    const [stacked] = sourcesIn(negotiate({ bar_stack: { entities: [{ entity: 'sensor.b' }, PROBE] } }));
    assert.equal(stacked?.entityPath, 'bar_stack.entities.1.entity');
  });
});
