/*
 * The pages link to each other by anchor, and so do forum posts, issues and
 * past releases. A renamed heading or a picture left behind breaks them
 * without a word: every link and picture must lead somewhere, and every anchor
 * the cookbook published in 1.6.5 must stay.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { COOKBOOK_ANCHORS_1_6_5 } from './cookbook-anchors.js';

const PAGES = [
  'README.md',
  '.github/README.md',
  ...fs
    .readdirSync('docs')
    .filter((file) => file.endsWith('.md'))
    .map((file) => `docs/${file}`),
];
const ON_GITHUB =
  /^https:\/\/(?:raw\.githubusercontent\.com|github\.com)\/francois-le-ko4la\/lovelace-entity-progress-card\/(?:(?:blob|raw)\/)?main\//;

const FENCED = /^( *)(`{3,})[^\n]*\n[\s\S]*?^ *\2 *$/gm;
const INLINE_CODE = /`[^`\n]*`/g;

const withoutCode = (text: string): string => text.replace(FENCED, '');

// As GitHub names a heading: lower case, punctuation dropped, spaces to dashes.
const slugOf = (heading: string): string =>
  heading
    .replace(/<[^>]+>/g, '')
    .replace(/!?\[([^\]]*)\](?:\([^)]*\)|\[[^\]]*\])/g, '$1')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
    .replace(/ /g, '-');

const anchorsOf = (file: string): Set<string> => {
  const text = withoutCode(fs.readFileSync(file, 'utf8'));
  const anchors = new Set([...text.matchAll(/<a\s+(?:id|name)="([^"]+)"/g)].map(([, id = '']) => id));
  const seen = new Map<string, number>();
  for (const [, heading = ''] of text.matchAll(/^#{1,6} +(.+?) *#* *$/gm)) {
    const slug = slugOf(heading);
    const count = seen.get(slug) ?? 0;
    seen.set(slug, count + 1);
    anchors.add(count === 0 ? slug : `${slug}-${count}`);
  }
  return anchors;
};

// Inline links, reference definitions, pictures: what a page points at.
const targetsOf = (file: string): string[] => {
  const text = withoutCode(fs.readFileSync(file, 'utf8')).replace(INLINE_CODE, '``');
  return [/\]\(\s*<?([^)\s>]+)/g, /^ *\[[^\]]+\]:\s*<?([^\s>]+)/gm, /\b(?:src|srcset|href)="([^"\s]+)/g].flatMap(
    (pattern) => [...text.matchAll(pattern)].map(([, target = '']) => target),
  );
};

// The file and anchor a link leads to; undefined when it leaves the project.
const resolve = (from: string, target: string): { file: string; anchor: string } | undefined => {
  const onGithub = ON_GITHUB.test(target);
  if (!onGithub && /^[a-z][a-z+.-]*:/i.test(target)) return undefined;
  const [link = '', anchor = ''] = target.replace(ON_GITHUB, '').split('#');
  const file = link.replace(/\?.*$/, '');
  if (file === '') return { file: onGithub ? '.github/README.md' : from, anchor };
  return { file: onGithub ? file : path.posix.join(path.posix.dirname(from), file), anchor };
};

describe('links between the pages', () => {
  const anchors = new Map<string, Set<string>>();
  const has = (file: string, anchor: string): boolean => {
    const known = anchors.get(file) ?? anchorsOf(file);
    anchors.set(file, known);
    return known.has(decodeURIComponent(anchor));
  };

  for (const page of PAGES) {
    test(page, () => {
      const broken = targetsOf(page).filter((target) => {
        const to = resolve(page, target);
        if (!to) return false;
        if (!fs.existsSync(to.file)) return true;
        return to.anchor !== '' && to.file.endsWith('.md') && !has(to.file, to.anchor);
      });
      assert.deepEqual([...new Set(broken)], []);
    });
  }
});

test('docs/cookbook.md keeps every anchor of 1.6.5', () => {
  const anchors = anchorsOf('docs/cookbook.md');
  assert.deepEqual(
    COOKBOOK_ANCHORS_1_6_5.filter((anchor) => !anchors.has(anchor)),
    [],
  );
});
