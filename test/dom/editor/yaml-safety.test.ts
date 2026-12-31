/*
 * What the editor must never do to a user's YAML: lose a Multi row, rewrite
 * bar_effect without a click, or keep an attribute the new entity lacks.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';
import { assertUndefined } from '../../helpers.js';

import { BAR_EFFECT_APPLIES, droppedBarEffects } from '../../../src/card/config/schema.js';
import { ISOLATED_KEYS } from '../../../src/editor/data/config-flow.js';
import { EditorFactory } from '../../../src/editor/factory.js';
import '../../../src/index.js';
import '../../../src/editor/entry.js';

type Rec = Record<string, unknown>;
type ListEl = HTMLElement & { value: Rec[] };
type EditorEl = HTMLElement & { setConfig: (c: unknown) => void; hass?: unknown };

const CARD = { tag: 'entity-progress-card-editor', type: 'custom:entity-progress-card' };
const FEATURE = { tag: 'entity-progress-feature-editor', type: 'custom:entity-progress-feature' };
const MULTIS = [
  { tag: 'entity-progress-multi-card-editor', type: 'custom:entity-progress-multi-card' },
  { tag: 'entity-progress-multi-feature-editor', type: 'custom:entity-progress-multi-feature' },
];
const ROW_EDITORS = 'entity-progress-multi-card-row-editor, entity-progress-multi-feature-row-editor';

const LAMP = 'light.lamp';
const LAMP_OFF = 'light.lamp_off';
const OTHER = 'sensor.other';
const BRIGHTNESS = 'brightness';
const stateOf = (entityId: string, attributes: Rec) => ({
  entity_id: entityId,
  state: '10',
  attributes,
  last_changed: '2026-01-01T00:00:00Z',
  last_updated: '2026-01-01T00:00:00Z',
});
const hassWithLamps = () =>
  makeHass({
    states: {
      [TEST_ENTITY]: stateOf(TEST_ENTITY, { unit_of_measurement: '%' }),
      [OTHER]: stateOf(OTHER, {}),
      [LAMP]: stateOf(LAMP, { [BRIGHTNESS]: 100 }),
      [LAMP_OFF]: stateOf(LAMP_OFF, { [BRIGHTNESS]: null }),
    },
  });

const valueChanged = (value: unknown) =>
  new CustomEvent('value-changed', { detail: { value }, bubbles: true, composed: true });

// Mounted as Home Assistant does it: every write comes back through setConfig.
const open = async ({ tag, type }: { tag: string; type: string }, config: Rec) => {
  const el = document.createElement(tag) as EditorEl;
  const sent: Rec[] = [];
  el.addEventListener('config-changed', (e) => {
    const next = (e as CustomEvent<{ config: Rec }>).detail.config;
    sent.push(next);
    el.setConfig(next);
  });
  el.hass = hassWithLamps();
  el.setConfig({ type, ...config });
  document.body.appendChild(el);
  await flushFrames();
  const root = el.shadowRoot as ShadowRoot;
  for (const panel of root.querySelectorAll('ha-expansion-panel')) {
    (panel as HTMLElement & { expanded: boolean }).expanded = true;
    panel.dispatchEvent(new CustomEvent('expanded-will-change', { detail: { expanded: true } }));
  }
  await flushFrames();

  const field = <T extends HTMLElement>(name: string): T => {
    const found = root.querySelector<T>(`[id="${name}"]`);
    assert.ok(found, `no field named ${name}`);
    return found;
  };
  const settle = async (): Promise<Rec> => {
    await flushFrames();
    await flushFrames();
    return sent.at(-1) ?? {};
  };
  const write = (name: string, value: unknown) => {
    field(name).dispatchEvent(valueChanged(value));
    return settle();
  };
  return { el, root, sent, field, settle, write };
};
type Opened = Awaited<ReturnType<typeof open>>;

// The controls of a list, by row: the entity picker comes first.
const listOf = ({ field }: Opened, name: string) => {
  const list = field<ListEl>(name);
  const shadow = list.shadowRoot as ShadowRoot;
  const rows = () => [...shadow.querySelectorAll('.row-card')];
  return {
    shown: () => list.value,
    add: () => shadow.querySelector<HTMLElement>('.add-row > *')?.click(),
    pick: (row: number, value: unknown) =>
      rows()[row]?.querySelector('ha-selector')?.dispatchEvent(valueChanged(value)),
    button: (row: number, title: 'Edit' | 'last') => {
      const buttons = [...(rows()[row]?.children ?? [])].filter((node) => !node.classList.contains('row-main'));
      (buttons.at(title === 'Edit' ? 0 : -1) as HTMLElement | undefined)?.click();
    },
  };
};

const NAMED = { name: 'x' };
const asObject = (row: unknown) => (typeof row === 'string' ? { entity: row } : row);
const LISTS: unknown[][] = [
  [TEST_ENTITY, OTHER],
  [TEST_ENTITY, { entity: OTHER, name: 'Other' }],
  [{ entity: TEST_ENTITY }, { entity: OTHER }],
  [NAMED, TEST_ENTITY, { entity: OTHER }],
];

for (const multi of MULTIS) {
  describe(`${multi.tag}: no row is lost, whatever its form`, () => {
    for (const entities of LISTS) {
      const label = JSON.stringify(entities);

      test(`${label}: all shown, in order`, async () => {
        const list = listOf(await open(multi, { entities }), 'entities');
        assert.deepEqual(list.shown(), entities.map(asObject));
      });

      test(`${label}: adding a row keeps the others, an empty one is not written`, async () => {
        const editor = await open(multi, { entities });
        const list = listOf(editor, 'entities');
        list.add();
        list.pick(0, LAMP);
        const changed = (await editor.settle()).entities as Rec[];
        assert.equal(changed.length, entities.length);
        assert.deepEqual(changed.slice(1), entities.slice(1).map(asObject));
        assert.equal(changed[0]?.entity, LAMP);

        list.add();
        list.pick(entities.length, LAMP_OFF);
        const added = (await editor.settle()).entities as Rec[];
        assert.deepEqual(added, [...changed, { entity: LAMP_OFF }]);
      });

      test(`${label}: deleting a row leaves the others`, async () => {
        const editor = await open(multi, { entities });
        listOf(editor, 'entities').button(entities.length - 1, 'last');
        assert.deepEqual((await editor.settle()).entities, entities.slice(0, -1).map(asObject));
      });

      test(`${label}: the pencil opens the row it sits on`, async () => {
        for (const [index, row] of entities.entries()) {
          const editor = await open(multi, { entities });
          listOf(editor, 'entities').button(index, 'Edit');
          await flushFrames();
          const sub = editor.root.querySelector(ROW_EDITORS) as (HTMLElement & { _rawConfig: Rec }) | null;
          assert.ok(sub, 'no row editor opened');
          const { entity, name } = sub._rawConfig;
          assert.deepEqual({ entity, name }, { entity: undefined, name: undefined, ...(asObject(row) as Rec) });
        }
      });
    }

    test('a row whose entity is cleared keeps the rest of what it holds', async () => {
      const editor = await open(multi, { entities: [{ entity: OTHER, name: 'Other' }, TEST_ENTITY] });
      listOf(editor, 'entities').pick(0, '');
      assert.deepEqual((await editor.settle()).entities, [{ name: 'Other' }, { entity: TEST_ENTITY }]);
    });
  });
}

describe('an invalid bar_stack row takes no other row with it', () => {
  const STACK = 'bar_stack.entities';
  const VALID = { entity: OTHER, color: 'red' };
  const stackOf = (sent: Rec) => (sent.bar_stack as Rec).entities;

  for (const invalid of [{ entity: 'Not an id' }, LAMP, { entity: LAMP, subtract: 'maybe' }]) {
    const label = JSON.stringify(invalid);

    test(`${label}: all shown, and kept when another one is added or changed`, async () => {
      const editor = await open(CARD, { entity: TEST_ENTITY, bar_stack: { mode: 'net', entities: [VALID, invalid] } });
      const list = listOf(editor, STACK);
      assert.deepEqual(list.shown(), [VALID, asObject(invalid)]);

      list.add();
      list.pick(2, LAMP_OFF);
      const added = await editor.settle();
      assert.deepEqual(stackOf(added), [VALID, asObject(invalid), { entity: LAMP_OFF }]);
      assert.equal((added.bar_stack as Rec).mode, 'net');

      list.pick(0, TEST_ENTITY);
      const changed = { entity: TEST_ENTITY, color: 'red' };
      assert.deepEqual(stackOf(await editor.settle()), [changed, asObject(invalid), { entity: LAMP_OFF }]);
    });
  }

  test('the rows of the old additions option are listed, and kept', async () => {
    const editor = await open(CARD, { entity: TEST_ENTITY, additions: [{ entity: OTHER }] });
    const list = listOf(editor, STACK);
    list.add();
    list.pick(1, LAMP);
    const entities = stackOf(await editor.settle()) as Rec[];
    assert.deepEqual(
      entities.map(({ entity }) => entity),
      [OTHER, LAMP],
    );
  });

  test('a row without an entity goes with the next edit: it would hold the whole stack back', async () => {
    const editor = await open(CARD, { entity: TEST_ENTITY, bar_stack: { entities: [VALID, { color: 'blue' }] } });
    const list = listOf(editor, STACK);
    assert.equal(list.shown().length, 2);
    list.pick(0, LAMP);
    assert.deepEqual(stackOf(await editor.settle()), [{ entity: LAMP, color: 'red' }]);
  });
});

describe('the zones of a custom_theme', () => {
  const ZONES = [
    { min: 0, max: 30, color: 'red' },
    { min: 30, max: 60, icon: 'mdi:star', bar_color: 'blue' },
    { min: 60, max: 100, color: 'green' },
  ];
  const zonesOf = async () => {
    const editor = await open(CARD, { entity: TEST_ENTITY, custom_theme: ZONES });
    return { editor, list: listOf(editor, 'custom_theme') };
  };
  const [first, second, third] = ZONES;

  test('all shown, and each edit leaves the others as they are', async () => {
    const { editor, list } = await zonesOf();
    assert.deepEqual(list.shown(), ZONES);
    // The first control of a zone is its min.
    list.pick(1, 40);
    assert.deepEqual((await editor.settle()).custom_theme, [first, { ...second, min: 40 }, third]);
  });

  test('a zone added stays while it is being filled, an empty one is not written', async () => {
    const { editor, list } = await zonesOf();
    list.add();
    assert.deepEqual(editor.sent, []);
    list.pick(3, 100);
    assert.deepEqual((await editor.settle()).custom_theme, [...ZONES, { min: 100 }]);
    assert.equal(list.shown().length, 4);
  });

  test('deleting one takes only that one', async () => {
    const { editor } = await zonesOf();
    const buttons = editor.field('custom_theme').shadowRoot?.querySelectorAll<HTMLElement>('.row-header > :last-child');
    buttons?.[1]?.click();
    assert.deepEqual((await editor.settle()).custom_theme, [first, third]);
  });
});

describe('an entity written as its bare id, as before 1.6', () => {
  const OLD = { entity: TEST_ENTITY, max_value: OTHER };

  test('it is shown as an entity, and comes back after another mode', async () => {
    const editor = await open(CARD, OLD);
    assert.equal((editor.field('max_value_mode') as HTMLElement & Rec).value, 'entity');
    assert.equal((editor.field('max_value.entity') as HTMLElement & Rec).value, OTHER);
    await editor.write('max_value_mode', 'standard');
    assert.deepEqual((await editor.write('max_value_mode', 'entity')).max_value, { entity: OTHER });
  });

  test('nothing is rewritten until its field is edited', async () => {
    assert.equal((await (await open(CARD, OLD)).write('name_info', 'x')).max_value, OTHER);
  });
});

const EFFECTS = Object.keys(BAR_EFFECT_APPLIES);
const EFFECT_LISTS = [...EFFECTS.map((one) => [one]), ...EFFECTS.flatMap((a) => EFFECTS.map((b) => [a, b]))].filter(
  ([a, b]) => a !== b,
);
const CONTEXTS: Rec[] = [
  {},
  { layout: 'vertical', bar_orientation: 'up' },
  { density: 'single_column' },
  { bar_segments: 5 },
  { theme: 'optimal_when_low', bar_color_mode: 'segment' },
  { bar_position: 'icon' },
];
const drawn = (config: Rec) => {
  const dropped = droppedBarEffects(config);
  return ((config.bar_effect as string[] | undefined) ?? []).filter((effect) => !dropped.includes(effect));
};
// The chips by effect: hidden, offered or selected. Their order is the table's.
const chipStates = ({ field }: Opened): Record<string, string> =>
  Object.fromEntries(
    [...(field('bar_effect_chips').shadowRoot as ShadowRoot).querySelectorAll<HTMLElement>('.chip')].map((chip, i) => {
      if (chip.style.display === 'none') return [EFFECTS[i], 'hidden'];
      return [EFFECTS[i], chip.classList.contains('selected') ? 'selected' : 'offered'];
    }),
  );
const clickChip = ({ field }: Opened, effect: string) => {
  const chips = (field('bar_effect_chips').shadowRoot as ShadowRoot).querySelectorAll<HTMLElement>('.chip');
  chips[EFFECTS.indexOf(effect)]?.click();
};

describe('the effect chips show what the card draws and write on a click only', () => {
  for (const context of CONTEXTS) {
    test(`every pair of effects with ${JSON.stringify(context)}`, async () => {
      for (const effects of [undefined, ...EFFECT_LISTS]) {
        const config = { entity: TEST_ENTITY, ...context, ...(effects && { bar_effect: effects }) };
        const editor = await open(CARD, config);
        assert.deepEqual(editor.sent, [], `opening ${JSON.stringify(config)} wrote a config`);
        const kept = drawn(config);
        const expected = Object.fromEntries(
          EFFECTS.map((effect) => {
            if (kept.includes(effect)) return [effect, 'selected'];
            const isDrawnToo = drawn({ ...config, bar_effect: [...kept, effect] }).includes(effect);
            return [effect, isDrawnToo ? 'offered' : 'hidden'];
          }),
        );
        assert.deepEqual(chipStates(editor), expected, JSON.stringify(config));
        editor.el.remove();
      }
    });
  }

  test('a click adds or removes its own effect, and what conflicts with it', async () => {
    const editor = await open(CARD, { entity: TEST_ENTITY, bar_effect: ['boil', 'radius'] });
    clickChip(editor, 'radius');
    assert.deepEqual((await editor.settle()).bar_effect, ['boil']);
    clickChip(editor, 'radius');
    assert.deepEqual((await editor.settle()).bar_effect, ['boil', 'radius']);
    clickChip(editor, 'shimmer');
    assert.deepEqual((await editor.settle()).bar_effect, ['radius', 'shimmer']);
  });

  test('dropping an effect does not turn on the one it was blocking', async () => {
    const upright = { layout: 'vertical', bar_orientation: 'up' };
    const editor = await open(CARD, { entity: TEST_ENTITY, ...upright, bar_effect: ['shimmer', 'boil', 'radius'] });
    clickChip(editor, 'shimmer');
    assert.deepEqual((await editor.settle()).bar_effect, ['radius']);
  });

  test('the clean-up button removes what has no effect', async () => {
    const editor = await open(CARD, { entity: TEST_ENTITY, bar_effect: ['boil', 'shimmer'] });
    assert.deepEqual((await editor.write('_migrate_config', true)).bar_effect, ['shimmer']);
  });

  test('radius follows bar_segments as it is typed', async () => {
    const editor = await open(CARD, { entity: TEST_ENTITY });
    assert.equal(chipStates(editor).radius, 'offered');
    await editor.write('bar_segments', 5);
    assert.equal(chipStates(editor).radius, 'hidden');
    await editor.write('bar_segments', null);
    assert.equal(chipStates(editor).radius, 'offered');
  });
});

const pair = { entity: LAMP, attribute: BRIGHTNESS };
const inList = (name: string) => (editor: Opened, entity: string) => {
  listOf(editor, name).pick(0, entity);
  return editor.settle();
};
const inField = (name: string) => (editor: Opened, entity: string) => editor.write(name, entity);
type Place = {
  label: string;
  config: Rec;
  pick: (editor: Opened, entity: string) => Promise<Rec>;
  read: (sent: Rec) => unknown;
  host?: typeof CARD;
};
const at = (sent: Rec, ...path: string[]) => path.reduce<unknown>((node, key) => (node as Rec)[key], sent);
const PLACES: Place[] = [
  { label: 'the main entity', config: pair, pick: inField('entity'), read: (sent) => sent },
  ...['min_value', 'max_value'].map((key) => ({
    label: key,
    config: { entity: TEST_ENTITY, [key]: pair },
    pick: inField(`${key}.entity`),
    read: (sent: Rec) => sent[key],
  })),
  ...['low', 'high'].map((side) => ({
    label: `watermark.${side}`,
    config: { entity: TEST_ENTITY, watermark: { [side]: pair } },
    pick: inField(`watermark.${side}_entity`),
    read: (sent: Rec) => at(sent, 'watermark', side, 'value'),
  })),
  ...['above', 'below'].map((side) => ({
    label: `alert_when.${side}`,
    config: { entity: TEST_ENTITY, alert_when: { [side]: pair } },
    pick: inField(`alert_when.${side}_entity`),
    read: (sent: Rec) => at(sent, 'alert_when', side),
  })),
  {
    label: 'bar_stack',
    config: { entity: TEST_ENTITY, bar_stack: { entities: [pair] } },
    pick: inList('bar_stack.entities'),
    read: (sent) => at(sent, 'bar_stack', 'entities', '0'),
  },
  ...MULTIS.map((host) => ({
    label: host.tag,
    host,
    config: { entities: [pair, OTHER] },
    pick: inList('entities'),
    read: (sent: Rec) => at(sent, 'entities', '0'),
  })),
];

describe('an attribute stays only where the new entity has it', () => {
  for (const { label, config, pick, read, host = CARD } of PLACES) {
    test(label, async () => {
      // LAMP_OFF has the attribute, null: a light turned off.
      for (const [entity, attribute] of [
        [LAMP_OFF, BRIGHTNESS],
        [OTHER, undefined],
        ['sensor.unknown', undefined],
      ]) {
        const picked = read(await pick(await open(host, config), entity as string)) as Rec;
        assert.deepEqual(
          { entity: picked.entity, attribute: picked.attribute },
          { entity, attribute },
          `${label} -> ${entity}`,
        );
      }
    });
  }

  test('clearing the entity leaves no attribute behind', async () => {
    const main = await (await open(CARD, pair)).write('entity', '');
    assert.equal('attribute' in main, false);
    const max = await (await open(CARD, { entity: TEST_ENTITY, max_value: pair })).write('max_value.entity', '');
    assert.equal('attribute' in (max.max_value as Rec), false);
  });

  test("a cleared Tile Feature entity is judged on its tile's", async () => {
    for (const [tile, isKept] of [
      [LAMP_OFF, true],
      [OTHER, false],
    ]) {
      const editor = await open(FEATURE, pair);
      (editor.el as EditorEl & { context: unknown }).context = { entity_id: tile };
      await flushFrames();
      assert.equal('attribute' in (await editor.write('entity', '')), isKept, String(tile));
    }
  });
});

describe('a setting survives the switch that hides it', () => {
  const COMPACT = 'compact';
  const DENSITY = 'density';
  const gridAfter = async (config: Rec, ...densities: string[]) => {
    const editor = await open(CARD, { entity: TEST_ENTITY, ...config });
    let sent: Rec = {};
    for (const density of densities) sent = await editor.write(DENSITY, density);
    return sent.grid_options;
  };
  const PINNED = { columns: 3, rows: 1 };
  const WIDER = { columns: 4, rows: 1 };

  test("leaving compact keeps the size the user chose, and drops the editor's own", async () => {
    assert.deepEqual(await gridAfter({ density: COMPACT, grid_options: WIDER }, 'default'), WIDER);
    assert.deepEqual(await gridAfter({ density: COMPACT, grid_options: WIDER }, 'single_line'), WIDER);
    assertUndefined(await gridAfter({ density: COMPACT, grid_options: PINNED }, 'default'));
    assert.deepEqual(await gridAfter({}, COMPACT), PINNED);
    assertUndefined(await gridAfter({}, COMPACT, 'default'));
    assert.deepEqual(await gridAfter({ grid_options: WIDER }, COMPACT, 'default'), WIDER);
  });

  test('center_zero comes back with its zero point', async () => {
    for (const written of [{ value: 1000, growth_percent: true }, { value: 230 }, true]) {
      const editor = await open(CARD, { entity: TEST_ENTITY, center_zero: written });
      assertUndefined((await editor.write('center_zero', false)).center_zero);
      assert.deepEqual((await editor.write('center_zero', true)).center_zero, written);
    }
  });

  test('the density written is the one shown, whatever the layout', async () => {
    for (const [config, other] of [
      [{ density: 'single_column' }, 'single_line'],
      [{ density: 'single_column', layout: 'horizontal' }, 'single_line'],
      [{ density: 'single_line' }, 'single_column'],
      [{ density: 'single_line', layout: 'vertical' }, 'single_column'],
      [{ density: COMPACT, layout: 'vertical' }, 'single_line'],
    ] as [Rec, string][]) {
      const chips = (await open(CARD, { entity: TEST_ENTITY, ...config })).field<HTMLElement & Rec>(DENSITY);
      assert.equal(chips.value, config.density, JSON.stringify(config));
      assert.equal((chips.modes as string[]).includes(other), false, JSON.stringify(config));
    }
  });
});

// The partial refresh of an ISOLATED_KEYS change skips every other field: none
// of them may show anything else afterwards.
describe('a key refreshed on its own changes no other field', () => {
  type Def = {
    name: string;
    target?: string;
    type?: unknown;
    showIf?: (c: Rec, n: Rec) => boolean;
    modes?: (c: Rec) => unknown;
    virtual?: boolean;
    resolveVirtual?: (c: Rec) => unknown;
  };
  const VALUES: Record<string, unknown> = {
    content_order: ['value', 'name', 'bar'],
    icon_animation: 'spin',
    bar_scale: 'log',
    text_effect: 'outline',
    decimal: 2,
    unit_spacing: 'no-space',
  };
  const TEXT_CONTEXTS: Rec[] = [
    { bar_position: 'overlay' },
    { density: 'single_line' },
    {
      content_order: [
        ['name_info', 'info', 'name'],
        ['value', 'bar'],
      ],
    },
    { content_order: [['name'], ['value', 'info', 'bar']] },
  ];
  // Reached by emptying the field: it stays under the user's cursor meanwhile.
  const WHEN_EMPTIED = ['min_width', 'height', 'badge_icon', 'badge_color'];
  const isAction = (key: string) => key.endsWith('_action');
  const fields = Object.values(EditorFactory.build({ template: false, badge: false })).flatMap((section) =>
    Object.values((section as { fields: Record<string, Def> }).fields),
  );
  const shownBy = (config: Rec) =>
    Object.fromEntries(
      fields.map((def) => {
        if (def.showIf && !def.showIf(config, config)) return [def.name, 'hidden'];
        const type = typeof def.type === 'function' ? (def.type as (c: Rec) => unknown)(config) : def.type;
        return [def.name, JSON.stringify([type, def.modes?.(config), def.virtual && def.resolveVirtual?.(config)])];
      }),
    );
  const offered = (config: Rec) => EFFECTS.filter((effect) => drawn({ ...config, bar_effect: [effect] }).length > 0);

  for (const key of ISOLATED_KEYS) {
    if (WHEN_EMPTIED.includes(key) || isAction(key)) continue;
    test(key, () => {
      for (const context of [...CONTEXTS, ...TEXT_CONTEXTS]) {
        const before: Rec = { entity: TEST_ENTITY, ...context };
        const after: Rec = { ...before, [key]: VALUES[key] ?? true };
        assert.deepEqual(offered(after), offered(before), 'effect chips');
        const [shownBefore, shownAfter] = [shownBy(before), shownBy(after)];
        for (const { name, target } of fields) {
          if ((target ?? name) !== key) assert.equal(shownAfter[name], shownBefore[name], name);
        }
      }
    });
  }
});
