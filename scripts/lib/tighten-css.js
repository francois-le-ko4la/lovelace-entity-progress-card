'use strict';

// esbuild keeps custom property values and var() fallbacks as written, since a
// script may read them back: ours are parsed or trimmed, never compared.
const STRING = String.raw`"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'`;
const SEPARATORS = new RegExp(String.raw`(${STRING})|\s*,\s*|\(\s+|\s+\)`, 'g');
const CUSTOM_PROPERTY = new RegExp(String.raw`([{;]--[\w-]+:)((?:${STRING}|[^;{}"'])*)`, 'g');
const FACTORS = new RegExp(String.raw`(${STRING})|\s*([*/])\s*`, 'g');

// Only in minified CSS. The spaces around + and - are part of calc()'s syntax,
// and one around * is a selector's: only a value loses it.
function tightenCss(css) {
  return css
    .replace(SEPARATORS, (match, string) => string ?? match.trim())
    .replace(
      CUSTOM_PROPERTY,
      (_, name, value) => name + value.trim().replace(FACTORS, (match, string, factor) => string ?? factor),
    );
}

module.exports = { tightenCss };
