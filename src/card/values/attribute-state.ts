import { is } from '../../utils/common-checks.js';
import { CARD } from '../../utils/parameters.js';

// One rule for the config check and the reading. missing: gone or a
// placeholder (a device turned off, no error, as on Tile); invalid: real text,
// a config error.
type AttributeState = 'ok' | 'missing' | 'invalid';

const attributeStateOf = (value: unknown): AttributeState => {
  if (is.nullish(value)) return 'missing';
  if (is.number(value) || is.numericString(value)) return 'ok';
  if (is.string(value) && CARD.config.attributePlaceholders.includes(value.trim().toLowerCase())) return 'missing';
  return 'invalid';
};

export { attributeStateOf };
export type { AttributeState };
