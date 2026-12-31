// What the diagnostics write beside a key at fault: English whatever the user's
// language, since whoever helps reads it, and no colon next to the YAML's.

import { is } from '../../utils/common-checks.js';
import { CARD } from '../../utils/parameters.js';

const PHRASES: Record<string, string> = {
  invalidEnumValue: 'not an allowed value',
  invalidFormat: 'malformed',
  invalidTheme: 'unknown theme',
  appliedDefaultValue: 'default value applied',
};
const TYPE_CODE = /^invalidType(?=[A-Z])/;

// invalidTypePositiveInteger -> 'positive integer expected', and ending in Min2
// -> 'positive integer ≥ 2 expected'
const phraseOf = (code: string): string =>
  TYPE_CODE.test(code)
    ? `${code
        .replace(TYPE_CODE, '')
        .replace(/Min(\d+)$/, ' ≥ $1')
        .replace(/(?!^)[A-Z]/g, ' $&')
        .toLowerCase()} expected`
    : (PHRASES[code] ?? code);

type KeyError = {
  code: string | null;
  isError: boolean;
  // The key at fault when the YAML does not hold it as such: absent, or an old
  // spelling the card converts.
  unwritten: string | null;
};

const errorNote = ({ code, isError, unwritten }: KeyError): string => {
  if (code === CARD.config.entityNotFoundCode)
    return unwritten ? `${unwritten} · entity not found` : 'entity not found';
  const level = isError ? 'invalid' : 'warning';
  if (code === 'missingRequiredProperty') return `${level} · ${unwritten ?? 'value'} is missing`;
  return [level, unwritten, phraseOf(code ?? 'unknown error')].filter(is.nonEmptyString).join(' · ');
};

// Home Assistant's own words, less the Python class they start with.
const templateNote = (message: string): string =>
  `template failed · ${message.replace(/^\w+(?:Error|Exception): /, '').replace(/\.$/, '')}`;

export { errorNote, templateNote };
