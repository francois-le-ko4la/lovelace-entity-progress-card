import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { auditDashboard, notesByPath } from '../../../src/card/diagnostics/card-audit.js';
import {
  CardConfigHelper,
  MultiCardConfigHelper,
  TemplateConfigHelper,
} from '../../../src/card/config/config-helpers.js';

const CARD = 'custom:entity-progress-card';
const MULTI_CARD = 'custom:entity-progress-multi-card';
const TEXT_SHADOW = 'no effect: text_effect';
const NO_EFFECT = 'no effect';

// A dashboard as Home Assistant hands it over: views, stacks, sections, tiles.
const DASHBOARD = {
  views: [
    {
      title: 'Home',
      cards: [
        { type: CARD, entity: 'sensor.clean' },
        // No layout written: horizontal by default, where compact_below works.
        { type: CARD, entity: 'sensor.compact', bar_position: 'compact_below' },
        {
          type: 'vertical-stack',
          cards: [{ type: CARD, entity: 'sensor.stacked', disable_unit: true, text_effect: 'shadow' }],
        },
      ],
    },
    {
      path: 'garage',
      sections: [
        {
          cards: [
            {
              type: 'tile',
              entity: 'sensor.tile',
              features: [{ type: 'custom:entity-progress-feature', entity: 'sensor.tile', bar_single_line: true }],
            },
            {
              type: MULTI_CARD,
              value_position: 'right',
              entities: ['sensor.first', { entity: 'sensor.second', text_effect: 'shadow' }],
            },
          ],
        },
      ],
    },
    {
      title: '',
      cards: [{ type: CARD, entity: 'sensor.untitled', text_effect: 'shadow' }],
    },
  ],
};

describe('auditDashboard - what a card carries without needing it, wherever it sits', () => {
  const findings = auditDashboard(DASHBOARD, 'Energy');
  const at = (where: string) => findings.find((finding) => finding.where === where)?.notes;

  test('a clean card is not listed, compact_below without a layout included', () => {
    for (const entity of ['sensor.clean', 'sensor.compact']) {
      assert.equal(
        findings.some((finding) => finding.where.includes(entity)),
        false,
        entity,
      );
    }
  });

  test('an option turned off with false is nothing to clean', () => {
    const off = {
      bar_ring: false,
      bar_max_width: false,
      bar_stack: false,
      content_order: false,
      alert_when: false,
      watermark: false,
      bar_segments: false,
      decimal: false,
      state_content: false,
    };
    const cards = [
      { type: CARD, entity: 'sensor.a', ...off },
      {
        type: MULTI_CARD,
        alert_when: { above: 5 },
        hide: ['icon'],
        entities: ['sensor.a', { entity: 'sensor.b', ...off }],
      },
    ];
    assert.deepEqual(auditDashboard({ views: [{ title: 'Off', cards }] }, 'Energy'), []);
  });

  test('a view with an empty title goes by its position', () => {
    assert.deepEqual(at('Energy › view 3 › entity-progress-card (sensor.untitled)'), [TEXT_SHADOW]);
  });

  test('a card inside a stack: its deprecated options and those without effect', () => {
    assert.deepEqual(at('Energy › Home › entity-progress-card (sensor.stacked)'), [
      'deprecated: disable_unit',
      TEXT_SHADOW,
    ]);
  });

  test('a tile feature in a section, found under its view path', () => {
    assert.deepEqual(at('Energy › garage › entity-progress-feature (sensor.tile)'), ['no effect: bar_single_line']);
  });

  test('a Multi: its deprecated options, each row judged whole, and its rows new look', () => {
    const notes = at('Energy › garage › entity-progress-multi-card (sensor.first +1)') ?? [];
    assert.equal(notes[0], 'deprecated: value_position');
    assert.equal(notes[1], `row 2, ${TEXT_SHADOW}`);
    assert.match(notes[2] ?? '', /hide: \[icon, name, secondary_info\]/);
  });
});

describe('notesByPath - each note at the key it is about, for the issue report YAML', () => {
  test('a card: its own keys', () => {
    const notes = notesByPath({ type: CARD, entity: 'sensor.x', disable_unit: true, text_effect: 'shadow' });
    assert.deepEqual(Object.fromEntries(notes), { disable_unit: ['deprecated'], text_effect: [NO_EFFECT] });
  });

  test('a Multi: a row sets it, or the shared level holds it for the rows it reaches', () => {
    const notes = notesByPath({
      type: MULTI_CARD,
      interpolate: true,
      entities: [
        { entity: 'sensor.a', show_value: false },
        'sensor.b',
        { entity: 'sensor.c', theme: 'optimal_when_high' },
      ],
    });
    assert.deepEqual(Object.fromEntries(notes), {
      'entities.0.show_value': ['deprecated'],
      interpolate: ['no effect on row 1, 2'],
    });
  });

  test("a Multi: a row's own bar_position is not the one drawn", () => {
    const entities = ['sensor.a', { entity: 'sensor.b', bar_position: 'overlay' }];
    const notes = notesByPath({ type: MULTI_CARD, hide: [], text_effect: 'shadow', entities });
    assert.deepEqual(notes.get('text_effect'), [NO_EFFECT]);
  });

  test('bar_size where the position sets the thickness: the one the editor parks too', () => {
    const notes = notesByPath({ type: CARD, entity: 'sensor.x', bar_position: 'overlay', bar_size: 'xlarge' });
    assert.deepEqual(Object.fromEntries(notes), { bar_size: [NO_EFFECT] });
  });

  test('a ring with its bar hidden has no effect, unless the hide is a template', () => {
    const ring = { type: CARD, entity: 'sensor.x', bar_position: 'icon' };
    const hidden = notesByPath({ ...ring, hide: ['progress_bar'] });
    assert.deepEqual(Object.fromEntries(hidden), { bar_position: [NO_EFFECT] });
    assert.equal(notesByPath({ ...ring, hide: "{{ ['progress_bar'] }}" }).size, 0, 'a template is unknowable');
    assert.equal(notesByPath({ ...ring, hide: ['name'] }).size, 0, 'another target leaves the ring');
  });

  test('a ring keeps bar_segments and bar_effect, and still has no bar_stack', () => {
    const ring = { type: CARD, entity: 'sensor.x', bar_position: 'icon' };
    const kept = notesByPath({ ...ring, bar_segments: 5, bar_effect: ['glass'] });
    assert.equal(kept.size, 0, `unexpected notes: ${[...kept.keys()].join(', ')}`);
    const stacked = notesByPath({ ...ring, bar_stack: { mode: 'net', entities: [{ entity: 'sensor.y' }] } });
    assert.deepEqual(Object.fromEntries(stacked), { bar_stack: [NO_EFFECT] });
  });

  test('bar_effect: the values the card drops, not a Jinja list it cannot know', () => {
    const card = { type: CARD, entity: 'sensor.x', bar_position: 'background', bar_orientation: 'up' };
    const notes = notesByPath({ ...card, bar_effect: ['wave', 'glass', 'radius', 'gradient'] });
    assert.deepEqual(Object.fromEntries(notes), { bar_effect: ['dropped: glass, gradient'] });
    assert.equal(notesByPath({ ...card, bar_effect: "{{ ['wave', 'glass'] }}" }).size, 0);
  });

  test('a Multi: the bar_effect values each row drops, set on it or inherited', () => {
    const notes = notesByPath({
      type: MULTI_CARD,
      hide: ['icon'],
      bar_effect: ['wave', 'radius'],
      entities: ['sensor.a', { entity: 'sensor.b', bar_effect: ['boil'] }, 'sensor.c'],
    });
    assert.deepEqual(Object.fromEntries(notes), {
      bar_effect: ['dropped: wave on row 1, 3'],
      'entities.1.bar_effect': ['dropped: boil'],
    });
  });

  test('a Multi on its default look: the note sits on the card itself', () => {
    const notes = notesByPath({ type: MULTI_CARD, entities: ['sensor.a'] });
    assert.match(notes.get('')?.[0] ?? '', /since 1\.6\.3/);
  });
});

// The audit reads each type's helper off its registered element: Node has no
// customElements, so the registry is stubbed with the two types under test.
const UNKNOWN = 'unknown option';
const TEMPLATE = 'custom:entity-progress-card-template';
const REGISTRY: Record<string, { configHelper: unknown }> = {
  'entity-progress-card': { configHelper: CardConfigHelper },
  'entity-progress-card-template': { configHelper: TemplateConfigHelper },
  'entity-progress-multi-card': { configHelper: MultiCardConfigHelper },
};
const host = globalThis as { customElements?: unknown };

const stubRegistry = (): void => {
  before(() => {
    host.customElements = { get: (tag: string) => REGISTRY[tag] };
  });
  after(() => {
    delete host.customElements;
  });
};

describe('notesByPath - keys outside the card type schema', () => {
  stubRegistry();

  test('a Template: card-only options are unknown, its own deprecated one is not', () => {
    const notes = notesByPath({
      type: TEMPLATE,
      percent: '{{ 50 }}',
      max_value: 'sensor.max',
      disable_unit: true,
      text_shadow: true,
      grid_options: { columns: 6 },
      card_mod: { style: '' },
    });
    assert.deepEqual(Object.fromEntries(notes), {
      max_value: [UNKNOWN],
      disable_unit: [UNKNOWN],
      text_shadow: ['deprecated'],
    });
  });

  test('a Multi: a typo at the shared level and in a row, each at its own key', () => {
    const notes = notesByPath({
      type: MULTI_CARD,
      bar_colour: 'red',
      entities: ['sensor.a', { entity: 'sensor.b', colr: 'red', show_value: false }],
    });
    assert.deepEqual(notes.get('bar_colour'), [UNKNOWN]);
    assert.deepEqual(notes.get('entities.1.colr'), [UNKNOWN]);
    assert.deepEqual(notes.get('entities.1.show_value'), ['deprecated']);
  });

  test('a key no schema level reads, at any depth; an old shape the card converts is not one', () => {
    const notes = notesByPath({
      type: CARD,
      entity: 'sensor.x',
      watermark: { hight: 80, low: 10, high_color: 'red' },
      bar_stack: { entities: [{ entity: 'sensor.y', colr: 'red' }] },
    });
    assert.deepEqual(notes.get('watermark.hight'), [UNKNOWN]);
    assert.deepEqual(notes.get('bar_stack.entities.0.colr'), [UNKNOWN]);
    assert.equal(notes.has('watermark.high_color'), false);
  });

  test('a value the schema refuses is noted at its key, on the card and in a Multi row', () => {
    // A value outside an enum only warns: the card falls back to the default.
    const template = notesByPath({ type: TEMPLATE, percent: '{{ 50 }}', bar_size: 'huge' });
    assert.match(template.get('bar_size')?.[0] ?? '', /^warning · /);
    const multi = notesByPath({ type: MULTI_CARD, entities: [{ entity: 'sensor.a', decimal: -1 }] });
    assert.match(multi.get('entities.0.decimal')?.[0] ?? '', /^invalid · /);
  });
});

describe('notesByPath - keys of a zone and of a mark', () => {
  stubRegistry();

  test('a typo in a zone of custom_theme or in a mark of its own, and none on what they take', () => {
    const written = notesByPath({
      type: CARD,
      entity: 'sensor.x',
      custom_theme: [
        { min: 0, max: 20, colour: 'red' },
        { min: 20, max: 100, color: 'green', icon_color: 'green', bar_color: 'green', icon: 'mdi:check' },
      ],
      watermark: {
        low: {
          value: { jinja: '{{ 10 }}' },
          as: 'percent',
          type: 'line',
          opacity: 0.5,
          color: 'red',
          line_size: '2px',
        },
        high: { value: 90, colour: 'red' },
      },
    });
    assert.deepEqual(Object.fromEntries(written), {
      'custom_theme.0.colour': [UNKNOWN],
      'watermark.high.colour': [UNKNOWN],
    });
    // The value's own shape may sit beside the override's fields.
    const beside = notesByPath({
      type: CARD,
      entity: 'sensor.x',
      watermark: {
        low: { entity: 'sensor.low', attribute: 'min', color: 'red' },
        high: { jinja: '{{ 90 }}', type: 'line' },
      },
    });
    assert.deepEqual(Object.fromEntries(beside), {});
  });
});

// The rendered list is the element's own handler keys: the stub returns the
// Card's, as _getJinjaHandlers does.
describe('notesByPath - a template in an option the card type never renders', () => {
  const NOT_RENDERED = 'jinja not rendered here';
  const CARD_KEYS = ['hide', 'badge_icon', 'badge_color', 'min_value', 'status_label.jinja', 'watermark.low'];
  class StubCard {
    static configHelper = CardConfigHelper;
    #handlers = Object.fromEntries(CARD_KEYS.map((key) => [key, () => key]));

    _getJinjaHandlers() {
      return this.#handlers;
    }
  }
  const host = globalThis as { customElements?: unknown };
  // Its own tag: keys are cached per type, and earlier suites stub the Card's.
  const STUB_TAG = 'jinja-stub-card';

  before(() => {
    host.customElements = { get: (tag: string) => (tag === STUB_TAG ? StubCard : undefined) };
  });
  after(() => {
    delete host.customElements;
  });

  test('icon and color are noted; rendered keys, their { jinja } maps and host keys are not', () => {
    const notes = notesByPath({
      type: `custom:${STUB_TAG}`,
      entity: 'sensor.t',
      icon: '{% if 1 %}mdi:arrow-up{% endif %}',
      color: '{{ "red" }}',
      badge_icon: '{{ "mdi:fire" }}',
      min_value: { jinja: '{{ 10 }}' },
      status_label: '{{ "on" }}',
      watermark: { low: { value: { jinja: '{{ 20 }}' } } },
      card_mod: { style: '{{ "ha-card { color: red }" }}' },
      name: 'plain text',
    });
    const flagged = [...notes].filter(([, list]) => list.includes(NOT_RENDERED)).map(([path]) => path);
    assert.deepEqual(flagged, ['icon', 'color']);
  });
});

describe('a Multi row is judged in the shape the Multi gives it', () => {
  const notesOn = (config: Record<string, unknown>) => {
    const cards = [{ type: MULTI_CARD, hide: [], ...config }];
    return auditDashboard({ views: [{ title: 'Home', cards }] }, 'Test').flatMap(({ notes }) => notes);
  };

  test('columns: boil rises, their bars never run sideways', () => {
    const columns = { layout: 'vertical', entities: ['sensor.a'] };
    assert.deepEqual(notesOn({ ...columns, bar_effect: ['boil'] }), []);
    assert.deepEqual(notesOn({ ...columns, bar_orientation: 'rtl' }), ['row 1, no effect: bar_orientation']);
  });

  test('rows: no boil, and bar_max_width only beside the text', () => {
    assert.deepEqual(notesOn({ entities: ['sensor.a'], bar_effect: ['boil'] }), ['row 1, bar_effect dropped: boil']);
    assert.deepEqual(notesOn({ entities: ['sensor.a'], bar_max_width: '50px' }), []);
    assert.deepEqual(notesOn({ entities: ['sensor.a'], bar_max_width: '50px', bar_position: 'overlay' }), [
      'row 1, no effect: bar_max_width',
    ]);
  });
});
