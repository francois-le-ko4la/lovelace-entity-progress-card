/*
 * The guide opens on the card's own report: a comment it writes and the guide
 * does not explain leaves the reader alone with it. The comments are read off
 * the source, so that a new one fails here until the guide says what it means.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const GUIDE = 'docs/troubleshooting.md';
const SECTION = /### First, let the card check itself\n([\s\S]*?)\n### /;
const SOURCES = ['card-audit', 'error-notes', 'key-errors'].map((name) => `src/card/diagnostics/${name}.ts`);

// Where a comment is written: handed to add(), a note, a named constant, a
// phrase of error-notes.ts, a type of key-errors.ts.
const WRITTEN = [
  /\badd\([^\n]*?,\s*(['`])(.+?)\1/g,
  /\bnote:\s*(['`])(.+?)\1/g,
  /\b(?:JINJA_NOTE|MISSING_ATTRIBUTE)\s*=\s*(['`])(.+?)\1/g,
  /^ {2}(?:invalid|applied)\w+:\s*(['`])(.+?)\1/gm,
  /\breturn (?:unwritten \? )?(['`])((?:.*? )?(?:read as a number|automatic attribute .*?|entity not found|.*is missing))\1/g,
  /^ {2}(['`])(template failed .*?)\1/gm,
];
// Said by the page in its own words.
const TOLD_OTHERWISE = new Set(['default value applied']);

// The fixed words of a template literal: what stands for a value is cut.
const fixedOf = (literal: string): string[] =>
  literal
    .split(/\$\{[^}]*\}+/)
    .map((words) => words.replace(/^[ ·:]+|[ ·:]+$/g, ''))
    .filter((words) => /[a-z]{3}/.test(words));

const comments = new Set(
  SOURCES.map((file) => fs.readFileSync(file, 'utf8')).flatMap((source) =>
    WRITTEN.flatMap((pattern) => [...source.matchAll(pattern)].flatMap((match) => fixedOf(match[2] ?? ''))),
  ),
);

describe('docs/troubleshooting.md - the comments of the issue report', () => {
  const quoted = [...(fs.readFileSync(GUIDE, 'utf8').match(SECTION)?.[1] ?? '').matchAll(/`([^`]+)`/g)]
    .map(([, words = '']) => words.replace(/\s+/g, ' '))
    .join(' | ');

  test('the source still gives them', () => {
    for (const known of ['unknown option', 'no effect', 'not on the entity right now', 'template failed', 'malformed'])
      assert.ok(comments.has(known), `${known} not read off the source: ${[...comments].join(' | ')}`);
  });

  test('each one is explained', () => {
    const silent = [...comments].filter((words) => !TOLD_OTHERWISE.has(words) && !quoted.includes(words));
    assert.deepEqual(silent, []);
  });
});
