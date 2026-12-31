// Drives a card's visual editor in the real Home Assistant page and checks the config it writes. Nothing is saved: every
// message that would change Home Assistant is refused before it leaves the page.
// node editor-check.mjs --job <file.json> --out <dir> [--view epb-showcase] [--scheme light|dark].
// Job: { "type": "entity-progress-card-dev", "config": {...}, "steps": [...] }. A step names a field by its editor id
// (the option's name, "parent.child" when nested, "nth" for a repeated one) and does one thing:
//   { "field": "name", "type": "text" }   types in the control, as a user does ("" empties it)
//   { "field": "reverse", "click": true } clicks the control
//   { "field": "theme", "value": "cpu" }  sends the control's own event: for pickers, does not prove the control itself
// then checks what is given: "expect": { "name": "text", "gone": null } (null = absent from the YAML),
// "shown": [fields], "hidden": [fields].
// Exit code: 0 = every check passed and the card wrote nothing to the console, 1 = not.
import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { chromium, signIn, viewUrl, watchConsole } from './ha-session.mjs';

const opts = {};
const args = process.argv.slice(2);
for (let i = 0; i < args.length; i += 2) opts[args[i].replace(/^--/, '')] = args[i + 1];
if (!opts.job || !opts.out) {
  console.error('usage: --job <file.json> --out <dir> [--view <path>] [--scheme light|dark]');
  process.exit(2);
}
const job = JSON.parse(fs.readFileSync(opts.job, 'utf8'));
const type = job.type ?? 'entity-progress-card-dev';
const scheme = opts.scheme ?? 'light';
const SETTLE_MS = 700;
fs.mkdirSync(opts.out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ colorScheme: scheme, viewport: { width: 1200, height: 1400 } });
await signIn(page);
const consoleLog = watchConsole(page);

// What only reads goes through; a write gets an error back.
// auth/current_user, brands/access_token and uix/connect are what any page load asks for.
const READS = /^(auth|auth\/current_user|brands\/access_token|uix\/connect|ping|supported_features|subscribe_\w+|unsubscribe_events|render_template|get_\w+|.*\/(get\w*|list\w*|info|subscribe\w*|resources|config|display_precision|sensor_numeric_device_classes|sensor_device_class_convertible_units|device_class_convertible_units))$/;
const refused = new Set();
await page.routeWebSocket(/\/api\/websocket$/, (ws) => {
  const server = ws.connectToServer();
  server.onMessage((message) => ws.send(message));
  ws.onMessage((message) => {
    const parsed = JSON.parse(message);
    const list = [parsed].flat();
    const kept = list.filter((item) => READS.test(item.type));
    for (const item of list.filter((entry) => !kept.includes(entry))) {
      refused.add(item.type === 'call_service' ? `call_service ${item.domain}.${item.service}` : item.type);
      ws.send(JSON.stringify({ id: item.id, type: 'result', success: false, error: { code: 'refused', message: 'editor-check never writes' } }));
    }
    if (kept.length > 0) server.send(JSON.stringify(Array.isArray(parsed) ? kept : kept[0]));
  });
});
// The REST API writes too.
await page.route(/\/api\//, (route) => {
  if (route.request().method() === 'GET') return route.continue();
  refused.add(`${route.request().method()} ${new URL(route.request().url()).pathname}`);
  return route.abort();
});

await page.goto(viewUrl(opts.view ?? 'epb-showcase'), { waitUntil: 'networkidle', timeout: 60000 });
await page.evaluate((tag) => customElements.whenDefined(tag), type);

const opened = await page.evaluate(async ([tag, config]) => {
  const ha = document.querySelector('home-assistant');
  const editor = await customElements.get(tag).getConfigElement();
  if (!editor) return false;
  const preview = document.createElement(tag);
  const box = document.createElement('div');
  box.id = 'editor-check';
  box.style.cssText = 'position:fixed;inset:0;z-index:5;overflow:auto;padding:16px;background:var(--primary-background-color);'
    + 'display:grid;grid-template-columns:600px 400px;gap:24px;align-items:start';
  box.append(editor, preview);
  const state = { config, error: null };
  window.__editorCheck = state;
  const apply = (next) => {
    state.config = next;
    editor.setConfig(next);
    try {
      preview.setConfig(next);
      state.error = null;
    } catch (error) {
      state.error = error.message;
    }
  };
  editor.addEventListener('config-changed', (event) => { event.stopPropagation(); apply(event.detail.config); });
  // Configured first, connected after, as Home Assistant does. Inside <home-assistant>: its own controls find their
  // contexts and dialogs there.
  apply(config);
  ha.shadowRoot.append(box);
  editor.hass = ha.hass;
  preview.hass = ha.hass;
  return true;
}, [type, job.config]);

let failures = 0;
const verdict = (ok, text) => {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${text}`);
};
const finish = async () => {
  if (refused.size > 0) console.log(`refused, not sent: ${[...refused].join(', ')}`);
  failures += consoleLog.report();
  console.log(failures === 0 ? 'EDITOR OK' : 'EDITOR NOT OK');
  await browser.close();
  process.exit(failures === 0 ? 0 : 1);
};
verdict(opened, `editor of ${type} opens`);
if (!opened) await finish();

const root = page.locator('#editor-check > :first-child');
// Every section opened as a user does: a closed one does not fill its fields.
const openPanels = async () => {
  for (const panel of await root.locator('ha-expansion-panel').all()) {
    if (!(await panel.evaluate((el) => el.expanded))) await panel.locator('#summary').first().click();
  }
  await page.waitForTimeout(SETTLE_MS);
};
await page.waitForTimeout(SETTLE_MS);
await openPanels();

const fieldOf = (id, nth = 0) => root.locator(`[id="${id}"]`).nth(nth);
const act = async (step) => {
  if (!step.field) return;
  const field = fieldOf(step.field, step.nth);
  await field.scrollIntoViewIfNeeded({ timeout: 5000 });
  if (step.type !== undefined) {
    const input = field.locator('input, textarea, [contenteditable="true"]').first();
    await input.fill(step.type, { timeout: 5000 });
    await input.blur();
  } else if (step.click) {
    // The visible control: a switch hides a native input of its own that cannot be clicked.
    const controls = ['ha-switch', 'ha-checkbox', 'button'].map((name) => field.locator(name).first());
    const found = await Promise.all(controls.map((control) => control.isVisible()));
    await (controls[found.indexOf(true)] ?? field).click({ timeout: 5000 });
  } else {
    await field.evaluate((el, value) => el.dispatchEvent(new CustomEvent('value-changed', { detail: { value }, bubbles: true, composed: true })), step.value);
  }
};

for (const [index, step] of (job.steps ?? []).entries()) {
  const how = step.type !== undefined ? `typed ${JSON.stringify(step.type)}` : step.click ? 'clicked' : `set to ${JSON.stringify(step.value)} (event)`;
  const label = `${index + 1}. ${step.field ? `${step.field} ${how}` : 'check'}`;
  try {
    await act(step);
  } catch (error) {
    verdict(false, `${label}: ${error.message.split('\n')[0]}`);
    continue;
  }
  await page.waitForTimeout(SETTLE_MS);
  const { config, error } = await page.evaluate(() => window.__editorCheck);
  verdict(!error, `${label}: preview ${error ? `refuses the config: ${error}` : 'accepts the config'}`);
  for (const [key, wanted] of Object.entries(step.expect ?? {})) {
    const got = config[key] ?? null;
    verdict(isDeepStrictEqual(got, wanted), `${label}: ${key} = ${JSON.stringify(got)}${isDeepStrictEqual(got, wanted) ? '' : `, expected ${JSON.stringify(wanted)}`}`);
  }
  for (const [ids, visible] of [[step.shown, true], [step.hidden, false]]) {
    for (const id of ids ?? []) verdict((await fieldOf(id).isVisible()) === visible, `${label}: ${id} ${visible ? 'shown' : 'hidden'}`);
  }
}

const file = path.join(opts.out, `editor-${path.basename(opts.job, '.json')}-${scheme}.png`);
await page.screenshot({ path: file });
console.log(file);
console.log(`config: ${JSON.stringify(await page.evaluate(() => window.__editorCheck.config))}`);
await finish();
