/*
 * The editor's bug icon: one click, and the clipboard holds what an issue
 * needs - the environment, then the card's YAML with its problems marked.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';

import '../../../src/index.js';
import '../../../src/editor/entry.js';

const EDITOR_TAG = 'entity-progress-card-editor';
const CARD_TYPE = 'custom:entity-progress-card';

type EditorEl = HTMLElement & { setConfig?: (c: unknown) => void; hass?: unknown };

const mountEditor = async (tag: string, config: Record<string, unknown>) => {
  const el = document.createElement(tag) as EditorEl;
  el.hass = makeHass();
  el.setConfig?.({ entity: TEST_ENTITY, ...config });
  document.body.appendChild(el);
  await flushFrames();
  return el;
};

const bugIconOf = (el: EditorEl) => el.shadowRoot?.querySelector<HTMLElement>('.editor-header .del-btn') ?? null;

describe('the editor header copies an issue report', () => {
  test('the card: environment, then the YAML with a deprecated option marked', async () => {
    const el = await mountEditor(EDITOR_TAG, {
      type: CARD_TYPE,
      disable_unit: true,
    });
    const icon = bugIconOf(el);
    assert.ok(icon, 'no bug icon in the header');
    const toast = new Promise<unknown>((resolve) => {
      el.addEventListener('hass-notification', (event) => resolve((event as CustomEvent).detail.message), {
        once: true,
      });
    });
    icon.click();
    assert.ok(await toast, 'no toast after copying');

    const copied = await navigator.clipboard.readText();
    assert.match(copied, /^```text\n=== Entity Progress Card — diagnostic ===\n/u);
    assert.match(copied, /\n```yaml\n(?:.+\n)*type: custom:entity-progress-card\n/);
    assert.match(copied, /\ndisable_unit: true {2}# deprecated\n/);
  });

  test("the range the preview draws from closes the YAML, only inside the editor's dialog", async () => {
    const copy = async (el: EditorEl) => {
      const toast = new Promise<unknown>((resolve) => {
        el.addEventListener('hass-notification', resolve, { once: true });
      });
      bugIconOf(el)?.click();
      await toast;
      return navigator.clipboard.readText();
    };
    const alone = await mountEditor(EDITOR_TAG, { type: CARD_TYPE });
    assert.doesNotMatch(await copy(alone), /drawn from/);

    const dialog = document.createElement('hui-dialog-edit-card');
    const root = dialog.attachShadow({ mode: 'open' });
    document.body.appendChild(dialog);
    const preview = document.createElement('entity-progress-card') as HTMLElement & {
      setConfig?: (c: unknown) => void;
      hass?: unknown;
    };
    preview.setConfig?.({ type: CARD_TYPE, entity: TEST_ENTITY });
    root.appendChild(preview);
    preview.hass = makeHass();
    const editor = document.createElement(EDITOR_TAG) as EditorEl;
    editor.hass = makeHass();
    editor.setConfig?.({ type: CARD_TYPE, entity: TEST_ENTITY });
    root.appendChild(editor);
    await flushFrames();
    assert.match(await copy(editor), /\n# drawn from: min 0 · max 100 · value 42 · 42%\n```\n$/);
  });

  test('says so when nothing was copied', async () => {
    const el = await mountEditor(EDITOR_TAG, { type: CARD_TYPE });
    const { clipboard } = navigator;
    const { execCommand } = document;
    const refuse = () => Promise.reject(new Error('refused'));
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: refuse }, configurable: true });
    try {
      const fallbacks = [
        () => false,
        () => {
          throw new Error('no execCommand');
        },
      ];
      for (const fallback of fallbacks) {
        document.execCommand = fallback;
        const toast = new Promise<string>((resolve) => {
          el.addEventListener('hass-notification', (event) => resolve((event as CustomEvent).detail.message), {
            once: true,
          });
        });
        bugIconOf(el)?.click();
        assert.equal(await toast, 'Could not copy to clipboard');
      }
    } finally {
      Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });
      document.execCommand = execCommand;
    }
  });

  test('a Multi offers it, one of its rows does not', async () => {
    const multi = await mountEditor('entity-progress-multi-card-editor', {
      type: 'custom:entity-progress-multi-card',
      entities: [TEST_ENTITY],
    });
    assert.ok(bugIconOf(multi));
    assert.equal(bugIconOf(await mountEditor('entity-progress-multi-card-row-editor', {})), null);
  });
});
