'use strict';

// Resolves every `css`...`` tagged template literal in a JS source string to
// its static string value, then (unless `minify` is false) minifies it as
// real CSS - esbuild's own --minify pass never touches CSS embedded in JS
// strings/template literals. Used by scripts/build.js, which bundles src/
// with esbuild before running this pass.
const fs = require('fs');
const path = require('path');
const os = require('os');
const esbuild = require('esbuild');
const { tightenCss } = require('./tighten-css.js');

const CSS_TAG_RE = /(?<![\w$])css`/g;

// Identity tag, matching the one defined in the source - provided so an
// isolated eval of a `css\`...\`` expression has `css` in scope.
const CSS_TAG_SHIM = "const css = (s, ...v) => s.reduce((a, x, i) => a + x + (i < v.length ? v[i] : ''), '');";

// Scans forward from `contentStart` (just after the opening backtick) and
// returns the index of the matching closing backtick, correctly skipping
// over `${...}` interpolations (balanced braces, nested strings/template
// literals, escapes) instead of stopping at the first backtick found.
function findTemplateLiteralEnd(src, contentStart) {
  let i = contentStart;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '`') return i;
    if (ch === '$' && src[i + 1] === '{') {
      i = skipInterpolation(src, i + 2);
      continue;
    }
    i++;
  }
  throw new Error('Unterminated template literal.');
}

function skipInterpolation(src, start) {
  let i = start;
  let depth = 1;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '{') {
      depth++;
      i++;
      continue;
    }
    if (ch === '}') {
      depth--;
      i++;
      if (depth === 0) return i;
      continue;
    }
    if (ch === '"' || ch === "'") {
      i = skipStringLiteral(src, i);
      continue;
    }
    if (ch === '`') {
      i = findTemplateLiteralEnd(src, i + 1) + 1;
      continue;
    }
    i++;
  }
  throw new Error('Unterminated interpolation.');
}

function skipStringLiteral(src, start) {
  const quote = src[start];
  let i = start + 1;
  while (i < src.length) {
    if (src[i] === '\\') {
      i += 2;
      continue;
    }
    if (src[i] === quote) return i + 1;
    i++;
  }
  throw new Error('Unterminated string literal.');
}

function evalInFile(code) {
  const tmpFile = path.join(os.tmpdir(), `epb-css-build-${Date.now()}-${Math.random().toString(36).slice(2)}.js`);
  // The prefix-eval path can include parameters.ts's `import.meta.url` (read
  // to derive dev/debug from the served URL). A bare `import.meta` token makes
  // Node auto-detect the temp file as ESM, which then breaks the CommonJS
  // `module.exports = ...` this eval relies on. It's irrelevant to CSS
  // resolution, so neutralize it to a harmless stand-in (`new URL("")` throws
  // → the code already falls back to empty params).
  const cjsSafe = code.replace(/\bimport\.meta\b/g, '({ url: "" })');
  fs.writeFileSync(tmpFile, cjsSafe);
  try {
    delete require.cache[require.resolve(tmpFile)];
    return require(tmpFile);
  } finally {
    fs.unlinkSync(tmpFile);
  }
}

// The top-level declarations a block interpolates by name (`${NAME}`), as
// source, dependencies first - null when one is not a plain template literal.
// Lets a block resolve without evaluating the whole file before it, whose
// earlier code (the editor's host table) cannot run at build time.
function interpolatedDeclarations(expr, before, seen = new Set()) {
  const declarations = [];
  for (const [, name] of expr.matchAll(/\$\{\s*(\w+)\s*\}/g)) {
    if (seen.has(name)) continue;
    seen.add(name);
    const head = [...before.matchAll(new RegExp(`(?:const|let|var)\\s+${name}\\s*=\\s*(?:css)?\\\``, 'g'))].pop();
    if (!head) return null;
    const contentStart = head.index + head[0].length;
    const end = findTemplateLiteralEnd(before, contentStart) + 1;
    const declaration = before.slice(head.index, end);
    const nested = interpolatedDeclarations(declaration, before.slice(0, head.index), seen);
    if (nested === null) return null;
    declarations.push(...nested, `${declaration};`);
  }
  return declarations;
}

function resolveFromDeclarations(expr, before) {
  const declarations = interpolatedDeclarations(expr, before);
  if (!declarations?.length) return null;
  try {
    return evalInFile(`${CSS_TAG_SHIM}\n${declarations.join('\n')}\nmodule.exports = ${expr};\n`);
  } catch {
    return null;
  }
}

function minifyCss(css, minify) {
  if (!minify) return css.trim();
  return tightenCss(esbuild.transformSync(css, { loader: 'css', minify: true }).code.trim());
}

// Minified output is one line anyway, so a plain JSON-quoted string is fine.
// Unminified output re-embeds as a real template literal instead: esbuild's
// own printer only *sometimes* reformats a long \n-escaped string back into
// one (an internal, size-dependent heuristic - CARD_CSS gets it, the smaller
// editor stylesheets don't), which left the dev build inconsistently
// readable depending on which stylesheet you looked at. A literal backtick
// string prints as-is, every time.
function toStringLiteral(css, minify) {
  if (minify) return JSON.stringify(css);
  return `\`${css.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${')}\``;
}

// Resolving a tagged block's value:
//   - `const NAME = css\`...\`;` at the top level: tried in isolation first
//     (fast, works for anything self-contained). If that throws (the block's
//     `${...}` interpolations reference other constants defined earlier in
//     the file), falls back to evaluating everything in the file up to that
//     declaration.
//   - Any other usage (e.g. `style.textContent = css\`...\``, inside a method
//     body): isolation only - there's no top-level variable to re-export for
//     a prefix-eval fallback. Left unminified (with a warning) if isolation
//     fails, rather than risk mishandling it.
function resolveCssBlocks(src, minify = true) {
  let minifiedCount = 0;
  let skippedCount = 0;

  // Iterate right-to-left so earlier replacements don't shift the indices of
  // matches still to be processed.
  const matches = [...src.matchAll(CSS_TAG_RE)].reverse();

  for (const m of matches) {
    const tagStart = m.index;
    const contentStart = tagStart + m[0].length;
    const contentEnd = findTemplateLiteralEnd(src, contentStart);
    const literalEnd = contentEnd + 1; // include the closing backtick
    const fullExpr = src.slice(tagStart, literalEnd); // css`...`

    let resolved;
    try {
      resolved = evalInFile(`${CSS_TAG_SHIM}\nmodule.exports = ${fullExpr};\n`);
    } catch {
      resolved = resolveFromDeclarations(fullExpr, src.slice(0, tagStart));
    }
    if (resolved === null) {
      // esbuild's bundler rewrites top-level `const`/`let` declarations to
      // `var` when it concatenates modules - match all three so the
      // fallback still finds the variable name.
      const constMatch = /(?:const|let|var)\s+(\w+)\s*=\s*$/.exec(src.slice(0, tagStart));
      if (!constMatch) {
        console.warn(`⚠️  Skipped a css\`...\` block at index ${tagStart} (not self-contained, no top-level const).`);
        skippedCount++;
        continue;
      }
      const varName = constMatch[1];
      try {
        const prefix = `${src.slice(0, literalEnd)}\nmodule.exports = ${varName};\n`;
        resolved = evalInFile(prefix);
      } catch (error) {
        console.warn(`⚠️  Skipped css\`...\` block for ${varName}: ${error.message}`);
        skippedCount++;
        continue;
      }
    }

    const minified = minifyCss(resolved, minify);
    src = `${src.slice(0, tagStart)}${toStringLiteral(minified, minify)}${src.slice(literalEnd)}`;
    minifiedCount++;
  }

  if (skippedCount > 0) {
    console.warn(`⚠️  ${skippedCount} css block(s) left unminified - see warnings above.`);
  }

  return { src, minifiedCount, skippedCount };
}

module.exports = { resolveCssBlocks };
