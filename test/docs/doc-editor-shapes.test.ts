/*
 * docs/editor.md names every field of the card's editor, drawer by drawer, and
 * the cookbook's "Pick a shape" shows every place, layout and density. Both
 * restate what lives in the code: a field or a value added there must reach
 * the page.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { EditorFactory } from '../../src/editor/factory.js';
import { schemaOptions } from '../../src/card/config/schema.js';
import { mapOf } from '../../src/utils/common-checks.js';

const PAGE = fs.readFileSync('docs/editor.md', 'utf8');
const COOKBOOK = fs.readFileSync('docs/cookbook.md', 'utf8');
const { editor } = JSON.parse(fs.readFileSync('translations/en.json', 'utf8')) as {
  editor: Record<string, Record<string, unknown>>;
};

type Field = { name: string; labelKey?: string; noLabel?: boolean };
type Section = { title?: string; fields: Record<string, Field> };

// "@<HA key>|<English>": the English after the bar.
const english = (value: unknown): string | undefined =>
  typeof value === 'string' ? value.replace(/^@[^|]*\|/, '') : undefined;
const at = (path: string, root: unknown): string | undefined =>
  english(path.split('.').reduce<unknown>((node, key) => mapOf(node)[key], root));
const labelOf = ({ name, labelKey }: Field): string | undefined => {
  const path = labelKey ?? name;
  return path.startsWith('shared.') ? at(path, editor) : at(path, editor.field);
};

// One chapter of the page, from its heading to the next of the same level.
const chapter = (title: string): string => {
  const [, after = ''] = PAGE.split(`\n## ${title}\n`);
  return (after.split('\n## ')[0] ?? '').replace(/\s+/g, ' ');
};

// Named as a group by the page: "Add interaction" and "Content order".
const GROUPED = /^(content_order_line_\d+|(icon_)?(hold|double_tap)_action)$/;

describe('docs/editor.md follows the editor of the card', () => {
  const sections = Object.values(EditorFactory.build({ template: false, badge: false })) as unknown as Section[];
  for (const { title, fields } of sections) {
    const name = title ? (at(title.replace(/^editor\./, ''), editor) ?? title) : 'The top of the form';
    test(name, () => {
      const text = chapter(name);
      assert.ok(text, `no chapter "${name}"`);
      const missing = Object.values(fields)
        .filter((field) => !field.noLabel && !GROUPED.test(field.name))
        .map((field) => labelOf(field))
        .filter((label): label is string => Boolean(label) && !text.includes(`**${label}**`));
      assert.deepEqual([...new Set(missing)], []);
    });
  }
});

describe('"Pick a shape" shows every shape of the card', () => {
  const section = COOKBOOK.split('\n## Pick a shape\n')[1]?.split('\n## ')[0] ?? '';
  for (const option of ['bar_position', 'layout', 'density']) {
    test(option, () => {
      const missing = schemaOptions('card', option).filter(
        (value) =>
          !['default', 'horizontal'].includes(String(value)) && !section.includes(`<code>${option}: ${value}</code>`),
      );
      assert.deepEqual(missing, []);
    });
  }
});
