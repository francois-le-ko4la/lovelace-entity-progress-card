// The runtime scenarios, shared by the happy-dom run (bench-runtime.mjs) and
// the Chromium one (bench-browser.mjs): one bundle per process or page, since
// two bundles define the same custom elements and a registry takes a name once.
//
// Only public behaviour is driven (setConfig, hass, the DOM), so any 1.6.x
// bundle, prod or dev, runs the same scenarios. The one internal hook - ticking
// a timer by hand - is used when the bundle has it, and reported n/a otherwise.
import { makeHass } from '../../test/ha-stubs.js';

// Bumped when a scenario changes: figures of two versions only compare inside
// one harness version. Adding a scenario keeps it.
const HARNESS_VERSION = 1;
const CARDS = 20;
const REGISTRY = 3000;
const WARMUP = 20;
const DASHBOARD_COPIES = 10;
const MOUNT_ITERATIONS = 30;
const MOUNT_WARMUP = 5;
const LEAK_WARMUP = 5;
const LEAK_CYCLES = 20;
const EDITOR_ITERATIONS = 40;
const EDITOR_WARMUP = 5;
const GROUPS = ['update', 'tick', 'dashboard', 'mount', 'mount-ha', 'memory', 'subscriptions', 'editor'];

const percentile = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// env: { iterations, groups, flushFrames, timeWithFrame?, gc?, heapUsed? } -
// what differs between happy-dom and a browser.
async function runScenarios(env) {
  const ITERATIONS = env.iterations;
  const groups = new Set(env.groups ?? GROUPS);
  const { flushFrames } = env;
  const timeWithFrame =
    env.timeWithFrame ??
    (async (act) => {
      const started = performance.now();
      await act();
      await flushFrames();
      return performance.now() - started;
    });
  const NOW = new Date().toISOString();

  // A prod bundle registers the bare names, a dev one adds -dev.
  const tagOf = (name) => [name, `${name}-dev`].find((tag) => customElements.get(tag)) ?? null;
  const TAGS = {
    card: tagOf('entity-progress-card'),
    template: tagOf('entity-progress-card-template'),
    badge: tagOf('entity-progress-badge'),
  };

  const stateOf = (entityId, value, attributes = {}) => ({
    entity_id: entityId,
    state: value,
    attributes: { unit_of_measurement: 'W', friendly_name: entityId, ...attributes },
    last_changed: NOW,
    last_updated: NOW,
  });

  const states = {};
  const entities = {};
  const devices = {};
  const addEntity = (entityId, deviceId, value, attributes) => {
    states[entityId] = stateOf(entityId, value, attributes);
    entities[entityId] = { entity_id: entityId, device_id: deviceId };
    devices[deviceId] = { id: deviceId, name: deviceId };
  };
  for (let i = 0; i < REGISTRY; i++) addEntity(`sensor.filler_${i}`, `filler_${Math.floor(i / 10)}`, String(i));
  const own = Array.from({ length: CARDS }, (_, c) => `sensor.power_${c}`);
  own.forEach((entityId, c) => {
    addEntity(entityId, `washer_${c}`, '100');
    // What washing_machine and battery_adaptive look for on the same device.
    addEntity(`${entityId}_status`, `washer_${c}`, 'run', { unit_of_measurement: undefined });
  });
  // What the local tick moves with no state change: a running timer, a relative time.
  const timers = Array.from({ length: CARDS }, (_, c) => `timer.run_${c}`);
  for (const entityId of timers) {
    const finishesAt = new Date(Date.now() + 3600000).toISOString();
    states[entityId] = {
      entity_id: entityId,
      state: 'active',
      attributes: { duration: '1:00:00', remaining: '1:00:00', finishes_at: finishesAt, friendly_name: entityId },
    };
  }
  const recent = Array.from({ length: CARDS }, (_, c) => `sensor.recent_${c}`);
  for (const entityId of recent) addEntity(entityId, 'recent', '42');
  let hass = makeHass({ states, entities, devices });

  const mountOne = (tag, entity, options) => {
    const card = document.createElement(tag);
    card.setConfig({ type: `custom:${tag}`, entity, ...options });
    document.body.appendChild(card);
    card.hass = hass;
    return card;
  };
  // What Home Assistant does: hass is set before the card is inserted.
  const mountOneLikeHa = (tag, entity, options) => {
    const card = document.createElement(tag);
    card.setConfig({ type: `custom:${tag}`, entity, ...options });
    card.hass = hass;
    document.body.appendChild(card);
    return card;
  };
  const mount = (tag, ids, options) => ids.map((entity) => mountOne(tag, entity, options));

  const push = (cards) => {
    for (const card of cards) card.hass = hass;
  };

  // What Home Assistant does on a state change: only `states` is replaced.
  const advance = (changed, iteration) => {
    const next = { ...hass.states };
    for (const entityId of changed) next[entityId] = stateOf(entityId, String(100 + (iteration % 800)));
    hass = { ...hass, states: next };
  };

  // Times `act` only, each run followed by the frame it queued (or, with
  // withFrame, the frame included). The median, not the mean: a garbage
  // collection pause lands on one run and would weigh on the whole figure.
  const measure = async (act, prepare = () => {}, { withFrame = false, runs = ITERATIONS, warmup = WARMUP } = {}) => {
    for (let i = 0; i < warmup; i++) {
      prepare(i);
      await act();
    }
    await flushFrames();
    const times = [];
    for (let i = 0; i < runs; i++) {
      prepare(i);
      if (withFrame) {
        times.push(await timeWithFrame(act));
      } else {
        const started = performance.now();
        await act();
        times.push(performance.now() - started);
      }
      await flushFrames();
    }
    times.sort((x, y) => x - y);
    return { median: percentile(times, 0.5), p90: percentile(times, 0.9) };
  };

  const CHANGES = {
    'unrelated entity changed': (i) => [`sensor.filler_${i % REGISTRY}`],
    'own entity changed': () => own,
  };

  // Per card, synchronous part of `set hass`: µs per card.
  const PER_CARD = {
    'card · plain': ['card', { max_value: 1000 }],
    'card · washing_machine': ['card', { max_value: 1000, icon_animation: 'washing_machine' }],
    'card · battery_adaptive': [
      'card',
      { max_value: 1000, theme: 'battery_adaptive', icon_animation: 'battery_charging' },
    ],
    'template · plain text': ['template', { name: 'Power', icon: 'mdi:flash', percent: '50' }],
    'badge · plain': ['badge', { max_value: 1000 }],
  };

  const TICKS = {
    'card · timer': [timers, {}],
    'card · timer in %': [timers, { unit: '%' }],
    'card · last_changed': [recent, { state_content: ['last_changed'] }],
  };

  // A view as a user builds one: every type, a few options each.
  const DASHBOARD = [
    ['card', { max_value: 1000 }],
    [
      'card',
      { max_value: 1000, watermark: { low: 20, high: 80 }, bar_effect: ['gradient'], theme: 'optimal_when_high' },
    ],
    ['card', { max_value: 1000, icon_animation: 'washing_machine' }],
    ['template', { name: 'Power', icon: 'mdi:flash', percent: '50' }],
    ['badge', { max_value: 1000 }],
  ];
  const mountView = (mountCard = mountOne) => {
    const cards = [];
    for (let copy = 0; copy < DASHBOARD_COPIES; copy++) {
      DASHBOARD.forEach(([type, options], index) => {
        if (TAGS[type]) cards.push(mountCard(TAGS[type], own[(copy * DASHBOARD.length + index) % CARDS], options));
      });
    }
    return cards;
  };
  const viewSize = DASHBOARD.filter(([type]) => TAGS[type]).length * DASHBOARD_COPIES;

  // Options that take a template but hold plain text, one card of each type.
  const PLAIN_TEXT = [
    ['card', { badge_icon: 'mdi:fire', name_info: 'plain', icon_animation: 'washing_machine' }],
    ['template', { name: 'Power', icon: 'mdi:flash', percent: '50', secondary: '{{ states("sensor.power_0") }}' }],
    ['badge', { icon_animation: 'washing_machine' }],
  ];

  // Enough options for most sections to show fields.
  const EDITOR_CONFIG = {
    max_value: 1000,
    watermark: { low: 20, high: 80 },
    alert_when: { below: 25, animation: 'blink' },
    bar_effect: ['gradient'],
    theme: 'optimal_when_high',
    icon_animation: 'washing_machine',
  };

  const results = {};
  const unsupported = {};
  const record = async (name, run) => {
    try {
      results[name] = await run();
    } catch (error) {
      unsupported[name] = String(error?.message ?? error).slice(0, 120);
    }
  };

  if (groups.has('update')) {
    for (const [name, [type, options]] of Object.entries(PER_CARD)) {
      const tag = TAGS[type];
      if (!tag) {
        unsupported[name] = `no ${type} element`;
        continue;
      }
      document.body.replaceChildren();
      const cards = mount(tag, own, options);
      await flushFrames();
      for (const [change, changedAt] of Object.entries(CHANGES)) {
        await record(`${name} · ${change}`, async () => {
          const { median, p90 } = await measure(
            () => push(cards),
            (i) => advance(changedAt(i), i),
          );
          return { value: (median / CARDS) * 1000, p90: (p90 / CARDS) * 1000, unit: 'µs/card' };
        });
      }
    }
  }

  if (groups.has('tick')) {
    for (const [name, [ids, options]] of Object.entries(TICKS)) {
      document.body.replaceChildren();
      const cards = mount(TAGS.card, ids, { max_value: 1000, ...options });
      await flushFrames();
      if (typeof cards[0]._onAutoRefreshTick !== 'function') {
        unsupported[`${name} · tick`] = 'no tick hook in this release';
        continue;
      }
      // Ticked by hand below, not on their own clock as well.
      for (const card of cards) {
        if (typeof card._stopAutoRefresh === 'function') card._stopAutoRefresh();
        else card._resourceManager?.remove?.('autoRefresh');
      }
      await record(`${name} · tick`, async () => {
        const { median, p90 } = await measure(() => {
          for (const card of cards) card._onAutoRefreshTick();
        });
        return { value: (median / CARDS) * 1000, p90: (p90 / CARDS) * 1000, unit: 'µs/card' };
      });
    }
  }

  // The whole view on one hass update, its frame included: ms per update.
  if (groups.has('dashboard')) {
    document.body.replaceChildren();
    const cards = mountView();
    await flushFrames();
    await record(`dashboard · ${cards.length} elements, own entities changed`, async () => {
      const { median, p90 } = await measure(
        () => push(cards),
        (i) => advance(own, i),
        { withFrame: true },
      );
      return { value: median, p90, unit: 'ms/update' };
    });
  }

  // Opening a view: every element created, configured, fed and painted.
  if (groups.has('mount')) {
    await record(`mount · ${viewSize} elements, first render`, async () => {
      const { median, p90 } = await measure(
        () => {
          mountView();
        },
        () => document.body.replaceChildren(),
        { withFrame: true, runs: MOUNT_ITERATIONS, warmup: MOUNT_WARMUP },
      );
      return { value: median, p90, unit: 'ms/view' };
    });
    document.body.replaceChildren();
  }

  // The same view, in the order Home Assistant follows: hass before insertion.
  if (groups.has('mount-ha')) {
    await record(`mount · ${viewSize} elements, Home Assistant order`, async () => {
      const { median, p90 } = await measure(
        () => {
          mountView(mountOneLikeHa);
        },
        () => document.body.replaceChildren(),
        { withFrame: true, runs: MOUNT_ITERATIONS, warmup: MOUNT_WARMUP },
      );
      return { value: median, p90, unit: 'ms/view' };
    });
    document.body.replaceChildren();
  }

  // Heap an element holds, and what mounting then removing a view leaves.
  if (groups.has('memory')) {
    if (!env.gc || !env.heapUsed) {
      unsupported['memory'] = 'no garbage collector access in this environment';
    } else {
      const settle = async () => {
        await flushFrames();
        await pause(0);
        env.gc();
        env.gc();
        return env.heapUsed();
      };
      const cycle = async () => {
        mountView();
        await flushFrames();
        document.body.replaceChildren();
        await flushFrames();
      };
      document.body.replaceChildren();
      await record(`memory · heap per element`, async () => {
        const before = await settle();
        mountView();
        const after = await settle();
        document.body.replaceChildren();
        return { value: (after - before) / viewSize / 1024, unit: 'KB/element' };
      });
      await record(`memory · retained per mount/unmount of ${viewSize} elements`, async () => {
        for (let i = 0; i < LEAK_WARMUP; i++) await cycle();
        const before = await settle();
        for (let i = 0; i < LEAK_CYCLES; i++) await cycle();
        const after = await settle();
        return { value: (after - before) / LEAK_CYCLES / 1024, unit: 'KB/cycle' };
      });
    }
  }

  // Subscriptions sent to Home Assistant for options holding plain text.
  if (groups.has('subscriptions')) {
    document.body.replaceChildren();
    const sent = [];
    const connection = new EventTarget();
    connection.connected = true;
    connection.subscribeMessage = (_callback, message) => {
      if (message?.type === 'render_template') sent.push(message.template);
      return Promise.resolve(() => {});
    };
    hass = { ...hass, connection };
    for (const [type, options] of PLAIN_TEXT) if (TAGS[type]) mountOne(TAGS[type], own[0], options);
    for (let i = 0; i < 3; i++) {
      await flushFrames();
      await pause(400);
    }
    results['render_template subscriptions · 3 elements, 1 real template'] = { value: sent.length, unit: 'count' };
  }

  // The card's visual editor, its file loaded beside the bundle. No Home
  // Assistant components here: a section opens on the events HA fires.
  if (groups.has('editor')) {
    const editorTag = ['entity-progress-card-editor', 'entity-progress-card-editor-dev'].find((tag) =>
      customElements.get(tag),
    );
    if (!editorTag) {
      unsupported['editor'] = 'no editor element: editor file not loaded';
    } else {
      document.body.replaceChildren();
      const config = { type: `custom:${TAGS.card}`, entity: own[0], ...EDITOR_CONFIG };
      const editor = document.createElement(editorTag);
      editor.hass = hass;
      editor.setConfig(config);
      document.body.appendChild(editor);
      const panels = () => [...(editor.shadowRoot?.querySelectorAll('ha-expansion-panel') ?? [])];
      for (let i = 0; i < 40 && panels().length === 0; i++) {
        await flushFrames();
        await pause(50);
      }
      // Both events: 1.6.4 caught a panel up on expanded-changed.
      const open = (panel) => {
        panel.expanded = true;
        for (const type of ['expanded-will-change', 'expanded-changed'])
          panel.dispatchEvent(new CustomEvent(type, { detail: { expanded: true } }));
      };
      const sections = panels();
      const options = { withFrame: true, runs: EDITOR_ITERATIONS, warmup: EDITOR_WARMUP };
      await record(`editor · open a section`, async () => {
        if (!sections.length) throw new Error('no section in this editor');
        let panel = null;
        const { median, p90 } = await measure(
          () => open(panel),
          (i) => {
            panel = sections[i % sections.length];
            panel.expanded = false;
          },
          options,
        );
        return { value: median, p90, unit: 'ms/section' };
      });
      sections.forEach(open);
      await flushFrames();
      await record(`editor · elements in the DOM, every section open`, async () => ({
        value: editor.shadowRoot.querySelectorAll('*').length,
        unit: 'count',
      }));
      await record(`editor · config edit, every section open`, async () => {
        let next = config;
        const { median, p90 } = await measure(
          () => editor.setConfig(next),
          (i) => {
            next = { ...config, max_value: 1000 + (i % 2) };
          },
          options,
        );
        return { value: median, p90, unit: 'ms/edit' };
      });
      document.body.replaceChildren();
    }
  }

  return {
    harness: HARNESS_VERSION,
    cards: CARDS,
    registry: REGISTRY,
    iterations: ITERATIONS,
    tags: TAGS,
    results,
    unsupported,
  };
}

export { runScenarios, GROUPS, HARNESS_VERSION };
